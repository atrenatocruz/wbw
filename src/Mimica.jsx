import { useEffect, useRef, useState } from 'react'
import Ic from './Ic.jsx'

const PALAVRAS = [
  'Titanic', 'O Rei Leão', 'Harry Potter', 'Frozen', 'Tubarão', 'Matrix', 'Shrek', 'Homem-Aranha', 'Rocky', 'Os Pássaros',
  'Cristiano Ronaldo', 'Quim Barreiros', 'Pai Natal', 'Michael Jackson', 'Elvis', 'Mr. Bean', 'Chaplin', 'Rambo', 'Batman', 'Gollum',
  'Comer as passas', 'Fogo de artifício', 'Abrir champanhe', 'Brindar', 'Contagem decrescente', 'Ressaca', 'Dançar o vira', 'Karaoke',
  'Tirar uma selfie', 'Perder o autocarro', 'Mudar uma fralda', 'Andar de bicicleta', 'Fazer surf', 'Esquiar', 'Pescar', 'Lavar os dentes',
  'Ir ao dentista', 'Cortar o cabelo', 'Tocar guitarra', 'Tocar bateria', 'Jogar bowling', 'Ordenhar uma vaca', 'Montar um móvel do IKEA',
  'Pedir um Uber', 'Fazer um TikTok', 'Ficar sem bateria', 'Pisar uma peça de Lego', 'Ter um encontro às cegas', 'Casamento', 'Divórcio',
  'Pinguim', 'Canguru', 'Galinha', 'Gorila', 'Cobra', 'Polvo', 'Flamingo', 'Preguiça', 'Caranguejo', 'Elefante',
  'Árbitro', 'Polícia sinaleiro', 'Cirurgião', 'Mergulhador', 'Astronauta', 'Bailarina', 'Mimo', 'Empregado de mesa', 'DJ', 'Influencer',
  'Escada rolante', 'Máquina de lavar', 'Micro-ondas', 'Guarda-chuva com vento', 'Pipocas', 'Fondue', 'Esparguete', 'Gelado a derreter',
  'Zombie', 'Vampiro', 'Fantasma', 'Robô', 'Ninja', 'Sereia', 'Pirata', 'Cowboy', 'Mágico', 'Super Mario',
]
const baralhar = (a) => [...a].sort(() => Math.random() - 0.5)
const EQUIPAS = [{ nome: 'Dourados', cor: 'var(--lime)' }, { nome: 'Vermelhos', cor: 'var(--red)' }]
const TEMPO = 60

// Mímica por equipas: 60s para a tua equipa adivinhar o máximo de palavras
export default function Mimica({ onClose }) {
  const [pontos, setPontos] = useState([0, 0])
  const [vez, setVez] = useState(0)
  const [fase, setFase] = useState('pronto') // 'pronto' | 'jogo' | 'fim'
  const [falta, setFalta] = useState(TEMPO)
  const [palavra, setPalavra] = useState('')
  const [ronda, setRonda] = useState(0)
  const monte = useRef(baralhar(PALAVRAS))

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  useEffect(() => {
    if (fase !== 'jogo') return
    if (falta <= 0) {
      navigator.vibrate?.([300, 100, 300])
      setFase('fim')
      return
    }
    const t = setTimeout(() => setFalta((x) => x - 1), 1000)
    return () => clearTimeout(t)
  }, [fase, falta])

  const proxima = () => {
    if (!monte.current.length) monte.current = baralhar(PALAVRAS)
    setPalavra(monte.current.pop())
  }
  const comecar = () => { setRonda(0); setFalta(TEMPO); proxima(); setFase('jogo') }
  const acertou = () => {
    setPontos((p) => p.map((x, i) => (i === vez ? x + 1 : x)))
    setRonda((r) => r + 1)
    proxima()
  }
  const passar = () => proxima()
  const seguinte = () => { setVez((v) => 1 - v); setFase('pronto') }

  const eq = EQUIPAS[vez]

  return (
    <div className="grande mimica" style={{ '--eq': eq.cor }}>
      <div className="grande-topo">
        <button className="redondo" onClick={onClose} aria-label="Fechar"><Ic n="fechar" /></button>
        <div className="mimica-placar">
          {EQUIPAS.map((e, i) => (
            <span key={e.nome} className={i === vez ? 'on' : ''} style={{ '--c': e.cor }}>
              {e.nome} <b>{pontos[i]}</b>
            </span>
          ))}
        </div>
      </div>

      {fase === 'pronto' && (
        <div className="mimica-centro">
          <p className="mimica-vez">Vez da equipa</p>
          <p className="mimica-equipa">{eq.nome}</p>
          <p className="baralho-dica">Uma pessoa faz mímica, a equipa adivinha. Tens {TEMPO} segundos. Sem falar!</p>
          <button className="cta" onClick={comecar}><Ic n="play" /> Começar</button>
        </div>
      )}

      {fase === 'jogo' && (
        <>
          <div className={`mimica-tempo ${falta <= 10 ? 'pouco' : ''}`}>{falta}</div>
          <div className="mimica-centro">
            <div key={palavra} className="mimica-palavra">{palavra}</div>
          </div>
          <div className="baralho-botoes">
            <button className="cta ghost-cta" onClick={passar}><Ic n="saltar" /> Passar</button>
            <button className="cta" onClick={acertou}><Ic n="check" /> Acertou</button>
          </div>
        </>
      )}

      {fase === 'fim' && (
        <div className="mimica-centro">
          <p className="mimica-vez">Tempo! ⏰</p>
          <p className="mimica-equipa">+{ronda}</p>
          <p className="baralho-dica">A equipa {eq.nome} acertou {ronda} {ronda === 1 ? 'palavra' : 'palavras'}.</p>
          <button className="cta" onClick={seguinte}>Passa à equipa {EQUIPAS[1 - vez].nome} <Ic n="seta" /></button>
        </div>
      )}
    </div>
  )
}
