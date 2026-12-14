"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/client/format";
import { tx, useLocale } from "@/lib/client/locale";
import { applyTheme, readTheme, subscribeTheme, type Theme } from "@/lib/client/theme";

const ICON_CLASS =
  "absolute h-4 w-4 transition-[opacity,scale,filter] duration-300 ease-out-soft motion-reduce:transition-opacity";

function serverTheme(): Theme {
  return "dark";
}

export function ThemeToggle() {
  const { locale } = useLocale();
  const theme = useSyncExternalStore(subscribeTheme, readTheme, serverTheme);
  const nextTheme: Theme = theme === "dark" ? "light" : "dark";
  const label =
    nextTheme === "light"
      ? tx(locale, "Ganti ke mode terang", "Switch to light mode")
      : tx(locale, "Ganti ke mode gelap", "Switch to dark mode");

  return (
    <button
      type="button"
      onClick={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        applyTheme(nextTheme, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
      }}
      aria-label={label}
      title={label}
      className="mercury-btn-frosted relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-4xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
    >
      <Sun
        aria-hidden="true"
        className={cn(
          ICON_CLASS,
          theme === "light" ? "scale-100 opacity-100 blur-0" : "scale-25 opacity-0 blur-[4px]",
        )}
      />
      <Moon
        aria-hidden="true"
        className={cn(
          ICON_CLASS,
          theme === "dark" ? "scale-100 opacity-100 blur-0" : "scale-25 opacity-0 blur-[4px]",
        )}
      />
    </button>
  );
}
