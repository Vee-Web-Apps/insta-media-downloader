export default defineContentScript({
  matches: ["*://*.instagram.com/*"],
  runAt: "document_start",
  world: "MAIN",
  main() {
    const CAP = 20;
    const w = window as unknown as { __IGDL__?: unknown[] };
    const cache = (w.__IGDL__ ??= []);

    const store = (text: string): void => {
      if (
        !text.includes('"image_versions2"') &&
        !text.includes('"video_versions"')
      )
        return;
      try {
        cache.push(JSON.parse(text));
        if (cache.length > CAP) cache.shift();
      } catch {}
    };

    const origFetch = window.fetch;
    window.fetch = function (...args: Parameters<typeof fetch>) {
      return origFetch.apply(this, args).then((res) => {
        if (
          (res.headers.get("content-type") ?? "").includes("application/json")
        )
          res
            .clone()
            .text()
            .then(store)
            .catch(() => {});
        return res;
      });
    };

    const origOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (...args: unknown[]) {
      this.addEventListener("load", function (this: XMLHttpRequest) {
        try {
          const ct = this.getResponseHeader("content-type") ?? "";
          if (
            ct.includes("application/json") &&
            typeof this.responseText === "string"
          )
            store(this.responseText);
        } catch {}
      });
      return origOpen.apply(this, args as Parameters<typeof origOpen>);
    };
  },
});
