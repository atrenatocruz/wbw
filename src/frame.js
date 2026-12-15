// Desenha a foto com a moldura 26/27 num canvas 1080x1350 (formato Instagram 4:5)
export const W = 1080
export const H = 1350

const PINK = '#ff3ea5'
const LIME = '#c6ff3d'
const VIOLET = '#6b4cff'
const BG = '#14081f'
const CORES = [PINK, LIME, VIOLET, '#ffd23e', '#3ee0ff']

export async function drawFramed(canvas, img) {
  await Promise.all([document.fonts.load('120px Bungee'), document.fonts.load('600 34px Outfit')])
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W, H)

  // Foto dentro da moldura, cortada para preencher (cover)
  const pad = 40
  const top = 140
  const bottom = 300
  const bx = pad, by = top, bw = W - pad * 2, bh = H - top - bottom
  const s = Math.max(bw / img.width, bh / img.height)
  const sw = bw / s, sh = bh / s
  ctx.save()
  roundRect(ctx, bx, by, bw, bh, 36)
  ctx.clip()
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, bx, by, bw, bh)
  ctx.restore()

  // Contorno néon
  ctx.lineWidth = 10
  ctx.strokeStyle = PINK
  roundRect(ctx, bx, by, bw, bh, 36)
  ctx.stroke()
  ctx.lineWidth = 4
  ctx.strokeStyle = LIME
  roundRect(ctx, bx + 18, by + 18, bw - 36, bh - 36, 24)
  ctx.stroke()

  // Topo
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.font = '56px Bungee'
  ctx.fillStyle = PINK
  ctx.fillText('PASSAGEM DE ANO', pad, top / 2 + 4)
  ctx.textAlign = 'right'
  ctx.font = '600 34px Outfit, sans-serif'
  ctx.fillStyle = LIME
  ctx.fillText('31.12 · 23:59', W - pad, top / 2 + 4)

  // Fundo: 26/27 grande com sombra rosa
  ctx.textAlign = 'center'
  ctx.font = '210px Bungee'
  const ty = H - bottom / 2 + 10
  ctx.fillStyle = PINK
  ctx.fillText('26/27', W / 2 + 10, ty + 10)
  ctx.fillStyle = LIME
  ctx.fillText('26/27', W / 2, ty)

  // Confetti fixo nos cantos
  const pontos = [
    [70, 1110, 20], [150, 1170, -30], [95, 1260, 50], [990, 1100, -15], [930, 1190, 35],
    [1010, 1270, 70], [200, 1290, -60], [880, 1290, 15], [40, 1190, 80], [1040, 1180, -45],
  ]
  pontos.forEach(([x, y, r], i) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate((r * Math.PI) / 180)
    ctx.fillStyle = CORES[i % CORES.length]
    ctx.fillRect(-9, -16, 18, 32)
    ctx.restore()
  })
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = url
  })
}
