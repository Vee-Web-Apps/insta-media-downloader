import { ReactNode, useState, useEffect } from "react";
import { MediaDescriptor } from "@/content/types";
import { extractActiveTabMedia } from "@/content/run-extractor";
import { DownloadRecord } from "@/storage/downloads";
import DetailRow from "../components/detail-row";
import {
  statusInfo,
  startDownload,
  isPending,
} from "../utils/download-actions";
import { enqueueDownloads, cancelQueue } from "@/utils/queue-actions";
import MediaBadge from "../components/media-badge";
import TypeToggle, { type MediaFilter } from "../components/type-toggle";
import BulkDownloadButton from "../components/bulk-download-button";
import Thumbnail from "../components/thumbnail";
import { useQueue } from "@/hooks/useQueue";
import { useSettings } from "@/hooks/useSettings";
import { useDownloadsBySourceUrls } from "@/hooks/useDownloadsBySourceUrls";

const COLS = 3;

function InstagramPanel() {
  const { settings } = useSettings();
  const [media, setMedia] = useState<MediaDescriptor[] | null>(null);
  const urls = media?.map((d) => d.sourceUrl) ?? [];
  const { records } = useDownloadsBySourceUrls(urls);
  const [expandedId, setExpandedId] = useState<string | null>(null); // accordion
  const [filter, setFilter] = useState<MediaFilter>("all");
  const { queue } = useQueue();

  useEffect(() => {
    extractActiveTabMedia()
      .then(setMedia)
      .catch(() => setMedia([]));
  }, []);

  const recordFor = (d: MediaDescriptor): DownloadRecord | undefined =>
    records.get(d.sourceUrl);

  if (media === null)
    return (
      <div className="px-4 py-6 text-center text-xs text-neutral-400">
        Scanning page…
      </div>
    );

  if (media.length === 0)
    return (
      <div className="px-4 py-6 text-center">
        <p className="text-sm font-medium">No downloadable media found</p>
        <p className="mt-1 text-xs text-neutral-400">
          Please open an image or video to view it in the popup. If it fails to
          load, please refresh the page.
        </p>
      </div>
    );

  const hasImages = media.some((d) => d.mediaType === "image");
  const hasVideos = media.some((d) => d.mediaType === "video");
  const mixed = hasImages && hasVideos;

  // Filter is only meaningful when both types are present.
  const visibleMedia =
    mixed && filter !== "all"
      ? media.filter((d) => d.mediaType === filter)
      : media;

  const pendingItems = visibleMedia.filter((d) => isPending(d, recordFor));
  const done = queue.total - queue.items.length;

  const expandedIndex = visibleMedia.findIndex((d) => d.id === expandedId);
  const insertAfter =
    expandedIndex === -1
      ? -1
      : Math.min(
          Math.floor(expandedIndex / COLS) * COLS + (COLS - 1),
          visibleMedia.length - 1,
        );

  const items: ReactNode[] = [];
  visibleMedia.forEach((d, index) => {
    const s = statusInfo(recordFor(d));
    const isOpen = d.id === expandedId;

    items.push(
      <li
        key={d.id}
        className={[
          "group relative overflow-hidden rounded-lg border transition-colors",
          isOpen
            ? "border-brand-400 ring-2 ring-brand-300"
            : "border-neutral-100",
        ].join(" ")}
      >
        <Thumbnail
          src={d.thumbnailUrl ?? d.sourceUrl}
          type={d.mediaType}
          className="aspect-square w-full object-cover"
        />

        <MediaBadge type={d.mediaType} />

        {/* progress sliver for in-flight items */}
        {s.active && (
          <div className="absolute inset-x-0 top-0 h-1 bg-black/20">
            <div
              className="h-full bg-brand-500"
              style={{ width: `${s.pct}%` }}
            />
          </div>
        )}

        {/* two affordances, revealed on hover (stay visible when done or open) */}
        <div
          className={[
            "absolute inset-x-0 bottom-0 flex text-[11px] font-medium transition-opacity",
            s.done || isOpen
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100",
          ].join(" ")}
        >
          <button
            onClick={() =>
              void startDownload(
                d,
                settings.askWhereToSave,
                settings.filenameTemplate,
                settings.imageFormat,
              )
            }
            disabled={s.done || s.active}
            className={[
              "flex-1 py-1 text-white transition-colors",
              s.done
                ? "bg-emerald-600/90"
                : s.active
                  ? "bg-brand-500/90"
                  : "bg-brand-600/90 hover:bg-brand-700/90",
            ].join(" ")}
          >
            {s.label}
          </button>
          {/* Resolution picker is image-only; videos rarely vary in dimension,
              so they stay a single full-width Download with no ••• affordance. */}
          {d.mediaType === "image" && (
            <button
              onClick={() => setExpandedId(isOpen ? null : d.id)}
              aria-label="More options"
              className="bg-neutral-900/80 px-2 py-1 text-white transition-colors hover:bg-neutral-900"
            >
              •••
            </button>
          )}
        </div>
      </li>,
    );

    if (index === insertAfter && expandedIndex !== -1) {
      const expanded = visibleMedia[expandedIndex];
      items.push(
        <li key="detail" className="col-span-3">
          <DetailRow
            d={expanded}
            rec={recordFor(expanded)}
            onDownload={(variant) =>
              void startDownload(
                expanded,
                settings.askWhereToSave,
                settings.filenameTemplate,
                settings.imageFormat,
                variant,
              )
            }
            onClose={() => setExpandedId(null)}
          />
        </li>,
      );
    }
  });

  return (
    <div className="px-4 py-3">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">
        {visibleMedia.length} item{visibleMedia.length !== 1 ? "s" : ""}
      </p>
      {mixed && (
        <div className="mb-2">
          <TypeToggle
            value={filter}
            onChange={(v) => {
              setFilter(v);
              setExpandedId(null);
            }}
          />
        </div>
      )}

      {visibleMedia.length > 1 && (
        <div className="mb-2">
          <BulkDownloadButton
            pendingCount={pendingItems.length}
            running={queue.status === "running"}
            canceling={queue.status === "canceling"}
            done={done}
            total={queue.total}
            onRun={() =>
              void enqueueDownloads(
                pendingItems,
                settings.filenameTemplate,
                settings.bulkIntervalSeconds,
                settings.imageFormat,
              )
            }
            onCancel={() => void cancelQueue()}
          />
        </div>
      )}
      <ul className="grid grid-cols-3 gap-2">{items}</ul>
    </div>
  );
}

export default InstagramPanel;
