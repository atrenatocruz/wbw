import { useEffect, useState } from 'react'
import { addItem, listItems, online, removeItem, subscribe } from './store.js'

const CATS = [
  { id: 'comida', label: 'Comida', icon: '🍕' },
  { id: 'bebida', label: 'Bebidas', icon: '🍾' },
  { id: 'doces', label: 'Doces', icon: '🍰' },
  { id: 'gelo', label: 'Gelo e copos', icon: '🧊' },
  { id: 'outros', label: 'Outros', icon: '🎉' },
]

export default function Lista({ name }) {
  const [items, setItems] = useState([])
  const [item, setItem] = useState('')
  const [cat, setCat] = useState('comida')
  const [erro, setErro] = useState('')
  const [confetti, setConfetti] = useState(0)

  const load = () => listItems().then(setItems).catch(() => setErro('Não deu para carregar a lista.'))
  useEffect(() => {
    load()
    return subscribe(load)
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (!item.trim()) return
    try {
      await addItem({ name, item: item.trim(), category: cat })
      setItem('')
      setErro('')
      setConfetti(Date.now())
      load()
    } catch {
      setErro('Não deu para guardar. Tenta outra vez.')
    }
  }

  const apagar = async (id) => {
    await removeItem(id).catch(() => setErro('Não deu para apagar.'))
    load()
  }

  const pessoas = new Set(items.map((i) => i.name.toLowerCase())).size
  const faltam = CATS.filter((c) => !items.some((i) => i.category === c.id))

  return (
    <section>
      <h1>Quem traz<br />o quê?</h1>
      <p className="sub">{pessoas} {pessoas === 1 ? 'pessoa já disse' : 'pessoas já disseram'} o que traz</p>

      <form className="add" onSubmit={submit}>
        <div className="chips">
          {CATS.map((c) => (
            <button type="button" key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(c.id)}>
              {c.icon} {c.label}
            </button>
          ))}
        </div>
        <div className="row">
          <input maxLength={80} placeholder="Ex: 2 garrafas de espumante" value={item} onChange={(e) => setItem(e.target.value)} />
          <button className="cta" disabled={!item.trim()}>Eu levo!</button>
        </div>
        {erro && <p className="erro">{erro}</p>}
      </form>

      {faltam.length > 0 && items.length > 0 && (
        <div className="aviso">
          ⚠️ Ainda ninguém traz: {faltam.map((c) => `${c.icon} ${c.label}`).join(', ')}
        </div>
      )}

      {CATS.map((c) => {
        const rows = items.filter((i) => i.category === c.id)
        if (!rows.length) return null
        return (
          <div key={c.id} className="cat">
            <h3>{c.icon} {c.label} <span>{rows.length}</span></h3>
            {rows.map((r, n) => (
              <div key={r.id} className={`card ${n % 2 ? 'alt' : ''}`}>
                <span className="who">{r.name}</span>
                <span className="what">{r.item}</span>
                {r.name === name && (
                  <button className="x" aria-label="Apagar" onClick={() => apagar(r.id)}>×</button>
                )}
              </div>
            ))}
          </div>
        )
      })}

      {!items.length && <p className="vazio">Sê o primeiro a dizer o que trazes 🥳</p>}
      {!online && <p className="offline">Modo teste: a lista só fica guardada neste telemóvel.</p>}
      {confetti > 0 && <Confetti key={confetti} />}
    </section>
  )
}

const CORES = ['#ff3ea5', '#c6ff3d', '#6b4cff', '#ffd23e', '#3ee0ff']
export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 60 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${Math.random() * 100}%`,
            background: CORES[i % CORES.length],
            animationDelay: `${Math.random() * 0.3}s`,
            animationDuration: `${1 + Math.random()}s`,
            transform: `rotate(${Math.random() * 360}deg)`,
          }}
        />
      ))}
    </div>
  )
}
