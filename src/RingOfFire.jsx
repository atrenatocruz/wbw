import { useEffect, useState } from 'react'
import Ic from './Ic.jsx'
import Emoji from './Emoji.jsx'

const NAIPES = ['♠', '♥', '♦', '♣']
const REGRAS = {
  A: ['Cascata', 'Todos bebem. Só podes parar quando a pessoa antes de ti parar.'],
  2: ['Tu', 'Escolhe quem bebe.'],
  3: ['Eu', 'Bebes tu.'],
  4: ['Raparigas', 'As raparigas bebem.'],
  5: ['Rapazes', 'Os rapazes bebem.'],
  6: ['Chão', 'Mão no chão. O último bebe.'],
  7: ['Categoria', 'Diz uma categoria. O primeiro a falhar bebe.'],
  8: ['Parceiro', 'Escolhe alguém para beber sempre contigo.'],
  9: ['Rima', 'Diz uma palavra. O primeiro a não rimar bebe.'],
  10: ['Eu nunca', 'Diz uma coisa que nunca fizeste. Quem já fez bebe.'],
  J: ['Regra', 'Inventa uma regra. Quem a quebrar bebe.'],
  Q: ['Perguntas', 'Quem responder às tuas perguntas bebe, até sair outra dama.'],
  K: ['Rei', 'Deita um pouco da tua bebida no copo do meio.'],
}
const novo = () => {
  const m = NAIPES.flatMap((n) => Object.keys(REGRAS).map((v) => ({ v, n })))
  for (let i = m.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [m[i], m[j]] = [m[j], m[i]]
  }
  return m
}

// Baralho de 52 cartas com a regra de cada uma. Acaba no quarto rei
export default function RingOfFire({ jogo, onClose }) {
  const [monte, setMonte] = useState(novo)
  const [n, setN] = useState(0) // cartas já tiradas
  const carta = monte[n - 1]
  const reis = monte.slice(0, n).filter((c) => c.v === 'K').length
  const fim = reis === 4

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const [titulo, regra] = fim ? ['Quarto rei', 'Bebes o copo do meio. Acabou o jogo.'] : carta ? REGRAS[carta.v] : []
  const recomecar = () => { setMonte(novo()); setN(0) }

  return (
    <div className="grande baralho">
      <div className="grande-topo">
        <button className="redondo" onClick={onClose} aria-label="Fechar"><Ic n="fechar" /></button>
        <div className="grande-info">
          <b><Emoji e={jogo.icon} /> {jogo.nome}</b>
          <span>{52 - n} cartas no monte</span>
        </div>
      </div>
      <p className="rof-reis" aria-label={`${reis} de 4 reis`}>
        {[1, 2, 3, 4].map((i) => <Emoji key={i} e="👑" className={i <= reis ? '' : 'por-sair'} />)}
      </p>
      <div className="baralho-mesa">
        <button key={n} className={`carta ${carta ? 'frente rof' : 'costas'}`} disabled={fim} onClick={() => setN(n + 1)}>
          {carta ? (
            <>
              <i className={`rof-canto ${'♥♦'.includes(carta.n) ? 'verm' : ''}`}>{carta.v}<br />{carta.n}</i>
              <b>{titulo}</b>
              <span>{regra}</span>
            </>
          ) : (
            <span className="carta-logo">PDA<br />26/27</span>
          )}
        </button>
      </div>
      {fim
        ? <button className="cta" onClick={recomecar}>Jogar outra vez</button>
        : <p className="baralho-dica">Toca na carta para tirar a próxima</p>}
    </div>
  )
}
