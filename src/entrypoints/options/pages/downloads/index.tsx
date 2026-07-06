import { useState } from "react";
import { openDownload } from "@/utils/open-download";
import { useDownloads } from "@/hooks/useDownloads";
import { clear } from "@/storage/downloads";
import { formatBytes, formatDate } from "../../../../utils/format";
import { TrashIcon, VideoIcon, ImageIcon } from "../../components/icons";
import SectionHeader from "../../components/section-header";
import StatusCell from "../../components/status-cell";

const PAGE_SIZE = 25;

function DownloadHistory() {
  const { downloads, loading } = useDownloads();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const visible = downloads.slice(0, visibleCount);
  const hasMore = visibleCount < downloads.length;

  return (
    <section>
      <SectionHeader
        title="Download History"
        description="Files you've saved with the extension."
      />

      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm text-neutral-500">
          {loading
            ? "Loading…"
            : hasMore
              ? `Showing ${visible.length} of ${downloads.length} downloads`
              : `${downloads.length} downloads`}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => void clear()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            <TrashIcon className="h-3.5 w-3.5" />
            Clear all
          </button>
        </div>
      </div>

      {!loading && downloads.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-200 py-16 text-center dark:border-neutral-800">
          <p className="text-sm text-neutral-500">No downloads yet.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-neutral-200 dark:border-neutral-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-900">
              <tr>
                <th className="px-4 py-2.5 font-medium">File</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Source</th>
                <th className="px-4 py-2.5 font-medium">Date</th>
                <th className="px-4 py-2.5 text-right font-medium">Size</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {visible.map((row) => {
                const openable = row.status === "completed";
                return (
                  <tr
                    key={row.id}
                    className="hover:bg-neutral-50 dark:hover:bg-neutral-900/50"
                  >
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
                          <a
                            onClick={() => void openDownload(row)}
                            title="Open file"
                            className="truncate font-mono text-xs text-violet-600 hover:underline focus-visible:underline focus-visible:outline-none dark:text-violet-400 cursor-pointer"
                          >
                            {row.filename}
                          </a>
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
                      {row.source}
                    </td>
                    <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">
                      {formatDate(row.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-neutral-600 dark:text-neutral-400">
                      {formatBytes(row.total || row.received)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {hasMore && (
        <div className="mt-4 flex justify-center">
          <button
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="rounded-lg border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            Show more ({downloads.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </section>
  );
}

export default DownloadHistory;
