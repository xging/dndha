import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_UPLOAD_BYTES, readImageAsWebp } from './imageUpload'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const stubCanvas = (width: number, height: number, encoded: string) => {
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width, height, close: vi.fn() })))
  const drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
  } as unknown as never)
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(encoded)
  return drawImage
}

describe('readImageAsWebp', () => {
  it('converts to WebP and scales the longest side down', async () => {
    const drawImage = stubCanvas(3000, 1500, 'data:image/webp;base64,AAAA')
    const file = new File(['png'], 'hero.png', { type: 'image/png' })

    expect(await readImageAsWebp(file, 600)).toBe('data:image/webp;base64,AAAA')
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 600, 300)
  })

  it('keeps the smaller original when the browser cannot encode WebP', async () => {
    stubCanvas(100, 100, `data:image/png;base64,${'A'.repeat(500)}`)
    const file = new File(['jpg'], 'hero.jpg', { type: 'image/jpeg' })

    expect(await readImageAsWebp(file, 600)).toMatch(/^data:image\/jpeg/)
  })

  it('rejects unsupported types and oversized files', async () => {
    const gif = new File(['gif'], 'hero.gif', { type: 'image/gif' })
    await expect(readImageAsWebp(gif, 600)).rejects.toThrow('JPEG, PNG, or WebP')

    const huge = new File(['png'], 'hero.png', { type: 'image/png' })
    Object.defineProperty(huge, 'size', { value: MAX_UPLOAD_BYTES + 1 })
    await expect(readImageAsWebp(huge, 600)).rejects.toThrow('15 MB')
  })
})
