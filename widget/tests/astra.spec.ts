import { readFile } from 'node:fs/promises'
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
  expect(preview.samples[0]).not.toHaveProperty('framePng')
  await panel.getByRole('link', { name: 'jump', exact: true }).click()
  const measurements = panel.locator(':target')
  await expect(measurements).toContainText('Capture window')
  await expect(measurements).toContainText('Position')
  await expect(measurements.getByRole('link', { name: 'Open local original JPEG' }))
    .toHaveAttribute('href', (await original.getAttribute('href'))!)
  async function report() {
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export offline report' }).click()
    return readFile(await (await download).path(), 'utf8')
  }
  const html = await report()
  const interpretation = html.split('<aside>').at(-1)!.split('</aside>')[0]
  for (const value of ['Inference', 'Synthetic interpretation', 'Synthetic rationale', 'low',
    'Synthetic alternative', 'Synthetic gap', 'gpt-6.3-astra', preview.selectionId, 'href="#frame-jump"']) {
    expect(interpretation.includes(value)).toBe(true)
  }
  await panel.getByRole('button', { name: 'Close evidence session' }).click()
  expect((await report()).includes('Synthetic interpretation')).toBe(false)
})

test('rejects invalid handoffs and clears claims when the preview changes or closes', async ({ context, page }) => {
  await page.goto('/')
  const panel = page.getByRole('region', { name: 'Evidence selection' })
  await expect(panel).toBeVisible()
  const observed = page.getByRole('region', { name: 'Forward arrival' })
  const before = await observed.innerText()
  const requests: string[] = []
  page.on('request', request => {
    if (/^https?:/.test(request.url())) requests.push(request.url())
  })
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
  async function load(data: unknown, serialize = true) {
    await panel.getByLabel('Import Astra response').setInputFiles({
      name: 'response.json', mimeType: 'application/json',
      buffer: Buffer.from(serialize ? JSON.stringify(data) : String(data)),
    })
  }
  for (const [invalid, message] of [
    [{ ...response, model: 'gpt-6.3-astra ' }, 'This selection requires Astra 6.3'],
    [{ ...response, recordingRevision: 'stale' }, 'different recording revision'],
    [{ ...response, selectionId: 'stale' }, 'different evidence selection'],
    [{ ...response, claims: [{ ...response.claims[0], sampleIds: [] }] }, 'missing required fields or claim citations'],
    [{ ...response, claims: [{ ...response.claims[0], sampleIds: ['out-of-scope'] }] }, 'cites evidence outside this selection'],
  ] as const) {
    await load(invalid)
    await expect(panel.getByRole('status')).toContainText(message)
    await expect(panel.getByText('Synthetic interpretation', { exact: true })).toHaveCount(0)
  }
  await load('{', false)
  await expect(panel.getByRole('status')).toContainText('invalid JSON')
  await load({ ...response, claims: [] })
  await expect(panel.getByRole('status')).toContainText('returned no claims')
  await load(response)
  await expect(panel.getByText('Synthetic interpretation', { exact: true })).toBeVisible()
  await panel.getByRole('button', { name: 'Clear Astra response' }).click()
  await expect(panel.getByText('Synthetic interpretation', { exact: true })).toHaveCount(0)
  await load(response)
  await expect(panel.getByText('Synthetic interpretation', { exact: true })).toBeVisible()
  await panel.getByLabel('End (ms)').fill('150')
  await expect(panel.getByLabel('Import Astra response')).toHaveCount(0)
  await panel.getByRole('button', { name: 'Preview export' }).click()
  await load(response)
  await expect(panel.getByRole('status')).toContainText('different evidence selection')
  await panel.getByRole('button', { name: 'Close evidence session' }).click()
  await expect(panel.getByLabel('Import Astra response')).toHaveCount(0)
  await expect(observed).toHaveText(before, { useInnerText: true })
  expect(requests).toEqual([])
})
