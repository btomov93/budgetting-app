import {
  tr,
  useLanguage,
  locale,
  categoryName,
  localizedDecimal,
} from "./i18n";
import { useEffect, useRef, type ReactNode } from "react";
import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Wallet,
  Pencil,
  Trash2,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import type { Budget, Category, Report, Transaction, Account } from "./types";
import { currency } from "./api";

export function Loading() {
  useLanguage();
  return (
    <div role="status" aria-label={tr("Loading")} className="skeletons">
      {[1, 2, 3].map((n) => (
        <div className="skeleton" key={n} />
      ))}
    </div>
  );
}
export function ErrorBox({ error }: { error: unknown }) {
  useLanguage();
  return error ? (
    <div role="alert" className="error">
      {error instanceof Error ? tr(error.message) : tr("Something went wrong.")}
    </div>
  ) : null;
}
export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  useLanguage();
  return (
    <div className="empty">
      <Wallet size={30} />
      <h3>{title}</h3>
      <p>
        {children || tr("Your financial picture starts with your first entry.")}
      </p>
    </div>
  );
}
export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  useLanguage();
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={onClose} aria-labelledby="modal-title">
      <div className="modal-head">
        <h2 id="modal-title">{title}</h2>
        <button
          className="icon-button"
          type="button"
          aria-label={tr("Close dialog")}
          onClick={onClose}
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Stat({
  label,
  value,
  note,
  positive = false,
}: {
  label: string;
  value: string;
  note: string;
  positive?: boolean;
}) {
  useLanguage();
  return (
    <article className="stat">
      <div className="stat-label">
        {label}
        <span className="stat-icon">
          {positive ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
        </span>
      </div>
      <strong>{value}</strong>
      <span className="muted text-sm">{note}</span>
    </article>
  );
}
export function BudgetBars({
  budgets,
  categories,
}: {
  budgets: Budget[];
  categories: Category[];
}) {
  useLanguage();
  return budgets.length ? (
    <div className="budget-list">
      {budgets.map((b) => (
        <div key={b.id}>
          <div className="row">
            <strong>
              {categoryName(categories.find((c) => c.id === b.category_id)) ||
                tr("Overall monthly budget")}
            </strong>
            <span>
              {currency(b.spent)} <small>/ {currency(b.amount)}</small>
            </span>
          </div>
          <div className="progress">
            <div
              style={{ width: `${Math.min(Number(b.utilization), 100)}%` }}
              className={
                Number(b.utilization) >= 100
                  ? "danger"
                  : Number(b.utilization) >= 80
                    ? "warning"
                    : ""
              }
            />
          </div>
          <div className="row muted text-xs">
            <span>
              {Number(b.utilization) >= 100
                ? tr("Budget exceeded")
                : Number(b.utilization) >= 80
                  ? tr("Approaching your limit")
                  : tr("Within budget")}
            </span>
            <span>
              {tr("{value}% used", { value: localizedDecimal(b.utilization) })}
            </span>
          </div>
        </div>
      ))}
    </div>
  ) : (
    <Empty title={tr("Make room for what matters")}>
      {tr("Set a monthly budget to track your spending here.")}
    </Empty>
  );
}
const colors = [
  "#267864",
  "#a3c7b4",
  "#e2ad68",
  "#b0a3ce",
  "#8db8d0",
  "#cf8491",
];
export function TrendChart({
  months,
  area = false,
}: {
  months: Report["months"];
  area?: boolean;
}) {
  useLanguage();
  const data = months.map((m) => ({
    month: new Date(`${m.month}-01T12:00:00`).toLocaleDateString(locale(), {
      month: "short",
    }),
    Income: Number(m.income),
    Expenses: Number(m.expense),
  }));
  const shared = [
    <CartesianGrid
      key="grid"
      strokeDasharray="3 4"
      vertical={false}
      stroke="var(--line)"
    />,
    <XAxis
      key="x"
      dataKey="month"
      axisLine={false}
      tickLine={false}
      tick={{ fill: "var(--muted)", fontSize: 12 }}
    />,
    <YAxis
      key="y"
      axisLine={false}
      tickLine={false}
      width={55}
      tick={{ fill: "var(--muted)", fontSize: 11 }}
    />,
    <Tooltip
      key="tooltip"
      contentStyle={{
        background: "var(--panel)",
        border: "1px solid var(--line)",
        borderRadius: 10,
      }}
      formatter={(v: number) => currency(v.toFixed(2))}
    />,
  ];
  return (
    <div
      className="chart"
      role="img"
      aria-label={tr("Monthly income and expenses chart")}
    >
      <ResponsiveContainer width="100%" height="100%">
        {area ? (
          <AreaChart data={data}>
            {shared}
            <Area
              type="monotone"
              dataKey="Income"
              name={tr("Income")}
              stroke="#267864"
              fill="#267864"
              fillOpacity={0.12}
            />
            <Area
              type="monotone"
              dataKey="Expenses"
              name={tr("Expenses")}
              stroke="#dda46a"
              fill="#dda46a"
              fillOpacity={0.1}
            />
          </AreaChart>
        ) : (
          <BarChart data={data} barGap={6}>
            {shared}
            <Bar
              dataKey="Income"
              name={tr("Income")}
              fill="#267864"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              dataKey="Expenses"
              name={tr("Expenses")}
              fill="#c6d9ce"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}
export function CategoryChart({
  categories,
}: {
  categories: Report["categories"];
}) {
  useLanguage();
  return categories.length ? (
    <div className="distribution">
      <div className="donut">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={categories.map((c) => ({
                name: categoryName(c),
                value: Number(c.amount),
              }))}
              dataKey="value"
              innerRadius="60%"
              outerRadius="90%"
              paddingAngle={3}
            >
              {categories.map((c, i) => (
                <Cell key={categoryName(c)} fill={colors[i % colors.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(v: number) => currency(v.toFixed(2))} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="legend-list">
        {categories.map((c, i) => (
          <div className="row" key={categoryName(c)}>
            <span>
              <i style={{ background: colors[i % colors.length] }} />
              {categoryName(c)}
            </span>
            <strong>{currency(c.amount)}</strong>
          </div>
        ))}
      </div>
    </div>
  ) : (
    <Empty title={tr("No expenses in this period")}>
      {tr("Your spending breakdown will appear here.")}
    </Empty>
  );
}
export function TransactionTable({
  transactions,
  accounts,
  categories,
  onEdit,
  onDelete,
}: {
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  onEdit?: (t: Transaction) => void;
  onDelete?: (t: Transaction) => void;
}) {
  useLanguage();
  return transactions.length ? (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{tr("Description")}</th>
            <th>{tr("Category")}</th>
            <th>{tr("Account")}</th>
            <th>{tr("Date")}</th>
            <th className="align-right">{tr("Amount")}</th>
            {onEdit && <th>{tr("Actions")}</th>}
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => (
            <tr key={t.id}>
              <td>
                <div className="transaction-name">
                  <span className={`transaction-icon ${t.kind}`}>
                    {t.kind === "transfer" ? (
                      <ArrowLeftRight size={17} />
                    ) : t.kind === "income" ? (
                      <ArrowDownLeft size={17} />
                    ) : (
                      <ArrowUpRight size={17} />
                    )}
                  </span>
                  <div>
                    <strong>{t.description}</strong>
                    <small>{t.notes || tr(t.kind)}</small>
                  </div>
                </div>
              </td>
              <td>
                <span className="tag">
                  {categoryName(
                    categories.find((c) => c.id === t.category_id),
                  ) || tr("Transfer")}
                </span>
              </td>
              <td>
                {accounts.find((a) => a.id === t.account_id)?.name}
                {t.to_account_id
                  ? ` → ${accounts.find((a) => a.id === t.to_account_id)?.name}`
                  : ""}
              </td>
              <td className="nowrap">
                {new Date(`${t.date}T12:00:00`).toLocaleDateString(locale(), {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </td>
              <td
                className={`align-right nowrap ${t.kind === "income" ? "green" : ""}`}
              >
                <strong>
                  {t.kind === "expense" ? "−" : t.kind === "income" ? "+" : ""}
                  {currency(t.amount)}
                </strong>
              </td>
              {onEdit && (
                <td>
                  <div className="actions">
                    <button
                      className="icon-button"
                      aria-label={tr("Edit {name}", { name: t.description })}
                      onClick={() => onEdit(t)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      className="icon-button"
                      aria-label={tr("Delete {name}", { name: t.description })}
                      onClick={() => onDelete?.(t)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty title={tr("No transactions yet")}>
      {tr("Add a transaction or adjust your filters to get started.")}
    </Empty>
  );
}
