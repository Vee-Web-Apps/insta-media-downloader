import { browser } from "wxt/browser";
import { DEFAULT_QUEUE, type QueueState } from "./types";

const KEY = "queue";
const store = browser.storage.local;

export async function getQueue(): Promise<QueueState> {
  const res = await store.get(KEY);
  return { ...DEFAULT_QUEUE, ...(res[KEY] as Partial<QueueState> | undefined) };
}

/** Merge-patch the persisted queue. */
export async function setQueue(
  patch: Partial<QueueState>,
): Promise<QueueState> {
  const next = { ...(await getQueue()), ...patch };
  await store.set({ [KEY]: next });
  return next;
}

export type QueueChangeListener = () => void;

export function subscribe(listener: QueueChangeListener): () => void {
  const handler = (
    changes: Record<string, unknown>,
    storeName: string,
  ): void => {
    if (storeName !== "local") return;
    if (KEY in changes) listener();
  };
  browser.storage.onChanged.addListener(handler);
  return () => browser.storage.onChanged.removeListener(handler);
}
