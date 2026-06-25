// Context 1 of 3: the background service worker (MV3).
// This is the only context that can call privileged APIs like chrome.downloads.
// `defineBackground` and `browser` are auto-imported by WXT.
export default defineBackground(() => {
  console.log('[Hello WXT] background service worker loaded', {
    id: browser.runtime.id,
  });
});
