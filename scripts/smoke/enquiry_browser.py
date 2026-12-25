"""The Enquiry Smoke: a person can fill in and send the enquiry form by keyboard alone.

Run it from the root: `uv run python -m scripts.smoke.enquiry_browser`. It also runs against
the live site, so it answers the form's request itself and never creates a real Enquiry.
docs/smoke-checks.md lists its settings.
"""

import sys
import time
from dataclasses import dataclass, field
from urllib.parse import unquote, urlsplit

import httpx
from playwright.sync_api import BrowserContext, Page, Route

from scripts.smoke import browser
from scripts.smoke.http import JsonRecord
from scripts.smoke.settings import (
    SmokeCheckError,
    origin,
    resolve_base_url,
    resolve_timeout_ms,
    tutor_path,
)

PARENT_NAME = "Eleanor James"
PARENT_EMAIL = "eleanor@example.com"
STUDENT_NAME = "Maya"
STUDENT_AGE = "13-15"
MESSAGE = "Maya would benefit from essay planning support."

SUBMIT = "[data-testid=button-submit-enquiry]"
FORM = "[data-testid=enquiry-form]"

RECEIPT = {
    "id": 42,
    "tutorName": "Alice Smith",
    "receivedAt": "2026-09-19T12:00:00.000Z",
    "deliveryStatus": "delivered",
    "message": "Enquiry sent to Alice Smith.",
}


# ---- Keeping every enquiry off the site ----

READ_METHODS = ("GET", "HEAD", "OPTIONS")
PROBE_ANSWER = "answered by the Enquiry Smoke"
# Empty, so the site would refuse it if it got through.
SEND_PROBE = """async (timeoutMs) => {
  const answer = fetch("/api/enquiries", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  }).then((response) => response.text()).catch(() => "");
  return Promise.race([answer, new Promise((resolve) => setTimeout(resolve, timeoutMs, ""))]);
}"""


# Playwright doesn't see what a page sends as it closes, or what fetchLater sends. So fetch
# and sendBeacon stop working at that moment, and fetchLater is never there. That covers what
# the app uses. Four ways past it are left, which the app doesn't use: a worker's keepalive
# fetch as the page navigates, a keepalive fetch from another site's iframe as it is removed,
# a fetch taken from a blank iframe and called as the page closes, and another host that
# redirects a request back to the site (307).
BLOCK_SENDING_ON_CLOSE = """(() => {
  delete window.fetchLater;
  let closing = false;
  addEventListener("pagehide", () => { closing = true; });
  const { fetch } = window;
  const { sendBeacon } = Navigator.prototype;
  window.fetch = (...request) =>
    closing ? Promise.reject(new TypeError("The page is closing.")) : fetch(...request);
  Navigator.prototype.sendBeacon = function (...request) {
    return !closing && sendBeacon.apply(this, request);
  };
})()"""


def is_enquiry(method: str, url: str) -> bool:
    """Anything like one, whatever the host, query string, case or final slash, so that none
    gets past."""
    path = unquote(urlsplit(url).path).lower()
    return method.upper() not in READ_METHODS and "/api/enquiries" in path


def is_accepted_enquiry(method: str, url: str, base_url: httpx.URL) -> bool:
    """One that the site itself would take. Only these get an answer, or a form that sends
    its enquiry to the wrong place would pass."""
    return (
        method == "POST"
        and url.startswith(f"{origin(base_url)}/")
        and urlsplit(url).path == "/api/enquiries"
    )


