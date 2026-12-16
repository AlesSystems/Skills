import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const checklist = () => readFileSync('../docs/examples/studio-return/acceptance.json')

test('imports the fictional direction check and reproduces the manual verdicts', async ({ page }) => {
  await page.goto('/')
  const panel = page.getByRole('region', { name: 'Return validation' })
  await panel.getByRole('button', { name: 'Validation', exact: true }).click()
  await panel.getByLabel('Evidence source').selectOption('lingering')
  await panel.getByRole('button', { name: 'Apply rule' }).click()
  await expect(panel.getByText('Manual rule', { exact: true })).toBeVisible()
  await expect(panel.getByRole('cell', { name: 'Fail', exact: true })).toHaveCount(3)
  await panel.getByLabel('Acceptance checklist').setInputFiles({
    name: 'acceptance.json', mimeType: 'application/json', buffer: checklist(),
  })
  await expect(panel.getByText('Imported checklist', { exact: true })).toBeVisible()
  await expect(panel.getByRole('cell', { name: 'Fail', exact: true })).toHaveCount(3)
  await panel.getByLabel('Evidence source').selectOption('corrected')
  await expect(panel.getByRole('cell', { name: 'Pass', exact: true })).toHaveCount(3)
  await panel.getByLabel('Evidence source').selectOption('truncated')
  await expect(panel.getByRole('cell', { name: 'Unknown', exact: true })).toHaveCount(2)
  await panel.getByLabel('Evidence source').selectOption('recording')
  await expect(panel.getByRole('columnheader', { name: 'Verdict' })).toHaveCount(0)
  await panel.getByLabel('Evidence source').selectOption('lingering')
  await panel.getByLabel('Current direction revision').fill('v2')
  await expect(panel.getByText(/Checklist is stale/)).toBeVisible()
  await expect(panel.getByRole('columnheader', { name: 'Verdict' })).toHaveCount(0)
  await panel.getByLabel('Current direction revision').fill('studio-example-v1')
  await panel.getByLabel('Current section').fill('Elsewhere')
  await expect(panel.getByText(/different section/)).toBeVisible()
  await expect(panel.getByRole('columnheader', { name: 'Verdict' })).toHaveCount(0)
  const incompatible = { ...JSON.parse(checklist().toString()), version: 2 }
  await panel.getByLabel('Acceptance checklist').setInputFiles({
    name: 'acceptance.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(incompatible)),
  })
  await expect(panel.getByText(/Unsupported checklist version/)).toBeVisible()
  await expect(panel.getByRole('columnheader', { name: 'Verdict' })).toHaveCount(0)
})

test('requires recording context and fresh observations after the imported context changes', async ({ page }) => {
  await page.goto('/')
  const panel = page.getByRole('region', { name: 'Return validation' })
  await panel.getByRole('button', { name: 'Validation', exact: true }).click()
  const recordingChecklist = JSON.parse(checklist().toString())
  recordingChecklist.directionRevision = 'room-review-v3'
  recordingChecklist.checks[0].preconditions += '  \n'
  recordingChecklist.checks[0].action += '  \n'
  recordingChecklist.checks[0].section = 'Room'
  recordingChecklist.checks[0].expected = {
    type: 'visibility-at-or-above', control: 'Visit', thresholdPx: 1200,
  }
  await panel.getByLabel('Acceptance checklist').setInputFiles({
    name: 'acceptance.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(recordingChecklist)),
  })
  await expect(panel.getByRole('columnheader', { name: 'Verdict' })).toHaveCount(0)
  await panel.getByLabel('Current section').fill('Room')
  await panel.getByLabel('Current direction revision').fill('room-review-v3')
  await panel.getByLabel('Forward visibility').selectOption('hidden')
  await panel.getByLabel('Return visibility').selectOption('visible')
  await expect(panel.getByRole('row', { name: /First matching capture.*Fail/ })).toHaveCount(1)
  await panel.getByLabel('Current direction revision').fill('room-review-v4')
  await expect(panel.getByRole('columnheader', { name: 'Verdict' })).toHaveCount(0)
  await panel.getByLabel('Current direction revision').fill('room-review-v3')
  await expect(panel.getByRole('cell', { name: 'Unknown', exact: true })).toHaveCount(3)
  await panel.getByRole('button', { name: 'Use manual rule' }).click()
  await expect(panel.getByRole('button', { name: 'Apply rule' })).toBeVisible()
})
