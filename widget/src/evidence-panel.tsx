import { containsSensitiveExcerpt } from './source-excerpt'
import { useEffect, useMemo, useRef, useState } from 'react'
import { roomEvidence, type EvidenceSelection, type EvidenceSource } from './evidence'
import { exportFrame, fullMask, maskFields, validMask, type Mask } from './evidence-frame'
import { isArchive, type OpenArchive, type OpenRecording } from './local'
import { archiveEvidence } from './archive-evidence'
import { AstraResponseImport, type AstraResponseObserver } from './astra-response'

export function EvidencePanel({ open, onResponseChange }: { open: OpenRecording | OpenArchive; onResponseChange?: AstraResponseObserver }) {
  const source = useMemo(() => isArchive(open) ? archiveEvidence(open) : roomEvidence(open), [open])
  return <EvidenceSession key={open.manifest} source={source} onResponseChange={onResponseChange} />
}

function EvidenceSession({ source, onResponseChange }: { source: EvidenceSource; onResponseChange?: AstraResponseObserver }) {
  const [closedSource, setClosedSource] = useState<EvidenceSource>()
  return <section className="evidence-selection" aria-labelledby="evidence-heading">
    <h2 id="evidence-heading">Evidence selection</h2>
    {closedSource === source
      ? <button className="secondary" onClick={() => setClosedSource(undefined)}>Start evidence session</button>
      : <EvidenceEditor source={source} onResponseChange={onResponseChange} close={() => setClosedSource(source)} />}
  </section>
}

type Preview = EvidenceSelection & { text: string; file: Blob; frames: { number: number; png: string }[]; excerpt?: { id: string; text: string } }

