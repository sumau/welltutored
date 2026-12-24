"""Everything that asks Clerk something. Clerk says who is signed in; what they
may do is ours to decide, in api/deps.py.
"""

from dataclasses import dataclass
from functools import lru_cache

from clerk_backend_api import Clerk, models
from clerk_backend_api.security import authenticate_request
from clerk_backend_api.security.types import AuthenticateRequestOptions
from fastapi import Request
from starlette.datastructures import Headers

from app.core.config import get_settings


@dataclass
class ClerkUser:
    """The parts of a Clerk user this app uses."""

    id: str
    name: str  # may be empty
    verified_email: str | None  # the primary address, or None until it is verified


@dataclass
class TokenOnly:
    """A stand-in for the request, holding only the token for Clerk to check."""

    headers: Headers


def signed_in_user_id(request: Request) -> str | None:
    """The id in the request's session token, or None if there is no valid one.

    The token is signed by Clerk, so it is checked here with Clerk's public keys.
    They are fetched once and kept for five minutes.
    """
    authorization = request.headers.get("authorization")
    if authorization is None:
        # Clerk's own search takes the first cookie starting with "__session", which
        # can be an old one left by another Clerk instance.
        token = request.cookies.get("__session")
        if not token:
            return None
        authorization = f"Bearer {token}"

    state = authenticate_request(
        TokenOnly(Headers({"authorization": authorization})),
        AuthenticateRequestOptions(
            secret_key=get_settings().clerk_secret_key,
            # The default also accepts API keys and machine tokens.
            accepts_token=["session_token"],
        ),
    )
    if not state.is_signed_in or not state.payload:
        return None
    # "pending" means Clerk still wants something from the user before sign-in is done.
    if state.payload.get("sts") == "pending":
        return None
    user_id = state.payload.get("sub")
    return user_id if isinstance(user_id, str) else None


@lru_cache
def get_clerk() -> Clerk:
    return Clerk(bearer_auth=get_settings().clerk_secret_key)


def fetch_clerk_user(user_id: str) -> ClerkUser:
    """Ask Clerk for a user's name and email, which the session token doesn't hold."""
    return to_clerk_user(get_clerk().users.get(user_id=user_id))


def to_clerk_user(user: models.User) -> ClerkUser:
    verified_email = None
    for email in user.email_addresses:
        is_primary = email.id is not None and email.id == user.primary_email_address_id
        if is_primary and email.verification and email.verification.status == "verified":
            verified_email = email.email_address
    return ClerkUser(
        id=user.id,
        name=" ".join(part for part in (user.first_name, user.last_name) if part),
        verified_email=verified_email,
    )
