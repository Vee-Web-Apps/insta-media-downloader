import { useEffect, useState } from "react";
import { isInstagramUrl } from "@/utils/url";
import RecentDownloads from "./pages/recent-downloads";
import InstagramPanel from "./pages/instagram-panel";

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
