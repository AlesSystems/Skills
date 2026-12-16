import type { OpenArchive } from './local'
import './archive.css'

export function ArchiveView({ open }: { open: OpenArchive }) {
  const { recording, media } = open
  const run = recording.runs[0]
  return <section className="archive">
    <h1>{recording.title}</h1>
    <h2>{run.title}</h2>
    <p>Native range {run.nativeRangePx === undefined ? 'unavailable' : `${run.nativeRangePx} CSS px`} · native percentage unavailable</p>
    <div className="archive-frames">
      {run.frames.map(frame => <figure key={frame.id}>
        {frame.file ? <img src={media.get(frame.id)} alt={frame.id} /> : <p>Frame unavailable</p>}
        <figcaption>{frame.id}</figcaption>
      </figure>)}
    </div>
  </section>
}
