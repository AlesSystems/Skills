import { useEffect, useMemo, useState } from 'react'
import type { OpenRecording } from './local'
import { validateVisibility, type ValidationEvidence, type Visibility, type VisibilityRule } from './validation'
import './validation.css'

type Example = 'lingering' | 'corrected' | 'truncated'
type Source = 'recording' | Example
type HumanJudgment = { reviewer: string; note: string }
export type ValidationReview = {
  recordingId: string
  ruleOrigin: 'manual' | 'synthetic-example'
  humanJudgments: HumanJudgment[]
  results: ReturnType<typeof validateVisibility>
}

const exampleRule: VisibilityRule = {
  section: 'Dusk', revision: 'Approved direction · 16 December 2026',
  control: 'Arrange a visit', thresholdPx: 4500,
}

function exampleEvidence(example: Example): ValidationEvidence {
  const delays = [0, 1000, 5000]
  return {
    source: 'synthetic',
    forward: {
      layout: 'Desktop example', offsetPx: 4100,
      samples: delays.map(delayMs => ({ delayMs, id: `example-forward-${delayMs}`, visibility: 'hidden' })),
    },
    reverse: {
      layout: 'Desktop example', offsetPx: 4100,
      samples: (example === 'truncated' ? [0] : delays).map(delayMs => ({
        delayMs, id: `example-${example}-return-${delayMs}`,
        visibility: example === 'lingering' ? 'visible' : 'hidden',
      })),
    },
  }
}

function recordingEvidence(open: OpenRecording, observations: Record<string, Visibility | undefined>): ValidationEvidence {
  const { recording } = open
  function stop(direction: 'forward' | 'reverse') {
    const { samples } = recording.arrivals.find(arrival => arrival.direction === direction)!
    return {
      layout: `${recording.viewport.width} × ${recording.viewport.height}`,
      offsetPx: samples[0].startPx,
      // Version 1 archives have a first observed frame and later capture windows.
      // Neither establishes an exact elapsed delay from the actual arrival.
      samples: [{ id: samples[0].id, delayMs: 0, visibility: observations[samples[0].id] }],
    }
  }
  return { source: 'recording', forward: stop('forward'), reverse: stop('reverse') }
}

type Props = { open: OpenRecording; onReviewChange?: (review: ValidationReview | undefined) => void }

export function ReturnValidation(props: Props) {
  return <ValidationSession key={props.open.manifest} {...props} />
}

