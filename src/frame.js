// Molduras da festa. Cada moldura é uma camada (com um "buraco" para a foto)
// que se desenha por cima da câmara ao vivo ou de uma foto. Formato 4:5.
export const W = 1080
export const H = 1350

const PINK = '#c8412b'
const LIME = '#d4a24c'
const VIOLET = '#8a7a5c'
const BG = '#121010'
const CORES = [PINK, LIME, VIOLET, '#e8c77a', '#9fb8a8']

function confetti(ctx, pontos) {
  pontos.forEach(([x, y, r], i) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate((r * Math.PI) / 180)
    ctx.fillStyle = CORES[i % CORES.length]
    ctx.fillRect(-9, -16, 18, 32)
    ctx.restore()
  })
}

function sombra(ctx, txt, x, y, cor, corSombra, d) {
  ctx.fillStyle = corSombra
  ctx.fillText(txt, x + d, y + d)
  ctx.fillStyle = cor
  ctx.fillText(txt, x, y)
}

export const MOLDURAS = [
  {
    id: 'nenhuma',
    nome: 'Normal',
    fundo: BG,
    buraco: { x: 0, y: 0, w: W, h: H, r: 0 },
    desenhar() {},
  },
  {
    id: 'neon',
    nome: '✨ Néon',
    fundo: BG,
    buraco: { x: 40, y: 140, w: W - 80, h: H - 440, r: 36 },
    desenhar(ctx, b) {
      ctx.lineWidth = 10
      ctx.strokeStyle = PINK
      roundRect(ctx, b.x, b.y, b.w, b.h, 36)
      ctx.stroke()
      ctx.lineWidth = 4
      ctx.strokeStyle = LIME
      roundRect(ctx, b.x + 18, b.y + 18, b.w - 36, b.h - 36, 24)
      ctx.stroke()
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      ctx.font = '56px Bungee'
      ctx.fillStyle = PINK
      ctx.fillText('PASSAGEM DE ANO', 40, 74)
      ctx.textAlign = 'right'
      ctx.font = '600 34px Outfit, sans-serif'
      ctx.fillStyle = LIME
      ctx.fillText('31.12 · 23:59', W - 40, 74)
      ctx.textAlign = 'center'
      ctx.font = '210px Bungee'
      sombra(ctx, '26/27', W / 2, H - 140, LIME, PINK, 10)
      confetti(ctx, [
        [70, 1110, 20], [150, 1170, -30], [95, 1260, 50], [990, 1100, -15], [930, 1190, 35],
        [1010, 1270, 70], [200, 1290, -60], [880, 1290, 15], [40, 1190, 80], [1040, 1180, -45],
      ])
    },
  },
  {
    id: 'sixseven',
    nome: '🤷 Six Seven',
    fundo: LIME,
    buraco: { x: 50, y: 50, w: W - 100, h: H - 420, r: 28 },
    desenhar(ctx, b) {
      ctx.lineWidth = 8
      ctx.strokeStyle = BG
      roundRect(ctx, b.x, b.y, b.w, b.h, 28)
      ctx.stroke()
      // Autocolante inclinado no canto da foto
      ctx.save()
      ctx.translate(W - 210, b.y + 110)
      ctx.rotate(0.18)
      ctx.fillStyle = PINK
      roundRect(ctx, -170, -55, 340, 110, 55)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '50px Bungee'
      ctx.fillText('SIX SEVEN', 0, 4)
      ctx.restore()
      // 2(6)/2(7): o 6 e o 7 em destaque
      ctx.textBaseline = 'alphabetic'
      ctx.textAlign = 'left'
      const base = H - 130
      const partes = [['2', 120, BG], ['6', 230, PINK], ['/', 120, BG], ['2', 120, BG], ['7', 230, PINK]]
      const larg = partes.reduce((s, [t, f]) => { ctx.font = `${f}px Bungee`; return s + ctx.measureText(t).width }, 0)
      let x = (W - larg) / 2
      partes.forEach(([t, f, c]) => {
        ctx.font = `${f}px Bungee`
        if (c === PINK) sombra(ctx, t, x, base, PINK, BG, 8)
        else { ctx.fillStyle = c; ctx.fillText(t, x, base) }
        x += ctx.measureText(t).width
      })
      ctx.textAlign = 'center'
      ctx.fillStyle = BG
      // Reduz a letra até caber (os emojis têm larguras diferentes em cada telemóvel)
      const frase = '🤲 passagem de ano mais six seven de sempre'
      let f = 40
      do ctx.font = `600 ${f--}px Outfit, sans-serif`
      while (ctx.measureText(frase).width > W - 100 && f > 20)
      ctx.fillText(frase, W / 2, H - 40)
    },
  },
  {
    id: 'polaroid',
    nome: '📷 Polaroid',
    fundo: '#fbf8f1',
    buraco: { x: 70, y: 70, w: W - 140, h: H - 380, r: 4 },
    desenhar(ctx) {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '120px Bungee'
      sombra(ctx, 'PDA 26/27', W / 2, H - 190, BG, PINK, 6)
      ctx.font = '600 40px Outfit, sans-serif'
      ctx.fillStyle = '#7d766a'
      ctx.fillText('31.12.2026 · a melhor noite do ano', W / 2, H - 80)
    },
  },
  {
    id: 'ressaca',
    nome: '🥴 Amanhã',
    fundo: VIOLET,
    buraco: { x: 40, y: 200, w: W - 80, h: H - 420, r: 36 },
    desenhar(ctx) {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '84px Bungee'
      sombra(ctx, 'AMANHÃ NÃO', W / 2, 100, LIME, BG, 6)
      sombra(ctx, 'ME LEMBRO DISTO', W / 2, H - 140, LIME, BG, 6)
      ctx.font = '600 36px Outfit, sans-serif'
      ctx.fillStyle = '#fff'
      ctx.fillText('01.01.2027 · ressaca oficial 🥴', W / 2, H - 50)
    },
  },
]

// Camada da moldura (fundo + decoração, com o buraco transparente), feita uma vez
const cache = {}
export async function camada(m) {
  if (cache[m.id]) return cache[m.id]
  await Promise.all([document.fonts.load('120px Bungee'), document.fonts.load('600 34px Outfit')])
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  const b = m.buraco
  ctx.fillStyle = m.fundo
  ctx.fillRect(0, 0, W, H)
  ctx.globalCompositeOperation = 'destination-out'
  roundRect(ctx, b.x, b.y, b.w, b.h, b.r)
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'
  m.desenhar(ctx, b)
  return (cache[m.id] = c)
}

// Desenha a fonte (vídeo, imagem ou canvas) dentro do buraco e a moldura por cima.
// Sempre em resolução total para as letras ficarem nítidas no ecrã.
export function compor(canvas, fonte, m, overlay, { espelho = false } = {}) {
  if (canvas.width !== W) canvas.width = W
  if (canvas.height !== H) canvas.height = H
  const ctx = canvas.getContext('2d')
  const b = m.buraco
  const fw = fonte.videoWidth || fonte.width
  const fh = fonte.videoHeight || fonte.height
  ctx.fillStyle = BG
  ctx.fillRect(0, 0, W, H)
  if (fw && fh) {
    const s = Math.max(b.w / fw, b.h / fh)
    const sw = b.w / s, sh = b.h / s
    ctx.save()
    if (espelho) {
      ctx.translate(b.x * 2 + b.w, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(fonte, (fw - sw) / 2, (fh - sh) / 2, sw, sh, b.x, b.y, b.w, b.h)
    ctx.restore()
  }
  ctx.drawImage(overlay, 0, 0)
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
