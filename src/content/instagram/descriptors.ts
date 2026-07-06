import { type Leaf, type Candidate, VIDEO } from "./types";
import type { MediaDescriptor } from "../types";

const best = (arr?: Candidate[]): Candidate | undefined =>
  arr && arr.length
    ? arr.reduce((a, b) => ((b.width ?? 0) > (a.width ?? 0) ? b : a))
    : undefined;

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
  const { node, who, index } = leaf;
  const isVideo = node.media_type === VIDEO;
  const picked = isVideo
    ? best(node.video_versions)
    : best(node.image_versions2?.candidates);
  if (!picked?.url) return undefined;

  // For videos, the cover frame (image_versions2) makes a good thumbnail.
  const thumb = isVideo
    ? best(node.image_versions2?.candidates)?.url
    : picked.url;

  return {
    id: crypto.randomUUID(),
    mediaType: isVideo ? "video" : "image",
    sourceUrl: picked.url,
    thumbnailUrl: thumb,
    filename: makeFilename(
      picked.url,
      who,
      node.code,
      isVideo ? "video" : "image",
      index,
    ),
    pageUrl: href,
    source: who ? `@${who}` : undefined,
    width: picked.width,
    height: picked.height,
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
