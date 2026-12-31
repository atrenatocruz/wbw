import { useEffect, useRef, useState } from 'react'
import { MOLDURAS, W, H, camada, compor, loadImage } from './frame.js'
import { addPhoto, online } from './store.js'
import { enviarDaGaleria } from './galeria.js'
import Ic from './Ic.jsx'

const BOLA = 64 // tamanho das bolinhas das molduras
const ESPACO = 14
const ESPERA = 5000 // tempo para anular antes de enviar

// Câmara em ecrã inteiro: escolhes a moldura nas bolinhas e tocas na do centro para tirar.
// A foto vai sozinha para a timeline ao fim de 5s, a não ser que carregues em "Anular".
export default function Foto({ name, desafio, onDesafioFeito, onSair }) {
  const canvas = useRef(null)
  const video = useRef(null)
  const fila = useRef(null)
  const toque = useRef(0)
  const pendente = useRef(null) // { id, blob, timer, desafio }
  const [estado, setEstado] = useState('camara') // 'camara' | 'sem-camara'
  const [frente, setFrente] = useState(false)
  const [idx, setIdx] = useState(0)
  const [overlay, setOverlay] = useState(null)
  const [previews, setPreviews] = useState({})
  const [aviso, setAviso] = useState(null) // { id, tipo, url?, n? }
  const [flash, setFlash] = useState(0)
  const m = MOLDURAS[idx]

  useEffect(() => {
    let ok = true
    camada(m).then((c) => ok && setOverlay(c))
    return () => { ok = false }
  }, [m])

  // Moldura com recorte: carrega o fundo e o modelo que separa as pessoas
  const [fundo, setFundo] = useState(null)
  const [recorteOk, setRecorteOk] = useState(false)
  const rec = useRef(null)
  useEffect(() => {
    setFundo(null)
    if (!m.recorte) return
    let ok = true
    const i = new Image()
    i.onload = () => ok && setFundo(i)
    i.src = m.recorte
    import('./recorte.js').then(async (mod) => { await mod.prepararRecorte(); rec.current = mod; ok && setRecorteOk(true) }).catch(() => {})
    return () => { ok = false }
  }, [m])
  const corte = useRef(null)
  const recortado = (fonte) => (m.recorte && recorteOk ? rec.current.recortar(fonte, corte.current ||= document.createElement('canvas')) || fonte : fonte)

  // Miniatura de cada moldura para as bolinhas
  useEffect(() => {
    MOLDURAS.forEach(async (x) => {
      const o = await camada(x)
      const c = document.createElement('canvas')
      c.width = 128
      c.height = 160
      const ctx = c.getContext('2d')
      const g = ctx.createLinearGradient(0, 0, 128, 160)
      g.addColorStop(0, '#8a7a5c')
      g.addColorStop(1, '#c8412b')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 128, 160)
      ctx.drawImage(o, 0, 0, 128, 160)
      setPreviews((p) => ({ ...p, [x.id]: c.toDataURL('image/jpeg', 0.8) }))
    })
  }, [])

  // Câmara ao vivo (só reabre quando viras a câmara, não ao trocar de moldura)
  useEffect(() => {
    if (estado !== 'camara') return
    if (!navigator.mediaDevices?.getUserMedia) return setEstado('sem-camara')
    let stream, parar = false
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: frente ? 'user' : 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    }).then(async (s) => {
      if (parar) return s.getTracks().forEach((t) => t.stop())
      stream = s
      video.current.srcObject = s
      await video.current.play()
    }).catch(() => !parar && setEstado('sem-camara'))
    return () => {
      parar = true
      stream?.getTracks().forEach((t) => t.stop())
    }
  }, [estado, frente])

  // Desenha a câmara com a moldura por cima
  useEffect(() => {
    if (estado !== 'camara' || !overlay) return
    let raf
    const loop = () => {
      if (video.current?.videoWidth) compor(canvas.current, recortado(video.current), m, overlay, { espelho: frente, fundo })
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [estado, frente, overlay, m, fundo, recorteOk])

  const fecharAviso = (id, ms) => setTimeout(() => setAviso((a) => (a?.id === id ? null : a)), ms)

  const enviarPendente = async () => {
    const p = pendente.current
    if (!p) return
    clearTimeout(p.timer)
    pendente.current = null
    const r = await addPhoto(p.blob, name, new Date(), p.desafio)
    if (p.desafio) onDesafioFeito?.()
    setAviso((a) => (a?.id === p.id ? { ...a, tipo: r } : a))
    fecharAviso(p.id, 2500)
  }

  // Ao sair do ecrã, uma foto à espera é enviada na mesma
  const enviarRef = useRef(enviarPendente)
  enviarRef.current = enviarPendente
  useEffect(() => () => { enviarRef.current() }, [])

  // Compõe a foto final com a moldura e agenda o envio
  const agendar = async (fonte) => {
    const c = document.createElement('canvas')
    if (m.recorte && recorteOk) fonte = rec.current.recortar(fonte) || fonte
    compor(c, fonte, m, overlay, { fundo })
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8))
    await enviarPendente() // se tirares outra logo a seguir, a anterior segue já
    const id = Date.now()
    pendente.current = { id, blob, desafio: desafio?.txt ?? null, timer: setTimeout(() => enviarRef.current(), ESPERA) }
    setAviso({ id, tipo: 'espera', url: URL.createObjectURL(blob) })
  }

  const disparar = () => {
    const v = video.current
    if (!v?.videoWidth || !overlay) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    const ctx = c.getContext('2d')
    if (frente) {
      ctx.translate(c.width, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(v, 0, 0)
    setFlash(Date.now())
    navigator.vibrate?.(30)
    agendar(c)
  }

  const anular = () => {
    const p = pendente.current
    if (!p) return
    clearTimeout(p.timer)
    pendente.current = null
    setAviso({ id: p.id, tipo: 'anulada' })
    fecharAviso(p.id, 1500)
  }

  // Guardar na galeria: abre o menu de partilha ("Guardar imagem"); se não houver, descarrega
  const guardar = async () => {
    const nome = `pda-26-27-${aviso.id}.jpg`
    try {
      const blob = await fetch(aviso.url).then((r) => r.blob())
      const file = new File([blob], nome, { type: 'image/jpeg' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] })
        return
      }
    } catch (e) {
      if (e?.name === 'AbortError') return // fechou o menu
    }
    const a = document.createElement('a')
    a.href = aviso.url
    a.download = nome
    a.click()
  }

  // Câmara do telemóvel (quando a da app não dá): a foto leva a moldura escolhida
  const daCamaraNativa = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file && overlay) agendar(await loadImage(file)).catch(() => {})
  }

  const daGaleria = async (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    if (!files.length) return
    const id = Date.now()
    setAviso({ id, tipo: 'galeria', n: files.length })
    const falhas = await enviarDaGaleria(files, name, (n) => setAviso((a) => (a?.id === id ? { ...a, n } : a)))
    setAviso({ id, tipo: falhas ? 'galeria-erro' : 'galeria-ok', n: files.length - falhas })
    fecharAviso(id, 3000)
  }

  // Bolinhas: a que está ao centro é a moldura escolhida
  const irPara = (i) => {
    const j = Math.max(0, Math.min(MOLDURAS.length - 1, i))
    fila.current?.scrollTo({ left: j * (BOLA + ESPACO), behavior: 'smooth' })
  }
  const aoDeslizar = () => {
    const i = Math.round(fila.current.scrollLeft / (BOLA + ESPACO))
    if (i !== idx && MOLDURAS[i]) {
      setIdx(i)
      navigator.vibrate?.(8)
    }
  }
  const tocarBola = (i) => {
    if (i !== idx) return irPara(i)
    if (estado === 'camara') disparar()
    else document.getElementById('camara-nativa')?.click()
  }

  return (
    <div className="camara">
      <video ref={video} className="video-oculto" playsInline muted />

      <div className="camara-topo">
        <button className="camara-btn" onClick={onSair} aria-label="Fechar câmara">
          <Icone d={<path d="M6 6l12 12M18 6 6 18" />} />
        </button>
        <span key={m.id} className="camara-moldura">{m.nome}</span>
        {estado === 'camara' ? (
          <button className="camara-btn" onClick={() => setFrente((f) => !f)} aria-label="Virar câmara">
            <Icone d={<><path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2" /><path d="M20 4v4h-4M4 20v-4h4" /></>} />
          </button>
        ) : <span className="camara-btn vazio-btn" />}
      </div>

      {desafio && (
        <div className="desafio-faixa">
          <span>🔥</span>
          <p><small>Desafio</small>{desafio.txt}</p>
          <button onClick={onDesafioFeito} aria-label="Desistir do desafio">✕</button>
        </div>
      )}

      <div
        className="camara-visor"
        onTouchStart={(e) => { toque.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - toque.current
          if (Math.abs(dx) > 50) irPara(idx + (dx < 0 ? 1 : -1))
        }}
      >
        {estado === 'sem-camara' ? (
          <div className="camara-sem">
            <span>📸</span>
            <p>A câmara da app não abriu.</p>
            <label className="cta">
              Abrir câmara do telemóvel
              <input id="camara-nativa" type="file" accept="image/*" capture="environment" onChange={daCamaraNativa} hidden />
            </label>
            <small>A foto leva a moldura escolhida em baixo.</small>
          </div>
        ) : (
          <canvas ref={canvas} className="camara-foto" width={W} height={H} />
        )}
        {flash > 0 && <i key={flash} className="camara-flash" />}

        {aviso && (
          <div key={aviso.id} className="camara-aviso">
            {aviso.url && <img src={aviso.url} alt="" />}
            <div className="camara-aviso-txt">
              {aviso.tipo === 'espera' && <><b>A enviar para a timeline…</b><i className="camara-aviso-barra" style={{ animationDuration: `${ESPERA}ms` }} /></>}
              {aviso.tipo === 'enviada' && <b><Ic n="check" linha /> Na timeline</b>}
              {aviso.tipo === 'na-fila' && <b><Ic n="relogio" linha /> Envia quando houver rede</b>}
              {aviso.tipo === 'falhou' && <b>Não deu para enviar. Tenta outra vez.</b>}
              {aviso.tipo === 'anulada' && <b>Foto anulada</b>}
              {aviso.tipo === 'galeria' && <b>A enviar {aviso.n} {aviso.n === 1 ? 'foto' : 'fotos'}…</b>}
              {aviso.tipo === 'galeria-ok' && <b><Ic n="check" linha /> {aviso.n} {aviso.n === 1 ? 'foto' : 'fotos'} na timeline</b>}
              {aviso.tipo === 'galeria-erro' && <b>Algumas fotos não foram. Tenta outra vez.</b>}
            </div>
            {aviso.tipo === 'espera' && (
              <>
                <button className="camara-aviso-icon" onClick={guardar} aria-label="Guardar no telemóvel">
                  <Icone d={<path d="M12 4v11m-5-5 5 5 5-5M5 20h14" />} />
                </button>
                <button className="camara-anular" onClick={anular}>Anular</button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="camara-baixo">
        {online ? (
          <label className="camara-btn camara-galeria" aria-label="Enviar fotos da galeria">
            <Icone d={<><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m3 16 5-5 4 4 3-3 6 6" /><circle cx="15.5" cy="8.5" r="1.5" /></>} />
            <input type="file" accept="image/*" multiple onChange={daGaleria} hidden />
          </label>
        ) : <span className="camara-btn vazio-btn" />}

        <div className="camara-fila-wrap">
          <div ref={fila} className="camara-fila" onScroll={aoDeslizar} style={{ '--bola': `${BOLA}px`, '--espaco': `${ESPACO}px` }}>
            {MOLDURAS.map((x, i) => (
              <button
                key={x.id}
                className={`camara-bola ${i === idx ? 'on' : ''}`}
                onClick={() => tocarBola(i)}
                aria-label={i === idx ? 'Tirar foto' : `Moldura ${x.nome}`}
                style={previews[x.id] ? { backgroundImage: `url(${previews[x.id]})` } : undefined}
              />
            ))}
          </div>
          <i className="camara-anel" aria-hidden="true" />
        </div>

        <span className="camara-btn vazio-btn" />
      </div>
      <p className="camara-dica">Desliza para trocar de moldura · toca no centro para tirar</p>
    </div>
  )
}

function Icone({ d }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{d}</svg>
}
