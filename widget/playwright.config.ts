import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: { channel: process.env.PLAYWRIGHT_CHROME ? 'chrome' : undefined, baseURL: 'http://127.0.0.1:4173', acceptDownloads: true },
  webServer: { command: 'npm run dev -- --port 4173 --strictPort', url: 'http://127.0.0.1:4173' },
})
