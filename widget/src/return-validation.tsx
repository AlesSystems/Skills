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
  section: 'Dusk', revision: 'studio-example-v1',
  control: 'Arrange a visit', thresholdPx: 4500,
}

function exampleEvidence(example: Example): ValidationEvidence {
  const delays = [0, 1000, 5000]
  return {
    source: 'synthetic',
    control: exampleRule.control,
    turn: { id: 'example-turn', offsetPx: 4800, visibility: 'visible' },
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
  const [syntheticRule, setSyntheticRule] = useState<VisibilityRule>()
  const [manualRule, setManualRule] = useState<VisibilityRule>()
  const [observations, setObservations] = useState<Record<string, Visibility | undefined>>({})
  const [reviewer, setReviewer] = useState('')
  const [note, setNote] = useState('')
  const [judgments, setJudgments] = useState<HumanJudgment[]>([])
  const synthetic = source !== 'recording'
  const rule = synthetic ? syntheticRule ?? exampleRule : manualRule
  const rangePx = synthetic ? 5000 : open.recording.rangePx
  const evidence = useMemo(() => source === 'recording'
    ? recordingEvidence(open, observations)
    : exampleEvidence(source), [open, observations, source])
  const result = useMemo(() => rule ? validateVisibility(rule, evidence) : undefined, [rule, evidence])

  useEffect(() => {
    onReviewChange?.(validating && result ? {
      recordingId: open.recording.id,
      ruleOrigin: synthetic && !syntheticRule ? 'synthetic-example' : 'manual',
      humanJudgments: synthetic ? [] : judgments,
      results: result,
    } : undefined)
  }, [onReviewChange, validating, result, open.recording.id, synthetic, syntheticRule, judgments])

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
    {synthetic && <p>Turn · 96% · 4,800 CSS px · invitation visible</p>}
    {validating && <>
      <form key={synthetic ? 'synthetic' : 'recording'} className="validation-fields" onSubmit={event => {
        event.preventDefault()
        const fields = new FormData(event.currentTarget)
        const section = String(fields.get('section')).trim()
        const revision = String(fields.get('revision')).trim()
        const control = String(fields.get('control')).trim()
        const threshold = fields.get('threshold')
        const thresholdPx = Number(threshold)
        if (!section || !revision || !control || !threshold
          || !Number.isFinite(thresholdPx) || thresholdPx < 0 || thresholdPx > rangePx) return
        const nextRule = { section, revision, control, thresholdPx }
        if (synthetic) setSyntheticRule(nextRule)
        else {
          if (manualRule?.control !== control) setObservations({})
          setManualRule(nextRule)
        }
      }}>
        <label>Section<input required name="section" defaultValue={rule?.section} /></label>
        <label>Direction revision<input required name="revision" defaultValue={rule?.revision} /></label>
        <label>Control<input required name="control" defaultValue={rule?.control} /></label>
        <label>Visible at or above (CSS px)
          <input required name="threshold" type="number" min="0" max={rangePx} step="any"
            defaultValue={rule?.thresholdPx} />
        </label>
        <button className="secondary" type="submit">Apply rule</button>
      </form>
      {!synthetic && manualRule && <>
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
