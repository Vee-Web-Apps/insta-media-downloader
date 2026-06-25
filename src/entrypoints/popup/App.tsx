const RECENT = [
  { id: 1, type: "video", name: "natgeo_2026-06-20.mp4", when: "2m ago" },
  { id: 2, type: "image", name: "nasa_2026-06-19.jpg", when: "1h ago" },
  { id: 3, type: "image", name: "natgeo_2026-06-18.jpg", when: "Yesterday" },
];

export default function App() {
  const openDashboard = () => browser.runtime.openOptionsPage();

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

      <div className="px-4 py-3">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">
          Recent downloads
        </p>
        <ul className="space-y-1">
          {RECENT.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-neutral-50"
            >
              <span className="truncate font-mono text-xs text-neutral-700">
                {r.name}
              </span>
              <span className="shrink-0 text-xs text-neutral-400">
                {r.when}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <button
        onClick={openDashboard}
        className="block w-full border-t border-neutral-100 px-4 py-2.5 text-center text-xs font-medium text-neutral-500 transition-colors hover:bg-neutral-50"
      >
        View all downloads
      </button>
    </div>
  );
}
