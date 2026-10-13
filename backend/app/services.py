import csv
import io
from datetime import date
from decimal import Decimal

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import func, or_, select

from app.models import Account, Budget, Category, Transaction
from app.schemas import TransactionIn

ZERO = Decimal("0.00")


def money(value):
    return format(value or ZERO, ".2f")


def owned(db, model, record_id, user_id):
    record = db.scalar(select(model).where(model.id == record_id, model.user_id == user_id))
    if record is None:
        raise HTTPException(404, "Record not found")
    return record


def transaction_dict(t):
    return {
        "id": t.id,
        "account_id": t.account_id,
        "to_account_id": t.to_account_id,
        "category_id": t.category_id,
        "kind": t.kind,
        "amount": money(t.amount),
        "date": t.date.isoformat(),
        "description": t.description,
        "notes": t.notes,
    }


def validate_transaction(db, data, user_id):
    owned(db, Account, data.account_id, user_id)
    if data.to_account_id is not None:
        owned(db, Account, data.to_account_id, user_id)
    if data.category_id is not None:
        category = owned(db, Category, data.category_id, user_id)
        if category.kind != data.kind:
            raise HTTPException(422, "Category type must match transaction type")


def account_list(db, user_id):
    accounts = db.scalars(select(Account).where(Account.user_id == user_id).order_by(Account.id)).all()
    balances = {a.id: a.opening_balance for a in accounts}
    totals = db.execute(
        select(Transaction.account_id, Transaction.kind, func.sum(Transaction.amount))
        .where(Transaction.user_id == user_id)
        .group_by(Transaction.account_id, Transaction.kind)
    ).all()
    for account_id, kind, amount in totals:
        balances[account_id] += amount if kind == "income" else -amount
    for account_id, amount in db.execute(
        select(Transaction.to_account_id, func.sum(Transaction.amount))
        .where(Transaction.user_id == user_id, Transaction.kind == "transfer")
        .group_by(Transaction.to_account_id)
    ):
        balances[account_id] += amount
    return [
        {
            "id": a.id,
            "name": a.name,
            "type": a.type,
            "opening_balance": money(a.opening_balance),
            "balance": money(balances[a.id]),
        }
        for a in accounts
    ]


def next_month(month):
    return date(month.year + (month.month == 12), month.month % 12 + 1, 1)


def previous_month(month):
    return date(month.year - (month.month == 1), (month.month - 2) % 12 + 1, 1)


def budget_list(db, user_id, month):
    budgets = db.scalars(select(Budget).where(Budget.user_id == user_id, Budget.month == month)).all()
    spending = dict(
        db.execute(
            select(Transaction.category_id, func.sum(Transaction.amount))
            .where(
                Transaction.user_id == user_id,
                Transaction.kind == "expense",
                Transaction.date >= month,
                Transaction.date < next_month(month),
            )
            .group_by(Transaction.category_id)
        ).all()
    )
    total = sum(spending.values(), ZERO)
    return [
        {
            "id": b.id,
            "month": b.month.isoformat(),
            "category_id": b.category_id,
            "amount": money(b.amount),
            "spent": money(total if b.category_id is None else spending.get(b.category_id, ZERO)),
            "utilization": money(
                (total if b.category_id is None else spending.get(b.category_id, ZERO)) / b.amount * 100
            ),
        }
        for b in budgets
    ]


def filtered_transactions(
    user_id, start=None, end=None, account_id=None, category_id=None, kind=None, search=None
):
    query = select(Transaction).where(Transaction.user_id == user_id)
    if start:
        query = query.where(Transaction.date >= start)
    if end:
        query = query.where(Transaction.date <= end)
    if account_id:
        query = query.where(
            or_(Transaction.account_id == account_id, Transaction.to_account_id == account_id)
        )
    if category_id:
        query = query.where(Transaction.category_id == category_id)
    if kind:
        query = query.where(Transaction.kind == kind)
    if search:
        query = query.where(Transaction.description.icontains(search, autoescape=True))
    return query


