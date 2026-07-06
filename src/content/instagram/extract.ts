import type { MediaDescriptor, MediaExtractor } from "../types";
import type { InstagramRaw } from "./types";
import { readInstagramMedia } from "./page-fn";
import { collectNodes } from "./collect";
import { chooseNode } from "./choose";
import { extractLeaves } from "./leaves";
import { buildDescriptors } from "./descriptors";
import { deduplicate } from "./dedupe";

/** Extension-side pipeline: raw page material → deduped descriptors. Pure. */
export function transformInstagramRaw(raw: InstagramRaw): MediaDescriptor[] {
  const nodes = collectNodes(raw.payloads);
  const { chosen, who } = chooseNode(nodes, raw.href);
  const leaves = extractLeaves(chosen, who);
  const descriptors = buildDescriptors(leaves, raw.href);
  return deduplicate(descriptors);
}

export const instagramExtractor: MediaExtractor<InstagramRaw> = {
  matches(url) {
    try {
      const h = new URL(url).hostname;
      return h === "instagram.com" || h.endsWith(".instagram.com");
    } catch {
      return false;
    }
  },
  pageFn: readInstagramMedia,
  transform: transformInstagramRaw,
};
