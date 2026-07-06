import { useQueue } from "@/hooks/useQueue";
import { cancelQueue } from "@/utils/queue-actions";
import { DownloadIcon } from "@/components/icons";

function QueueBanner() {
  const { queue } = useQueue();

  if (queue.status !== "running" && queue.status !== "canceling") return null;

  const done = queue.total - queue.items.length;
  const remaining = queue.items.length;
  const canceling = queue.status === "canceling";
  const pct = queue.total > 0 ? Math.round((done / queue.total) * 100) : 0;

  return (
    <div className="mb-4 flex items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 dark:border-violet-500/20 dark:bg-violet-500/10">
      <DownloadIcon className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />

      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-violet-800 dark:text-violet-200">
          {canceling
            ? "Stopping downloads…"
            : `Downloading ${Math.min(done + 1, queue.total)} of ${queue.total}`}
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-violet-200/60 dark:bg-violet-500/20">
            <div
              className="h-full bg-violet-500 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="shrink-0 text-xs tabular-nums text-violet-600 dark:text-violet-300">
            {remaining} left
          </span>
        </div>
      </div>

      {!canceling && (
        <button
          onClick={() => void cancelQueue()}
          className="shrink-0 rounded-lg border border-violet-300 bg-white px-3 py-1.5 text-xs font-medium text-violet-700 outline-none transition-colors hover:bg-violet-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-500/30 dark:bg-transparent dark:text-violet-200 dark:hover:bg-violet-500/20"
        >
          Stop
        </button>
      )}
    </div>
  );
}

export default QueueBanner;
