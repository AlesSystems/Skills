import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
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

  const corrupt = { name: 'back-held.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([255, 216, 255]) }
  const valid = await Promise.all(bundle.slice(0, -1).map(async (path, i) => ({
    name: basename(path),
    mimeType: i === 0 ? 'application/json' : 'image/jpeg',
    buffer: await readFile(path),
  })))
  await picker.setInputFiles([...valid, corrupt])
  await expect(page.getByRole('alert')).toContainText('back-held.jpg')
  await expect(page.getByText('room-desktop-2026-12-15', { exact: true })).toBeVisible()

  await page.reload()
  await picker.setInputFiles(bundle)
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Recording manifest' }).click()
  expect(await readFile(await (await download).path())).toEqual(await readFile(bundle[0]))
})

test('repeat the matched comparison and open original frames with the browser offline', async ({ context, page }) => {
  await page.goto('/')
  const forward = page.getByRole('region', { name: 'Forward arrival' })
  const reverse = page.getByRole('region', { name: 'Reverse arrival' })
  await expect(page.getByText('1,080 / 4,320')).toBeVisible()
  await expect(forward.getByText('+432 CSS px')).toBeVisible()
  await expect(reverse.getByText('−432 CSS px')).toBeVisible()
  await expect(forward.getByText('73–113 ms')).toBeVisible()
  await expect(forward.getByText('2,727–2,784 ms')).toBeVisible()
  await expect(reverse.getByText('74–121 ms')).toBeVisible()
  await expect(reverse.getByText('2,743–2,787 ms')).toBeVisible()
  await expect(forward.getByText('25,494 ms')).toBeVisible()
  await expect(reverse.getByText('20,422 ms')).toBeVisible()
  await expect(page.getByText(/exact delivery and arrival times/)).toBeVisible()

  await context.setOffline(true)
  for (const [region, sample, file] of [
    [forward, 'jump', bundle[1]], [forward, 'jump-held', bundle[2]],
    [reverse, 'back', bundle[3]], [reverse, 'back-held', bundle[4]],
  ] as const) {
    const link = region.getByRole('link', { name: `Open ${sample} evidence` })
    const popup = page.waitForEvent('popup')
    await link.click()
    const evidence = await popup
    await expect(evidence.locator('img')).toBeVisible()
    const bytes = await page.evaluate(async url => Array.from(new Uint8Array(await (await fetch(url!)).arrayBuffer())),
      await link.getAttribute('href'))
    expect(Buffer.from(bytes)).toEqual(await readFile(file))
    await evidence.close()
  }
  await page.getByLabel('Open recording').setInputFiles(bundle)
  await expect(page.getByText('Local recording opened')).toBeVisible()
  await expect(forward.getByText('73–113 ms')).toBeVisible()
  await expect(reverse.getByText('2,743–2,787 ms')).toBeVisible()
  await page.getByRole('button', { name: 'Room example' }).click()
  await expect(page.getByText('Built-in recording')).toBeVisible()
  await expect(forward.getByText('73–113 ms')).toBeVisible()
})

test('keeps corresponding screenshots aligned on tablets and narrow phones', async ({ page }) => {
  await page.goto('/')
  const forward = page.getByRole('region', { name: 'Forward arrival' }).getByRole('img')
  const reverse = page.getByRole('region', { name: 'Reverse arrival' }).getByRole('img')
  await expect(forward).toHaveCount(2)
  await expect(reverse).toHaveCount(2)
  for (const width of [768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    for (const index of [0, 1]) {
      const a = await forward.nth(index).boundingBox()
      const b = await reverse.nth(index).boundingBox()
      expect(a?.y, `frame ${index + 1} at ${width}px`).toBe(b?.y)
    }
  }
})
