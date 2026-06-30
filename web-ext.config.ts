import { resolve } from "node:path";
import { defineWebExtConfig } from "wxt";

export default defineWebExtConfig({
  // On Windows this must be absolute — resolve() handles that.
  chromiumProfile: resolve(".wxt/chrome-data"),
  firefoxProfile: resolve(".wxt/firefox-data"),
  keepProfileChanges: true,
});
