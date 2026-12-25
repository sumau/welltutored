"""What the browser smokes refuse before they open a browser, and which requests the Enquiry
Smoke keeps from the site. The rest needs a browser, so only CI's own runs cover it."""

import os
from pathlib import Path
from unittest.mock import Mock

import httpx
import pytest

from scripts.smoke.enquiry_browser import Interception, is_accepted_enquiry, is_enquiry
from scripts.smoke.settings import SmokeCheckError
from scripts.smoke.workspace_browser import report_failure
from scripts.tests.local_site import SmokeResult, run_smoke

DATABASE_URL = "postgres://postgres:secret@localhost:5432/welltutored"


def check(module: str, **settings: str) -> SmokeResult:
    defaults = {
        "SMOKE_BASE_URL": "http://127.0.0.1:9",
        "SMOKE_TIMEOUT_MS": "2000",
        "SMOKE_CHROMIUM_PATH": os.devnull,
        "SMOKE_SIGN_IN_EMAIL": "someone+clerk_test@example.com",
        "SMOKE_DATABASE_URL": DATABASE_URL,
    }
    return run_smoke(module, **defaults | settings)


@pytest.mark.parametrize(
    ("name", "value", "message"),
    [
        ("SMOKE_BASE_URL", "", "SMOKE_BASE_URL must name the target of this check."),
        ("SMOKE_TIMEOUT_MS", "99", "SMOKE_TIMEOUT_MS must be an integer number of milliseconds"),
        ("SMOKE_CHROMIUM_PATH", " ", "SMOKE_CHROMIUM_PATH "),
        ("SMOKE_CHROMIUM_PATH", "/no/such/browser", "/no/such/browser"),
    ],
)
@pytest.mark.parametrize(
    ("module", "title"),
    [("enquiry_browser", "Enquiry keyboard"), ("workspace_browser", "Workspace")],
)
def test_a_wrong_setting_fails(
    module: str, title: str, name: str, value: str, message: str
) -> None:
    result = check(module, **{name: value})

    assert result.exit_code == 1
    assert f"{title} smoke check failed: " in result.output
    assert message in result.output


@pytest.mark.parametrize("email", ["", "owner@example.com", "clerk_test@example.com"])
def test_the_workspace_smoke_signs_in_only_as_a_test_user(email: str) -> None:
    result = check("workspace_browser", SMOKE_SIGN_IN_EMAIL=email)

    assert result.exit_code == 1
    assert "Workspace smoke check failed: SMOKE_SIGN_IN_EMAIL " in result.output


@pytest.mark.parametrize(
    ("url", "host"),
    [
        ("postgres://u:secret@db.example.com/welltutored", "db.example.com"),
        ("postgres://u:secret@localhost.example.com/welltutored", "localhost.example.com"),
        # What psycopg connects to isn't always the host that the URL seems to name.
        ("postgres://u:secret@localhost/welltutored?host=db.example.com", "db.example.com"),
        ("postgres://u:secret@localhost,db.example.com/welltutored", "localhost,db.example.com"),
        ("postgres:///welltutored", ""),
    ],
)
def test_the_workspace_smoke_refuses_a_database_that_is_not_local(url: str, host: str) -> None:
    result = check("workspace_browser", SMOKE_DATABASE_URL=url)

    assert result.exit_code == 1
    assert (
        f'SMOKE_DATABASE_URL must name a local database; received host "{host}".' in result.output
    )


@pytest.mark.parametrize("url", ["localhost:secret", "postgres://u:secret@[localhost/welltutored"])
def test_a_database_url_that_cannot_be_read_is_not_printed(url: str) -> None:
    result = check("workspace_browser", SMOKE_DATABASE_URL=url)

    assert result.exit_code == 1
    assert "SMOKE_DATABASE_URL is not a PostgreSQL URL." in result.output
    assert "secret" not in result.output


@pytest.mark.parametrize(
    "url",
    [
        "https://welltutored.co.uk/api/enquiries",
        "https://welltutored.co.uk/api/enquiries?retry=1",
        "https://welltutored.co.uk/api/enquiries/",
        "https://welltutored.co.uk/API/%65nquiries",
        "https://www.welltutored.com/api/enquiries#sent",
    ],
)
def test_every_form_of_an_enquiry_is_kept_from_the_site(url: str) -> None:
    assert is_enquiry("POST", url)
    assert is_enquiry("PUT", url)
    assert not is_enquiry("GET", url)


def test_another_request_is_not_an_enquiry() -> None:
    assert not is_enquiry("POST", "https://clerk.welltutored.co.uk/v1/client?from=/api/enquiries")


SITE = httpx.URL("https://welltutored.co.uk")


@pytest.mark.parametrize("query", ["", "?retry=1"])
def test_an_enquiry_the_site_would_take_is_answered(query: str) -> None:
    assert is_accepted_enquiry("POST", f"https://welltutored.co.uk/api/enquiries{query}", SITE)


@pytest.mark.parametrize(
    ("method", "url"),
    [
        ("PUT", "https://welltutored.co.uk/api/enquiries"),
        ("POST", "https://welltutored.co.uk/api/enquiries-old"),
        ("POST", "https://welltutored.co.uk/API/Enquiries"),
        ("POST", "https://welltutored.co.uk/v2/api/enquiries/create"),
        ("POST", "https://welltutored.co.uk/api/enquiries/"),
        ("POST", "https://welltutored.co.uk.example.com/api/enquiries"),
        ("POST", "https://www.welltutored.co.uk/api/enquiries"),
        ("POST", "http://welltutored.co.uk/api/enquiries"),
    ],
)
def test_an_enquiry_sent_wrongly_is_blocked_and_fails(method: str, url: str) -> None:
    route = Mock(request=Mock(method=method, url=url))
    interception = Interception(SITE, probed=True)

    interception.handle(route)

    route.abort.assert_called_once_with()
    route.fulfill.assert_not_called()
    route.continue_.assert_not_called()
    assert interception.enquiries == 0
    with pytest.raises(SmokeCheckError, match="The form sent its enquiry as"):
        interception.expect_none_refused()


def test_the_first_enquiry_fails_and_the_next_succeeds() -> None:
    route = Mock(request=Mock(method="POST", url="https://welltutored.co.uk/api/enquiries"))
    interception = Interception(SITE, probed=True)

    interception.handle(route)
    route.abort.assert_called_once_with("timedout")
    route.fulfill.assert_not_called()

    interception.handle(route)
    assert route.fulfill.call_args.kwargs["status"] == 201
    route.continue_.assert_not_called()
    interception.expect_none_refused()


def test_a_screenshot_whose_email_cannot_be_covered_is_not_saved(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    path = tmp_path / "screenshot.png"
    monkeypatch.setenv("SMOKE_FAILURE_SCREENSHOT", str(path))
    monkeypatch.delenv("SMOKE_FAILURE_TRACE", raising=False)

    def screenshot(*, path: str, mask: list[object] | None = None, **options: object) -> None:
        if mask:
            raise RuntimeError("no cover")
        Path(path).write_bytes(b"unmasked")

    page = Mock(screenshot=Mock(side_effect=screenshot))
    context = Mock(cookies=Mock(return_value=[]))

    report_failure(context, page, "first sign-in", "someone+clerk_test@example.com")

    assert not path.exists()
    page.screenshot.assert_called_once()
    context.tracing.stop.assert_not_called()  # no trace unless it is asked for
    assert f"Could not save a screenshot to {path}: no cover" in capsys.readouterr().err
