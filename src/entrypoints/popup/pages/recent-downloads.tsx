import { openDownload } from "@/utils/open-download";
import { useDownloads } from "@/hooks/useDownloads";
import { formatDate } from "@/utils/format";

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
              {r.status === "completed" ? (
                <a
                  onClick={() => void openDownload(r)}
                  title="Open file"
                  className="truncate text-left font-mono text-xs text-violet-600 hover:underline dark:text-violet-400 cursor-pointer"
                >
                  {r.filename}
                </a>
              ) : (
                <span className="truncate font-mono text-xs text-neutral-700">
                  {r.filename}
                </span>
              )}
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

export default RecentDownloads;
