import { useState } from "react";
import { useDownloads } from "@/hooks/useDownloads";
import SectionHeader from "../../components/section-header";
import DownloadRow from "./download-row";
import ClearMenu from "./clear-menu";
import TypeFilter, { type MediaFilter } from "./type-filter";
import QueueBanner from "./queue-banner";

const PAGE_SIZE = 25;

function DownloadHistory() {
  const { downloads, loading } = useDownloads();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [filter, setFilter] = useState<MediaFilter>("all");

  const filtered =
    filter === "all"
      ? downloads
      : downloads.filter((d) => d.mediaType === filter);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const changeFilter = (v: MediaFilter) => {
    setFilter(v);
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <section>
      <SectionHeader
        title="Download History"
        description="Files you've saved with the extension."
      />
      <QueueBanner />
      <div className="mb-4 flex items-center justify-between">
        <span className="text-sm text-neutral-500">
          {loading
            ? "Loading…"
            : hasMore
              ? `Showing ${visible.length} of ${filtered.length} downloads`
              : `${filtered.length} download${filtered.length !== 1 ? "s" : ""}`}
        </span>
        <div className="flex gap-2">
          <TypeFilter value={filter} onChange={changeFilter} />
          <ClearMenu downloads={downloads} />
        </div>
      </div>

      {!loading && filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-200 py-16 text-center dark:border-neutral-800">
          <p className="text-sm text-neutral-500">
            {downloads.length === 0
              ? "No downloads yet."
              : "No downloads match this filter."}
          </p>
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
                <th className="px-4 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {visible.map((row) => (
                <DownloadRow key={row.id} row={row} />
              ))}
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
            Show more ({filtered.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </section>
  );
}

export default DownloadHistory;
