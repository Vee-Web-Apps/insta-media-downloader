import type { MediaDescriptor } from "../types";

export function deduplicate(descriptors: MediaDescriptor[]): MediaDescriptor[] {
  const seen = new Set<string>();
  const out: MediaDescriptor[] = [];
  for (const d of descriptors) {
    if (seen.has(d.sourceUrl)) continue;
    seen.add(d.sourceUrl);
    out.push(d);
  }
  return out;
}
