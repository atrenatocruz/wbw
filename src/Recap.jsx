import { useEffect, useRef, useState } from 'react'
import { listPessoas, listPhotos, listReactions, photoUrl, premios } from './store.js'
import { CATEGORIAS, fasePremios } from './Premios.jsx'
import Emoji from './Emoji.jsx'
import Ic from './Ic.jsx'
import { eAnfitriao } from './anfitriao.js'

// O recap abre a todos no dia 1 às 10h (o anfitrião vê antes)
export const RECAP = new Date(2027, 0, 1, 10)
export const recapAberto = () => new Date() >= RECAP || eAnfitriao()

const MEIA_NOITE = new Date(2027, 0, 1)
const DURA = 5000

// Junta tudo o que o recap mostra
function montar(fotos, reacoes, pessoas, prem) {
  const nReac = (f) => reacoes.filter((r) => r.photo_id === f.id).length
  const porPessoa = {}
  fotos.forEach((f) => { porPessoa[f.name] = (porPessoa[f.name] || 0) + 1 })
  const [fotografo, nFotos] = Object.entries(porPessoa).sort((a, b) => b[1] - a[1])[0] || []
  const top = [...fotos].sort((a, b) => nReac(b) - nReac(a)).filter((f) => nReac(f) > 0).slice(0, 3)
  const primeira = fotos.find((f) => new Date(f.taken_at) >= MEIA_NOITE)

  let vencedores = []
  if (prem && fasePremios(prem.fase) === 'revelada') {
    vencedores = CATEGORIAS.map((c) => {
      const n = {}
      prem.votos.filter((v) => v.categoria === c.id).forEach((v) => { n[v.alvo] = (n[v.alvo] || 0) + 1 })
      const max = Math.max(0, ...Object.values(n))
      return { ...c, quem: Object.keys(n).filter((k) => n[k] === max).join(' & ') }
    }).filter((c) => c.quem)
  }
  const nomes = new Set([...pessoas.map((p) => p.name), ...fotos.map((f) => f.name)])
  return {
    numeros: { fotos: fotos.length, pessoas: nomes.size, reacoes: reacoes.length },
    fotografo: fotografo && { nome: fotografo, n: nFotos, capa: fotos.filter((f) => f.name === fotografo).sort((a, b) => nReac(b) - nReac(a))[0] },
    top: top.map((f) => ({ ...f, n: nReac(f) })),
    primeira,
    vencedores,
  }
}

