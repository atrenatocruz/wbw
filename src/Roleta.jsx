import { useEffect, useState } from 'react'
import { ADMIN, listNames } from './store.js'
import { Confetti } from './Lista.jsx'
import Ic from './Ic.jsx'

const CORES = ['#c8412b', '#d4a24c', '#8a7a5c', '#e8c77a', '#9fb8a8']
const R = 150

// Roleta com os nomes de quem está na festa: quem sair, bebe (ou joga)
export default function Roleta({ name, onClose }) {
  const [daApp, setDaApp] = useState([])
  const [extra, setExtra] = useState(() => JSON.parse(localStorage.getItem('wbw-roleta') || '[]'))
  const [fora, setFora] = useState([])
  const [novo, setNovo] = useState('')
  const [rot, setRot] = useState(0)
  const [a_rodar, setARodar] = useState(false)
  const [saiu, setSaiu] = useState(null)

  useEffect(() => {
    listNames().then(setDaApp).catch(() => {})
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])
  useEffect(() => localStorage.setItem('wbw-roleta', JSON.stringify(extra)), [extra])

  const todos = [...new Set([name, ...daApp, ...extra].filter((n) => n !== ADMIN).map((n) => n.trim()).filter(Boolean))]
  const nomes = todos.filter((n) => !fora.includes(n))
  const a = 360 / Math.max(nomes.length, 1)

  const rodar = () => {
    if (a_rodar || nomes.length < 2) return
    const i = Math.floor(Math.random() * nomes.length)
    const alvo = (360 - (i * a + a / 2)) % 360
    setSaiu(null)
    setARodar(true)
    setRot((r) => r + 360 * 5 + ((alvo - (r % 360) + 360) % 360))
    setTimeout(() => {
      setARodar(false)
      setSaiu(nomes[i])
    }, 4200)
  }

  const juntar = (e) => {
    e.preventDefault()
    const n = novo.trim()
    if (n && !todos.includes(n)) setExtra([...extra, n])
    setNovo('')
  }

  // Fatia da roleta (começa no topo, sentido do relógio)
  const fatia = (i) => {
    if (nomes.length === 1) return `M0 0 m-${R} 0 a${R} ${R} 0 1 0 ${R * 2} 0 a${R} ${R} 0 1 0 -${R * 2} 0`
    const p = (g) => [R * Math.sin((g * Math.PI) / 180), -R * Math.cos((g * Math.PI) / 180)]
    const [x1, y1] = p(i * a)
    const [x2, y2] = p((i + 1) * a)
    return `M0 0 L${x1} ${y1} A${R} ${R} 0 ${a > 180 ? 1 : 0} 1 ${x2} ${y2} Z`
  }

  return (
    <div className="grande roleta">
      <div className="grande-topo">
        <button className="redondo" onClick={onClose} aria-label="Fechar"><Ic n="fechar" /></button>
        <div className="grande-info">
          <b>Roleta</b>
          <span>Quem sair, bebe. Ou escolhe o próximo jogo.</span>
        </div>
      </div>

      <div className="roleta-roda">
        <div className="roleta-ponteiro" />
        <svg
          viewBox={`-${R + 6} -${R + 6} ${R * 2 + 12} ${R * 2 + 12}`}
          style={{ transform: `rotate(${rot}deg)`, transition: a_rodar ? 'transform 4.2s cubic-bezier(.15,.7,.15,1)' : 'none' }}
        >
          {nomes.map((n, i) => (
            <g key={n}>
              <path d={fatia(i)} fill={CORES[i % CORES.length]} stroke="#121010" strokeWidth="2" />
              <text
                transform={`rotate(${i * a + a / 2}) translate(0 -${R - 14}) rotate(-90)`}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={nomes.length > 16 ? 11 : 14}
                fontWeight="600"
                fill="#121010"
              >
                {n.length > 12 ? `${n.slice(0, 11)}…` : n}
              </text>
            </g>
          ))}
          <circle r="26" fill="#121010" stroke="#fff" strokeWidth="4" />
        </svg>
        <button className="roleta-centro" onClick={rodar} disabled={a_rodar || nomes.length < 2}>
          {a_rodar ? '…' : 'GIRA'}
        </button>
      </div>

      <p className="roleta-saiu">
        {saiu ? <>🍻 <b>{saiu}</b> bebe!</> : nomes.length < 2 ? 'Junta pelo menos 2 nomes.' : 'Carrega em GIRA'}
      </p>
      {saiu && <Confetti key={rot} />}

      <form className="roleta-juntar" onSubmit={juntar}>
        <input placeholder="Juntar nome" maxLength={40} value={novo} onChange={(e) => setNovo(e.target.value)} />
        <button className="cta" disabled={!novo.trim()}>+</button>
      </form>
      <div className="chips roleta-nomes">
        {todos.map((n) => (
          <button
            key={n}
            type="button"
            className={fora.includes(n) ? '' : 'on'}
            onClick={() => setFora(fora.includes(n) ? fora.filter((x) => x !== n) : [...fora, n])}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  )
}
