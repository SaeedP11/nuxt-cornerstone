import type { CornerstoneLibs } from '../../../src/runtime/types'

// Synthetic examples only. Keep these out of the DICOM instance registry.
export const demoTiles = [0, 1, 2, 3, 15]

export function tileStyle(tile: number) {
  // Inset each tile by 1% on both sides to avoid bleeding from its neighbours.
  const position = (index: number) => (index * 102 + 1) / (408 - 100) * 100
  return { backgroundPosition: `${position(tile % 4)}% ${position(Math.floor(tile / 4))}%` }
}

export async function demoStack(core: CornerstoneLibs['core']) {
  const atlas = new Image()
  atlas.src = '/demo.png'
  await atlas.decode()
  const canvas = document.createElement('canvas')
  const size = 312
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  return demoTiles.map((tile, index) => {
    const id = `example:brain-${tile}`
    if (core.cache.isLoaded(id)) return id
    context.drawImage(atlas, Math.round(tile % 4 * atlas.width / 4), Math.round(Math.floor(tile / 4) * atlas.height / 4), size, size, 0, 0, size, size)
    const pixels = context.getImageData(0, 0, size, size).data
    const scalarData = new Uint8Array(size * size)
    for (let i = 0; i < scalarData.length; i++) scalarData[i] = pixels[i * 4]!
    core.utilities.genericMetadataProvider.add(id, {
      type: core.Enums.MetadataModules.GENERAL_SERIES,
      metadata: { modality: 'MR' },
    })
    core.imageLoader.createAndCacheLocalImage(id, {
      dimensions: [size, size],
      spacing: [240 / size, 240 / size],
      origin: [0, 0, index * 5],
      frameOfReferenceUID: 'demo-brain',
      scalarData,
      onCacheAdd(image) {
        image.windowCenter = 128
        image.windowWidth = 256
      },
    })
    return id
  })
}
