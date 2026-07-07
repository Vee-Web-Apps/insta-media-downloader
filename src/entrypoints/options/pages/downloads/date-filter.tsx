import { useEffect, useRef, useState } from "react";
import { HistoryIcon, ChevronDownIcon } from "@/components/icons";

interface DateFilterProps {
  from: number | undefined;
  to: number | undefined;
  onChange: (from: number | undefined, to: number | undefined) => void;
}

/** ms timestamp → "YYYY-MM-DD" in local time (for <input type="date">). */
function toInputValue(ts: number | undefined): string {
  if (ts === undefined) return "";
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** "YYYY-MM-DD" → local start-of-day ms (no Z, so parsed as local time). */
function startOfDay(v: string): number | undefined {
  return v ? new Date(`${v}T00:00:00`).getTime() : undefined;
}

/** "YYYY-MM-DD" → local end-of-day ms, so `to` is inclusive of that whole day. */
function endOfDay(v: string): number | undefined {
  return v ? new Date(`${v}T23:59:59.999`).getTime() : undefined;
}

function labelFor(from: number | undefined, to: number | undefined): string {
  const short = (ts: number) =>
    new Date(ts).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  if (from !== undefined && to !== undefined)
    return `${short(from)} – ${short(to)}`;
  if (from !== undefined) return `From ${short(from)}`;
  if (to !== undefined) return `Until ${short(to)}`;
  return "All dates";
}

function DateFilter({ from, to, onChange }: DateFilterProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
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

  const active = from !== undefined || to !== undefined;

  const inputCls =
    "mt-1 block w-full rounded-md border border-neutral-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/30 dark:border-neutral-700 dark:bg-neutral-900";

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={[
          "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-violet-500",
          active
            ? "border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300"
            : "border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800",
        ].join(" ")}
      >
        <HistoryIcon className="h-3.5 w-3.5" />
        {labelFor(from, to)}
        <ChevronDownIcon className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div className="absolute right-0 z-10 mt-1 w-64 rounded-lg border border-neutral-200 bg-white p-3 shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
          <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-300">
            From
            <input
              type="date"
              value={toInputValue(from)}
              max={toInputValue(to) || undefined}
              onChange={(e) => onChange(startOfDay(e.target.value), to)}
              className={inputCls}
            />
          </label>
          <label className="mt-3 block text-xs font-medium text-neutral-600 dark:text-neutral-300">
            To
            <input
              type="date"
              value={toInputValue(to)}
              min={toInputValue(from) || undefined}
              onChange={(e) => onChange(from, endOfDay(e.target.value))}
              className={inputCls}
            />
          </label>

          {active && (
            <button
              onClick={() => onChange(undefined, undefined)}
              className="mt-3 w-full rounded-md px-3 py-1.5 text-xs font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              Clear dates
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default DateFilter;