function ValidationSession({ open, onReviewChange }: Props) {
  const [validating, setValidating] = useState(false)
  const [source, setSource] = useState<Source>('recording')
  const [section, setSection] = useState('')
  const [revision, setRevision] = useState('')
  const [control, setControl] = useState('')
  const [threshold, setThreshold] = useState('')
  const [manualRule, setManualRule] = useState<VisibilityRule>()
  const [observations, setObservations] = useState<Record<string, Visibility | undefined>>({})
  const [reviewer, setReviewer] = useState('')
  const [note, setNote] = useState('')
  const [judgments, setJudgments] = useState<HumanJudgment[]>([])
  const synthetic = source !== 'recording'
  const rule = synthetic ? exampleRule : manualRule
  const evidence = useMemo(() => source === 'recording'
    ? recordingEvidence(open, observations)
    : exampleEvidence(source), [open, observations, source])
  const result = useMemo(() => rule ? validateVisibility(rule, evidence) : undefined, [rule, evidence])

  useEffect(() => {
    onReviewChange?.(validating && result ? {
      recordingId: open.recording.id,
      ruleOrigin: synthetic ? 'synthetic-example' : 'manual',
      humanJudgments: synthetic ? [] : judgments,
      results: result,
    } : undefined)
  }, [onReviewChange, validating, result, open.recording.id, synthetic, judgments])

  return <section className="return-validation" aria-labelledby="return-validation-heading">
    <div className="validation-heading">
      <h2 id="return-validation-heading">Return validation</h2>
      <div className="validation-modes" role="group" aria-label="Review mode">
        <button type="button" className="secondary" aria-pressed={!validating}
          onClick={() => setValidating(false)}>Exploration</button>
        <button type="button" className="secondary" aria-pressed={validating}
          onClick={() => setValidating(true)}>Validation</button>
      </div>
    </div>
    {validating && <label>Evidence source
      <select value={source} onChange={event => setSource(event.currentTarget.value as Source)}>
        <option value="recording">Opened recording</option>
        <optgroup label="Synthetic Tide Court example">
          <option value="lingering">Lingering invitation</option>
          <option value="corrected">Corrected return</option>
          <option value="truncated">Truncated return</option>
        </optgroup>
      </select>
    </label>}
    {synthetic && <p>Synthetic Tide Court example · 82% → 96% → 82% in a 5,000 CSS px section.
      {source === 'truncated' && ' The return capture ends after 0.85 s.'}</p>}
    {validating && !synthetic && <>
      <form className="validation-fields" onSubmit={event => {
        event.preventDefault()
        if (!section.trim() || !revision.trim() || !control.trim() || !threshold
          || Number(threshold) < 0 || Number(threshold) > open.recording.rangePx) return
        if (manualRule?.control !== control.trim()) setObservations({})
        setManualRule({
          section: section.trim(), revision: revision.trim(),
          control: control.trim(), thresholdPx: Number(threshold),
        })
      }}>
        <label>Section<input required value={section} onChange={event => setSection(event.target.value)} /></label>
        <label>Direction revision<input required value={revision} onChange={event => setRevision(event.target.value)} /></label>
        <label>Control<input required value={control} onChange={event => setControl(event.target.value)} /></label>
        <label>Visible at or above (CSS px)
          <input required type="number" min="0" max={open.recording.rangePx} step="any"
            value={threshold} onChange={event => setThreshold(event.target.value)} />
        </label>
        <button className="secondary" type="submit">Apply rule</button>
      </form>
      {manualRule && <>
        <p>Mark {manualRule.control} in each first matching frame. The archive leaves the +1 s and +5 s
          states unknown because it does not establish those capture times after arrival.</p>
        <div className="validation-fields">
          {(['forward', 'reverse'] as const).map(direction => {
            const sample = evidence[direction].samples[0]
            return <label key={direction}>{direction === 'forward' ? 'Forward' : 'Return'} visibility
              <select value={observations[sample.id] ?? ''} onChange={event => {
                const visibility = event.currentTarget.value as Visibility | ''
                setObservations(previous => ({ ...previous, [sample.id]: visibility || undefined }))
              }}>
                <option value="">Unobserved</option><option value="visible">Visible</option><option value="hidden">Hidden</option>
              </select>
            </label>
          })}
        </div>
      </>}
    </>}
    {result && (validating || synthetic) && <>
      {validating && <>
        <p><strong>{result.rule.section}</strong> · {result.rule.revision} · {result.rule.control} is visible
          at or above {result.rule.thresholdPx.toLocaleString()} CSS px.</p>
        {!result.comparable && <p>The arrivals do not meet the layout, offset or threshold matching criteria.</p>}
      </>}
      <div className="validation-table">
        <table>
          <thead><tr><th scope="col">Sample</th><th scope="col">Forward</th><th scope="col">Return</th>
            {validating && <><th scope="col">Expected</th><th scope="col">Verdict</th></>}</tr></thead>
          <tbody>{result.rows.map(row => <tr key={row.delayMs}>
            <th scope="row">{row.delayMs === 0 ? 'Arrival' : `+${row.delayMs / 1000} s`}</th>
            {([row.forward, row.reverse]).map((sample, index) => {
              const media = sample && !synthetic ? open.media.get(sample.id) : undefined
              return <td key={index}>{sample?.visibility ?? 'Unavailable'}{sample &&
                <small>{media ? <a href={media} target="_blank" rel="noreferrer">{sample.id}</a> : sample.id}</small>}
              </td>
            })}
            {validating && <><td>{row.expected}</td>
              <td className={`verdict-${row.verdict}`}>{row.verdict[0].toUpperCase() + row.verdict.slice(1)}</td></>}
          </tr>)}</tbody>
        </table>
      </div>
    </>}
    {validating && !synthetic && <div className="visual-judgments">
      <h3>Visual judgments</h3>
      <form className="validation-fields" onSubmit={event => {
        event.preventDefault()
        if (!reviewer.trim() || !note.trim()) return
        setJudgments(previous => [...previous, { reviewer: reviewer.trim(), note: note.trim() }])
        setNote('')
      }}>
        <label>Reviewer<input required value={reviewer} onChange={event => setReviewer(event.target.value)} /></label>
        <label>Visual judgment<textarea required value={note} onChange={event => setNote(event.target.value)} /></label>
        <button className="secondary" type="submit">Add judgment</button>
      </form>
      {judgments.length > 0 && <ul>{judgments.map((judgment, index) =>
        <li key={index}><strong>{judgment.reviewer}</strong> · {judgment.note}</li>)}</ul>}
    </div>}
  </section>
}
