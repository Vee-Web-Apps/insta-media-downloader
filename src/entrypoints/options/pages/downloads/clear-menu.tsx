import { useEffect, useRef, useState } from "react";
import type { DownloadRecord } from "@/storage/downloads";
import {
  clearHistory,
  clearHistoryAndFiles,
  hasFile,
} from "@/utils/delete-download";
import { TrashIcon, ChevronDownIcon } from "../../components/icons";

type View = "closed" | "menu" | "confirmHistory" | "confirmFiles";

interface ClearMenuProps {
  downloads: DownloadRecord[];
}

function ConfirmPanel({
  message,
  confirmLabel,
  destructive,
  onCancel,
  onConfirm,
}: {
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="p-2">
      <p className="px-1 text-xs text-neutral-600 dark:text-neutral-300">
        {message}
      </p>
      <div className="mt-3 flex justify-end gap-2">
        <button
          onClick={onCancel}
          className="rounded-md px-3 py-1.5 text-xs font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className={[
            "rounded-md px-3 py-1.5 text-xs font-medium text-white outline-none transition-colors focus-visible:ring-2",
            destructive
              ? "bg-rose-600 hover:bg-rose-700 focus-visible:ring-rose-500"
              : "bg-violet-600 hover:bg-violet-700 focus-visible:ring-violet-500",
          ].join(" ")}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}

function ClearMenu({ downloads }: ClearMenuProps) {
  const [view, setView] = useState<View>("closed");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (view === "closed") return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setView("closed");
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setView("closed");
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onEsc);
    };
  }, [view]);

  const fileCount = downloads.filter(hasFile).length;
  const files = (n: number) => `${n} file${n === 1 ? "" : "s"}`;

  const menuItem =
    "block w-full rounded-md px-3 py-2 text-left outline-none transition-colors hover:bg-neutral-100 focus-visible:bg-neutral-100 dark:hover:bg-neutral-800 dark:focus-visible:bg-neutral-800";

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setView(view === "closed" ? "menu" : "closed")}
        disabled={downloads.length === 0}
        aria-haspopup="menu"
        aria-expanded={view !== "closed"}
        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 disabled:opacity-50 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
      >
        <TrashIcon className="h-3.5 w-3.5" />
        Clear
        <ChevronDownIcon className="h-3.5 w-3.5" />
      </button>

      {view !== "closed" && (
        <div className="absolute right-0 z-10 mt-1 w-72 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg dark:border-neutral-800 dark:bg-neutral-900">
          {view === "menu" && (
            <>
              <button
                onClick={() => setView("confirmHistory")}
                className={menuItem}
              >
                <div className="text-xs font-medium">Clear history</div>
                <div className="mt-0.5 text-[11px] text-neutral-500">
                  Remove all entries. Files stay on your computer.
                </div>
              </button>
              <button
                onClick={() => setView("confirmFiles")}
                disabled={fileCount === 0}
                className={`${menuItem} disabled:opacity-40`}
              >
                <div className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  Clear history and delete all files
                </div>
                <div className="mt-0.5 text-[11px] text-neutral-500">
                  Also deletes {files(fileCount)} from disk. Can’t be undone.
                </div>
              </button>
            </>
          )}

          {view === "confirmHistory" && (
            <ConfirmPanel
              message={`Remove all ${downloads.length} entries from history? Your files stay on disk.`}
              confirmLabel="Clear history"
              onCancel={() => setView("menu")}
              onConfirm={() => {
                void clearHistory();
                setView("closed");
              }}
            />
          )}

          {view === "confirmFiles" && (
            <ConfirmPanel
              destructive
              message={`Delete ${files(fileCount)} from disk and clear all history? This can’t be undone.`}
              confirmLabel={`Delete ${files(fileCount)}`}
              onCancel={() => setView("menu")}
              onConfirm={() => {
                void clearHistoryAndFiles(downloads);
                setView("closed");
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default ClearMenu;
