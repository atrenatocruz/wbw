import { useEffect, useState } from 'react'
import { Confetti } from './Lista.jsx'
import { listNames, mudarFasePremios, premios, revelarPremio, subscribe, votarPremio } from './store.js'
import Ic from './Ic.jsx'
import { Esqueleto, Vazio } from './Estados.jsx'
import Emoji from './Emoji.jsx'
import { eAnfitriao } from './anfitriao.js'

export const CATEGORIAS = [
  { id: 'visual', icon: '👗', nome: 'Melhor visual' },
  { id: 'danca', icon: '🕺', nome: 'Melhor dançarino' },
  { id: 'bebado', icon: '🥴', nome: 'Mais bêbado' },
  { id: 'riso', icon: '😂', nome: 'Mais engraçado' },
  { id: 'foto', icon: '📸', nome: 'Rei/Rainha das fotos' },
  { id: 'drama', icon: '🎭', nome: 'Mais dramático' },
  { id: 'dj', icon: '🎧', nome: 'DJ da noite' },
  { id: 'resistente', icon: '🔋', nome: 'Último a cair' },
]
const ABRE = new Date(2026, 11, 31, 23)
const REVELA = new Date(2027, 0, 1, 1)
const hora = (d) => d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })

// A fase vem da hora, mas o anfitrião pode forçar
export function fasePremios(forcada, agora = new Date()) {
  if (forcada === 'revelada' || agora >= REVELA) return 'revelada'
  if (forcada === 'aberta' || agora >= ABRE) return 'aberta'
  return 'brevemente'
}

