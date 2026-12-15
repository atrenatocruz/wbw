import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MOLDURAS, W, H, camada, compor, loadImage } from './frame.js'
import { addPhoto, online } from './store.js'

export default function Foto({ name, disparo, desafio, onDesafioFeito }) {
  const canvas = useRef(null)
  const video = useRef(null)
  const fonte = useRef(null) // foto tirada ou da galeria
  const toque = useRef(0)
  const ficheiro = useRef(null)
  const ultimoDisparo = useRef(disparo)
  const [estado, setEstado] = useState('camara') // 'camara' | 'foto' | 'sem-camara'
  const [frente, setFrente] = useState(false)
  const [idx, setIdx] = useState(0)
  const [overlay, setOverlay] = useState(null)
  const [erro, setErro] = useState('')
  const [envio, setEnvio] = useState('') // '', 'a enviar', 'enviada'
  const m = MOLDURAS[idx]

  useEffect(() => {
    let ok = true
    camada(m).then((c) => ok && setOverlay(c))
    return () => { ok = false }
  }, [m])

  // Câmara ao vivo com a moldura por cima
  useEffect(() => {
    if (estado !== 'camara' || !overlay) return
    if (!navigator.mediaDevices?.getUserMedia) return setEstado('sem-camara')
    let stream, raf, parar = false
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: frente ? 'user' : 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    }).then(async (s) => {
      if (parar) return s.getTracks().forEach((t) => t.stop())
      stream = s
      video.current.srcObject = s
      await video.current.play()
      const loop = () => {
        compor(canvas.current, video.current, m, overlay, { espelho: frente })
        raf = requestAnimationFrame(loop)
      }
      loop()
    }).catch(() => !parar && setEstado('sem-camara'))
    return () => {
      parar = true
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [estado, frente, overlay, m])

  // Foto parada: volta a desenhar em alta resolução quando muda a moldura
  useEffect(() => {
    if (estado === 'foto' && overlay && fonte.current) compor(canvas.current, fonte.current, m, overlay)
  }, [estado, overlay, m])

  const disparar = () => {
    const v = video.current
    if (!v.videoWidth) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    const ctx = c.getContext('2d')
    if (frente) {
      ctx.translate(c.width, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(v, 0, 0)
    fonte.current = c
    setEnvio('')
    setEstado('foto')
  }

  // A bola do menu: tira a foto, volta à câmara ou abre a câmara do telemóvel
  useEffect(() => {
    if (disparo === ultimoDisparo.current) return
    ultimoDisparo.current = disparo
    if (estado === 'camara') disparar()
    else if (estado === 'foto') setEstado('camara')
    else ficheiro.current?.click()
  })

  const escolher = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      fonte.current = await loadImage(file)
      setErro('')
      setEnvio('')
      setEstado('foto')
    } catch {
      setErro('Não deu para abrir essa foto. Tenta outra.')
    }
  }

  const escolherMoldura = (i) => {
    setIdx((i + MOLDURAS.length) % MOLDURAS.length)
    setEnvio('')
  }
  const swipe = {
    onTouchStart: (e) => { toque.current = e.touches[0].clientX },
    onTouchEnd: (e) => {
      const dx = e.changedTouches[0].clientX - toque.current
      if (Math.abs(dx) > 50) escolherMoldura(idx + (dx < 0 ? 1 : -1))
    },
  }

  const blob = () => new Promise((r) => canvas.current.toBlob(r, 'image/jpeg', 0.92))
  const nome = () => `pda-26-27-${Date.now()}.jpg`

  const guardar = async () => {
    const url = URL.createObjectURL(await blob())
    const a = document.createElement('a')
    a.href = url
    a.download = nome()
    a.click()
    URL.revokeObjectURL(url)
  }

  const podePartilhar = typeof navigator.canShare === 'function'
  const partilhar = async () => {
    const f = new File([await blob()], nome(), { type: 'image/jpeg' })
    if (navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {})
    else guardar()
  }

  const timeline = async () => {
    setEnvio('a enviar')
    try {
      await addPhoto(await blob(), name, new Date(), desafio?.txt ?? null)
      setEnvio('enviada')
      onDesafioFeito?.()
    } catch {
      setEnvio('')
      setErro('Não deu para enviar. Tenta outra vez.')
    }
  }

  // O botão da galeria vive no menu de baixo, ao lado da bola
  const [slot, setSlot] = useState(null)
  useEffect(() => setSlot(document.getElementById('nav-extra')), [])

  return (
    <section>
      {desafio ? (
        <div className="desafio-faixa">
          <span>🔥</span>
          <p><small>Desafio</small>{desafio.txt}</p>
          <button onClick={onDesafioFeito} aria-label="Desistir do desafio">✕</button>
        </div>
      ) : (
        <p className="sub">Desliza para trocar de moldura. Carrega na bola para tirar.</p>
      )}

      <video ref={video} className="video-oculto" playsInline muted />
      {estado === 'sem-camara' ? (
        <label className="foto-vazia">
          <span>📸</span>
          Sem acesso à câmara.<br />Toca aqui para tirar foto.
          <input ref={ficheiro} type="file" accept="image/*" capture="environment" onChange={escolher} hidden />
        </label>
      ) : (
        <div
          className="visor"
          style={{ '--bt': `${(m.buraco.y / H) * 100}%`, '--bx': `${(m.buraco.x / W) * 100}%` }}
        >
          <canvas ref={canvas} className="foto" {...swipe} />
          {estado === 'camara' && (
            <button className="visor-btn direita" onClick={() => setFrente((f) => !f)} aria-label="Virar câmara">
              <Icone d={<><path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2" /><path d="M20 4v4h-4M4 20v-4h4" /></>} />
            </button>
          )}
          {estado === 'foto' && (
            <button className="visor-btn" onClick={() => setEstado('camara')} aria-label="Descartar e tirar outra">
              <Icone d={<path d="M6 6l12 12M18 6 6 18" />} />
            </button>
          )}
        </div>
      )}

      <div className="chips molduras">
        {MOLDURAS.map((x, i) => (
          <button key={x.id} type="button" className={i === idx ? 'on' : ''} onClick={() => escolherMoldura(i)}>
            {x.nome}
          </button>
        ))}
      </div>


      {estado === 'foto' && (
        <div className="foto-barra">
          <button className="redondo" onClick={guardar} aria-label="Guardar">
            <Icone d={<path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />} />
          </button>
          {podePartilhar && (
            <button className="redondo" onClick={partilhar} aria-label="Partilhar">
              <Icone d={<><path d="M12 15V4m-4 4 4-4 4 4" /><path d="M6 12H5v8h14v-8h-1" /></>} />
            </button>
          )}
          {online && (
            <button className="cta" onClick={timeline} disabled={envio !== ''}>
              {envio === 'a enviar' ? 'A enviar…' : envio === 'enviada' ? '✅ Na timeline' : 'Pôr na timeline →'}
            </button>
          )}
        </div>
      )}

      {slot && createPortal(
        <label className="nav-galeria" aria-label="Escolher da galeria">
          <Icone d={<><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m3 16 5-5 4 4 3-3 6 6" /><circle cx="15.5" cy="8.5" r="1.5" /></>} />
          <input type="file" accept="image/*" onChange={escolher} hidden />
        </label>,
        slot,
      )}
      {erro && <p className="erro">{erro}</p>}
    </section>
  )
}

function Icone({ d }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{d}</svg>
}
