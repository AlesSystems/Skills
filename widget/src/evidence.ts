import type { OpenRecording } from './local'
import { alignArrival } from './recording'

export type EvidenceSample = {
  localId: string
  captureMs: { start: number; end: number }
  positionCssPx?: number
  progress?: number
  frameUrl?: string
  missingFrame?: true
}

export type EvidenceSource = {
  tracks: readonly {
    label: string
    approach: 'forward' | 'reverse' | 'recorded'
    input?: { timeMs: number; signedInputPx: number }
    inputs?: readonly { timeMs: number; signedInputPx: number }[]
    samples: readonly EvidenceSample[]
  }[]
}

export type EvidenceSelection = {
  recordingRevision: string
  selectionId: string
  localSampleIds: ReadonlyMap<string, string>
}

export function roomEvidence(open: OpenRecording): EvidenceSource {
  return {
    tracks: open.recording.arrivals.map(arrival => {
      const aligned = alignArrival(arrival)
      return {
        label: arrival.direction === 'forward' ? 'Forward arrival' : 'Reverse arrival',
        approach: arrival.direction,
        input: { timeMs: 0, signedInputPx: aligned.signedInputPx },
        samples: aligned.frames.map(frame => ({
          localId: frame.id,
          captureMs: { start: frame.relativeStartMs, end: frame.relativeEndMs },
          positionCssPx: frame.startPx,
          progress: frame.startPx / open.recording.rangePx,
          frameUrl: open.media.get(frame.id),
        })),
      }
    }),
  }
}