export default function Premios({ name, onClose }) {
  const [dados, setDados] = useState(null)
  const [nomes, setNomes] = useState([])
  const [passo, setPasso] = useState(0)
  const [aRevelar, setARevelar] = useState(false)
  const [festa, setFesta] = useState(0)
  const [erro, setErro] = useState('')
  const host = eAnfitriao()

  const carregar = () => premios().then(setDados).catch(() => setErro('Sem ligação.'))
  useEffect(() => {
    carregar()
    listNames().then(setNomes).catch(() => {})
    document.body.style.overflow = 'hidden'
    const a = subscribe(carregar, 'premios_votos')
    const b = subscribe(carregar, 'premios_fase')
    return () => { a(); b(); document.body.style.overflow = '' }
  }, [])

  const fase = dados ? fasePremios(dados.fase) : null
  // Quantos prémios já foram revelados: está na base de dados, por isso é igual em todos os telemóveis
  const revelados = dados?.revelados || 0
  const todos = [...new Set([name, ...nomes].map((n) => n.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const meu = (c) => dados?.votos.find((v) => v.categoria === c && v.eleitor === name)?.alvo
  const eleitores = new Set(dados?.votos.map((v) => v.eleitor)).size

  const votar = async (c, alvo) => {
    setDados((d) => ({ ...d, votos: [...d.votos.filter((v) => !(v.categoria === c && v.eleitor === name)), { categoria: c, eleitor: name, alvo }] }))
    setFesta(Date.now())
    setTimeout(() => setPasso((p) => Math.min(p + 1, CATEGORIAS.length)), 350)
    try { await votarPremio(c, name, alvo) } catch { setErro('O voto não foi. Tenta outra vez.'); carregar() }
  }

  const vencedores = (c) => {
    const n = {}
    dados.votos.filter((v) => v.categoria === c).forEach((v) => { n[v.alvo] = (n[v.alvo] || 0) + 1 })
    const max = Math.max(0, ...Object.values(n))
    return { nomes: Object.keys(n).filter((k) => n[k] === max), votos: max }
  }
  const revelar = async () => {
    if (aRevelar) return
    setARevelar(true)
    setFesta(Date.now())
    navigator.vibrate?.(200)
    try { await revelarPremio() } catch { /* sem a migração: cada um revela por si */ }
    await carregar()
    setARevelar(false)
  }

  const forcar = (f) => mudarFasePremios(f).then(carregar).catch(() => setErro('Não deu.'))
  const cat = CATEGORIAS[passo]

  return (
    <div className="grande premios">
      <div className="grande-topo">
        <button className="redondo" onClick={onClose} aria-label="Fechar"><Ic n="fechar" /></button>
        <div className="grande-info">
          <b>Prémios da noite</b>
          <span>{eleitores} {eleitores === 1 ? 'pessoa votou' : 'pessoas votaram'}</span>
        </div>
      </div>

      <div className="premios-corpo">
        {!dados && <Esqueleto n={4} />}

        {fase === 'brevemente' && (
          <div className="premios-espera">
            <span className="premios-trofeu"><Emoji e="🏆" /></span>
            <p>A votação abre às <b>{hora(ABRE)}</b> do dia 31.</p>
            <p>Os vencedores são revelados à <b>{hora(REVELA)}</b>.</p>
            <div className="premios-lista">
              {CATEGORIAS.map((c) => <span key={c.id}><Emoji e={c.icon} /> {c.nome}</span>)}
            </div>
          </div>
        )}

        {fase === 'aberta' && (cat ? (
          <>
            <div className="premios-pontos">
              {CATEGORIAS.map((c, i) => (
                <button key={c.id} className={`${i === passo ? 'on' : ''} ${meu(c.id) ? 'feito' : ''}`} onClick={() => setPasso(i)} aria-label={c.nome} />
              ))}
            </div>
            <div key={cat.id} className="premios-cat">
              <span className="premios-icon"><Emoji e={cat.icon} /></span>
              <p className="votacao-pergunta">{cat.nome}</p>
            </div>
            <div className="votacao-nomes">
              {todos.map((n) => (
                <button key={n} className={meu(cat.id) === n ? 'on' : ''} onClick={() => votar(cat.id, n)}>{n}</button>
              ))}
            </div>
          </>
        ) : (
          <div className="premios-espera">
            <span className="premios-trofeu">✅</span>
            <p>Votaste em tudo</p>
            <p>Os vencedores são revelados à <b>{hora(REVELA)}</b>.</p>
            <button className="ghost" onClick={() => setPasso(0)}>Rever os meus votos</button>
          </div>
        ))}

        {fase === 'revelada' && (
          <div className="premios-res">
            {CATEGORIAS.slice(0, revelados).map((c) => {
              const v = vencedores(c.id)
              return (
                <div key={c.id} className="premio">
                  <span className="premios-icon"><Emoji e={c.icon} /></span>
                  <div>
                    <small>{c.nome}</small>
                    <b>{v.nomes.length ? v.nomes.join(' & ') : 'Ninguém votou 🤷'}</b>
                    {v.votos > 0 && <span>{v.votos} {v.votos === 1 ? 'voto' : 'votos'}</span>}
                  </div>
                </div>
              )
            })}
            {revelados < CATEGORIAS.length ? (
              <button className="cta premios-revelar" onClick={revelar} disabled={aRevelar}>
                <Ic n="trofeu" /> Revelar: <Emoji e={CATEGORIAS[revelados].icon} /> {CATEGORIAS[revelados].nome}
              </button>
            ) : <p className="votacao-dica">Parabéns aos vencedores 🎉</p>}
          </div>
        )}
        {erro && <p className="erro">{erro}</p>}
      </div>

      {host && dados && (
        <div className="premios-host">
          <small>Anfitrião:</small>
          <button className={dados.fase === 'aberta' ? 'on' : ''} onClick={() => forcar('aberta')}>Abrir já</button>
          <button className={dados.fase === 'revelada' ? 'on' : ''} onClick={() => forcar('revelada')}>Revelar já</button>
          <button className={dados.fase === 'auto' ? 'on' : ''} onClick={() => forcar('auto')}>Pela hora</button>
        </div>
      )}
      {festa > 0 && <Confetti key={festa} />}
    </div>
  )
}
