// Dev-only fixture generator. Delete before shipping.
import { bulkPut } from "./repo";
import type { DownloadRecord, DownloadStatus, MediaType } from "./types";

const STATUSES: DownloadStatus[] = [
  "queued",
  "downloading",
  "paused",
  "completed",
  "canceled",
  "failed",
];
const SOURCES = ["@natgeo", "@nasa", "@spacex", "@bbcearth", "@natgeotravel"];

export async function seedDownloads(count = 100): Promise<void> {
  const now = Date.now();

  const records: DownloadRecord[] = Array.from({ length: count }, (_, i) => {
    const status = STATUSES[i % STATUSES.length];
    const mediaType: MediaType = i % 3 === 0 ? "video" : "image";
    const source = SOURCES[i % SOURCES.length];
    const ext = mediaType === "video" ? "mp4" : "jpg";
    const total =
      mediaType === "video" ? 8_000_000 + i * 90_000 : 900_000 + i * 12_000;

    // received depends on status: full when done, partial in-flight, else 0.
    let received = 0;
    if (status === "completed") received = total;
    else if (status === "downloading") received = Math.floor(total * 0.45);
    else if (status === "paused") received = Math.floor(total * 0.7);
    else if (status === "failed") received = Math.floor(total * 0.2);

    const createdAt = now - i * 60_000; // 1 min apart, newest first
    const id = crypto.randomUUID();

    return {
      id,
      chromeId: status === "queued" ? undefined : 1000 + i,
      status,
      sourceUrl: `https://example.com/media/${id}.${ext}`,
      pageUrl: `https://instagram.com/p/${id.slice(0, 8)}/`,
      mediaType,
      filename: `${source.slice(1)}_${id.slice(0, 5)}.${ext}`,
      source,
      received,
      total: status === "queued" ? 0 : total,
      error: status === "failed" ? "NETWORK_FAILED" : undefined,
      createdAt,
      updatedAt: createdAt,
    };
  });

  await bulkPut(records);
}
