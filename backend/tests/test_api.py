from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy import select

from app.auth import digest
from app.config import settings
from app.db import get_db
from app.main import app
from app.models import Session, User
from conftest import transaction


def test_authentication_csrf_logout_and_session_hashing(clients):
    client, _ = clients
    assert client.get("/api/auth/me").status_code == 200
    assert (
        client.post("/api/accounts", json={"name": "Blocked"}, headers={"x-csrf-token": "wrong"}).status_code
        == 403
    )
    assert (
        client.post(
            "/api/accounts", json={"name": "Blocked"}, headers={"origin": "https://evil.example"}
        ).status_code
        == 403
    )
    db = next(app.dependency_overrides[get_db]())
    user = db.scalar(select(User).where(User.username == "person0"))
    assert user.password_hash.startswith("$argon2id$")
    assert db.get(Session, digest(client.cookies["session"])) is not None
    assert client.post("/api/auth/logout").status_code == 200
    assert client.get("/api/auth/me").status_code == 401
    client.get("/api/auth/csrf")
    client.headers["x-csrf-token"] = client.cookies["csrf"]
    assert (
        client.post(
            "/api/auth/login", json={"username": "person0", "password": "invalid password"}
        ).status_code
        == 401
    )
    response = client.post(
        "/api/auth/login", json={"username": "person0", "password": "strong test password"}
    )
    assert response.status_code == 200
    assert "HttpOnly" in response.headers.get("set-cookie")
    db.close()


def test_registration_can_be_disabled(clients):
    client, _ = clients
    settings.registration_enabled = False
    assert (
        client.post(
            "/api/auth/register", json={"username": "third", "password": "strong test password"}
        ).status_code
        == 403
    )


def test_multiple_users_have_independent_budgets_and_sessions(setup):
    client, other, account, _, expense, _ = setup
    month = "2026-10-01"
    client.post("/api/transactions", json=transaction(account, expense)).raise_for_status()
    budget = client.post("/api/budgets", json={"month": month, "category_id": expense, "amount": "150.00"})
    assert budget.status_code == 201
    assert other.get(f"/api/budgets?month={month}").json() == []
    assert other.delete(f"/api/budgets/{budget.json()['id']}").status_code == 404
    other_expense = next(c["id"] for c in other.get("/api/categories").json() if c["kind"] == "expense")
    assert other_expense != expense
    assert (
        other.post(
            "/api/budgets", json={"month": month, "category_id": other_expense, "amount": "300.00"}
        ).status_code
        == 201
    )
    assert client.get(f"/api/budgets?month={month}").json()[0]["amount"] == "150.00"
    assert other.get(f"/api/budgets?month={month}").json()[0]["amount"] == "300.00"

    # Signing into another account replaces the session and changes its data scope.
    old_session = client.cookies["session"]
    assert (
        client.post(
            "/api/auth/login", json={"username": "PERSON1", "password": "strong test password"}
        ).status_code
        == 200
    )
    client.headers["x-csrf-token"] = client.cookies["csrf"]
    assert client.cookies["session"] != old_session
    assert client.get("/api/auth/me").json()["username"] == "person1"
    assert client.get("/api/accounts").json() == []
    assert client.get("/api/transactions").json()["total"] == 0
    assert client.get(f"/api/budgets?month={month}").json()[0]["amount"] == "300.00"
    db = next(app.dependency_overrides[get_db]())
    assert db.get(Session, digest(old_session)) is None
    db.close()


def test_registration_remains_available_and_rejects_duplicate_usernames(clients):
    client, _ = clients
    assert client.get("/api/auth/csrf").json()["registration_enabled"] is True
    assert (
        client.post(
            "/api/auth/register", json={"username": "PERSON0", "password": "another strong password"}
        ).status_code
        == 409
    )
    assert (
        client.post(
            "/api/auth/register", json={"username": "third", "password": "another strong password"}
        ).status_code
        == 201
    )
    client.headers["x-csrf-token"] = client.cookies["csrf"]
    assert client.get("/api/auth/me").json()["username"] == "third"
    assert client.get("/api/accounts").json() == []
    assert len(client.get("/api/categories").json()) == 13


