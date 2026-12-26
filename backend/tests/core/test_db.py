import socket
import time

import pytest
from sqlalchemy import Engine, text
from sqlalchemy.exc import OperationalError

from app.core import db


def test_no_connection_stays_open_between_uses(engine: Engine) -> None:
    backends = []
    for _ in range(2):
        with engine.connect() as connection:
            backends.append(connection.scalar(text("select pg_backend_pid()")))
    assert backends[0] != backends[1]


def test_gives_up_on_a_database_that_never_answers(monkeypatch: pytest.MonkeyPatch) -> None:
    # The shortest timeout psycopg accepts is 2 seconds.
    monkeypatch.setattr(db, "CONNECT_TIMEOUT_SECONDS", 2)
    # Accepts the connection, then says nothing.
    with socket.create_server(("127.0.0.1", 0)) as silent:
        engine = db.make_engine(f"postgres://user:password@127.0.0.1:{silent.getsockname()[1]}/any")
        started = time.monotonic()
        with pytest.raises(OperationalError):
            engine.connect()
    assert time.monotonic() - started < 5
