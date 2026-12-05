import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: {
    alias: Object.fromEntries(
      ["shared", "core", "modules"].map((name) => [
        "@" + name,
        fileURLToPath(new URL("./src/" + name, import.meta.url))
      ])
    )
  },
  server: { proxy: { "/api": process.env.API_TARGET || "http://127.0.0.1:8081" } }
});
