import hashlib
import secrets
from datetime import datetime, timedelta, timezone

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Depends, HTTPException, Request, Response
from sqlalchemy import delete, select, text
from sqlalchemy.orm import Session as DBSession

from app.config import settings
from app.db import get_db
from app.models import Category, LoginAttempt, Session, User

hasher = PasswordHasher()
DUMMY_HASH = hasher.hash(secrets.token_urlsafe(32))


def digest(value: str):
    return hashlib.sha256(value.encode()).hexdigest()


def aware(value):
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


def csrf_check(request: Request):
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        origin = request.headers.get("origin")
        cookie = request.cookies.get("csrf", "")
        header = request.headers.get("x-csrf-token", "")
        if origin != settings.allowed_origin or not cookie or not secrets.compare_digest(cookie, header):
            raise HTTPException(403, "Invalid origin or CSRF token. Refresh the page and try again.")


def current_user(request: Request, db: DBSession = Depends(get_db)):
    token = request.cookies.get("session", "")
    session = db.get(Session, digest(token)) if token else None
    if not session or aware(session.expires_at) <= datetime.now(timezone.utc):
        raise HTTPException(401, "Please sign in")
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        csrf_check(request)
        if digest(request.headers.get("x-csrf-token", "")) != session.csrf_hash:
            raise HTTPException(403, "Invalid session CSRF token")
    return db.get(User, session.user_id)


def set_csrf(response: Response, token: str):
    response.set_cookie(
        "csrf",
        token,
        secure=settings.cookie_secure,
        httponly=False,
        samesite="strict",
        max_age=settings.session_hours * 3600,
    )


def start_session(db, user, response, request):
    db.execute(delete(Session).where(Session.expires_at < datetime.now(timezone.utc)))
    old = request.cookies.get("session")
    if old:
        db.execute(delete(Session).where(Session.token_hash == digest(old)))
    token, csrf = secrets.token_urlsafe(48), secrets.token_urlsafe(32)
    db.add(
        Session(
            token_hash=digest(token),
            user_id=user.id,
            csrf_hash=digest(csrf),
            expires_at=datetime.now(timezone.utc) + timedelta(hours=settings.session_hours),
        )
    )
    db.commit()
    response.set_cookie(
        "session",
        token,
        secure=settings.cookie_secure,
        httponly=True,
        samesite="strict",
        max_age=settings.session_hours * 3600,
    )
    set_csrf(response, csrf)


def throttle(db, request):
    # Direct peer address; never trust unconfigured forwarded headers.
    key = digest(request.client.host if request.client else "unknown")
    if db.bind.dialect.name == "postgresql":
        db.execute(text("SELECT pg_advisory_xact_lock(:key)"), {"key": int(key[:15], 16)})
    attempt = db.get(LoginAttempt, key)
    now = datetime.now(timezone.utc)
    if not attempt:
        attempt = LoginAttempt(key=key, count=0, window_start=now)
        db.add(attempt)
    if aware(attempt.window_start) < now - timedelta(minutes=15):
        attempt.count, attempt.window_start = 0, now
    if attempt.count >= 20:
        raise HTTPException(429, "Too many sign-in attempts. Try again in 15 minutes.")
    attempt.count += 1
    db.commit()


def verify(password, hashed):
    try:
        return hasher.verify(hashed, password)
    except (VerificationError, InvalidHashError):
        return False


def default_categories(db, user_id):
    for name in ["Salary", "Other income"]:
        db.add(Category(user_id=user_id, name=name, kind="income", system_key=name))
    for name in [
        "Groceries",
        "Restaurants",
        "Housing",
        "Utilities",
        "Transportation",
        "Shopping",
        "Healthcare",
        "Entertainment",
        "Subscriptions",
        "Education",
        "Other",
    ]:
        db.add(Category(user_id=user_id, name=name, kind="expense", system_key=name))


def any_users(db):
    return db.scalar(select(User.id).limit(1)) is not None
