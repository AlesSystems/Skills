import { useEffect, useMemo, useRef, useState } from 'react'
import type { OpenArchive, OpenRecording } from './local'
import { isArchive } from './local'
import type { ArchiveRun } from './archive-recording'
import { tideHoldLightSummary, tideCameraCoverage, tideContext, tideEvidence, tideMeasurements, tideTiming } from './tide-court-validation'
import { formatNumber } from './format'
import { recordedArrivalTiming, validateVisibility, validationSampleLabel, type ValidationEvidence, type Visibility, type VisibilityRule } from './validation'
import { readChecklist, type AcceptanceChecklist } from './acceptance-checklist'
import './validation.css'

type Example = 'lingering' | 'corrected' | 'truncated'
type Source = 'recording' | Example
type HumanJudgment = { reviewer: string; note: string }
export type ValidationReview = {
  recordingId: string
  ruleOrigin: 'manual' | 'synthetic-example' | 'checklist'
  checklist?: { file: string; version: 1; shot: string }
  tide?: ReturnType<typeof tideMeasurements>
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

type Props = { open: OpenRecording | OpenArchive; run?: ArchiveRun; onReviewChange?: (review: ValidationReview | undefined) => void }

export function ReturnValidation(props: Props) {
  return <ValidationSession key={props.open.manifest + (props.run?.id ?? '')} {...props} />
}

function ValidationSession({ open, run, onReviewChange }: Props) {
  const [validating, setValidating] = useState(false)
  const [source, setSource] = useState<Source>('recording')
  const [syntheticRule, setSyntheticRule] = useState<VisibilityRule>()
  const [manualRule, setManualRule] = useState<VisibilityRule>()
  const [manualError, setManualError] = useState('')
  const [imported, setImported] = useState<{ file: string; checklist?: AcceptanceChecklist; error?: string }>()
  const [checkIndex, setCheckIndex] = useState(0)
  const [contexts, setContexts] = useState({
    synthetic: { section: exampleRule.section, revision: exampleRule.revision },
    recording: run ? tideContext : { section: '', revision: '' },
  })
  const importRequest = useRef(0)
  const [observations, setObservations] = useState<Record<string, Visibility | undefined>>({})
  const [reviewer, setReviewer] = useState('')
  const [note, setNote] = useState('')
  const [judgments, setJudgments] = useState<HumanJudgment[]>([])
  const synthetic = source !== 'recording'
  const contextKey = synthetic ? 'synthetic' : 'recording'
  const context = contexts[contextKey]
  const check = imported?.checklist?.checks[checkIndex]
  const rangePx = synthetic ? 5000 : isArchive(open) ? run?.nativeRangePx ?? 0 : open.recording.rangePx
  const compatibility = check && (
    !context.revision.trim() || !context.section.trim() ? 'Enter the current direction revision and section for this evidence.'
    : check.expected.revision !== context.revision.trim()
      || (synthetic && check.expected.revision !== exampleRule.revision) ? 'Checklist is stale for this direction revision or evidence.'
    : check.expected.section !== context.section.trim()
      || (synthetic && check.expected.section !== exampleRule.section) ? 'The checklist check belongs to a different section.'
    : run && check.expected.control !== tideContext.control ? 'The checklist control has no visibility evidence in this recording.'
    : check.expected.thresholdPx > rangePx ? 'The checklist threshold exceeds the selected evidence scroll range.'
    : undefined
  )
  const rule = imported ? (compatibility ? undefined : check?.expected)
    : synthetic ? syntheticRule ?? exampleRule : manualRule
  const ruleOrigin = imported ? 'checklist' : synthetic && !syntheticRule ? 'synthetic-example' : 'manual'
  const evidence = useMemo(() => source !== 'recording' ? exampleEvidence(source)
    : run ? tideEvidence(run, open.media, rule)
    : !isArchive(open) ? recordingEvidence(open, observations) : undefined, [open, observations, source, run, rule])
  const tide = useMemo(() => run && evidence ? tideMeasurements(run, evidence) : undefined, [run, evidence])
  const result = useMemo(() => rule && evidence ? validateVisibility(rule, evidence) : undefined, [rule, evidence])

  useEffect(() => {
    onReviewChange?.(validating && result ? {
      recordingId: open.recording.id,
      ruleOrigin,
      checklist: imported?.checklist && check ? { file: imported.file, version: imported.checklist.version, shot: check.shot } : undefined,
      tide,
      humanJudgments: synthetic ? [] : judgments,
      results: result,
    } : undefined)
  }, [onReviewChange, validating, result, open.recording.id, synthetic, ruleOrigin, imported, check, judgments, tide])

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
    {validating && !run && <label>Evidence source
      <select value={source} onChange={event => {
        setObservations({})
        setSource(event.currentTarget.value as Source)
      }}>
        <option value="recording">Opened recording</option>
        <optgroup label="Synthetic Studio Return example">
          <option value="lingering">Lingering invitation</option>
          <option value="corrected">Corrected return</option>
          <option value="truncated">Truncated return</option>
        </optgroup>
      </select>
    </label>}
    {synthetic && <p>Synthetic Studio Return example · 82% → 96% → 82% in a 5,000 CSS px section.
      {source === 'truncated' && ' The return capture ends after 0.85 s.'}</p>}
    {synthetic && <p>Turn · 96% · 4,800 CSS px · invitation visible</p>}
    {validating && <>
      <div className="validation-fields">
        <label>Acceptance checklist
          <input type="file" accept=".json,application/json" onChange={async event => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (!file) return
            const request = ++importRequest.current
            setImported({ file: file.name })
            setCheckIndex(0)
            setObservations({})
            try {
              const checklist = readChecklist(await file.text())
              if (request === importRequest.current) setImported({ file: file.name, checklist })
            } catch (error) {
              if (request === importRequest.current) setImported({
                file: file.name,
                error: error instanceof SyntaxError ? 'The checklist contains invalid JSON.'
                  : error instanceof Error ? error.message : 'The checklist could not be read.',
              })
            }
          }} />
        </label>
        {imported && <button className="secondary" type="button" onClick={() => {
          importRequest.current++
          setImported(undefined)
          setObservations({})
        }}>Use manual rule</button>}
      </div>
      {imported && <p role="status">{imported.file} · {imported.error ?? compatibility
        ?? (imported.checklist ? 'Checklist loaded' : 'Reading checklist…')}</p>}
      {imported?.checklist && check && <>
        <div className="validation-fields">
          <label>Checklist shot<select value={checkIndex} onChange={event => {
            setCheckIndex(Number(event.currentTarget.value))
            setObservations({})
          }}>
            {imported.checklist.checks.map((entry, index) =>
              <option key={index} value={index}>{entry.expected.section} · {entry.shot}</option>)}
          </select></label>
          {!run && (['section', 'revision'] as const).map(field => <label key={field}>
            {field === 'section' ? 'Current section' : 'Current direction revision'}
            <input value={context[field]} onChange={event => {
              const value = event.currentTarget.value
              setObservations({})
              setContexts(previous => ({ ...previous, [contextKey]: { ...previous[contextKey], [field]: value } }))
            }} />
          </label>)}
        </div>
        <p>{check.preconditions} {check.action}</p>
        <p>Required evidence · Matched visibility frames at arrival, +1 s and +5 s.</p>
      </>}
      {!imported && <form key={synthetic ? 'synthetic' : 'recording'} className="validation-fields" onSubmit={event => {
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
        if (run && (revision !== tideContext.revision || section !== tideContext.section || control !== tideContext.control)) {
          setManualRule(undefined)
          setManualError('Use the section, revision and control recorded for this Tide Court archive.')
          return
        }
        setManualError('')
        if (synthetic) setSyntheticRule(nextRule)
        else {
          if (manualRule?.control !== control || manualRule?.section !== section
            || manualRule?.revision !== revision) setObservations({})
          setContexts(previous => ({ ...previous, recording: { section, revision } }))
          setManualRule(nextRule)
        }
      }}>
        <label>Section<input required name="section" defaultValue={rule?.section ?? (run && tideContext.section)} /></label>
        <label>Direction revision<input required name="revision" defaultValue={rule?.revision ?? run?.revision} /></label>
        <label>Control<input required name="control" defaultValue={rule?.control ?? (run && tideContext.control)} /></label>
        <label>Visible at or above (CSS px)
          <input required name="threshold" type="number" min="0" max={rangePx} step="any"
            defaultValue={rule?.thresholdPx} />
        </label>
        <button className="secondary" type="submit">Apply rule</button>
      </form>}
      {!imported && manualError && <p role="status">{manualError}</p>}
      {!synthetic && !run && rule && evidence && <>
        <p>{recordedArrivalTiming} Mark {rule.control} in each first matching frame. The archive leaves the +1 s and +5 s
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
        {tide && <>
          <p>{tideTiming}</p>
          <p>Dusk camera lock · {tide.camera}</p>
          <p>{tideCameraCoverage} {tide.poseCount} pose samples.</p>
          {result.turn && <p>Turn at {formatNumber(result.turn.offsetPx)} CSS px · invitation {result.turn.visibility}
            {' · '}{result.turn.visibility === (result.turn.offsetPx >= result.rule.thresholdPx ? 'visible' : 'hidden') ? 'Pass' : 'Fail'}
            {' · '}<a href={open.media.get(result.turn.id)} target="_blank" rel="noreferrer">{result.turn.id}</a></p>}
          <p>Measured light at the return landing · {tide.light}</p>
          <p>{tideHoldLightSummary(tide)}</p>
          {tide.holdDeviations.map((observation, index) => <p key={index}>{observation}</p>)}
        </>}
        <p>{ruleOrigin === 'checklist' ? 'Imported checklist' : ruleOrigin === 'manual' ? 'Manual rule' : 'Synthetic example rule'}</p>
        <p><strong>{result.rule.section}</strong> · {result.rule.revision} · {result.rule.control} is visible
          at or above {result.rule.thresholdPx.toLocaleString()} CSS px.</p>
        {!result.comparable && <p>The arrivals do not meet the layout, offset or threshold matching criteria.</p>}
      </>}
      <div className="validation-table">
        <table>
          <thead><tr><th scope="col">Sample</th><th scope="col">Forward</th><th scope="col">Return</th>
            {validating && <><th scope="col">Expected</th><th scope="col">Verdict</th></>}</tr></thead>
          <tbody>{result.rows.map(row => <tr key={row.delayMs}>
            <th scope="row">{validationSampleLabel(result.source, row.delayMs)}</th>
            {([row.forward, row.reverse]).map((sample, index) => {
              const media = sample && !synthetic ? open.media.get(sample.id) : undefined
              return <td key={index}>{sample?.visibility ?? 'Unavailable'}{sample &&
                <small>{media ? <a href={media} target="_blank" rel="noreferrer">{sample.id}</a> : sample.id}</small>}
                {sample?.elapsedWindow && <small>{sample.offsetPx} CSS px · {sample.elapsedWindow.map(formatNumber).join('–')} ms after observed landing</small>}
              </td>
            })}
            {validating && <><td>{row.expected}</td>
              <td className={`verdict-${row.verdict}`}>{row.verdict[0].toUpperCase() + row.verdict.slice(1)}</td></>}
          </tr>)}</tbody>
        </table>
      </div>
    </>}
    {validating && !synthetic && <div className="visual-judgments">
      <h3>Recording-wide visual judgments</h3>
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
