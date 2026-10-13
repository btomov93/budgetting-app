# Hearth — personal budgeting

A self-hosted personal finance application: React/TypeScript, Vite, Tailwind, FastAPI, SQLAlchemy, Alembic and PostgreSQL 16. Default currency EUR; display timezone Europe/Sofia. No cloud account required. No sample financial data is loaded at startup.

## Run with Docker Compose

Requirements: Docker Engine/Desktop with Compose v2, and a free local port 8080.

```powershell
Copy-Item .env.example .env
```

Generate a URL-safe password, for example with `python -c "import secrets; print(secrets.token_urlsafe(32))"`. Edit `.env`: replace BOTH password placeholders (`POSTGRES_PASSWORD` and the password inside `DATABASE_URL`) with that same value. Keep `.env` untracked. Bash users can use `cp .env.example .env`.

```bash
docker compose up --build -d
docker compose ps
```

Open **http://localhost:8080**. Choose **Create your account** on first run, then create your first account with its opening balance. Default categories are created for each user. Registration automatically closes after the first user because `REGISTRATION_ENABLED=false`. No default login/password exists.

Compose binds only to loopback by default. The database and API have no published host ports. A separate migration container runs before the API becomes available. For shared LAN access, configure HTTPS and the exact `ALLOWED_ORIGIN`, set `COOKIE_SECURE=true`, and intentionally change the frontend port binding. Create the first user before exposing a new instance to other people.

Alternative interactive account creation (also works when browser registration is disabled):

```bash
docker compose exec backend python -m app.create_user
```

Operations:

```bash
docker compose run --rm migrate                 # apply migrations
docker compose logs --tail=100 backend frontend # inspect logs
docker compose --profile test run --build --rm backend-tests
docker compose down                            # keep database volume
```

`docker compose down -v` deletes the database volume. Do not use it to troubleshoot valuable data.

## Features

- Argon2id passwords; opaque, hashed server-side sessions; HTTP-only session cookie; Strict SameSite; session-bound CSRF tokens and exact Origin checks; configurable Secure cookies; database-backed sign-in rate limiting.
- Account, category, and transaction create/edit/delete; user isolation; date/account/category/type/search filters; pagination and sorting; protected deletion of records still referenced.
- Transfers stored as one atomic transaction with source and destination. They affect both balances and are excluded from income, expense, and savings totals.
- Current balances derived from opening balances plus the ledger, rather than mutable cached balances.
- Overall and category monthly budgets, editable limits, utilization and threshold alerts, month/year selection.
- Database-backed dashboard: current balance, selected-month income/expenses/savings/rate, six-month cash flow, category chart, recent activity, budgets.
- Reports: arbitrary ranges up to ten years, monthly breakdown, category spending, savings rate, preceding equal-duration comparison, and budget performance for the first selected month (explicitly labeled as a full-month metric).
- Filtered transaction CSV export and monthly report CSV export. Spreadsheet formula prefixes are escaped on export.
- CSV upload, exact header mapping, preview, validation, likely-duplicate detection, optional skipping, and row-level results. One account/category/type per batch; 1,000 rows and 1 MB maximum. Transfers are entered through the transaction form, not imported.
- Responsive sidebar/mobile navigation, dark/light mode, charts, loading/empty/error states, labeled forms, keyboard-friendly native dialogs.

Financial values are PostgreSQL `NUMERIC(18,2)`, Python `Decimal`, and decimal strings in JSON. Frontend money formatting uses integer values; numeric conversion occurs only for chart coordinates and progress widths. Dates are date-only ledger values, so they do not shift at UTC boundaries. All accounts use EUR; changing to multiple currencies would require explicit accounting changes, not just changing a symbol.

## Architecture and files

