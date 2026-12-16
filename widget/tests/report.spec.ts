import { pathToFileURL } from 'node:url'
import { expect, test } from '@playwright/test'

for (const example of ['Room example', 'ATMOS archive', 'Igloo archive']) {
  test(`exports a portable report for ${example}`, async ({ page }, testInfo) => {
    await page.goto('/')
    if (example !== 'Room example') await page.getByRole('button', { name: example }).click()
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export offline report' }).click({ timeout: 5000 })
    const saved = await download
    const reportPath = testInfo.outputPath(saved.suggestedFilename())
    await saved.saveAs(reportPath)
    const requests: string[] = []
    page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()) })
    await page.context().setOffline(true)
    await page.goto(pathToFileURL(reportPath).href)
    for (const section of ['Camera trajectories', 'Scroll mechanics', 'Environment and materials',
      'Interface choreography', 'Architecture and assets', 'Rendering performance']) {
      await expect(page.getByRole('heading', { name: section, exact: true })).toBeVisible()
    }
    await expect(page.getByText('GPU measurements unavailable', { exact: false })).toBeVisible()
    await page.getByRole('link', { name: 'Supporting frame', exact: false }).first().click()
    await expect.poll(() => page.evaluate(() => document.querySelector(':target img') instanceof HTMLImageElement
      && (document.querySelector(':target img') as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    if (example === 'ATMOS archive') {
      await page.locator('#environment').getByRole('link', { name: 'idle20000', exact: true }).click()
      await expect(page).toHaveURL(/#frame-idle20000$/)
    }
    if (example === 'Igloo archive') {
      await expect(page.locator('#scroll').getByText('Virtual controller samples', { exact: false })).toBeVisible()
      await expect(page.locator('#scroll a[href^="#frame-"]').first()).toBeVisible()
    }
    expect(requests).toEqual([])
  })
}

test('exports the latest manual alignment as inert text alongside the original clock', async ({ page }, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Igloo archive' }).click()
  const origin = '<img src="https://invalid.example/unexpected.jpg">'
  await page.getByLabel('Alignment origin').fill('Earlier offset')
  await page.getByLabel('Offset (ms)').fill('-1')
  await page.getByRole('button', { name: 'Apply manual alignment' }).click()
  await page.getByLabel('Alignment origin').fill(origin)
  await page.getByLabel('Offset (ms)').fill('-123')
  await page.getByRole('button', { name: 'Apply manual alignment' }).click()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export offline report' }).click()
  const reportPath = testInfo.outputPath('alignment.html')
  await (await download).saveAs(reportPath)
  const requests: string[] = []
  page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()) })
  await page.goto(pathToFileURL(reportPath).href)
  const manual = page.locator('p').filter({ hasText: 'Manual alignment to' })
  const derived = page.locator('p').filter({ hasText: 'Derived alignment to' })
  await expect(manual).toContainText(`-123 ms · Origin ${origin}`)
  await expect(derived).toContainText(`123 ms · Origin ${origin}`)
  await expect(page.getByText('Earlier offset', { exact: false })).toHaveCount(0)
  await expect(page.getByText('Capture window 73,339–73,373 ms', { exact: false })).toBeVisible()
  await expect(page.getByText('Manual window 73,216–73,250 ms', { exact: false })).toBeVisible()
  expect(requests).toEqual([])
})

test('links review marks to recording frames and preserves unknown hold timing', async ({ page }, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Validation', exact: true }).click()
  await page.getByLabel('Section', { exact: true }).fill('Landing')
  await page.getByLabel('Direction revision').fill('hero-r1')
  await page.getByLabel('Control', { exact: true }).fill('Invitation')
  await page.getByLabel('Visible at or above (CSS px)').fill('1000')
  await page.getByRole('button', { name: 'Apply rule' }).click()
  await page.getByLabel('Forward visibility').selectOption('visible')
  await page.getByLabel('Return visibility').selectOption('hidden')
  await page.getByLabel('Reviewer', { exact: true }).fill('Reviewer A')
  await page.getByLabel('Visual judgment', { exact: true }).fill('Invitation absent in the first return frame.')
  await page.getByRole('button', { name: 'Add judgment' }).click()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export offline report' }).click()
  const reportPath = testInfo.outputPath('review.html')
  await (await download).saveAs(reportPath)
  await page.goto(pathToFileURL(reportPath).href)
  await expect(page.getByRole('row', { name: /^First matching capture/ })).toContainText('fail')
  await expect(page.getByText(/Actual arrival timing is unknown/)).toBeVisible()
  await expect(page.getByText('Recording-wide visual judgment', { exact: true })).toBeVisible()
  await expect(page.getByRole('row', { name: /^\+1 s/ })).toContainText('unknown')
  await expect(page.getByRole('row', { name: /^\+5 s/ })).toContainText('unknown')
  await expect(page.getByText('Reviewer A · Invitation absent in the first return frame.', { exact: false })).toBeVisible()
  await page.getByRole('row', { name: /^First matching capture/ }).getByRole('link', { name: 'back', exact: true }).click()
  await expect(page).toHaveURL(/#frame-back$/)
})

test('attributes imported checklist results and separates synthetic evidence', async ({ page }, testInfo) => {
  await page.goto('/')
  const panel = page.getByRole('region', { name: 'Return validation' })
  await panel.getByRole('button', { name: 'Validation', exact: true }).click()
  await panel.getByLabel('Evidence source').selectOption('lingering')
  await panel.getByLabel('Acceptance checklist').setInputFiles('../docs/examples/studio-return/acceptance.json')
  await expect(panel.getByText('Imported checklist', { exact: true })).toBeVisible()

  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export offline report' }).click()
  const reportPath = testInfo.outputPath('checklist.html')
  await (await download).saveAs(reportPath)
  await page.goto(pathToFileURL(reportPath).href)
  await expect(page.getByText('Imported checklist', { exact: false })).toBeVisible()
  await expect(page.getByText('acceptance.json', { exact: false })).toBeVisible()
  await expect(page.getByText('Synthetic example evidence', { exact: false })).toBeVisible()
  const arrival = page.getByRole('row', { name: /^Arrival timing/ })
  await expect(arrival).toBeVisible()
  await expect(arrival.getByRole('link')).toHaveCount(0)
})
