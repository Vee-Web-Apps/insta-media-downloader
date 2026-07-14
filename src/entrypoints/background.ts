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
import { IMAGE_FORMAT_MIME, type ImageFormat } from "@/storage/settings";
import { type Msg } from "@/messaging/contract";

function basename(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

async function convertImage(
  url: string,
  format: Exclude<ImageFormat, "original">,
): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const srcBlob = await res.blob();
    const bitmap = await createImageBitmap(srcBlob);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    if (format === "jpg") {
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const outBlob = await canvas.convertToBlob({
      type: IMAGE_FORMAT_MIME[format],
      quality: format === "jpg" ? 0.92 : undefined,
    });
    // Service workers have no URL.createObjectURL — return a data URL instead,
    // which browser.downloads.download accepts.
    return await blobToDataUrl(outBlob);
  } catch {
    return null;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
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
  async function start(
    input: NewDownload,
    saveAs: boolean,
    imageFormat: ImageFormat = "original",
  ): Promise<string> {
    const rec = await create(input);
    try {
      let downloadUrl = input.sourceUrl;

      if (input.mediaType === "image" && imageFormat !== "original") {
        const converted = await convertImage(input.sourceUrl, imageFormat);
        if (converted) downloadUrl = converted;
      }

      const chromeId = await browser.downloads.download({
        url: downloadUrl,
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
    imageFormat: ImageFormat = "original",
  ): Promise<void> {
    if (items.length === 0) return;
    const intervalMs = Math.max(1000, Math.round(intervalSeconds * 1000));
    await setQueue({
      items,
      status: "running",
      total: items.length,
      intervalMs,
      imageFormat,
    });
    void ensureProcessing();
  }

  async function processOne(item: NewDownload): Promise<void> {
    const existing = (await list()).find((r) => r.sourceUrl === item.sourceUrl);

    // Already downloaded successfully — nothing to do.
    if (existing && existing.status === "completed") return;

    // In-flight (queued / downloading / paused) — reuse and wait for it to finish.
    if (existing && !isTerminal(existing.status)) {
      await waitForTerminal(existing.id);
      return;
    }

    // Two paths converge here:
    //   (a) No prior record for this URL — mint a new one via start().
    //   (b) Prior record exists but terminated as failed/canceled — reset it and
    //       re-run in-place. Reusing the row keeps one URL → one row in history,
    //       instead of accumulating a fresh row per retry.
    const { imageFormat } = await getQueue();

    if (existing) {
      await restartFailed(existing, item, imageFormat);
      await waitForTerminal(existing.id);
      return;
    }

    const id = await start(item, false, imageFormat);
    await waitForTerminal(id);
  }

  /**
   * Reset a failed/canceled record and kick off a fresh download in-place.
   * Same semantics as start()'s happy path — image-format conversion, chromeId
   * assignment, polling — but reusing the existing record's id and clearing
   * stale progress/error fields. `item.filename` overrides the record's stored
   * filename in case the template or image format has changed since the first
   * attempt.
   */
  async function restartFailed(
    rec: DownloadRecord,
    item: NewDownload,
    imageFormat: ImageFormat,
  ): Promise<void> {
    try {
      let downloadUrl = item.sourceUrl;

      if (item.mediaType === "image" && imageFormat !== "original") {
        const converted = await convertImage(item.sourceUrl, imageFormat);
        if (converted) downloadUrl = converted;
      }

      const chromeId = await browser.downloads.download({
        url: downloadUrl,
        filename: item.filename,
        saveAs: false,
      });

      await patch(rec.id, {
        chromeId,
        status: "downloading",
        filename: item.filename,
        error: undefined,
        received: 0,
        total: 0,
      });
      ensurePolling();
    } catch (e) {
      await patch(rec.id, { status: "failed", error: String(e) });
    }
  }

  async function cancelQueue(): Promise<void> {
    await setQueue({ status: "canceling" });
  }

  browser.runtime.onMessage.addListener((message: Msg) => {
    switch (message.type) {
      case "downloads/start":
        return start(
          message.payload,
          message.saveAs ?? false,
          message.imageFormat,
        );
      case "downloads/pause":
        return pause(message.id);
      case "downloads/resume":
        return resume(message.id);
      case "downloads/cancel":
        return cancel(message.id);
      case "downloads/retry":
        return retry(message.id);
      case "downloads/enqueue":
        return enqueue(
          message.items,
          message.intervalSeconds,
          message.imageFormat,
        );
      case "downloads/queue-cancel":
        return cancelQueue();
      case "thumbnail/fetch":
        return proxyThumbnail(message.url);
    }
  });

  // --- Startup reconciliation ---------------------------------------------

  /**
   * When the service worker dies mid-download, browser.downloads.onChanged
   * events fire into the void. Records at `downloading` / `paused` / `queued`
   * are stranded — the UI shows them as in-flight forever. On restart, walk
   * every non-terminal record, ask the browser what it actually knows about
   * each one, and reconcile.
   *
   * Cases per record:
   *   - has chromeId + browser says "complete"     → patch to completed
   *   - has chromeId + browser says "interrupted"  → patch to failed/canceled
   *   - has chromeId + browser says "in_progress"  → leave; polling picks up
   *   - has chromeId + browser has no record       → orphaned; patch to failed
   *   - no chromeId (never got past create())      → orphaned; patch to failed
   *
   * Uses list() — a full store scan — but runs once per worker lifetime at
   * boot, not on any render path.
   */
  async function reconcileStuckRecords(): Promise<void> {
    const all = await list();
    const stuck = all.filter(
      (r) =>
        r.status === "downloading" ||
        r.status === "paused" ||
        r.status === "queued",
    );
    if (stuck.length === 0) return;

    for (const rec of stuck) {
      if (rec.chromeId === undefined) {
        await patch(rec.id, { status: "failed", error: "orphaned" });
        continue;
      }

      const [item] = await browser.downloads.search({ id: rec.chromeId });

      if (!item) {
        // Browser erased its record while we were dead. Nothing to recover.
        await patch(rec.id, { status: "failed", error: "orphaned" });
        continue;
      }

      if (item.state === "complete") {
        await patch(rec.id, {
          status: "completed",
          received: item.bytesReceived,
          total:
            item.totalBytes > 0
              ? item.totalBytes
              : item.fileSize > 0
                ? item.fileSize
                : item.bytesReceived,
        });
      } else if (item.state === "interrupted") {
        await patch(rec.id, {
          status: item.error === "USER_CANCELED" ? "canceled" : "failed",
          error: item.error,
        });
      }
      // state === "in_progress": leave alone. ensurePolling() below covers it.
    }
  }

  // Kick off the reconciliation sweep, then resume polling / queue as before.
  void (async () => {
    await reconcileStuckRecords();

    const inFlight = await browser.downloads.search({ state: "in_progress" });
    if (inFlight.length > 0) ensurePolling();

    const q = await getQueue();
    if (q.status === "canceling") {
      await setQueue({ items: [], status: "idle", total: 0 });
    } else if (q.status === "running" && q.items.length > 0) {
      void ensureProcessing();
    }
  })();
});
