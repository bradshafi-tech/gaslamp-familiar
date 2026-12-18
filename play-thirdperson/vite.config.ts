import { defineConfig } from "vite";
import path from "node:path";

export default defineConfig({
  root: ".",
  publicDir: "public",
  server: {
    port: 5174,
    host: true,
    // Same published map as Orbs 1 (local worker or live site)
    proxy: {
      "/api": {
        target: process.env.ORBS_API ?? "https://gaslampandtheorbs.co.uk",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  preview: {
    port: 5174,
    host: true,
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
        play: path.resolve(__dirname, "play.html"),
      },
    },
  },
});
