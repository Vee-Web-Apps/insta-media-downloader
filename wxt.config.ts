import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";

// WXT generates manifest.json from your entrypoints + this config at build time.
// There is no source manifest.json — permissions and metadata live here.
export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  // WXT merges this into the underlying Vite config. The React plugin is added
  // by @wxt-dev/module-react; we only add Tailwind here.
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: "Instagram Media Downloader",
    description: "Download images, video and posts from Instagram on browser",
    permissions: ["storage", "downloads"],
  },
});
