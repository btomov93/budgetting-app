# Hearth — personal budgeting

![Hearth homelab architecture](docs/architecture/hearth-architecture-refined.png)

A personal budgeting application built with React, TypeScript, Vite, Tailwind CSS, FastAPI, SQLAlchemy, Alembic, and PostgreSQL. The interface supports English and Bulgarian, with a flag switch and light/dark mode.

## Local development

Run the frontend and backend separately in two terminals:

1. Follow [backend setup](backend/README.md) to install Python dependencies, configure an existing PostgreSQL development database using backend/.env.example, apply migrations, and start the API at http://localhost:8000.
2. Follow [frontend setup](frontend/README.md) to install JavaScript dependencies and start Vite at http://localhost:5173.
3. Open http://localhost:5173 and choose **New here? Create your account**. Each user has their own username, password, accounts, categories, transactions, and budgets. Sign out to sign in as another user; existing users and their data are preserved.

Registration is enabled by default. For an existing installation with `REGISTRATION_ENABLED=false`, set it to `true` in the backend environment and restart the API to show account creation on the sign-in page. Set it to `false` to close registration after the first account; additional users can still be created with `python -m app.create_user` from the backend directory.

API documentation: http://localhost:8000/api/docs. Set ALLOWED_ORIGIN to the exact frontend browser origin. Keep local .env files untracked.

## Features

- Secure authentication with Argon2id passwords, hashed server-side sessions, CSRF protection, and sign-in throttling.
- Accounts, categories, income, expenses, atomic transfers, and calculated balances.
- Monthly budgets, dashboard charts, reports, filters, and CSV import/export.
- English/Bulgarian UI with persisted language choice; custom user data stays unchanged.
- Responsive navigation, accessible forms, and light/dark themes.

Financial amounts use PostgreSQL NUMERIC(18,2), Python Decimal, and decimal strings in JSON. All accounts use EUR. Ledger dates are date-only values.

## Application structure

- backend/app/: authentication, models, validation, REST API, and financial calculations.
- backend/migrations/: versioned application database schema.
- backend/tests/: API integration and business behavior tests.
- backend/constraints.txt and backend/pyproject.toml: Python dependencies.
- frontend/src/: application shell, pages, forms, charts, translations, and tests.
- frontend/package.json and frontend/pnpm-lock.yaml: JavaScript dependencies.

## Validation

From backend with the Python environment active: run ruff check . and pytest -q.
From frontend: run pnpm typecheck, pnpm lint, pnpm test, and pnpm build.

Backend tests use isolated SQLite databases by default. TEST_DATABASE_URL can point to a disposable PostgreSQL database; tests reset application tables, so never use a database containing real data. Apply schema updates with alembic upgrade head.

## Current limitations

CSV duplicate detection is heuristic and does not guarantee idempotency during simultaneous imports. Account recovery, recurring transactions, financial goals, and shared household ledgers are not implemented. Browser-native date/file controls may follow the operating-system language.
