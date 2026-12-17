import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'

for (const [variant, verdicts, camera] of [
  ['normal', ['Pass', 'Pass', 'Pass'], 'Pass'],
  ['persistent', ['Fail', 'Fail', 'Fail'], 'Pass'],
  ['truncated', ['Pass', 'Unknown', 'Unknown'], 'Unknown'],
  ['plain', ['Pass', 'Pass', 'Pass'], 'Unknown'],
] as const) {
  test(`compares manual and imported rules on the offline Tide Court ${variant} archive`, async ({ page }) => {
    const folder = resolve('../docs/validation/tide-dusk', `desktop-${variant}`)
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Validation', exact: true })).toBeVisible()
    await page.context().setOffline(true)
    await page.getByLabel('Open recording').setInputFiles(readdirSync(folder).map(name => resolve(folder, name)))
    await expect(page.getByText('Local archive opened')).toBeVisible()
    const validation = page.getByRole('region', { name: 'Return validation' })
    await validation.getByRole('button', { name: 'Validation', exact: true }).click()
    await validation.getByLabel('Section', { exact: true }).fill('Dusk')
    await validation.getByLabel('Direction revision', { exact: true }).fill('tide-court-v2')
    await validation.getByLabel('Control', { exact: true }).fill('Arrange a visit')
    await validation.getByLabel('Visible at or above (CSS px)').fill('5800')
    await validation.getByRole('button', { name: 'Apply rule' }).click()
    const outcomes = validation.locator('tbody tr td:last-child')
    await expect(outcomes).toHaveText([...verdicts])
    await expect(validation.getByText(`Dusk camera lock · ${camera}`, { exact: true })).toBeVisible()

    await validation.getByLabel('Acceptance checklist').setInputFiles(resolve('../docs/examples/tide-court/dusk-checklist.json'))
    await expect(validation.getByText('Imported checklist', { exact: true })).toBeVisible()
    await expect(outcomes).toHaveText([...verdicts])

    const pending = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export offline report' }).click()
    const html = readFileSync((await (await pending).path())!, 'utf8')
    const report = await page.context().newPage()
    await report.setContent(html)
    const result = report.getByRole('table').filter({ hasText: 'Verdict' })
    await expect(result.locator('tbody tr td:last-child')).toHaveText(verdicts.map(v => v.toLowerCase()))
    await expect(report.getByText(`Dusk camera lock · ${camera}`, { exact: true })).toBeVisible()
    await expect(report.getByText(/Imported checklist.*tide-court-v2/)).toBeVisible()
  })
}
