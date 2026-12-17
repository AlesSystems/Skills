import { tideHoldLightSummary, tideCameraCoverage, tideTiming } from './tide-court-validation'
import styles from './report.css?inline'
import { alignmentsForClock } from './archive-recording'
import { formatNumber } from './format'
import { isArchive, type OpenArchive, type OpenRecording } from './local'
import { recordedArrivalTiming, validationSampleLabel } from './validation'
import type { ValidationReview } from './return-validation'

import type { AcceptedAstraResponse } from './astra-response'

const escape = (value: string) => value.replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!)
const ms = (value: number) => `${formatNumber(value)} ms`
const windowText = (start: number, end: number) => `${formatNumber(start)}–${ms(end)}`
const anchor = (prefix: string, value: string) => `${prefix}-${encodeURIComponent(value)}`
const link = (id: string, label: string) => `<a href="#${id}">${escape(label)}</a>`
const frameLink = (id: string, label = id) => link(anchor('frame', id), label)
const item = (type: string, body: string) => `<p><strong class="kind">${type}</strong> ${body}</p>`

function imageData(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not embed a report image.'))
    reader.onload = () => resolve(String(reader.result))
    reader.readAsDataURL(blob.slice(0, blob.size, 'image/jpeg'))
  })
}

function figure(id: string, images: ReadonlyMap<string, string>, description: string, gap = 'JPEG unavailable') {
  const image = images.get(id)
  return `<figure id="${anchor('frame', id)}">${image
    ? `<img src="${image}" alt="Local original JPEG for ${escape(id)}">`
    : item('Unknown', escape(gap))}
    <figcaption><h4>${escape(id)}</h4>${image ? '<p>Local original JPEG</p>' : ''}${description}</figcaption></figure>`
}

function v1Evidence(recording: OpenRecording['recording'], images: ReadonlyMap<string, string>) {
  return recording.arrivals.map(({ direction, input, samples }) => `<article id="run-${direction}">
    <h3>${direction === 'forward' ? 'Forward arrival' : 'Return arrival'}</h3>
    ${item('Observation', `Instant request at ${ms(input.requestedMs)} · Signed displacement
      ${formatNumber(input.targetPx - input.beforePx)} CSS px · Before ${formatNumber(input.beforePx)} CSS px
      · Target ${formatNumber(input.targetPx)} CSS px`)}
    ${input.deliveredMs === undefined ? item('Unknown', 'Exact input delivery time unavailable.')
      : item('Observation', `Input delivered at ${ms(input.deliveredMs)}.`)}
    ${item('Unknown', 'Exact arrival and elapsed hold timing unavailable. The intervals below are capture windows on the page clock.')}
    <div class="frames">${samples.map(frame => figure(frame.id, images, item('Observation',
      `Capture window ${windowText(frame.startMs, frame.endMs)} · Native position
      ${formatNumber(frame.startPx)} → ${formatNumber(frame.endPx)} CSS px`))).join('')}</div>
  </article>`).join('')
}

const bundledSources = import.meta.glob<string>('../evidence/*/*.txt', {
  eager: true, query: '?raw', import: 'default',
})

function archiveSources(recording: OpenArchive['recording'], local: boolean) {
  const sources = new Map<string, { anchor: string; content: string }>()
  if (local) return sources
  for (const run of recording.runs) {
    for (const path of [run.source, run.clock.source, ...run.frames.flatMap(frame =>
      [frame.virtual?.source, frame.estimates?.source])]) {
      const match = path?.match(/^(widget\/evidence\/[^\s]+\.txt)(?:$|\s)/)
      if (!match || sources.has(match[1])) continue
      const content = bundledSources[`../${match[1].slice('widget/'.length)}`]
      if (content) sources.set(match[1], { anchor: `source-${sources.size + 1}`, content })
    }
  }
  return sources
}

