import type { MediaDescriptor, MediaExtractor } from "../types";

/**
 * SELF-CONTAINED BY REQUIREMENT — serialized and injected into the page.
 * Must reference only its own inner declarations and page globals
 * (document, location, crypto, URL). No imports, no module-scope refs.
 *
 * ⚠️ Everything IG-specific here is best-effort. Selectors, srcset parsing,
 *    and the size filter are the parts most likely to need correction.
 */
export function extractInstagramMedia(): MediaDescriptor[] {
  // VERIFY: author handle. Permalinks expose it in a header profile link /<user>/.
  const handle = (): string | undefined => {
    const a = document.querySelector<HTMLAnchorElement>('header a[href^="/"]');
    const seg = a?.getAttribute("href")?.split("/").filter(Boolean)[0];
    return seg ? `@${seg}` : undefined;
  };

  // Pick the highest-resolution candidate from a srcset string.
  const bestFromSrcset = (
    srcset: string | null,
  ): { url: string; w: number } | undefined => {
    if (!srcset) return undefined;
    let best: { url: string; w: number } | undefined;
    for (const part of srcset.split(",")) {
      const [url, descriptor] = part.trim().split(/\s+/);
      const w = descriptor?.endsWith("w") ? parseInt(descriptor, 10) : 0;
      if (url && (!best || w > best.w)) best = { url, w };
    }
    return best;
  };

  const filenameFrom = (url: string, who: string | undefined, i: number) => {
    const name = (who ?? "instagram").replace(/^@/, "");
    let ext = "jpg";
    try {
      const m = new URL(url).pathname.match(/\.(jpe?g|png|webp)/i);
      if (m) ext = m[1].toLowerCase();
    } catch {
      /* keep default */
    }
    return `${name}_${Date.now()}_${i}.${ext}`;
  };

  const who = handle();
  const out: MediaDescriptor[] = [];
  const seen = new Set<string>();

  // VERIFY: on a permalink the post media lives inside <article>. Avatars and
  // UI icons are usually outside it — and we size-filter below as a backstop.
  const scope = document.querySelector("article") ?? document.body;

  scope.querySelectorAll<HTMLImageElement>("img").forEach((img, i) => {
    // VERIFY: real post media renders large; avatars/emoji/icons are small.
    const rect = img.getBoundingClientRect();
    if (rect.width < 150 || rect.height < 150) return;

    // VERIFY: is the full-res URL actually the largest srcset candidate, or is
    // it stashed in a JSON <script> / page JS? If the latter, this needs MAIN
    // world + a different read. This is THE thing to confirm in devtools.
    const best = bestFromSrcset(img.getAttribute("srcset"));
    const url = best?.url ?? img.currentSrc ?? img.src;
    if (!url || seen.has(url)) return;
    seen.add(url);

    out.push({
      id: crypto.randomUUID(),
      mediaType: "image",
      sourceUrl: url,
      thumbnailUrl: img.currentSrc || img.src,
      filename: filenameFrom(url, who, i),
      pageUrl: location.href,
      source: who,
      width: best?.w || img.naturalWidth || undefined,
      height: img.naturalHeight || undefined,
    });
  });

  return out;
}

export const instagramExtractor: MediaExtractor = {
  matches(url) {
    try {
      const h = new URL(url).hostname;
      return h === "instagram.com" || h.endsWith(".instagram.com");
    } catch {
      return false;
    }
  },
  pageFn: extractInstagramMedia,
};
