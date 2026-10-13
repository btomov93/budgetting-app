import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AccountForm, TransactionForm } from "./forms";
import { BudgetBars } from "./components";
import { currency, monthRange } from "./api";

function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      {children}
    </QueryClientProvider>
  );
}
describe("money presentation", () => {
  it("preserves cents for amounts beyond floating point precision", () => {
    expect(currency("9999999999999999.99")).toBe("€9,999,999,999,999,999.99");
    expect(currency("-0.10")).toBe("−€0.10");
  });
  it("calculates leap-year date filters", () => {
    expect(monthRange("2024-02")).toEqual({
      start: "2024-02-01",
      end: "2024-02-29",
    });
  });
});
it("submits account balances as decimal strings", async () => {
  const fetch = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(
      new Response(JSON.stringify({ id: 1 }), { status: 201 }),
    );
  const close = vi.fn();
  const user = userEvent.setup();
  render(<AccountForm close={close} />, { wrapper });
  await user.type(screen.getByLabelText("Account name"), "Savings");
  await user.clear(screen.getByLabelText("Opening balance (EUR)"));
  await user.type(screen.getByLabelText("Opening balance (EUR)"), "100.25");
  await user.click(screen.getByRole("button", { name: "Save account" }));
  await waitFor(() => expect(close).toHaveBeenCalled());
  expect(
    JSON.parse(fetch.mock.calls[0][1]?.body as string).opening_balance,
  ).toBe("100.25");
});
it("switches transfers to destination accounts and removes category", async () => {
  render(
    <TransactionForm
      accounts={[
        {
          id: 1,
          name: "Checking",
          type: "checking",
          opening_balance: "0",
          balance: "0",
        },
        {
          id: 2,
          name: "Savings",
          type: "savings",
          opening_balance: "0",
          balance: "0",
        },
      ]}
      categories={[]}
      close={() => {}}
    />,
    { wrapper },
  );
  await userEvent.click(screen.getByRole("button", { name: "transfer" }));
  expect(screen.getByLabelText("To account")).toBeInTheDocument();
  expect(screen.queryByLabelText("Category")).not.toBeInTheDocument();
});
it("keeps failed forms open and explains the error", async () => {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(
      JSON.stringify({ detail: "Duplicate name or record still in use" }),
      { status: 409 },
    ),
  );
  const close = vi.fn();
  render(<AccountForm close={close} />, { wrapper });
  await userEvent.type(screen.getByLabelText("Account name"), "Cash");
  await userEvent.click(screen.getByRole("button", { name: "Save account" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Duplicate name");
  expect(close).not.toHaveBeenCalled();
});
it("shows overspending explicitly", () => {
  render(
    <BudgetBars
      categories={[]}
      budgets={[
        {
          id: 1,
          month: "2026-10-01",
          category_id: null,
          amount: "100.00",
          spent: "120.00",
          utilization: "120.00",
        },
      ]}
    />,
  );
  expect(screen.getByText("Budget exceeded")).toBeInTheDocument();
  expect(screen.getByText("120.00% used")).toBeInTheDocument();
});
