import { useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import type { EvidenceSelection, EvidenceSample } from './evidence'

const model = 'gpt-6.3-astra'
const nonempty = z.string().refine(value => value.trim().length > 0)
const responseSchema = z.object({
  recordingRevision: nonempty,
  selectionId: nonempty,
  model: nonempty,
  claims: z.array(z.object({
    statement: nonempty,
    sampleIds: z.array(z.string().min(1)).min(1),
    rationale: nonempty,
    confidence: z.enum(['low', 'medium', 'high']),
    competingExplanation: nonempty,
    missingEvidence: nonempty,
  })),
})

export type AcceptedAstraResponse = z.infer<typeof responseSchema> & EvidenceSelection & { excerpt?: { id: string; text: string } }
export type AstraResponseObserver = (response: AcceptedAstraResponse | undefined) => void

export function AstraResponseImport({ selection, samples, excerpt, onResponseChange }: {
  selection: EvidenceSelection
  samples: readonly EvidenceSample[]
  excerpt?: { id: string; text: string }
  onResponseChange?: AstraResponseObserver
}) {
  const [response, setResponse] = useState<AcceptedAstraResponse>()
  const [status, setStatus] = useState('')
  const generation = useRef(0)
  useEffect(() => () => { ++generation.current }, [])
  useEffect(() => {
    if (!response || !onResponseChange) return
    onResponseChange(response)
    return () => onResponseChange(undefined)
  }, [response, onResponseChange])

  function clear(message: string) {
    ++generation.current
    setResponse(undefined)
    setStatus(message)
  }

  async function importResponse(file: File) {
    clear('Reading response…')
    const current = generation.current
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('Choose a response file of 2 MiB or less.')
      const result = responseSchema.safeParse(JSON.parse(await file.text()))
      if (current !== generation.current) return
      if (!result.success) throw new Error('The response is missing required fields or claim citations.')
      const data = result.data
      if (data.model !== model) throw new Error('This selection requires Astra 6.3 (gpt-6.3-astra).')
      if (data.recordingRevision !== selection.recordingRevision) throw new Error('The response belongs to a different recording revision.')
      if (data.selectionId !== selection.selectionId) throw new Error('The response belongs to a different evidence selection.')
      for (const claim of data.claims) {
        if (claim.sampleIds.some(id => !selection.localSampleIds.has(id) && id !== excerpt?.id)) {
          throw new Error('The response cites evidence outside this selection.')
        }
      }
      setResponse({ ...data, excerpt, localSampleIds: selection.localSampleIds })
      setStatus(data.claims.length ? '' : 'Astra returned no claims for this selection.')
    } catch (failure) {
      if (current !== generation.current) return
      setStatus(failure instanceof SyntaxError ? 'The response file contains invalid JSON.'
        : failure instanceof Error ? failure.message : 'Could not read the response file.')
    }
  }

  function citation(id: string) {
    if (excerpt?.id === id) return <a href={`#astra-evidence-${id}`}>Verified source excerpt</a>
    const localId = selection.localSampleIds.get(id)
    const sample = samples.find(item => item.localId === localId)
    return sample?.frameUrl
      ? <a href={sample.frameUrl} target="_blank" rel="noopener noreferrer">{localId}</a>
      : <a href={`#astra-evidence-${id}`}>{localId}</a>
  }

  const citedIds = new Set(response?.claims.flatMap(claim => claim.sampleIds))
  return <section aria-label="Astra 6.3 interpretation">
    <h3>Astra 6.3 interpretation</h3>
    <p>Save the preview, then attach it in a fresh Codex chat using Astra 6.3. Review the evidence and check the destination’s retention terms before sharing. Import the JSON response while this preview is open.</p>
    <details>
      <summary>Response format</summary>
      <p>Copy recordingRevision and selectionId exactly from the preview. Use evidence IDs from the preview for sampleIds. Keep uncertain outcomes unknown.</p>
      <pre className="evidence-json" tabIndex={0}>{JSON.stringify({
        recordingRevision: selection.recordingRevision,
        selectionId: selection.selectionId,
        model,
        claims: [{
          statement: 'Interpretation',
          sampleIds: [selection.localSampleIds.keys().next().value],
          rationale: 'What the cited evidence supports',
          confidence: 'low',
          competingExplanation: 'Another possible explanation',
          missingEvidence: 'What would resolve the uncertainty',
        }],
      }, null, 2)}</pre>
    </details>
    <div className="evidence-controls">
      <label>Import Astra response <input type="file" accept=".json,application/json" onChange={event => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        if (file) void importResponse(file)
      }} /></label>
      {(response || status) && <button className="secondary" onClick={() => clear('')}>Clear Astra response</button>}
    </div>
    {status && <p role="status">{status}</p>}
    {response?.claims.length ? <ol>
      {response.claims.map((claim, index) => <li key={index}>
        <h4>{claim.statement}</h4>
        <dl>
          <dt>Rationale</dt><dd>{claim.rationale}</dd>
          <dt>Confidence</dt><dd>{claim.confidence}</dd>
          <dt>Competing explanation</dt><dd>{claim.competingExplanation}</dd>
          <dt>Missing evidence</dt><dd>{claim.missingEvidence}</dd>
        </dl>
        <ul aria-label="Cited evidence">{[...new Set(claim.sampleIds)].map(id => <li key={id}>{citation(id)}</li>)}</ul>
      </li>)}
    </ol> : null}
    {excerpt && citedIds.has(excerpt.id) && <div id={`astra-evidence-${excerpt.id}`} tabIndex={-1}>
      <h4>Verified source excerpt</h4>
      <pre className="evidence-json">{excerpt.text}</pre>
    </div>}
    {[...citedIds].map(id => {
      const sample = samples.find(item => item.localId === selection.localSampleIds.get(id))
      if (!sample || sample.frameUrl) return null
      return <div key={id} id={`astra-evidence-${id}`} tabIndex={-1}>
        <h4>{sample.localId}</h4>
        <p>Capture window {sample.captureMs.start}–{sample.captureMs.end} ms. Frame unavailable.</p>
        {sample.positionCssPx !== undefined && <p>Position {sample.positionCssPx} CSS px</p>}
        {sample.progress !== undefined && <p>Progress {sample.progress * 100}%</p>}
      </div>
    })}
  </section>
}
