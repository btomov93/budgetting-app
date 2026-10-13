import { getLanguage, locale } from "./i18n";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const csrfCookie = () =>
  document.cookie
    .split("; ")
    .find((c) => c.startsWith("csrf="))
    ?.slice(5) || "";
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfCookie(),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ detail: "Server unavailable" }));
    const detail =
      typeof error.detail === "string"
        ? error.detail
        : "Please check the form values.";
    throw new ApiError(response.status, detail);
  }
  return response.json();
}
// Formatting uses integer cents; floating-point conversion is restricted to chart coordinates.
export function currency(value: string = "0.00") {
  const negative = value.startsWith("-");
  const [whole, decimal = ""] = value.replace("-", "").split(".");
  const amount = `${negative ? "−" : ""}${BigInt(whole || "0").toLocaleString(locale())}${getLanguage() === "bg" ? "," : "."}${decimal.padEnd(2, "0").slice(0, 2)}`;
  return getLanguage() === "bg"
    ? `${amount}\u00a0€`
    : `${negative ? "−" : ""}€${amount.replace(/^−/, "")}`;
}
export function today() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Sofia",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export const currentMonth = () => today().slice(0, 7);
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  return {
    start: `${month}-01`,
    end: `${month}-${new Date(Date.UTC(y, m, 0)).getUTCDate()}`,
  };
}
