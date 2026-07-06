import type { MediaDescriptor } from "@/content/types";
import { sendMessage } from "@/messaging/contract";

/** Hand a batch to the background queue (processed one at a time). */
export function enqueueDownloads(
  items: MediaDescriptor[],
  intervalSeconds: number,
): Promise<unknown> {
  return sendMessage({
    type: "downloads/enqueue",
    items: items.map((d) => ({
      sourceUrl: d.sourceUrl,
      mediaType: d.mediaType,
      filename: d.filename,
      source: d.source,
      pageUrl: d.pageUrl,
    })),
    intervalSeconds,
  });
}

export function cancelQueue(): Promise<unknown> {
  return sendMessage({ type: "downloads/queue-cancel" });
}
