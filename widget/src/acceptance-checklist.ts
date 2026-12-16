import type { VisibilityRule } from './validation'

type AcceptanceCheck = {
  shot: string
  preconditions: string
  action: string
  expected: VisibilityRule
  sampleTimesMs: readonly number[]
  requiredEvidence: 'matched-visibility-frames'
}

export type AcceptanceChecklist = {
  version: 1
  directionRevision: string
  checks: AcceptanceCheck[]
}

export function readChecklist(text: string): AcceptanceChecklist {
  const input: unknown = JSON.parse(text)
  if (!isObject(input) || input.version !== 1) throw new Error('Unsupported checklist version. Use version 1.')
  const { directionRevision, checks } = input
  if (!hasText(directionRevision) || !Array.isArray(checks) || !checks.length) {
    throw new Error('The checklist needs a direction revision and at least one check.')
  }
  return { version: 1, directionRevision, checks: checks.map(check => readCheck(check, directionRevision)) }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value === value.trim()
}

function readCheck(input: unknown, revision: string): AcceptanceCheck {
  if (!isObject(input)) throw new Error('Each check must be an object.')
  const { shot, section, preconditions, action, expected, sampleTimesMs, requiredEvidence } = input
  if (!hasText(shot) || !hasText(section) || typeof preconditions !== 'string' || !preconditions.trim()
    || typeof action !== 'string' || !action.trim()) {
    throw new Error('Each check needs a shot, section, preconditions and action.')
  }
  if (!isObject(expected) || expected.type !== 'visibility-at-or-above'
    || !hasText(expected.control) || typeof expected.thresholdPx !== 'number'
    || !Number.isFinite(expected.thresholdPx) || expected.thresholdPx < 0
    || !Array.isArray(sampleTimesMs) || sampleTimesMs.length !== 3
    || sampleTimesMs[0] !== 0 || sampleTimesMs[1] !== 1000 || sampleTimesMs[2] !== 5000
    || requiredEvidence !== 'matched-visibility-frames') {
    throw new Error('Unsupported check. Use a visibility threshold and matched visibility frames at 0, 1000 and 5000 ms.')
  }
  return {
    shot, preconditions: preconditions.trim(), action: action.trim(), sampleTimesMs, requiredEvidence,
    expected: { section, revision, control: expected.control, thresholdPx: expected.thresholdPx },
  }
}
