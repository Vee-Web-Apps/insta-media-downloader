import { browser } from "wxt/browser";
import { clear, list, remove, type DownloadRecord } from "@/storage/downloads";

async function purgeFile(chromeId: number): Promise<void> {
  try {
    await browser.downloads.removeFile(chromeId);
  } catch {
    // file already moved/deleted — nothing to remove
  }
  try {
    await browser.downloads.erase({ id: chromeId });
  } catch {
    // Chrome download-manager entry already gone
  }
}

export function hasFile(rec: DownloadRecord): boolean {
  return rec.chromeId !== undefined && rec.status === "completed";
}

/** Remove only our tracking record; leave the file on disk. */
export function removeRecord(rec: DownloadRecord): Promise<void> {
  return remove(rec.id);
}

/**
 * Delete the file from disk (if any), then remove the tracking record. A failed
 * file delete still removes the record, so a missing file never leaves a stuck
 * row.
 */
export async function deleteRecordAndFile(rec: DownloadRecord): Promise<void> {
  if (hasFile(rec)) await purgeFile(rec.chromeId!);
  await remove(rec.id);
}

/** Bulk: remove every record; leave all files on disk. */
export function clearHistory(): Promise<void> {
  return clear();
}

/**
 * Bulk: delete every associated file, then remove all records. Loads the full
 * record set itself (a deliberate, one-off destructive action — not a render
 * path) so callers on the paged UI don't need the whole array in hand.
 */
export async function clearHistoryAndFiles(): Promise<void> {
  const records = await list();
  await Promise.allSettled(
    records.filter(hasFile).map((r) => purgeFile(r.chromeId!)),
  );
  await clear();
}
