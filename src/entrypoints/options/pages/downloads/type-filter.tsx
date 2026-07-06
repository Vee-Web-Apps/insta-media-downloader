import { useEffect, useRef, useState } from "react";
import type { MediaType } from "@/storage/downloads";
import {
  FilterIcon,
  ChevronDownIcon,
  ImageIcon,
  VideoIcon,
} from "../../components/icons";

export type MediaFilter = "all" | MediaType;

interface TypeFilterProps {
  value: MediaFilter;
  onChange: (v: MediaFilter) => void;
}

const OPTIONS: { value: MediaFilter; label: string }[] = [
  { value: "all", label: "All types" },
  { value: "image", label: "Images" },
  { value: "video", label: "Videos" },
];

function TypeFilter({ value, onChange }: TypeFilterProps) {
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

  const current = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0];

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
      >
        <FilterIcon className="h-3.5 w-3.5" />
        {current.label}
        <ChevronDownIcon className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div className="absolute right-0 z-10 mt-1 w-40 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
          {OPTIONS.map((opt) => {
            const active = opt.value === value;
            return (
              <button
                key={opt.value}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={[
                  "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-xs outline-none transition-colors focus-visible:bg-neutral-100 dark:focus-visible:bg-neutral-800",
                  active
                    ? "bg-neutral-100 font-medium text-violet-700 dark:bg-neutral-800 dark:text-violet-300"
                    : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800",
                ].join(" ")}
              >
                {opt.value === "image" && <ImageIcon className="h-3.5 w-3.5" />}
                {opt.value === "video" && <VideoIcon className="h-3.5 w-3.5" />}
                {opt.value === "all" && <FilterIcon className="h-3.5 w-3.5" />}
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default TypeFilter;
