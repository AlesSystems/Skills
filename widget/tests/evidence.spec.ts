import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('exports only the measurements in the previewed interval', async ({ context, page }) => {
  await page.goto('/')
  const panel = page.getByRole('region', { name: 'Evidence selection' })
  await expect(panel).toBeVisible()
  const outboundRequests: string[] = []
  page.on('request', request => {
    if (/^https?:/.test(request.url())) outboundRequests.push(request.url())
  })
  await context.setOffline(true)
  await panel.getByLabel('End (ms)').fill('150')
  await panel.getByRole('button', { name: 'Preview export' }).click()
  const json = await panel.getByRole('code').textContent()
  const download = page.waitForEvent('download')
  await panel.getByRole('link', { name: 'Save evidence file' }).click()
  const bytes = await readFile(await (await download).path())
  expect(bytes.toString()).toBe(json)
  await expect(panel.getByText(`${bytes.length} bytes`, { exact: true })).toBeVisible()
  const data = JSON.parse(bytes.toString())
  expect(data).toMatchObject({
    version: 1,
    intervalMs: { start: 0, end: 150 },
    samples: [{
      signedInputPx: 432,
      positionCssPx: 1080,
      progress: 0.25,
      captureMs: { start: 73, end: 113 },
    }],
  })
  expect(data.samples).toHaveLength(1)
  expect(outboundRequests).toEqual([])
  for (const id of [data.recordingRevision, data.selectionId, data.samples[0].id]) {
    expect(id).toMatch(/^[a-f0-9-]{36}$/)
  }
  expect(bytes.toString()).not.toMatch(/https?:|room-desktop|jump|\.jpg|framePng|sourceExcerpts/)
})

test('exports a masked frame and drops clip state when the session closes', async ({ context, page }) => {
  await page.goto('/')
  const panel = page.getByRole('region', { name: 'Evidence selection' })
  await expect(panel).toBeVisible()
  const privateMarker = 'PRIVATE_TEST_MARKER'
  const original = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 40
    const pixels = canvas.getContext('2d')!
    pixels.fillStyle = '#ff00ff'
    pixels.fillRect(0, 0, 20, 40)
    pixels.fillStyle = '#ffffff'
    pixels.fillRect(20, 0, 20, 40)
    return Array.from(atob(canvas.toDataURL('image/jpeg').split(',')[1]), c => c.charCodeAt(0))
  })
  const marker = Buffer.from(privateMarker)
  const jpeg = Buffer.concat([
    Buffer.from(original.slice(0, 2)), Buffer.from([255, 254, 0, marker.length + 2]), marker,
    Buffer.from(original.slice(2)),
  ])
  const fixture = new URL('../public/recordings/room/', import.meta.url)
  const manifest = JSON.parse(await readFile(new URL('recording.json', fixture), 'utf8'))
  manifest.source = 'https://private.example/' + privateMarker
  manifest.title = privateMarker
  manifest.arrivals[0].samples[0].id = privateMarker
  manifest.arrivals[0].samples[0].file = privateMarker + '.jpg'
  await context.setOffline(true)
  await page.getByLabel('Open recording').setInputFiles([
    { name: 'recording.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(manifest)) },
    { name: privateMarker + '.jpg', mimeType: 'image/jpeg', buffer: jpeg },
    ...await Promise.all(['jump-held.jpg', 'back.jpg', 'back-held.jpg'].map(async name => ({
      name, mimeType: 'image/jpeg', buffer: await readFile(new URL(name, fixture)),
    }))),
  ])
  await expect(page.getByRole('heading', { name: privateMarker })).toBeVisible()
  await panel.getByLabel('Start (ms)').fill('70')
  await panel.getByLabel('End (ms)').fill('150')
  await panel.getByLabel('Include frame 1').check()
  await panel.getByRole('button', { name: 'Add mask' }).click()
  await panel.getByLabel('Width (%)').fill('50')
  await panel.getByRole('button', { name: 'Preview export' }).click()
  const image = panel.getByRole('img', { name: 'Exported frame 1' })
  await expect(image).toBeVisible()
  const previewSrc = await image.getAttribute('src')
  const download = page.waitForEvent('download')
  await panel.getByRole('link', { name: 'Save evidence file' }).click()
  const bytes = await readFile(await (await download).path())
  const data = JSON.parse(bytes.toString())
  expect(bytes.toString()).not.toContain(privateMarker)
  expect(data.samples[0]).not.toHaveProperty('signedInputPx')
  expect(data.samples[0].framePng).toBe(previewSrc)
  expect(Buffer.from(previewSrc!.split(',')[1], 'base64').includes(marker)).toBe(false)
  const pixels = await image.evaluate(async (frame: HTMLImageElement) => {
    await frame.decode()
    const canvas = document.createElement('canvas')
    canvas.width = frame.naturalWidth
    canvas.height = frame.naturalHeight
    const context = canvas.getContext('2d')!
    context.drawImage(frame, 0, 0)
    return [10, 30].map(x => Array.from(context.getImageData(x, 20, 1, 1).data))
  })
  expect(pixels[0]).toEqual([0, 0, 0, 255])
  expect(pixels[1].slice(0, 3).every(value => value > 240)).toBe(true)
  const originalUrl = await page.getByRole('link', { name: 'Open ' + privateMarker + ' evidence' }).getAttribute('href')
  const originalBytes = await page.evaluate(async url => Array.from(new Uint8Array(
    await (await fetch(url!)).arrayBuffer(),
  )), originalUrl)
  expect(Buffer.from(originalBytes)).toEqual(jpeg)
  const objectUrl = await panel.getByRole('link', { name: 'Save evidence file' }).getAttribute('href')
  await panel.getByRole('button', { name: 'Close evidence session' }).click()
  await expect(panel.getByRole('link', { name: 'Save evidence file' })).toHaveCount(0)
  expect(await page.evaluate(async url => fetch(url!).then(() => true, () => false), objectUrl)).toBe(false)
  expect(await readFile(await (await download).path())).toEqual(bytes)
  await panel.getByRole('button', { name: 'Start evidence session' }).click()
  await expect(panel.getByLabel('Start (ms)')).toHaveValue('0')
  await expect(panel.getByLabel('Include frame 1')).not.toBeChecked()
  await panel.getByRole('button', { name: 'Preview export' }).click()
  const restarted = JSON.parse((await panel.getByRole('code').textContent())!)
  expect(restarted.recordingRevision).not.toBe(data.recordingRevision)
  expect(restarted.trackId).not.toBe(data.trackId)
})

