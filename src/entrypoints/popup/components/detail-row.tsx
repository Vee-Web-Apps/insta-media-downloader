import type { MediaDescriptor, MediaVariant } from "@/content/types";
import type { DownloadRecord } from "@/storage/downloads";
import Thumbnail from "./thumbnail";
import { statusInfo } from "../utils/download-actions";

interface DetailRowProps {
  d: MediaDescriptor;
  rec: DownloadRecord | undefined;
  onDownload: (variant?: MediaVariant) => void;
  onClose: () => void;
}

function DetailRow({ d, rec, onDownload, onClose }: DetailRowProps) {
  const s = statusInfo(rec);

  return (
    <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
      <div className="flex items-start gap-3">
        <Thumbnail
          src={d.thumbnailUrl ?? d.sourceUrl}
          type={d.mediaType}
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
              className="h-full bg-brand-500"
              style={{ width: `${s.pct}%` }}
            />
          </div>
        )}
      </div>

      {d.variants && d.variants.length > 1 ? (
        <div className="mt-3 space-y-1.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-neutral-400">
            Choose resolution
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {d.variants.map((v) => (
              <button
                key={`${v.width}x${v.height}`}
                onClick={() => onDownload(v)}
                className="rounded-md border border-neutral-200 py-1.5 text-xs font-medium text-neutral-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                {v.width}×{v.height}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mt-3">
          <button
            onClick={() => onDownload()}
            disabled={s.active}
            className="w-full rounded-md bg-brand-600 py-1.5 text-xs font-medium text-white transition-colors hover:bg-brand-700 disabled:bg-neutral-300"
          >
            {s.done
              ? "Download again"
              : s.label === "Retry"
                ? "Retry"
                : "Download"}
          </button>
        </div>
      )}
    </div>
  );
}

export default DetailRow;
