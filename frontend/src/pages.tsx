import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Plus,
  Download,
  Upload,
  Pencil,
  Trash2,
  ArrowUpRight,
  CreditCard,
  ChevronRight,
  ShieldCheck,
  Sun,
  Moon,
} from "lucide-react";
import { api, currency, currentMonth, monthRange } from "./api";
import {
  AccountForm,
  CategoryForm,
  ImportForm,
  TransactionForm,
} from "./forms";
import {
  BudgetBars,
  CategoryChart,
  Empty,
  ErrorBox,
  Field,
  Loading,
  Modal,
  Stat,
  TransactionTable,
  TrendChart,
} from "./components";
import type {
  Account,
  Budget,
  Category,
  DashboardData,
  Report,
  Transaction,
  User,
} from "./types";

export function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: () => api<Account[]>("/accounts"),
  });
}
export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => api<Category[]>("/categories"),
  });
}
export function Heading({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="actions">{children}</div>
    </div>
  );
}
function ConfirmDelete({
  path,
  name,
  close,
}: {
  path: string;
  name: string;
  close: () => void;
}) {
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => api(path, "DELETE"),
    onSuccess: () => {
      client.invalidateQueries();
      close();
    },
  });
  return (
    <Modal title="Delete this record?" onClose={close}>
      <p className="confirm-text">
        Delete <strong>{name}</strong>? This action cannot be undone.
      </p>
      <ErrorBox error={mutation.error} />
      <div className="actions justify-end">
        <button className="button secondary" onClick={close}>
          Keep record
        </button>
        <button
          className="button destructive"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          Delete record
        </button>
      </div>
    </Modal>
  );
}

export function Dashboard({ user }: { user: User }) {
  const [month, setMonth] = useState(currentMonth());
  const [add, setAdd] = useState(false);
  const query = useQuery({
    queryKey: ["dashboard", month],
    queryFn: () => api<DashboardData>(`/dashboard?month=${month}-01`),
  });
  const categories = useCategories();
  if (query.isPending) return <Loading />;
  if (query.error) return <ErrorBox error={query.error} />;
  const d = query.data;
  return (
    <>
      <Heading
        title="Your money, at a glance."
        subtitle={`Welcome back, ${user.username}. Let's make every euro count.`}
      >
        <input
          aria-label="Dashboard month"
          type="month"
          value={month}
          onChange={(e) => {
            if (e.target.value) setMonth(e.target.value);
          }}
        />
        <button className="button primary" onClick={() => setAdd(true)}>
          <Plus size={17} /> Add transaction
        </button>
      </Heading>
      <div className="overview-grid">
        <article className="balance-card">
          <span>
            Total balance <CreditCard size={21} />
          </span>
          <strong>{currency(d.balance)}</strong>
          <p>
            Across {d.accounts.length}{" "}
            {d.accounts.length === 1 ? "account" : "accounts"}
          </p>
          <Link to="/accounts">
            Manage accounts <ArrowUpRight size={16} />
          </Link>
          <div className="balance-decoration" />
        </article>
        <Stat
          label="Monthly income"
          value={currency(d.income)}
          note="Money coming in"
          positive
        />
        <Stat
          label="Monthly expenses"
          value={currency(d.expenses)}
          note="Money going out"
        />
        <Stat
          label="Net savings"
          value={currency(d.savings)}
          note={`${d.savings_rate}% savings rate`}
          positive
        />
      </div>
      <div className="dashboard-middle">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Cash flow</h2>
              <p>A little perspective on your progress</p>
            </div>
            <div className="chart-legend">
              <span>
                <i />
                Income
              </span>
              <span>
                <i />
                Expenses
              </span>
            </div>
          </div>
          <TrendChart months={d.trends} />
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Spending breakdown</h2>
              <p>Where your money went this month</p>
            </div>
          </div>
          <CategoryChart categories={d.categories} />
        </section>
      </div>
      <div className="dashboard-bottom">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Recent transactions</h2>
              <p>The latest activity across your accounts</p>
            </div>
            <Link className="text-link" to="/transactions">
              View all <ChevronRight size={15} />
            </Link>
          </div>
          <TransactionTable
            transactions={d.recent}
            accounts={d.accounts}
            categories={categories.data || []}
          />
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Monthly budgets</h2>
              <p>A plan for your priorities</p>
            </div>
            <Link
              className="icon-button"
              aria-label="Manage budgets"
              to="/budgets"
            >
              <ArrowUpRight size={19} />
            </Link>
          </div>
          <BudgetBars budgets={d.budgets} categories={categories.data || []} />
        </section>
      </div>
      <div className="quiet-note">
        <ShieldCheck size={16} /> Your finances, on your infrastructure. A
        little more clarity, every day.
      </div>
      {add && (
        <TransactionForm
          close={() => setAdd(false)}
          accounts={d.accounts}
          categories={categories.data || []}
        />
      )}
    </>
  );
}

