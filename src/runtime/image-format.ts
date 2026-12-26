// Identify browser image containers independently of a filename or MIME hint.
// A container alone says nothing about the medical imaging modality.
export const imageTypes = {
  PNG: 'image/png',
  JPEG: 'image/jpeg',
  WEBP: 'image/webp',
  GIF: 'image/gif',
  BMP: 'image/bmp',
  AVIF: 'image/avif',
} as const

export type ImageFormat = keyof typeof imageTypes

export function imageFormat(bytes: Uint8Array): ImageFormat | undefined {
  // The DICOM preamble may itself contain a thumbnail signature.
  if (bytes[128] === 68 && bytes[129] === 73 && bytes[130] === 67 && bytes[131] === 77) return
  const starts = (...signature: number[]) => signature.every((value, i) => bytes[i] === value)
  const head = String.fromCharCode(...bytes.subarray(0, 12))
  if (starts(137, 80, 78, 71, 13, 10, 26, 10)) return 'PNG'
  if (starts(255, 216, 255)) return 'JPEG'
  if (head.startsWith('RIFF') && head.endsWith('WEBP')) return 'WEBP'
  if (/^GIF8[79]a/.test(head)) return 'GIF'
  if (head.startsWith('BM') && bytes.length >= 26 && bytes[6] === 0 && bytes[7] === 0) return 'BMP'
  if (/^ftypavi[fs]$/.test(head.slice(4))) return 'AVIF'
}

export function zipSignature(bytes: Uint8Array) {
  return bytes[0] === 80 && bytes[1] === 75 && ((bytes[2] === 3 && bytes[3] === 4) || (bytes[2] === 5 && bytes[3] === 6))
}
