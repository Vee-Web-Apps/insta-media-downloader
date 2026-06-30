import type { MediaDescriptor, MediaExtractor } from "../types";

export function extractInstagramMedia(): MediaDescriptor[] {
  type Candidate = { url: string; width?: number; height?: number };
  type Node = {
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

  const IMAGE = 1;
  const VIDEO = 2;
  const CAROUSEL = 8;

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

  const filename = (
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

  // Convert one leaf node (already known image or video) → descriptor.
  const toDescriptor = (
    node: Node,
    who: string | undefined,
    index: number,
  ): MediaDescriptor | undefined => {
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
      filename: filename(
        picked.url,
        who,
        node.code,
        isVideo ? "video" : "image",
        index,
      ),
      pageUrl: location.href,
      source: who ? `@${who}` : undefined,
      width: picked.width,
      height: picked.height,
    };
  };

  // Expand a node into its downloadable leaves (carousel → children).
  const leaves = (node: Node, who: string | undefined): MediaDescriptor[] => {
    if (node.media_type === CAROUSEL && Array.isArray(node.carousel_media)) {
      return node.carousel_media
        .map((child, i) => toDescriptor(child, child.user?.username ?? who, i))
        .filter((d): d is MediaDescriptor => !!d);
    }
    const d = toDescriptor(node, who, 0);
    return d ? [d] : [];
  };

  // --- locate the data ----------------------------------------------------
  // The post the user is viewing: /p/<code>/ or /reel/<code>/.
  const urlCode = location.pathname.match(/\/(?:p|reel|tv)\/([^/]+)/)?.[1];

  const tags = Array.from(
    document.querySelectorAll<HTMLScriptElement>(
      'script[type="application/json"]',
    ),
  );

  // Payloads stashed by the network-capture content script (MAIN world). These
  // survive SPA navigation; the server-injected tags above do not. [] until the
  // hook has seen at least one media-bearing response, so first load still
  // relies on `tags` — no regression.
  const captured =
    (window as unknown as { __IGDL__?: unknown[] }).__IGDL__ ?? [];

  // Collect every top-level media node across all JSON sources.
  const nodes: Node[] = [];
  const collect = (o: unknown): void => {
    if (!o || typeof o !== "object") return;
    const n = o as Node;
    if (
      n.media_type !== undefined &&
      (n.image_versions2 || n.video_versions || n.carousel_media)
    ) {
      nodes.push(n);
      // don't recurse into a media node's own children here; leaves() handles carousels
      return;
    }
    for (const v of Object.values(o)) collect(v);
  };
  for (const tag of tags) {
    try {
      collect(JSON.parse(tag.textContent ?? ""));
    } catch {
      /* not JSON / partial — skip */
    }
  }
  for (const payload of captured) collect(payload);

  // --- pick the RIGHT node ------------------------------------------------
  // Prefer the node whose code matches the URL (the post being viewed).
  // Otherwise fall back to non-explore nodes (filters suggested/explore edges).
  const matched = urlCode && nodes.find((n) => n.code === urlCode);
  const chosen = matched ? [matched] : nodes.filter((n) => n.explore == null);

  const who =
    (matched as Node | undefined)?.user?.username ?? chosen[0]?.user?.username;

  // Dedup by sourceUrl across the chosen nodes' leaves.
  const seen = new Set<string>();
  const out: MediaDescriptor[] = [];
  for (const node of chosen) {
    for (const d of leaves(node, node.user?.username ?? who)) {
      if (seen.has(d.sourceUrl)) continue;
      seen.add(d.sourceUrl);
      out.push(d);
    }
  }
  return out;
}

export const instagramExtractor: MediaExtractor = {
  matches(url) {
    try {
      const h = new URL(url).hostname;
      console.log(`URL: ${url}`);
      return h === "instagram.com" || h.endsWith(".instagram.com");
    } catch {
      return false;
    }
  },
  pageFn: extractInstagramMedia,
};