@dataclass
class Interception:
    """Answers each enquiry in place of the site: the first fails, the others succeed. One
    that the site wouldn't take is blocked, and `expect_none_refused` then raises.

    `handle` sees every request of every page. If it raises, the request is never sent. It
    can't see those of a service worker or a shared worker, so the browser allows neither."""

    base_url: httpx.URL
    probed: bool = False
    enquiries: int = 0
    refused: list[str] = field(default_factory=list)

    def cover(self, context: BrowserContext) -> None:
        """Call it before the context has a page, so that it covers any opened later."""
        context.route("**/*", self.handle)
        context.add_init_script(BLOCK_SENDING_ON_CLOSE)

    def handle(self, route: Route) -> None:
        method, url = route.request.method, route.request.url
        if is_accepted_enquiry(method, url, self.base_url):
            self.answer(route)
        elif is_enquiry(method, url):
            self.refused.append(f"{method} {url}")
            route.abort()
        elif method.upper() in READ_METHODS or not url.startswith(f"{origin(self.base_url)}/"):
            route.continue_()
        else:
            # The form writes nothing else to the site, so neither does the smoke.
            route.abort()

    def answer(self, route: Route) -> None:
        if not self.probed:
            route.fulfill(status=200, content_type="text/plain", body=PROBE_ANSWER)
            return
        self.enquiries += 1
        if self.enquiries == 1:
            route.abort("timedout")
        else:
            route.fulfill(status=201, json=RECEIPT)

    def expect_none_refused(self) -> None:
        if self.refused:
            raise SmokeCheckError(
                f'The form sent its enquiry as "{self.refused[0]}", not as a POST to '
                "/api/enquiries on the site."
            )

    def prove(self, page: Page, timeout_ms: int) -> None:
        """Raises unless an enquiry from `page` is answered here. The browser isn't pinned to
        Playwright's version, so this makes sure before the form holds a real enquiry."""
        if page.evaluate(SEND_PROBE, timeout_ms) != PROBE_ANSWER:
            raise SmokeCheckError(
                "The smoke did not intercept its own test request, so it stopped before "
                "sending an enquiry that the site could record."
            )
        self.probed = True


# ---- The keyboard ----


def active_element_id(page: Page) -> str:
    return str(
        page.evaluate(
            """() => {
              const activeElement = document.activeElement;
              return activeElement?.id || activeElement?.getAttribute("data-testid") || "";
            }"""
        )
    )


def expect_active(page: Page, expected_id: str) -> None:
    actual_id = active_element_id(page)
    if actual_id != expected_id:
        raise SmokeCheckError(
            f'Expected keyboard focus on "{expected_id}", found "{actual_id or "document body"}".'
        )


def tab_to(page: Page, expected_id: str) -> None:
    page.keyboard.press("Tab")
    expect_active(page, expected_id)


def tab_until(page: Page, expected_id: str, timeout_ms: int) -> None:
    deadline = time.monotonic() + timeout_ms / 1000
    while time.monotonic() < deadline:
        page.keyboard.press("Tab")
        if active_element_id(page) == expected_id:
            return
    raise SmokeCheckError(
        f'Keyboard focus did not reach "{expected_id}" before the {timeout_ms}ms timeout.'
    )


def tab_past_ways_to_learn(page: Page) -> None:
    """From the tutor to the parent's name. When she has open Services, "How would you like
    to learn?" sits between: Tab lands once on its chosen option, Not sure yet to start with,
    and the next Tab leaves the group."""
    page.keyboard.press("Tab")
    if active_element_id(page).startswith("enquiry-way-"):
        expect_active(page, "enquiry-way-not-sure")
        page.keyboard.press("Tab")
    expect_active(page, "enquiry-parent-name")


def fill_form(page: Page, email: str, age_problem: str) -> None:
    """From the parent's name to Send, which it focuses but doesn't press."""
    page.keyboard.insert_text(PARENT_NAME)
    tab_to(page, "enquiry-parent-email")
    page.keyboard.insert_text(email)
    tab_to(page, "enquiry-student-name")
    page.keyboard.insert_text(STUDENT_NAME)
    tab_to(page, "enquiry-student-age")
    page.keyboard.press("ArrowDown")
    page.keyboard.press("ArrowDown")
    if page.locator("#enquiry-student-age").input_value() != STUDENT_AGE:
        raise SmokeCheckError(age_problem)
    tab_to(page, "enquiry-message")
    # Replace the note the message starts with.
    page.keyboard.press("Control+A")
    page.keyboard.insert_text(MESSAGE)
    tab_to(page, "button-submit-enquiry")


# ---- The enquiry page ----


def expect_receipt(page: Page, timeout_ms: int) -> None:
    receipt = page.locator("[data-testid=enquiry-success]")
    receipt.wait_for(state="visible", timeout=timeout_ms)
    if receipt.get_attribute("role") != "status":
        raise SmokeCheckError("The success receipt is not a status announcement.")
    if receipt.get_attribute("aria-live") != "polite":
        raise SmokeCheckError("The success receipt is not announced politely.")
    text = receipt.inner_text()
    if f"by email to {PARENT_EMAIL}" not in text:
        raise SmokeCheckError("The success receipt did not name the reply address.")
    if "You don't need to do anything else." not in text:
        raise SmokeCheckError("The success receipt did not tell the visitor they are done.")
    expect_active(page, "enquiry-success")


