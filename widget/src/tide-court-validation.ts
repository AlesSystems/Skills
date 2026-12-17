import { formatNumber } from './format'
import type { ArchiveRun } from './archive-recording'
import type { VisibilityRule, ValidationEvidence } from './validation'

export const tideContext = {
  section: 'Dusk', revision: 'tide-court-v2', control: 'Arrange a visit',
}

export const tideTiming = 'Delays are capture targets. Windows are elapsed from the first observed native landing. Exact arrival and display times are unknown.'

// The checked-in exporter uses the page's sub-millisecond performance clock.
const clockToleranceMs = 1
// A capture filed against a target must start close to it. This is an archive
// acceptance window, separate from display time and reversal performance.
const captureLatenessMs = 100
const studioProgress = (px: number) => 32 + px / 100
const sameProgress = (a: number, b: number) => Math.abs(a - b) < 1e-8

const legs = [
  { prefix: 'forward', fromPx: 4400, toPx: 5000, delays: [0, 1000, 5000] },
  { prefix: 'turn', fromPx: 5000, toPx: 6400, delays: [0] },
  { prefix: 'return', fromPx: 6400, toPx: 5000, delays: [0, 1000, 5000] },
] as const

const near = (a: number, b: number) => Math.abs(a - b) <= 1

function approvedRoute(run: ArchiveRun) {
  const travel = run.travel
  return run.revision === tideContext.revision && run.nativeRangePx !== undefined && near(run.nativeRangePx, 6800)
    && travel?.length === legs.length && legs.every((leg, index) => {
      const current = travel[index]
      const previous = travel[index - 1]
      return near(current.fromPx, leg.fromPx) && near(current.toPx, leg.toPx)
        && Math.sign(current.toPx - current.fromPx) === Math.sign(leg.toPx - leg.fromPx)
        && current.requestedMs <= current.observedMs
        && (!previous || previous.observedMs < current.requestedMs)
    })
}

export function tideEvidence(run: ArchiveRun, media: ReadonlyMap<string, string>, rule?: VisibilityRule): ValidationEvidence {
  const route = approvedRoute(run)
  function stop(leg: number) {
    const { prefix, delays } = legs[leg]
    const landing = route ? run.travel?.[leg] : undefined
    const nextTravel = run.travel?.[leg + 1]
    const candidates = run.frames.filter(frame => frame.id.startsWith(prefix + '-'))
    const samples = delays.flatMap(delayMs => {
      const matches = candidates.filter(frame => frame.delayMs === delayMs)
      const frame = matches[0]
      if (matches.length !== 1 || frame.id !== prefix + '-' + delayMs) return []
      const { id, nativePx, endPx, window, invitation } = frame
      if (!media.has(id) || !landing || !window || nativePx === undefined || nativePx !== endPx
        || !near(nativePx, landing.toPx)
        || window[0] < landing.observedMs + delayMs - clockToleranceMs
        || window[0] > landing.observedMs + delayMs + captureLatenessMs
        || (nextTravel && window[1] > nextTravel.requestedMs + clockToleranceMs)
        || (run.scroll ?? []).some(scroll => scroll.ms >= landing.observedMs
          && scroll.ms <= window[1] + clockToleranceMs && !near(scroll.px, landing.toPx))) return []
      const elapsedWindow: [number, number] = [window[0] - landing.observedMs, window[1] - landing.observedMs]
      const visibility = invitation === undefined || !rule
        || (nativePx >= rule.thresholdPx) !== (landing.toPx >= rule.thresholdPx)
        ? undefined : invitation ? 'visible' as const : 'hidden' as const
      return [{ id, delayMs, offsetPx: nativePx, visibility, elapsedWindow }]
    })
    return {
      layout: run.viewport ? `${run.viewport.width} × ${run.viewport.height}` : run.id,
      offsetPx: run.viewport ? samples.find(sample => sample.delayMs === 0)?.offsetPx : undefined,
      samples,
    }
  }
  const turn = stop(1).samples[0]
  return {
    source: 'tide-court', control: tideContext.control,
    forward: stop(0), reverse: stop(2),
    turn: turn?.visibility ? { id: turn.id, offsetPx: turn.offsetPx, visibility: turn.visibility } : undefined,
  }
}

