import { tr, useLanguage, categoryName } from "./i18n";
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, today } from "./api";
import { ErrorBox, Field, Modal } from "./components";
import type { Account, Category, Transaction } from "./types";

export function TransactionForm({
  transaction,
  accounts,
  categories,
  close,
}: {
  transaction?: Transaction;
  accounts: Account[];
  categories: Category[];
  close: () => void;
}) {
  useLanguage();
  const client = useQueryClient();
  const [kind, setKind] = useState(transaction?.kind || "expense");
  const save = useMutation({
    mutationFn: (body: unknown) =>
      api(
        `/transactions${transaction ? `/${transaction.id}` : ""}`,
        transaction ? "PUT" : "POST",
        body,
      ),
    onSuccess: () => {
      client.invalidateQueries();
      close();
    },
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    save.mutate({
      kind,
      amount: f.get("amount"),
      date: f.get("date"),
      description: f.get("description"),
      notes: f.get("notes"),
      account_id: Number(f.get("account_id")),
      category_id: kind === "transfer" ? null : Number(f.get("category_id")),
      to_account_id:
        kind === "transfer" ? Number(f.get("to_account_id")) : null,
    });
  }
  return (
    <Modal
      title={transaction ? tr("Edit transaction") : tr("Add a transaction")}
      onClose={close}
    >
      <form onSubmit={submit} className="form-grid">
        <ErrorBox error={save.error} />
        <div className="segmented">
          {(["expense", "income", "transfer"] as const).map((k) => (
            <button
              type="button"
              className={kind === k ? "active" : ""}
              onClick={() => setKind(k)}
              key={tr(k)}
            >
              {tr(k)}
            </button>
          ))}
        </div>
        <Field label={tr("Description")}>
          <input
            name="description"
            required
            maxLength={250}
            defaultValue={transaction?.description}
            placeholder={tr("What was it for?")}
            autoFocus
          />
        </Field>
        <div className="form-pair">
          <Field label={tr("Amount (EUR)")}>
            <input
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              max="9999999999999999.99"
              required
              defaultValue={transaction?.amount}
              placeholder="0.00"
            />
          </Field>
          <Field label={tr("Date")}>
            <input
              name="date"
              type="date"
              required
              defaultValue={transaction?.date || today()}
            />
          </Field>
        </div>
        <Field label={kind === "transfer" ? tr("From account") : tr("Account")}>
          <select
            name="account_id"
            required
            defaultValue={transaction?.account_id || accounts[0]?.id}
          >
            <option value="" disabled>
              {tr("Select account")}
            </option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </Field>
        {kind === "transfer" ? (
          <Field label={tr("To account")}>
            <select
              name="to_account_id"
              required
              defaultValue={transaction?.to_account_id || ""}
            >
              <option value="" disabled>
                {tr("Select destination")}
              </option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label={tr("Category")}>
            <select
              name="category_id"
              key={kind}
              required
              defaultValue={
                transaction?.kind === kind ? transaction.category_id || "" : ""
              }
            >
              <option value="" disabled>
                {tr("Select category")}
              </option>
              {categories
                .filter((c) => c.kind === kind)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {categoryName(c)}
                  </option>
                ))}
            </select>
          </Field>
        )}
        <Field label={tr("Notes (optional)")}>
          <textarea
            name="notes"
            maxLength={2000}
            defaultValue={transaction?.notes}
            rows={2}
          />
        </Field>
        {!accounts.length && (
          <p className="error">
            {tr("Create an account before adding transactions.")}
          </p>
        )}
        <button
          className="button primary"
          disabled={save.isPending || !accounts.length}
        >
          {save.isPending ? tr("Saving…") : tr("Save transaction")}
        </button>
      </form>
    </Modal>
  );
}

export function AccountForm({
  account,
  close,
}: {
  account?: Account;
  close: () => void;
}) {
  useLanguage();
  const client = useQueryClient();
  const [accountType, setAccountType] = useState(
    !account || ["checking", "savings", "cash"].includes(account.type)
      ? account?.type || "checking"
      : "custom",
  );
  const save = useMutation({
    mutationFn: (body: unknown) =>
      api(
        `/accounts${account ? `/${account.id}` : ""}`,
        account ? "PUT" : "POST",
        body,
      ),
    onSuccess: () => {
      client.invalidateQueries();
      close();
    },
  });
  return (
    <Modal
      title={account ? tr("Edit account") : tr("Create an account")}
      onClose={close}
    >
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const body = Object.fromEntries(f);
          if (accountType === "custom") body.type = body.custom_type;
          delete body.custom_type;
          save.mutate(body);
        }}
      >
        <ErrorBox error={save.error} />
        <Field label={tr("Account name")}>
          <input
            name="name"
            required
            maxLength={100}
            autoFocus
            defaultValue={account?.name}
            placeholder={tr("Everyday account")}
          />
        </Field>
        <Field label={tr("Account type")}>
          <select
            name="type"
            value={accountType}
            onChange={(e) => setAccountType(e.target.value)}
          >
            {["checking", "savings", "cash"].map((type) => (
              <option key={type} value={type}>
                {tr(type)}
              </option>
            ))}
            <option value="custom">{tr("Custom type")}</option>
          </select>
        </Field>
        {accountType === "custom" && (
          <Field label={tr("Custom account type")}>
            <input
              name="custom_type"
              required
              maxLength={50}
              defaultValue={account?.type}
            />
          </Field>
        )}
        <Field label={tr("Opening balance (EUR)")}>
          <input
            name="opening_balance"
            type="number"
            step="0.01"
            required
            defaultValue={account?.opening_balance || "0.00"}
          />
        </Field>
        <p className="muted text-sm">
          {tr(
            "The opening balance is your starting point, before recorded transactions. Changing it adjusts the current balance.",
          )}
        </p>
        <button disabled={save.isPending} className="button primary">
          {tr("Save account")}
        </button>
      </form>
    </Modal>
  );
}

