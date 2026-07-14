import type { DownloadRecord, MediaType, NewDownload } from "./types";
import { getDB, STORE, BY_CREATED_AT, BY_SOURCE, BY_SOURCE_URL } from "./db";
import { bumpRev } from "./signal";

export { subscribe, type ChangeListener } from "./signal";

export async function get(id: string): Promise<DownloadRecord | undefined> {
  return (await getDB()).get(STORE, id);
}

/** All records, newest first. Prefer page() for the history UI. */
export async function list(): Promise<DownloadRecord[]> {
  const db = await getDB();
  const asc = await db.getAllFromIndex(STORE, BY_CREATED_AT);
  return asc.reverse();
}

/**
 * Newest `n` records. Cursor-based, stops after n — cost is proportional to n,
 * not the total store size. Use this when a view only ever shows a fixed head
 * (e.g. the popup's recent list).
 */
export async function latest(n: number): Promise<DownloadRecord[]> {
  if (n <= 0) return [];
  const db = await getDB();
  const out: DownloadRecord[] = [];
  let cursor = await db
    .transaction(STORE)
    .store.index(BY_CREATED_AT)
    .openCursor(null, "prev");
  while (cursor && out.length < n) {
    out.push(cursor.value);
    cursor = await cursor.continue();
  }
  return out;
}

export async function getByChromeId(
  chromeId: number,
): Promise<DownloadRecord | undefined> {
  const db = await getDB();
  let cursor = await db
    .transaction(STORE)
    .store.index(BY_CREATED_AT)
    .openCursor(null, "prev");
  while (cursor) {
    if (cursor.value.chromeId === chromeId) return cursor.value;
    cursor = await cursor.continue();
  }
  return undefined;
}

/**
 * For each URL in `urls`, the newest record with that `sourceUrl`, if any.
 * Returned as a Map keyed by URL so callers can do O(1) point lookups instead
 * of scanning an array. URLs with no matching record are absent from the Map.
 *
 * "Newest wins" preserves the behavior of the previous list().find() pattern:
 * list() returns records newest-first, .find() takes the first match.
 */
export async function getBySourceUrls(
  urls: string[],
): Promise<Map<string, DownloadRecord>> {
  const out = new Map<string, DownloadRecord>();
  if (urls.length === 0) return out;
  const db = await getDB();
  const index = db.transaction(STORE).store.index(BY_SOURCE_URL);
  await Promise.all(
    urls.map(async (url) => {
      // "prev" gives us the record with the highest id-order match; then we
      // walk to find the one with the largest createdAt for that URL.
      let cursor = await index.openCursor(IDBKeyRange.only(url));
      let newest: DownloadRecord | undefined;
      while (cursor) {
        if (!newest || cursor.value.createdAt > newest.createdAt) {
          newest = cursor.value;
        }
        cursor = await cursor.continue();
      }
      if (newest) out.set(url, newest);
    }),
  );
  return out;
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
  await (await getDB()).add(STORE, record);
  await bumpRev();
  return record;
}

export async function patch(
  id: string,
  changes: Partial<Omit<DownloadRecord, "id" | "createdAt">>,
): Promise<DownloadRecord | undefined> {
  const db = await getDB();
  const tx = db.transaction(STORE, "readwrite");
  const current = await tx.store.get(id);
  if (!current) {
    await tx.done;
    return undefined;
  }
  const next: DownloadRecord = {
    ...current,
    ...changes,
    id,
    updatedAt: Date.now(),
  };
  await tx.store.put(next);
  await tx.done;
  await bumpRev();
  return next;
}

export async function remove(id: string): Promise<void> {
  await (await getDB()).delete(STORE, id);
  await bumpRev();
}

export async function clear(): Promise<void> {
  await (await getDB()).clear(STORE);
  await bumpRev();
}

export async function bulkPut(records: DownloadRecord[]): Promise<void> {
  if (records.length === 0) return;
  const db = await getDB();
  const tx = db.transaction(STORE, "readwrite");
  await Promise.all(records.map((r) => tx.store.put(r)));
  await tx.done;
  await bumpRev();
}

// --- Distinct sources (for the filter picker) -----------------------------

/**
 * Distinct handles present in history, sorted. Walks the by-source index with a
 * KEY cursor (never reads record bodies) and skips past each handle's duplicates
 * via continue(nextKey), so cost is ~one step per DISTINCT source, not per
 * record. Records with no source are absent from the index and so excluded.
 */
export async function listSources(): Promise<string[]> {
  const db = await getDB();
  const index = db.transaction(STORE).store.index(BY_SOURCE);
  const sources: string[] = [];
  let cursor = await index.openKeyCursor();
  while (cursor) {
    const s = cursor.key;
    sources.push(s);
    cursor = await cursor.continue(s + "\uffff");
  }
  return sources;
}

/** Cheap total record count — native, does not read bodies. */
export async function count(): Promise<number> {
  return (await getDB()).count(STORE);
}

// --- Paged query ----------------------------------------------------------

export interface PageOpts {
  offset: number;
  limit: number;
  from?: number;
  to?: number;
  type?: MediaType;
  source?: string;
}

export interface Page {
  rows: DownloadRecord[];
  total: number;
}

export async function page(opts: PageOpts): Promise<Page> {
  const { offset, limit, from, to, type, source } = opts;
  const db = await getDB();
  const store = db.transaction(STORE).store;

  const rows: DownloadRecord[] = [];
  let total = 0;
  let skipped = 0;

  const collect = (rec: DownloadRecord): void => {
    total++;
    if (skipped < offset) skipped++;
    else if (rows.length < limit) rows.push(rec);
  };

  if (source !== undefined) {
    const index = store.index(BY_SOURCE);
    let cursor = await index.openCursor(IDBKeyRange.only(source), "prev");
    const matches: DownloadRecord[] = [];
    while (cursor) {
      matches.push(cursor.value);
      cursor = await cursor.continue();
    }
    matches.sort((a, b) => b.createdAt - a.createdAt);
    for (const rec of matches) {
      if (type && rec.mediaType !== type) continue;
      if (from !== undefined && rec.createdAt < from) continue;
      if (to !== undefined && rec.createdAt > to) continue;
      collect(rec);
    }
    return { rows, total };
  }

  const range =
    from !== undefined && to !== undefined
      ? IDBKeyRange.bound(from, to)
      : from !== undefined
        ? IDBKeyRange.lowerBound(from)
        : to !== undefined
          ? IDBKeyRange.upperBound(to)
          : null;

  let cursor = await store.index(BY_CREATED_AT).openCursor(range, "prev");
  while (cursor) {
    const rec = cursor.value;
    if (!type || rec.mediaType === type) collect(rec);
    cursor = await cursor.continue();
  }
  return { rows, total };
}
