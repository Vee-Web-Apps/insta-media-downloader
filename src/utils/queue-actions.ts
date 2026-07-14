import type { MediaDescriptor } from "@/content/types";
import { sendMessage } from "@/messaging/contract";
import { ImageFormat } from "@/storage/settings";
import { buildFilename } from "@/utils/filename";

/** Hand a batch to the background queue (processed one at a time). */
export function enqueueDownloads(
  items: MediaDescriptor[],
  template: string,
  intervalSeconds: number,
  imageFormat: ImageFormat,
): Promise<unknown> {
  return sendMessage({
    type: "downloads/enqueue",
    items: items.map((d) => ({
      sourceUrl: d.sourceUrl,
      mediaType: d.mediaType,
      filename: buildFilename(d, template, undefined, imageFormat),
      source: d.source,
      pageUrl: d.pageUrl,
    })),
    intervalSeconds,
    imageFormat,
  });
}

export function cancelQueue(): Promise<unknown> {
  return sendMessage({ type: "downloads/queue-cancel" });
}
