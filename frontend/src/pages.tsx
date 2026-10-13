import {
  tr,
  useLanguage,
  categoryName,
  monthLabel,
  localizedDecimal,
} from "./i18n";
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
  useLanguage();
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
  useLanguage();
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => api(path, "DELETE"),
    onSuccess: () => {
      client.invalidateQueries();
      close();
    },
  });
  return (
    <Modal title={tr("Delete this record?")} onClose={close}>
      <p className="confirm-text">
        {tr("Delete")}
        <strong>{name}</strong>
        {tr("? This action cannot be undone.")}
      </p>
      <ErrorBox error={mutation.error} />
      <div className="actions justify-end">
        <button className="button secondary" onClick={close}>
          {tr("Keep record")}
        </button>
        <button
          className="button destructive"
          disabled={mutation.isPending}
          onClick={() => mutation.mutate()}
        >
          {tr("Delete record")}
        </button>
      </div>
    </Modal>
  );
}

export function Dashboard({ user }: { user: User }) {
  useLanguage();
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
        title={tr("Your money, at a glance.")}
        subtitle={tr("Welcome back, {name}. Let's make every euro count.", {
          name: user.username,
        })}
      >
        <input
          aria-label={tr("Dashboard month")}
          type="month"
          value={month}
          onChange={(e) => {
            if (e.target.value) setMonth(e.target.value);
          }}
        />
        <button className="button primary" onClick={() => setAdd(true)}>
          <Plus size={17} />
          {tr("Add transaction")}
        </button>
      </Heading>
      <div className="overview-grid">
        <article className="balance-card">
          <span>
            {tr("Total balance")}
            <CreditCard size={21} />
          </span>
          <strong>{currency(d.balance)}</strong>
          <p>
            {tr(
              d.accounts.length === 1
                ? "Across 1 account"
                : "Across {count} accounts",
              { count: d.accounts.length },
            )}
          </p>
          <Link to="/accounts">
            {tr("Manage accounts")}
            <ArrowUpRight size={16} />
          </Link>
          <div className="balance-decoration" />
        </article>
        <Stat
          label={tr("Monthly income")}
          value={currency(d.income)}
          note={tr("Money coming in")}
          positive
        />
        <Stat
          label={tr("Monthly expenses")}
          value={currency(d.expenses)}
          note={tr("Money going out")}
        />
        <Stat
          label={tr("Net savings")}
          value={currency(d.savings)}
          note={tr("{rate}% savings rate", {
            rate: localizedDecimal(d.savings_rate),
          })}
          positive
        />
      </div>
      <div className="dashboard-middle">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>{tr("Cash flow")}</h2>
              <p>{tr("A little perspective on your progress")}</p>
            </div>
            <div className="chart-legend">
              <span>
                <i />
                {tr("Income")}
              </span>
              <span>
                <i />
                {tr("Expenses")}
              </span>
            </div>
          </div>
          <TrendChart months={d.trends} />
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>{tr("Spending breakdown")}</h2>
              <p>{tr("Where your money went this month")}</p>
            </div>
          </div>
          <CategoryChart categories={d.categories} />
        </section>
      </div>
      <div className="dashboard-bottom">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>{tr("Recent transactions")}</h2>
              <p>{tr("The latest activity across your accounts")}</p>
            </div>
            <Link className="text-link" to="/transactions">
              {tr("View all")}
              <ChevronRight size={15} />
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
              <h2>{tr("Monthly budgets")}</h2>
              <p>{tr("A plan for your priorities")}</p>
            </div>
            <Link
              className="icon-button"
              aria-label={tr("Manage budgets")}
              to="/budgets"
            >
              <ArrowUpRight size={19} />
            </Link>
          </div>
          <BudgetBars budgets={d.budgets} categories={categories.data || []} />
        </section>
      </div>
      <div className="quiet-note">
        <ShieldCheck size={16} />
        {tr(
          "Your finances, on your infrastructure. A little more clarity, every day.",
        )}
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
  useLanguage();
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
        title={tr("Transactions")}
        subtitle={tr("Every movement, all in one place.")}
      >
        <button className="button secondary" onClick={() => setImport(true)}>
          <Upload size={16} />
          {tr("Import")}
        </button>
        <a
          className="button secondary"
          href={`/api/transactions/export?${params}`}
        >
          <Download size={16} />
          {tr("Export")}
        </a>
        <button className="button primary" onClick={() => setEdit("new")}>
          <Plus size={17} />
          {tr("Add transaction")}
        </button>
      </Heading>
      <section className="panel">
        <div className="filters">
          <Field label={tr("Search")}>
            <input
              placeholder={tr("Search descriptions…")}
              value={filters.search}
              onChange={(e) => filter("search", e.target.value)}
            />
          </Field>
          <Field label={tr("Account")}>
            <select
              value={filters.account_id}
              onChange={(e) => filter("account_id", e.target.value)}
            >
              <option value="">{tr("All accounts")}</option>
              {accounts.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label={tr("Category")}>
            <select
              value={filters.category_id}
              onChange={(e) => filter("category_id", e.target.value)}
            >
              <option value="">{tr("All categories")}</option>
              {categories.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {categoryName(c)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={tr("Type")}>
            <select
              value={filters.kind}
              onChange={(e) => filter("kind", e.target.value)}
            >
              <option value="">{tr("All types")}</option>
              <option value="income">{tr("Income")}</option>
              <option value="expense">{tr("Expense")}</option>
              <option value="transfer">{tr("Transfer")}</option>
            </select>
          </Field>
          <Field label={tr("From")}>
            <input
              aria-label={tr("From date")}
              type="date"
              value={filters.start}
              onChange={(e) => filter("start", e.target.value)}
            />
          </Field>
          <Field label={tr("To")}>
            <input
              aria-label={tr("To date")}
              type="date"
              value={filters.end}
              onChange={(e) => filter("end", e.target.value)}
            />
          </Field>
          <Field label={tr("Sort by")}>
            <select
              value={filters.sort}
              onChange={(e) => filter("sort", e.target.value)}
            >
              <option value="date">{tr("Date")}</option>
              <option value="amount">{tr("Amount")}</option>
              <option value="description">{tr("Description")}</option>
            </select>
          </Field>
          <Field label={tr("Order")}>
            <select
              value={filters.order}
              onChange={(e) => filter("order", e.target.value)}
            >
              <option value="desc">{tr("Descending")}</option>
              <option value="asc">{tr("Ascending")}</option>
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
                  {tr("{count} transactions · Page {page}", {
                    count: query.data.total,
                    page,
                  })}
                </span>
                <div className="actions">
                  <button
                    className="button secondary"
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    {tr("Previous")}
                  </button>
                  <button
                    className="button secondary"
                    disabled={page * 20 >= query.data.total}
                    onClick={() => setPage(page + 1)}
                  >
                    {tr("Next")}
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
  useLanguage();
  const query = useAccounts();
  const [edit, setEdit] = useState<Account | "new" | null>(null);
  const [remove, setRemove] = useState<Account>();
  return (
    <>
      <Heading
        title={tr("Your accounts")}
        subtitle={tr("A clear view of where your money lives.")}
      >
        <button className="button primary" onClick={() => setEdit("new")}>
          <Plus size={17} />
          {tr("Add account")}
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
                <span className="tag">
                  {["checking", "savings", "cash"].includes(a.type)
                    ? tr(a.type)
                    : a.type}
                </span>
              </div>
              <h2>{a.name}</h2>
              <strong className="account-balance">{currency(a.balance)}</strong>
              <p className="muted">
                {tr("Opening balance")}
                {currency(a.opening_balance)}
              </p>
              <div className="account-footer">
                <span>{tr("EUR · Euro")}</span>
                <div className="actions">
                  <button
                    className="icon-button"
                    aria-label={tr("Edit {name}", { name: a.name })}
                    onClick={() => setEdit(a)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={tr("Delete {name}", { name: a.name })}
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
            <strong>{tr("Create an account")}</strong>
            <span>{tr("Cash, checking, savings, or your own")}</span>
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
  useLanguage();
  const query = useCategories();
  const [edit, setEdit] = useState<Category | "new" | null>(null);
  const [remove, setRemove] = useState<Category>();
  return (
    <>
      <Heading
        title={tr("Categories")}
        subtitle={tr("Give every transaction a little context.")}
      >
        <button className="button primary" onClick={() => setEdit("new")}>
          <Plus size={17} />
          {tr("Add category")}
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
                <h2 className="capitalize">
                  {tr(
                    kind === "expense"
                      ? "Expense categories"
                      : "Income categories",
                  )}
                </h2>
                <span className="tag">
                  {query.data?.filter((c) => c.kind === kind).length}
                </span>
              </div>
              <div className="category-list">
                {query.data
                  ?.filter((c) => c.kind === kind)
                  .map((c) => (
                    <div className="row" key={c.id}>
                      <strong>{categoryName(c)}</strong>
                      <div className="actions">
                        <button
                          className="icon-button"
                          aria-label={tr("Edit {name}", {
                            name: categoryName(c),
                          })}
                          onClick={() => setEdit(c)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={tr("Delete {name}", {
                            name: categoryName(c),
                          })}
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
  useLanguage();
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
        title={tr("Spend with intention.")}
        subtitle={tr("A monthly plan that leaves room for living.")}
      >
        <input
          aria-label={tr("Budget month")}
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
          {tr("Set budget")}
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
                  {b.category_id
                    ? tr("CATEGORY BUDGET")
                    : tr("YOUR MONTHLY PLAN")}
                </span>
                <div className="actions">
                  <button
                    className="icon-button"
                    aria-label={tr("Edit budget")}
                    onClick={() => {
                      save.reset();
                      setOpen(b);
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={tr("Delete budget")}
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
          <Empty title={tr("Give your money a plan")}>
            {tr("Set an overall budget, category limits, or both.")}
          </Empty>
        </section>
      )}
      {open && (
        <Modal
          title={
            open === "new" ? tr("Set a monthly budget") : tr("Edit budget")
          }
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
            <Field label={tr("Category")}>
              <select
                name="category_id"
                defaultValue={open === "new" ? "" : open.category_id || ""}
              >
                {open === "new" ? (
                  <>
                    <option value="">{tr("Overall monthly budget")}</option>
                    {categories.data
                      ?.filter((c) => c.kind === "expense")
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {categoryName(c)}
                        </option>
                      ))}
                  </>
                ) : (
                  <option value={open.category_id || ""}>
                    {categoryName(
                      categories.data?.find((c) => c.id === open.category_id),
                    ) || tr("Overall monthly budget")}
                  </option>
                )}
              </select>
            </Field>
            <Field label={tr("Monthly limit (EUR)")}>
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
              {tr(
                "Saving an existing category replaces its limit for this month.",
              )}
            </p>
            <button className="button primary" disabled={save.isPending}>
              {tr("Save budget")}
            </button>
          </form>
        </Modal>
      )}
      {remove && (
        <ConfirmDelete
          path={`/budgets/${remove.id}`}
          name={tr("monthly budget")}
          close={() => setRemove(undefined)}
        />
      )}
    </>
  );
}

export function Reports() {
  useLanguage();
  const [range, setRange] = useState(monthRange(currentMonth()));
  const params = new URLSearchParams(range);
  const hasRange = Boolean(range.start && range.end);
  const query = useQuery({
    queryKey: ["reports", range],
    queryFn: () => api<Report>(`/reports?${params}`),
    enabled: hasRange,
  });
  return (
    <>
      <Heading
        title={tr("The bigger picture")}
        subtitle={tr("Understand your patterns. Build better habits.")}
      >
        <a
          className="button secondary"
          aria-disabled={!hasRange}
          onClick={(e) => {
            if (!hasRange) e.preventDefault();
          }}
          href={`/api/reports/export?${params}`}
        >
          <Download size={16} />
          {tr("Export report")}
        </a>
      </Heading>
      <section className="panel report-filter">
        <Field label={tr("From date")}>
          <input
            type="date"
            value={range.start}
            onChange={(e) => setRange({ ...range, start: e.target.value })}
          />
        </Field>
        <Field label={tr("To date")}>
          <input
            type="date"
            value={range.end}
            onChange={(e) => setRange({ ...range, end: e.target.value })}
          />
        </Field>
        <span className="muted text-sm">
          {tr("Comparison: the preceding period of equal length")}
        </span>
      </section>
      <ErrorBox error={query.error} />
      {!hasRange ? (
        <Empty title={tr("Select a date range")}>
          {tr("Choose a start and end date to view your report.")}
        </Empty>
      ) : query.isPending ? (
        <Loading />
      ) : (
        query.data && (
          <>
            <div className="stats-grid">
              <Stat
                label={tr("Total income")}
                value={currency(query.data.income)}
                note={tr("Previous: {value}", {
                  value: currency(query.data.previous?.income),
                })}
                positive
              />
              <Stat
                label={tr("Total expenses")}
                value={currency(query.data.expenses)}
                note={tr("Previous: {value}", {
                  value: currency(query.data.previous?.expenses),
                })}
              />
              <Stat
                label={tr("Net savings")}
                value={currency(query.data.savings)}
                note={tr("Previous: {value}", {
                  value: currency(query.data.previous?.savings),
                })}
                positive
              />
              <Stat
                label={tr("Savings rate")}
                value={`${localizedDecimal(query.data.savings_rate)}%`}
                note={tr("Previous: {value}", {
                  value: `${localizedDecimal(query.data.previous?.savings_rate || "0.00")}%`,
                })}
              />
            </div>
            <div className="two-column">
              <section className="panel">
                <div className="panel-heading">
                  <h2>{tr("Financial trends")}</h2>
                </div>
                <TrendChart months={query.data.months} area />
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <h2>{tr("Spending by category")}</h2>
                </div>
                <CategoryChart categories={query.data.categories} />
              </section>
            </div>
            <section className="panel">
              <div className="panel-heading">
                <h2>{tr("Monthly breakdown")}</h2>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>{tr("Month")}</th>
                      <th>{tr("Income")}</th>
                      <th>{tr("Expenses")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {query.data.months.map((m) => (
                      <tr key={m.month}>
                        <td>{monthLabel(m.month)}</td>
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
  useLanguage();
  const categories = useCategories();
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>{tr("Budget performance")}</h2>
          <p>
            {tr("Full month of {month}; budgets are evaluated monthly.", {
              month: monthLabel(month),
            })}
          </p>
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
  useLanguage();
  return (
    <>
      <Heading
        title={tr("Make yourself at home")}
        subtitle={tr("Your preferences and application details.")}
      />
      <section className="panel settings-panel">
        <div className="panel-heading">
          <h2>{tr("Preferences")}</h2>
        </div>
        <div className="settings-row">
          <div>
            <strong>{tr("Appearance")}</strong>
            <p className="muted">{tr("Choose the view that feels right.")}</p>
          </div>
          <button className="button secondary" onClick={toggle}>
            {dark ? <Sun size={17} /> : <Moon size={17} />}
            {tr(dark ? "Switch to light mode" : "Switch to dark mode")}
          </button>
        </div>
        <div className="settings-row">
          <div>
            <strong>{tr("Currency")}</strong>
            <p className="muted">{tr("All accounts use the same currency.")}</p>
          </div>
          <span>
            {user.currency} · {tr("Euro")}
          </span>
        </div>
        <div className="settings-row">
          <strong>{tr("Display timezone")}</strong>
          <span>{user.timezone}</span>
        </div>
        <div className="settings-row">
          <strong>{tr("Signed in as")}</strong>
          <span>{user.username}</span>
        </div>
        <div className="settings-row">
          <div>
            <strong>{tr("Your data belongs to you")}</strong>
            <p className="muted">
              {tr("Export your transactions at any time.")}
            </p>
          </div>
          <a className="button secondary" href="/api/transactions/export">
            <Download size={16} />
            {tr("Export CSV")}
          </a>
        </div>
      </section>
    </>
  );
}
