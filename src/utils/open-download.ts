import { browser } from "wxt/browser";
import type { DownloadRecord } from "@/storage/downloads";

export async function openDownload(rec: DownloadRecord): Promise<boolean> {
  if (rec.chromeId === undefined || rec.status !== "completed") return false;
  try {
    await browser.downloads.open(rec.chromeId);
    return true;
  } catch {
    return false;
  }
}
