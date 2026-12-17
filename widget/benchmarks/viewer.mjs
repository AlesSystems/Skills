import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import os from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { makeFixture } from './fixture.mjs'

const viewport = { width: 1440, height: 900 }
const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })
const signed = value => (value >= 0 ? '+' : '−') + format.format(Math.abs(value))
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const summarize = samples => {
  const sorted = [...samples].sort((a, b) => a - b)
  return { median: sorted[Math.floor(sorted.length / 2)], p95: sorted[Math.ceil(sorted.length * .95) - 1], worst: sorted.at(-1), samples }
}

const cases = [
  ['Room', 'public/recordings/room'],
  ['ATMOS', 'public/recordings/atmos', 'ATMOS archive'],
  ['Igloo', 'public/recordings/igloo', 'Igloo archive'],
  ['Tide Court', process.env.JOURNEY_TIDE_RECORDING ?? '../docs/validation/tide-dusk/desktop-normal'],
  ['Stress', null],
].filter(([name]) => !process.argv[2] || name === process.argv[2])
assert.ok(cases.length, 'Choose Room, ATMOS, Igloo, Tide Court, or Stress')

function runsOf(manifest) {
  if (manifest.version === 2) return manifest.runs
  return [{ frames: manifest.arrivals.flatMap(({ input, samples }) => samples.map(sample => ({
    ...sample, window: [sample.startMs, sample.endMs], nativePx: sample.startPx,
    inputLabel: `Instant request at ${format.format(input.requestedMs)} ms · ${signed(input.targetPx - input.beforePx)} CSS px`,
  }))) }]
}

// Verify a decoded JPEG and the capture's timing, native scroll and delivered
// input together in the visible UI, then allow a rendering opportunity.
async function rendered(page, frame) {
  const range = `${format.format(frame.window[0])}–${format.format(frame.window[1])} ms`
  const native = frame.nativePx === undefined ? 'Unavailable' : `${format.format(frame.nativePx)} CSS px`
  return page.evaluate(async ({ id, range, native, input }) => {
    const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve))
    const deadline = performance.now() + 8000
    const synchronized = () => {
      const replay = document.querySelector('.replay')
      const image = replay?.querySelector('img')
      if (!image || image.alt !== id) return
      const values = [...replay.querySelectorAll('dd')].map(dd => dd.textContent)
      if (values[0] !== range || values[1] !== native || values[2] !== input) return
      return { replay, image }
    }
    while (performance.now() < deadline) {
      await nextFrame()
      const current = synchronized()
      if (!current) continue
      const { replay, image } = current
      const src = image.currentSrc
      if (!src || !image.complete || !image.naturalWidth) continue
      try {
        await image.decode()
      } catch {
        continue
      }
      await nextFrame()
      await nextFrame()
      const { top } = image.getBoundingClientRect()
      const { bottom } = replay.querySelector('dl').getBoundingClientRect()
      if (synchronized()?.image === image && image.currentSrc === src
        && image.naturalWidth && top >= 0 && bottom <= innerHeight) {
        return { ts: performance.now(), width: image.naturalWidth, height: image.naturalHeight, src }
      }
    }
    throw new Error(`Timed out waiting for synchronized capture ${id}`)
  }, { id: frame.id, range, native, input: frame.inputLabel ?? 'Unavailable' })
}

async function verifyJpeg(page, displayed, expected) {
  const digest = await page.evaluate(async src => {
    const response = await fetch(src, { cache: 'force-cache' })
    if (!response.ok) throw new Error(`Displayed JPEG unavailable (${response.status})`)
    const digest = await crypto.subtle.digest('SHA-256', await response.arrayBuffer())
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
  }, displayed.src)
  assert.equal(digest, hash(expected), 'Displayed JPEG differs from the synchronized capture')
}

function elapsed(end, start, action) {
  assert.ok(Number.isFinite(start) && Number.isFinite(end) && end >= start, `Invalid ${action} timing`)
  return end - start
}

