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
    description: "Download images, video and posts from Instagram on browser",
    permissions: ["storage", "downloads", "downloads.open", "scripting"],
    host_permissions: ["*://*.instagram.com/*"],
  },
});
