import { z } from 'zod/mini'

const id = z.string().check(z.regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/))
const label = z.string().check(z.minLength(1))
const time = z.number().check(z.nonnegative())
const window = z.tuple([time, time])
const clock = z.object({ id, origin: label, source: label })
const frame = z.object({
  id,
  file: z.optional(z.string().check(z.regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*\.jpg$/i))),
  gap: z.optional(label),
  window: z.optional(window),
  nativePx: z.optional(z.number()),
  endPx: z.optional(z.number()),
  delayMs: z.optional(time),
  invitation: z.optional(z.boolean()),
  virtual: z.optional(z.object({
    position: z.tuple([z.number(), z.number()]),
    target: z.tuple([z.number(), z.number()]),
    autoCenter: z.tuple([z.boolean(), z.boolean()]),
    source: label,
  })),
  estimates: z.optional(z.object({ description: label, source: label })),
})
const run = z.object({
  id,
  title: label,
  instrumented: z.boolean(),
  source: label,
  clock,
  nativeRangePx: z.optional(time),
  revision: z.optional(label),
  viewport: z.optional(z.object({ width: time, height: time })),
  scroll: z.optional(z.array(z.object({ ms: time, px: time }))),
  travel: z.optional(z.array(z.object({ fromPx: time, toPx: time, observedMs: time, requestedMs: time }))),
  poses: z.optional(z.array(z.object({
    ms: time, progress: z.number(),
    world: z.optional(z.array(z.number())),
    projection: z.optional(z.array(z.number())),
    lampIntensity: z.optional(z.number()),
    skyMix: z.optional(z.number()),
  }))),
  input: z.array(z.object({ ms: time, deltaPx: z.number() })),
  frames: z.array(frame).check(z.minLength(1)),
  notes: label,
})
const alignment = z.object({ from: id, to: id, offsetMs: z.number(), origin: label })
const archive = z.object({
  version: z.literal(2),
  id,
  title: label,
  source: z.url(),
  runs: z.array(run).check(z.minLength(1)),
  alignments: z.array(alignment),
})

export type ArchiveRecording = z.infer<typeof archive>
export type ArchiveRun = z.infer<typeof run>
export type ArchiveAlignment = z.infer<typeof alignment>

export function hasTimestamps(run: ArchiveRun) {
  return run.input.length > 0 || run.frames.some(frame => frame.window)
}

export function sameClockPair(alignment: ArchiveAlignment, from: string, to: string) {
  return (alignment.from === from && alignment.to === to) || (alignment.from === to && alignment.to === from)
}

export function alignmentsForClock(alignments: ArchiveAlignment[], clock: string) {
  const references = new Map<string, ArchiveAlignment & { derived: boolean }>()
  for (const entry of alignments) {
    if (entry.from === clock && !references.has(entry.to)) {
      references.set(entry.to, { ...entry, derived: false })
    } else if (entry.to === clock && !references.has(entry.from)) {
      references.set(entry.from, { ...entry, from: clock, to: entry.from, offsetMs: -entry.offsetMs, derived: true })
    }
  }
  return [...references.values()]
}

export function readArchive(value: unknown): ArchiveRecording {
  const result = archive.safeParse(value)
  if (!result.success) throw new Error('Choose a valid version 2 journey archive.')
  const recording = result.data
  const runIds = new Set<string>()
  const clocks = new Set<string>()
  const timedClocks = new Set<string>()
  const frames = new Set<string>()
  for (const run of recording.runs) {
    if (runIds.has(run.id) || clocks.has(run.clock.id)) {
      throw new Error('Archive run and clock IDs must be unique.')
    }
    runIds.add(run.id)
    clocks.add(run.clock.id)
    if (hasTimestamps(run)) timedClocks.add(run.clock.id)
    for (const frame of run.frames) {
      if (frames.has(frame.id) || Boolean(frame.file) === Boolean(frame.gap) || (frame.window && frame.window[1] < frame.window[0])) {
        throw new Error('Each archive sample needs a unique ID, a capture window and either a JPEG or a gap.')
      }
      frames.add(frame.id)
    }
  }
  const pairs = new Set<string>()
  for (const { from, to } of recording.alignments) {
    const pair = [from, to].sort().join(':')
    if (from === to || !timedClocks.has(from) || !timedClocks.has(to)) {
      throw new Error('Manual alignment must identify two distinct timestamped archive clocks.')
    }
    if (pairs.has(pair)) throw new Error('Manual alignment must be unique for each pair of archive clocks.')
    pairs.add(pair)
  }
  return recording
}
