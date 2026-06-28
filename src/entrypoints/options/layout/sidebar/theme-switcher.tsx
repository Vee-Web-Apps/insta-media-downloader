import { useEffect, useState } from "react";
import { Theme, applyTheme, THEME_KEY, THEME_OPTIONS } from "../../utils/theme";

function ThemeSwitcher() {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem(THEME_KEY) as Theme | null) ?? "system",
  );

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem(THEME_KEY, theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [theme]);

  return (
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
  );
}

export default ThemeSwitcher;
