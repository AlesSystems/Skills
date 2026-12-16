import { expect, test } from '@playwright/test'

test('imports an Astra response offline and links the cited original', async ({ context, page }) => {
  await page.goto('/')
  const panel = page.getByRole('region', { name: 'Evidence selection' })
  await expect(panel).toBeVisible()
  await context.setOffline(true)
  await panel.getByRole('button', { name: 'Preview export' }).click()
  const preview = JSON.parse((await panel.getByRole('code').textContent())!)
  const response = {
    recordingRevision: preview.recordingRevision,
    selectionId: preview.selectionId,
    model: 'gpt-6.3-astra',
    claims: [{
      statement: 'Synthetic interpretation',
      sampleIds: [preview.samples[0].id],
      rationale: 'Synthetic rationale',
      confidence: 'low',
      competingExplanation: 'Synthetic alternative',
      missingEvidence: 'Synthetic gap',
    }],
  }
  await panel.getByLabel('Import Astra response').setInputFiles({
    name: 'response.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(response)),
  })
  for (const text of ['Synthetic interpretation', 'Synthetic rationale', 'low', 'Synthetic alternative', 'Synthetic gap']) {
    await expect(panel.getByText(text, { exact: true })).toBeVisible()
  }
  const original = page.getByRole('link', { name: 'Open jump evidence', exact: true }).first()
  await expect(panel.getByRole('link', { name: 'jump', exact: true })).toHaveAttribute('href', (await original.getAttribute('href'))!)
})
