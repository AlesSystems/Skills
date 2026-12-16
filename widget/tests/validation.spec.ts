import { expect, test } from '@playwright/test'

test('reviews synthetic returns and preserves the opened recording in exploration', async ({ page }) => {
  await page.goto('/')
  const title = page.getByRole('heading', { name: 'Room reversal' })
  await expect(title).toBeVisible()
  await page.getByRole('button', { name: 'Validation', exact: true }).click()
  const check = page.getByRole('region', { name: 'Return validation' })
  await check.getByLabel('Evidence source').selectOption('lingering')
  await expect(check.getByRole('cell', { name: 'Fail', exact: true })).toHaveCount(3)
  await check.getByLabel('Evidence source').selectOption('corrected')
  await expect(check.getByRole('cell', { name: 'Pass', exact: true })).toHaveCount(3)
  await check.getByLabel('Evidence source').selectOption('truncated')
  await expect(check.getByRole('row', { name: /Arrival.*Pass/ })).toHaveCount(1)
  await expect(check.getByRole('cell', { name: 'Unknown', exact: true })).toHaveCount(2)
  await check.getByRole('button', { name: 'Exploration', exact: true }).click()
  await expect(check.getByRole('columnheader', { name: 'Verdict' })).toHaveCount(0)
  await expect(title).toBeVisible()
})
