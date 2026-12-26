import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  esbuild: { jsx: "automatic" },
  build: { target: "es2020", assetsInlineLimit: 1024 * 1024 },
});
