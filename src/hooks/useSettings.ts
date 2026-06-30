import { useEffect, useState } from "react";
import {
  getSettings,
  setSettings,
  subscribe,
  DEFAULT_SETTINGS,
  type Settings,
} from "@/storage/settings";

interface UseSettingsResult {
  settings: Settings;
  loading: boolean;
  update: (patch: Partial<Settings>) => Promise<void>;
}

/** Mirror of useDownloads: read + onChanged subscription. Safe in popup + options. */
export function useSettings(): UseSettingsResult {
  const [settings, setLocal] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const refresh = async (): Promise<void> => {
      const s = await getSettings();
      if (alive) {
        setLocal(s);
        setLoading(false);
      }
    };
    refresh();
    const unsubscribe = subscribe(refresh);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  const update = (patch: Partial<Settings>): Promise<void> =>
    setSettings(patch).then(() => {});

  return { settings, loading, update };
}
