"use client";

import { useSyncExternalStore } from "react";

export type Locale = "id" | "en";

const STORAGE_KEY = "ngebisnisyuk-locale";
export const LOCALE_COOKIE_NAME = "ngebisnisyuk-locale";

export const LOCALE_INIT_SCRIPT = `(function(){var l;try{l=localStorage.getItem("${STORAGE_KEY}")}catch(e){}if(l!=="id"&&l!=="en"){l="id"}document.documentElement.dataset.locale=l;document.documentElement.lang=l})()`;

const listeners = new Set<() => void>();

export function readLocale(): Locale {
  if (typeof document === "undefined") return "id";
  return document.documentElement.dataset.locale === "en" ? "en" : "id";
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function serverLocale(): Locale {
  return "id";
}

export function applyLocale(locale: Locale) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.locale = locale;
  root.lang = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {}
  try {
    document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {}
  listeners.forEach((listener) => listener());
}

export function useLocale() {
  const locale = useSyncExternalStore(subscribeLocale, readLocale, serverLocale);
  return {
    locale,
    setLocale: applyLocale,
    toggleLocale: () => applyLocale(locale === "id" ? "en" : "id"),
  };
}

export function tx(locale: Locale, id: string, en: string): string {
  return locale === "en" ? en : id;
}