def test_session_expiration(clients):
    client, _ = clients
    db = next(app.dependency_overrides[get_db]())
    session = db.get(Session, digest(client.cookies["session"]))
    session.expires_at = datetime.now(timezone.utc) - timedelta(seconds=1)
    db.commit()
    assert client.get("/api/auth/me").status_code == 401
    db.close()


def test_isolation_and_foreign_records(setup):
    client, other, account, savings, expense, income = setup
    record = client.post("/api/transactions", json=transaction(account, expense)).json()
    assert other.get("/api/accounts").json() == []
    assert other.get("/api/transactions").json()["total"] == 0
    for verb in (other.put, other.delete):
        kwargs = {"json": transaction(account, expense)} if verb == other.put else {}
        assert verb(f"/api/transactions/{record['id']}", **kwargs).status_code == 404
    assert other.post("/api/transactions", json=transaction(account, expense)).status_code == 404
    assert other.delete(f"/api/accounts/{account}").status_code == 404
    assert (
        other.post(
            "/api/budgets", json={"month": "2026-10-01", "category_id": expense, "amount": "100.00"}
        ).status_code
        == 404
    )
    assert other.get("/api/dashboard?month=2026-10-01").json()["expenses"] == "0.00"
    assert "Groceries" not in other.get("/api/transactions/export").text


def test_decimal_crud_and_balances(setup):
    client, _, account, _, expense, income = setup
    record = client.post("/api/transactions", json=transaction(account, expense, amount="0.10")).json()
    client.post("/api/transactions", json=transaction(account, income, kind="income", amount="0.20"))
    assert client.get("/api/accounts").json()[0]["balance"] == "100.10"
    assert (
        client.put(
            f"/api/transactions/{record['id']}", json=transaction(account, expense, amount="0.30")
        ).status_code
        == 200
    )
    assert client.get("/api/accounts").json()[0]["balance"] == "99.90"
    assert client.delete(f"/api/transactions/{record['id']}").status_code == 200
    assert client.get("/api/accounts").json()[0]["balance"] == "100.20"


def test_transfer_atomic_balances_and_exclusion(setup):
    client, other, account, savings, _, _ = setup
    data = transaction(account, None, kind="transfer", to_account_id=savings, amount="35.25")
    record = client.post("/api/transactions", json=data).json()
    balances = client.get("/api/accounts").json()
    assert [a["balance"] for a in balances] == ["64.75", "35.25"]
    dashboard = client.get("/api/dashboard?month=2026-10-01").json()
    assert dashboard["balance"] == "100.00"
    assert dashboard["income"] == dashboard["expenses"] == "0.00"
    assert client.get(f"/api/transactions?account_id={savings}").json()["total"] == 1
    assert client.post("/api/transactions", json=data | {"to_account_id": 999999}).status_code == 404
    assert client.get("/api/accounts").json() == balances
    client.delete(f"/api/transactions/{record['id']}")
    assert [a["balance"] for a in client.get("/api/accounts").json()] == ["100.00", "0.00"]


def test_budgets_month_boundaries_and_reports(setup):
    client, _, account, _, expense, income = setup
    for day, kind, category, amount in [
        ("2026-09-30", "expense", expense, "5"),
        ("2026-10-01", "expense", expense, "20.25"),
        ("2026-10-31", "expense", expense, "30.25"),
        ("2026-11-01", "expense", expense, "9"),
        ("2026-10-15", "income", income, "200"),
    ]:
        assert (
            client.post(
                "/api/transactions", json=transaction(account, category, kind=kind, date=day, amount=amount)
            ).status_code
            == 201
        )
    for category in (None, expense):
        assert (
            client.post(
                "/api/budgets", json={"month": "2026-10-01", "category_id": category, "amount": "100"}
            ).status_code
            == 201
        )
    budgets = client.get("/api/budgets?month=2026-10-01").json()
    assert len(budgets) == 2
    assert all(b["spent"] == "50.50" and b["utilization"] == "50.50" for b in budgets)
    report = client.get("/api/reports?start=2026-10-01&end=2026-10-31").json()
    assert (report["income"], report["expenses"], report["savings"], report["savings_rate"]) == (
        "200.00",
        "50.50",
        "149.50",
        "74.75",
    )
    assert client.get("/api/transactions?start=2026-10-01&end=2026-10-31&page_size=2").json()["total"] == 3
    client.post("/api/budgets", json={"month": "2026-10-01", "amount": "80"})
    assert len(client.get("/api/budgets?month=2026-10-01").json()) == 2


