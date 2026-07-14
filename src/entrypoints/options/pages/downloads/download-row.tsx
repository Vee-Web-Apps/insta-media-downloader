import { useState } from "react";
import type { DownloadRecord } from "@/storage/downloads";
import { openDownload } from "@/utils/open-download";
import {
  removeRecord,
  deleteRecordAndFile,
  hasFile,
} from "@/utils/delete-download";
import { formatBytes, formatDate } from "@/utils/format";
import { TrashIcon, VideoIcon, ImageIcon } from "@/components/icons";
import StatusCell from "../../components/status-cell";

const COLS = 6;

interface DownloadRowProps {
  row: DownloadRecord;
  onSourceClick?: (source: string) => void;
}

function DownloadRow({ row, onSourceClick }: DownloadRowProps) {
  const [confirming, setConfirming] = useState(false);
  const openable = row.status === "completed";
  const fileOnDisk = hasFile(row);

  if (confirming) {
    return (
      <tr className="bg-rose-50/40 dark:bg-rose-500/5">
        <td colSpan={COLS} className="px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate font-mono text-xs text-neutral-700 dark:text-neutral-300">
                {row.filename}
              </p>
              <p className="mt-0.5 text-xs text-neutral-500">
                {fileOnDisk
                  ? "Remove from history, or also delete the file from disk?"
                  : "Remove this item from history?"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                onClick={() => setConfirming(false)}
                className="rounded-md px-3 py-1.5 text-xs font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-brand-500 dark:text-neutral-300 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                onClick={() => void removeRecord(row)}
                className="rounded-md border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-brand-500 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                Remove from list
              </button>
              {fileOnDisk && (
                <button
                  onClick={() => void deleteRecordAndFile(row)}
                  className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-medium text-white outline-none transition-colors hover:bg-rose-700 focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  Delete file
                </button>
              )}
            </div>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr className="group hover:bg-neutral-50 dark:hover:bg-neutral-900/50">
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className={[
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
              row.mediaType === "video"
                ? "bg-rose-50 text-rose-500 dark:bg-rose-500/10"
                : "bg-sky-50 text-sky-500 dark:bg-sky-500/10",
            ].join(" ")}
          >
            {row.mediaType === "video" ? (
              <VideoIcon className="h-4 w-4" />
            ) : (
              <ImageIcon className="h-4 w-4" />
            )}
          </span>
          {openable ? (
            <button
              onClick={() => void openDownload(row)}
              title="Open file"
              className="truncate font-mono text-xs text-brand-600 hover:underline focus-visible:underline focus-visible:outline-none dark:text-brand-400 cursor-pointer"
            >
              {row.filename}
            </button>
          ) : (
            <span className="font-mono text-xs text-neutral-700 dark:text-neutral-300">
              {row.filename}
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3">
        <StatusCell
          status={row.status}
          received={row.received}
          total={row.total}
        />
      </td>
      <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">
        {row.source ? (
          <button
            onClick={() => onSourceClick?.(row.source!)}
            title={`Filter by ${row.source}`}
            className="rounded outline-none transition-colors hover:text-brand-600 hover:underline focus-visible:ring-2 focus-visible:ring-brand-500 dark:hover:text-brand-400"
          >
            {row.source}
          </button>
        ) : (
          <span className="text-neutral-400">—</span>
        )}
      </td>
      <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">
        {formatDate(row.createdAt)}
      </td>
      <td className="px-4 py-3 text-right tabular-nums text-neutral-600 dark:text-neutral-400">
        {formatBytes(row.total || row.received)}
      </td>
      <td className="px-4 py-3 text-right">
        <button
          onClick={() => setConfirming(true)}
          aria-label="Delete download"
          title="Delete"
          className="rounded p-1.5 text-neutral-400 outline-none transition-colors hover:bg-neutral-200 hover:text-neutral-700 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-brand-500 group-hover:opacity-100 dark:hover:bg-neutral-700 dark:hover:text-neutral-200"
        >
          <TrashIcon className="h-4 w-4" />
        </button>
      </td>
    </tr>
  );
}

export default DownloadRow;
