import { useEffect, useState } from "react";
import {
  getBySourceUrls,
  subscribe,
  type DownloadRecord,
} from "@/storage/downloads";

interface UseDownloadsBySourceUrlsResult {
  records: Map<string, DownloadRecord>;
  loading: boolean;
}

/**
 * For each URL in `urls`, the newest matching record (if any), kept in sync
 * with the store via the doorbell. Point-lookup shape — callers do
 * `records.get(url)` instead of scanning an array.
 *
 * `urls` is serialized (sorted + JSON-stringified) so that a fresh array with
 * the same contents on each render doesn't re-run the effect. Mirrors the
 * pattern in useDownloadsPage.
 */
export function useDownloadsBySourceUrls(
  urls: string[],
): UseDownloadsBySourceUrlsResult {
  const [records, setRecords] = useState<Map<string, DownloadRecord>>(
    () => new Map(),
  );
  const [loading, setLoading] = useState(true);

  const key = JSON.stringify([...urls].sort());

  useEffect(() => {
    let alive = true;
    const refresh = async (): Promise<void> => {
      const map = await getBySourceUrls(urls);
      if (alive) {
        setRecords(map);
        setLoading(false);
      }
    };
    refresh();
    const unsubscribe = subscribe(refresh);
    return () => {
      alive = false;
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { records, loading };
}
