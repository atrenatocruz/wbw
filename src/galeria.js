import exifr from 'exifr/dist/lite.esm.js'
import { addPhoto } from './store.js'
import { loadImage } from './frame.js'

// Reduz a foto para no máximo 1280px, para poupar espaço e dados
async function shrink(file) {
  const img = await loadImage(file)
  const s = Math.min(1, 1280 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * s)
  c.height = Math.round(img.height * s)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8))
}

// Hora em que a foto foi tirada (EXIF); se não houver, a data do ficheiro
async function takenAt(file) {
  try {
    const d = (await exifr.parse(file, ['DateTimeOriginal']))?.DateTimeOriginal
    if (d instanceof Date && !isNaN(d)) return d
  } catch {}
  return new Date(file.lastModified || Date.now())
}

// Envia várias fotos da galeria do telemóvel; devolve quantas falharam
export async function enviarDaGaleria(files, name, onFalta) {
  let falhas = 0
  let falta = files.length
  for (const f of files) {
    try {
      if (await addPhoto(await shrink(f), name, await takenAt(f)) === 'falhou') falhas++
    } catch {
      falhas++
    }
    onFalta?.(--falta)
  }
  return falhas
}
