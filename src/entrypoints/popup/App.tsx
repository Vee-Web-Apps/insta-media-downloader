import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useDownloads } from "@/hooks/useDownloads";
import { useSettings } from "@/hooks/useSettings";
import { isInstagramUrl } from "@/utils/url";
import { formatDate } from "@/utils/format";
import { extractActiveTabMedia } from "@/content/run-extractor";
import { type MediaDescriptor } from "@/content/types";
import { type DownloadRecord } from "@/storage/downloads";
import { sendMessage } from "@/messaging/contract";

export default function App() {
  const openDashboard = () => browser.runtime.openOptionsPage();
  const [onInstagram, setOnInstagram] = useState<boolean | null>(null);

  useEffect(() => {
    browser.tabs
      .query({ active: true, currentWindow: true })
      .then(([tab]) => setOnInstagram(isInstagramUrl(tab?.url)));
  }, []);

  return (
    <div className="w-80 bg-white font-sans text-neutral-900">
      <header className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
        <span className="text-sm font-semibold">Instagram Downloader</span>
        <button
          onClick={openDashboard}
          className="rounded-md px-2 py-1 text-xs font-medium text-violet-700 transition-colors hover:bg-violet-50"
        >
          Dashboard →
        </button>
      </header>

      {onInstagram === null ? (
        <div className="px-4 py-6 text-center text-xs text-neutral-400">
          Loading…
        </div>
      ) : onInstagram ? (
        <InstagramPanel />
      ) : (
        <RecentDownloads />
      )}

      <button
        onClick={openDashboard}
        className="block w-full border-t border-neutral-100 px-4 py-2.5 text-center text-xs font-medium text-neutral-500 transition-colors hover:bg-neutral-50"
      >
        View all downloads
      </button>
    </div>
  );
}

interface TileStatus {
  label: string;
  done: boolean;
  active: boolean;
  pct: number;
}

// Tile button label/state derived purely from the tracking record.
// No local "queued" set — the record IS the source of truth.
function statusInfo(rec: DownloadRecord | undefined): TileStatus {
  // No record, or a prior attempt the user canceled → fresh "Download".
  if (!rec || rec.status === "canceled")
    return { label: "Download", done: false, active: false, pct: 0 };

  const pct = rec.total > 0 ? Math.round((rec.received / rec.total) * 100) : 0;
  switch (rec.status) {
    case "completed":
      return { label: "Finished ✓", done: true, active: false, pct: 100 };
    case "failed":
      return { label: "Retry", done: false, active: false, pct: 0 };
    case "paused":
      return { label: "Paused", done: false, active: true, pct };
    default: // queued | downloading
      return { label: "Downloading…", done: false, active: true, pct };
  }
}

const COLS = 3;

