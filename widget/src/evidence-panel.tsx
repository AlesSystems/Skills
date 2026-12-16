import { useEffect, useMemo, useRef, useState } from 'react'
import { roomEvidence, type EvidenceSelection, type EvidenceSource } from './evidence'
import type { OpenRecording } from './local'

export function EvidencePanel({ open }: { open: OpenRecording }) {
  const source = useMemo(() => roomEvidence(open), [open])
  return <EvidenceSession source={source} />
}

export function EvidenceSession({ source }: { source: EvidenceSource }) {
  const [closedSource, setClosedSource] = useState<EvidenceSource>()
  return <section className="evidence-selection" aria-labelledby="evidence-heading">
    <h2 id="evidence-heading">Evidence selection</h2>
    {closedSource === source
      ? <button className="secondary" onClick={() => setClosedSource(undefined)}>Start evidence session</button>
      : <EvidenceEditor key={revisionFor(source)} source={source} close={() => setClosedSource(source)} />}
  </section>
}

const revisions = new WeakMap<EvidenceSource, string>()

function revisionFor(source: EvidenceSource) {
  let revision = revisions.get(source)
  if (!revision) {
    revision = crypto.randomUUID()
    revisions.set(source, revision)
  }
  return revision
}

type Preview = EvidenceSelection & { text: string; file: Blob }

function EvidenceEditor({ source, close }: { source: EvidenceSource; close: () => void }) {
  const [trackIndex, setTrackIndex] = useState(0)
  const track = source.tracks[trackIndex]
  const [start, setStart] = useState('0')
  const [end, setEnd] = useState('')
  const [preview, setPreview] = useState<Preview>()
  const [url, setUrl] = useState('')
  const effectiveEnd = end || String(Math.max(0, ...track.samples.map(sample => sample.captureMs.end)))
  const intervalMs = { start: Number(start), end: Number(effectiveEnd) }
  const inInterval = (timeMs: number) => intervalMs.start <= timeMs && timeMs <= intervalMs.end
  const samples = track.samples.filter(({ captureMs }) => inInterval(captureMs.start) && inInterval(captureMs.end))
  const valid = start.trim() !== '' && Number.isFinite(intervalMs.start) && Number.isFinite(intervalMs.end)
    && intervalMs.start <= intervalMs.end && samples.length > 0
  const revision = useRef(crypto.randomUUID())

  useEffect(() => {
    if (!preview) return
    const download = URL.createObjectURL(preview.file)
    setUrl(download)
    return () => URL.revokeObjectURL(download)
  }, [preview])

  function buildPreview() {
    const selection: EvidenceSelection = {
      recordingRevision: revision.current,
      selectionId: crypto.randomUUID(),
      localSampleIds: new Map<string, string>(),
    }
    const localSampleIds = new Map<string, string>()
    const evidence = {
      version: 1,
      recordingRevision: selection.recordingRevision,
      selectionId: selection.selectionId,
      approach: track.approach,
      intervalMs,
      samples: samples.map(sample => {
        const id = crypto.randomUUID()
        localSampleIds.set(id, sample.localId)
        return {
          id,
          captureMs: { start: sample.captureMs.start, end: sample.captureMs.end },
          positionCssPx: sample.positionCssPx,
          progress: sample.progress,
          signedInputPx: track.input && inInterval(track.input.timeMs) ? track.input.signedInputPx : undefined,
        }
      }),
    }
    const text = JSON.stringify(evidence, null, 2)
    setPreview({ ...selection, localSampleIds, text, file: new Blob([text], { type: 'application/json' }) })
  }

  return <>
    <p>Save a local evidence file for a separate, manual handoff.</p>
    <div className="evidence-controls">
      <label>Approach <select value={trackIndex} onChange={event => {
        setTrackIndex(Number(event.currentTarget.value))
        setPreview(undefined)
      }}>
        {source.tracks.map(({ label }, index) => <option key={index} value={index}>{label}</option>)}
      </select></label>
      <label>Start (ms) <input type="number" step="any" value={start} onChange={event => {
        setStart(event.currentTarget.value)
        setPreview(undefined)
      }} /></label>
      <label>End (ms) <input type="number" step="any" placeholder={effectiveEnd} value={end} onChange={event => {
        setEnd(event.currentTarget.value)
        setPreview(undefined)
      }} /></label>
    </div>
    {!valid && <p role="status">Choose an interval containing a full capture window.</p>}
    <div className="evidence-controls">
      <button className="secondary" disabled={!valid} onClick={buildPreview}>Preview export</button>
      <button className="secondary" onClick={close}>Close evidence session</button>
    </div>
    {preview && <div>
      <p>{preview.file.size} bytes</p>
      <pre className="evidence-json" tabIndex={0}><code>{preview.text}</code></pre>
      {url && <a href={url} download="journey-evidence.json">Save evidence file</a>}
    </div>}
  </>
}
