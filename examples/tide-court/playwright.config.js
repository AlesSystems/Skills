import { defineConfig, devices } from "@playwright/test";

const url = "http://127.0.0.1:4196";

export default defineConfig({
  testDir: "./tests",
  use: {
    baseURL: url,
    channel: process.env.PLAYWRIGHT_CHROME === "1" ? "chrome" : undefined,
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "portrait", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 } },
  ],
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4196 --strictPort --bypass-lock",
    url,
  },
});