export function CategoryForm({
  category,
  close,
}: {
  category?: Category;
  close: () => void;
}) {
  useLanguage();
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: (body: unknown) =>
      api(
        `/categories${category ? `/${category.id}` : ""}`,
        category ? "PUT" : "POST",
        body,
      ),
    onSuccess: () => {
      client.invalidateQueries();
      close();
    },
  });
  return (
    <Modal
      title={category ? tr("Edit category") : tr("Create a category")}
      onClose={close}
    >
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          const body = Object.fromEntries(new FormData(e.currentTarget));
          if (category && body.name === categoryName(category))
            body.name = category.name;
          save.mutate(body);
        }}
      >
        <ErrorBox error={save.error} />
        <Field label={tr("Category name")}>
          <input
            name="name"
            required
            maxLength={100}
            autoFocus
            defaultValue={categoryName(category)}
          />
        </Field>
        <Field label={tr("Type")}>
          <select name="kind" defaultValue={category?.kind || "expense"}>
            <option value="expense">{tr("Expense")}</option>
            <option value="income">{tr("Income")}</option>
          </select>
        </Field>
        <button disabled={save.isPending} className="button primary">
          {tr("Save category")}
        </button>
      </form>
    </Modal>
  );
}

type ImportResult = {
  imported: number;
  failed: number;
  duplicates: number;
  rows: { row: number; status: string; description?: string; error?: string }[];
};
export function ImportForm({
  accounts,
  categories,
  close,
}: {
  accounts: Account[];
  categories: Category[];
  close: () => void;
}) {
  useLanguage();
  const client = useQueryClient();
  const [csv, setCsv] = useState("");
  const [fileError, setFileError] = useState("");
  const [kind, setKind] = useState("expense");
  const [payload, setPayload] = useState<unknown>();
  const [result, setResult] = useState<ImportResult>();
  const [done, setDone] = useState(false);
  const run = useMutation({
    mutationFn: ({ body, commit }: { body: unknown; commit: boolean }) =>
      api<ImportResult>(
        `/imports/${commit ? "commit" : "preview"}`,
        "POST",
        body,
      ),
    onSuccess: (data, vars) => {
      setResult(data);
      setDone(vars.commit);
      if (vars.commit) client.invalidateQueries();
    },
  });
  return (
    <Modal title={tr("Import transactions")} onClose={close}>
      <form
        className="form-grid"
        onChange={() => {
          setResult(undefined);
          setDone(false);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const body = {
            csv_text: csv,
            account_id: Number(f.get("account_id")),
            category_id: Number(f.get("category_id")),
            kind,
            skip_duplicates: f.get("skip") === "on",
            mapping: {
              date: f.get("date"),
              amount: f.get("amount"),
              description: f.get("description"),
            },
          };
          setPayload(body);
          run.mutate({ body, commit: false });
        }}
      >
        <fieldset disabled={run.isPending} className="import-fields">
          <ErrorBox
            error={run.error || (fileError ? new Error(fileError) : null)}
          />
          <p className="muted">
            {tr(
              "One account and category per import. Use positive amounts and YYYY-MM-DD dates. Maximum 1,000 rows / 1 MB.",
            )}
          </p>
          <Field label={tr("CSV file")}>
            <input
              type="file"
              accept=".csv,text/csv"
              required
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file && file.size <= 1_000_000) {
                  setCsv(await file.text());
                  setFileError("");
                } else {
                  setCsv("");
                  setFileError("Select a CSV smaller than 1 MB.");
                }
              }}
            />
          </Field>
          <div className="form-pair">
            <Field label={tr("Account")}>
              <select name="account_id" required>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={tr("Type")}>
              <select value={kind} onChange={(e) => setKind(e.target.value)}>
                <option value="expense">{tr("Expense")}</option>
                <option value="income">{tr("Income")}</option>
              </select>
            </Field>
          </div>
          <Field label={tr("Category")}>
            <select name="category_id" key={kind} required>
              {categories
                .filter((c) => c.kind === kind)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {categoryName(c)}
                  </option>
                ))}
            </select>
          </Field>
          <p className="text-sm">
            {tr("Enter the exact column names from your CSV header:")}
          </p>
          <div className="form-pair">
            {["date", "amount", "description"].map((key) => (
              <Field key={key} label={tr(`${key} column`)}>
                <input name={key} defaultValue={key} required />
              </Field>
            ))}
          </div>
          <label className="checkbox">
            <input type="checkbox" name="skip" defaultChecked />
            {tr("Skip likely duplicates")}
          </label>
          <button className="button secondary" disabled={!csv || run.isPending}>
            {tr("Preview import")}
          </button>
        </fieldset>
      </form>
      {result && (
        <div className="import-results">
          <p role="status">
            {done
              ? tr("{count} imported", { count: result.imported }) + " · "
              : ""}
            {tr("{failed} invalid · {duplicates} duplicates", {
              failed: result.failed,
              duplicates: result.duplicates,
            })}
          </p>
          <div className="import-preview">
            <table>
              <thead>
                <tr>
                  <th>{tr("Row")}</th>
                  <th>{tr("Description")}</th>
                  <th>{tr("Status")}</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r) => (
                  <tr key={r.row}>
                    <td>{r.row}</td>
                    <td>{r.description || tr(r.error || "")}</td>
                    <td>{tr(r.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!done && (
            <button
              className="button primary"
              disabled={run.isPending}
              onClick={() => run.mutate({ body: payload, commit: true })}
            >
              {tr("Import valid rows")}
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}
