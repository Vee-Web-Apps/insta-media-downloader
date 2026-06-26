export type DownloadStatus =
  | "queued"
  | "downloading"
  | "paused"
  | "completed"
  | "canceled"
  | "failed";

/** Statuses that never transition again on their own. */
export const TERMINAL_STATUSES = ["completed", "canceled", "failed"] as const;

export type MediaType = "image" | "video";

export interface DownloadRecord {
  /** Our stable id (uuid). NOT the browser download id, which is absent early and changes on retry. */
  id: string;
  /** The browser.downloads id, once assigned. */
  chromeId?: number;
  status: DownloadStatus;
  /** Source media URL — persisted so `retry` works after a terminal failure. */
  sourceUrl: string;
  /** Page the media came from — display/context only. */
  pageUrl?: string;
  mediaType: MediaType;
  /** Suggested filename before the browser assigns one; final filename after. */
  filename: string;
  /** Instagram handle, e.g. "@natgeo" — display only. */
  source?: string;
  /** Progress in bytes. `total` is 0 when unknown. */
  received: number;
  total: number;
  /** Interrupt reason when status === 'failed'. */
  error?: string;
  createdAt: number;
  updatedAt: number;
}

/** Fields required to create a record; the rest are defaulted by the repo. */
export interface NewDownload {
  sourceUrl: string;
  mediaType: MediaType;
  filename: string;
  pageUrl?: string;
  source?: string;
}
