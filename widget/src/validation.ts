export type Visibility = 'visible' | 'hidden'
export type VisibilityRule = {
  section: string
  revision: string
  control: string
  thresholdPx: number
}

type ValidationSample = { id: string; delayMs: number; visibility?: Visibility }
type ValidationStop = { layout: string; offsetPx: number; samples: readonly ValidationSample[] }

export type ValidationEvidence = {
  source: 'recording' | 'synthetic'
  control?: string
  turn?: { id: string; offsetPx: number; visibility: Visibility }
  forward: ValidationStop
  reverse: ValidationStop
}

export const recordedArrivalTiming = 'Actual arrival timing is unknown. The first matching capture is the earliest observed match.'

export function validationSampleLabel(source: ValidationEvidence['source'], delayMs: number) {
  if (delayMs !== 0) return `+${delayMs / 1000} s`
  return source === 'recording' ? 'First matching capture' : 'Arrival timing'
}

type Verdict = 'pass' | 'fail' | 'unknown'

export function validateVisibility(rule: VisibilityRule, evidence: ValidationEvidence) {
  const { forward, reverse } = evidence
  const forwardAbove = forward.offsetPx >= rule.thresholdPx
  const reverseAbove = reverse.offsetPx >= rule.thresholdPx
  const comparable = forward.layout === reverse.layout
    && Math.abs(forward.offsetPx - reverse.offsetPx) <= 1
    && forwardAbove === reverseAbove
  const expected: Visibility = reverseAbove ? 'visible' : 'hidden'

  return {
    source: evidence.source,
    rule,
    observedControl: evidence.control ?? rule.control,
    turn: evidence.turn,
    comparable,
    rows: [0, 1000, 5000].map(delayMs => {
      const first = forward.samples.find(sample => sample.delayMs === delayMs)
      const returned = reverse.samples.find(sample => sample.delayMs === delayMs)
      let verdict: Verdict = 'unknown'
      if (comparable && (!evidence.control || evidence.control === rule.control)) {
        const states = [first?.visibility, returned?.visibility]
        if (states.some(state => state !== undefined && state !== expected)) verdict = 'fail'
        else if (states.every(state => state === expected)) verdict = 'pass'
      }
      return { delayMs, expected, forward: first, reverse: returned, verdict }
    }),
  }
}
