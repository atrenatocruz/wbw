import { useState } from 'react'
import { JOGOS } from './jogos.js'

export default function Jogos() {
  const [aberto, setAberto] = useState(null)
  const [slot, setSlot] = useState(null)
  const [a_rodar, setARodar] = useState(false)

  // Slot machine: troca de jogo cada vez mais devagar até parar
  const sortear = () => {
    if (a_rodar) return
    setARodar(true)
    setAberto(null)
    const final = Math.floor(Math.random() * JOGOS.length)
    const passos = JOGOS.length * 2 + final
    let i = 0
    const tick = () => {
      setSlot(i % JOGOS.length)
      if (i >= passos) {
        setARodar(false)
        setAberto(final)
        setTimeout(() => document.getElementById(`jogo-${final}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 400)
        return
      }
      i++
      setTimeout(tick, 50 + i * i * 0.25)
    }
    tick()
  }

  const j = slot !== null ? JOGOS[slot] : null

  return (
    <section>
      <h1>Jogos</h1>
      <p className="sub">Não sabem o que jogar? Deixa a sorte escolher.</p>

      <div className={`slot ${a_rodar ? 'rodar' : ''} ${j && !a_rodar ? 'saiu' : ''}`}>
        {j ? (
          <>
            <span className="slot-icon">{j.icon}</span>
            <span className="slot-nome">{j.nome}</span>
          </>
        ) : (
          <span className="slot-nome">🎰 ? ? ?</span>
        )}
      </div>
      <button className="cta sortear" onClick={sortear} disabled={a_rodar}>
        {a_rodar ? 'A sortear…' : '🎲 Sortear jogo'}
      </button>

      <div className="jogos">
        {JOGOS.map((g, i) => (
          <div key={g.nome} id={`jogo-${i}`} className={`jogo ${aberto === i ? 'aberto' : ''}`}>
            <button className="jogo-top" onClick={() => setAberto(aberto === i ? null : i)}>
              <span className="jogo-icon">{g.icon}</span>
              <span className="jogo-txt">
                <b>{g.nome}</b>
                <small>{g.resumo}</small>
              </span>
              <span className="seta">{aberto === i ? '−' : '+'}</span>
            </button>
            {aberto === i && (
              <div className="jogo-regras">
                <p className="precisa">Precisas de: <b>{g.precisa}</b></p>
                <ol>{g.regras.map((r) => <li key={r}>{r}</li>)}</ol>
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="offline">Bebam com cabeça. Água também conta 💧</p>
    </section>
  )
}