```text
backend/
  app/config.py             environment configuration
  app/db.py                 engine and request-scoped sessions
  app/models.py             relational schema and constraints
  app/schemas.py            strict request validation
  app/auth.py               sessions, CSRF, password verification, throttling
  app/services.py           balances, aggregates, CSV business logic
  app/routes.py             authenticated REST endpoints
  app/main.py               health, metrics, request logging
  app/create_user.py        interactive local user provisioning
  migrations/              versioned Alembic schema
  tests/                   authentication, accounting, isolation, validation tests
  constraints.txt          tested Python dependency versions
frontend/
  src/main.tsx              authentication and application shell
  src/pages.tsx             seven API-backed application screens
  src/forms.tsx             editing and import workflows
  src/components.tsx        reusable UI, charts, ledger, budgets
  src/api.ts                API client, exact money formatting, date helpers
  src/styles.css            responsive light/dark design
  src/app.test.tsx          interaction and precision tests
  nginx.conf               same-origin reverse proxy and security headers
compose.yaml               local PostgreSQL/API/frontend/migration stack
kubernetes/base/           Kustomize resources for future k3s deployment
.github/workflows/         CI and manual GHCR publishing
```

Existing `infrastructure/` files are independent and were not modified by this implementation. No VM, Terraform state, networking, or remote deployment changes are needed to run locally. `.gitignore` was extended for application artifacts and secrets.

## Development without containers

Run PostgreSQL 16 locally or in a disposable dev container. Copy `backend/.env.example` to `backend/.env`; set a valid database URL and `ALLOWED_ORIGIN=http://localhost:5173`.

```bash
python -m venv .venv
# PowerShell: .venv\Scripts\Activate.ps1
# Bash: source .venv/bin/activate
pip install -c backend/constraints.txt -e './backend[dev]'
cd backend
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In another terminal (Node 22 and pnpm 11):

```bash
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Open http://localhost:5173. Vite forwards `/api` to the backend. The production nginx image uses the same API paths. No frontend API URL is hardcoded to a remote host.

API docs: http://localhost:8080/api/docs (Compose), or http://localhost:8000/api/docs (native). Swagger UI assets come from its upstream CDN (allowed only on the docs route); `/api/openapi.json` is available without Internet access. Mutations require both the CSRF cookie/header and configured Origin; the application handles this automatically.

## Tests and validation

```bash
# From backend, with virtual environment active:
ruff check .
pytest -q
alembic upgrade head
alembic check

# From frontend:
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Default backend tests use isolated SQLite databases for fast local checks. To exercise PostgreSQL, set `TEST_DATABASE_URL` to a **disposable test database** before `pytest`. Tests create and drop application tables; never point them at real data. CI uses PostgreSQL 16 and checks migration upgrade, schema drift, downgrade, and re-upgrade before API tests.

Validation performed during implementation:

- 20 backend tests passed locally against SQLite; authentication, expiration, CSRF/origin, registration closure, rate limiting, isolation, CRUD, decimal arithmetic, transfers and reversal, month boundaries, budgets, validation, CSV and pagination.
- 6 frontend tests passed; decimal display, leap-year filters, form payloads, transfer selection, error retention and overspending.
- Backend/frontend lint and TypeScript passed; production build succeeded.
- Fresh SQLite migration, schema drift check, downgrade and re-upgrade succeeded.
- Browser sign-in, account creation, transaction creation, budget utilization, chart labels, dark/light mode, and mobile navigation verified against an isolated local API/database (including a 390px viewport).
- Docker/Compose, PostgreSQL execution, GitHub Actions, GHCR publishing and k3s deployment have **not** been executed locally. Docker was unavailable. The prepared CI is the next PostgreSQL/container verification gate.

## Kubernetes preparation — not deployed

The base defines namespace `budget`, a PostgreSQL StatefulSet with a 10 Gi `local-path` PVC, backend/frontend Deployments and Services, health probes, resource limits, configuration, and a Traefik TLS ingress for `budget.home.arpa`. Metrics are internal; the frontend proxies only `/api`.

Before any future deployment:

1. Build/publish both images. The manual workflow tags them with the commit SHA. Replace `latest` in `kustomization.yaml` with those immutable SHA tags; the workflow does not publish `latest`.
2. Supply an untracked `budget-secrets` Secret in namespace `budget`, with `POSTGRES_PASSWORD` and `DATABASE_URL` (`postgresql+psycopg://budget:<URL-encoded password>@db:5432/budget`). No secret values are committed.
3. Configure local DNS, a trusted certificate in `budget-tls`, the Ingress hostname and matching `ALLOWED_ORIGIN`. Secure cookies require HTTPS.
4. Check storage availability and backup arrangements. k3s `local-path` is node-local and not high availability.
5. Render for review using `kubectl kustomize kubernetes/base`. No deploy command has been run.

