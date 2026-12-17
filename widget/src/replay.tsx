import { useState } from 'react'
import { formatNumber } from './format'
import type { ArchiveAlignment, ArchiveRun } from './archive-recording'
import type { OpenRecording } from './local'

const ms = (value: number) => `${formatNumber(value)} ms`
const windowLabel = ([start, end]: [number, number]) => `${formatNumber(start)}–${ms(end)}`
const signed = (value: number) => `${value >= 0 ? '+' : '−'}${formatNumber(Math.abs(value))}`

type Capture = {
  id: string
  window: [number, number]
  scroll?: string
  input?: string
  gap?: string
}

function Replay({ captures, media, clock, alignments = [] }: {
  captures: Capture[]
  media: ReadonlyMap<string, string>
  clock: string
  alignments?: ArchiveAlignment[]
}) {
  const [index, setIndex] = useState(0)
  const capture = captures[index]
  if (!capture) return <p>Timestamped frames unavailable for replay.</p>
  const image = media.get(capture.id)

  return <section className="replay" aria-labelledby="replay-heading">
    <h2 id="replay-heading">Synchronized replay</h2>
    <label>Capture sample <input type="range" min="0" max={captures.length - 1} value={index}
      disabled={captures.length < 2}
      aria-valuetext={`${capture.id}, ${windowLabel(capture.window)}`}
      onChange={event => setIndex(event.currentTarget.valueAsNumber)} /></label>
    <p>{clock} · Sample {index + 1} of {captures.length}</p>
    <figure>
      {image ? <div className="photo"><img src={image} alt={capture.id} /></div>
        : <p>{capture.gap ?? 'Frame image unavailable'}</p>}
      <figcaption>
        <strong>{capture.id}</strong>
        <dl>
          <div><dt>Capture window</dt><dd>{windowLabel(capture.window)}</dd></div>
          <div><dt>Native position</dt><dd>{capture.scroll ?? 'Unavailable'}</dd></div>
          <div><dt>Latest observed input at capture start</dt><dd>{capture.input ?? 'Unavailable'}</dd></div>
          {alignments.map(({ to, offsetMs }) => <div key={to}>
            <dt>Manually aligned window on {to}</dt>
            <dd>{windowLabel([capture.window[0] + offsetMs, capture.window[1] + offsetMs])}</dd>
          </div>)}
        </dl>
      </figcaption>
    </figure>
  </section>
}

export function RecordingReplay({ open }: { open: OpenRecording }) {
  const captures = open.recording.arrivals.flatMap(({ input, samples }) => samples.map(sample => ({
    id: sample.id, window: [sample.startMs, sample.endMs] as [number, number],
    scroll: `${formatNumber(sample.startPx)} CSS px`,
    input: `Instant request at ${ms(input.requestedMs)} · ${signed(input.targetPx - input.beforePx)} CSS px`,
  }))).sort((a, b) => a.window[0] - b.window[0])
  return <Replay key={open.manifest} captures={captures} media={open.media} clock="Page clock" />
}

export function ArchiveReplay({ run, media, alignments }: {
  run: ArchiveRun
  media: ReadonlyMap<string, string>
  alignments: ArchiveAlignment[]
}) {
  const frames = run.frames.flatMap(frame => frame.window ? [{ ...frame, window: frame.window }] : [])
    .sort((a, b) => a.window[0] - b.window[0])
  const inputs = [...run.input].sort((a, b) => a.ms - b.ms)
  let next = 0
  const captures = frames.map(({ id, window, nativePx, gap }) => {
    while (next < inputs.length && inputs[next].ms <= window[0]) next++
    const input = inputs[next - 1]
    return {
      id, window, gap,
      scroll: nativePx === undefined ? undefined : `${formatNumber(nativePx)} CSS px`,
      input: input && `Wheel at ${ms(input.ms)} · ${signed(input.deltaPx)} CSS px`,
    }
  })
  return <Replay key={run.id} captures={captures} media={media} clock={`Clock ${run.clock.id}`} alignments={alignments} />
}