def analytics(db, user_id, start, end):
    if end < start or (end - start).days > 3660:
        raise HTTPException(422, "Select a date range of up to ten years")
    transactions = db.scalars(filtered_transactions(user_id, start, end)).all()
    income, expense = ZERO, ZERO
    categories, months = {}, {}
    month = start.replace(day=1)
    while month <= end:
        months[month.strftime("%Y-%m")] = {"income": ZERO, "expense": ZERO}
        month = next_month(month)
    for t in transactions:
        if t.kind == "transfer":
            continue
        months[t.date.strftime("%Y-%m")][t.kind] += t.amount
        if t.kind == "income":
            income += t.amount
        else:
            expense += t.amount
            categories[t.category_id] = categories.get(t.category_id, ZERO) + t.amount
    names = {c.id: c for c in db.scalars(select(Category).where(Category.user_id == user_id))}
    return {
        "income": money(income),
        "expenses": money(expense),
        "savings": money(income - expense),
        "savings_rate": money((income - expense) / income * 100 if income else ZERO),
        "categories": [
            {"name": names[k].name, "system_key": names[k].system_key, "amount": money(v)}
            for k, v in categories.items()
        ],
        "months": [
            {"month": k, **{name: money(v) for name, v in values.items()}} for k, values in months.items()
        ],
    }


def safe_cell(value):
    value = str(value)
    return (
        "'" + value
        if value.lstrip().startswith(("=", "+", "-", "@")) or value.startswith(("\t", "\r"))
        else value
    )


def csv_output(headers, rows):
    output = io.StringIO(newline="")
    writer = csv.writer(output)
    writer.writerow(headers)
    writer.writerows([[safe_cell(v) for v in row] for row in rows])
    return output.getvalue()


def import_rows(db, user_id, data, commit=False):
    owned(db, Account, data.account_id, user_id)
    category = owned(db, Category, data.category_id, user_id)
    if category.kind != data.kind:
        raise HTTPException(422, "Category type must match import type")
    if not all(data.mapping.get(key) for key in ("date", "amount", "description")):
        raise HTTPException(422, "Map date, amount and description columns")
    reader = csv.DictReader(io.StringIO(data.csv_text.lstrip("\ufeff")))
    if not reader.fieldnames or any(v not in reader.fieldnames for v in data.mapping.values() if v):
        raise HTTPException(422, "Mapped columns must exist in the CSV header")
    results, imported, seen = [], 0, set()
    try:
        for index, row in enumerate(reader, 2):
            if index > 1001:
                raise HTTPException(422, "Import at most 1,000 rows at a time")
            try:
                payload = TransactionIn(
                    account_id=data.account_id,
                    category_id=data.category_id,
                    kind=data.kind,
                    date=row.get(data.mapping["date"], ""),
                    amount=row.get(data.mapping["amount"], ""),
                    description=row.get(data.mapping["description"], ""),
                    notes=row.get(data.mapping.get("notes"), "") or "",
                )
                key = (payload.date, payload.amount, payload.description)
                duplicate = (
                    key in seen
                    or db.scalar(
                        select(Transaction.id)
                        .where(
                            Transaction.user_id == user_id,
                            Transaction.account_id == payload.account_id,
                            Transaction.date == payload.date,
                            Transaction.amount == payload.amount,
                            Transaction.description == payload.description,
                            Transaction.kind == payload.kind,
                        )
                        .limit(1)
                    )
                    is not None
                )
                seen.add(key)
                status = "duplicate" if duplicate else "valid"
                if commit and (not duplicate or not data.skip_duplicates):
                    db.add(Transaction(user_id=user_id, **payload.model_dump()))
                    imported += 1
                    status = "imported"
                results.append({"row": index, "status": status, "description": payload.description})
            except (ValidationError, ValueError, TypeError):
                results.append(
                    {
                        "row": index,
                        "status": "error",
                        "error": "Check ISO date, positive decimal amount and description",
                    }
                )
    except csv.Error as exc:
        raise HTTPException(422, "Malformed CSV") from exc
    if commit:
        db.commit()
    return {
        "rows": results,
        "imported": imported,
        "failed": sum(r["status"] == "error" for r in results),
        "duplicates": sum(r["status"] == "duplicate" for r in results),
    }
