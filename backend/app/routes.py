import secrets
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Literal
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
from sqlalchemy import func, or_, select, text
from sqlalchemy.orm import Session as DBSession

from app import auth, services as svc
from app.config import settings
from app.db import get_db
from app.models import Account, Budget, Category, Session, Transaction, User
from app.schemas import AccountIn, BudgetIn, CategoryIn, Credentials, ImportIn, TransactionIn

router = APIRouter(prefix="/api")


@router.get("/auth/csrf")
def csrf(request: Request, response: Response, db: DBSession = Depends(get_db)):
    # Preserve an existing session-bound token across page loads.
    token = request.cookies.get("csrf")
    session = db.get(Session, auth.digest(request.cookies.get("session", "")))
    if not token or (session and session.csrf_hash != auth.digest(token)):
        token = secrets.token_urlsafe(32)
        if session:
            session.csrf_hash = auth.digest(token)
            db.commit()
    auth.set_csrf(response, token)
    return {"csrf": token, "registration_enabled": settings.registration_enabled or not auth.any_users(db)}


@router.post("/auth/register", dependencies=[Depends(auth.csrf_check)], status_code=201)
def register(data: Credentials, request: Request, response: Response, db: DBSession = Depends(get_db)):
    auth.throttle(db, request)
    if db.bind.dialect.name == "postgresql":
        db.execute(text("SELECT pg_advisory_xact_lock(471992)"))
    if auth.any_users(db) and not settings.registration_enabled:
        raise HTTPException(403, "Registration is disabled")
    if db.scalar(select(User.id).where(User.username == data.username.lower())):
        raise HTTPException(409, "Username is unavailable")
    user = User(username=data.username.lower(), password_hash=auth.hasher.hash(data.password))
    db.add(user)
    db.flush()
    auth.default_categories(db, user.id)
    auth.start_session(db, user, response, request)
    return {"id": user.id, "username": user.username}


@router.post("/auth/login", dependencies=[Depends(auth.csrf_check)])
def login(data: Credentials, request: Request, response: Response, db: DBSession = Depends(get_db)):
    auth.throttle(db, request)
    user = db.scalar(select(User).where(User.username == data.username.lower()))
    valid = auth.verify(data.password, user.password_hash if user else auth.DUMMY_HASH)
    if not user or not valid:
        raise HTTPException(401, "Invalid username or password")
    if auth.hasher.check_needs_rehash(user.password_hash):
        user.password_hash = auth.hasher.hash(data.password)
    auth.start_session(db, user, response, request)
    return {"id": user.id, "username": user.username}


@router.post("/auth/logout")
def logout(request: Request, response: Response, user=Depends(auth.current_user), db=Depends(get_db)):
    session = db.get(Session, auth.digest(request.cookies.get("session", "")))
    if session:
        db.delete(session)
        db.commit()
    response.delete_cookie("session")
    response.delete_cookie("csrf")
    return {"ok": True}


@router.get("/auth/me")
def me(user=Depends(auth.current_user)):
    return {
        "id": user.id,
        "username": user.username,
        "currency": settings.currency,
        "timezone": settings.display_timezone,
    }


@router.get("/accounts")
def accounts(user=Depends(auth.current_user), db=Depends(get_db)):
    return svc.account_list(db, user.id)


@router.post("/accounts", status_code=201)
def create_account(data: AccountIn, user=Depends(auth.current_user), db=Depends(get_db)):
    record = Account(user_id=user.id, **data.model_dump())
    db.add(record)
    db.commit()
    return {"id": record.id}


@router.put("/accounts/{record_id}")
def edit_account(record_id: int, data: AccountIn, user=Depends(auth.current_user), db=Depends(get_db)):
    record = svc.owned(db, Account, record_id, user.id)
    for key, value in data.model_dump().items():
        setattr(record, key, value)
    db.commit()
    return {"id": record.id}


@router.delete("/accounts/{record_id}")
def delete_account(record_id: int, user=Depends(auth.current_user), db=Depends(get_db)):
    record = svc.owned(db, Account, record_id, user.id)
    if db.scalar(
        select(Transaction.id)
        .where(or_(Transaction.account_id == record_id, Transaction.to_account_id == record_id))
        .limit(1)
    ):
        raise HTTPException(409, "An account with transactions cannot be deleted")
    db.delete(record)
    db.commit()
    return {"ok": True}


