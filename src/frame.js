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


// Ajuda: reduz a letra até o texto caber na largura
function caber(ctx, txt, max, fonte, tam) {
  do ctx.font = fonte(tam--)
  while (ctx.measureText(txt).width > max && tam > 12)
}
// Ajuda: parte o texto em linhas que cabem na largura
function linhas(ctx, txt, max) {
  const out = []
  let l = ''
  txt.split(' ').forEach((p) => {
    const t = l ? `${l} ${p}` : p
    if (ctx.measureText(t).width > max && l) { out.push(l); l = p } else l = t
  })
  if (l) out.push(l)
  return out
}
// Código de barras sempre igual (aleatório com semente)
function barras(ctx, x, y, w, h, cor, semente = 7) {
  let r = semente
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280)
  ctx.fillStyle = cor
  let px = x
  while (px < x + w) {
    const bw = 2 + Math.floor(rnd() * 7)
    if (rnd() > 0.35) ctx.fillRect(px, y, bw, h)
    px += bw + 3
  }
}
function fita(ctx, x, y, w, ang) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(ang)
  ctx.fillStyle = 'rgba(232, 199, 122, .75)'
  ctx.fillRect(-w / 2, -26, w, 52)
  ctx.restore()
}
const SERIF = (t, it = false) => `${it ? 'italic ' : ''}${t}px "Instrument Serif", Georgia, serif`
const CREME = '#f3ead8'
const VERMELHO = '#c8412b'
const MONO = (t, b = false) => `${b ? 'bold ' : ''}${t}px "Courier New", ui-monospace, monospace`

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
    nome: '✨ Festa',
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
    id: 'revista',
    nome: '📰 Revista',
    fundo: BG,
    buraco: { x: 0, y: 0, w: W, h: H, r: 0 },
    desenhar(ctx) {
      // Escurece em cima e em baixo para as letras se lerem
      let g = ctx.createLinearGradient(0, 0, 0, 420)
      g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, 420)
      g = ctx.createLinearGradient(0, H - 620, 0, H)
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.8)')
      ctx.fillStyle = g; ctx.fillRect(0, H - 620, W, 620)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      ctx.font = '600 26px Outfit, sans-serif'
      ctx.fillStyle = CREME
      ctx.fillText('EDIÇÃO ESPECIAL  ·  Nº 26/27  ·  GRÁTIS PARA AMIGOS', W / 2, 52)
      caber(ctx, 'Noitada', W - 60, (t) => SERIF(t), 300)
      ctx.fillStyle = CREME
      ctx.fillText('Noitada', W / 2, 290)
      // Chamadas da capa
      ctx.textAlign = 'left'
      const x = 56
      ctx.fillStyle = VERMELHO
      roundRect(ctx, x, H - 470, 230, 52, 8); ctx.fill()
      ctx.fillStyle = CREME
      ctx.font = '32px Bungee'
      ctx.fillText('EXCLUSIVO', x + 18, H - 432)
      ctx.font = SERIF(64, true)
      linhas(ctx, 'As fotos que amanhã vão ser apagadas', 720).forEach((l, i) => ctx.fillText(l, x, H - 340 + i * 64))
      ctx.font = '800 34px Outfit, sans-serif'
      ctx.fillStyle = LIME
      ctx.fillText('Resoluções 2027: já falhámos 3', x, H - 160)
      ctx.fillStyle = CREME
      ctx.fillText('Quem trouxe o gelo? A investigação', x, H - 108)
      // Código de barras com preço
      ctx.fillStyle = '#fff'
      ctx.fillRect(W - 210, H - 200, 160, 130)
      barras(ctx, W - 198, H - 188, 136, 78, BG, 11)
      ctx.fillStyle = BG
      ctx.font = MONO(22, true)
      ctx.textAlign = 'center'
      ctx.fillText('0,00 €', W - 130, H - 84)
    },
  },
  {
    id: 'ultimahora',
    nome: '📺 Última hora',
    fundo: BG,
    buraco: { x: 0, y: 0, w: W, h: H, r: 0 },
    desenhar(ctx) {
      ctx.textBaseline = 'middle'
      // Em direto
      ctx.fillStyle = VERMELHO
      roundRect(ctx, 40, 40, 250, 64, 10); ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.beginPath(); ctx.arc(76, 72, 11, 0, Math.PI * 2); ctx.fill()
      ctx.font = '30px Bungee'
      ctx.textAlign = 'left'
      ctx.fillText('EM DIRETO', 100, 74)
      ctx.fillStyle = 'rgba(0,0,0,.6)'
      roundRect(ctx, W - 210, 40, 170, 64, 10); ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.font = '34px Bungee'
      ctx.fillText('23:59', W - 125, 74)
      // Rodapé de notícia
      ctx.fillStyle = VERMELHO
      ctx.fillRect(0, H - 330, 470, 76)
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'left'
      ctx.font = '44px Bungee'
      ctx.fillText('ÚLTIMA HORA', 40, H - 290)
      ctx.fillStyle = CREME
      ctx.fillRect(0, H - 254, W, 150)
      ctx.fillStyle = BG
      ctx.font = '800 46px Outfit, sans-serif'
      const t = linhas(ctx, 'Convidado garante que «em 2027 é que é»', W - 80)
      t.forEach((l, i) => ctx.fillText(l, 40, H - 220 + i * 54 + (t.length === 1 ? 26 : 0)))
      ctx.fillStyle = BG
      ctx.fillRect(0, H - 104, W, 104)
      ctx.fillStyle = LIME
      ctx.fillRect(0, H - 104, 150, 104)
      ctx.fillStyle = BG
      ctx.font = '40px Bungee'
      ctx.fillText('PDA', 30, H - 50)
      ctx.fillStyle = CREME
      caber(ctx, 'Gelo esgota às 23h · Pista declarada zona de risco', W - 210, (t) => MONO(t, true), 30)
      ctx.fillText('Gelo esgota às 23h · Pista declarada zona de risco', 176, H - 50)
    },
  },
  {
    id: 'procurado',
    nome: '🤠 Procurado',
    fundo(ctx) {
      ctx.fillStyle = '#e6d6b4'
      ctx.fillRect(0, 0, W, H)
      const g = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 900)
      g.addColorStop(0, 'rgba(90,60,20,0)'); g.addColorStop(1, 'rgba(90,60,20,.45)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, W, H)
    },
    buraco: { x: 160, y: 300, w: W - 320, h: 700, r: 0 },
    desenhar(ctx, b) {
      const tinta = '#3b2a17'
      ctx.strokeStyle = tinta
      ctx.lineWidth = 8
      ctx.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = tinta
      caber(ctx, 'PROCURADO', W - 120, (t) => `${t}px Bungee`, 150)
      ctx.fillText('PROCURADO', W / 2, 200)
      ctx.font = '800 36px Outfit, sans-serif'
      ctx.fillText('V I V O   O U   D E   R E S S A C A', W / 2, 262)
      ctx.font = SERIF(66, true)
      ctx.fillText('por roubar o último shot', W / 2, 1100)
      ctx.fillStyle = '#8f2a1c'
      caber(ctx, 'RECOMPENSA: 1 BOLO-REI', W - 120, (t) => `${t}px Bungee`, 62)
      ctx.fillText('RECOMPENSA: 1 BOLO-REI', W / 2, 1210)
      ctx.fillStyle = tinta
      ctx.font = '600 28px Outfit, sans-serif'
      ctx.fillText('Visto pela última vez perto das bebidas', W / 2, 1280)
      // Pregos
      ;[[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]].forEach(([x, y]) => {
        ctx.fillStyle = '#6b6258'; ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#a39887'; ctx.beginPath(); ctx.arc(x - 4, y - 4, 6, 0, Math.PI * 2); ctx.fill()
      })
    },
  },
  {
    id: 'bilhete',
    nome: '🎟️ Bilhete VIP',
    fundo: CREME,
    buraco: { x: 60, y: 60, w: W - 120, h: 900, r: 20 },
    desenhar(ctx, b) {
      // Picotado com os entalhes dos lados
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      ;[0, W].forEach((x) => { ctx.beginPath(); ctx.arc(x, 1010, 36, 0, Math.PI * 2); ctx.fill() })
      ctx.restore()
      ctx.strokeStyle = 'rgba(18,16,16,.35)'
      ctx.setLineDash([14, 12]); ctx.lineWidth = 4
      ctx.beginPath(); ctx.moveTo(60, 1010); ctx.lineTo(W - 60, 1010); ctx.stroke()
      ctx.setLineDash([])
      // Carimbo VIP em cima da foto
      ctx.save()
      ctx.translate(b.x + b.w - 150, b.y + 150)
      ctx.rotate(-0.22)
      ctx.fillStyle = 'rgba(18,16,16,.35)'
      ctx.beginPath(); ctx.arc(0, 0, 112, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = LIME; ctx.lineWidth = 7
      ctx.beginPath(); ctx.arc(0, 0, 104, 0, Math.PI * 2); ctx.stroke()
      ctx.lineWidth = 3
      ctx.beginPath(); ctx.arc(0, 0, 88, 0, Math.PI * 2); ctx.stroke()
      ctx.fillStyle = LIME
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = '64px Bungee'
      ctx.fillText('VIP', 0, 6)
      ctx.font = '800 20px Outfit, sans-serif'
      ctx.fillText('ADMITE UM', 0, 56)
      ctx.restore()
      // Texto do bilhete
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = BG
      ctx.font = '72px Bungee'
      ctx.fillText('ENTRADA VIP', 70, 1110)
      ctx.font = '800 28px Outfit, sans-serif'
      ctx.fillStyle = '#5a5248'
      ctx.fillText('PDA 26/27  ·  31 DEZ  ·  PORTAS ÀS 21H', 72, 1160)
      ctx.font = '600 28px Outfit, sans-serif'
      ctx.fillText('Mesa: a do canto  ·  Dress code: o que estiver lavado', 72, 1208)
      ctx.font = SERIF(42, true)
      ctx.fillStyle = '#9a6f22'
      ctx.fillText('Válido para 1 pessoa e meia ressaca', 72, 1275)
      barras(ctx, W - 230, 1060, 160, 150, BG, 27)
      ctx.font = MONO(22, true)
      ctx.fillStyle = BG
      ctx.textAlign = 'center'
      ctx.fillText('Nº 002027', W - 150, 1245)
    },
  },
  {
    id: 'talao',
    nome: '🧾 Talão',
    fundo(ctx) {
      ctx.fillStyle = BG
      ctx.fillRect(0, 0, W, H)
      // Papel com as pontas em serrilha
      const x0 = 110, x1 = W - 110, y0 = 50, y1 = H - 40, d = 22
      ctx.fillStyle = '#fbf8f1'
      ctx.beginPath()
      ctx.moveTo(x0, y0)
      for (let x = x0; x < x1; x += d * 2) { ctx.lineTo(x + d, y0 + d); ctx.lineTo(x + d * 2, y0) }
      ctx.lineTo(x1, y1)
      for (let x = x1; x > x0; x -= d * 2) { ctx.lineTo(x - d, y1 - d); ctx.lineTo(x - d * 2, y1) }
      ctx.closePath()
      ctx.fill()
    },
    buraco: { x: 160, y: 110, w: W - 320, h: 600, r: 0 },
    desenhar(ctx) {
      const tinta = '#111'
      ctx.fillStyle = tinta
      ctx.textBaseline = 'alphabetic'
      ctx.textAlign = 'center'
      ctx.font = MONO(36, true)
      ctx.fillText('PDA 26/27 · TALÃO Nº 2027', W / 2, 780)
      ctx.font = MONO(28, true)
      ctx.fillText('31/12/2026   23:59   MESA 1', W / 2, 822)
      const sep = (y) => { ctx.textAlign = 'center'; ctx.fillText('- - - - - - - - - - - - - - - - - - - -', W / 2, y) }
      sep(862)
      const linha = (a, v, y, b = false) => {
        ctx.font = MONO(34, true)
        ctx.textAlign = 'left'; ctx.fillText(a, 170, y)
        ctx.textAlign = 'right'; ctx.fillText(v, W - 170, y)
      }
      linha('Shots', '7', 910)
      linha('Passas', '12', 954)
      linha('Promessas p/ 2027', '∞', 998)
      linha('Dignidade', '0,00 €', 1042)
      ctx.font = MONO(28, true); sep(1084)
      linha('TOTAL', 'NOITE ÉPICA', 1134, true)
      ctx.font = MONO(24, true)
      ctx.textAlign = 'center'
      ctx.fillText('Não aceitamos devoluções de memórias', W / 2, 1186)
      barras(ctx, W / 2 - 180, 1210, 360, 60, tinta, 3)
      ctx.fillText('Obrigado e volte em 2028', W / 2, 1296)
    },
  },
  {
    id: 'resolucoes',
    nome: '📝 Resoluções',
    fundo(ctx) {
      ctx.fillStyle = CREME
      ctx.fillRect(0, 0, W, H)
      // Linhas de caderno
      ctx.strokeStyle = 'rgba(212,162,76,.35)'
      ctx.lineWidth = 2
      for (let y = 980; y < H; y += 74) { ctx.beginPath(); ctx.moveTo(0, y + 30); ctx.lineTo(W, y + 30); ctx.stroke() }
      ctx.strokeStyle = 'rgba(200,65,43,.45)'
      ctx.beginPath(); ctx.moveTo(120, 900); ctx.lineTo(120, H); ctx.stroke()
    },
    buraco: { x: 70, y: 70, w: W - 140, h: 800, r: 6 },
    desenhar(ctx, b) {
      fita(ctx, b.x + 60, b.y + 10, 200, -0.5)
      fita(ctx, b.x + b.w - 60, b.y + 10, 200, 0.5)
      ctx.textBaseline = 'alphabetic'
      ctx.textAlign = 'left'
      ctx.fillStyle = BG
      ctx.font = SERIF(84, true)
      ctx.fillText('Resoluções 2027', 150, 975)
      const itens = [['Ir ao ginásio', false], ['Beber menos', false], ['Tirar esta foto', true]]
      itens.forEach(([t, feito], i) => {
        const y = 1052 + i * 74
        ctx.strokeStyle = BG; ctx.lineWidth = 4
        ctx.strokeRect(150, y - 36, 40, 40)
        if (feito) {
          ctx.strokeStyle = VERMELHO; ctx.lineWidth = 8
          ctx.beginPath(); ctx.moveTo(152, y - 18); ctx.lineTo(168, y); ctx.lineTo(200, y - 46); ctx.stroke()
        }
        ctx.fillStyle = BG
        ctx.font = SERIF(54, true)
        ctx.fillText(t, 218, y)
      })
      ctx.font = '600 26px Outfit, sans-serif'
      ctx.fillStyle = '#7d766a'
      ctx.fillText('1 de 3 já está. Bom começo.', 150, 1290)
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
    id: 'meet67',
    nome: '🤲 Foto com o 6-7',
    fundo: BG,
    buraco: { x: 40, y: 40, w: W - 80, h: H - 300, r: 24 },
    imagem: '/molduras/miudo67.jpg',
    desenhar(ctx, b, img) {
      // Autocolante com o miúdo do 6-7, ao lado de quem tira a foto
      if (img) {
        const h = 540, w = h * img.width / img.height
        ctx.save()
        ctx.translate(W - w / 2 - 40, b.y + b.h - h / 2 - 20)
        ctx.rotate(0.05)
        ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 10
        ctx.fillStyle = '#fff'
        roundRect(ctx, -w / 2 - 14, -h / 2 - 14, w + 28, h + 28, 30); ctx.fill()
        ctx.shadowColor = 'transparent'
        ctx.save(); roundRect(ctx, -w / 2, -h / 2, w, h, 20); ctx.clip()
        ctx.drawImage(img, -w / 2, -h / 2, w, h)
        ctx.restore()
        ctx.restore()
      }
      // faixa de baixo
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillStyle = LIME
      ctx.font = '84px Bungee'
      ctx.fillText('MEET & GREET', W / 2, H - 175)
      ctx.fillStyle = CREME
      ctx.font = '600 40px Outfit, sans-serif'
      ctx.fillText('com o miúdo do six seven 🤲', W / 2, H - 95)
      ctx.fillStyle = '#8a7a5c'
      ctx.font = '600 26px Outfit, sans-serif'
      ctx.fillText('PDA 26/27 · edição limitada', W / 2, H - 45)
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
  await Promise.all([
    document.fonts.load('120px Bungee'),
    document.fonts.load('600 34px Outfit'),
    document.fonts.load('800 34px Outfit'),
    document.fonts.load('60px "Instrument Serif"'),
    document.fonts.load('italic 60px "Instrument Serif"'),
  ])
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  const b = m.buraco
  if (typeof m.fundo === 'function') m.fundo(ctx)
  else {
    ctx.fillStyle = m.fundo
    ctx.fillRect(0, 0, W, H)
  }
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = '#000'
  roundRect(ctx, b.x, b.y, b.w, b.h, b.r)
  ctx.fill()
  ctx.globalCompositeOperation = 'source-over'
  const img = m.imagem ? await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = m.imagem }) : null
  m.desenhar(ctx, b, img)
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
