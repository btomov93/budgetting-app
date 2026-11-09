# Backend local development

Requirements: Python 3.12 and an existing PostgreSQL 16 development database. Database provisioning is managed separately.

From the repository root:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -c backend/constraints.txt -e './backend[dev]'
Copy-Item backend/.env.example backend/.env
```

Edit `backend/.env` with your development `DATABASE_URL`. Use `ALLOWED_ORIGIN=http://localhost:5173` for the Vite frontend. Do not commit `.env`.

```powershell
cd backend
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Users can register through the frontend with a unique username (3–80 letters, digits, `_`, `.`, or `-`) and a password of 12–128 characters. Each account starts with its own default categories and empty accounts, transactions, and budgets. Usernames are case-insensitive. Existing accounts and financial data need no migration for multiple users.

Registration is enabled by default. Existing installations that explicitly set `REGISTRATION_ENABLED=false` must change it to `true` in the API environment and restart the API to allow sign-ups. To close registration after the first user, set it to `false`. You can still create accounts locally with `python -m app.create_user`.

Tests and lint:

```powershell
pytest -q
ruff check .
```

The default test suite uses disposable SQLite databases. To exercise PostgreSQL, set `TEST_DATABASE_URL` to a disposable PostgreSQL database; tests reset application tables. Never use a real financial database for tests.

## Category localization migration

Run `alembic upgrade head` before using the bilingual frontend. Migration `e284ab10c902` adds a nullable `system_key` to categories. Default categories receive a stable translation key; custom categories return their literal names. Renaming a default category clears its key. Historical categories with an exact default name/type are identified as defaults because the old schema stored no separate identity.

API monetary values and transaction kinds stay language-neutral: decimal strings, `income`, `expense`, and `transfer`. The frontend localizes their display without modifying stored financial data.