function archiveEvidence(
  recording: OpenArchive['recording'],
  images: ReadonlyMap<string, string>,
  sources: ReturnType<typeof archiveSources>,
) {
  const source = (label: string) => {
    const path = [...sources.keys()].find(path => label === path || label.startsWith(`${path} `))
    return path ? link(sources.get(path)!.anchor, label) : escape(label)
  }
  return recording.runs.map(run => {
    const alignments = alignmentsForClock(recording.alignments, run.clock.id)
    return `<article id="${anchor('run', run.id)}"><h3>${escape(run.title)}</h3>
      ${item('Manifest', `${run.instrumented ? 'Instrumented' : 'Unmodified'} run · ${escape(run.notes)}`)}
      ${item('Source', source(run.source))}
      ${item('Source', `Clock ${escape(run.clock.id)} · ${escape(run.clock.origin)} · ${source(run.clock.source)}`)}
      ${run.nativeRangePx === undefined ? item('Unknown', 'Native scroll range unavailable.')
        : item('Observation', `Native range ${formatNumber(run.nativeRangePx)} CSS px.`)}
      ${!run.nativeRangePx ? item('Unknown', 'Native percentage unavailable.') : ''}
      ${recording.runs.length > 1 ? recording.runs.filter(other => other !== run).map(other => {
        const alignment = alignments.find(entry => entry.to === other.clock.id)
        return alignment
          ? item('Human judgment', `${alignment.derived ? 'Derived' : 'Manual'} alignment to ${link(anchor('run', other.id), other.title)}
              · ${ms(alignment.offsetMs)} · Origin ${escape(alignment.origin)}`)
          : item('Unknown', `Clock alignment unavailable · ${link(anchor('run', other.id), other.title)}`)
      }).join('') : ''}
      ${run.input.length ? `<details open><summary>Recorded wheel input</summary><ul>${run.input.map(event =>
        `<li>${ms(event.ms)} · ${event.deltaPx > 0 ? '+' : ''}${formatNumber(event.deltaPx)} CSS px</li>`).join('')}</ul></details>`
        : item('Unknown', 'Timestamped wheel input unavailable.')}
      <div class="frames">${run.frames.map(frame => figure(frame.id, images,
        (frame.window ? item('Observation', `Capture window ${windowText(...frame.window)}`)
          : item('Unknown', 'Capture window unavailable.')) +
        (frame.window ? alignments.map(({ to, offsetMs }) => item('Human judgment',
          `Manual window ${windowText(frame.window![0] + offsetMs, frame.window![1] + offsetMs)} on ${escape(to)}`)).join('') : '') +
        (frame.nativePx === undefined ? item('Unknown', 'Native position unavailable.')
          : item('Observation', `Native position ${formatNumber(frame.nativePx)} CSS px.`)) +
        (frame.virtual ? item('Observation',
          `Virtual position ${frame.virtual.position.map(formatNumber).join(' → ')} · Target
           ${frame.virtual.target.map(formatNumber).join(' → ')} controller units · Auto-centering
           ${frame.virtual.autoCenter.map(value => value ? 'on' : 'off').join(' → ')} · ${source(frame.virtual.source)}`)
          : item('Unknown', 'Virtual position unavailable.')) +
        (frame.estimates ? item('Visual estimate', `${escape(frame.estimates.description)} · ${source(frame.estimates.source)}`) : ''),
        frame.gap ?? `JPEG ${frame.file} was not selected.`,
      )).join('')}</div>
    </article>`
  }).join('')
}

