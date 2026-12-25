"""The Workspace Smoke: a person can sign in through Clerk's real form and use the Workspace.

Run only by the ci-smoke job in CI: `uv run python -m scripts.smoke.workspace_browser`. It
signs in twice, edits a profile, and publishes a Resource that stays hidden. It writes to
the site's database, so that must be a throwaway one. docs/smoke-checks.md lists its
settings.
"""

import re
import sys
import time
from contextlib import suppress
from dataclasses import dataclass
from urllib.parse import urlsplit

import httpx
import psycopg
from playwright.sync_api import BrowserContext, Page, Response
from psycopg.conninfo import conninfo_to_dict

from scripts.smoke import browser
from scripts.smoke.settings import SmokeCheckError, origin, resolve_base_url, resolve_timeout_ms

EMAIL_SETTING = "SMOKE_SIGN_IN_EMAIL"
DATABASE_URL_SETTING = "SMOKE_DATABASE_URL"

# Clerk's test mode accepts this code for any +clerk_test address, and sends no email:
# https://clerk.com/docs/testing/test-emails-and-phones
TEST_EMAIL_CODE = "424242"
LOCAL_DATABASE_HOSTS = ("localhost", "127.0.0.1", "db")
RESOURCE_TITLE = "Workspace Smoke resource"


# ---- Settings ----


def required_setting(name: str) -> str:
    value = browser.optional_setting(name)
    if not value:
        raise SmokeCheckError(f"{name} is required.")
    return value


def resolve_test_email() -> str:
    email = required_setting(EMAIL_SETTING)
    if "+clerk_test@" not in email:
        raise SmokeCheckError(
            f"{EMAIL_SETTING} must be a +clerk_test address, which Clerk signs in "
            "with a fixed code and never emails."
        )
    return email


def resolve_database_url() -> str:
    """The check promotes an account to owner, so it only ever touches a local, throwaway
    database: never the Deployment's."""
    value = required_setting(DATABASE_URL_SETTING)
    try:
        # The second is where psycopg connects: "?host=" in the URL overrides the first.
        hosts = [urlsplit(value).hostname or "", str(conninfo_to_dict(value).get("host", ""))]
    except ValueError, psycopg.Error:
        # Without the cause, which can quote the password.
        raise SmokeCheckError(f"{DATABASE_URL_SETTING} is not a PostgreSQL URL.") from None
    for host in hosts:
        if host not in LOCAL_DATABASE_HOSTS:
            raise SmokeCheckError(
                f'{DATABASE_URL_SETTING} must name a local database; received host "{host}".'
            )
    return value


@dataclass
class Settings:
    base_url: httpx.URL
    timeout_ms: int
    executable_path: str
    email: str
    database_url: str


def resolve_settings() -> Settings:
    return Settings(
        base_url=resolve_base_url(),
        timeout_ms=resolve_timeout_ms(),
        executable_path=required_setting("SMOKE_CHROMIUM_PATH"),
        email=resolve_test_email(),
        database_url=resolve_database_url(),
    )


# ---- Signing in and out ----


def in_workspace(url: str) -> bool:
    return urlsplit(url).path.startswith("/workspace")


def is_code_sent(response: Response) -> bool:
    return urlsplit(response.url).path.endswith("/prepare_first_factor") and response.ok


def sign_in(page: Page, settings: Settings) -> None:
    timeout_ms = settings.timeout_ms
    page.goto(str(settings.base_url.join("/sign-in")))
    page.locator("input[name=identifier]").fill(settings.email, timeout=timeout_ms)

    code = page.locator("input[autocomplete=one-time-code]").first
    # An instance with passwords enabled may ask for one first; the test user signs in with
    # the email code instead.
    use_another_method = page.get_by_text("Use another method")
    field_error = page.locator(".cl-formFieldErrorText")

    # The code field shows before Clerk has sent the code, and a code typed then is rejected,
    # so the end of this block waits for the request that sends it.
    with page.expect_response(is_code_sent, timeout=timeout_ms):
        page.get_by_role("button", name="Continue", exact=True).click()
        any_of_them = code.or_(use_another_method).or_(field_error)
        any_of_them.filter(visible=True).first.wait_for(state="visible", timeout=timeout_ms)
        if field_error.is_visible():
            raise SmokeCheckError(
                f'Clerk rejected {EMAIL_SETTING}: "{field_error.inner_text()}". '
                "The test user must exist in the instance the publishable key names."
            )
        if not code.is_visible():
            use_another_method.click()
            page.get_by_role("button", name=re.compile("Email code to")).click()
    code.click()
    page.keyboard.type(TEST_EMAIL_CODE)
    page.wait_for_url(in_workspace, timeout=timeout_ms)


