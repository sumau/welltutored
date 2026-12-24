"""Database queries about Workspace Accounts. Mirrors src/crud/workspace-accounts.ts.

A Clerk user is who signed in; a Workspace Account is what they may do here. This
joins the two, making the account on a first sign-in.
"""

from collections.abc import Sequence

from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert
from sqlmodel import Session, col, select

from app.core.clerk import ClerkUser
from app.crud.tutors import new_draft_tutor
from app.models import Tutor, WorkspaceAccount, WorkspaceRole


def find_or_create_account(session: Session, user: ClerkUser) -> WorkspaceAccount | None:
    """The user's account, or None if they have none and no verified email to make
    one with. A new account is pending until the Owner approves it."""
    account = find_by_clerk_id(session, user.id)
    if account:
        if user.verified_email and account.email != user.verified_email:
            account.email = user.verified_email
            session.commit()
    elif user.verified_email:
        # The same person can have a second Clerk user, such as after signing in
        # another way. Only a verified email proves it is them.
        account = find_by_email(session, user.verified_email) or create_account(
            session, user.id, user.verified_email, user.name
        )

    if account and needs_tutor(account):
        add_draft_tutor(session, account)
    return account


def find_by_clerk_id(session: Session, clerk_user_id: str) -> WorkspaceAccount | None:
    return session.exec(
        select(WorkspaceAccount).where(WorkspaceAccount.clerk_user_id == clerk_user_id)
    ).first()


def find_by_email(session: Session, email: str) -> WorkspaceAccount | None:
    """The oldest account with this address, ignoring case."""
    return session.exec(
        select(WorkspaceAccount)
        .where(func.lower(WorkspaceAccount.email) == func.lower(email))
        .order_by(col(WorkspaceAccount.id))
    ).first()


def create_account(
    session: Session, clerk_user_id: str, email: str, name: str
) -> WorkspaceAccount | None:
    """A first page load sends several requests at once, and each may try this. The
    first makes the account and the others, finding it there, do nothing."""
    session.execute(
        insert(WorkspaceAccount)
        .values(
            clerk_user_id=clerk_user_id,
            email=email,
            display_name=name or email,
            role=WorkspaceRole.PENDING,
        )
        .on_conflict_do_nothing(index_elements=["clerk_user_id"])
    )
    session.commit()
    return find_by_clerk_id(session, clerk_user_id)


def needs_tutor(account: WorkspaceAccount) -> bool:
    return account.role == WorkspaceRole.TUTOR and account.tutor_id is None


def add_draft_tutor(session: Session, account: WorkspaceAccount) -> None:
    """Give a newly approved Tutor a blank profile, which visitors can't see. Does
    nothing if every accent is taken."""
    # Reads the account again and locks its row until the commit, so two requests
    # at once can't each make a profile.
    session.refresh(account, with_for_update=True)
    if needs_tutor(account):
        tutor = new_draft_tutor(session, account.display_name.strip() or account.email)
        if tutor:
            session.add(tutor)
            session.flush()  # sends the insert, which gives the Tutor its id
            account.tutor_id = tutor.id
    session.commit()


def list_accounts(session: Session) -> Sequence[tuple[WorkspaceAccount, Tutor | None]]:
    """Every account, with its Tutor if it has one."""
    return session.exec(
        select(WorkspaceAccount, Tutor).join(Tutor, isouter=True).order_by(col(WorkspaceAccount.id))
    ).all()


def is_tutor_assigned_elsewhere(session: Session, tutor_id: int, account_id: int) -> bool:
    """Whether another account already has this Tutor profile."""
    other = session.exec(
        select(WorkspaceAccount).where(
            WorkspaceAccount.tutor_id == tutor_id, WorkspaceAccount.id != account_id
        )
    ).first()
    return other is not None


def update_account(
    session: Session, account: WorkspaceAccount, role: WorkspaceRole, tutor_id: int | None
) -> None:
    account.role = role
    account.tutor_id = tutor_id
    session.commit()


def delete_account(session: Session, account: WorkspaceAccount) -> None:
    """The Tutor profile assigned to it stays."""
    session.delete(account)
    session.commit()
