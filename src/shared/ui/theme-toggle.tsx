import { useLayoutEffect, useState } from "react";
import { nextTheme, resolveTheme, THEME_COLORS, THEME_KEY, type Theme } from "@/shared/lib/theme.ts";
import { useT } from "@/i18n/provider";
import { MoonIcon, SunIcon } from "./icons";

function readSaved(): string | null {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

function save(theme: Theme): boolean {
  try {
    localStorage.setItem(THEME_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme]);
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const [theme, setTheme] = useState<Theme>(() =>
    resolveTheme(readSaved(), matchMedia("(prefers-color-scheme: dark)").matches),
  );

  useLayoutEffect(() => applyTheme(theme), [theme]);
  const t = useT();
  const Icon = theme === "dark" ? SunIcon : MoonIcon;
  const label = theme === "dark" ? t.header.lightTheme : t.header.darkTheme;

  const toggle = () => {
    const next = nextTheme(theme);
    save(next);
    setTheme(next);
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={label}
        title={label}
        className="flex size-9 shrink-0 items-center justify-center rounded-xl text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
      >
        <Icon className="size-4.5" />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="flex h-11 items-center justify-center gap-2 rounded-xl bg-stone-100 px-4 text-sm font-semibold text-stone-700 transition hover:bg-stone-200/70"
    >
      <Icon className="size-4.5" />
      {label}
    </button>
  );
}
