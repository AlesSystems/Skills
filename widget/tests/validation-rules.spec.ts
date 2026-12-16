import { expect, test } from '@playwright/test'
import { validateVisibility, type ValidationEvidence } from '../src/validation'

const rule = { section: 'Dusk', revision: 'v1', control: 'Arrange a visit', thresholdPx: 4500 }
const delays = [0, 1000, 5000]
const evidence: ValidationEvidence = {
  source: 'synthetic',
  forward: {
    layout: 'desktop',
    offsetPx: 4100,
    samples: delays.map(delayMs => ({ delayMs, id: `forward-${delayMs}`, visibility: 'hidden' })),
  },
  reverse: {
    layout: 'desktop',
    offsetPx: 4101,
    samples: delays.map(delayMs => ({ delayMs, id: `return-${delayMs}`, visibility: 'visible' })),
  },
}

test('flags a persistent invitation at all three monitored delays', () => {
  const { rows } = validateVisibility(rule, evidence)
  expect(rows.map(({ delayMs, verdict, reverse }) => [delayMs, verdict, reverse?.id])).toEqual([
    [0, 'fail', 'return-0'], [1000, 'fail', 'return-1000'], [5000, 'fail', 'return-5000'],
  ])
})

test('rejects offset, layout and threshold mismatches', () => {
  const cases: Array<[typeof rule, typeof evidence.reverse]> = [
    [rule, { ...evidence.reverse, offsetPx: 4101.01 }],
    [rule, { ...evidence.reverse, layout: 'portrait' }],
    [{ ...rule, thresholdPx: 4101 }, evidence.reverse],
  ]
  for (const [candidate, reverse] of cases) {
    const result = validateVisibility(candidate, { ...evidence, reverse })
    expect(result.comparable).toBe(false)
    expect(result.rows.map(row => row.verdict)).toEqual(['unknown', 'unknown', 'unknown'])
  }
})

test('retains a visible violation when later evidence is missing', () => {
  const { rows } = validateVisibility(rule, {
    ...evidence,
    reverse: { ...evidence.reverse, samples: evidence.reverse.samples.slice(0, 1) },
  })
  expect(rows.map(row => row.verdict)).toEqual(['fail', 'unknown', 'unknown'])
})
