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

export function tideEvidence(run: ArchiveRun, media: ReadonlyMap<string, string>, rule?: VisibilityRule): ValidationEvidence {
  function stop(direction: 'forward' | 'turn' | 'return', leg: number) {
    const landing = run.travel?.[leg]
    const nextTravel = run.travel?.[leg + 1]
    const samples = run.frames.flatMap(frame => {
      if (!frame.id.startsWith(direction + '-') || frame.delayMs === undefined) return []
      const { id, delayMs, nativePx, endPx, window, invitation } = frame
      if (!media.has(id) || !landing || !window || nativePx === undefined || nativePx !== endPx
        || Math.abs(nativePx - landing.toPx) > 1
        || window[0] < landing.observedMs + delayMs - clockToleranceMs
        || window[0] > landing.observedMs + delayMs + captureLatenessMs
        || (nextTravel && window[1] > nextTravel.requestedMs + clockToleranceMs)
        || (run.scroll ?? []).some(scroll => scroll.ms >= window[0] - clockToleranceMs
          && scroll.ms <= window[1] + clockToleranceMs && Math.abs(scroll.px - nativePx) > 1)) return []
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
  const turn = stop('turn', 1).samples[0]
  return {
    source: 'tide-court', control: tideContext.control,
    forward: stop('forward', 0), reverse: stop('return', 2),
    turn: turn?.visibility ? { id: turn.id, offsetPx: turn.offsetPx, visibility: turn.visibility } : undefined,
  }
}

export function tideMeasurements(run: ArchiveRun, evidence: ValidationEvidence) {
  const poses = run.poses ?? []
  const arrivalPose = (leg: number) => {
    const landing = run.travel?.[leg]
    const frame = run.frames.find(frame => frame.id === ['forward-0', 'turn-0', 'return-0'][leg])
    const window = frame?.window
    return landing && window && poses.find(pose => pose.ms >= landing.observedMs - clockToleranceMs
      && pose.ms <= window[0] + clockToleranceMs && sameProgress(pose.progress, studioProgress(landing.toPx)))
  }
  const forward = arrivalPose(0)
  const turn = arrivalPose(1)
  const returned = arrivalPose(2)
  const complete = evidence.forward.samples.length === 3 && evidence.reverse.samples.length === 3
  const matrices = poses.filter(pose => pose.world?.length === 16 && pose.projection?.length === 16)
  const baseline = matrices[0]
  const changed = baseline && matrices.some(pose => pose.world!.some((value, i) => value !== baseline.world![i])
    || pose.projection!.some((value, i) => value !== baseline.projection![i]))
  const scroll = run.scroll ?? []
  const coversTravel = scroll.length > 0 && scroll.every((sample, index) => {
    const nextMs = scroll[index + 1]?.ms ?? Infinity
    return poses.some(pose => pose.ms >= sample.ms - clockToleranceMs && pose.ms <= nextMs + clockToleranceMs
      && sameProgress(pose.progress, studioProgress(sample.px)))
  })
  const camera = matrices.length !== poses.length ? 'Unknown' : changed ? 'Fail'
    : complete && run.instrumented && baseline?.progress === 76 && forward && turn && returned
      && coversTravel ? 'Pass' : 'Unknown'
  const light = !forward || !turn || !returned
    || forward.lampIntensity === undefined || turn.lampIntensity === undefined || returned.lampIntensity === undefined
    || forward.skyMix === undefined || turn.skyMix === undefined || returned.skyMix === undefined ? 'Unknown'
    : turn.lampIntensity > forward.lampIntensity && turn.skyMix > forward.skyMix
      && forward.lampIntensity === returned.lampIntensity && forward.skyMix === returned.skyMix ? 'Pass' : 'Fail'
  return {
    camera, light, poseCount: poses.length,
    lightingSamples: forward && turn && returned && light !== 'Unknown' ? {
      forward: { lamp: forward.lampIntensity, sky: forward.skyMix, ms: forward.ms },
      turn: { lamp: turn.lampIntensity, sky: turn.skyMix, ms: turn.ms },
      return: { lamp: returned.lampIntensity, sky: returned.skyMix, ms: returned.ms },
    } : undefined,
  }
}

export const tideCameraCoverage = 'Camera verdict uses recorded dusk world and projection matrices along the sampled crossing. Hold frames document coverage. No camera measurements are inferred from images.'