@pytest.mark.parametrize(
    "changes",
    [
        {"amount": "0"},
        {"amount": "-1"},
        {"amount": "1.001"},
        {"amount": "NaN"},
        {"date": "2026-02-30"},
        {"description": ""},
        {"kind": "transfer"},
        {"to_account_id": 1},
        {"category_id": None},
    ],
)
def test_validation(setup, changes):
    client, _, account, _, expense, _ = setup
    assert client.post("/api/transactions", json=transaction(account, expense) | changes).status_code == 422


def test_deletion_guards_and_category_kind(setup):
    client, _, account, _, expense, income = setup
    client.post("/api/transactions", json=transaction(account, expense))
    assert client.delete(f"/api/accounts/{account}").status_code == 409
    assert client.delete(f"/api/categories/{expense}").status_code == 409
    assert (
        client.put(f"/api/categories/{expense}", json={"name": "Changed", "kind": "income"}).status_code
        == 409
    )
    assert client.post("/api/transactions", json=transaction(account, income)).status_code == 422
    assert (
        client.post(
            "/api/budgets", json={"month": "2026-10-01", "amount": "100", "category_id": income}
        ).status_code
        == 422
    )


def test_import_preview_commit_duplicates_and_formula_export(setup):
    client, _, account, _, expense, _ = setup
    body = {
        "account_id": account,
        "category_id": expense,
        "kind": "expense",
        "mapping": {"date": "when", "amount": "value", "description": "what"},
        "csv_text": "when,value,what\n2026-10-12,1.20,=FORMULA()\n2026-10-12,1.20,=FORMULA()\nbad,1.12,Invalid\n",
    }
    preview = client.post("/api/imports/preview", json=body).json()
    assert preview["failed"] == preview["duplicates"] == 1
    assert client.get("/api/transactions").json()["total"] == 0
    result = client.post("/api/imports/commit", json=body).json()
    assert result["imported"] == 1
    assert client.post("/api/imports/commit", json=body).json()["imported"] == 0
    assert "'=FORMULA()" in client.get("/api/transactions/export").text


def test_search_sort_and_pagination(setup):
    client, _, account, _, expense, _ = setup
    for amount in ("1.00", "3.00", "2.00"):
        client.post(
            "/api/transactions", json=transaction(account, expense, amount=amount, description="Coffee")
        )
    result = client.get("/api/transactions?search=coffee&sort=amount&order=asc&page_size=1&page=2").json()
    assert result["total"] == 3 and result["items"][0]["amount"] == "2.00"
    assert client.get("/api/transactions?search=%25").json()["total"] == 0


def test_login_rate_limit(clients):
    client, _ = clients
    for _ in range(18):
        client.post("/api/auth/login", json={"username": "unknown", "password": "invalid password"})
    assert (
        client.post(
            "/api/auth/login", json={"username": "unknown", "password": "invalid password"}
        ).status_code
        == 429
    )


def test_category_localization_preserves_custom_names(setup):
    client, _, account, _, expense, _ = setup
    categories = client.get("/api/categories").json()
    category = next(c for c in categories if c["id"] == expense)
    assert category["system_key"] == category["name"]
    client.post("/api/transactions", json=transaction(account, expense))
    report = client.get("/api/reports?start=2026-10-01&end=2026-10-31").json()
    assert report["categories"][0]["system_key"] == category["name"]
    assert (
        client.put(f"/api/categories/{expense}", json={"name": "Мои покупки", "kind": "expense"}).status_code
        == 200
    )
    updated = next(c for c in client.get("/api/categories").json() if c["id"] == expense)
    assert updated["name"] == "Мои покупки" and updated["system_key"] is None
    new_id = client.post("/api/categories", json={"name": "Personal category", "kind": "expense"}).json()[
        "id"
    ]
    custom = next(c for c in client.get("/api/categories").json() if c["id"] == new_id)
    assert custom["system_key"] is None
