"""What a sign-in does to the accounts table."""

from collections.abc import Callable

from sqlmodel import Session, select

from app.core.clerk import ClerkUser
from app.crud.workspace_accounts import (
    create_account,
    find_by_clerk_id,
    find_or_create_account,
)
from app.domain.tutors import APPROVED_ACCENTS
from app.models import Tutor, TutorProfileStatus, WorkspaceAccount, WorkspaceRole

type MakeAccount = Callable[..., WorkspaceAccount]


def clerk_user(id: str, verified_email: str | None, name: str = "") -> ClerkUser:
    return ClerkUser(id=id, name=name, verified_email=verified_email)


def test_a_first_sign_in_makes_a_pending_account(session: Session) -> None:
    account = find_or_create_account(session, clerk_user("ada", "ada@example.test", "Ada L"))

    assert account is not None
    assert account.role is WorkspaceRole.PENDING
    assert account.tutor_id is None
    assert (account.email, account.display_name) == ("ada@example.test", "Ada L")


def test_an_unverified_email_makes_no_account(session: Session) -> None:
    assert find_or_create_account(session, clerk_user("ada", None)) is None
    assert find_by_clerk_id(session, "ada") is None


def test_a_changed_email_is_saved_only_once_verified(
    session: Session, make_account: MakeAccount
) -> None:
    account = make_account("ada", WorkspaceRole.PENDING)

    find_or_create_account(session, clerk_user("ada", None))
    assert account.email == "ada@example.test"
    find_or_create_account(session, clerk_user("ada", "new@example.test"))
    assert account.email == "new@example.test"


def test_a_second_clerk_user_with_the_same_email_gets_the_same_account(
    session: Session, make_account: MakeAccount
) -> None:
    owner = make_account("owner", WorkspaceRole.OWNER)
    assert find_or_create_account(session, clerk_user("other", "Owner@Example.test")) == owner


def test_a_different_email_gets_an_account_of_its_own(
    session: Session, make_account: MakeAccount
) -> None:
    make_account("owner", WorkspaceRole.OWNER)

    account = find_or_create_account(session, clerk_user("stranger", "stranger@example.test"))

    assert account is not None
    assert account.role is WorkspaceRole.PENDING


def test_making_an_account_twice_keeps_the_first(
    session: Session, make_account: MakeAccount
) -> None:
    owner = make_account("owner", WorkspaceRole.OWNER)
    assert create_account(session, "owner", "late@example.test", "Late") == owner
    assert owner.role is WorkspaceRole.OWNER


def test_an_approved_tutor_gets_one_private_draft_profile(
    session: Session, make_account: MakeAccount, make_tutor: Callable[[str], int]
) -> None:
    make_tutor("ada")  # takes the slug "ada"
    account = make_account("ada", WorkspaceRole.TUTOR)
    user = clerk_user("ada", "ada@example.test")

    find_or_create_account(session, user)
    tutor = session.get_one(Tutor, account.tutor_id)
    assert tutor.profile_status is TutorProfileStatus.DRAFT
    assert (tutor.name, tutor.slug, tutor.initials) == ("Ada", "ada-2", "AD")
    assert tutor.tint in APPROVED_ACCENTS

    find_or_create_account(session, user)
    assert account.tutor_id == tutor.id
    assert len(session.exec(select(Tutor).where(Tutor.name == "Ada")).all()) == 1


def test_a_tutor_gets_no_profile_when_every_accent_is_taken(
    session: Session, make_account: MakeAccount, make_tutor: Callable[[str], int]
) -> None:
    for accent in APPROVED_ACCENTS:
        make_tutor(accent)
    account = make_account("ada", WorkspaceRole.TUTOR)

    assert find_or_create_account(session, clerk_user("ada", "ada@example.test")) == account
    assert account.tutor_id is None
