import { DownloadStatus } from "@/storage/downloads";

export const STATUS_STYLES: Record<
  DownloadStatus,
  { label: string; cls: string }
> = {
  queued: {
    label: "Queued",
    cls: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300",
  },
  downloading: {
    label: "Downloading",
    cls: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
  },
  paused: {
    label: "Paused",
    cls: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  },
  completed: {
    label: "Completed",
    cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  },
  canceled: {
    label: "Canceled",
    cls: "bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400",
  },
  failed: {
    label: "Failed",
    cls: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
  },
};
