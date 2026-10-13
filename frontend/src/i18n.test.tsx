import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  LanguageEffects,
  LanguageSwitch,
  categoryName,
  setLanguage,
  tr,
  useLanguage,
} from "./i18n";
import { TransactionForm } from "./forms";
import { ErrorBox } from "./components";
import { currency } from "./api";
import { Reports } from "./pages";

afterEach(() => {
  act(() => setLanguage("en"));
});
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false },
          },
        })
      }
    >
      {children}
    </QueryClientProvider>
  );
}
function Example() {
  useLanguage();
  return (
    <>
      <LanguageEffects />
      <LanguageSwitch />
      <h1>{tr("Dashboard")}</h1>
      <ErrorBox error={new Error("Invalid username or password")} />
    </>
  );
}

it("switches languages, metadata and accessible active flag without reloading", async () => {
  render(<Example />);
  await userEvent.click(screen.getByRole("button", { name: "Български" }));
  expect(screen.getByRole("heading")).toHaveTextContent("Общ преглед");
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Невалидно потребителско име или парола",
  );
  expect(document.documentElement.lang).toBe("bg");
  expect(localStorage.getItem("hearth-language")).toBe("bg");
  expect(screen.getByRole("button", { name: "Български" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await userEvent.click(screen.getByRole("button", { name: "English" }));
  expect(screen.getByRole("heading")).toHaveTextContent("Dashboard");
  expect(document.documentElement.lang).toBe("en");
});

it("preserves exact cents in Bulgarian and translates only system category labels", () => {
  act(() => setLanguage("bg"));
  expect(currency("9999999999999999.99")).toBe("9 999 999 999 999 999,99 €");
  expect(currency("-0.10")).toBe("−0,10 €");
  expect(categoryName({ name: "Salary", system_key: "Salary" })).toBe(
    "Заплата",
  );
  expect(categoryName({ name: "Salary" })).toBe("Salary");
  expect(categoryName({ name: "Моят проект" })).toBe("Моят проект");
});

it("keeps unsaved inputs and sends canonical types when language changes", async () => {
  const fetch = vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(
      new Response(JSON.stringify({ id: 1 }), { status: 201 }),
    );
  const close = vi.fn();
  render(
    <>
      <LanguageSwitch />
      <TransactionForm
        close={close}
        accounts={[
          {
            id: 1,
            name: "My account",
            type: "checking",
            opening_balance: "0",
            balance: "0",
          },
        ]}
        categories={[
          {
            id: 1,
            name: "Groceries",
            kind: "expense",
            system_key: "Groceries",
          },
        ]}
      />
    </>,
    { wrapper },
  );
  await userEvent.type(screen.getByLabelText("Description"), "My groceries");
  await userEvent.type(screen.getByLabelText("Amount (EUR)"), "12.34");
  await userEvent.selectOptions(
    screen.getByRole("combobox", { name: "Category" }),
    "1",
  );
  await userEvent.click(screen.getByRole("button", { name: "Български" }));
  expect(screen.getByLabelText("Описание")).toHaveValue("My groceries");
  expect(
    screen.getByRole("option", { name: "Хранителни продукти" }),
  ).toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("button", { name: "Запазване на транзакцията" }),
  );
  await waitFor(() => expect(close).toHaveBeenCalled());
  const body = JSON.parse(fetch.mock.calls[0][1]?.body as string);
  expect(body).toMatchObject({
    description: "My groceries",
    amount: "12.34",
    kind: "expense",
    category_id: 1,
  });
});

it("localizes browser validation messages", async () => {
  act(() => setLanguage("bg"));
  render(
    <>
      <LanguageEffects />
      <form>
        <input aria-label="Required" required />
        <button>Submit</button>
      </form>
    </>,
  );
  await userEvent.click(screen.getByRole("button", { name: "Submit" }));
  expect(
    (screen.getByLabelText("Required") as HTMLInputElement).validationMessage,
  ).toBe("Това поле е задължително.");
  await userEvent.type(screen.getByLabelText("Required"), "ok");
  expect(
    (screen.getByLabelText("Required") as HTMLInputElement).validationMessage,
  ).toBe("");
});

it("prompts for dates instead of endlessly loading an incomplete report range", async () => {
  vi.spyOn(globalThis, "fetch").mockImplementation(() => new Promise(() => {}));
  render(<Reports />, { wrapper });
  await userEvent.clear(screen.getByLabelText("From date"));
  expect(
    screen.getByText("Choose a start and end date to view your report."),
  ).toBeInTheDocument();
  expect(screen.queryByLabelText("Loading")).not.toBeInTheDocument();
});
