import { useEffect, useRef, useState } from 'react'
import { ADMIN, gravarBingo, listBingo, subscribe } from './store.js'
import Ic from './Ic.jsx'
import Emoji from './Emoji.jsx'
import { Esqueleto } from './Estados.jsx'
import { Confetti } from './Lista.jsx'

const ABRE = new Date('2026-12-31T18:00:00Z')

// Não mudar a ordem nem o tamanho desta lista: o cartão de cada um sai daqui
const FRASES = [
  'Alguém parte um copo', 'Alguém adormece no sofá', 'Alguém chora', 'Alguém perde o telemóvel',
  'Discurso emocionado', 'Alguém dança descalço', 'Comboio de dança', 'Alguém diz "é só mais uma"',
  'Entornam uma bebida', 'Alguém pede uma música', 'Acaba o gelo', 'Alguém liga à família',
  'Selfie com mais de 5', 'Alguém sem bateria', 'Toca Quim Barreiros', 'Alguém fala de dieta',
  'Alguém chega atrasado', 'Toca uma dos anos 80', 'Alguém troca o nome a outro', 'Alguém fala do trabalho',
  'Dois com roupa igual', 'Alguém imita um famoso', 'Alguém canta alto e mal', 'Abraço de grupo',
  'Alguém come com a mão', 'Queixa do frio', 'Alguém conta a mesma história', 'Brinde sem razão',
  'Alguém faz batota', 'Alguém procura o casaco', 'Vizinho queixa-se', 'Alguém dança em cima de algo',
  'Foto com olhos fechados', 'Alguém bebe água', 'Rolha a voar', 'Alguém diz "estou velho"',
  'Fila para a casa de banho', 'Alguém tira os sapatos', 'Engasgam-se nas passas', 'Alguém diz "para o ano"',
]
const LINHAS = [
  ...[0, 1, 2, 3].map((l) => [0, 1, 2, 3].map((c) => l * 4 + c)),
  ...[0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((l) => l * 4 + c)),
  [0, 5, 10, 15], [3, 6, 9, 12],
]

// O mesmo nome dá sempre o mesmo cartão, em qualquer telemóvel
export function cartaoDe(name) {
  let s = [...name].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619), 2166136261)
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const m = [...FRASES]
  for (let i = m.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [m[i], m[j]] = [m[j], m[i]]
  }
  return m.slice(0, 16)
}

export default function Bingo({ name, onClose }) {
  const [todos, setTodos] = useState(null)
  const [meu, setMeu] = useState({ name, marcas: [], linha: null, cheio: null })
  const [festa, setFesta] = useState(0)
  const [erro, setErro] = useState('')
  const aGravar = useRef(0)
  const fila = useRef(Promise.resolve())
  const aberto = new Date() >= ABRE
  const casas = cartaoDe(name)

  const load = () => listBingo().then((l) => {
    setTodos(l)
    const eu = l.find((b) => b.name === name)
    if (eu && !aGravar.current) setMeu(eu)
  }).catch(() => { setErro('Sem ligação.'); setTodos((t) => t || []) })
  useEffect(() => {
    load()
    document.body.style.overflow = 'hidden'
    const off = subscribe(load, 'bingo')
    return () => { off(); document.body.style.overflow = '' }
  }, [])

  const feitas = LINHAS.filter((l) => l.every((i) => meu.marcas.includes(i)))
  const marcar = (i) => {
    const marcas = meu.marcas.includes(i) ? meu.marcas.filter((x) => x !== i) : [...meu.marcas, i]
    const temLinha = LINHAS.some((l) => l.every((x) => marcas.includes(x)))
    const agora = new Date().toISOString()
    const novo = {
      name, marcas,
      linha: temLinha ? meu.linha || agora : null,
      cheio: marcas.length === 16 ? meu.cheio || agora : null,
    }
    if ((novo.linha && !meu.linha) || (novo.cheio && !meu.cheio)) setFesta(Date.now())
    navigator.vibrate?.(20)
    setMeu(novo)
    setErro('')
    if (name === ADMIN) return
    // Um de cada vez, para o último toque ser o que fica guardado
    aGravar.current++
    fila.current = fila.current.then(() => gravarBingo(novo))
      .catch(() => setErro('Não deu para guardar. Tenta outra vez.'))
      .finally(() => { if (!--aGravar.current) load() })
  }

  const vencedores = (todos || []).filter((b) => b.linha).sort((a, b) => new Date(a.linha) - new Date(b.linha))
  const hora = (d) => new Date(d).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="grande pr">
      <div className="grande-topo">
        <button className="redondo" onClick={onClose} aria-label="Fechar"><Ic n="fechar" /></button>
        <div className="grande-info">
          <b><Emoji e="🎱" /> Bingo da festa</b>
          <span>{aberto ? `${meu.marcas.length} de 16` : 'Abre dia 31 às 18h'}</span>
        </div>
      </div>
      <div className="pr-corpo">
        {todos === null ? <Esqueleto n={4} /> : (
          <>
            <p className="sub">{aberto ? 'Viste acontecer? Toca na casa. 4 em linha é bingo.' : 'Este é o teu cartão. Ainda não dá para marcar.'}</p>
            <div className="bingo">
              {casas.map((t, i) => (
                <button
                  key={t}
                  className={`${meu.marcas.includes(i) ? 'on' : ''} ${feitas.some((l) => l.includes(i)) ? 'linha' : ''}`}
                  aria-pressed={meu.marcas.includes(i)}
                  disabled={!aberto}
                  onClick={() => marcar(i)}
                >{t}</button>
              ))}
            </div>
            {erro && <p className="erro">{erro}</p>}
            {vencedores.length > 0 && (
              <div>
                <h3 className="pr-titulo">Já fizeram bingo</h3>
                {vencedores.map((b, i) => (
                  <div key={b.name} className="na-app-linha">
                    <b>{i + 1}</b>
                    <span className="card-txt">{b.name}{b.cheio ? ' · cartão cheio' : ''}</span>
                    <small className="na-app-falta">{hora(b.linha)}</small>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
      {festa > 0 && <Confetti key={festa} />}
    </div>
  )
}
