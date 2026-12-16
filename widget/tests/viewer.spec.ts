import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const bundle = ['recording.json', 'jump.jpg', 'jump-held.jpg', 'back.jpg', 'back-held.jpg']
  .map(name => fileURLToPath(new URL('../public/recordings/room/' + name, import.meta.url)))

test('reopen a local recording and preserve its original manifest and media', async ({ page }) => {
  await page.goto('/')
  const picker = page.getByLabel('Open recording')
  await picker.setInputFiles(bundle)
  await expect(page.getByText('Local recording opened')).toBeVisible()
  await expect(page.getByText('room-desktop-2026-12-15', { exact: true })).toBeVisible()

  await picker.setInputFiles(bundle.slice(0, -1))
  await expect(page.getByRole('alert')).toContainText('back-held.jpg')
  await expect(page.getByText('room-desktop-2026-12-15', { exact: true })).toBeVisible()

  await page.reload()
  await picker.setInputFiles(bundle)
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Recording manifest' }).click()
  expect(await readFile(await (await download).path())).toEqual(await readFile(bundle[0]))
})