def check_invalid_email(page: Page, timeout_ms: int) -> None:
    """Send, pressed on a completed form with a wrong email, goes back to the email."""
    page.keyboard.press("Enter")
    page.locator("#enquiry-parent-email-error").wait_for(state="visible", timeout=timeout_ms)
    expect_active(page, "enquiry-parent-email")
    if page.locator("#enquiry-parent-email").get_attribute("aria-invalid") != "true":
        raise SmokeCheckError("Invalid email submission did not announce the invalid field.")

    page.keyboard.press("Control+A")
    page.keyboard.insert_text(PARENT_EMAIL)
    tab_to(page, "enquiry-student-name")
    tab_to(page, "enquiry-student-age")
    tab_to(page, "enquiry-message")
    tab_to(page, "button-submit-enquiry")


def check_failed_request(page: Page, interception: Interception, timeout_ms: int) -> None:
    """A request that fails is announced, isn't repeated, and leaves the form as it was."""
    page.keyboard.press("Enter")
    submit_error = page.locator("[data-testid=error-enquiry-submit]")
    submit_error.wait_for(state="visible", timeout=timeout_ms)
    interception.expect_none_refused()
    if submit_error.get_attribute("role") != "alert":
        raise SmokeCheckError("The failed enquiry response did not announce a submission error.")
    if (
        submit_error.inner_text()
        != "We could not record your enquiry. Please check the details and try again."
    ):
        raise SmokeCheckError("The failed enquiry response announced the wrong submission error.")
    if interception.enquiries != 1:
        raise SmokeCheckError(
            "The failed enquiry response unexpectedly created or retried production data."
        )


def expect_form_kept(page: Page, tutor_slug: str) -> None:
    for field_id, expected in (
        ("enquiry-parent-name", PARENT_NAME),
        ("enquiry-parent-email", PARENT_EMAIL),
        ("enquiry-tutor", tutor_slug),
        ("enquiry-student-name", STUDENT_NAME),
        ("enquiry-student-age", STUDENT_AGE),
        ("enquiry-message", MESSAGE),
    ):
        if page.locator(f"#{field_id}").input_value() != expected:
            raise SmokeCheckError(
                f'The failed enquiry response cleared "{field_id}" instead of preserving it.'
            )


def check_enquiry_page(page: Page, interception: Interception, timeout_ms: int) -> None:
    page.goto(
        str(interception.base_url.join("/enquire")),
        wait_until="domcontentloaded",
        timeout=timeout_ms,
    )
    page.locator(FORM).wait_for(state="visible", timeout=timeout_ms)
    interception.prove(page, timeout_ms)

    tab_until(page, "enquiry-tutor", timeout_ms)
    page.keyboard.press("ArrowDown")
    tutor_slug = page.locator("#enquiry-tutor").input_value()
    if not tutor_slug:
        raise SmokeCheckError("Keyboard selection did not choose the available tutor.")
    tab_past_ways_to_learn(page)
    fill_form(page, "not-an-email", "Keyboard selection did not choose the student's age.")
    check_invalid_email(page, timeout_ms)
    if page.locator(SUBMIT).is_disabled():
        raise SmokeCheckError("The completed enquiry remained disabled at the submission step.")

    check_failed_request(page, interception, timeout_ms)
    expect_form_kept(page, tutor_slug)
    expect_active(page, "button-submit-enquiry")
    page.keyboard.press("Enter")
    expect_receipt(page, timeout_ms)
    if interception.enquiries != 2:
        raise SmokeCheckError("The keyboard retry did not submit the enquiry exactly once.")


# ---- The tutor profiles ----


def published_tutor(
    page: Page, base_url: httpx.URL, timeout_ms: int, *, full: bool
) -> JsonRecord | None:
    """The first published Tutor who is full, or the first who isn't."""
    response = page.request.get(str(base_url.join("/api/tutors")), timeout=timeout_ms)
    if not response.ok:
        check = "full profile" if full else "profile"
        raise SmokeCheckError(
            f"Could not load published tutors before the {check} check (HTTP {response.status})."
        )
    tutors = response.json()
    if not isinstance(tutors, list):
        raise SmokeCheckError("The published tutor catalogue was not an array.")
    for tutor in tutors:
        if (
            isinstance(tutor, dict)
            and isinstance(tutor.get("slug"), str)
            and isinstance(tutor.get("name"), str)
            and (tutor.get("intake") == "full") is full
        ):
            return tutor
    return None