function InstagramPanel() {
  const { settings } = useSettings();
  const { downloads } = useDownloads();
  const [media, setMedia] = useState<MediaDescriptor[] | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null); // accordion

  useEffect(() => {
    extractActiveTabMedia()
      .then(setMedia)
      .catch(() => setMedia([]));
  }, []);

  // The bridge: descriptor → tracking record, matched by sourceUrl.
  const recordFor = (d: MediaDescriptor): DownloadRecord | undefined =>
    downloads.find((r) => r.sourceUrl === d.sourceUrl);

  const download = async (d: MediaDescriptor): Promise<void> => {
    await sendMessage({
      type: "downloads/start",
      payload: {
        sourceUrl: d.sourceUrl,
        mediaType: d.mediaType,
        filename: d.filename,
        source: d.source,
        pageUrl: d.pageUrl,
      },
      saveAs: settings.askWhereToSave, // requires the saveAs contract change
    });
  };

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

  // The tile index that ends the expanded tile's row — the inline panel is
  // emitted right after it so it appears next to the clicked image, not at the
  // bottom of the list.
  const expandedIndex = media.findIndex((d) => d.id === expandedId);
  const insertAfter =
    expandedIndex === -1
      ? -1
      : Math.min(
          Math.floor(expandedIndex / COLS) * COLS + (COLS - 1),
          media.length - 1,
        );

  const items: ReactNode[] = [];
  media.forEach((d, index) => {
    const s = statusInfo(recordFor(d));
    const isOpen = d.id === expandedId;

    items.push(
      <li
        key={d.id}
        className={[
          "group relative overflow-hidden rounded-lg border transition-colors",
          isOpen
            ? "border-violet-400 ring-2 ring-violet-300"
            : "border-neutral-100",
        ].join(" ")}
      >
        <img
          src={d.thumbnailUrl ?? d.sourceUrl}
          alt=""
          className="aspect-square w-full object-cover"
        />

        {/* progress sliver for in-flight items */}
        {s.active && (
          <div className="absolute inset-x-0 top-0 h-1 bg-black/20">
            <div
              className="h-full bg-violet-500"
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
            onClick={() => void download(d)}
            disabled={s.done || s.active}
            className={[
              "flex-1 py-1 text-white transition-colors",
              s.done
                ? "bg-emerald-600/90"
                : s.active
                  ? "bg-violet-500/90"
                  : "bg-violet-600/90 hover:bg-violet-700/90",
            ].join(" ")}
          >
            {s.label}
          </button>
          <button
            onClick={() => setExpandedId(isOpen ? null : d.id)}
            aria-label="More options"
            className="bg-neutral-900/80 px-2 py-1 text-white transition-colors hover:bg-neutral-900"
          >
            •••
          </button>
        </div>
      </li>,
    );

    // Inline panel: spans all columns, lands right after the clicked tile's row.
    if (index === insertAfter && expandedIndex !== -1) {
      const expanded = media[expandedIndex];
      items.push(
        <li key="detail" className="col-span-3">
          <DetailRow
            d={expanded}
            rec={recordFor(expanded)}
            onDownload={() => void download(expanded)}
            onClose={() => setExpandedId(null)}
          />
        </li>,
      );
    }
  });

  return (
    <div className="px-4 py-3">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">
        {media.length} item{media.length > 1 ? "s" : ""} on this page
      </p>
      <ul className="grid grid-cols-3 gap-2">{items}</ul>
    </div>
  );
}

interface DetailRowProps {
  d: MediaDescriptor;
  rec: DownloadRecord | undefined;
  onDownload: () => void;
  onClose: () => void;
}

function DetailRow({ d, rec, onDownload, onClose }: DetailRowProps) {
  const s = statusInfo(rec);

  return (
    <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
      <div className="flex items-start gap-3">
        <img
          src={d.thumbnailUrl ?? d.sourceUrl}
          alt=""
          className="h-12 w-12 shrink-0 rounded object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-mono text-xs text-neutral-700">
            {d.filename}
          </p>
          <p className="mt-0.5 text-xs text-neutral-400">
            {d.source ?? "instagram"} · {d.mediaType}
            {d.width ? ` · ${d.width}×${d.height}` : ""}
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="shrink-0 rounded p-1 text-neutral-400 transition-colors hover:bg-neutral-200 hover:text-neutral-700"
        >
          ✕
        </button>
      </div>

      {/* status line */}
      <div className="mt-3 flex items-center gap-2">
        <span className="text-xs text-neutral-500">{s.label}</span>
        {s.active && (
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-200">
            <div
              className="h-full bg-violet-500"
              style={{ width: `${s.pct}%` }}
            />
          </div>
        )}
      </div>

      {/* Resolution list slots in here later — one button per variant.
          For now: a single best-res download / re-download. */}
      <div className="mt-3">
        <button
          onClick={onDownload}
          disabled={s.active}
          className="w-full rounded-md bg-violet-600 py-1.5 text-xs font-medium text-white transition-colors hover:bg-violet-700 disabled:bg-neutral-300"
        >
          {s.done
            ? "Download again"
            : s.label === "Retry"
              ? "Retry"
              : "Download"}
        </button>
      </div>
    </div>
  );
}

function RecentDownloads() {
  const { downloads, loading } = useDownloads();
  const recent = downloads.slice(0, 5);

  return (
    <div className="px-4 py-3">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">
        Recent downloads
      </p>
      {loading ? (
        <p className="px-2 py-1.5 text-xs text-neutral-400">Loading…</p>
      ) : recent.length === 0 ? (
        <p className="px-2 py-1.5 text-xs text-neutral-400">
          No downloads yet.
        </p>
      ) : (
        <ul className="space-y-1">
          {recent.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-neutral-50"
            >
              <span className="truncate font-mono text-xs text-neutral-700">
                {r.filename}
              </span>
              <span className="shrink-0 text-xs text-neutral-400">
                {formatDate(r.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
