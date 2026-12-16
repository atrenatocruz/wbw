import { useEffect, useState } from 'react'
import { CARTAS } from './cartas.js'
import Ic from './Ic.jsx'
import Emoji from './Emoji.jsx'

const baralhar = (a) => [...a].sort(() => Math.random() - 0.5)

// Cartas em ecrã inteiro: toca para tirar a próxima, sem repetir até acabar o monte
export default function Baralho({ jogo, onClose }) {
  const vc = jogo.nome === 'Verdade ou consequência'
  const montes = vc ? { verdade: CARTAS.verdade, consequencia: CARTAS.consequencia } : { normal: CARTAS[jogo.nome] }
  const [restantes, setRestantes] = useState({})
  const [carta, setCarta] = useState(null) // { txt, tipo }
  const [n, setN] = useState(0)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const tirar = (tipo) => {
    let monte = restantes[tipo]?.length ? restantes[tipo] : baralhar(montes[tipo])
    setCarta({ txt: monte[0], tipo })
    setRestantes({ ...restantes, [tipo]: monte.slice(1) })
    setN((x) => x + 1)
  }

  return (
    <div className="grande baralho">
      <div className="grande-topo">
        <button className="redondo" onClick={onClose} aria-label="Fechar"><Ic n="fechar" /></button>
        <div className="grande-info">
          <b><Emoji e={jogo.icon} /> {jogo.nome}</b>
          <span>{n ? `${n} ${n === 1 ? 'carta tirada' : 'cartas tiradas'}` : 'Passa o telemóvel à vez'}</span>
        </div>
      </div>

      <div className="baralho-mesa">
        <button
          key={n}
          className={`carta ${carta ? `frente ${carta.tipo}` : 'costas'}`}
          onClick={() => !vc && tirar('normal')}
        >
          {carta ? (
            <>
              {vc && <small>{carta.tipo === 'verdade' ? 'Verdade' : 'Consequência'}</small>}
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
    </div>
  )
}
