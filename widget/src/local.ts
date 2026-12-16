import { readArchive, type ArchiveAlignment, type ArchiveRecording } from './archive-recording'
import { readRecording, type Recording } from './recording'

export type OpenRecording = {
  recording: Recording
  manifest: string
  media: ReadonlyMap<string, string>
  local: boolean
}

export type OpenArchive = Omit<OpenRecording, 'recording'> & {
  recording: ArchiveRecording
  rawManifest: Record<string, unknown> & { alignments: ArchiveAlignment[] }
}

export function closeRecording(open: OpenRecording | OpenArchive) {
  URL.revokeObjectURL(open.manifest)
  for (const url of open.media.values()) URL.revokeObjectURL(url)
}

const exampleFiles = new Map<string, Blob>()

export async function openJourney(files?: File[], example: 'room' | 'atmos' | 'igloo' = 'room'): Promise<OpenRecording | OpenArchive> {
  const local = files !== undefined
  const byName = new Map(files?.map(file => [file.name, file]))
  if (files && byName.size !== files.length) throw new Error('Choose files with unique names.')
  const manifests = files?.filter(file => /\.json$/i.test(file.name))
  if (manifests && manifests.length !== 1) throw new Error('Choose one JSON manifest and its JPEGs.')

  async function get(name: string) {
    if (files) {
      const file = byName.get(name)
      if (!file) throw new Error(`Missing evidence file ${name}.`)
      return file
    }
    const cached = exampleFiles.get(`${example}/${name}`)
    if (cached) return cached
    const response = await fetch(`${import.meta.env.BASE_URL}recordings/${example}/${name}`)
    if (!response.ok) throw new Error(`Could not load ${name}.`)
    const blob = await response.blob()
    exampleFiles.set(`${example}/${name}`, blob)
    return blob
  }

  const original = manifests?.[0] ?? await get('recording.json')
  let recording: Recording | ArchiveRecording
  let rawManifest: OpenArchive['rawManifest'] | undefined
  try {
    const contents = await original.text()
    const value = JSON.parse(contents)
    if (value?.version === 2) {
      recording = readArchive(value)
      rawManifest = value
    } else recording = readRecording(contents)
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error('Choose a valid JSON recording manifest.')
    throw error
  }
  const frames = recording.version === 1
    ? recording.arrivals.flatMap(({ samples }) => samples)
    : recording.runs.flatMap(({ frames }) => frames)
  const mediaFiles = frames.flatMap(({ id, file }) => {
    if (!file || (recording.version === 2 && local && !byName.has(file))) return []
    return [{ id, file }]
  })
  const sources = await Promise.all(mediaFiles.map(async frame => {
    const file = await get(frame.file)
    const header = new Uint8Array(await file.slice(0, 3).arrayBuffer())
    if (header[0] !== 255 || header[1] !== 216 || header[2] !== 255) {
      throw new Error(`Evidence file ${frame.file} must be a JPEG.`)
    }
    const jpeg = file.slice(0, file.size, 'image/jpeg')
    try {
      const decoded = await createImageBitmap(jpeg)
      decoded.close()
    } catch {
      throw new Error(`Evidence file ${frame.file} could not be decoded as JPEG.`)
    }
    return [frame.id, jpeg] as const
  }))
  const resources = {
    local,
    manifest: URL.createObjectURL(original.slice(0, original.size, 'application/json')),
    media: new Map(sources.map(([id, blob]) => [id, URL.createObjectURL(blob)])),
  }
  return recording.version === 1 ? { ...resources, recording } : { ...resources, recording, rawManifest: rawManifest! }
}

export function isArchive(open: OpenRecording | OpenArchive): open is OpenArchive {
  return open.recording.version === 2
}