def sign_out(page: Page, timeout_ms: int) -> None:
    button = page.get_by_role("button", name=re.compile("^Sign out$", re.IGNORECASE))
    button.first.click(timeout=timeout_ms)
    page.wait_for_url(lambda url: not in_workspace(url), timeout=timeout_ms)


# ---- Promotion ----


def promote_to_owner(database_url: str, email: str) -> str:
    """Makes the account the owner, with the guarded update from
    docs/first-deploy.md#promote-the-first-owner. Then links it to an unassigned published
    Tutor, whose slug this returns: a profile to edit, and a Resource needs one."""
    # The empty hostaddr stops a PGHOSTADDR in the environment sending this elsewhere.
    with psycopg.connect(database_url, hostaddr="", autocommit=True) as connection:
        promoted = connection.execute(
            """
            UPDATE workspace_accounts
            SET role = 'owner', updated_at = NOW()
            WHERE lower(email) = lower(%s)
              AND role = 'pending'
              AND NOT EXISTS (SELECT 1 FROM workspace_accounts WHERE role = 'owner')
            RETURNING id
            """,
            [email],
        ).fetchall()
        if len(promoted) != 1:
            raise SmokeCheckError(
                "No pending account to promote: the first sign-in did not create one, "
                "or the database already has an owner."
            )
        linked = connection.execute(
            """
            UPDATE workspace_accounts
            SET tutor_id = t.id, updated_at = NOW()
            FROM (
              SELECT id, slug FROM tutors
              WHERE profile_status = 'published'
                AND id NOT IN (
                  SELECT tutor_id FROM workspace_accounts WHERE tutor_id IS NOT NULL
                )
              ORDER BY id
              LIMIT 1
            ) t
            WHERE workspace_accounts.id = %s
            RETURNING t.slug
            """,
            [promoted[0][0]],
        ).fetchall()
        if len(linked) != 1:
            raise SmokeCheckError("No unassigned published Tutor to link.")
        return str(linked[0][0])


# ---- Using the Workspace ----


def expect_text(page: Page, text: str, timeout_ms: int) -> None:
    page.get_by_text(text, exact=True).first.wait_for(state="visible", timeout=timeout_ms)


def edit_profile(page: Page, base_url: httpx.URL, timeout_ms: int) -> None:
    availability = f"Workspace Smoke availability {time.time_ns()}"
    page.goto(str(base_url.join("/workspace/profile")))
    field = page.get_by_label("Availability", exact=True)
    field.fill(availability, timeout=timeout_ms)
    page.get_by_role("button", name="Save Draft").click()
    expect_text(page, "Profile draft saved successfully.", timeout_ms)

    page.reload()
    field.wait_for(state="visible", timeout=timeout_ms)
    if field.input_value() != availability:
        raise SmokeCheckError("The saved profile edit did not survive a reload.")


def publish_resource(page: Page, base_url: httpx.URL, timeout_ms: int) -> str:
    """Publishes a Resource and returns its slug."""
    page.goto(str(base_url.join("/workspace/resources/new")))
    page.get_by_label("Title", exact=True).fill(RESOURCE_TITLE, timeout=timeout_ms)
    for label, value in (
        ("Subject", "English"),
        ("Level", "GCSE"),
        ("Excerpt", "Written by the Workspace Smoke in CI."),
        (
            "Introduction",
            "This Resource is published by the Workspace Smoke and should stay hidden.",
        ),
    ):
        page.get_by_label(label, exact=True).fill(value)
    page.get_by_role("button", name="Publish", exact=True).click()
    expect_text(page, "Resource created and published.", timeout_ms)

    resources = page.evaluate(
        """async () => {
          const response = await fetch("/api/workspace/resources", { credentials: "include" });
          return response.json();
        }"""
    )
    for resource in resources if isinstance(resources, list) else []:
        if resource["title"] == RESOURCE_TITLE and resource["status"] == "published":
            return str(resource["slug"])
    raise SmokeCheckError("The Workspace does not list the Resource as published.")


