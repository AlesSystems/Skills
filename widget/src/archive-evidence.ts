import type { EvidenceSource } from './evidence'
import type { OpenArchive } from './local'

export function archiveEvidence(open: OpenArchive): EvidenceSource {
  return {
    tracks: open.recording.runs.map(run => {
      const firstInput = run.input.reduce((first, input) => Math.min(first, input.ms), Infinity)
      const origin = run.frames.reduce((first, frame) => Math.min(first, frame.window?.[0] ?? Infinity), firstInput)
      const range = run.nativeRangePx
      return {
        label: run.title,
        approach: 'recorded',
        inputs: run.input.map(input => ({ timeMs: input.ms - origin, signedInputPx: input.deltaPx })),
        samples: run.frames.flatMap(frame => {
          if (!frame.window) return []
          return [{
            localId: frame.id,
            captureMs: { start: frame.window[0] - origin, end: frame.window[1] - origin },
            positionCssPx: frame.nativePx,
            progress: range && frame.nativePx !== undefined ? frame.nativePx / range : undefined,
            frameUrl: open.media.get(frame.id),
            missingFrame: frame.gap ? true : undefined,
          }]
        }),
      }
    }),
  }
}