export function Transactions() {
  const accounts = useAccounts();
  const categories = useCategories();
  const [edit, setEdit] = useState<Transaction | "new" | null>(null);
  const [remove, setRemove] = useState<Transaction>();
  const [showImport, setImport] = useState(false);
  const [filters, setFilters] = useState({
    search: "",
    account_id: "",
    category_id: "",
    kind: "",
    start: "",
    end: "",
    sort: "date",
    order: "desc",
  });
  const [page, setPage] = useState(1);
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => value),
  );
  const query = useQuery({
    queryKey: ["transactions", filters, page],
    queryFn: () =>
      api<{ items: Transaction[]; total: number }>(
        `/transactions?${params}&page=${page}`,
      ),
  });
  function filter(key: keyof typeof filters, value: string) {
    setFilters({ ...filters, [key]: value });
    setPage(1);
  }
  return (
    <>
      <Heading
        title="Transactions"
        subtitle="Every movement, all in one place."
      >
        <button className="button secondary" onClick={() => setImport(true)}>
          <Upload size={16} />
          Import
        </button>
        <a
          className="button secondary"
          href={`/api/transactions/export?${params}`}
        >
          <Download size={16} />
          Export
        </a>
        <button className="button primary" onClick={() => setEdit("new")}>
          <Plus size={17} />
          Add transaction
        </button>
      </Heading>
      <section className="panel">
        <div className="filters">
          <Field label="Search">
            <input
              placeholder="Search descriptions…"
              value={filters.search}
              onChange={(e) => filter("search", e.target.value)}
            />
          </Field>
          <Field label="Account">
            <select
              value={filters.account_id}
              onChange={(e) => filter("account_id", e.target.value)}
            >
              <option value="">All accounts</option>
              {accounts.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Category">
            <select
              value={filters.category_id}
              onChange={(e) => filter("category_id", e.target.value)}
            >
              <option value="">All categories</option>
              {categories.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Type">
            <select
              value={filters.kind}
              onChange={(e) => filter("kind", e.target.value)}
            >
              <option value="">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="transfer">Transfer</option>
            </select>
          </Field>
          <Field label="From">
            <input
              aria-label="From date"
              type="date"
              value={filters.start}
              onChange={(e) => filter("start", e.target.value)}
            />
          </Field>
          <Field label="To">
            <input
              aria-label="To date"
              type="date"
              value={filters.end}
              onChange={(e) => filter("end", e.target.value)}
            />
          </Field>
          <Field label="Sort by">
            <select
              value={filters.sort}
              onChange={(e) => filter("sort", e.target.value)}
            >
              <option value="date">Date</option>
              <option value="amount">Amount</option>
              <option value="description">Description</option>
            </select>
          </Field>
          <Field label="Order">
            <select
              value={filters.order}
              onChange={(e) => filter("order", e.target.value)}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </Field>
        </div>
        <ErrorBox error={query.error || accounts.error || categories.error} />
        {query.isPending ? (
          <Loading />
        ) : (
          query.data && (
            <>
              <TransactionTable
                transactions={query.data.items}
                accounts={accounts.data || []}
                categories={categories.data || []}
                onEdit={setEdit}
                onDelete={setRemove}
              />
              <div className="pagination">
                <span>
                  {query.data.total} transactions · Page {page}
                </span>
                <div className="actions">
                  <button
                    className="button secondary"
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  <button
                    className="button secondary"
                    disabled={page * 20 >= query.data.total}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )
        )}
      </section>
      {edit && (
        <TransactionForm
          transaction={edit === "new" ? undefined : edit}
          accounts={accounts.data || []}
          categories={categories.data || []}
          close={() => setEdit(null)}
        />
      )}{" "}
      {remove && (
        <ConfirmDelete
          path={`/transactions/${remove.id}`}
          name={remove.description}
          close={() => setRemove(undefined)}
        />
      )}{" "}
      {showImport && (
        <ImportForm
          accounts={accounts.data || []}
          categories={categories.data || []}
          close={() => setImport(false)}
        />
      )}
    </>
  );
}

export function Accounts() {
  const query = useAccounts();
  const [edit, setEdit] = useState<Account | "new" | null>(null);
  const [remove, setRemove] = useState<Account>();
  return (
    <>
      <Heading
        title="Your accounts"
        subtitle="A clear view of where your money lives."
      >
        <button className="button primary" onClick={() => setEdit("new")}>
          <Plus size={17} />
          Add account
        </button>
      </Heading>
      <ErrorBox error={query.error} />
      {query.isPending ? (
        <Loading />
      ) : (
        <div className="account-grid">
          {query.data?.map((a) => (
            <article className="panel account-card" key={a.id}>
              <div className="row">
                <span className="account-symbol">
                  <CreditCard size={23} />
                </span>
                <span className="tag">{a.type}</span>
              </div>
              <h2>{a.name}</h2>
              <strong className="account-balance">{currency(a.balance)}</strong>
              <p className="muted">
                Opening balance {currency(a.opening_balance)}
              </p>
              <div className="account-footer">
                <span>EUR · Euro</span>
                <div className="actions">
                  <button
                    className="icon-button"
                    aria-label={`Edit ${a.name}`}
                    onClick={() => setEdit(a)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`Delete ${a.name}`}
                    onClick={() => setRemove(a)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
          <button className="add-account" onClick={() => setEdit("new")}>
            <Plus size={28} />
            <strong>Create an account</strong>
            <span>Cash, checking, savings, or your own</span>
          </button>
        </div>
      )}
      {edit && (
        <AccountForm
          account={edit === "new" ? undefined : edit}
          close={() => setEdit(null)}
        />
      )}{" "}
      {remove && (
        <ConfirmDelete
          path={`/accounts/${remove.id}`}
          name={remove.name}
          close={() => setRemove(undefined)}
        />
      )}
    </>
  );
}

export function Categories() {
  const query = useCategories();
  const [edit, setEdit] = useState<Category | "new" | null>(null);
  const [remove, setRemove] = useState<Category>();
  return (
    <>
      <Heading
        title="Categories"
        subtitle="Give every transaction a little context."
      >
        <button className="button primary" onClick={() => setEdit("new")}>
          <Plus size={17} />
          Add category
        </button>
      </Heading>
      <ErrorBox error={query.error} />
      {query.isPending ? (
        <Loading />
      ) : (
        <div className="two-column">
          {["expense", "income"].map((kind) => (
            <section className="panel" key={kind}>
              <div className="panel-heading">
                <h2 className="capitalize">{kind} categories</h2>
                <span className="tag">
                  {query.data?.filter((c) => c.kind === kind).length}
                </span>
              </div>
              <div className="category-list">
                {query.data
                  ?.filter((c) => c.kind === kind)
                  .map((c) => (
                    <div className="row" key={c.id}>
                      <strong>{c.name}</strong>
                      <div className="actions">
                        <button
                          className="icon-button"
                          aria-label={`Edit ${c.name}`}
                          onClick={() => setEdit(c)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={`Delete ${c.name}`}
                          onClick={() => setRemove(c)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          ))}
        </div>
      )}
      {edit && (
        <CategoryForm
          category={edit === "new" ? undefined : edit}
          close={() => setEdit(null)}
        />
      )}{" "}
      {remove && (
        <ConfirmDelete
          path={`/categories/${remove.id}`}
          name={remove.name}
          close={() => setRemove(undefined)}
        />
      )}
    </>
  );
}

export function Budgets() {
  const [month, setMonth] = useState(currentMonth());
  const [open, setOpen] = useState<Budget | "new" | null>(null);
  const [remove, setRemove] = useState<Budget>();
  const categories = useCategories();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["budgets", month],
    queryFn: () => api<Budget[]>(`/budgets?month=${month}-01`),
  });
  const save = useMutation({
    mutationFn: (body: unknown) => api("/budgets", "POST", body),
    onSuccess: () => {
      client.invalidateQueries();
      setOpen(null);
    },
  });
  return (
    <>
      <Heading
        title="Spend with intention."
        subtitle="A monthly plan that leaves room for living."
      >
        <input
          aria-label="Budget month"
          type="month"
          value={month}
          onChange={(e) => {
            if (e.target.value) setMonth(e.target.value);
          }}
        />
        <button
          className="button primary"
          onClick={() => {
            save.reset();
            setOpen("new");
          }}
        >
          <Plus size={17} />
          Set budget
        </button>
      </Heading>
      <ErrorBox error={query.error || categories.error} />
      {query.isPending ? (
        <Loading />
      ) : query.data?.length ? (
        <div className="account-grid">
          {query.data.map((b) => (
            <section className="panel" key={b.id}>
              <div className="panel-heading">
                <span className="eyebrow">
                  {b.category_id ? "CATEGORY BUDGET" : "YOUR MONTHLY PLAN"}
                </span>
                <div className="actions">
                  <button
                    className="icon-button"
                    aria-label="Edit budget"
                    onClick={() => {
                      save.reset();
                      setOpen(b);
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label="Delete budget"
                    onClick={() => setRemove(b)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <BudgetBars budgets={[b]} categories={categories.data || []} />
            </section>
          ))}
        </div>
      ) : (
        <section className="panel">
          <Empty title="Give your money a plan">
            Set an overall budget, category limits, or both.
          </Empty>
        </section>
      )}
      {open && (
        <Modal
          title={open === "new" ? "Set a monthly budget" : "Edit budget"}
          onClose={() => setOpen(null)}
        >
          <form
            className="form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              save.mutate({
                month: `${month}-01`,
                amount: f.get("amount"),
                category_id: f.get("category_id")
                  ? Number(f.get("category_id"))
                  : null,
              });
            }}
          >
            <ErrorBox error={save.error} />
            <Field label="Category">
              <select
                name="category_id"
                defaultValue={open === "new" ? "" : open.category_id || ""}
              >
                {open === "new" ? (
                  <>
                    <option value="">Overall monthly budget</option>
                    {categories.data
                      ?.filter((c) => c.kind === "expense")
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </>
                ) : (
                  <option value={open.category_id || ""}>
                    {categories.data?.find((c) => c.id === open.category_id)
                      ?.name || "Overall monthly budget"}
                  </option>
                )}
              </select>
            </Field>
            <Field label="Monthly limit (EUR)">
              <input
                name="amount"
                type="number"
                step="0.01"
                min="0.01"
                required
                defaultValue={open === "new" ? "" : open.amount}
                autoFocus
              />
            </Field>
            <p className="muted text-sm">
              Saving an existing category replaces its limit for this month.
            </p>
            <button className="button primary" disabled={save.isPending}>
              Save budget
            </button>
          </form>
        </Modal>
      )}
      {remove && (
        <ConfirmDelete
          path={`/budgets/${remove.id}`}
          name="monthly budget"
          close={() => setRemove(undefined)}
        />
      )}
    </>
  );
}

export function Reports() {
  const [range, setRange] = useState(monthRange(currentMonth()));
  const params = new URLSearchParams(range);
  const query = useQuery({
    queryKey: ["reports", range],
    queryFn: () => api<Report>(`/reports?${params}`),
    enabled: Boolean(range.start && range.end),
  });
  return (
    <>
      <Heading
        title="The bigger picture"
        subtitle="Understand your patterns. Build better habits."
      >
        <a className="button secondary" href={`/api/reports/export?${params}`}>
          <Download size={16} />
          Export report
        </a>
      </Heading>
      <section className="panel report-filter">
        <Field label="From date">
          <input
            type="date"
            value={range.start}
            onChange={(e) => setRange({ ...range, start: e.target.value })}
          />
        </Field>
        <Field label="To date">
          <input
            type="date"
            value={range.end}
            onChange={(e) => setRange({ ...range, end: e.target.value })}
          />
        </Field>
        <span className="muted text-sm">
          Comparison: the preceding period of equal length
        </span>
      </section>
      <ErrorBox error={query.error} />
      {query.isPending ? (
        <Loading />
      ) : (
        query.data && (
          <>
            <div className="stats-grid">
              <Stat
                label="Total income"
                value={currency(query.data.income)}
                note={`Previous: ${currency(query.data.previous?.income)}`}
                positive
              />
              <Stat
                label="Total expenses"
                value={currency(query.data.expenses)}
                note={`Previous: ${currency(query.data.previous?.expenses)}`}
              />
              <Stat
                label="Net savings"
                value={currency(query.data.savings)}
                note={`Previous: ${currency(query.data.previous?.savings)}`}
                positive
              />
              <Stat
                label="Savings rate"
                value={`${query.data.savings_rate}%`}
                note={`Previous: ${query.data.previous?.savings_rate}%`}
              />
            </div>
            <div className="two-column">
              <section className="panel">
                <div className="panel-heading">
                  <h2>Financial trends</h2>
                </div>
                <TrendChart months={query.data.months} area />
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <h2>Spending by category</h2>
                </div>
                <CategoryChart categories={query.data.categories} />
              </section>
            </div>
            <section className="panel">
              <div className="panel-heading">
                <h2>Monthly breakdown</h2>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Income</th>
                      <th>Expenses</th>
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.months.map((m) => (
                      <tr key={m.month}>
                        <td>{m.month}</td>
                        <td className="green">{currency(m.income)}</td>
                        <td>{currency(m.expense)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <ReportBudgets
              budgets={query.data.budgets || []}
              month={range.start.slice(0, 7)}
            />
          </>
        )
      )}
    </>
  );
}
function ReportBudgets({
  budgets,
  month,
}: {
  budgets: Budget[];
  month: string;
}) {
  const categories = useCategories();
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Budget performance</h2>
          <p>Full month of {month}; budgets are evaluated monthly.</p>
        </div>
      </div>
      <BudgetBars budgets={budgets} categories={categories.data || []} />
    </section>
  );
}

export function Settings({
  user,
  dark,
  toggle,
}: {
  user: User;
  dark: boolean;
  toggle: () => void;
}) {
  return (
    <>
      <Heading
        title="Make yourself at home"
        subtitle="Your preferences and application details."
      />
      <section className="panel settings-panel">
        <div className="panel-heading">
          <h2>Preferences</h2>
        </div>
        <div className="settings-row">
          <div>
            <strong>Appearance</strong>
            <p className="muted">Choose the view that feels right.</p>
          </div>
          <button className="button secondary" onClick={toggle}>
            {dark ? <Sun size={17} /> : <Moon size={17} />}Switch to{" "}
            {dark ? "light" : "dark"}
          </button>
        </div>
        <div className="settings-row">
          <div>
            <strong>Currency</strong>
            <p className="muted">All accounts use the same currency.</p>
          </div>
          <span>{user.currency} · Euro</span>
        </div>
        <div className="settings-row">
          <strong>Display timezone</strong>
          <span>{user.timezone}</span>
        </div>
        <div className="settings-row">
          <strong>Signed in as</strong>
          <span>{user.username}</span>
        </div>
        <div className="settings-row">
          <div>
            <strong>Your data belongs to you</strong>
            <p className="muted">Export your transactions at any time.</p>
          </div>
          <a className="button secondary" href="/api/transactions/export">
            <Download size={16} />
            Export CSV
          </a>
        </div>
      </section>
    </>
  );
}