@router.get("/categories")
def categories(user=Depends(auth.current_user), db=Depends(get_db)):
    return [
        {"id": c.id, "name": c.name, "kind": c.kind, "system_key": c.system_key}
        for c in db.scalars(select(Category).where(Category.user_id == user.id).order_by(Category.name))
    ]


@router.post("/categories", status_code=201)
def create_category(data: CategoryIn, user=Depends(auth.current_user), db=Depends(get_db)):
    record = Category(user_id=user.id, **data.model_dump())
    db.add(record)
    db.commit()
    return {"id": record.id}


@router.put("/categories/{record_id}")
def edit_category(record_id: int, data: CategoryIn, user=Depends(auth.current_user), db=Depends(get_db)):
    record = svc.owned(db, Category, record_id, user.id)
    if data.kind != record.kind and (
        db.scalar(select(Transaction.id).where(Transaction.category_id == record_id).limit(1))
        or db.scalar(select(Budget.id).where(Budget.category_id == record_id).limit(1))
    ):
        raise HTTPException(409, "Cannot change the type of a category in use")
    if record.name != data.name or record.kind != data.kind:
        record.system_key = None
    record.name, record.kind = data.name, data.kind
    db.commit()
    return {"id": record.id}


@router.delete("/categories/{record_id}")
def delete_category(record_id: int, user=Depends(auth.current_user), db=Depends(get_db)):
    record = svc.owned(db, Category, record_id, user.id)
    if db.scalar(select(Transaction.id).where(Transaction.category_id == record_id).limit(1)) or db.scalar(
        select(Budget.id).where(Budget.category_id == record_id).limit(1)
    ):
        raise HTTPException(409, "A category in use cannot be deleted")
    db.delete(record)
    db.commit()
    return {"ok": True}


def filters(
    start: date | None = None,
    end: date | None = None,
    account_id: int | None = None,
    category_id: int | None = None,
    kind: Literal["income", "expense", "transfer"] | None = None,
    search: str | None = Query(None, max_length=250),
):
    if start and end and start > end:
        raise HTTPException(422, "End date must follow start date")
    return dict(
        start=start, end=end, account_id=account_id, category_id=category_id, kind=kind, search=search
    )


@router.get("/transactions")
def transactions(
    params=Depends(filters),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    sort: Literal["date", "amount", "description"] = "date",
    order: Literal["asc", "desc"] = "desc",
    user=Depends(auth.current_user),
    db=Depends(get_db),
):
    query = svc.filtered_transactions(user.id, **params)
    count = db.scalar(select(func.count()).select_from(query.subquery()))
    column = getattr(Transaction, sort)
    query = query.order_by(column.desc() if order == "desc" else column.asc(), Transaction.id.desc())
    return {
        "items": [
            svc.transaction_dict(t) for t in db.scalars(query.offset((page - 1) * page_size).limit(page_size))
        ],
        "total": count,
        "page": page,
        "page_size": page_size,
    }


@router.get("/transactions/export")
def export_transactions(params=Depends(filters), user=Depends(auth.current_user), db=Depends(get_db)):
    rows = db.scalars(svc.filtered_transactions(user.id, **params).order_by(Transaction.date, Transaction.id))
    names = {a["id"]: a["name"] for a in svc.account_list(db, user.id)}
    cats = dict(db.execute(select(Category.id, Category.name).where(Category.user_id == user.id)).all())
    output = svc.csv_output(
        ["date", "description", "kind", "amount", "account", "destination", "category", "notes"],
        (
            (
                t.date,
                t.description,
                t.kind,
                svc.money(t.amount),
                names[t.account_id],
                names.get(t.to_account_id, ""),
                cats.get(t.category_id, ""),
                t.notes,
            )
            for t in rows
        ),
    )
    return Response(
        output,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="transactions.csv"'},
    )


@router.post("/transactions", status_code=201)
def create_transaction(data: TransactionIn, user=Depends(auth.current_user), db=Depends(get_db)):
    svc.validate_transaction(db, data, user.id)
    record = Transaction(user_id=user.id, **data.model_dump())
    db.add(record)
    db.commit()
    return svc.transaction_dict(record)


