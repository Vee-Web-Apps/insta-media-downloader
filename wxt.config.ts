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
    host_permissions: [
      "*://*.instagram.com/*",
      "https://*.fbcdn.net/*",
      "https://*.cdninstagram.com/*",
    ],
    action: {
      default_title: "Instagram Media Downloader",
      default_icon: {
        16: "icon/16.png",
        32: "icon/32.png",
        48: "icon/48.png",
        128: "icon/128.png",
      },
    },
  },
});