The API deliberately uses one replica with `Recreate` so its migration init container cannot race another deployment replica. For scaling, move migrations to a release Job, introduce tested migration coordination, and design multi-replica login throttling. The current database throttle keys direct peer IPs; behind nginx it provides a shared household-wide limit of 20 authentication attempts per 15 minutes. It does not trust arbitrary forwarded IP headers.

Argo CD can later watch a dedicated overlay with immutable image tags. Keep Secrets outside Git or use an explicitly configured secret controller. Deployments remain separate from CI.

## Observability and recovery

- `/api/health/live`: process liveness. `/api/health/ready`: database reachability and application table existence.
- Internal `/metrics`: Prometheus request counters and latency histograms labeled by route template, method and status. Avoid exposing it publicly. Do not put usernames or transaction data in metric labels.
- JSON request logs contain generated request IDs, route templates, status and elapsed time. Passwords, cookies, request bodies and query values are not logged. Uvicorn may also write its normal server/access messages.
- A future Prometheus deployment can scrape `backend:8000/metrics`; Grafana can chart error rates and p95 latency. Use Grafana Alloy to collect container stdout into Loki. Monitoring is optional and not a runtime dependency.
- For TrueNAS backups, schedule encrypted PostgreSQL logical backups, retain copies away from the NUC, and regularly restore to a disposable PostgreSQL instance. Keep the database backup separate from k3s/etcd snapshots, cluster tokens and other persistent-volume data. This repository does not configure or test backups.

## Troubleshooting and current scope

- **403 on save/login:** the browser URL must exactly match `ALLOWED_ORIGIN`, including scheme and port. Refresh to refresh the CSRF cookie. Use Secure cookies only with HTTPS.
- **Cannot sign in after too many tries:** wait 15 minutes for the shared authentication limit to reset.
- **Database won't start/authenticate:** inspect `docker compose logs db migrate`; verify both password values match. Changing `POSTGRES_PASSWORD` does not reset an already initialized database's password.
- **Record deletion rejected:** remove/reassign dependent transactions/budgets first. Account and category deletion never silently removes ledger history.
- **CSV amount rejected:** use positive decimal values with at most two fractional digits, no currency signs, grouping separators or decimal commas. Dates must be ISO format. Preview before importing. Imports are deduplicated heuristically, not guaranteed idempotent under simultaneous submissions.
- **Empty dashboard:** create an account, then add income or expenses for the selected month. Opening balances and transfers do not count as income.
- **Windows sandbox test hangs:** run tests in your normal terminal. The implementation environment required this for FastAPI's threaded test client.

This is an implemented MVP, not a claim of production certification. Remaining extensions include password change/recovery, recurring transactions, financial goals, notifications, audited household sharing, automated backups/restore drills, and stronger concurrent-import idempotency. Users currently have isolated personal ledgers; shared household membership is not implemented. Reports show budget performance for one labeled month at a time. Long transaction histories may require SQL-only report aggregation and streaming exports.

Recommended next step: run Compose locally, then let CI exercise PostgreSQL and image builds before configuring any homelab deployment.
