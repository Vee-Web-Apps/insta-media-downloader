import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  // wxt.config.ts — manifest block
  manifest: {
    name: "Instagram Media Downloader",
    description: "Download images, video and posts from Instagram on browser",
    permissions: ["storage", "downloads"],
    host_permissions: ["*://*.instagram.com/*"],
  },
});