function validation(review: ValidationReview | undefined, frameIds: ReadonlySet<string>) {
  if (!review) return item('Unknown', 'No active return validation review was exported.')
  const { results, ruleOrigin, checklist, humanJudgments } = review
  const origin = { checklist: 'Imported checklist', manual: 'Manual rule', 'synthetic-example': 'Synthetic example rule' }
  const { rule } = results
  const sample = (value: (typeof results.rows)[number]['forward']) => {
    if (!value) return 'Unavailable'
    const id = results.source !== 'synthetic' && frameIds.has(value.id) ? frameLink(value.id) : escape(value.id)
    return `${escape(value.visibility ?? 'Unobserved')} · ${id}${value.elapsedWindow ? ` · ${formatNumber(value.offsetPx!)} CSS px · ${windowText(...value.elapsedWindow)} after observed landing` : ''}`
  }
  return `<h3>Return validation</h3>
    ${item('Provenance', results.source === 'synthetic' ? 'Synthetic example evidence' : 'Opened recording evidence')}
    ${item('Expectation', `${origin[ruleOrigin]}
      · ${escape(rule.section)} · ${escape(rule.revision)} · ${escape(rule.control)} visible at or above
      ${formatNumber(rule.thresholdPx)} CSS px.`)}
    ${checklist ? item('Source', `${escape(checklist.file)} · Checklist version ${checklist.version} · Shot ${escape(checklist.shot)}`) : ''}
    ${results.turn ? item(results.source === 'synthetic' ? 'Synthetic example' : 'Observation',
      `Turn at ${formatNumber(results.turn.offsetPx)} CSS px · ${results.turn.visibility}`
      + (results.source === 'tide-court' ? ` · ${results.turn.visibility === (results.turn.offsetPx >= rule.thresholdPx ? 'visible' : 'hidden') ? 'Pass' : 'Fail'} · ${frameLink(results.turn.id)}` : '')) : ''}
    ${item('Rule result', results.comparable ? 'Comparable arrivals.' : 'Comparable arrivals unavailable.')}
    ${results.source === 'recording' ? item('Unknown', recordedArrivalTiming) : ''}
    ${results.source === 'tide-court' ? item('Observation', tideTiming) : ''}
    <div class="table"><table><thead><tr><th scope="col">Sample</th><th scope="col">Forward</th>
      <th scope="col">Return</th><th scope="col">Expected</th><th scope="col">Verdict</th></tr></thead>
      <tbody>${results.rows.map(row => `<tr><th scope="row">${validationSampleLabel(results.source, row.delayMs)}</th>
      <td>${sample(row.forward)}</td><td>${sample(row.reverse)}</td><td>${row.expected}</td>
      <td>${row.verdict}</td></tr>`).join('')}</tbody></table></div>
    ${results.source === 'recording' ? item('Human judgment', 'The forward and return visibility marks come from the reviewer.') : ''}
    ${humanJudgments.map(judgment => item('Recording-wide visual judgment', `${escape(judgment.reviewer)} · ${escape(judgment.note)}`)).join('')}`
}

function interpretations(response: AcceptedAstraResponse) {
  function citation(id: string) {
    const frame = response.localSampleIds.get(id)
    if (frame) return frameLink(frame)
    if (response.excerpt?.id === id) return link('cited-excerpt', 'Source excerpt')
    return 'Evidence unavailable'
  }
  const citedExcerpt = response.excerpt && response.claims.some(claim => claim.sampleIds.includes(response.excerpt!.id))
  return `<aside><h2>Accepted Astra interpretations</h2>
    <p>${escape(response.model)} · Selection ${escape(response.selectionId)} · Revision ${escape(response.recordingRevision)}</p>
    ${response.claims.map(claim => item('Inference', escape(claim.statement)) +
      `<dl><dt>Rationale</dt><dd>${escape(claim.rationale)}</dd>
      <dt>Confidence</dt><dd>${escape(claim.confidence)}</dd>
      <dt>Competing explanation</dt><dd>${escape(claim.competingExplanation)}</dd>
      <dt>Missing evidence</dt><dd>${escape(claim.missingEvidence)}</dd>
      <dt>Evidence</dt><dd>${[...new Set(claim.sampleIds)].map(citation).join(' · ')}</dd></dl>`).join('')}
    ${citedExcerpt ? `<pre id="cited-excerpt">${escape(response.excerpt!.text)}</pre>` : ''}
  </aside>`
}

