import { useCallback, useEffect, useRef, useState } from "react";
import {
  page,
  subscribe,
  type DownloadRecord,
  type MediaType,
} from "@/storage/downloads";

const PAGE_SIZE = 25;

export interface DownloadFilters {
  from?: number;
  to?: number;
  type?: MediaType;
  source?: string;
}

interface UseDownloadsPageResult {
  rows: DownloadRecord[];
  total: number;
  loading: boolean;
  hasMore: boolean;
  loadMore: () => void;
}

/**
 * Paged, filtered view of the downloads store for the history page.
 *
 * Holds a growing window of `limit` rows (grows by PAGE_SIZE on loadMore). On
 * any store change (the doorbell) it re-queries the SAME window size so the
 * visible rows stay fresh — including live progress on an in-flight row —
 * without loading the whole store. Changing filters resets the window.
 */
export function useDownloadsPage(
  filters: DownloadFilters,
): UseDownloadsPageResult {
  const [rows, setRows] = useState<DownloadRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [limit, setLimit] = useState(PAGE_SIZE);

  // Serialize filters so the effect re-runs only on real changes, not on every
  // render's fresh object identity.
  const key = JSON.stringify(filters);

  // Keep the latest limit readable inside the subscription without making the
  // subscription itself depend on (and re-bind on) every limit change.
  const limitRef = useRef(limit);
  limitRef.current = limit;

  useEffect(() => {
    let alive = true;

    const refresh = async (): Promise<void> => {
      const res = await page({
        offset: 0,
        limit: limitRef.current,
        ...filters,
      });
      if (alive) {
        setRows(res.rows);
        setTotal(res.total);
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
  }, [key, limit]);

  // Reset the window when filters change.
  useEffect(() => {
    setLimit(PAGE_SIZE);
    setLoading(true);
  }, [key]);

  const loadMore = useCallback(() => {
    setLimit((n) => n + PAGE_SIZE);
  }, []);

  return {
    rows,
    total,
    loading,
    hasMore: rows.length < total,
    loadMore,
  };
}
