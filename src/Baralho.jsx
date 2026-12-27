import { useEffect, useState } from 'react'
import { CARTAS, PICANTES } from './cartas.js'
import Ic from './Ic.jsx'
import Emoji from './Emoji.jsx'

const baralhar = (a) => {
  const m = [...a]
  for (let i = m.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [m[i], m[j]] = [m[j], m[i]]
  }
  return m
}
const NIVEIS = [['normal', 'Normal'], ['misto', 'Misto'], ['picante', 'Picante']]
const NOME_TIPO = { verdade: 'Verdade', consequencia: 'Consequência' }

// As cartas de cada um ficam só neste telemóvel
const CHAVE = 'wbw-cartas'
const lerMinhas = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || {} } catch { return {} } }

// Cartas em ecrã inteiro: toca para tirar a próxima, sem repetir até acabar o monte
export default function Baralho({ jogo, onClose }) {
  const vc = jogo.nome === 'Verdade ou consequência'
  const tipos = vc ? ['verdade', 'consequencia'] : [jogo.nome]
  const temPicante = Boolean(PICANTES[tipos[0]])
  const [nivel, setNivel] = useState('normal')
  const [minhas, setMinhas] = useState(lerMinhas)
  const [montes, setMontes] = useState({})
  const [saidas, setSaidas] = useState([]) // cartas já tiradas, por ordem
  const [pos, setPos] = useState(-1) // qual delas está à vista
  const [editar, setEditar] = useState(false)
  const carta = saidas[pos]

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const todas = (tipo) => [
    ...(nivel === 'picante' ? [] : CARTAS[tipo]),
    ...(nivel === 'normal' ? [] : PICANTES[tipo] || []),
    ...(minhas[tipo] || []),
  ]

  const tirar = (tipo) => {
    const monte = montes[tipo]?.length ? montes[tipo] : baralhar(todas(tipo))
    const c = monte[0]
    setMontes({ ...montes, [tipo]: monte.slice(1) })
    setSaidas([...saidas, { txt: c.txt || c, etiqueta: c.t || NOME_TIPO[tipo], tipo }])
    setPos(saidas.length)
  }
  // Se estiver a ver uma carta anterior, avança; senão tira uma nova
  const seguinte = () => (pos < saidas.length - 1 ? setPos(pos + 1) : tirar(tipos[0]))

  const mudarNivel = (n) => { setNivel(n); setMontes({}) }
  const guardar = (novas) => {
    localStorage.setItem(CHAVE, JSON.stringify(novas))
    setMinhas(novas)
    setMontes({})
  }

  const n = saidas.length
  return (
    <div className="grande baralho">
      <div className="grande-topo">
        <button className="redondo" onClick={onClose} aria-label="Fechar"><Ic n="fechar" /></button>
        <div className="grande-info">
          <b><Emoji e={jogo.icon} /> {jogo.nome}</b>
          <span>{n ? `${n} ${n === 1 ? 'carta tirada' : 'cartas tiradas'}` : 'Passa o telemóvel à vez'}</span>
        </div>
      </div>

      {temPicante && (
        <div className="destino baralho-nivel" role="group" aria-label="Nível das cartas">
          {NIVEIS.map(([id, nome]) => (
            <button key={id} className={nivel === id ? 'on' : ''} aria-pressed={nivel === id} onClick={() => mudarNivel(id)}>{nome}</button>
          ))}
        </div>
      )}

      <div className="baralho-mesa">
        <button
          key={pos}
          className={`carta ${carta ? `frente ${carta.tipo}` : 'costas'}`}
          onClick={() => !vc && seguinte()}
        >
          {carta ? (
            <>
              {carta.etiqueta && <small>{carta.etiqueta}</small>}
              <span>{carta.txt}</span>
            </>
          ) : (
            <span className="carta-logo">PDA<br />26/27</span>
          )}
        </button>
      </div>

      {vc ? (
        <div className="baralho-botoes">
          <button className="cta" onClick={() => tirar('verdade')}>Verdade</button>
          <button className="cta pink" onClick={() => tirar('consequencia')}>Consequência</button>
        </div>
      ) : (
        <p className="baralho-dica">Toca na carta para tirar a próxima</p>
      )}
      <div className="baralho-botoes">
        <button className="ghost" disabled={pos < 1} onClick={() => setPos(pos - 1)}>Anterior</button>
        <button className="ghost" onClick={() => setEditar(true)}>Criar carta</button>
      </div>

      {editar && <Minhas tipos={tipos} minhas={minhas} guardar={guardar} onClose={() => setEditar(false)} />}
    </div>
  )
}

function Minhas({ tipos, minhas, guardar, onClose }) {
  const [tipo, setTipo] = useState(tipos[0])
  const [txt, setTxt] = useState('')
  const lista = minhas[tipo] || []
  const juntar = (e) => {
    e.preventDefault()
    const t = txt.trim()
    if (!t) return
    if (!lista.includes(t)) guardar({ ...minhas, [tipo]: [...lista, t] })
    setTxt('')
  }
  return (
    <div className="grande">
      <div className="grande-topo">
        <button className="redondo" onClick={onClose} aria-label="Voltar ao baralho"><Ic n="fechar" /></button>
        <div className="grande-info"><b>As tuas cartas</b><span>Ficam só neste telemóvel</span></div>
      </div>
      <div className="pr-corpo">
        {tipos.length > 1 && (
          <div className="destino">
            {tipos.map((t) => <button key={t} className={tipo === t ? 'on' : ''} aria-pressed={tipo === t} onClick={() => setTipo(t)}>{NOME_TIPO[t]}</button>)}
          </div>
        )}
        <form className="minhas-form" onSubmit={juntar}>
          <textarea value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="Escreve a tua carta" aria-label="Texto da carta" maxLength={140} rows={3} />
          <button className="cta" disabled={!txt.trim()}>Juntar ao baralho</button>
        </form>
        <ul className="minhas-lista">
          {lista.map((c) => (
            <li key={c}>
              <span>{c}</span>
              <button className="redondo" aria-label={`Apagar: ${c}`} onClick={() => guardar({ ...minhas, [tipo]: lista.filter((x) => x !== c) })}><Ic n="lixo" /></button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
