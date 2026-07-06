import type { NewDownload } from "@/storage/downloads";

export type Msg =
  | { type: "downloads/start"; payload: NewDownload; saveAs?: boolean }
  | { type: "downloads/pause"; id: string }
  | { type: "downloads/resume"; id: string }
  | { type: "downloads/cancel"; id: string }
  | { type: "downloads/retry"; id: string }
  | { type: "downloads/enqueue"; items: NewDownload[]; intervalSeconds: number }
  | { type: "downloads/queue-cancel" };

export function sendMessage(msg: Msg): Promise<unknown> {
  return browser.runtime.sendMessage(msg);
}
