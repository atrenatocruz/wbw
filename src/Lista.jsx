import { useEffect, useState } from 'react'
import { addItem, addNeed, lembrarFaltas, listItems, listNeeds, listPessoas, online, removeItem, removeNeed, subscribe, updateItem } from './store.js'
import Ic from './Ic.jsx'
import { Esqueleto, Vazio } from './Estados.jsx'
import Avisos from './Avisos.jsx'
import Info from './Info.jsx'
import { eAnfitriao } from './anfitriao.js'

const CATS = [
  { id: 'comida', label: 'Comida', icon: '🍕', cor: '#c8412b' },
  { id: 'bebida', label: 'Bebidas', icon: '🍾', cor: '#d4a24c' },
  { id: 'doces', label: 'Doces', icon: '🍰', cor: '#e8c77a' },
  { id: 'outros', label: 'Outros', icon: '🎉', cor: '#9fb8a8' },
]
// 'gelo' era uma categoria à parte; agora é tudo Outros. Os itens e as faltas
// que já estão guardados com 'gelo' continuam a aparecer, aqui.
const ALIAS = { gelo: 'outros' }
// Nunca devolver undefined: uma categoria desconhecida (ex.: 'outros' vindo da base de dados)
// fazia rebentar o separador todo ao ler catDe(x).id
const catDe = (id) => CATS.find((c) => c.id === (ALIAS[id] || id)) || CATS[CATS.length - 1]
const daCat = (lista, id) => lista.filter((x) => catDe(x.category).id === id)

// Palavras "a sério" de um texto, sem acentos nem números (para apanhar repetidos)
const VAZIAS = ['garrafa', 'garrafas', 'pacote', 'pacotes', 'caixa', 'caixas', 'litro', 'litros', 'saco', 'sacos', 'para', 'com', 'umas', 'uns', 'muito', 'muitos']
const palavras = (t) =>
  t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z\s]/g, ' ')
    .split(/\s+/).filter((w) => w.length >= 4 && !VAZIAS.includes(w))
const parecido = (a, b) => palavras(a).some((x) => palavras(b).some((y) => x.slice(0, 4) === y.slice(0, 4) && (x.startsWith(y) || y.startsWith(x))))