async function measure(browser, base, [name, directory, button], fixture, paddingBytes) {
  directory = resolve(directory ?? fixture)
  const manifestBytes = await readFile(join(directory, 'recording.json'))
  const manifest = JSON.parse(manifestBytes)
  const runs = runsOf(manifest)
  const jpgs = (await readdir(directory)).filter(file => file.endsWith('.jpg'))
  const files = ['recording.json', ...jpgs].map(file => join(directory, file))
  const originals = new Map(await Promise.all(jpgs.map(async file => [file, await readFile(join(directory, file))])))
  const expectedHashes = runs.flatMap(run => run.frames.filter(frame => originals.has(frame.file))
    .map(frame => hash(originals.get(frame.file)))).sort()
  const open = [], seek = [], exportReady = [], exportComplete = [], saveByBrowser = []
  const dimensions = new Set()
  const jpegSizes = [...originals.values()].map(jpeg => jpeg.length)
  const seeksByRun = {}
  for (let trial = 0; trial < 5; trial++) {
    const context = await browser.newContext({ viewport, acceptDownloads: true })
    try {
      const page = await context.newPage()
      // Only observe real browser events. The application handles the picker,
      // buttons, range control and download without a testing API.
      await page.addInitScript(() => {
        document.addEventListener('change', event => {
          if (event.target.matches('header input[type=file]')) window.openStarted = performance.now()
        }, true)
        document.addEventListener('input', event => {
          if (event.target.matches('.replay input[type=range]')) window.seekStarted = performance.now()
        }, true)
        document.addEventListener('click', event => {
          if (event.target.closest('button')?.textContent === 'Export offline report') {
            const button = event.target.closest('button')
            window.exportStarted = performance.now()
            window.exportReady = undefined
            const observer = new MutationObserver(() => {
              if (button.textContent !== 'Export offline report' || button.disabled) return
              window.exportReady = performance.now()
              observer.disconnect()
            })
            observer.observe(button, { attributes: true, childList: true, subtree: true, characterData: true })
          }
          if (['ATMOS archive', 'Igloo archive'].includes(event.target.closest('button')?.textContent)) {
            window.openStarted = performance.now()
          }
        }, true)
      })
      await page.goto(base, { waitUntil: 'commit' })
      if (button || (name !== 'Room')) {
        await page.getByRole('heading', { name: 'Room reversal', exact: true }).waitFor()
        if (button) await page.getByRole('button', { name: button, exact: true }).click()
        else {
          await context.setOffline(true)
          await page.getByLabel('Open recording').setInputFiles(files)
        }
      }
      await page.getByRole('heading', { name: manifest.title, exact: true }).waitFor()
      await context.setOffline(true)
      const replay = page.getByRole('region', { name: 'Synchronized replay' })
      await replay.scrollIntoViewIfNeeded()
      for (const [runNumber, run] of runs.entries()) {
        const ordered = run.frames.filter(frame => frame.window).sort((a, b) => a.window[0] - b.window[0])
        if (!ordered.some(frame => originals.has(frame.file))) continue
        if (runNumber) await page.getByRole('combobox', { name: 'Run', exact: true }).selectOption(run.id)
        const samples = ordered.map(frame => {
          const prior = run.input?.filter(event => event.ms <= frame.window[0]).sort((a, b) => b.ms - a.ms)[0]
          return { ...frame, inputLabel: frame.inputLabel ?? (prior
            ? `Wheel at ${format.format(prior.ms)} ms · ${signed(prior.deltaPx)} CSS px` : undefined) }
        })
        const slider = replay.getByRole('slider', { name: 'Capture sample' })
        // Show the slider, JPEG and its synchronized evidence together.
        await slider.evaluate(element => element.scrollIntoView({ block: 'start' }))
        let previous = 0
        if (!runNumber) {
          const firstIndex = samples.findIndex(frame => originals.has(frame.file))
          if (firstIndex !== 0) {
            await slider.fill(String(firstIndex))
            previous = firstIndex
          }
          const first = await rendered(page, samples[previous])
          dimensions.add(`${first.width}×${first.height}`)
          const started = name === 'Room' ? 0 : await page.evaluate(() => window.openStarted)
          const latency = elapsed(first.ts, started, 'open')
          await verifyJpeg(page, first, originals.get(samples[previous].file))
          open.push(latency)
        }
        const retained = samples.flatMap((frame, index) => originals.has(frame.file) ? [index] : [])
        assert.ok(retained.length >= 2)
        const iterations = name === 'Igloo' ? 10 : 20
        for (let i = 0; i < iterations; i++) {
          const start = ((trial * iterations + i) * 37) % retained.length
          const index = retained[start] === previous ? retained[(start + 1) % retained.length] : retained[start]
          await page.evaluate(() => { window.seekStarted = undefined })
          await slider.fill(String(index))
          const result = await rendered(page, samples[index])
          dimensions.add(`${result.width}×${result.height}`)
          const latency = elapsed(result.ts, await page.evaluate(() => window.seekStarted), 'seek')
          await verifyJpeg(page, result, originals.get(samples[index].file))
          seek.push(latency)
          const runSamples = seeksByRun[run.id ?? 'room-page'] ??= []
          runSamples.push(latency)
          previous = index
        }
      }
      const buttonExport = page.getByRole('button', { name: 'Export offline report' })
      await buttonExport.scrollIntoViewIfNeeded()
      await page.evaluate(() => {
        window.exportStarted = undefined
        window.exportReady = undefined
      })
      const before = performance.now()
      const [download] = await Promise.all([page.waitForEvent('download'), buttonExport.click()])
      const path = await download.path()
      const complete = performance.now() - before
      const [ended, started] = await page.evaluate(() => [window.exportReady, window.exportStarted])
      const ready = elapsed(ended, started, 'export')
      exportReady.push(ready)
      exportComplete.push(complete)
      saveByBrowser.push(complete - ready)
      const html = await readFile(path, 'utf8')
      for (const id of ['camera', 'scroll', 'environment', 'interface', 'architecture', 'performance']) {
        assert.ok(html.includes(`<section id="${id}">`), `Missing ${id} report section`)
      }
      assert.deepEqual([...html.matchAll(/src="data:image\/jpeg;base64,([^"]+)"/g)]
        .map(match => hash(Buffer.from(match[1], 'base64'))).sort(), expectedHashes)
      console.error(`${name} trial ${trial + 1}: ${open.at(-1).toFixed(0)} ms open, ${ready.toFixed(0)} ms export generation`)
    } finally {
      await context.close()
    }
  }
  assert.equal(open.length, 5)
  assert.equal(exportComplete.length, 5)
  assert.ok(seek.length >= 100)
  assert.ok([...open, ...seek, ...exportComplete].every(value => Number.isFinite(value) && value >= 0))
  const openMetrics = summarize(open), seekMetrics = summarize(seek), exportMetrics = summarize(exportComplete)
  return {
    id: manifest.id, manifestSha256: hash(manifestBytes), dimensions: [...dimensions], jpegCount: originals.size,
    bytes: manifestBytes.length + [...originals.values()].reduce((sum, jpeg) => sum + jpeg.length, 0),
    jpegBytes: { minimum: Math.min(...jpegSizes), maximum: Math.max(...jpegSizes) },
    timedInputEvents: manifest.version === 1 ? manifest.arrivals.length : runs.reduce((count, run) => count + run.input.length, 0),
    ...(name === 'Stress' ? { paddingBytes } : {}),
    open: openMetrics, seek: seekMetrics,
    budgetMisses: {
      openMedian: openMetrics.median > 2000, seekP95: seekMetrics.p95 > 100, exportMedian: exportMetrics.median > 3000,
      openSamplesOver2000: open.filter(value => value > 2000).length,
      seekSamplesOver100: seek.filter(value => value > 100).length,
      exportSamplesOver3000: exportComplete.filter(value => value > 3000).length,
    },
    seeksByRun: Object.fromEntries(Object.entries(seeksByRun).map(([id, samples]) => [id, summarize(samples)])),
    exportReady: summarize(exportReady), exportComplete: exportMetrics, browserDownloadAndAutomation: summarize(saveByBrowser),
  }
}

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chrome' })
const scratch = await mkdtemp(join(os.tmpdir(), 'journey-benchmark-'))
try {
  const fixture = join(scratch, 'stress')
  const { paddingBytes } = cases.some(([name]) => name === 'Stress') ? await makeFixture(browser, fixture) : {}
  const results = {}
  for (const entry of cases) results[entry[0]] = await measure(browser, server.resolvedUrls.local[0], entry, fixture, paddingBytes)
  console.log(JSON.stringify({
    browser: browser.version(), os: os.version(), cpu: os.cpus()[0].model, memoryBytes: os.totalmem(),
    node: process.version, viewport, results,
  }, null, 2))
} finally {
  await browser.close()
  await server.close()
  await rm(scratch, { recursive: true, force: true })
}
