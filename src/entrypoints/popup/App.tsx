// src/entrypoints/popup/App.tsx
import { useEffect, useState } from "react";
import { useDownloads } from "@/hooks/useDownloads";
import { isInstagramUrl } from "@/utils/url";
import { formatDate } from "@/utils/format";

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
  return (
    <div className="px-4 py-6 text-center">
      <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
      <p className="mt-2 text-sm font-medium">You're on Instagram</p>
      <p className="mt-1 text-xs text-neutral-400">
        Media on this page can be downloaded from here.
      </p>
      {/* Wire the "scan page / download" CTA here once the content script
          + message protocol land. Intentionally a placeholder for now. */}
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
