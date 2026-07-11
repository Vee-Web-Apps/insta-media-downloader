import { type Leaf, type Candidate, VIDEO } from "./types";
import type { MediaDescriptor, MediaVariant } from "../types";

const best = (arr?: Candidate[]): Candidate | undefined =>
  arr && arr.length
    ? arr.reduce((a, b) => ((b.width ?? 0) > (a.width ?? 0) ? b : a))
    : undefined;

const smallest = (arr?: Candidate[]): Candidate | undefined => {
  if (!arr || !arr.length) return undefined;
  const sized = arr.filter((c) => c.width != null);
  const pool = sized.length ? sized : arr;
  return pool.reduce((a, b) =>
    (b.width ?? Infinity) < (a.width ?? Infinity) ? b : a,
  );
};

const toVariants = (arr?: Candidate[]): MediaVariant[] => {
  const seen = new Set<string>();
  const out: MediaVariant[] = [];
  for (const c of arr ?? []) {
    if (c.width == null || c.height == null) continue;
    const key = `${c.width}x${c.height}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ url: c.url, width: c.width, height: c.height });
  }
  return out.sort((a, b) => b.width * b.height - a.width * a.height);
};

const extFromUrl = (url: string, fallback: string): string => {
  try {
    const m = new URL(url).pathname.match(/\.(jpe?g|png|webp|mp4|mov)/i);
    return m ? m[1].toLowerCase() : fallback;
  } catch {
    return fallback;
  }
};

const makeFilename = (
  url: string,
  who: string | undefined,
  code: string | undefined,
  type: "image" | "video",
  i: number,
): string => {
  const handle = (who ?? "instagram").replace(/^@/, "");
  const id = code ?? "media";
  const ext = extFromUrl(url, type === "video" ? "mp4" : "jpg");
  return `${handle}_${id}_${i}.${ext}`;
};

/** One leaf → descriptor, or undefined when no usable URL. */
function toDescriptor(leaf: Leaf, href: string): MediaDescriptor | undefined {
  const { node, who, index, code, carouselIndex } = leaf;
  const isVideo = node.media_type === VIDEO;
  const picked = isVideo
    ? best(node.video_versions)
    : best(node.image_versions2?.candidates);
  if (!picked?.url) return undefined;

  const thumb = smallest(node.image_versions2?.candidates)?.url;

  return {
    id: crypto.randomUUID(),
    mediaType: isVideo ? "video" : "image",
    sourceUrl: picked.url,
    thumbnailUrl: thumb,
    variants: isVideo
      ? undefined
      : toVariants(node.image_versions2?.candidates),
    filename: makeFilename(
      picked.url,
      who,
      code,
      isVideo ? "video" : "image",
      index,
    ),
    pageUrl: href,
    source: who ? `@${who}` : undefined,
    width: picked.width,
    height: picked.height,
    code,
    carouselIndex,
  };
}

export function buildDescriptors(
  leaves: Leaf[],
  href: string,
): MediaDescriptor[] {
  return leaves
    .map((leaf) => toDescriptor(leaf, href))
    .filter((d): d is MediaDescriptor => d !== undefined);
}
