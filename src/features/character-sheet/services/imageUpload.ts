const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024
export const PORTRAIT_MAX_SIDE = 512
export const FULL_BODY_MAX_SIDE = 1600
const WEBP_QUALITY = 0.85

function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Could not read this image.'))
    }
    reader.onerror = () => reject(new Error('Could not read this image.'))
    reader.readAsDataURL(blob)
  })
}

/** Validates an uploaded picture, scales it down and returns it as a WebP data URL. */
export async function readImageAsWebp(file: File, maxSide: number): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Please choose a JPEG, PNG, or WebP image.')
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image must be 15 MB or smaller.')
  }

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Could not read this image. Try another file.')
  }

  try {
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Could not process this image.')
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

    // Browsers that cannot encode WebP (Safari) return PNG here instead.
    const encoded = canvas.toDataURL('image/webp', WEBP_QUALITY)
    if (encoded.startsWith('data:image/webp')) {
      if (file.type !== 'image/webp' || scale < 1) return encoded
    }
    // Avoid re-encoding a fitting WebP, or inflating a photo into a PNG.
    const original = await readAsDataUrl(file)
    return original.length <= encoded.length ? original : encoded
  } finally {
    bitmap.close()
  }
}