def open_profile(page: Page, base_url: httpx.URL, tutor: JsonRecord, timeout_ms: int) -> None:
    page.goto(
        str(base_url.join(tutor_path(str(tutor["slug"])))),
        wait_until="domcontentloaded",
        timeout=timeout_ms,
    )


def check_accepting_profile(page: Page, base_url: httpx.URL, timeout_ms: int) -> None:
    tutor = published_tutor(page, base_url, timeout_ms, full=False)
    if tutor is None:
        raise SmokeCheckError(
            "The published tutor catalogue did not contain an accepting tutor profile."
        )
    page.set_viewport_size({"width": 390, "height": 844})
    open_profile(page, base_url, tutor, timeout_ms)

    # The profile has no form of its own: its button opens /enquire with her already chosen.
    profile_button = page.locator("[data-testid=button-profile-enquire]")
    profile_button.wait_for(state="visible", timeout=timeout_ms)
    profile_button.focus()
    page.keyboard.press("Enter")
    page.locator(FORM).wait_for(state="visible", timeout=timeout_ms)
    if page.locator("#enquiry-tutor").input_value() != tutor["slug"]:
        raise SmokeCheckError(
            "The tutor profile's enquiry button did not open the form with her chosen."
        )

    tab_until(page, "enquiry-tutor", timeout_ms)
    tab_past_ways_to_learn(page)
    fill_form(
        page,
        PARENT_EMAIL,
        "Keyboard selection did not choose the student's age on the tutor profile.",
    )
    if page.locator(SUBMIT).is_disabled():
        raise SmokeCheckError(
            "The completed tutor profile enquiry remained disabled at the submission step."
        )
    page.keyboard.press("Enter")
    expect_receipt(page, timeout_ms)
    print(f"  ✓ tutor profile keyboard enquiry for {tutor['name']}")


def check_full_profile(page: Page, base_url: httpx.URL, timeout_ms: int) -> None:
    tutor = published_tutor(page, base_url, timeout_ms, full=True)
    if tutor is None:
        print("  - full tutor profile check skipped because none are published")
        return
    open_profile(page, base_url, tutor, timeout_ms)

    notice = page.locator("[data-testid=tutor-enquiry-unavailable]")
    notice.wait_for(state="visible", timeout=timeout_ms)
    if "not currently accepting enquiries" not in notice.inner_text():
        raise SmokeCheckError(
            "The full tutor profile did not explain that enquiries are unavailable."
        )
    for selector, problem in (
        (FORM, "rendered an enquiry form"),
        ("#enquiry-tutor", "rendered a preselected tutor control"),
        ("button[type=submit]", "exposed a submit control"),
    ):
        if page.locator(selector).count() != 0:
            raise SmokeCheckError(f"The full tutor profile unexpectedly {problem}.")
    print(f"  ✓ full tutor profile blocks enquiries for {tutor['name']}")


# ---- The check ----


def check_enquiry_form() -> None:
    base_url = resolve_base_url()
    timeout_ms = resolve_timeout_ms()
    executable_path = browser.optional_setting("SMOKE_CHROMIUM_PATH")
    if not executable_path:
        # None of this project's images carry a browser, so there is no sensible default.
        raise SmokeCheckError(
            "SMOKE_CHROMIUM_PATH must name a Chromium executable: this project installs no browser."
        )

    with browser.open_browser(executable_path, "--disable-shared-workers") as chromium:
        context = chromium.new_context(service_workers="block")
        interception = Interception(base_url)
        interception.cover(context)
        page = context.new_page()

        check_enquiry_page(page, interception, timeout_ms)
        check_accepting_profile(page, base_url, timeout_ms)
        check_full_profile(page, base_url, timeout_ms)
        interception.expect_none_refused()

    print(f"Enquiry keyboard smoke check passed for {origin(base_url)}")
    print("  ✓ native Tab order to Send")
    print("  ✓ Enter on Send focuses the invalid field")
    print("  ✓ announced network-error recovery and keyboard retry")
    print("  ✓ standalone keyboard submission and announced success receipt")
    print("  ✓ preselected-tutor profile submission and announced success receipt")


def main() -> int:
    return browser.run("Enquiry keyboard", check_enquiry_form)


if __name__ == "__main__":
    sys.exit(main())
