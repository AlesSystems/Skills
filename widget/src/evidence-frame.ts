export const maskFields = ['Left', 'Top', 'Width', 'Height'] as const
export type Mask = Record<typeof maskFields[number], string>
export const fullMask: Mask = { Left: '0', Top: '0', Width: '100', Height: '100' }

export function validMask(mask: Mask) {
  return maskFields.every(field => mask[field] !== '' && Number(mask[field]) >= 0)
    && Number(mask.Width) > 0 && Number(mask.Height) > 0
    && Number(mask.Left) + Number(mask.Width) <= 100
    && Number(mask.Top) + Number(mask.Height) <= 100
}

export async function exportFrame(url: string, masks: readonly Mask[]) {
  const image = new Image()
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const pixels = canvas.getContext('2d')
  if (!pixels) throw new Error('Could not render the frame.')
  pixels.drawImage(image, 0, 0)
  pixels.fillStyle = '#000'
  for (const mask of masks) {
    const left = Math.floor(Number(mask.Left) / 100 * canvas.width)
    const top = Math.floor(Number(mask.Top) / 100 * canvas.height)
    const right = Math.ceil((Number(mask.Left) + Number(mask.Width)) / 100 * canvas.width)
    const bottom = Math.ceil((Number(mask.Top) + Number(mask.Height)) / 100 * canvas.height)
    pixels.fillRect(left, top, right - left, bottom - top)
  }
  const png = canvas.toDataURL('image/png')
  if (!png.startsWith('data:image/png;base64,')) throw new Error('Could not encode the frame.')
  return png
}
