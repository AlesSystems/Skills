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
