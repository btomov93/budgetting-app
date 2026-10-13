import { useEffect, useSyncExternalStore } from "react";
import { bg } from "./translations";

export type Language = "en" | "bg";
const STORAGE_KEY = "hearth-language";
function readLanguage(): Language {
  try {
    return localStorage.getItem(STORAGE_KEY) === "bg" ? "bg" : "en";
  } catch {
    return "en";
  }
}
let language: Language = readLanguage();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const getLanguage = () => language;
export const locale = () => (language === "bg" ? "bg-BG" : "en-GB");
export function setLanguage(next: Language) {
  language = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* Preference still works for this session. */
  }
  document.documentElement.lang = next;
  document.title =
    next === "bg" ? "Hearth · Лични финанси" : "Hearth · Personal finance";
  listeners.forEach((listener) => listener());
}
export function useLanguage() {
  return useSyncExternalStore(subscribe, getLanguage, () => "en" as const);
}
export function tr(key: string, values: Record<string, string | number> = {}) {
  const template = language === "bg" ? bg[key] || key : key;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    String(values[name] ?? match),
  );
}
export function categoryName(category?: {
  name: string;
  system_key?: string | null;
}) {
  return category
    ? category.system_key
      ? tr(category.system_key)
      : category.name
    : "";
}
export function monthLabel(month: string) {
  return new Date(`${month}-01T12:00:00`).toLocaleDateString(locale(), {
    month: "long",
    year: "numeric",
  });
}
export function localizedDecimal(value: string) {
  return language === "bg" ? value.replace(".", ",") : value;
}

// Inline SVG flags render consistently on Windows, where emoji flags may be letters.
export function LanguageSwitch() {
  const selected = useLanguage();
  return (
    <div className="language-switch" role="group" aria-label={tr("Language")}>
      <button
        type="button"
        aria-label="English"
        title="English"
        aria-pressed={selected === "en"}
        onClick={() => setLanguage("en")}
      >
        <svg viewBox="0 0 60 40" aria-hidden="true">
          <rect width="60" height="40" fill="#012169" />
          <path d="M0 0L60 40M60 0L0 40" stroke="#fff" strokeWidth="8" />
          <path d="M0 0L60 40M60 0L0 40" stroke="#c8102e" strokeWidth="3" />
          <path d="M30 0V40M0 20H60" stroke="#fff" strokeWidth="13" />
          <path d="M30 0V40M0 20H60" stroke="#c8102e" strokeWidth="7" />
        </svg>
      </button>
      <button
        type="button"
        aria-label="Български"
        title="Български"
        aria-pressed={selected === "bg"}
        onClick={() => setLanguage("bg")}
      >
        <svg viewBox="0 0 60 40" aria-hidden="true">
          <rect width="60" height="40" fill="#fff" />
          <path d="M0 20H60" stroke="#00966e" strokeWidth="13.34" />
          <path d="M0 33.33H60" stroke="#d62612" strokeWidth="13.34" />
        </svg>
      </button>
    </div>
  );
}

// Browser-native validation otherwise uses the browser's language, not the selected UI language.
export function LanguageEffects() {
  const selected = useLanguage();
  useEffect(() => {
    document.documentElement.lang = selected;
    document.title =
      selected === "bg"
        ? "Hearth · Лични финанси"
        : "Hearth · Personal finance";
    const clear = (event: Event) => {
      const field = event.target;
      if (
        field instanceof HTMLInputElement ||
        field instanceof HTMLSelectElement ||
        field instanceof HTMLTextAreaElement
      )
        field.setCustomValidity("");
    };
    const invalid = (event: Event) => {
      const field = event.target;
      if (
        !(
          field instanceof HTMLInputElement ||
          field instanceof HTMLSelectElement ||
          field instanceof HTMLTextAreaElement
        )
      )
        return;
      field.setCustomValidity("");
      const v = field.validity;
      let message = "Enter a valid value.";
      let values: Record<string, string | number> = {};
      if (v.valueMissing) message = "This field is required.";
      else if (v.tooShort && "minLength" in field) {
        message = "Use at least {count} characters.";
        values = { count: field.minLength };
      } else if (v.tooLong && "maxLength" in field) {
        message = "Use no more than {count} characters.";
        values = { count: field.maxLength };
      } else if (v.rangeUnderflow && field instanceof HTMLInputElement) {
        message = "Value must be at least {value}.";
        values = { value: field.min };
      } else if (v.rangeOverflow && field instanceof HTMLInputElement) {
        message = "Value must be at most {value}.";
        values = { value: field.max };
      } else if (v.stepMismatch)
        message = "Use a valid amount with at most two decimal places.";
      field.setCustomValidity(tr(message, values));
    };
    document
      .querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >("input,select,textarea")
      .forEach((field) => field.setCustomValidity(""));
    document.addEventListener("invalid", invalid, true);
    document.addEventListener("input", clear, true);
    document.addEventListener("change", clear, true);
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setLanguage(readLanguage());
    };
    window.addEventListener("storage", sync);
    return () => {
      document.removeEventListener("invalid", invalid, true);
      document.removeEventListener("input", clear, true);
      document.removeEventListener("change", clear, true);
      window.removeEventListener("storage", sync);
    };
  }, [selected]);
  return null;
}
