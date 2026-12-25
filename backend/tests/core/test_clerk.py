"""The session check, against tokens signed here with a key standing in for Clerk's."""

import json
import time
from collections.abc import Callable
from typing import Any

import jwt
import pytest
from clerk_backend_api import models
from clerk_backend_api.security import verifytoken
from cryptography.hazmat.primitives.asymmetric.rsa import RSAPrivateKey, generate_private_key
from fastapi import Request
from jwt.algorithms import RSAAlgorithm

from app.core.clerk import ClerkUser, signed_in_user_id, to_clerk_user

type MakeToken = Callable[..., str]


@pytest.fixture(scope="module")
def clerk_key() -> RSAPrivateKey:
    return generate_private_key(public_exponent=65537, key_size=2048)


@pytest.fixture
def fetches(clerk_key: RSAPrivateKey, monkeypatch: pytest.MonkeyPatch) -> list[str]:
    """Serves the public key in place of Clerk, and gains an item for each fetch."""
    public_key = {**json.loads(RSAAlgorithm.to_jwk(clerk_key.public_key())), "kid": "key-1"}
    made: list[str] = []

    def fetch(_options: object) -> dict[str, Any]:
        made.append("fetch")
        return {"keys": [public_key]}

    monkeypatch.setattr(verifytoken, "_fetch_jwks", fetch)
    # A key of its own for each test, so none starts with another's cached keys.
    monkeypatch.setattr(verifytoken, "_jwks_cache_key", lambda _options: str(id(made)))
    return made


@pytest.fixture
def make_token(clerk_key: RSAPrivateKey, fetches: list[str]) -> MakeToken:
    """`make_token(sub="grace")` is a valid session token with that claim changed."""

    def make(
        key: RSAPrivateKey = clerk_key, category: str = "cl_B7d4PD111AAA", **claims: Any
    ) -> str:
        now = int(time.time())
        return jwt.encode(
            {"sub": "ada", "iat": now, "nbf": now, "exp": now + 60, **claims},
            key,
            algorithm="RS256",
            headers={"kid": "key-1", "cat": category},
        )

    return make


def request(**headers: str) -> Request:
    raw = [(name.encode(), value.encode()) for name, value in headers.items()]
    return Request({"type": "http", "headers": raw})


def test_a_session_cookie_or_bearer_token_signs_in(make_token: MakeToken) -> None:
    assert signed_in_user_id(request(cookie=f"__session={make_token()}")) == "ada"
    assert signed_in_user_id(request(authorization=f"Bearer {make_token()}")) == "ada"


def test_an_expired_token_is_refused(make_token: MakeToken) -> None:
    token = make_token(exp=int(time.time()) - 60)
    assert signed_in_user_id(request(cookie=f"__session={token}")) is None


def test_a_token_signed_by_anyone_else_is_refused(make_token: MakeToken) -> None:
    token = make_token(key=generate_private_key(public_exponent=65537, key_size=2048))
    assert signed_in_user_id(request(cookie=f"__session={token}")) is None


def test_a_token_made_for_another_purpose_is_refused(make_token: MakeToken) -> None:
    token = make_token(category="cl_B7d4PD222AAA")  # Clerk's mark for a JWT template
    assert signed_in_user_id(request(cookie=f"__session={token}")) is None


def test_an_unfinished_sign_in_is_refused(make_token: MakeToken) -> None:
    token = make_token(sts="pending")
    assert signed_in_user_id(request(cookie=f"__session={token}")) is None


def test_another_instances_old_cookie_is_ignored(make_token: MakeToken) -> None:
    cookies = f"__session_old={make_token(sub='grace')}; __session={make_token()}"
    assert signed_in_user_id(request(cookie=cookies)) == "ada"
    assert signed_in_user_id(request(cookie=f"__session_old={make_token()}")) is None


def test_clerks_keys_are_fetched_once(make_token: MakeToken, fetches: list[str]) -> None:
    for _ in range(3):
        assert signed_in_user_id(request(cookie=f"__session={make_token()}")) == "ada"
    assert len(fetches) == 1


@pytest.mark.parametrize(
    ("status", "verified_email"), [("verified", "ada@example.test"), ("unverified", None)]
)
def test_only_a_verified_primary_email_counts(status: str, verified_email: str | None) -> None:
    def email(id: str, address: str, status: str) -> models.EmailAddress:
        verification = models.Admin.model_construct(status=status)
        return models.EmailAddress.model_construct(
            id=id, email_address=address, verification=verification
        )

    user = models.User.model_construct(
        id="user-1",
        first_name="Ada",
        last_name=None,
        primary_email_address_id="main",
        email_addresses=[
            email("other", "other@example.test", "verified"),
            email("main", "ada@example.test", status),
        ],
    )
    assert to_clerk_user(user) == ClerkUser("user-1", "Ada", verified_email)
