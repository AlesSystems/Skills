import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { closeRecording, isArchive, openJourney, type OpenArchive, type OpenRecording } from './local'
import { formatNumber } from './format'
import type { ArchiveAlignment } from './archive-recording'
import { ArchiveView } from './archive-view'
import { Comparison } from './comparison'
import { RecordingReplay } from './replay'
import type { AcceptedAstraResponse } from './astra-response'
import { EvidencePanel } from './evidence-panel'
import { ReportExport } from './report-export'
import { ReturnValidation, type ValidationReview } from './return-validation'
import './style.css'

function App() {
  const [opened, setOpened] = useState<OpenRecording | OpenArchive>()
  const [edit, setEdit] = useState<{ manifest: string; alignments: ArchiveAlignment[] }>()
  const [response, setResponse] = useState<AcceptedAstraResponse>()
  const [review, setReview] = useState<ValidationReview>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const request = useRef(0)

  async function load(files?: File[], example?: 'room' | 'atmos' | 'igloo') {
    const current = ++request.current
    setBusy(true)
    setError('')
    try {
      const next = await openJourney(files, example)
      if (current === request.current) {
        setEdit(undefined)
        setReview(undefined)
        setResponse(undefined)
        setOpened(next)
      }
      else closeRecording(next)
    } catch (failure) {
      if (current === request.current) {
        setError(failure instanceof Error ? failure.message : 'Could not open recording.')
      }
    } finally {
      if (current === request.current) setBusy(false)
    }
  }

  useEffect(() => { void load() }, [])
  useEffect(() => () => { if (opened) closeRecording(opened) }, [opened])

  const archive = useMemo(() => opened && isArchive(opened) && { ...opened,
    recording: edit?.manifest === opened.manifest
      ? { ...opened.recording, alignments: edit.alignments }
      : opened.recording,
  }, [opened, edit])

  return <>
    <header className="top">
      <div className="top-inner">
        <a href="./" className="brand"><span className="brand-icon" aria-hidden="true">◈</span> Journey Viewer</a>
        <div className="actions">
          <button type="button" className="secondary" onClick={() => void load()}>Room example</button>
          <button type="button" className="secondary" onClick={() => void load(undefined, 'atmos')}>ATMOS archive</button>
          <button type="button" className="secondary" onClick={() => void load(undefined, 'igloo')}>Igloo archive</button>
          <label className="picker">
            Open recording
            <input type="file" aria-label="Open recording" aria-describedby="open-help"
              accept=".json,.jpg" multiple onChange={event => {
                const files = Array.from(event.currentTarget.files ?? [])
                event.currentTarget.value = ''
                if (files.length) void load(files)
              }} />
          </label>
        </div>
      </div>
    </header>
    <main>
      <p className="open-help" id="open-help">Select the manifest and its JPEG files together.</p>
      {busy && <p role="status">Opening recording…</p>}
      {error && <p role="alert">{error}</p>}
      {!busy && opened && <div className="review-actions">
        <nav aria-label="Review tools">
          {!archive && <a href="#replay-heading">Seek capture samples</a>}
          {(!archive || archive.recording.runs.some(run => run.revision === 'tide-court-v2')) && <a href="#return-validation-heading">Check a return</a>}
          <a href="#evidence-heading">Select evidence</a>
        </nav>
        <ReportExport key={opened.manifest} open={archive || opened} review={review} response={response} />
      </div>}
      {archive && <ArchiveView key={archive.manifest} open={archive} edited={edit?.manifest === archive.manifest}
        onReviewChange={setReview}
        onAlignmentsChange={alignments => setEdit({ manifest: archive.manifest, alignments })} />}
      {opened && isArchive(opened) && <EvidencePanel open={opened} onResponseChange={setResponse} />}
      {opened && !isArchive(opened) && <>
        <section className="overview">
          <div>
            <p className="mode" role="status"><span aria-hidden="true" />
              {opened.local ? 'Local recording opened' : 'Built-in recording'}
            </p>
            <h1>{opened.recording.title}</h1>
            <p className="intro">Compare early and held frames as scrolling reaches the same position from both directions.</p>
          </div>
          <div className="offset">
            <span>Matched offset</span>
            <strong>{formatNumber(opened.recording.offsetPx)} / {formatNumber(opened.recording.rangePx)}</strong>
            <small>CSS px · {new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 2 })
              .format(opened.recording.offsetPx / opened.recording.rangePx)} of scroll range</small>
          </div>
        </section>
        <Comparison open={opened} />
        <RecordingReplay open={opened} />
        <EvidencePanel open={opened} onResponseChange={setResponse} />
        <ReturnValidation open={opened} onReviewChange={setReview} />
        <footer className="recording-meta">
          <div><span>Run ID</span><strong>{opened.recording.id}</strong></div>
          <div><span>Captured (UTC)</span><strong>{opened.recording.capturedAt}</strong></div>
          <div><span>Viewport</span><strong>{opened.recording.viewport.width} × {opened.recording.viewport.height} CSS px</strong></div>
          <div><span>Browser</span><strong>{opened.recording.browser}</strong></div>
          <div className="source"><span>Source</span><strong>{opened.recording.source}</strong></div>
          <a href={opened.manifest} download="recording.json">Recording manifest</a>
        </footer>
      </>}
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
