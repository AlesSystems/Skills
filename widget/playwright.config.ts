import { defineConfig } from '@playwright/test'

const port = process.env.JOURNEY_TEST_PORT ?? '4173'
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './tests',
  use: { channel: process.env.PLAYWRIGHT_CHROME ? 'chrome' : undefined, baseURL, acceptDownloads: true },
  webServer: { command: `npm run dev -- --port ${port} --strictPort`, url: baseURL },
})
