import type { MediaDescriptor } from "./types";
import { instagramExtractor } from "./instagram/extract";

const EXTRACTORS = [instagramExtractor];

export async function extractActiveTabMedia(): Promise<MediaDescriptor[]> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url) return [];

  const extractor = EXTRACTORS.find((e) => e.matches(tab.url!));
  if (!extractor) return [];

  const [injection] = await browser.scripting.executeScript({
    target: { tabId: tab.id },
    func: extractor.pageFn,
    world: "MAIN",
  });

  if (!injection?.result) return [];
  // result is loosely typed by the scripting API; narrow to the extractor's Raw.
  return extractor.transform(
    injection.result as Parameters<(typeof extractor)["transform"]>[0],
  );
}
