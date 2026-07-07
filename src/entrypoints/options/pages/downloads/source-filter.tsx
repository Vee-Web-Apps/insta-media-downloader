import { useEffect, useRef, useState } from "react";
import { listSources } from "@/storage/downloads";
import { FilterIcon, ChevronDownIcon } from "@/components/icons";

interface SourceFilterProps {
  value: string | undefined;
  onChange: (v: string | undefined) => void;
}

/**
 * Source filter. The dropdown holds the distinct handles from history (loaded
 * once per open via listSources — an index-key walk, no record bodies). Typing
 * filters that small in-memory list; selecting one runs an exact-match query
 * upstream. So substring matching lives here over ~handful of strings, never as
 * a storage scan.
 */
function SourceFilter({ value, onChange }: SourceFilterProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sources, setSources] = useState<string[]>([]);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    void listSources().then(setSources);

    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  const filtered = q
    ? sources.filter((s) => s.toLowerCase().includes(q))
    : sources;

  const close = (): void => {
    setOpen(false);
    setQuery("");
  };

  const itemBase =
    "flex w-full items-center rounded-md px-3 py-2 text-left text-xs outline-none transition-colors focus-visible:bg-neutral-100 dark:focus-visible:bg-neutral-800";

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex max-w-[12rem] items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
      >
        <FilterIcon className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">{value ?? "All sources"}</span>
        <ChevronDownIcon className="h-3.5 w-3.5 shrink-0" />
      </button>

      {open && (
        <div className="absolute right-0 z-10 mt-1 w-56 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search source…"
            className="mb-1 block w-full rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/30 dark:border-neutral-700 dark:bg-neutral-900"
          />

          <div className="max-h-64 overflow-y-auto">
            <button
              onClick={() => {
                onChange(undefined);
                close();
              }}
              className={[
                itemBase,
                value === undefined
                  ? "bg-neutral-100 font-medium text-violet-700 dark:bg-neutral-800 dark:text-violet-300"
                  : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800",
              ].join(" ")}
            >
              All sources
            </button>

            {filtered.map((s) => (
              <button
                key={s}
                onClick={() => {
                  onChange(s);
                  close();
                }}
                className={[
                  itemBase,
                  s === value
                    ? "bg-neutral-100 font-medium text-violet-700 dark:bg-neutral-800 dark:text-violet-300"
                    : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800",
                ].join(" ")}
              >
                <span className="truncate">{s}</span>
              </button>
            ))}

            {filtered.length === 0 && (
              <p className="px-3 py-2 text-xs text-neutral-400">
                No matching sources.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default SourceFilter;
