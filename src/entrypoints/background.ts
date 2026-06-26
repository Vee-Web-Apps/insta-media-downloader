import {
  create,
  get,
  getByChromeId,
  patch,
  type DownloadRecord,
  type NewDownload,
} from "@/storage/downloads";

type Msg =
  | { type: "downloads/start"; payload: NewDownload }
  | { type: "downloads/pause"; id: string }
  | { type: "downloads/resume"; id: string }
  | { type: "downloads/cancel"; id: string }
  | { type: "downloads/retry"; id: string };

export default defineBackground(() => {
  // --- Progress polling ----------------------------------------------------
  // onChanged signals state transitions but NOT bytes. Poll search() while
  // anything is in flight, then stop.
  let pollTimer: ReturnType<typeof setInterval> | undefined;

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

      if (delta.state?.current === "in_progress") {
        changes.status = "downloading";
        ensurePolling();
      } else if (delta.state?.current === "complete") {
        changes.status = "completed";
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
  async function start(input: NewDownload): Promise<string> {
    const rec = await create(input);
    try {
      const chromeId = await browser.downloads.download({
        url: input.sourceUrl,
        filename: input.filename,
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

  browser.runtime.onMessage.addListener((message: Msg) => {
    switch (message.type) {
      case "downloads/start":
        return start(message.payload);
      case "downloads/pause":
        return pause(message.id);
      case "downloads/resume":
        return resume(message.id);
      case "downloads/cancel":
        return cancel(message.id);
      case "downloads/retry":
        return retry(message.id);
    }
  });

  // If the worker restarted mid-download, pick polling back up.
  void browser.downloads.search({ state: "in_progress" }).then((items) => {
    if (items.length > 0) ensurePolling();
  });
});
