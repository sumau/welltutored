"""What a route answers when FastAPI refuses its input before running it."""

from collections.abc import Callable

from fastapi import Request

MESSAGES: dict[object, str] = {}


def invalid_request_says[F: Callable[..., object]](message: str) -> Callable[[F], F]:
    """Goes under a route's `@router.get(...)`, to give its message for a 400."""

    def register(route: F) -> F:
        MESSAGES[route] = message
        return route

    return register


def invalid_request_message(request: Request) -> str:
    return MESSAGES.get(request.scope.get("endpoint"), "Check the request and try again.")
