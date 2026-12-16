import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('exports only the measurements in the previewed interval', async ({ context, page }) => {
  await page.goto('/')
  const panel = page.getByRole('region', { name: 'Evidence selection' })
  await expect(panel).toBeVisible()
  await context.setOffline(true)
  await panel.getByLabel('End (ms)').fill('150')
  await panel.getByRole('button', { name: 'Preview export' }).click()
  const json = await panel.getByRole('code').textContent()
  const download = page.waitForEvent('download')
  await panel.getByRole('link', { name: 'Save evidence file' }).click()
  const bytes = await readFile(await (await download).path())
  expect(bytes.toString()).toBe(json)
  await expect(panel.getByText(`${bytes.length} bytes`, { exact: true })).toBeVisible()
  const data = JSON.parse(bytes.toString())
  expect(data).toMatchObject({
    version: 1,
    intervalMs: { start: 0, end: 150 },
    samples: [{
      signedInputPx: 432,
      positionCssPx: 1080,
      progress: 0.25,
      captureMs: { start: 73, end: 113 },
    }],
  })
  expect(data.samples).toHaveLength(1)
  for (const id of [data.recordingRevision, data.selectionId, data.samples[0].id]) {
    expect(id).toMatch(/^[a-f0-9-]{36}$/)
  }
  expect(bytes.toString()).not.toMatch(/https?:|room-desktop|jump|\.jpg|framePng|sourceExcerpts/)
})
