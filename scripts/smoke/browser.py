"""What the two browser smokes share: the browser, and how a check ends."""

import os
import sys
from collections.abc import Callable, Iterator
from contextlib import contextmanager, suppress

from playwright.sync_api import Browser, sync_playwright


def optional_setting(name: str) -> str:
    """The variable's value, or an empty string."""
    return os.environ.get(name, "").strip()


@contextmanager
def open_browser(executable_path: str, *arguments: str) -> Iterator[Browser]:
    """The browser at `executable_path`, since the project installs none of its own."""
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=executable_path, headless=True, args=["--no-sandbox", *arguments]
        )
        try:
            yield browser
        except BaseException:
            # A browser that won't close mustn't hide why the check failed.
            with suppress(Exception):
                browser.close()
            raise
        browser.close()


def run(name: str, check: Callable[[], None]) -> int:
    """Runs a browser smoke, prints why it failed if it did, and returns its exit code."""
    try:
        check()
    # Not only SmokeCheckError: most failures are Playwright's, when a wait runs out.
    except Exception as error:
        print(f"{name} smoke check failed: {error or type(error).__name__}", file=sys.stderr)
        return 1
    return 0
