import type { Node } from "./types";

export function collectNodes(payloads: unknown[]): Node[] {
  const nodes: Node[] = [];

  const walk = (o: unknown): void => {
    if (!o || typeof o !== "object") return;
    const n = o as Node;
    if (
      n.media_type !== undefined &&
      (n.image_versions2 || n.video_versions || n.carousel_media)
    ) {
      nodes.push(n);
      return;
    }
    for (const v of Object.values(o)) walk(v);
  };

  for (const p of payloads) walk(p);
  return nodes;
}
