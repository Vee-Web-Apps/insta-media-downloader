import type { NewDownload } from "@/storage/downloads";

/** A queued download is just a NewDownload waiting its turn. */
export type QueueItem = NewDownload;

export type QueueStatus = "idle" | "running" | "canceling";

export interface QueueState {
  /** Remaining items, front = next to process. */
  items: QueueItem[];
  status: QueueStatus;
  /** Total for the current run (fixed at enqueue). */
  total: number;
  /** Delay between items, ms. */
  intervalMs: number;
}

export const DEFAULT_QUEUE: QueueState = {
  items: [],
  status: "idle",
  total: 0,
  intervalMs: 3000,
};
