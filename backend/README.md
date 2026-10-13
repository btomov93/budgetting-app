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

The first user can register through the frontend. For additional local accounts when registration is disabled: `python -m app.create_user`.

Tests and lint:

```powershell
pytest -q
ruff check .
```

The default test suite uses disposable SQLite databases. To exercise PostgreSQL, set `TEST_DATABASE_URL` to a disposable PostgreSQL database; tests reset application tables. Never use a real financial database for tests.

## Category localization migration

Run `alembic upgrade head` before using the bilingual frontend. Migration `e284ab10c902` adds a nullable `system_key` to categories. Default categories receive a stable translation key; custom categories return their literal names. Renaming a default category clears its key. Historical categories with an exact default name/type are identified as defaults because the old schema stored no separate identity.

API monetary values and transaction kinds stay language-neutral: decimal strings, `income`, `expense`, and `transfer`. The frontend localizes their display without modifying stored financial data.
