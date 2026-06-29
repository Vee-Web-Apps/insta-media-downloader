import { useEffect, useState } from "react";
import { useDownloads } from "@/hooks/useDownloads";
import { isInstagramUrl } from "@/utils/url";
import { formatDate } from "@/utils/format";
import { extractActiveTabMedia } from "@/content/run-extractor";
import { type MediaDescriptor } from "@/content/types";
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

function InstagramPanel() {
  const [media, setMedia] = useState<MediaDescriptor[] | null>(null);
  const [queued, setQueued] = useState<Set<string>>(new Set());

  useEffect(() => {
    extractActiveTabMedia()
      .then(setMedia)
      .catch(() => setMedia([]));
  }, []);

  // The seam: MediaDescriptor → NewDownload. A plain field map by design.
  const download = async (d: MediaDescriptor) => {
    await sendMessage({
      type: "downloads/start",
      payload: {
        sourceUrl: d.sourceUrl,
        mediaType: d.mediaType,
        filename: d.filename,
        source: d.source,
        pageUrl: d.pageUrl,
      },
    });
    setQueued((prev) => new Set(prev).add(d.id));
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
          Open a post or photo and try again.
        </p>
      </div>
    );

  return (
    <div className="px-4 py-3">
      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">
        {media.length} item{media.length > 1 ? "s" : ""} on this page
      </p>
      <ul className="grid grid-cols-3 gap-2">
        {media.map((d) => (
          <li
            key={d.id}
            className="group relative overflow-hidden rounded-lg border border-neutral-100"
          >
            <img
              src={d.thumbnailUrl ?? d.sourceUrl}
              alt=""
              className="aspect-square w-full object-cover"
            />
            <button
              onClick={() => void download(d)}
              disabled={queued.has(d.id)}
              className="absolute inset-x-0 bottom-0 bg-violet-600/90 py-1 text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 disabled:bg-emerald-600/90 disabled:opacity-100"
            >
              {queued.has(d.id) ? "Queued ✓" : "Download"}
            </button>
          </li>
        ))}
      </ul>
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
