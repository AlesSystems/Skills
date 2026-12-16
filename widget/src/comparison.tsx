import { formatNumber } from './format'
import type { OpenRecording } from './local'
import { alignArrival, type Arrival } from './recording'

const signed = (value: number) => `${value < 0 ? '−' : '+'}${formatNumber(Math.abs(value))}`

function ArrivalView({ arrival, media }: { arrival: Arrival; media: OpenRecording['media'] }) {
  const match = alignArrival(arrival)
  const forward = arrival.direction === 'forward'
  const title = forward ? 'Forward arrival' : 'Reverse arrival'
  return <section className={`arrival ${arrival.direction}`} aria-label={title}>
    <header className="arrival-header">
      <div>
        <h2><span aria-hidden="true">{forward ? '↓' : '↑'}</span> {title}</h2>
        <p>{formatNumber(match.observedBeforePx)} → {formatNumber(match.observedArrivalPx)} CSS px observed</p>
      </div>
      <span className="delta" title="Signed change requested by the instant scroll command">
        {signed(match.signedInputPx)} CSS px
      </span>
    </header>
    {match.frames.map((frame, i) => {
      const phase = i === 0 ? 'Early frame' : 'Held frame'
      return <figure key={frame.id}>
        <div className="photo">
          <a href={media.get(frame.id)} target="_blank" rel="noopener noreferrer"
            aria-label={`Open ${frame.id} evidence`}>
            <img src={media.get(frame.id)} alt={`${phase} of Room, ${arrival.direction} approach`} />
          </a>
          <span className="phase">{phase}</span>
        </div>
        <figcaption>
          <strong>{formatNumber(frame.relativeStartMs)}–{formatNumber(frame.relativeEndMs)} ms</strong>
          <span className="page-window">{formatNumber(frame.startMs)}–{formatNumber(frame.endMs)} ms page clock</span>
          <span className="sample-id">{frame.id}</span>
        </figcaption>
      </figure>
    })}
    <dl className="timing">
      <div><dt>Input request</dt><dd>{formatNumber(match.inputMs)} ms</dd></div>
      <div><dt>Last delivered input</dt><dd>{match.deliveredMs === undefined ? 'Unknown' : `${formatNumber(match.deliveredMs)} ms`}</dd></div>
      <div><dt>Arrival window</dt><dd>{formatNumber(match.earliestArrivalMs)}–{formatNumber(match.firstMatchMs)} ms</dd></div>
    </dl>
  </section>
}

export function Comparison({ open }: { open: OpenRecording }) {
  const { recording } = open
  const forward = recording.arrivals.find(arrival => arrival.direction === 'forward')!
  const reverse = recording.arrivals.find(arrival => arrival.direction === 'reverse')!
  return <>
    <div className="comparison">
      <ArrivalView arrival={forward} media={open.media} />
      <ArrivalView arrival={reverse} media={open.media} />
    </div>
    <p className="clock-note">Capture windows are measured from each input request and bracket each JPEG.
      The page clock uses performance.now() from the navigation time origin. The arrival window runs
      from measured delivery, or from the request when delivery is unknown, to the first matching
      sample. The exact arrival instant is unknown.</p>
  </>
}
