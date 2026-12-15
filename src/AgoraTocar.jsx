import { useEffect, useState } from 'react'
import { online, spotify } from './store.js'

// Pergunta ao servidor o que está a tocar (de 15 em 15s, só com a app aberta)
export function useSpotify() {
  const [estado, setEstado] = useState(null)
  useEffect(() => {
    if (!online) return
    const ler = () => {
      if (document.hidden) return
      spotify({ acao: 'estado' })
        .then((d) => setEstado({ ...d, recebido: Date.now() }))
        .catch(() => setEstado((e) => e ?? { ligado: false }))
    }
    ler()
    const t = setInterval(ler, 15000)
    document.addEventListener('visibilitychange', ler)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', ler) }
  }, [])
  return estado
}

// Progresso da música, a andar sozinho entre perguntas ao servidor
function useProgresso(estado) {
  const [agora, setAgora] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const m = estado?.aTocar
  if (!m) return 0
  const ms = m.progresso + (estado.idade || 0) + (agora - estado.recebido)
  return Math.min(1, ms / m.duracao)
}

function Equalizador() {
  return <span className="eq" aria-hidden="true"><i /><i /><i /></span>
}

// Barra pequena por cima do menu
export function BarraAgora({ estado, onClick }) {
  const p = useProgresso(estado)
  const m = estado?.aTocar
  if (!m || p >= 1) return null
  return (
    <button className="barra-agora" onClick={onClick}>
      {m.imagem && <img src={m.imagem} alt="" />}
      <span className="barra-agora-txt">
        <b>{m.titulo}</b>
        <span>{m.artista}</span>
      </span>
      <Equalizador />
      <i className="barra-agora-prog" style={{ width: `${p * 100}%` }} />
    </button>
  )
}

const tempo = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

// Cartão grande no ecrã Música
export function CartaoAgora({ estado }) {
  const p = useProgresso(estado)
  const m = estado?.aTocar
  if (!m) return null
  return (
    <div className="cartao-agora">
      {(m.capa || m.imagem) && <img src={m.capa || m.imagem} alt="" />}
      <div className="cartao-agora-info">
        <small><Equalizador /> A tocar agora</small>
        <b>{m.titulo}</b>
        <span>{m.artista}</span>
        <div className="cartao-agora-barra"><i style={{ width: `${p * 100}%` }} /></div>
        <div className="cartao-agora-tempo">
          <span>{tempo(p * m.duracao)}</span>
          <span>{tempo(m.duracao)}</span>
        </div>
      </div>
    </div>
  )
}
