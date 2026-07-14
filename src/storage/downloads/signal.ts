import { browser } from "wxt/browser";

const REV_KEY = "downloads:rev";
const store = browser.storage.local;

/**
 * Bump the doorbell. Call as the LAST step of any write.
 *
 * The value is a fresh timestamp on every call rather than a counter, so
 * concurrent writers can't collide on the same "next" value: two writers both
 * reading N and both writing N+1 would look like one write to storage.onChanged
 * (value unchanged after the first), and the second writer's listeners would
 * miss the signal. Date.now() drift between calls is enough to make each write
 * distinct; if two calls land in the same millisecond, Math.random() breaks
 * the tie without needing a read-modify-write.
 */
export async function bumpRev(): Promise<void> {
  await store.set({ [REV_KEY]: `${Date.now()}-${Math.random()}` });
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
