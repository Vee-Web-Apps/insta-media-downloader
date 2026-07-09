export type Node = {
  media_type?: number;
  code?: string;
  pk?: string | number;
  id?: string;
  user?: { username?: string };
  image_versions2?: { candidates?: Candidate[] };
  video_versions?: Candidate[];
  carousel_media?: Node[];
  explore?: unknown;
};

export type Candidate = { url: string; width?: number; height?: number };

/** media_type discriminator values. */
export const IMAGE = 1;
export const VIDEO = 2;
export const CAROUSEL = 8;

/** Raw material the page returns; input to the pipeline. */
export interface InstagramRaw {
  /** Parsed JSON payloads from inline tags + captured network responses. */
  payloads: unknown[];
  /** location.href at extraction time — for URL matching and pageUrl. */
  href: string;
}

/** One downloadable leaf, with attribution + carousel index. */
export interface Leaf {
  node: Node;
  who?: string;
  index: number;
  code?: string;
  carouselIndex?: number;
}
