import { browser } from "wxt/browser";

const REV_KEY = "downloads:rev";
const store = browser.storage.local;

/** Bump the doorbell. Call as the LAST step of any write. */
export async function bumpRev(): Promise<void> {
  const res = await store.get(REV_KEY);
  const current = (res[REV_KEY] as number | undefined) ?? 0;
  await store.set({ [REV_KEY]: current + 1 });
}

export type ChangeListener = () => void;

/**
 * Fire `listener` whenever the downloads store changes, in any context. Same
 * signature as before — the listener gets no payload and should re-read.
 * Returns an unsubscribe fn.
 */
export function subscribe(listener: ChangeListener): () => void {
  const handler = (
    changes: Record<string, unknown>,
    storeName: string,
  ): void => {
    if (storeName !== "local") return;
    if (REV_KEY in changes) listener();
  };
  browser.storage.onChanged.addListener(handler);
  return () => browser.storage.onChanged.removeListener(handler);
}
