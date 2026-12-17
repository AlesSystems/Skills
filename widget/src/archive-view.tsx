import { useEffect, useState, type FormEvent } from 'react'
import { alignmentsForClock, hasTimestamps, sameClockPair, type ArchiveAlignment, type ArchiveRun } from './archive-recording'
import { formatNumber } from './format'
import { ArchiveReplay } from './replay'
import type { OpenArchive } from './local'
import { ReturnValidation, type ValidationReview } from './return-validation'
import { tideContext } from './tide-court-validation'
import './archive.css'

const ms = (value: number) => `${formatNumber(value)} ms`
const windowLabel = ([start, end]: [number, number]) => `${formatNumber(start)}–${ms(end)}`

function ArchiveFrame({ frame, run, media, alignments }: {
  frame: ArchiveRun['frames'][number]
  run: ArchiveRun
  media?: string
  alignments: ArchiveAlignment[]
}) {
  const virtual = frame.virtual
  return <figure className={media ? "archive-frame" : "missing-frame"}>
    {media ? <div className="photo">
      <a href={media} target="_blank" rel="noopener noreferrer" aria-label={`Open ${frame.id} evidence`}>
        <img src={media} alt={frame.id} />
      </a>
    </div> : <div className="archive-gap">
      <strong>Frame unavailable</strong><p>{frame.gap ?? `JPEG ${frame.file} was not selected.`}</p>
    </div>}
    <figcaption>
      <h3>{frame.id}</h3>
      <p>{frame.window ? `Capture window ${windowLabel(frame.window)}` : 'Capture window unavailable'}</p>
      {alignments.map(({ to, offsetMs }) => frame.window && <p key={to}>Manual window {windowLabel([
        frame.window[0] + offsetMs, frame.window[1] + offsetMs,
      ])} on {to}</p>)}
      <p>Native offset {frame.nativePx === undefined ? 'unavailable' : `${formatNumber(frame.nativePx)} CSS px`}
        {frame.nativePx !== undefined && Boolean(run.nativeRangePx) && ` · ${formatNumber(frame.nativePx / run.nativeRangePx! * 100)}%`}</p>
      {virtual ? <>
        <p>Virtual position {virtual.position.map(formatNumber).join(' → ')} controller units</p>
        <p>Virtual target {virtual.target.map(formatNumber).join(' → ')} controller units · Auto-centering {virtual.autoCenter.map(value => value ? 'on' : 'off').join(' → ')}</p>
        <small>{virtual.source}</small>
      </> : <p>Virtual position unavailable</p>}
      {frame.estimates && <>
        <p>Visual estimate · {frame.estimates.description}</p>
        <small>{frame.estimates.source}</small>
      </>}
    </figcaption>
  </figure>
}