@router.put("/transactions/{record_id}")
def edit_transaction(
    record_id: int, data: TransactionIn, user=Depends(auth.current_user), db=Depends(get_db)
):
    record = svc.owned(db, Transaction, record_id, user.id)
    svc.validate_transaction(db, data, user.id)
    for key, value in data.model_dump().items():
        setattr(record, key, value)
    db.commit()
    return svc.transaction_dict(record)


@router.delete("/transactions/{record_id}")
def delete_transaction(record_id: int, user=Depends(auth.current_user), db=Depends(get_db)):
    db.delete(svc.owned(db, Transaction, record_id, user.id))
    db.commit()
    return {"ok": True}


@router.post("/imports/preview")
def preview_import(data: ImportIn, user=Depends(auth.current_user), db=Depends(get_db)):
    return svc.import_rows(db, user.id, data)


@router.post("/imports/commit")
def commit_import(data: ImportIn, user=Depends(auth.current_user), db=Depends(get_db)):
    return svc.import_rows(db, user.id, data, commit=True)


@router.get("/budgets")
def budgets(month: date, user=Depends(auth.current_user), db=Depends(get_db)):
    return svc.budget_list(db, user.id, month.replace(day=1))


@router.post("/budgets", status_code=201)
def create_budget(data: BudgetIn, user=Depends(auth.current_user), db=Depends(get_db)):
    if data.category_id is not None and svc.owned(db, Category, data.category_id, user.id).kind != "expense":
        raise HTTPException(422, "Budgets require expense categories")
    record = db.scalar(
        select(Budget).where(
            Budget.user_id == user.id, Budget.month == data.month, Budget.category_id == data.category_id
        )
    )
    if record:
        record.amount = data.amount
    else:
        record = Budget(user_id=user.id, **data.model_dump())
        db.add(record)
    db.commit()
    return {"id": record.id}


@router.delete("/budgets/{record_id}")
def delete_budget(record_id: int, user=Depends(auth.current_user), db=Depends(get_db)):
    db.delete(svc.owned(db, Budget, record_id, user.id))
    db.commit()
    return {"ok": True}


@router.get("/reports")
def reports(start: date, end: date, user=Depends(auth.current_user), db=Depends(get_db)):
    report = svc.analytics(db, user.id, start, end)
    span = end - start + timedelta(days=1)
    report["previous"] = svc.analytics(db, user.id, start - span, start - timedelta(days=1))
    report["budgets"] = svc.budget_list(db, user.id, start.replace(day=1))
    return report


@router.get("/reports/export")
def export_reports(start: date, end: date, user=Depends(auth.current_user), db=Depends(get_db)):
    report = svc.analytics(db, user.id, start, end)
    rows = [
        (m["month"], m["income"], m["expense"], svc.money(Decimal(m["income"]) - Decimal(m["expense"])))
        for m in report["months"]
    ]
    return Response(
        svc.csv_output(["month", "income", "expenses", "net_savings"], rows),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="report.csv"'},
    )


@router.get("/dashboard")
def dashboard(month: date | None = None, user=Depends(auth.current_user), db=Depends(get_db)):
    month = (month or datetime.now(ZoneInfo(settings.display_timezone)).date()).replace(day=1)
    end = svc.next_month(month) - timedelta(days=1)
    start = month
    for _ in range(5):
        start = svc.previous_month(start)
    accounts = svc.account_list(db, user.id)
    return {
        **svc.analytics(db, user.id, month, end),
        "month": month.isoformat(),
        "balance": svc.money(sum((Decimal(a["balance"]) for a in accounts), svc.ZERO)),
        "trends": svc.analytics(db, user.id, start, end)["months"],
        "budgets": svc.budget_list(db, user.id, month),
        "accounts": accounts,
        "recent": [
            svc.transaction_dict(t)
            for t in db.scalars(
                select(Transaction)
                .where(Transaction.user_id == user.id)
                .order_by(Transaction.date.desc(), Transaction.id.desc())
                .limit(5)
            )
        ],
    }
