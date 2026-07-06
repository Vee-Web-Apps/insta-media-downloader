import { useEffect, useState } from "react";
import {
  getQueue,
  subscribe,
  DEFAULT_QUEUE,
  type QueueState,
} from "@/storage/queue";

export function useQueue(): { queue: QueueState; loading: boolean } {
  const [queue, setLocal] = useState<QueueState>(DEFAULT_QUEUE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const refresh = async (): Promise<void> => {
      const q = await getQueue();
      if (alive) {
        setLocal(q);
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

  return { queue, loading };
}
