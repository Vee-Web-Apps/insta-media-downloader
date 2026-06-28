import { SunIcon, MonitorIcon, MoonIcon } from "../components/icons";

export type Theme = "light" | "dark" | "system";
export const THEME_KEY = "options:theme";

export function applyTheme(theme: Theme) {
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = theme === "dark" || (theme === "system" && systemDark);
  document.documentElement.classList.toggle("dark", dark);
}

export const THEME_OPTIONS = [
  ["light", SunIcon],
  ["system", MonitorIcon],
  ["dark", MoonIcon],
] as const;
