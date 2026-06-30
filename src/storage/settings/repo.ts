import { browser } from "wxt/browser";
import { DEFAULT_SETTINGS, type Settings } from "./types";

const KEY = "settings";
const store = browser.storage.local;

export async function getSettings(): Promise<Settings> {
  const res = await store.get(KEY);
  return {
    ...DEFAULT_SETTINGS,
    ...(res[KEY] as Partial<Settings> | undefined),
  };
}

export async function setSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch };
  await store.set({ [KEY]: next });
  return next;
}

export type SettingsChangeListener = () => void;

export function subscribe(listener: SettingsChangeListener): () => void {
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
