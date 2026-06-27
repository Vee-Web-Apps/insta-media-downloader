import { browser } from "wxt/browser";
import type { DownloadRecord, NewDownload } from "./types";

const PREFIX = "downloads:";
const INDEX_KEY = `${PREFIX}index`; // string[] of ids, newest first
const itemKey = (id: string): string => `${PREFIX}item:${id}`;

const store = browser.storage.local;

async function readIndex(): Promise<string[]> {
  const res = await store.get(INDEX_KEY);
  return (res[INDEX_KEY] as string[] | undefined) ?? [];
}

async function writeIndex(ids: string[]): Promise<void> {
  await store.set({ [INDEX_KEY]: ids });
}

export async function get(id: string): Promise<DownloadRecord | undefined> {
  const key = itemKey(id);
  const res = await store.get(key);
  return res[key] as DownloadRecord | undefined;
}

export async function list(): Promise<DownloadRecord[]> {
  const ids = await readIndex();
  if (ids.length === 0) return [];
  const res = await store.get(ids.map(itemKey));
  return ids
    .map((id) => res[itemKey(id)] as DownloadRecord | undefined)
    .filter((r): r is DownloadRecord => r !== undefined);
}

export async function getByChromeId(
  chromeId: number,
): Promise<DownloadRecord | undefined> {
  const all = await list();
  return all.find((r) => r.chromeId === chromeId);
}

export async function create(input: NewDownload): Promise<DownloadRecord> {
  const now = Date.now();
  const record: DownloadRecord = {
    id: crypto.randomUUID(),
    status: "queued",
    sourceUrl: input.sourceUrl,
    pageUrl: input.pageUrl,
    mediaType: input.mediaType,
    filename: input.filename,
    source: input.source,
    received: 0,
    total: 0,
    createdAt: now,
    updatedAt: now,
  };

  await store.set({ [itemKey(record.id)]: record });
  await writeIndex([record.id, ...(await readIndex())]);
  return record;
}

export async function patch(
  id: string,
  changes: Partial<Omit<DownloadRecord, "id" | "createdAt">>,
): Promise<DownloadRecord | undefined> {
  const current = await get(id);
  if (!current) return undefined;
  const next: DownloadRecord = {
    ...current,
    ...changes,
    id,
    updatedAt: Date.now(),
  };
  await store.set({ [itemKey(id)]: next });
  return next;
}

export async function remove(id: string): Promise<void> {
  await store.remove(itemKey(id));
  await writeIndex((await readIndex()).filter((x) => x !== id));
}

export async function clear(): Promise<void> {
  const ids = await readIndex();
  await store.remove([INDEX_KEY, ...ids.map(itemKey)]);
}

export type DownloadsChangeListener = () => void;

/**
 * Fire `listener` on any change in the downloads namespace. The listener gets no
 * payload — it should re-read via list()/get(). Returns an unsubscribe fn.
 */
export function subscribe(listener: DownloadsChangeListener): () => void {
  const handler = (
    changes: Record<string, unknown>,
    storeName: string,
  ): void => {
    if (storeName !== "local") return;
    if (Object.keys(changes).some((k) => k.startsWith(PREFIX))) listener();
  };
  browser.storage.onChanged.addListener(handler);
  return () => browser.storage.onChanged.removeListener(handler);
}

/** Write many fully-formed records at once. One set for items, one index write. */
export async function bulkPut(records: DownloadRecord[]): Promise<void> {
  if (records.length === 0) return;
  const entries: Record<string, DownloadRecord> = {};
  for (const r of records) entries[itemKey(r.id)] = r;
  await store.set(entries);

  const existing = await readIndex();
  const incoming = records.map((r) => r.id);
  const incomingSet = new Set(incoming);
  // newest-first: incoming ahead of existing, deduped.
  await writeIndex([
    ...incoming,
    ...existing.filter((id) => !incomingSet.has(id)),
  ]);
}
