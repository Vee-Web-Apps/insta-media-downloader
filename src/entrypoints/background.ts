import {
  create,
  get,
  getByChromeId,
  list,
  patch,
  TERMINAL_STATUSES,
  type DownloadRecord,
  type DownloadStatus,
  type NewDownload,
} from "@/storage/downloads";
import { getQueue, setQueue } from "@/storage/queue";
import { type Msg } from "@/messaging/contract";

function basename(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

/** Fetch a thumbnail the popup can't embed (CORP-blocked) and return it as a
 *  data URL. Host permission for the CDN grants the cross-origin read that CORP
 *  denies the <img> embed. Thumbnails are tiny, so the byte loop is fine. */
async function proxyThumbnail(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    let binary = "";
    for (const b of bytes) binary += String.fromCharCode(b);
    const type = res.headers.get("content-type") ?? "image/jpeg";
    return `data:${type};base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

export default defineBackground(() => {
  let pollTimer: ReturnType<typeof setInterval> | undefined;

  // --- Bulk queue ----------------------------------------------------------
  const PER_ITEM_TIMEOUT_MS = 120_000; // don't let one hung item stall the queue
  const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const isTerminal = (s: DownloadStatus): boolean =>
    (TERMINAL_STATUSES as readonly string[]).includes(s);

  let processing = false;
  function ensurePolling(): void {
    if (pollTimer === undefined)
      pollTimer = setInterval(() => void poll(), 1000);
  }

  async function poll(): Promise<void> {
    const items = await browser.downloads.search({ state: "in_progress" });
    for (const item of items) {
      const rec = await getByChromeId(item.id);
      if (!rec) continue;
      await patch(rec.id, {
        received: item.bytesReceived,
        total: item.totalBytes,
        status: item.paused ? "paused" : "downloading",
      });
    }
    if (items.length === 0 && pollTimer !== undefined) {
      clearInterval(pollTimer);
      pollTimer = undefined;
    }
  }

  // --- downloads.onChanged → status ----------------------------------------
  browser.downloads.onChanged.addListener((delta) => {
    void (async () => {
      const rec = await getByChromeId(delta.id);
      if (!rec) return;
      const changes: Partial<DownloadRecord> = {};

      if (delta.filename?.current) {
        changes.filename = basename(delta.filename.current);
      }

      if (delta.state?.current === "in_progress") {
        changes.status = "downloading";
        ensurePolling();
      } else if (delta.state?.current === "complete") {
        changes.status = "completed";
        const [item] = await browser.downloads.search({ id: delta.id });
        if (item) {
          changes.received = item.bytesReceived;
          changes.total =
            item.totalBytes > 0
              ? item.totalBytes
              : item.fileSize > 0
                ? item.fileSize
                : item.bytesReceived;
        }
      } else if (delta.state?.current === "interrupted") {
        changes.status =
          delta.error?.current === "USER_CANCELED" ? "canceled" : "failed";
        if (delta.error?.current) changes.error = delta.error.current;
      }

      if (delta.paused?.current !== undefined) {
        changes.status = delta.paused.current ? "paused" : "downloading";
        if (!delta.paused.current) ensurePolling();
      }

      if (Object.keys(changes).length > 0) await patch(rec.id, changes);
    })();
  });

  // --- Commands ------------------------------------------------------------
  async function start(input: NewDownload, saveAs: boolean): Promise<string> {
    const rec = await create(input);
    try {
      const chromeId = await browser.downloads.download({
        url: input.sourceUrl,
        filename: input.filename,
        saveAs,
      });
      await patch(rec.id, { chromeId, status: "downloading" });
      ensurePolling();
    } catch (e) {
      await patch(rec.id, { status: "failed", error: String(e) });
    }
    return rec.id;
  }

  async function pause(id: string): Promise<void> {
    const rec = await get(id);
    if (rec?.chromeId !== undefined)
      await browser.downloads.pause(rec.chromeId);
  }

  async function resume(id: string): Promise<void> {
    const rec = await get(id);
    if (rec?.chromeId !== undefined) {
      await browser.downloads.resume(rec.chromeId);
      ensurePolling();
    }
  }

  async function cancel(id: string): Promise<void> {
    const rec = await get(id);
    if (rec?.chromeId !== undefined)
      await browser.downloads.cancel(rec.chromeId);
  }

  // retry = a fresh download from the persisted source URL (vs resume, which
  // continues the same paused file).
  async function retry(id: string): Promise<void> {
    const rec = await get(id);
    if (!rec) return;
    const chromeId = await browser.downloads.download({
      url: rec.sourceUrl,
      filename: rec.filename,
    });
    await patch(rec.id, {
      chromeId,
      status: "downloading",
      error: undefined,
      received: 0,
      total: 0,
    });
    ensurePolling();
  }

  /** Resolve once the record reaches a terminal status (or times out). */
  async function waitForTerminal(id: string): Promise<void> {
    const deadline = Date.now() + PER_ITEM_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const rec = await get(id);
      if (!rec || isTerminal(rec.status)) return;
      await delay(750);
    }
  }

  /** Start one item (or await an already-in-flight one), then wait for it. */
  async function processOne(item: NewDownload): Promise<void> {
    // Idempotent on restart: reuse an existing record for this URL rather than
    // re-issuing a duplicate download.
    const existing = (await list()).find((r) => r.sourceUrl === item.sourceUrl);
    let id: string;
    if (existing && existing.status === "completed") return; // already done
    if (existing && !isTerminal(existing.status)) {
      id = existing.id; // resumed mid-flight — just await it
    } else {
      id = await start(item, false); // queue always saves straight to folder
    }
    await waitForTerminal(id);
  }

  async function ensureProcessing(): Promise<void> {
    if (processing) return;
    processing = true;
    try {
      for (;;) {
        const q = await getQueue();
        if (q.status === "canceling") {
          await setQueue({ items: [], status: "idle", total: 0 });
          break;
        }
        if (q.status !== "running" || q.items.length === 0) {
          if (q.status === "running") await setQueue({ status: "idle" });
          break;
        }

        await processOne(q.items[0]);

        // Remove the processed item (re-read so a concurrent cancel is honored).
        const after = await getQueue();
        await setQueue({ items: after.items.slice(1) });

        const next = await getQueue();
        if (next.status === "canceling") {
          await setQueue({ items: [], status: "idle", total: 0 });
          break;
        }
        if (next.items.length > 0) await delay(next.intervalMs);
      }
    } finally {
      processing = false;
    }
  }

  async function enqueue(
    items: NewDownload[],
    intervalSeconds: number,
  ): Promise<void> {
    if (items.length === 0) return;
    const intervalMs = Math.max(1000, Math.round(intervalSeconds * 1000));
    await setQueue({
      items,
      status: "running",
      total: items.length,
      intervalMs,
    });
    void ensureProcessing();
  }

  async function cancelQueue(): Promise<void> {
    await setQueue({ status: "canceling" });
  }

  browser.runtime.onMessage.addListener((message: Msg) => {
    switch (message.type) {
      case "downloads/start":
        return start(message.payload, message.saveAs ?? false);
      case "downloads/pause":
        return pause(message.id);
      case "downloads/resume":
        return resume(message.id);
      case "downloads/cancel":
        return cancel(message.id);
      case "downloads/retry":
        return retry(message.id);
      case "downloads/enqueue":
        return enqueue(message.items, message.intervalSeconds);
      case "downloads/queue-cancel":
        return cancelQueue();
      case "thumbnail/fetch":
        return proxyThumbnail(message.url);
    }
  });

  // If the worker restarted mid-download, pick polling back up.
  void browser.downloads.search({ state: "in_progress" }).then((items) => {
    if (items.length > 0) ensurePolling();
  });

  void getQueue().then((q) => {
    if (q.status === "canceling")
      void setQueue({ items: [], status: "idle", total: 0 });
    else if (q.status === "running" && q.items.length > 0)
      void ensureProcessing();
  });
});
