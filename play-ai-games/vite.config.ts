import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  server: { port: 5199, host: true },
  preview: { port: 5199, host: true },
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, "index.html"),
        studio: resolve(root, "studio.html"),
      },
    },
  },
});