export default function Recap({ onClose }) {
  const [d, setD] = useState(null)
  const [i, setI] = useState(0)
  const [aPartilhar, setAPartilhar] = useState(false)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    Promise.all([listPhotos(), listReactions(), listPessoas().catch(() => []), premios().catch(() => null)])
      .then(([f, r, p, pr]) => setD(montar(f, r, p, pr)))
      .catch(() => setD(montar([], [], [], null)))
    return () => { document.body.style.overflow = '' }
  }, [])

  const slides = d ? [
    { id: 'capa' },
    d.fotografo && { id: 'fotografo', img: d.fotografo.capa },
    ...d.top.map((f, n) => ({ id: `top${n}`, img: f, top: n + 1 })),
    d.primeira && { id: 'primeira', img: d.primeira },
    d.vencedores.length > 0 && { id: 'premios' },
    { id: 'fim' },
  ].filter(Boolean) : []

  // Avança sozinho; o último fica parado
  const ultimo = i >= slides.length - 1
  useEffect(() => {
    if (!d || ultimo) return
    const t = setTimeout(() => setI((x) => x + 1), DURA)
    return () => clearTimeout(t)
  }, [i, d, ultimo])

  const tocar = (e) => {
    if (e.target.closest('button')) return
    const esq = e.clientX < window.innerWidth / 3
    setI((x) => Math.max(0, Math.min(slides.length - 1, x + (esq ? -1 : 1))))
  }

  const partilhar = async () => {
    setAPartilhar(true)
    try {
      const blob = await imagemRecap(d)
      const file = new File([blob], 'recap-pda-2627.png', { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'PDA 26/27' })
      else {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = file.name
        a.click()
      }
    } catch { /* cancelou */ }
    setAPartilhar(false)
  }

  const s = slides[i]
  return (
    <div className="recap" onClick={tocar}>
      <div className="recap-barras">
        {slides.map((x, n) => (
          <span key={x.id}><i className={n < i ? 'cheia' : n === i && !ultimo ? 'a-encher' : n === i ? 'cheia' : ''} key={n === i ? i : 'x'} /></span>
        ))}
      </div>
      <button className="recap-fechar" onClick={onClose} aria-label="Fechar"><Ic n="fechar" /></button>

      {!d && <div className="recap-slide"><p className="recap-kicker">A preparar o recap…</p></div>}

      {s && (
        <div key={s.id} className={`recap-slide ${s.img ? 'com-foto' : ''}`}>
          {s.img && <img className="recap-fundo" src={photoUrl(s.img.path)} alt="" />}

          {s.id === 'capa' && (
            <>
              <p className="recap-kicker">Recap da noite</p>
              <h2>A nossa passagem para 2027</h2>
              <div className="recap-numeros">
                <div><b>{d.numeros.fotos}</b>fotos</div>
                <div><b>{d.numeros.pessoas}</b>pessoas</div>
                <div><b>{d.numeros.reacoes}</b>reações</div>
              </div>
            </>
          )}
          {s.id === 'fotografo' && (
            <div className="recap-legenda">
              <Emoji e="📸" />
              <p className="recap-kicker">Paparazzi da noite</p>
              <h2>{d.fotografo.nome}</h2>
              <p>{d.fotografo.n} {d.fotografo.n === 1 ? 'foto' : 'fotos'} tiradas</p>
            </div>
          )}
          {s.top && (
            <div className="recap-legenda">
              <span className="recap-lugar">#{s.top}</span>
              <p className="recap-kicker">{s.top === 1 ? 'A foto da noite' : 'Das mais amadas'}</p>
              <h2>{s.img.n} {s.img.n === 1 ? 'reação' : 'reações'}</h2>
              <p>por {s.img.name}</p>
            </div>
          )}
          {s.id === 'primeira' && (
            <div className="recap-legenda">
              <Emoji e="🎉" />
              <p className="recap-kicker">Primeira foto de 2027</p>
              <h2>{new Date(s.img.taken_at).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}</h2>
              <p>por {s.img.name}</p>
            </div>
          )}
          {s.id === 'premios' && (
            <>
              <p className="recap-kicker">Prémios da noite</p>
              <ul className="recap-premios">
                {d.vencedores.map((c) => <li key={c.id}><Emoji e={c.icon} /><span>{c.nome}</span><b>{c.quem}</b></li>)}
              </ul>
            </>
          )}
          {s.id === 'fim' && (
            <>
              <Emoji e="🥳" className="recap-grande" />
              <h2>Feliz 2027!</h2>
              <p className="recap-kicker">Obrigado por esta noite</p>
              <button className="cta" onClick={partilhar} disabled={aPartilhar}>
                {aPartilhar ? 'A preparar…' : <><Ic n="partilhar" /> Partilhar recap</>}
              </button>
              <button className="ghost" onClick={() => setI(0)}>Ver outra vez</button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// Imagem 1080x1920 para os stories
async function imagemRecap(d) {
  await document.fonts.ready
  const W = 1080, H = 1920
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')
  const fundo = g.createLinearGradient(0, 0, 0, H)
  fundo.addColorStop(0, '#2a2420'); fundo.addColorStop(.45, '#121010'); fundo.addColorStop(1, '#121010')
  g.fillStyle = fundo; g.fillRect(0, 0, W, H)
  g.textAlign = 'center'

  g.fillStyle = '#d4a24c'; g.font = '84px Bungee'; g.fillText('PDA 26/27', W / 2, 190)
  g.fillStyle = '#a89f8e'; g.font = '600 40px Outfit'; g.fillText('RECAP DA NOITE', W / 2, 260)

  let y = 320
  const capa = d.top[0] || d.fotografo?.capa
  if (capa) {
    try {
      const img = await createImageBitmap(await (await fetch(photoUrl(capa.path))).blob())
      const fw = 760, fh = 900, fx = (W - fw) / 2
      const esc = Math.max(fw / img.width, fh / img.height)
      g.save()
      g.beginPath(); g.roundRect(fx, y, fw, fh, 48); g.clip()
      g.drawImage(img, fx + (fw - img.width * esc) / 2, y + (fh - img.height * esc) / 2, img.width * esc, img.height * esc)
      g.restore()
      g.strokeStyle = '#c8412b'; g.lineWidth = 8
      g.beginPath(); g.roundRect(fx, y, fw, fh, 48); g.stroke()
      y += fh + 60
    } catch { y += 40 }
  }

  const nums = [[d.numeros.fotos, 'fotos'], [d.numeros.pessoas, 'pessoas'], [d.numeros.reacoes, 'reações']]
  nums.forEach(([n, t], k) => {
    const x = W / 2 + (k - 1) * 300
    g.fillStyle = '#c8412b'; g.font = '96px Bungee'; g.fillText(String(n), x, y + 90)
    g.fillStyle = '#a89f8e'; g.font = '600 36px Outfit'; g.fillText(t, x, y + 140)
  })
  y += 220

  g.font = '600 40px Outfit'
  d.vencedores.slice(0, 4).forEach((v) => {
    g.fillStyle = '#a89f8e'; g.fillText(v.nome, W / 2, y)
    g.fillStyle = '#ffffff'; g.font = '800 46px Outfit'; g.fillText(v.quem, W / 2, y + 54)
    g.font = '600 40px Outfit'
    y += 120
  })

  g.fillStyle = '#d4a24c'; g.font = '56px Bungee'; g.fillText('FELIZ 2027!', W / 2, H - 110)
  return new Promise((r) => c.toBlob(r, 'image/png'))
}
