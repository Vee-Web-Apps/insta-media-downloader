import { useEffect, useState } from "react";
import { Logo, MonitorIcon, MoonIcon, SunIcon } from "./components/icons";
import { NAV } from "./sections";

type Theme = "light" | "dark" | "system";
const THEME_KEY = "options:theme";

function applyTheme(theme: Theme) {
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = theme === "dark" || (theme === "system" && systemDark);
  document.documentElement.classList.toggle("dark", dark);
}

const THEME_OPTIONS = [
  ["light", SunIcon],
  ["system", MonitorIcon],
  ["dark", MoonIcon],
] as const;

export default function App() {
  const [active, setActive] = useState(NAV[0].id);
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem(THEME_KEY) as Theme | null) ?? "system",
  );

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem(THEME_KEY, theme);
    if (theme !== "system") return;
    // Follow OS changes while in "system" mode.
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  const { version } = browser.runtime.getManifest();
  const ActiveSection = NAV.find((n) => n.id === active)!.component;

  return (
    <div className="flex min-h-screen bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      {/* Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex items-center gap-3 px-5 py-5">
          <Logo className="h-9 w-9" />
          <div>
            <div className="text-sm font-semibold leading-tight">
              Instagram Downloader
            </div>
            <div className="text-xs text-neutral-500">v{version}</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-2">
          {NAV.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === active;
            return (
              <button
                key={item.id}
                onClick={() => setActive(item.id)}
                className={[
                  "mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium outline-none transition-colors",
                  "focus-visible:ring-2 focus-visible:ring-violet-500",
                  isActive
                    ? "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300"
                    : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800",
                ].join(" ")}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Theme switcher */}
        <div className="px-3 py-4">
          <div className="flex rounded-lg border border-neutral-200 p-1 dark:border-neutral-800">
            {THEME_OPTIONS.map(([value, Icon]) => (
              <button
                key={value}
                onClick={() => setTheme(value)}
                aria-label={`${value} theme`}
                aria-pressed={theme === value}
                className={[
                  "flex flex-1 items-center justify-center rounded-md py-1.5 outline-none transition-colors",
                  "focus-visible:ring-2 focus-visible:ring-violet-500",
                  theme === value
                    ? "bg-neutral-100 text-violet-700 dark:bg-neutral-800 dark:text-violet-300"
                    : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200",
                ].join(" ")}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
          <p className="mt-3 px-1 text-xs text-neutral-400">
            Built with WXT · React · Tailwind
          </p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-10 py-10">
          <ActiveSection />
        </div>
      </main>
    </div>
  );
}