export default function Lista({ name }) {
  const anfitriao = eAnfitriao()
  const [itemsRaw, setItems] = useState(null) // null = ainda a carregar
  const items = itemsRaw || []
  const [needs, setNeeds] = useState([])
  const [item, setItem] = useState('')
  const [cat, setCat] = useState('comida')
  const [falta, setFalta] = useState('')
  const [editar, setEditar] = useState(null) // { id, txt }
  const [erro, setErro] = useState('')
  const [confetti, setConfetti] = useState(0)

  const load = () => listItems().then(setItems).catch(() => { setErro('Não deu para carregar a lista.'); setItems((x) => x || []) })
  const loadNeeds = () => listNeeds().then(setNeeds).catch(() => {})
  useEffect(() => {
    load()
    loadNeeds()
    const a = subscribe(load)
    const b = subscribe(loadNeeds, 'needs')
    return () => { a(); b() }
  }, [])

  const guardar = async (row) => {
    try {
      await addItem(row)
      setErro('')
      setConfetti(Date.now())
      load()
      return true
    } catch {
      setErro('Não deu para guardar. Tenta outra vez.')
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (item.trim() && (await guardar({ name, item: item.trim(), category: cat }))) setItem('')
  }

  const apagar = async (id) => {
    await removeItem(id).catch(() => setErro('Não deu para apagar. Tenta outra vez.'))
    load()
  }

  const gravarEdicao = async (e) => {
    e.preventDefault()
    const txt = editar.txt.trim()
    if (txt) await updateItem(editar.id, { item: txt }).catch(() => setErro('Não deu para editar. Tenta outra vez.'))
    setEditar(null)
    load()
  }

  const juntarFalta = async (e) => {
    e.preventDefault()
    if (!falta.trim()) return
    await addNeed({ item: falta.trim(), category: cat }).catch(() => setErro('Não deu para guardar. Tenta outra vez.'))
    setFalta('')
    loadNeeds()
  }

  const pessoas = new Set(items.map((i) => i.name.toLowerCase())).size
  const donoDe = (n) => items.find((i) => i.need_id === n.id)
  const cobertas = needs.filter(donoDe).length
  const repetidos = item.trim() ? items.filter((i) => parecido(item, i.item)).slice(0, 3) : []

  return (
    <section>
      <h1>Quem traz o <em>quê?</em></h1>
      <p className="sub">{pessoas} {pessoas === 1 ? 'pessoa já disse o que traz' : 'pessoas já disseram o que trazem'}</p>

      <Avisos name={name} />
      <Info anfitriao={anfitriao} />

      <div className="cats-resumo">
        {CATS.map((c) => {
          const n = daCat(items, c.id).length
          return (
            <div key={c.id} className={`cat-tile ${n ? '' : 'vazia'}`} style={{ '--cor': c.cor }}>
              <span><Ic n={`cat-${c.id}`} /></span>
              <b>{n || 'falta'}</b>
            </div>
          )
        })}
      </div>

      {(needs.length > 0 || anfitriao) && (
        <div className="faltas">
          <div className="faltas-topo">
            <h3><Ic n="alvo" /> Falta trazer</h3>
            {needs.length > 0 && <span>{cobertas}/{needs.length}</span>}
          </div>
          {needs.length > 0 && (
            <div className="barra"><i style={{ width: `${(cobertas / needs.length) * 100}%` }} /></div>
          )}
          {needs.map((n) => {
            const dono = donoDe(n)
            return (
              <div key={n.id} className={`falta ${dono ? 'feita' : ''}`}>
                <span className="falta-icon"><Ic n={`cat-${catDe(n.category).id}`} /></span>
                <span className="what">{n.item}</span>
                {dono ? (
                  <span className="falta-dono"><Ic n="check" /> {dono.name}</span>
                ) : (
                  <button className="cta mini" onClick={() => guardar({ name, item: n.item, category: n.category, need_id: n.id })}>
                    Eu levo
                  </button>
                )}
                {anfitriao && (
                  <button className="x" aria-label="Tirar da lista" onClick={() => removeNeed(n.id).then(loadNeeds)}><Ic n="fechar" /></button>
                )}
              </div>
            )
          })}
          {anfitriao && (
            <form className="row" onSubmit={juntarFalta}>
              <input maxLength={80} placeholder={`O que falta? (${catDe(cat).label})`} value={falta} onChange={(e) => setFalta(e.target.value)} />
              <button className="cta" disabled={!falta.trim()}>+</button>
            </form>
          )}
        </div>
      )}

      <form className="add" onSubmit={submit}>
        <label className="add-titulo" htmlFor="add-item">O que vais levar?</label>
        <input id="add-item" maxLength={80} placeholder="Ex: 2 garrafas de espumante" value={item} onChange={(e) => setItem(e.target.value)} />
        <div className="tipos" role="radiogroup" aria-label="Tipo">
          {CATS.map((c) => (
            <button type="button" role="radio" aria-checked={cat === c.id} key={c.id} className={cat === c.id ? 'on' : ''} onClick={() => setCat(c.id)}>
              <Ic n={`cat-${c.id}`} />
              <span>{c.label}</span>
            </button>
          ))}
        </div>
        <button className="cta add-levar" disabled={!item.trim()}>Eu levo</button>
        {repetidos.length > 0 && (
          <p className="repetido">
            <Ic n="olhos" /> Já há quem traga: {repetidos.map((r) => `${r.item} (${r.name})`).join(', ')}
          </p>
        )}
        {erro && <p className="erro">{erro}</p>}
      </form>

      {CATS.map((c) => {
        const rows = daCat(items, c.id)
        if (!rows.length) return null
        return (
          <div key={c.id} className="cat" style={{ '--cor': c.cor }}>
            <h3>{c.label} <span>{rows.length}</span></h3>
            {rows.map((r) => (
              <div key={r.id} className="card">
                <span className="avatar">{r.name.trim()[0]?.toUpperCase()}</span>
                {editar?.id === r.id ? (
                  <form className="editar" onSubmit={gravarEdicao}>
                    <input autoFocus maxLength={80} value={editar.txt} onChange={(e) => setEditar({ ...editar, txt: e.target.value })} />
                    <button className="cta mini">OK</button>
                  </form>
                ) : (
                  <span className="card-txt">
                    <span className="what">{r.item}</span>
                    <span className="who">{r.name}</span>
                  </span>
                )}
                {r.name === name && editar?.id !== r.id && (
                  <>
                    <button className="x" aria-label="Editar" onClick={() => setEditar({ id: r.id, txt: r.item })}><Ic n="lapis" /></button>
                    <button className="x" aria-label="Apagar" onClick={() => apagar(r.id)}><Ic n="fechar" /></button>
                  </>
                )}
                {anfitriao && r.name !== name && (
                  <button className="x" aria-label="Apagar (anfitrião)" onClick={() => confirm(`Apagar "${r.item}" de ${r.name}?`) && apagar(r.id)}><Ic n="fechar" /></button>
                )}
              </div>
            ))}
          </div>
        )
      })}

      {anfitriao && <NaApp items={items} />}

      {itemsRaw === null && <Esqueleto n={3} />}
      {itemsRaw?.length === 0 && <Vazio ic="lista" titulo="A lista ainda está vazia" texto="Sê o primeiro a dizer o que trazes." />}
      {!online && <p className="offline">Modo teste: a lista só fica guardada neste telemóvel.</p>}
      {confetti > 0 && <Confetti key={confetti} />}
    </section>
  )
}

// Só anfitriões e admin: quem está na app e se já disse o que traz
function NaApp({ items }) {
  const [pessoas, setPessoas] = useState([])
  useEffect(() => {
    const load = () => listPessoas().then(setPessoas).catch(() => {})
    load()
    return subscribe(load, 'pessoas')
  }, [])
  const trazem = new Set(items.map((i) => i.name))
  const lista = [...pessoas].sort((a, b) => trazem.has(a.name) - trazem.has(b.name))
  const semNada = lista.filter((p) => !trazem.has(p.name)).length
  const [aviso, setAviso] = useState('')
  const [aEnviar, setAEnviar] = useState(false)
  const lembrar = async () => {
    if (!confirm('Mandar um aviso a quem ainda não disse o que traz?')) return
    setAEnviar(true)
    try {
      const r = await lembrarFaltas()
      setAviso(r.espera ? 'Já foi enviado hoje. Só dá uma vez por dia.'
        : r.enviados ? `Aviso enviado a ${r.enviados} de ${semNada}. ${r.enviados < semNada ? 'Os outros não têm avisos ligados: manda a mensagem no grupo.' : ''}`
        : 'Ninguém tem avisos ligados. Manda a mensagem no grupo.')
    } catch { setAviso('Não deu para enviar. Tenta outra vez.') }
    setAEnviar(false)
  }
  const partilhar = async () => {
    const nomes = lista.filter((p) => !trazem.has(p.name)).map((p) => p.name).join(', ')
    const text = `Ainda falta dizerem o que trazem para a festa: ${nomes}. É aqui: https://pda2627.vercel.app`
    try {
      if (navigator.share) await navigator.share({ text })
      else { await navigator.clipboard.writeText(text); setAviso('Mensagem copiada.') }
    } catch (e) { if (e.name !== 'AbortError') setAviso('Não deu para partilhar.') }
  }
  const hora = (d) => new Date(d).toLocaleString('pt-PT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  return (
    <details className="faltas na-app">
      <summary className="faltas-topo">
        <h3><Ic n="coroa" /> Na app</h3>
        <span>{pessoas.length}</span>
      </summary>
      <p className="na-app-resumo">{semNada} ainda sem dizer o que trazem</p>
      {semNada > 0 && (
        <div className="na-app-lembrar">
          <button className="cta" disabled={aEnviar} onClick={lembrar}><Ic n="sino" /> Lembrar</button>
          <button className="ghost" onClick={partilhar}>Mandar ao grupo</button>
        </div>
      )}
      {aviso && <p className="na-app-resumo" role="status">{aviso}</p>}
      {lista.map((p) => (
        <div key={p.name} className="na-app-linha">
          <span className="avatar">{p.name.trim()[0]?.toUpperCase()}</span>
          <span className="card-txt">
            <span className="what">{p.name}</span>
            <span className="who">Entrou {hora(p.criado)}</span>
          </span>
          {trazem.has(p.name) ? <Ic n="check" /> : <small className="na-app-falta">falta</small>}
        </div>
      ))}
    </details>
  )
}

const CORES = ['#c8412b', '#d4a24c', '#8a7a5c', '#e8c77a', '#9fb8a8']
const DOURADOS = ['#d4a24c', '#e8c77a', '#f3ead8', '#b8862f', '#c8412b']
export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 60 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${Math.random() * 100}%`,
            background: DOURADOS[i % DOURADOS.length],
            animationDelay: `${Math.random() * 0.3}s`,
            animationDuration: `${1 + Math.random()}s`,
            transform: `rotate(${Math.random() * 360}deg)`,
          }}
        />
      ))}
    </div>
  )
}
