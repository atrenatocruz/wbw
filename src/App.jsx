import { useEffect, useState } from 'react'
import Lista from './Lista.jsx'
import Foto from './Foto.jsx'
import Jogos from './Jogos.jsx'
import Timeline from './Timeline.jsx'
import Logo from './Logo.jsx'

const TABS = [
  { id: 'lista', label: 'Lista', icon: '🍾' },
  { id: 'foto', label: 'Foto', icon: '📸' },
  { id: 'timeline', label: 'Timeline', icon: '🎞️' },
  { id: 'jogos', label: 'Jogos', icon: '🎲' },
]

export default function App() {
  const [name, setName] = useState(() => localStorage.getItem('wbw-name') || '')
  const [tab, setTab] = useState('lista')

  if (!name) return <Entrada onEnter={(n) => { localStorage.setItem('wbw-name', n); setName(n) }} />

  return (
    <div className="app">
      <header className="top">
        <Logo height={56} />
        <div className="top-r">
        <Countdown />
        <button className="me" onClick={() => { localStorage.removeItem('wbw-name'); setName('') }}>
          {name} ✎
        </button>
        </div>
      </header>
      <main>
        {tab === 'lista' ? <Lista name={name} /> : tab === 'foto' ? <Foto name={name} /> : tab === 'jogos' ? <Jogos /> : <Timeline name={name} />}
      </main>
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}

function Entrada({ onEnter }) {
  const [v, setV] = useState('')
  const submit = (e) => {
    e.preventDefault()
    if (v.trim()) onEnter(v.trim())
  }
  return (
    <form className="entrada" onSubmit={submit}>
      <div className="kicker">31.12 · 23:59</div>
      <Logo height={170} />
      <p>Como te chamas?</p>
      <input autoFocus maxLength={40} placeholder="O teu nome" value={v} onChange={(e) => setV(e.target.value)} />
      <button className="cta" disabled={!v.trim()}>Entrar na festa 🎉</button>
    </form>
  )
}

function Countdown() {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const diff = new Date(2027, 0, 1).getTime() - now
  if (diff <= 0) return <div className="kicker">🎆 Feliz 2027! 🎆</div>
  const d = Math.floor(diff / 864e5)
  const h = Math.floor(diff / 36e5) % 24
  const m = Math.floor(diff / 6e4) % 60
  const s = Math.floor(diff / 1e3) % 60
  return <div className="kicker">Faltam {d}d {h}h {m}m {s}s</div>
}
