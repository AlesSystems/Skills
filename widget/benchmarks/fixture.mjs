import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const frameCount = 250
const eventCount = 10000
const recordingBytes = 50 * 1024 * 1024

// JPEG application segments let the fixture hit exactly 50 MiB, including the
// manifest, while preserving the separately encoded pixels of each frame.
function padJpeg(jpeg, size) {
  const segments = []
  let remainder = size - jpeg.length
  assert.ok(remainder >= 4, 'JPEG must leave room for an application segment')
  while (remainder) {
    const length = Math.min(65537, remainder > 65537 && remainder < 65541 ? remainder - 4 : remainder)
    const segment = Buffer.alloc(length)
    segment.writeUInt16BE(0xffef)
    segment.writeUInt16BE(length - 2, 2)
    segments.push(segment)
    remainder -= length
  }
  return Buffer.concat([jpeg.subarray(0, 2), ...segments, jpeg.subarray(2)])
}

export async function makeFixture(browser, directory) {
  const frames = Array.from({ length: frameCount }, (_, index) => {
    const id = `stress-${index}`
    return { id, file: `${id}.jpg`, window: [index * 40 + 39, index * 40 + 39], nativePx: index * 4 }
  })
  const archive = {
    version: 2, id: 'stress-50mib', title: '50 MiB synthetic load', source: 'https://example.invalid/',
    alignments: [],
    runs: [{
      id: 'stress', title: 'Synthetic load', instrumented: false, source: 'Deterministic benchmark fixture',
      clock: { id: 'stress-clock', origin: 'Fixture start', source: 'Generated millisecond clock' },
      input: Array.from({ length: eventCount }, (_, ms) => ({ ms, deltaPx: ms % 101 - 50 })),
      nativeRangePx: 1000, frames, notes: 'Distinct seeded JPEGs and deterministic timed wheel events.',
    }],
  }
  const manifest = JSON.stringify(archive)
  const mediaBytes = recordingBytes - Buffer.byteLength(manifest)
  await mkdir(directory)
  await writeFile(join(directory, 'recording.json'), manifest)
  let padding = 0
  const page = await browser.newPage()
  try {
    for (const [index, frame] of frames.entries()) {
      const size = Math.floor(mediaBytes / frameCount) + Number(index < mediaBytes % frameCount)
      const encoded = await page.evaluate(({ index, size }) => {
        const canvas = document.createElement('canvas')
        canvas.width = 800
        canvas.height = 450
        const context = canvas.getContext('2d')
        const image = context.createImageData(canvas.width, canvas.height)
        let seed = index + 1
        for (let i = 0; i < image.data.length; i += 4) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          image.data[i] = seed >>> 24
          image.data[i + 1] = (seed >>> 16) & 255
          image.data[i + 2] = (seed >>> 8) & 255
          image.data[i + 3] = 255
        }
        context.putImageData(image, 0, 0)
        for (let quality = 87; quality >= 10; quality--) {
          const base64 = canvas.toDataURL('image/jpeg', quality / 100).split(',')[1]
          if (atob(base64).length <= size - 4) return base64
        }
        throw new Error('Could not encode a stress JPEG within its byte allocation')
      }, { index, size })
      const jpeg = Buffer.from(encoded, 'base64')
      padding += size - jpeg.length
      await writeFile(join(directory, frame.file), padJpeg(jpeg, size))
    }
  } finally {
    await page.close()
  }
  return { paddingBytes: padding }
}
