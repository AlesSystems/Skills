import { expect, test } from '@playwright/test'

test('opens the ATMOS archive with unknown native range and an explicit missing frame', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'ATMOS archive' }).click()
  await expect(page.getByRole('heading', { name: 'ATMOS', exact: true })).toBeVisible()
  await expect(page.getByText('Native range unavailable · native percentage unavailable')).toBeVisible()
  await expect(page.getByText('Frame unavailable', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('img', { name: 'idle20000', exact: true })).toBeVisible()
})
