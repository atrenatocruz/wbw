import { useEffect, useState } from 'react'
import { JOGOS } from './jogos.js'
import { CARTAS } from './cartas.js'
import { Confetti } from './Lista.jsx'
import Baralho from './Baralho.jsx'
import RingOfFire from './RingOfFire.jsx'
import Roleta from './Roleta.jsx'
import Votacao from './Votacao.jsx'
import Mimica from './Mimica.jsx'
import PhotoRoulette from './PhotoRoulette.jsx'
import Infiltrado from './Infiltrado.jsx'
import Bingo from './Bingo.jsx'
import Premios, { fasePremios } from './Premios.jsx'
import { fasePremiosAtual, online, subscribe } from './store.js'
import Ic from './Ic.jsx'
import Emoji from './Emoji.jsx'

const CORES = ['#c8412b', '#d4a24c', '#8a7a5c', '#e8c77a', '#9fb8a8']
const temCartas = (g) => Boolean(CARTAS[g.nome]) || ['Verdade ou consequência', 'Ring of Fire'].includes(g.nome)

export default function Jogos({ name }) {
  const [aberto, setAberto] = useState(null)
  const [slot, setSlot] = useState(null)
  const [a_rodar, setARodar] = useState(false)
  const [festa, setFesta] = useState(0)
  const [baralho, setBaralho] = useState(null)
  const [roleta, setRoleta] = useState(false)
  const [votacao, setVotacao] = useState(false)
  const [mimica, setMimica] = useState(false)
  const [pr, setPr] = useState(false)
  const [inf, setInf] = useState(false)
  const [bingo, setBingo] = useState(false)
  const [premios, setPremios] = useState(() => new URLSearchParams(location.search).has('premios'))
  // A fase que o anfitrião forçar também conta (antes só se olhava para a hora)
  const [faseForcada, setFaseForcada] = useState('auto')
  useEffect(() => {
    if (!online) return
    const load = () => fasePremiosAtual().then(setFaseForcada).catch(() => {})
    load()
    return subscribe(load, 'premios_fase')
  }, [])
  const faseP = fasePremios(faseForcada)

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
        setFesta(Date.now())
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

      <div className={`slot ${a_rodar ? 'rodar' : ''} ${j && !a_rodar ? 'saiu' : ''}`}>
        <i className="slot-luzes" aria-hidden="true" />
        {j ? (
          <>
            <span className="slot-icon"><Emoji e={j.icon} /></span>
            <span className="slot-nome">{j.nome}</span>
          </>
        ) : (
          <span className="slot-nome"><Emoji e="🎰" /> ? ? ?</span>
        )}
      </div>
      <div className="jogos-botoes">
        <button className="cta" onClick={sortear} disabled={a_rodar}>
          {a_rodar ? 'A sortear…' : <><Ic n="dado" /> Sortear jogo</>}
        </button>
        <button className="cta pink" onClick={() => setRoleta(true)}><Ic n="roda" /> Roleta</button>
      </div>
      {festa > 0 && <Confetti key={festa} />}

      {online && (
        <button className="premios-entrada" onClick={() => setPremios(true)}>
          <span className="premios-entrada-ic"><Emoji e="🏆" /></span>
          <div>
            <b>Prémios da noite</b>
            <small>{faseP === 'aberta' ? 'Votação aberta. Vota já' : faseP === 'revelada' ? 'Ver vencedores' : 'Votação às 23h, vencedores à 1h'}</small>
          </div>
          <span className="seta"><Ic n="seta" /></span>
        </button>
      )}

      <div className="jogos">
        {JOGOS.map((g, i) => (
          <div
            key={g.nome}
            id={`jogo-${i}`}
            className={`jogo ${aberto === i ? 'aberto' : ''}`}
            style={{ '--cor': CORES[i % CORES.length], animationDelay: `${i * 40}ms` }}
          >
            <button className="jogo-top" onClick={() => setAberto(aberto === i ? null : i)}>
              <span className="jogo-icon"><Emoji e={g.icon} /></span>
              <span className="jogo-txt">
                <b>{g.nome}</b>
                <small>{g.resumo}</small>
              </span>
              {temCartas(g) && <span className="jogo-tag">cartas</span>}
              {(g.nome === 'Mímica' || (['Photo Roulette', 'Infiltrado', 'Bingo da festa'].includes(g.nome) && online)) && <span className="jogo-tag">app</span>}
              <span className="seta"><Ic n={aberto === i ? 'menos' : 'mais'} /></span>
            </button>
            {aberto === i && (
              <div className="jogo-regras">
                <p className="precisa">Precisas de: <b>{g.precisa}</b></p>
                <ol>{g.regras.map((r) => <li key={r}>{r}</li>)}</ol>
                {temCartas(g) && (
                  <button className="cta jogar-cartas" onClick={() => setBaralho(g)}><Ic n="cartas" /> Jogar com cartas</button>
                )}
                {g.nome === 'Quem é mais provável' && online && (
                  <button className="cta pink jogar-cartas" onClick={() => setVotacao(true)}><Ic n="voto" /> Votar ao vivo</button>
                )}
                {g.nome === 'Infiltrado' && online && (
                  <button className="cta jogar-cartas" onClick={() => setInf(true)}><Ic n="play" /> Jogar</button>
                )}
                {g.nome === 'Bingo da festa' && online && (
                  <button className="cta jogar-cartas" onClick={() => setBingo(true)}><Ic n="play" /> Ver o meu cartão</button>
                )}
                {g.nome === 'Photo Roulette' && online && (
                  <button className="cta jogar-cartas" onClick={() => setPr(true)}><Ic n="play" /> Jogar</button>
                )}
                {g.nome === 'Mímica' && (
                  <button className="cta jogar-cartas" onClick={() => setMimica(true)}><Ic n="play" /> Jogar</button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="offline">Bebam com cabeça. Água também conta 💧</p>

      {baralho && (baralho.nome === 'Ring of Fire'
        ? <RingOfFire jogo={baralho} onClose={() => setBaralho(null)} />
        : <Baralho jogo={baralho} onClose={() => setBaralho(null)} />)}
      {roleta && <Roleta name={name} onClose={() => setRoleta(false)} />}
      {votacao && <Votacao name={name} onClose={() => setVotacao(false)} />}
      {mimica && <Mimica onClose={() => setMimica(false)} />}
      {bingo && <Bingo name={name} onClose={() => setBingo(false)} />}
      {pr && <PhotoRoulette name={name} onClose={() => setPr(false)} />}
      {inf && <Infiltrado name={name} onClose={() => setInf(false)} />}
      {premios && <Premios name={name} onClose={() => setPremios(false)} />}
    </section>
  )
}
