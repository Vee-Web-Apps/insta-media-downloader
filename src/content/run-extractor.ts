import type { MediaDescriptor } from "./types";
import { instagramExtractor } from "./instagram/extract";

// Registry-ready, but one entry for now. A hostname→extractor map is the
// natural generalization once a second site exists — not before.
const EXTRACTORS = [instagramExtractor];

/** Inject the matching extractor into the active tab and return what it found. */
export async function extractActiveTabMedia(): Promise<MediaDescriptor[]> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url) return [];

  const extractor = EXTRACTORS.find((e) => e.matches(tab.url!));
  if (!extractor) return [];

  const [injection] = await browser.scripting.executeScript({
    target: { tabId: tab.id },
    func: extractor.pageFn,
    // ISOLATED (default) sees the live DOM. Switch to "MAIN" only if full-res
    // URLs turn out to live in page JS rather than the DOM.
    world: "ISOLATED",
  });

  return (injection?.result as MediaDescriptor[] | undefined) ?? [];
}
