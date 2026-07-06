import type { MediaType } from "@/storage/downloads"; // shared media primitive

/**
 * A piece of downloadable media located on a page. The contract between the
 * extractor (page context) and the popup (UI context). Site-agnostic.
 */
export interface MediaDescriptor {
  /** Client-side id for keying/selection in the popup. NOT a download id. */
  id: string;
  mediaType: MediaType;
  /** Best resolvable source — for images, the highest-res we could find. */
  sourceUrl: string;
  /** Smaller image for the popup preview; falls back to sourceUrl. */
  thumbnailUrl?: string;
  /** Suggested filename, no path. */
  filename: string;
  /** Page the media came from — captured at extraction time. */
  pageUrl: string;
  /** @handle, display only. */
  source?: string;
  width?: number;
  height?: number;
}

export interface MediaExtractor<Raw = unknown> {
  /** Whether this extractor handles the given page URL. */
  matches(url: string): boolean;
  /**
   * Injected into the page via executeScript. MUST be self-contained — no module
   * imports or outer-scope symbols survive serialization. Returns raw, JSON-
   * serializable material only; all processing happens in `transform`.
   */
  pageFn: () => Raw;
  /** Runs extension-side; pure transform of raw material into descriptors. */
  transform(raw: Raw): MediaDescriptor[];
}