def expect_resource_hidden(page: Page, base_url: httpx.URL, slug: str, timeout_ms: int) -> None:
    """PUBLIC_RESOURCES_ENABLED is false, so a published Resource's public page is Not Found.
    Invert this under #61."""
    page.goto(str(base_url.join(f"/resources/{slug}")))
    page.locator("[data-testid=page-not-found]").wait_for(state="visible", timeout=timeout_ms)


# ---- What a failure leaves behind ----


def save_screenshot(page: Page, path: str, email: str) -> None:
    """Covers the sign-in email wherever the page shows it, since anyone can download what CI
    uploads. If that fails there is no screenshot, rather than one with the email in it."""
    shown = [
        page.locator("input[name=identifier]"),
        page.locator(".cl-identityPreviewText"),  # above Clerk's code field
        page.get_by_text(email),
    ]
    # Hidden as well, since the tails of letters can show below a cover.
    for each in shown:
        each.evaluate_all(
            "all => all.forEach((e) => e.style.setProperty('visibility', 'hidden', 'important'))"
        )
    # Without animations, nothing can move out from under its cover.
    page.screenshot(path=path, full_page=True, mask=shown, animations="disabled")


def report_failure(context: BrowserContext, page: Page, step: str, email: str) -> None:
    """Says where the check was, and saves a screenshot and a trace if it has paths for them.
    None of it may raise, since that would hide the failure itself."""
    print(f"Failed during the {step}, at {page.url}.", file=sys.stderr)

    # Whether Clerk finished loading, and whether its cookie says signed in.
    try:
        clerk_state = page.evaluate(
            "() => `Clerk status ${window.Clerk?.status}, loaded ${window.Clerk?.loaded}`"
        )
    except Exception as error:
        clerk_state = f"Clerk state unreadable: {error}"
    client_uat = "none"
    with suppress(Exception):
        cookies = {cookie.get("name"): cookie.get("value") for cookie in context.cookies()}
        client_uat = cookies.get("__client_uat") or "none"
    print(f"{clerk_state}, __client_uat {client_uat}.", file=sys.stderr)

    if path := browser.optional_setting("SMOKE_FAILURE_SCREENSHOT"):
        try:
            save_screenshot(page, path, email)
            print(f"Saved a screenshot to {path}.", file=sys.stderr)
        except Exception as error:
            print(f"Could not save a screenshot to {path}: {error}", file=sys.stderr)
    if path := browser.optional_setting("SMOKE_FAILURE_TRACE"):
        try:
            context.tracing.stop(path=path)
            print(f"Saved a trace to {path}.", file=sys.stderr)
        except Exception as error:
            print(f"Could not save a trace to {path}: {error}", file=sys.stderr)


# ---- The check ----


def check_workspace() -> None:
    settings = resolve_settings()
    base_url, timeout_ms = settings.base_url, settings.timeout_ms

    with browser.open_browser(settings.executable_path) as chromium:
        context = chromium.new_context()
        if browser.optional_setting("SMOKE_FAILURE_TRACE"):
            context.tracing.start(screenshots=True, snapshots=True)
        page = context.new_page()
        # Named in the failure message, since the same wait fails in both sign-ins.
        step = "first sign-in"
        try:
            sign_in(page, settings)
            page.get_by_text("Awaiting approval").wait_for(state="visible", timeout=timeout_ms)
            step = "sign-out"
            sign_out(page, timeout_ms)

            step = "promotion to owner"
            tutor_slug = promote_to_owner(settings.database_url, settings.email)

            step = "second sign-in"
            sign_in(page, settings)
            page.get_by_text("Manage tutors and review content across the agency.").wait_for(
                state="visible", timeout=timeout_ms
            )
            step = "profile edit"
            edit_profile(page, base_url, timeout_ms)
            step = "Resource publish"
            resource_slug = publish_resource(page, base_url, timeout_ms)
            step = "hidden Resource check"
            expect_resource_hidden(page, base_url, resource_slug, timeout_ms)
        except Exception:
            report_failure(context, page, step, settings.email)
            raise

    print(f"Workspace smoke check passed for {origin(base_url)}")
    print("  ✓ first sign-in through Clerk shows Awaiting approval")
    print(f"  ✓ promoted to owner, linked to {tutor_slug}")
    print("  ✓ second sign-in opens the owner's Workspace")
    print("  ✓ profile edit saves and survives a reload")
    print("  ✓ Resource publishes in the Workspace")
    print("  ✓ its public page stays Not Found while Resources are hidden")


def main() -> int:
    return browser.run("Workspace", check_workspace)


if __name__ == "__main__":
    sys.exit(main())
