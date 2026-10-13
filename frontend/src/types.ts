export type Account = {
  id: number;
  name: string;
  type: string;
  opening_balance: string;
  balance: string;
};
export type Category = {
  id: number;
  name: string;
  kind: "income" | "expense";
  system_key?: string | null;
};
export type Transaction = {
  id: number;
  account_id: number;
  to_account_id: number | null;
  category_id: number | null;
  kind: "income" | "expense" | "transfer";
  amount: string;
  date: string;
  description: string;
  notes: string;
};
export type Budget = {
  id: number;
  month: string;
  category_id: number | null;
  amount: string;
  spent: string;
  utilization: string;
};
export type Report = {
  income: string;
  expenses: string;
  savings: string;
  savings_rate: string;
  months: { month: string; income: string; expense: string }[];
  categories: { name: string; amount: string; system_key?: string | null }[];
  previous?: Report;
  budgets?: Budget[];
};
export type DashboardData = Report & {
  balance: string;
  month: string;
  trends: Report["months"];
  budgets: Budget[];
  accounts: Account[];
  recent: Transaction[];
};
export type User = {
  id: number;
  username: string;
  currency: string;
  timezone: string;
};
