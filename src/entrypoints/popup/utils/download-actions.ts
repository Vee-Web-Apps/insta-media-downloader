import { type DownloadRecord } from "@/storage/downloads";
import type { MediaDescriptor } from "@/content/types";
import { sendMessage } from "@/messaging/contract";

interface TileStatus {
  label: string;
  done: boolean;
  active: boolean;
  pct: number;
}

export function statusInfo(rec: DownloadRecord | undefined): TileStatus {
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
    default:
      return { label: "Downloading…", done: false, active: true, pct };
  }
}

export function startDownload(
  d: MediaDescriptor,
  saveAs: boolean,
): Promise<unknown> {
  return sendMessage({
    type: "downloads/start",
    payload: {
      sourceUrl: d.sourceUrl,
      mediaType: d.mediaType,
      filename: d.filename,
      source: d.source,
      pageUrl: d.pageUrl,
    },
    saveAs,
  });
}

export function isPending(
  d: MediaDescriptor,
  recordFor: (d: MediaDescriptor) => DownloadRecord | undefined,
): boolean {
  const s = statusInfo(recordFor(d));
  return !s.done && !s.active;
}
