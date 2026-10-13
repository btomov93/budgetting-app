import os
import tempfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

os.environ.setdefault("DATABASE_URL", "sqlite://")
from app.config import settings  # noqa: E402
from app.db import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture
def clients():
    # TEST_DATABASE_URL must point at a disposable database: these tests reset its schema.
    with tempfile.TemporaryDirectory(dir=os.getcwd()) as directory:
        url = os.environ.get("TEST_DATABASE_URL", f"sqlite:///{directory}/test.db")
        engine = create_engine(url)
        if engine.dialect.name == "sqlite":

            @event.listens_for(engine, "connect")
            def foreign_keys(connection, record):
                connection.execute("PRAGMA foreign_keys=ON")

        Base.metadata.create_all(engine)
        factory = sessionmaker(engine, expire_on_commit=False)

        def db():
            with factory() as session:
                yield session

        app.dependency_overrides[get_db] = db
        old_registration = settings.registration_enabled
        settings.registration_enabled = True
        with TestClient(app) as first, TestClient(app) as second:
            for index, client in enumerate((first, second)):
                client.get("/api/auth/csrf")
                client.headers.update(
                    {"origin": settings.allowed_origin, "x-csrf-token": client.cookies["csrf"]}
                )
                response = client.post(
                    "/api/auth/register",
                    json={"username": f"person{index}", "password": "strong test password"},
                )
                assert response.status_code == 201, response.text
                client.headers["x-csrf-token"] = client.cookies["csrf"]
            yield first, second
        settings.registration_enabled = old_registration
        app.dependency_overrides.clear()
        Base.metadata.drop_all(engine)
        engine.dispose()


@pytest.fixture
def setup(clients):
    client, other = clients
    account = client.post("/api/accounts", json={"name": "Checking", "opening_balance": "100.00"}).json()[
        "id"
    ]
    savings = client.post(
        "/api/accounts", json={"name": "Savings", "type": "savings", "opening_balance": "0.00"}
    ).json()["id"]
    categories = client.get("/api/categories").json()
    expense = next(c["id"] for c in categories if c["kind"] == "expense")
    income = next(c["id"] for c in categories if c["kind"] == "income")
    return client, other, account, savings, expense, income


def transaction(account, category, **changes):
    return (
        dict(
            account_id=account,
            category_id=category,
            kind="expense",
            amount="10.10",
            date="2026-10-12",
            description="Groceries",
        )
        | changes
    )
