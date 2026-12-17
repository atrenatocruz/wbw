// Recorte de pessoas (MediaPipe): devolve um canvas só com as pessoas, fundo transparente.
// O modelo e o wasm estão em /public/mediapipe, nada vem de fora.
import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision'

let seg = null
let aCarregar = null
export function prepararRecorte() {
  if (!aCarregar) {
    aCarregar = (async () => {
      const fs = await FilesetResolver.forVisionTasks('/mediapipe')
      const opcoes = (delegate) => ({
        baseOptions: { modelAssetPath: '/mediapipe/selfie_segmenter.tflite', delegate },
        runningMode: 'VIDEO',
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      })
      seg = await ImageSegmenter.createFromOptions(fs, opcoes('GPU')).catch(() => ImageSegmenter.createFromOptions(fs, opcoes('CPU')))
      // Aquece o modelo já (a primeira vez é lenta), para a câmara não engasgar
      const c = document.createElement('canvas')
      c.width = c.height = 64
      c.getContext('2d').fillRect(0, 0, 64, 64)
      recortar(c)
      return seg
    })().catch((e) => { aCarregar = null; throw e })
  }
  return aCarregar
}

let ultimo = 0
const mascara = document.createElement('canvas')
let dados = null
export function recortar(fonte, destino = document.createElement('canvas')) {
  if (!seg) return null
  const w = fonte.videoWidth || fonte.width
  const h = fonte.videoHeight || fonte.height
  if (!w || !h) return null
  let t = performance.now()
  if (t <= ultimo) t = ultimo + 1
  ultimo = t
  const r = seg.segmentForVideo(fonte, t)
  const m = r.confidenceMasks?.[0]
  if (!m) { r.close?.(); return null }
  const conf = m.getAsFloat32Array()
  if (mascara.width !== m.width || mascara.height !== m.height) {
    mascara.width = m.width
    mascara.height = m.height
    dados = null
  }
  const mctx = mascara.getContext('2d')
  if (!dados) dados = mctx.createImageData(m.width, m.height)
  const px = dados.data
  for (let i = 0; i < conf.length; i++) {
    const a = Math.min(1, Math.max(0, (conf[i] - 0.25) / 0.5)) // corte suave
    px[i * 4 + 3] = a * 255
  }
  mctx.putImageData(dados, 0, 0)
  r.close?.()
  if (destino.width !== w) destino.width = w
  if (destino.height !== h) destino.height = h
  const ctx = destino.getContext('2d')
  ctx.globalCompositeOperation = 'source-over'
  ctx.clearRect(0, 0, w, h)
  ctx.drawImage(fonte, 0, 0, w, h)
  ctx.globalCompositeOperation = 'destination-in'
  ctx.filter = 'blur(2px)'
  ctx.drawImage(mascara, 0, 0, w, h)
  ctx.filter = 'none'
  ctx.globalCompositeOperation = 'source-over'
  return destino
}
