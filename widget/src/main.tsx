import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { closeRecording, openRecording, type OpenRecording } from './local'
import './style.css'

function App() {
  const [opened, setOpened] = useState<OpenRecording>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  const request = useRef(0)

  async function load(files?: File[]) {
    const current = ++request.current
    setBusy(true)
    setError('')
    try {
      const next = await openRecording(files)
      if (current === request.current) setOpened(next)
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

  return <>
    <header className="top">
      <div className="top-inner">
        <a href="./" className="brand"><span className="brand-icon" aria-hidden="true">◈</span> Journey Viewer</a>
        <div className="actions">
          <button type="button" className="secondary" onClick={() => void load()}>Room example</button>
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
      {opened && <>
        <h1>{opened.recording.title}</h1>
        <p role="status">{opened.local ? 'Local recording opened' : 'Built-in recording'}</p>
        <p>{opened.recording.id}</p>
        <a href={opened.manifest} download="recording.json">Recording manifest</a>
      </>}
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
