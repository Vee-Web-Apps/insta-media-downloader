import type { MediaType } from "@/storage/downloads";

export interface MediaVariant {
  url: string;
  width: number;
  height: number;
}

export interface MediaDescriptor {
  id: string;
  mediaType: MediaType;
  sourceUrl: string;
  thumbnailUrl?: string;
  filename: string;
  pageUrl: string;
  source?: string;
  width?: number;
  height?: number;
  variants?: MediaVariant[];
  code?: string;
  carouselIndex?: number;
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