export function ArchiveView({ open, edited, onAlignmentsChange, onReviewChange }: {
  open: OpenArchive
  edited: boolean
  onReviewChange: (review: ValidationReview | undefined) => void
  onAlignmentsChange: (alignments: ArchiveAlignment[]) => void
}) {
  const { recording, media } = open
  const [editedDownload, setEditedDownload] = useState<string>()
  useEffect(() => {
    if (!edited) return
    const alignments = recording.alignments.map(entry => {
      const original = open.rawManifest.alignments.find(raw => raw.from === entry.from && raw.to === entry.to)
        ?? open.rawManifest.alignments.find(raw => sameClockPair(raw, entry.from, entry.to))
      return { ...original, ...entry }
    })
    const manifest = { ...open.rawManifest, alignments }
    const url = URL.createObjectURL(new Blob([JSON.stringify(manifest, null, 2) + '\n'], {
      type: 'application/json',
    }))
    setEditedDownload(url)
    return () => URL.revokeObjectURL(url)
  }, [edited, open.rawManifest, recording.alignments])
  const [selected, setSelected] = useState(recording.runs[0].id)
  const run = recording.runs.find(run => run.id === selected)!
  const canValidate = run.revision === tideContext.revision
  const references = recording.runs.filter(candidate => candidate.id !== run.id)
  const timedReferences = references.filter(hasTimestamps)
  const alignments = alignmentsForClock(recording.alignments, run.clock.id)

  const retained = run.frames.filter(frame => media.has(frame.id))
  const gaps = run.frames.filter(frame => !media.has(frame.id))
  const renderFrame = (frame: ArchiveRun['frames'][number]) =>
    <ArchiveFrame key={frame.id} frame={frame} run={run}
      media={media.get(frame.id)} alignments={alignments} />

  function align(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const to = String(form.get('reference'))
    const origin = String(form.get('origin')).trim()
    const offsetMs = Number(form.get('offset'))
    if (!origin || !Number.isFinite(offsetMs)) return
    const from = run.clock.id
    onAlignmentsChange([...recording.alignments.filter(item => !sameClockPair(item, from, to)),
      { from, to, origin, offsetMs }])
    event.currentTarget.reset()
  }

  return <section className="archive">
    <p className="mode"><span aria-hidden="true" />{open.local ? 'Local archive opened' : 'Built-in archive'}</p>
    <div className="archive-heading">
      <h1>{recording.title}</h1>
      <span>{retained.length} images · {gaps.length} missing</span>
    </div>
    <section className="archive-run" aria-label="Run evidence">
      <label>Run <select value={selected} onChange={event => { onReviewChange(undefined); setSelected(event.target.value) }}>
        {recording.runs.map(run => <option key={run.id} value={run.id}>{run.title}</option>)}
      </select></label>
      {run.frames.some(frame => frame.window) && <> · <a href="#replay-heading">Seek capture samples</a></>}
      {canValidate && <> · <a href="#return-validation-heading">Check a return</a></>}
      <p>{run.instrumented ? 'Instrumented run' : 'Unmodified run'} · {run.notes}</p>
      <p>Native range {run.nativeRangePx === undefined ? 'unavailable' : `${run.nativeRangePx} CSS px`}
        {!run.nativeRangePx && ' · native percentage unavailable'}</p>
      <p>Clock {run.clock.id} · {run.clock.origin} <small>{run.clock.source}</small></p>
      <p>Run evidence <small>{run.source}</small></p>
      {references.length > 0 && <section aria-label="Clock alignment">
        {references.map(ref => {
          const alignment = alignments.find(item => item.to === ref.clock.id)
          return <p key={ref.clock.id}>{alignment
            ? `${alignment.derived ? 'Derived' : 'Manual'} alignment to ${ref.title} · ${ms(alignment.offsetMs)} · Origin ${alignment.origin}`
            : `Clock alignment unavailable · ${ref.title}`}</p>
        })}
        {hasTimestamps(run) && timedReferences.length > 0 && <form className="archive-alignment" key={run.id} onSubmit={align}>
          <label>Reference clock <select name="reference">{timedReferences.map(ref =>
            <option key={ref.id} value={ref.clock.id}>{ref.title}</option>
          )}</select></label>
          <label>Offset (ms) <input name="offset" type="number" step="any" required /></label>
          <label>Alignment origin <input name="origin" required /></label>
          <button type="submit" className="secondary">Apply manual alignment</button>
        </form>}
        <p className="archive-muted">The offset is added to the selected run’s original timestamps. Manual alignment preserves both original clocks.</p>
      </section>}
    </section>
    <details className="archive-run">
      <summary>Wheel input</summary>
      {run.input.length ? <ul>
        {run.input.map(event => <li key={event.ms}>{ms(event.ms)} · {event.deltaPx > 0 ? '+' : ''}{formatNumber(event.deltaPx)} CSS px</li>)}
      </ul> : <p>Timestamped wheel input unavailable</p>}
    </details>
    {canValidate && <ReturnValidation open={open} run={run} onReviewChange={onReviewChange} />}
    <div className="archive-frames">{retained.map(renderFrame)}</div>
    {gaps.length > 0 && <section className="missing-frames" aria-label="Missing frames">
      <h2>Missing frames</h2>
      {gaps.map(renderFrame)}
    </section>}
    <ArchiveReplay run={run} media={media} alignments={alignments} />
    <footer className="recording-meta">
      <div className="source"><span>Source</span><strong>{recording.source}</strong></div>
      <a href={editedDownload ?? open.manifest} download="recording.json">Recording manifest</a>
    </footer>
  </section>
}
