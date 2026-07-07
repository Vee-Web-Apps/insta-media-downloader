import { useState } from "react";
import {
  useDownloadsPage,
  type DownloadFilters,
} from "@/hooks/useDownloadsPage";
import SectionHeader from "../../components/section-header";
import DownloadRow from "./download-row";
import ClearMenu from "./clear-menu";
import TypeFilter, { type MediaFilter } from "./type-filter";
import SourceFilter from "./source-filter";
import DateFilter from "./date-filter";
import QueueBanner from "./queue-banner";

function DownloadHistory() {
  const [type, setType] = useState<MediaFilter>("all");
  const [source, setSource] = useState<string | undefined>(undefined);
  const [from, setFrom] = useState<number | undefined>(undefined);
  const [to, setTo] = useState<number | undefined>(undefined);

  const filters: DownloadFilters = {
    type: type === "all" ? undefined : type,
    source,
    from,
    to,
  };

  const { rows, total, loading, hasMore, loadMore } = useDownloadsPage(filters);

  const hasActiveFilter =
    type !== "all" ||
    source !== undefined ||
    from !== undefined ||
    to !== undefined;

  const clearFilters = (): void => {
    setType("all");
    setSource(undefined);
    setFrom(undefined);
    setTo(undefined);
  };

  return (
    <section>
      <SectionHeader
        title="Download History"
        description="Files you've saved with the extension."
      />
      <QueueBanner />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm text-neutral-500">
          {loading
            ? "Loading…"
            : hasMore
              ? `Showing ${rows.length} of ${total} downloads`
              : `${total} download${total !== 1 ? "s" : ""}`}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {hasActiveFilter && (
            <button
              onClick={clearFilters}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-500 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-neutral-400 dark:hover:bg-neutral-800"
            >
              Clear filters
            </button>
          )}
          <DateFilter
            from={from}
            to={to}
            onChange={(f, t) => {
              setFrom(f);
              setTo(t);
            }}
          />
          <SourceFilter value={source} onChange={setSource} />
          <TypeFilter value={type} onChange={setType} />
          <ClearMenu />
        </div>
      </div>

      {!loading && total === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-200 py-16 text-center dark:border-neutral-800">
          <p className="text-sm text-neutral-500">
            {hasActiveFilter
              ? "No downloads match these filters."
              : "No downloads yet."}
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
              {rows.map((row) => (
                <DownloadRow key={row.id} row={row} onSourceClick={setSource} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {hasMore && (
        <div className="mt-4 flex justify-center">
          <button
            onClick={loadMore}
            className="rounded-lg border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-600 outline-none transition-colors hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800"
          >
            Show more ({total - rows.length} remaining)
          </button>
        </div>
      )}
    </section>
  );
}

export default DownloadHistory;
