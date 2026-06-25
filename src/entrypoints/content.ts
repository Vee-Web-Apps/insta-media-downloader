// Context 2 of 3: a content script, injected into matching pages.
// This is the only context that can touch the page's DOM.
// Scoped to example.com for the demo — broaden `matches` (e.g. ['<all_urls>']
// or ['*://*.instagram.com/*']) when you build the real extractor.
export default defineContentScript({
  matches: ['*://*.example.com/*'],
  main() {
    console.log('[Hello WXT] content script running on', location.href);
  },
});
