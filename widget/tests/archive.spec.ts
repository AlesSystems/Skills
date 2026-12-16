import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'

test('opens the ATMOS archive with unknown native range and an explicit missing frame', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'ATMOS archive' }).click()
  await expect(page.getByRole('heading', { name: 'ATMOS', exact: true })).toBeVisible()
  await expect(page.getByText('Native range unavailable · native percentage unavailable')).toBeVisible()
  await expect(page.getByText('Frame unavailable', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('img', { name: 'idle20000', exact: true })).toBeVisible()
})

test('keeps Igloo clocks separate and carries manual alignment into the manifest', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Igloo archive' }).click()
  const original = JSON.parse(readFileSync('public/recordings/igloo/recording.json', 'utf8'))
  original.runs[0].customEvidence = { preserved: true }
  const raw = Buffer.from(JSON.stringify(original) + '\n\n')
  await page.getByLabel('Open recording').setInputFiles({
    name: 'recording.json', mimeType: 'application/json', buffer: raw,
  })
  await expect(page.getByText('Local archive opened')).toBeVisible()
  const originalDownload = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Recording manifest' }).click()
  expect(readFileSync((await (await originalDownload).path())!)).toEqual(raw)
  await expect(page.getByText('Clock alignment unavailable · Instrumented matched reversal', { exact: true })).toBeVisible()
  await expect(page.getByText('Camera transform unavailable', { exact: false })).toBeVisible()
  await page.getByRole('combobox', { name: 'Run', exact: true }).selectOption('igloo-map')
  await expect(page.getByText('Native range 0 CSS px · native percentage unavailable')).toBeVisible()
  await page.getByRole('combobox', { name: 'Run', exact: true }).selectOption('igloo-reversal')
  await page.getByLabel('Reference clock').selectOption('igloo-instrumented')
  await page.getByLabel('Offset (ms)').fill('-123')
  await page.getByLabel('Alignment origin').fill('Analyst compared visible reversal landmarks')
  await page.getByRole('button', { name: 'Apply manual alignment' }).click()
  await expect(page.getByText('Analyst compared visible reversal landmarks', { exact: false })).toBeVisible()
  await expect(page.getByText('73,216–73,250 ms', { exact: false })).toBeVisible()
  await page.getByRole('combobox', { name: 'Run', exact: true }).selectOption('igloo-instrumented')
  await expect(page.getByText(/Derived alignment.*123 ms.*Analyst compared/)).toBeVisible()
  await page.getByLabel('Offset (ms)').fill('123')
  await page.getByLabel('Alignment origin').fill('Analyst compared visible reversal landmarks')
  await page.getByRole('button', { name: 'Apply manual alignment' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Recording manifest' }).click()
  const saved = await download
  const stream = await saved.createReadStream()
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  const manifest = Buffer.concat(chunks)
  expect(JSON.parse(manifest.toString()).runs).toEqual(original.runs)
  expect(JSON.parse(manifest.toString()).alignments).toEqual([
    { from: 'igloo-instrumented', to: 'igloo-reversal', offsetMs: 123, origin: 'Analyst compared visible reversal landmarks' },
  ])
  const igloo = resolve('public/recordings/igloo')
  const jpegs = readdirSync(igloo).filter(file => file.endsWith('.jpg') && file !== 'replay-turn.jpg').map(name => ({ name, mimeType: 'image/jpeg', buffer: readFileSync(resolve(igloo, name)) }))
  await page.getByRole('button', { name: 'Room example' }).click()
  await page.context().setOffline(true)
  await page.getByLabel('Open recording').setInputFiles([
    { name: 'recording.json', mimeType: 'application/json', buffer: manifest },
    ...jpegs,
  ])
  await expect(page.getByText('Local archive opened')).toBeVisible()
  await expect(page.getByText('JPEG replay-turn.jpg was not selected.')).toBeVisible()
  const reportDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export offline report' }).click()
  const report = readFileSync((await (await reportDownload).path())!, 'utf8')
  expect(report).toContain('Original source logs were unavailable in this local import.')
  await expect(page.getByText('73,216–73,250 ms', { exact: false })).toBeVisible()
  const conflicting = JSON.parse(manifest.toString())
  conflicting.alignments.push({ from: 'igloo-reversal', to: 'igloo-instrumented', offsetMs: 456, origin: 'Contradictory offset' })
  await page.getByLabel('Open recording').setInputFiles({
    name: 'conflicting.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(conflicting)),
  })
  await expect(page.getByRole('alert')).toContainText('must be unique')
})

test('keeps the first retained ATMOS image in view and opens it offline beside its gaps', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  await page.getByRole('button', { name: 'ATMOS archive' }).click()
  const image = page.getByRole('img', { name: 'idle20000', exact: true })
  await expect(image).toBeInViewport({ ratio: 0.5, timeout: 1500 })
  await expect(page.getByText('Frame unavailable', { exact: true })).toHaveCount(4)
  await page.context().setOffline(true)
  const popup = page.waitForEvent('popup')
  await page.getByRole('link', { name: 'Open idle20000 evidence' }).click()
  const original = await popup
  await expect(original.locator('img')).toBeVisible()
  expect(await original.locator('img').evaluate(img => img.naturalWidth)).toBe(960)
})