function EvidenceEditor({ source, close, onResponseChange }: { source: EvidenceSource; close: () => void; onResponseChange?: AstraResponseObserver }) {
  const [trackIndex, setTrackIndex] = useState(0)
  const track = source.tracks[trackIndex]
  const [start, setStart] = useState('0')
  const [end, setEnd] = useState('')
  const [preview, setPreview] = useState<Preview>()
  const [download, setDownload] = useState<{ preview: Preview; url: string }>()
  const [includeExcerpt, setIncludeExcerpt] = useState(false)
  const [excerpt, setExcerpt] = useState('')
  const [frames, setFrames] = useState(new Map<string, Mask[]>())
  const [error, setError] = useState('')
  const [preparing, setPreparing] = useState(false)
  const generation = useRef(0)
  const [revision] = useState(() => crypto.randomUUID())
  const [trackIds] = useState(() => source.tracks.map(() => crypto.randomUUID()))

  useEffect(() => () => { ++generation.current }, [])

  function invalidate() {
    ++generation.current
    setPreview(undefined)
    setDownload(undefined)
    setPreparing(false)
    setError('')
  }

  function changeFrames(id: string, masks?: Mask[]) {
    const next = new Map(frames)
    if (masks) next.set(id, masks)
    else next.delete(id)
    setFrames(next)
    invalidate()
  }
  const effectiveEnd = end || String(track.samples.reduce((last, sample) => Math.max(last, sample.captureMs.end), 0))
  const intervalMs = { start: Number(start), end: Number(effectiveEnd) }
  const inInterval = (timeMs: number) => intervalMs.start <= timeMs && timeMs <= intervalMs.end
  const samples = track.samples.filter(({ captureMs }) => inInterval(captureMs.start) && inInterval(captureMs.end))
  const valid = start.trim() !== '' && Number.isFinite(intervalMs.start) && Number.isFinite(intervalMs.end)
    && intervalMs.start <= intervalMs.end && samples.length > 0
  const sensitiveExcerpt = includeExcerpt && containsSensitiveExcerpt(excerpt)
  const validExcerpt = !includeExcerpt || (excerpt.trim() !== '' && !sensitiveExcerpt)
  const validFrames = samples.every(sample => (frames.get(sample.localId) ?? []).every(validMask))

  useEffect(() => {
    if (!preview) return
    const download = URL.createObjectURL(preview.file)
    setDownload({ preview, url: download })
    return () => URL.revokeObjectURL(download)
  }, [preview])

  async function buildPreview() {
    if (!validExcerpt) return
    invalidate()
    setPreparing(true)
    const current = generation.current
    const selectionId = crypto.randomUUID()
    const localSampleIds = new Map<string, string>()
    try {
      const entries = await Promise.all(samples.map(async sample => {
        const id = crypto.randomUUID()
        localSampleIds.set(id, sample.localId)
        const masks = frames.get(sample.localId)
        return {
          id,
          captureMs: { start: sample.captureMs.start, end: sample.captureMs.end },
          positionCssPx: sample.positionCssPx,
          progress: sample.progress,
          missingFrame: sample.missingFrame,
          signedInputPx: track.input && inInterval(track.input.timeMs) ? track.input.signedInputPx : undefined,
          framePng: masks && sample.frameUrl ? await exportFrame(sample.frameUrl, masks) : undefined,
        }
      }))
      if (current !== generation.current) return
      const sourceExcerpts = includeExcerpt ? [{ id: crypto.randomUUID(), text: excerpt }] : undefined
      const text = JSON.stringify({
        version: 1,
        recordingRevision: revision,
        selectionId,
        approach: track.approach,
        trackId: trackIds[trackIndex],
        inputs: track.inputs?.filter(input => inInterval(input.timeMs)).map(input => ({
          timeMs: input.timeMs,
          signedInputPx: input.signedInputPx,
        })),
        intervalMs,
        samples: entries,
        sourceExcerpts,
      }, null, 2)
      setPreview({
        recordingRevision: revision,
        selectionId,
        localSampleIds,
        text,
        excerpt: sourceExcerpts?.[0],
        file: new Blob([text], { type: 'application/json' }),
        frames: entries.flatMap(({ framePng }, index) => framePng ? [{ number: index + 1, png: framePng }] : []),
      })
    } catch (failure) {
      if (current === generation.current) setError(failure instanceof Error ? failure.message : 'Could not preview evidence.')
    } finally {
      if (current === generation.current) setPreparing(false)
    }
  }

  return <>
    <p>Save a local evidence file for a separate, manual handoff.</p>
    <div className="evidence-controls">
      <label>{track.approach === 'recorded' ? 'Run' : 'Approach'} <select aria-label={track.approach === 'recorded' ? 'Evidence run' : 'Evidence approach'} value={trackIndex} onChange={event => {
        setTrackIndex(Number(event.currentTarget.value))
        setStart('0')
        setEnd('')
        setFrames(new Map())
        setIncludeExcerpt(false)
        setExcerpt('')
        invalidate()
      }}>
        {source.tracks.map(({ label }, index) => <option key={index} value={index}>{label}</option>)}
      </select></label>
      <label>Start (ms) <input type="number" step="any" value={start} onChange={event => {
        setStart(event.currentTarget.value)
        setFrames(new Map())
        setIncludeExcerpt(false)
        setExcerpt('')
        invalidate()
      }} /></label>
      <label>End (ms) <input type="number" step="any" placeholder={effectiveEnd} value={end} onChange={event => {
        setEnd(event.currentTarget.value)
        setFrames(new Map())
        setIncludeExcerpt(false)
        setExcerpt('')
        invalidate()
      }} /></label>
    </div>
    {samples.some(sample => sample.frameUrl) && <fieldset>
      <legend>Optional frames</legend>
      <p>Review visible text and private details. Add black masks where needed, then review the exported image.</p>
      {samples.map((sample, index) => {
        if (!sample.frameUrl) return null
        const masks = frames.get(sample.localId)
        return <div key={sample.localId}>
          <label><input type="checkbox" checked={Boolean(masks)} onChange={event => {
            changeFrames(sample.localId, event.currentTarget.checked ? [] : undefined)
          }} /> Include frame {index + 1}</label>
          <span> · {sample.captureMs.start}–{sample.captureMs.end} ms</span>
          {masks && <fieldset>
            <legend>Frame {index + 1} masks</legend>
            {masks.map((mask, maskIndex) => <fieldset key={maskIndex} className="evidence-controls">
              <legend>Mask {maskIndex + 1}</legend>
              {maskFields.map(field => <label key={field}>{field} (%)
                <input type="number" step="any" min="0" max="100" value={mask[field]} onChange={event => {
                  const value = event.currentTarget.value
                  changeFrames(sample.localId, masks.map((item, index) => index === maskIndex ? { ...item, [field]: value } : item))
                }} />
              </label>)}
              <button className="secondary" onClick={() => {
                changeFrames(sample.localId, masks.filter((_, index) => index !== maskIndex))
              }}>Remove mask</button>
            </fieldset>)}
            <button className="secondary" onClick={() => changeFrames(sample.localId, [...masks, fullMask])}>Add mask</button>
          </fieldset>}
        </div>
      })}
    </fieldset>}
    <fieldset>
      <legend>Optional source excerpt</legend>
      <label><input type="checkbox" checked={includeExcerpt} onChange={event => {
        setIncludeExcerpt(event.currentTarget.checked)
        setExcerpt('')
        invalidate()
      }} /> Include a verified source excerpt</label>
      {includeExcerpt && <label className="evidence-excerpt">Source excerpt text
        <span>Paste only the relevant excerpt you verified. Remove private text, URLs, paths and credentials before previewing.</span>
        <textarea value={excerpt} rows={5} onChange={event => {
          setExcerpt(event.currentTarget.value)
          invalidate()
        }} />
      </label>}
    </fieldset>
    {sensitiveExcerpt && <p role="status">Manually redact private markers, URLs, paths, headers, cookies, form data and credentials before previewing.</p>}
    {!validFrames && <p role="status">Each mask needs a positive size and must fit inside the frame.</p>}
    {error && <p role="alert">{error}</p>}
    {!valid && <p role="status">{track.samples.length
      ? 'Choose an interval containing a full capture window.'
      : 'This run has no timed capture windows.'}</p>}
    <div className="evidence-controls">
      <button className="secondary" disabled={!valid || !validFrames || !validExcerpt || preparing} onClick={() => void buildPreview()}>{preparing ? "Preparing preview…" : "Preview export"}</button>
      <button className="secondary" onClick={close}>Close evidence session</button>
    </div>
    {preview && <div>
      <p>{preview.file.size} bytes</p>
      {preview.frames.map(({ number, png }) => <img className="evidence-frame" key={number} src={png} alt={`Exported frame ${number}`} />)}
      <pre className="evidence-json" tabIndex={0}><code>{preview.text}</code></pre>
      {download?.preview === preview && <a href={download.url} download="journey-evidence.json">Save evidence file</a>}
      <AstraResponseImport key={preview.selectionId} selection={preview} samples={samples}
        excerpt={preview.excerpt} onResponseChange={onResponseChange} />
    </div>}
  </>
}