export async function renderReport(open: OpenRecording | OpenArchive, review?: ValidationReview, response?: AcceptedAstraResponse) {
  const images = new Map(await Promise.all([...open.media].map(async ([id, url]) => {
    const response = await fetch(url)
    return [id, await imageData(await response.blob())] as const
  })))
  const { recording } = open
  const archived = recording.version === 2
  const frameIds = new Set(archived ? recording.runs.flatMap(run => run.frames.map(frame => frame.id))
    : recording.arrivals.flatMap(arrival => arrival.samples.map(frame => frame.id)))
  const archiveFrames = archived ? recording.runs.flatMap(run => run.frames) : []
  const estimates = archiveFrames.filter(frame => frame.estimates).map(frame => item('Visual estimate',
    `${frameLink(frame.id)} · ${escape(frame.estimates!.description)}`)).join('')
  const controller = archiveFrames.filter(frame => frame.virtual)
  const virtual = controller.length ? item('Observation',
    `Virtual controller samples · ${controller.map(frame => frameLink(frame.id)).join(' · ')}`)
    : item('Unknown', 'Virtual controller samples unavailable.')
  const motion = archived
    ? recording.runs.map(run => link(anchor('run', run.id), run.title)).join(' · ')
    : `Matched native offset ${formatNumber(recording.offsetPx)} of ${formatNumber(recording.rangePx)} CSS px ·
      ${link('run-forward', 'Forward arrival')} · ${link('run-reverse', 'Return arrival')}`
  const firstFrame = images.keys().next().value
  const frames = firstFrame ? frameLink(firstFrame, 'Supporting frame') + ' · ' + link('evidence', 'All frames')
    : 'Frame images unavailable.'
  const sources = archived ? archiveSources(recording, open.local) : new Map()
  const coverage = item('Documentation', 'Observations reproduce archive data. Manifest and source entries identify the supplied provenance. Visual estimates and reviewer judgments are attributed separately. Unknown entries describe coverage gaps.')
    + item('Unknown', 'Verified source findings unavailable in the recording.')
    + (archived && open.local ? item('Unknown', 'Original source logs were unavailable in this local import. Source attributions come from the manifest.') : '')
  const tide = review?.recordingId === recording.id ? review?.tide : undefined
  const sections = [
    ['camera', 'Camera trajectories', item('Observation', frames) + (tide
      ? `<p>Dusk camera lock · ${tide.camera}</p>` + item('Observation', `${tideCameraCoverage} ${tide.poseCount} pose samples.`)
      : item('Unknown', 'Camera pose, lens and trajectory measurements unavailable.'))],
    ['scroll', 'Scroll mechanics', item('Observation', motion) + virtual + item('Unknown',
      'Exact arrival and hold timing unavailable where the evidence supplies only capture windows. See the run for clock and alignment coverage.')],
    ['environment', 'Environment and materials', (estimates || item('Unknown', 'Attributed visual estimates unavailable.')) + (tide
      ? `<p>Measured light at the return landing · ${tide.light}</p>`
        + `<p>${tideHoldLightSummary(tide)}</p>`
        + tide.holdDeviations.map(observation => item('Observation', escape(observation))).join('')
        + (tide.lightingSamples ? Object.entries(tide.lightingSamples).map(([leg, sample]) =>
          item('Observation', `${leg} · ${ms(sample.ms)} · lamp ${sample.lamp} · sky mix ${sample.sky}`)).join('') : '')
      : item('Unknown', 'Lighting and material measurements unavailable.'))],
    ['interface', 'Interface choreography', validation(review?.recordingId === recording.id ? review : undefined, frameIds)],
    ['architecture', 'Architecture and assets', item('Unknown', 'Verified scene relationships, components and asset provenance unavailable.')],
    ['performance', 'Rendering performance', item('Unknown', 'GPU measurements unavailable. Capture windows do not measure render work, callback intervals or stalls.')],
  ]
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(recording.title)} · Journey report</title>
  <style>${styles}</style></head>
<body><main><header><p class="eyebrow">Journey report</p><h1>${escape(recording.title)}</h1>
<p>Offline evidence from ${open.local ? 'a local import' : 'the built-in example'} · ${escape(recording.id)}</p>
<nav aria-label="Report contents">${sections.map(([id, title]) => link(id, title)).join('')}
${link('evidence', 'Evidence and sources')}</nav></header>
${sections.map(([id, title, body]) => `<section id="${id}"><h2>${title}</h2>${body}</section>`).join('')}
${response?.claims.length ? interpretations(response) : ''}
<section id="evidence"><h2>Evidence and sources</h2>
  ${coverage}
  ${item('Source', escape(recording.source))}
  ${archived ? archiveEvidence(recording, images, sources) : item('Manifest',
    `${escape(recording.capturedAt)} · ${escape(recording.browser)} · ${recording.viewport.width} ×
    ${recording.viewport.height} CSS px · ${escape(recording.clock)}`) + v1Evidence(recording, images)}
${sources.size ? `<h3>Bundled archive logs</h3>${[...sources].map(([path, entry]) =>
    `<details id="${entry.anchor}" open><summary>${escape(path)}</summary><pre>${escape(entry.content)}</pre></details>`).join('')}` : ''}
</section></main></body></html>`
}
