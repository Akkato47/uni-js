import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL: process.env.TEST_BASE_URL || "http://127.0.0.1:8080",
    channel: process.env.BROWSER_CHANNEL || "chromium"
  },
  reporter: "list"
});
