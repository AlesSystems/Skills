import { z } from 'zod/mini'

const identifier = z.string().check(z.regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/))
const px = z.number().check(z.nonnegative())
const ms = z.number().check(z.nonnegative())
const sample = z.object({
  id: identifier,
  file: z.string().check(z.regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*\.jpg$/i)),
  startMs: ms,
  endMs: ms,
  startPx: px,
  endPx: px,
})
const arrival = z.object({
  direction: z.enum(['forward', 'reverse']),
  input: z.object({ kind: z.literal('instant'), targetPx: px, beforePx: px, requestedMs: ms, deliveredMs: z.optional(ms) }),
  samples: z.tuple([sample, sample]),
})
const manifest = z.object({
  version: z.literal(1),
  id: identifier,
  title: z.string().check(z.minLength(1)),
  source: z.url(),
  capturedAt: z.iso.datetime(),
  browser: z.string(),
  clock: z.literal('page-performance-now-ms'),
  inputConvention: z.literal('pre-command-absolute-css-px'),
  viewport: z.object({ width: px, height: px }),
  rangePx: px.check(z.positive()),
  offsetPx: px,
  arrivals: z.tuple([arrival, arrival]),
})

export type Recording = z.infer<typeof manifest>
export type Arrival = z.infer<typeof arrival>

export function readRecording(contents: string): Recording {
  const unknown: unknown = JSON.parse(contents)
  const result = manifest.safeParse(unknown)
  if (!result.success) throw new Error('Choose a valid version 1 Room recording manifest.')
  const recording = result.data
  const { arrivals, rangePx, offsetPx } = recording
  if (offsetPx > rangePx || arrivals[0].direction === arrivals[1].direction) {
    throw new Error('The recording needs opposite arrivals at a shared scroll offset.')
  }
  const ids = new Set<string>()
  const files = new Set<string>()
  for (const { direction, input, samples } of arrivals) {
    const forward = input.beforePx < offsetPx
    if (input.beforePx > rangePx || input.beforePx === offsetPx || input.targetPx !== offsetPx
      || forward !== (direction === 'forward')) {
      throw new Error('The input must match the direction and target of its arrival.')
    }
    if (input.deliveredMs !== undefined
      && (input.deliveredMs < input.requestedMs || input.deliveredMs > samples[0].startMs)) {
      throw new Error('Delivery time must fall between the input request and the first matching sample.')
    }
    let previousMs = input.requestedMs
    for (const frame of samples) {
      if (ids.has(frame.id) || files.has(frame.file)) {
        throw new Error('Sample IDs and media names must be unique.')
      }
      ids.add(frame.id)
      files.add(frame.file)
      if (frame.startMs < previousMs || frame.endMs < frame.startMs
        || frame.startPx !== offsetPx || frame.endPx !== offsetPx) {
        throw new Error('Capture windows must occur in order at the matched offset.')
      }
      previousMs = frame.endMs
    }
  }
  return recording
}

export function alignArrival({ input, samples }: Arrival) {
  return {
    signedInputPx: input.targetPx - input.beforePx,
    inputMs: input.requestedMs,
    deliveredMs: input.deliveredMs,
    earliestArrivalMs: input.deliveredMs ?? input.requestedMs,
    observedBeforePx: input.beforePx,
    observedArrivalPx: samples[0].startPx,
    firstMatchMs: samples[0].startMs,
    frames: samples.map(sample => ({
      ...sample,
      relativeStartMs: sample.startMs - input.requestedMs,
      relativeEndMs: sample.endMs - input.requestedMs,
    })),
  }
}
