import { defineConfig } from "wxt";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  srcDir: "src",
  modules: ["@wxt-dev/module-react"],
  vite: () => ({
    plugins: [tailwindcss()],
  }),
  manifest: {
    name: "Instagram Media Downloader",
    description:
      "Save any Instagram photo, video, or reel straight to your device",
    permissions: ["storage", "downloads", "downloads.open", "scripting"],
    host_permissions: ["*://*.instagram.com/*"],
    action: {
      default_title: "Instagram Media Downloader",
    },
  },
});
