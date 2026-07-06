import type { InstagramRaw } from "./types";

export function readInstagramMedia(): InstagramRaw {
  const payloads: unknown[] = [];

  // Server-injected JSON (accurate on full page load).
  const tags = document.querySelectorAll<HTMLScriptElement>(
    'script[type="application/json"]',
  );
  for (const tag of tags) {
    try {
      payloads.push(JSON.parse(tag.textContent ?? ""));
    } catch {
      /* not JSON / partial — skip */
    }
  }

  // Network-captured payloads (survive SPA navigation); already parsed objects.
  const captured =
    (window as unknown as { __IGDL__?: unknown[] }).__IGDL__ ?? [];
  for (const p of captured) payloads.push(p);

  return { payloads, href: location.href };
}
