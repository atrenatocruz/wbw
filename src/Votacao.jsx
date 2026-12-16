import { useEffect, useState } from 'react'
import { CARTAS } from './cartas.js'
import { listNames, novaVotacao, subscribe, votacaoAtual, votar } from './store.js'
import Ic from './Ic.jsx'
import { Esqueleto, Vazio } from './Estados.jsx'

const PERGUNTAS = CARTAS['Quem é mais provável']

// Todos votam no telemóvel; os resultados aparecem em direto para todos
export default function Votacao({ name, onClose }) {
  const [v, setV] = useState(undefined)
  const [nomes, setNomes] = useState([])
  const [erro, setErro] = useState('')

  const carregar = () => votacaoAtual().then(setV).catch(() => setErro('Sem ligação.'))
  useEffect(() => {
    carregar()
    listNames().then(setNomes).catch(() => {})
    document.body.style.overflow = 'hidden'
    const a = subscribe(carregar, 'votacoes')
    const b = subscribe(carregar, 'votos')
    return () => { a(); b(); document.body.style.overflow = '' }
  }, [])

  const nova = async () => {
    const usadas = v ? [v.pergunta] : []
    const opcoes = PERGUNTAS.filter((p) => !usadas.includes(p))
    try { await novaVotacao(opcoes[Math.floor(Math.random() * opcoes.length)]) } catch { setErro('Não deu. Tenta outra vez.') }
  }

  const meu = v?.votos.find((x) => x.eleitor === name)?.alvo
  const escolher = async (alvo) => {
    setV((x) => ({ ...x, votos: [...x.votos.filter((y) => y.eleitor !== name), { eleitor: name, alvo }] }))
    try { await votar(v.id, name, alvo) } catch { setErro('O voto não foi. Tenta outra vez.'); carregar() }
  }

  const todos = [...new Set([name, ...nomes, ...(v?.votos.map((x) => x.alvo) || [])].map((n) => n.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
  const contagem = {}
  v?.votos.forEach((x) => { contagem[x.alvo] = (contagem[x.alvo] || 0) + 1 })
  const ranking = Object.entries(contagem).sort((a, b) => b[1] - a[1])
  const max = ranking[0]?.[1] || 1
  const total = v?.votos.length || 0

  return (
    <div className="grande votacao">
      <div className="grande-topo">
        <button className="redondo" onClick={onClose} aria-label="Fechar"><Ic n="fechar" /></button>
        <div className="grande-info">
          <b>Votação ao vivo</b>
          <span>{total} {total === 1 ? 'voto' : 'votos'} · todos votam no telemóvel</span>
        </div>
      </div>

      <div className="votacao-corpo">
        {v === undefined && <Esqueleto n={4} />}
        {v === null && <Vazio ic="voto" titulo="Ainda não há perguntas" texto="Carrega em Nova pergunta para começar." />}
        {v && (
          <>
            <p className="votacao-pergunta">{v.pergunta}</p>

            {meu ? (
              <>
                <div className="votacao-res">
                  {ranking.map(([n, c], i) => (
                    <div key={n} className={`votacao-linha ${i === 0 ? 'lider' : ''}`}>
                      <i style={{ width: `${(c / max) * 100}%` }} />
                      <span>{i === 0 ? '👑 ' : ''}{n}</span>
                      <b>{c}</b>
                    </div>
                  ))}
                </div>
                <p className="votacao-dica">Votaste em <b>{meu}</b>. Toca num nome para mudar.</p>
              </>
            ) : (
              <p className="votacao-dica">Em quem votas? Os resultados aparecem depois de votares.</p>
            )}

            <div className="votacao-nomes">
              {todos.map((n) => (
                <button key={n} className={meu === n ? "on" : ""} onClick={() => escolher(n)}>{n}</button>
              ))}
            </div>
          </>
        )}
        {erro && <p className="erro">{erro}</p>}
      </div>

      <button className="cta" onClick={nova}><Ic n="dado" /> Nova pergunta</button>
    </div>
  )
}
