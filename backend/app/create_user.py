"""Interactive local account creation, including when public registration is disabled."""

from getpass import getpass

from sqlalchemy import select

from app.auth import default_categories, hasher
from app.db import SessionLocal
from app.models import User
from app.schemas import Credentials


def main():
    username = input("Username: ").strip()
    password = getpass("Password (12+ characters): ")
    if password != getpass("Confirm password: "):
        raise SystemExit("Passwords do not match")
    try:
        credentials = Credentials(username=username, password=password)
    except ValueError:
        raise SystemExit(
            "Use a 3–80 character username (letters, digits, _, ., -) and a 12–128 character password."
        ) from None
    with SessionLocal() as db:
        if db.scalar(select(User.id).where(User.username == credentials.username.lower())):
            raise SystemExit("Username already exists")
        user = User(username=credentials.username.lower(), password_hash=hasher.hash(credentials.password))
        db.add(user)
        db.flush()
        default_categories(db, user.id)
        db.commit()
    print("Account created. Sign in through the web application.")


if __name__ == "__main__":
    main()
