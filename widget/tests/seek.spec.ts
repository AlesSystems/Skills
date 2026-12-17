import { expect, test } from '@playwright/test'

test('seeks offline from a Room return frame to the matching forward input and scroll evidence', async ({ context, page }) => {
  await page.goto('/')
  const replay = page.getByRole('region', { name: 'Synchronized replay' })
  const seek = replay.getByRole('slider', { name: 'Capture sample' })
  await expect(replay.getByRole('img', { name: 'back' })).toBeVisible()
  await context.setOffline(true)

  await seek.press('End')
  const frame = replay.getByRole('img', { name: 'jump-held' })
  await expect(frame).toBeVisible()
  expect(await frame.evaluate(async image => {
    await (image as HTMLImageElement).decode()
    return (image as HTMLImageElement).naturalWidth
  })).toBeGreaterThan(0)
  await expect(replay.getByText('28,221–28,278 ms')).toBeVisible()
  await expect(replay.getByText('1,080 CSS px')).toBeVisible()
  await expect(replay.getByText('Instant request at 25,494 ms · +432 CSS px')).toBeVisible()
})

test('seeks across archive gaps and does not invent a clock for stills', async ({ context, page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'ATMOS archive' }).click()
  const replay = page.getByRole('region', { name: 'Synchronized replay' })
  const seek = replay.getByRole('slider', { name: 'Capture sample' })
  await expect(replay.getByRole('img')).toHaveCount(0)
  await expect(replay.getByText('2–40 ms')).toBeVisible()
  await context.setOffline(true)

  await seek.press('End')
  await expect(replay.getByRole('img', { name: 'idle35000', exact: true })).toBeVisible()
  await expect(replay.getByText('35,001–35,027 ms')).toBeVisible()
  await expect(replay.getByText('Wheel at 0 ms · +6,000 CSS px', { exact: true })).toBeVisible()
  await seek.press('Home')
  await expect(replay.getByRole('img')).toHaveCount(0)

  await context.setOffline(false)
  await page.getByRole('button', { name: 'Igloo archive' }).click()
  await page.getByRole('combobox', { name: 'Run', exact: true }).selectOption('igloo-map')
  await expect(replay).toHaveCount(0)
  await expect(page.getByText('Timestamped frames unavailable for replay.')).toBeVisible()
})
