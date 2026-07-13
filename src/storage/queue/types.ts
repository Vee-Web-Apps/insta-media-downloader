import type { NewDownload } from "@/storage/downloads";
import type { ImageFormat } from "@/storage/settings";

export type QueueItem = NewDownload;
export type QueueStatus = "idle" | "running" | "canceling";

export interface QueueState {
  items: QueueItem[];
  status: QueueStatus;
  total: number;
  intervalMs: number;
  imageFormat: ImageFormat; // ← persisted so the format survives a worker restart mid-queue
}

export const DEFAULT_QUEUE: QueueState = {
  items: [],
  status: "idle",
  total: 0,
  intervalMs: 3000,
  imageFormat: "original",
};
