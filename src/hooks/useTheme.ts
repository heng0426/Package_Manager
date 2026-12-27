import { useEffect, useLayoutEffect, useState } from "react";
import type { ThemeMode, UiStyle } from "../types";

const THEME_STORAGE_KEY = "pkgmgr.theme";
const UI_STYLE_STORAGE_KEY = "pkgmgr.uiStyle";

export function readCachedThemeMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "light" || saved === "dark" || saved === "system"
      ? saved
      : "system";
  } catch {
    return "system";
  }
}

export function readCachedUiStyle(): UiStyle {
  try {
    return localStorage.getItem(UI_STYLE_STORAGE_KEY) === "glass"
      ? "glass"
      : "heroui";
  } catch {
    return "heroui";
  }
}

export function normalizeUiStyle(raw: string | undefined | null): UiStyle {
  return raw === "glass" ? "glass" : "heroui";
}

function getSystemDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function useTheme(mode: ThemeMode) {
  const [systemDark, setSystemDark] = useState(getSystemDark);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolved: "light" | "dark" =
    mode === "system" ? (systemDark ? "dark" : "light") : mode;

  useLayoutEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore storage failures
    }
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.classList.toggle("dark", resolved === "dark");
    root.classList.toggle("light", resolved !== "dark");
    root.style.colorScheme = resolved;
  }, [mode, resolved]);

  return resolved;
}
