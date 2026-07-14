import type { NewDownload } from "@/storage/downloads";
import type { ImageFormat } from "@/storage/settings";

export type Msg =
  | {
      type: "downloads/start";
      payload: NewDownload;
      saveAs?: boolean;
      imageFormat?: ImageFormat;
    }
  | { type: "downloads/pause"; id: string }
  | { type: "downloads/resume"; id: string }
  | { type: "downloads/cancel"; id: string }
  | { type: "downloads/retry"; id: string }
  | {
      type: "downloads/enqueue";
      items: NewDownload[];
      intervalSeconds: number;
      imageFormat?: ImageFormat;
    }
  | { type: "downloads/queue-cancel" }
  | { type: "thumbnail/fetch"; url: string };

export function sendMessage(msg: Msg): Promise<unknown> {
  return browser.runtime.sendMessage(msg);
}

/** Ask the background to fetch a CORP-blocked thumbnail. Returns a data URL,
 *  or null if the fetch failed. */
export async function fetchThumbnail(url: string): Promise<string | null> {
  const result = await sendMessage({ type: "thumbnail/fetch", url });
  return result as string | null;
}