test('exports a verified excerpt only after the user opts in and edits private text', async ({ context, page }) => {
  await page.goto('/')
  const panel = page.getByRole('region', { name: 'Evidence selection' })
  await expect(panel).toBeVisible()
  await context.setOffline(true)
  await panel.getByLabel('Include a verified source excerpt').check()
  const excerpt = panel.getByLabel('Source excerpt text')
  for (const blocked of [
    'progress = target; // PRIVATE_SOURCE_MARKER',
    'fetch("https://example.test/a")',
    'const file = "/Users/example/notes.txt";',
    'X-Trace-Id: abc',
    'document.cookie = "id=value";',
    'new FormData(form)',
    'const apiToken = "value";',
  ]) {
    await excerpt.fill(blocked)
    await expect(panel.getByText(/Manually redact/)).toBeVisible()
    await expect(panel.getByRole('button', { name: 'Preview export' })).toBeDisabled()
  }
  await excerpt.fill('progress = target;')
  await panel.getByRole('button', { name: 'Preview export' }).click()
  const download = page.waitForEvent('download')
  await panel.getByRole('link', { name: 'Save evidence file' }).click()
  const bytes = await readFile(await (await download).path())
  expect(bytes.toString()).toBe(await panel.getByRole('code').textContent())
  expect(bytes.toString()).not.toContain('PRIVATE_SOURCE_MARKER')
  expect(JSON.parse(bytes.toString()).sourceExcerpts).toEqual([
    { id: expect.stringMatching(/^[a-f0-9-]{36}$/), text: 'progress = target;' },
  ])
  await panel.getByLabel('Include a verified source excerpt').uncheck()
  await expect(panel.getByRole('link', { name: 'Save evidence file' })).toHaveCount(0)
  await panel.getByRole('button', { name: 'Preview export' }).click()
  expect(JSON.parse((await panel.getByRole('code').textContent())!)).not.toHaveProperty('sourceExcerpts')
})

test('keeps archive runs separate and exports only bounded timing and explicit gaps', async ({ context, page }) => {
  await page.goto('/')
  const panel = page.getByRole('region', { name: 'Evidence selection' })
  await page.getByRole('button', { name: 'Igloo archive' }).click()
  const run = panel.getByRole('combobox', { name: 'Evidence run' })
  await run.selectOption({ label: 'Instrumented matched reversal' })
  await panel.getByLabel('End (ms)').fill('35')
  await panel.getByRole('button', { name: 'Preview export' }).click()
  const code = panel.getByRole('code')
  const json = (await code.textContent())!
  expect(JSON.parse(json)).toMatchObject({
    intervalMs: { start: 0, end: 35 },
    inputs: [{ timeMs: 0, signedInputPx: -573.3333129882812 }],
    samples: [{ captureMs: { start: 1, end: 26 }, positionCssPx: 0 }],
  })
  expect(JSON.parse(json).samples).toHaveLength(1)
  expect(json).not.toMatch(/igloo|instrumented|37542|down0|virtual/i)
  await run.selectOption({ label: 'Unmodified journey map' })
  await expect(panel.getByText('This run has no timed capture windows.')).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Preview export' })).toBeDisabled()
  await expect(panel.getByRole('link', { name: 'Save evidence file' })).toHaveCount(0)

  await page.getByRole('button', { name: 'ATMOS archive' }).click()
  await expect(run).toHaveValue('0')
  await context.setOffline(true)
  await panel.getByLabel('Start (ms)').fill('1')
  await panel.getByLabel('End (ms)').fill('50')
  await panel.getByRole('button', { name: 'Preview export' }).click()
  const gap = JSON.parse((await code.textContent())!)
  expect(gap.samples).toEqual([
    { id: expect.stringMatching(/^[a-f0-9-]{36}$/), captureMs: { start: 2, end: 40 }, positionCssPx: 0, missingFrame: true },
  ])
  expect(gap.inputs).toEqual([])
  expect(gap.recordingRevision).not.toBe(JSON.parse(json).recordingRevision)
  expect(gap.trackId).toMatch(/^[a-f0-9-]{36}$/)
  expect(gap.trackId).not.toBe(JSON.parse(json).trackId)
  await expect(panel.getByLabel('Include frame 1')).toHaveCount(0)

  const atmos = new URL('../public/recordings/atmos/recording.json', import.meta.url)
  await page.getByLabel('Open recording').setInputFiles({
    name: 'recording.json', mimeType: 'application/json', buffer: await readFile(atmos),
  })
  await expect(page.getByText('Local archive opened')).toBeVisible()
  await panel.getByLabel('Start (ms)').fill('20000')
  await panel.getByLabel('End (ms)').fill('20050')
  await panel.getByRole('button', { name: 'Preview export' }).click()
  expect(JSON.parse((await code.textContent())!).samples[0]).toMatchObject({
    captureMs: { start: 20001, end: 20028 },
    missingFrame: true,
  })
})
