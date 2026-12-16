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
  forward: ValidationStop
  reverse: ValidationStop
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
    comparable,
    rows: [0, 1000, 5000].map(delayMs => {
      const first = forward.samples.find(sample => sample.delayMs === delayMs)
      const returned = reverse.samples.find(sample => sample.delayMs === delayMs)
      let verdict: Verdict = 'unknown'
      if (comparable) {
        const states = [first?.visibility, returned?.visibility]
        if (states.some(state => state !== undefined && state !== expected)) verdict = 'fail'
        else if (states.every(state => state === expected)) verdict = 'pass'
      }
      return { delayMs, expected, forward: first, reverse: returned, verdict }
    }),
  }
}
