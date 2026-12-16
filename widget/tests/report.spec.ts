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
    expect(requests).toEqual([])
  })
}
