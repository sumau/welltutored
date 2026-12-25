from collections.abc import Callable
from dataclasses import dataclass

import pytest

from scripts.tests.local_site import Exchange, LocalSite, Respond, SmokeResult, run_smoke

CLERK_ENVIRONMENT = {
    "auth_config": {"object": "auth_config"},
    "display_config": {"object": "display_config", "instance_environment_type": "production"},
}


@dataclass
class Hostnames:
    """Stands in for the Public Origin, the Clerk Frontend API, and one other hostname (www,
    the .com or fly.dev) that should redirect to the origin."""

    target: LocalSite
    clerk: LocalSite
    alias: LocalSite

    @property
    def requests(self) -> list[str]:
        return self.target.requests + self.clerk.requests + self.alias.requests

    def check(self, **settings: str) -> SmokeResult:
        defaults = {
            "SMOKE_BASE_URL": self.target.url,
            "SMOKE_CLERK_FRONTEND_API": self.clerk.url,
            "SMOKE_REDIRECT_FROM": self.alias.url,
            "SMOKE_TIMEOUT_MS": "2000",
            "SMOKE_TOTAL_TIMEOUT_MS": "60000",
        }
        return run_smoke("hostnames", **defaults | settings)


@pytest.fixture
def hostnames(start_site: Callable[[Respond], LocalSite]) -> Hostnames:
    """A healthy set. A test breaks it by replacing a site's `respond`."""
    target = start_site(Exchange.send_page)
    return Hostnames(
        target,
        clerk=start_site(lambda exchange: exchange.send_json(CLERK_ENVIRONMENT)),
        alias=start_site(lambda exchange: exchange.redirect(target.url + exchange.path, 301)),
    )


def test_healthy_hostnames_pass_without_a_request_to_the_target(hostnames: Hostnames) -> None:
    result = hostnames.check()

    assert result.exit_code == 0, result.output
    assert f"Hostname smoke check passed for {hostnames.target.url}" in result.output
    assert result.passed == [
        f"{hostnames.clerk.url}/v1/environment",
        f"{hostnames.alias.url} redirects to {hostnames.target.url}",
    ]
    assert hostnames.target.requests == []
    assert hostnames.clerk.requests == ["GET /v1/environment"]
    assert hostnames.alias.requests == ["GET /enquire?smoke=redirect"]


@pytest.mark.parametrize(
    ("name", "value", "message"),
    [
        ("SMOKE_BASE_URL", "", "must name the target of this check. There is no default"),
        ("SMOKE_CLERK_FRONTEND_API", "", "must name the Clerk production instance"),
        ("SMOKE_CLERK_FRONTEND_API", "https://clerk.example/v1", "must be a bare origin"),
        ("SMOKE_REDIRECT_FROM", "", "must list the origins that redirect"),
        ("SMOKE_REDIRECT_FROM", " , ", "must list the origins that redirect"),
        ("SMOKE_REDIRECT_FROM", "https://alias.example/home", "must list bare origins"),
        ("SMOKE_REDIRECT_FROM", "https://alias.example?a=b", "must list bare origins"),
        ("SMOKE_REDIRECT_FROM", "ftp://alias.example", "must use http or https"),
    ],
)
def test_a_wrong_setting_fails_before_any_request(
    hostnames: Hostnames, name: str, value: str, message: str
) -> None:
    result = hostnames.check(**{name: value})

    assert result.exit_code == 1
    assert f"Hostname smoke check failed: {name} {message}" in result.output
    assert hostnames.requests == []


def test_the_target_cannot_redirect_to_itself(hostnames: Hostnames) -> None:
    result = hostnames.check(SMOKE_REDIRECT_FROM=f"{hostnames.alias.url} {hostnames.target.url}")

    assert result.exit_code == 1
    assert f'SMOKE_REDIRECT_FROM lists the target "{hostnames.target.url}" itself.' in result.output
    assert hostnames.requests == []


@pytest.mark.parametrize(
    ("environment", "message"),
    [
        (CLERK_ENVIRONMENT | {"auth_config": {"object": "other"}}, "unexpected auth_config object"),
        (
            CLERK_ENVIRONMENT | {"display_config": {"instance_environment_type": "development"}},
            'expected a production instance, received "development".',
        ),
        (
            CLERK_ENVIRONMENT | {"display_config": {}},
            'expected a production instance, received "none".',
        ),
    ],
    ids=["another payload", "development instance", "no instance type"],
)
def test_rejects_a_wrong_clerk_instance(
    hostnames: Hostnames, environment: object, message: str
) -> None:
    hostnames.clerk.respond = lambda exchange: exchange.send_json(environment)

    result = hostnames.check()

    assert result.exit_code == 1
    assert f"{hostnames.clerk.url}/v1/environment: {message}" in result.output


@pytest.mark.parametrize(
    ("respond", "message"),
    [
        (Exchange.send_page, "expected HTTP 301, received 200"),
        (lambda exchange: exchange.redirect("/", 302), "expected HTTP 301, received 302"),
        (lambda exchange: exchange.redirect("/", 301), 'expected Location "'),
        (lambda exchange: exchange.send(b"", status=301), 'received "none"'),
    ],
    ids=["serves the site", "temporary", "drops the path and query", "no Location"],
)
def test_rejects_a_wrong_redirect(hostnames: Hostnames, respond: Respond, message: str) -> None:
    hostnames.alias.respond = respond

    result = hostnames.check()

    assert result.exit_code == 1
    label = f"{hostnames.alias.url} redirects to {hostnames.target.url}"
    assert f"Hostname smoke check failed: {label}: expected" in result.output
    assert message in result.output
