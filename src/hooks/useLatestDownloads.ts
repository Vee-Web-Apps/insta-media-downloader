import { useEffect, useState } from "react";
import { latest, subscribe, type DownloadRecord } from "@/storage/downloads";

interface UseLatestDownloadsResult {
  records: DownloadRecord[];
  loading: boolean;
}

/**
 * Newest `n` records, kept in sync via the doorbell. Bounded work per doorbell
 * tick — cost is O(n), independent of history size. Prefer this over pulling
 * the full store into memory just to slice off a head.
 */
export function useLatestDownloads(n: number): UseLatestDownloadsResult {
  const [records, setRecords] = useState<DownloadRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const refresh = async (): Promise<void> => {
      const rows = await latest(n);
      if (alive) {
        setRecords(rows);
        setLoading(false);
      }
    };
    refresh();
    const unsubscribe = subscribe(refresh);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [n]);

  return { records, loading };
}