export function tideMeasurements(run: ArchiveRun, evidence: ValidationEvidence) {
  const poses = run.poses ?? []
  const route = approvedRoute(run)
  const arrivalPose = (leg: number) => {
    const landing = route ? run.travel?.[leg] : undefined
    const frame = run.frames.find(frame => frame.id === legs[leg].prefix + '-0' && frame.delayMs === 0)
    const window = frame?.window
    return landing && window && poses.find(pose => pose.ms >= landing.observedMs - clockToleranceMs
      && pose.ms <= window[0] + clockToleranceMs && sameProgress(pose.progress, studioProgress(landing.toPx)))
  }
  const arrivals = legs.map((_, index) => arrivalPose(index))
  const [forward, turn, returned] = arrivals
  const complete = evidence.forward.samples.length === 3 && evidence.reverse.samples.length === 3
  const matrices = poses.filter(pose => pose.world?.length === 16 && pose.projection?.length === 16)
  const baseline = matrices[0]
  const changed = baseline && matrices.some(pose => pose.world!.some((value, i) => value !== baseline.world![i])
    || pose.projection!.some((value, i) => value !== baseline.projection![i]))
  const scroll = run.scroll ?? []
  const travel = run.travel ?? []
  const coversTravel = route && scroll.length === run.input.length + 1
    && poses.every((pose, index) => index === 0 || pose.ms >= poses[index - 1].ms)
    && near(scroll[0].px, travel[0].fromPx) && scroll[0].ms < travel[0].requestedMs
    && scroll.every((sample, index) => {
      const previous = scroll[index - 1]
      const next = scroll[index + 1]
      const observed = poses.some(pose => pose.ms >= sample.ms - clockToleranceMs && (!next || pose.ms < next.ms)
        && sameProgress(pose.progress, studioProgress(sample.px)))
      if (!observed) return false
      if (!previous) return true
      const input = run.input[index - 1]
      const nextInput = run.input[index]
      const leg = travel.find(leg => input.ms >= leg.requestedMs && input.ms <= leg.observedMs + clockToleranceMs)
      return leg && sample.ms > previous.ms && input.ms <= sample.ms + clockToleranceMs
        && sample.ms <= leg.observedMs + clockToleranceMs && (!nextInput || sample.ms < nextInput.ms)
        && Math.sign(input.deltaPx) === Math.sign(leg.toPx - leg.fromPx)
        && near(sample.px - previous.px, input.deltaPx)
    })
    && travel.every(leg => {
      const crossing = scroll.filter(sample => sample.ms >= leg.requestedMs && sample.ms <= leg.observedMs + clockToleranceMs)
      return crossing.length > 1 && near(crossing.at(-1)!.px, leg.toPx)
        && crossing.slice(0, -1).every(sample => sample.px > Math.min(leg.fromPx, leg.toPx)
          && sample.px < Math.max(leg.fromPx, leg.toPx))
    })
  const camera = !route || matrices.length !== poses.length ? 'Unknown' : changed ? 'Fail'
    : complete && run.instrumented && forward && turn && returned && coversTravel ? 'Pass' : 'Unknown'
  const light = !forward || !turn || !returned
    || forward.lampIntensity === undefined || turn.lampIntensity === undefined || returned.lampIntensity === undefined
    || forward.skyMix === undefined || turn.skyMix === undefined || returned.skyMix === undefined ? 'Unknown'
    : turn.lampIntensity > forward.lampIntensity && turn.skyMix > forward.skyMix
      && forward.lampIntensity === returned.lampIntensity && forward.skyMix === returned.skyMix ? 'Pass' : 'Fail'
  const holdDeviations = legs.flatMap(({ prefix }, index) => {
    const arrival = arrivals[index]
    const landing = travel[index]
    if (!arrival || !landing) return []
    const departure = scroll.find(sample => sample.ms >= landing.observedMs
      && !near(sample.px, landing.toPx))
    const holdEnd = Math.min(departure?.ms ?? Infinity, travel[index + 1]?.requestedMs ?? Infinity)
    return poses.flatMap(pose => {
      if (pose.ms <= arrival.ms || pose.ms >= holdEnd
        || !sameProgress(pose.progress, studioProgress(landing.toPx))) return []
      const lamp = pose.lampIntensity !== undefined && arrival.lampIntensity !== undefined
        && pose.lampIntensity !== arrival.lampIntensity
      const sky = pose.skyMix !== undefined && arrival.skyMix !== undefined && pose.skyMix !== arrival.skyMix
      if (!lamp && !sky) return []
      const values = [
        lamp && `lamp ${formatNumber(pose.lampIntensity!)} (landing ${formatNumber(arrival.lampIntensity!)})`,
        sky && `sky mix ${formatNumber(pose.skyMix!)} (landing ${formatNumber(arrival.skyMix!)})`,
      ].filter(Boolean).join(' · ')
      const label = prefix[0].toUpperCase() + prefix.slice(1)
      return [`${label} hold · ${formatNumber(pose.ms - landing.observedMs)} ms after observed landing · ${values}`]
    })
  })
  return {
    camera, light, poseCount: poses.length, holdDeviations,
    lightingSamples: forward && turn && returned && light !== 'Unknown' ? {
      forward: { lamp: forward.lampIntensity, sky: forward.skyMix, ms: forward.ms },
      turn: { lamp: turn.lampIntensity, sky: turn.skyMix, ms: turn.ms },
      return: { lamp: returned.lampIntensity, sky: returned.skyMix, ms: returned.ms },
    } : undefined,
  }
}

export const tideCameraCoverage = 'Camera verdict uses recorded dusk world and projection matrices along the sampled crossing. Hold frames document coverage. No camera measurements are inferred from images.'

export function tideHoldLightSummary(measurements: ReturnType<typeof tideMeasurements>) {
  return `Measured light during holds · ${measurements.holdDeviations.length ? 'Fail' : 'Unknown'}`
}
