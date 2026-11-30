"use client";

import { Globe } from "lucide-react";
import { useLanguage } from "./language-provider";

export default function LanguageSwitcher() {
  const { locale, setLocale } = useLanguage();

  const toggleLanguage = () => {
    setLocale(locale === "id" ? "en" : "id");
  };

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={
        locale === "id"
          ? "Change language to English"
          : "Ganti bahasa ke Indonesia"
      }
      title={
        locale === "id"
          ? "Change language to English"
          : "Ganti bahasa ke Indonesia"
      }
      className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-md border border-border bg-secondary px-3 py-2 text-sm font-medium text-foreground transition hover:border-primary hover:bg-accent"
    >
      <Globe size={16} aria-hidden="true" className="shrink-0 text-primary" />
      <span className="whitespace-nowrap">
        <span className="hidden sm:inline">
          {locale === "id" ? "Indonesia" : "English"}
        </span>
        <span className="sm:hidden">
          {locale === "id" ? "ID" : "EN"}
        </span>
      </span>
    </button>
  );
}
