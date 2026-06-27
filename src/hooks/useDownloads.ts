import { useEffect, useState } from "react";
import { list, subscribe, type DownloadRecord } from "@/storage/downloads";

interface UseDownloadsResult {
  downloads: DownloadRecord[];
  loading: boolean;
}

/** Read-only subscription to the downloads store. Safe in popup and options. */
export function useDownloads(): UseDownloadsResult {
  const [downloads, setDownloads] = useState<DownloadRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const refresh = async (): Promise<void> => {
      const records = await list();
      if (alive) {
        setDownloads(records);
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

  return { downloads, loading };
}
