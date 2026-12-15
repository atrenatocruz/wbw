import { useEffect, useRef, useState } from 'react'
import { MOLDURAS, camada, compor, loadImage } from './frame.js'
import { addPhoto, online } from './store.js'

export default function Foto({ name }) {
  const canvas = useRef(null)
  const video = useRef(null)
  const fonte = useRef(null) // foto tirada ou da galeria
  const toque = useRef(0)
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
        compor(canvas.current, video.current, m, overlay, { escala: 0.5, espelho: frente })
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
      await addPhoto(await blob(), name, new Date())
      setEnvio('enviada')
    } catch {
      setEnvio('')
      setErro('Não deu para enviar. Tenta outra vez.')
    }
  }

  const galeria = (
    <label className="ghost">
      🖼️ Galeria
      <input type="file" accept="image/*" onChange={escolher} hidden />
    </label>
  )

  return (
    <section>
      <p className="sub">Escolhe a moldura e tira a foto. Desliza para trocar.</p>

      <video ref={video} className="video-oculto" playsInline muted />
      {estado === 'sem-camara' ? (
        <div className="foto-vazia">
          <span>📸</span>
          Sem acesso à câmara. Usa os botões abaixo.
        </div>
      ) : (
        <canvas ref={canvas} className="foto" {...swipe} />
      )}

      <div className="chips molduras">
        {MOLDURAS.map((x, i) => (
          <button key={x.id} type="button" className={i === idx ? 'on' : ''} onClick={() => escolherMoldura(i)}>
            {x.nome}
          </button>
        ))}
      </div>

      {estado === 'camara' && (
        <div className="camara-acoes">
          {galeria}
          <button className="disparo" onClick={disparar} aria-label="Tirar foto" />
          <button className="ghost" onClick={() => setFrente((f) => !f)}>🔄 Virar</button>
        </div>
      )}

      {estado === 'sem-camara' && (
        <div className="foto-acoes">
          <label className="cta">
            📸 Tirar foto
            <input type="file" accept="image/*" capture="environment" onChange={escolher} hidden />
          </label>
          {galeria}
        </div>
      )}

      {estado === 'foto' && (
        <>
          <div className="foto-acoes">
            {podePartilhar && <button className="cta pink" onClick={partilhar}>Partilhar</button>}
            <button className="ghost" onClick={guardar}>Guardar</button>
            <button className="ghost" onClick={() => setEstado('camara')}>↺ Outra</button>
          </div>
          {online && (
            <button className="cta enviar-tl" onClick={timeline} disabled={envio !== ''}>
              {envio === 'a enviar' ? 'A enviar…' : envio === 'enviada' ? '✅ Está na timeline' : '🎞️ Pôr na timeline'}
            </button>
          )}
        </>
      )}
      {erro && <p className="erro">{erro}</p>}
    </section>
  )
}
