import { useEffect, useRef, useState } from 'react'
import Lista from './Lista.jsx'
import Foto from './Foto.jsx'
import Jogos from './Jogos.jsx'
import Timeline from './Timeline.jsx'
import Logo from './Logo.jsx'
import Musica from './Musica.jsx'
import { BarraAgora, useSpotify } from './AgoraTocar.jsx'
import { desafioAgora } from './desafios.js'
import Countdown from './Contagem.jsx'
import Entrada from './Entrada.jsx'
import MeiaNoite from './MeiaNoite.jsx'
import { entrar, processarFila, subscribe } from './store.js'
import { eAnfitriao, sairAnfitriao } from './anfitriao.js'
import Ic from './Ic.jsx'

// Ícones de linha (estilo apps atuais), desenhados à mão em SVG
const ICONES = {
  lista: <><path d="M9 6h11M9 12h11M9 18h11" /><path d="m3.5 6 1.5 1.5L7.5 5M3.5 12l1.5 1.5 2.5-2.5M3.5 18l1.5 1.5 2.5-2.5" /></>,
  foto: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  timeline: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m3 16 5-5 4 4 3-3 6 6" /><circle cx="15.5" cy="8.5" r="1.5" /></>,
  musica: <><path d="M9 18V5l11-2v13" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></>,
  jogos: <><rect x="4" y="4" width="16" height="16" rx="4" /><circle cx="9" cy="9" r="1.2" /><circle cx="15" cy="15" r="1.2" /><circle cx="15" cy="9" r="1.2" /><circle cx="9" cy="15" r="1.2" /></>,
}

const TABS = [
  { id: 'lista', label: 'Lista' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'musica', label: 'Playlist' },
  { id: 'jogos', label: 'Jogos' },
]

// Mostra o desafio da meia hora uma vez a cada pessoa
function useDesafio() {
  const [d, setD] = useState(null)
  useEffect(() => {
    const ver = () => {
      const x = desafioAgora()
      const vistos = JSON.parse(localStorage.getItem('wbw-desafios') || '[]')
      setD(x && !vistos.includes(x.id) ? x : null)
    }
    ver()
    const t = setInterval(ver, 20000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => { if (d) navigator.vibrate?.([200, 100, 200]) }, [d?.id])
  const visto = () => {
    const vistos = JSON.parse(localStorage.getItem('wbw-desafios') || '[]')
    localStorage.setItem('wbw-desafios', JSON.stringify([...vistos, d.id]))
    setD(null)
  }
  return [d, visto]
}

const CORES = ['#c8412b', '#d4a24c', '#8a7a5c', '#e8c77a', '#9fb8a8']
const corDe = (n) => CORES[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % CORES.length]

// true quando a página já não está no topo (o cabeçalho ganha fundo)
function useRolou() {
  const [r, setR] = useState(false)
  useEffect(() => {
    const f = () => setR(window.scrollY > 8)
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  return r
}

// Encolhe o menu quando desces e volta a abrir quando sobes
function useMenuMini(tab) {
  const [mini, setMini] = useState(false)
  useEffect(() => {
    setMini(false)
    let ultimo = window.scrollY
    let pedido = 0
    const ver = () => {
      pedido = 0
      const y = window.scrollY
      const fim = y + window.innerHeight >= document.documentElement.scrollHeight - 4
      if (y < 60) setMini(false)
      else if (y - ultimo > 6 && !fim) setMini(true)
      else if (ultimo - y > 6) setMini(false)
      ultimo = y
    }
    const onScroll = () => { if (!pedido) pedido = requestAnimationFrame(ver) }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(pedido) }
  }, [tab])
  return mini
}

export default function App() {
  const [name, setName] = useState(() => localStorage.getItem('wbw-name') || '')
  const [host, setHost] = useState(() => eAnfitriao())
  const [tab, setTab] = useState(() => {
    const q = new URLSearchParams(location.search)
    return q.has('recap') || q.has('timeline') ? 'timeline' : q.has('premios') ? 'jogos' : 'lista'
  })
  const [anterior, setAnterior] = useState('lista') // para onde volta ao fechar a câmara
  const som = useSpotify()
  const mini = useMenuMini(tab)
  const rolou = useRolou()
  // Direção da animação ao trocar de separador (para a esquerda ou para a direita)
  // (calculada só quando o separador muda, para a animação não repetir noutras atualizações)
  const ordem = TABS.findIndex((t) => t.id === tab)
  const ultima = useRef({ ordem, dir: 'para-dir' })
  if (ultima.current.ordem !== ordem) ultima.current = { ordem, dir: ordem > ultima.current.ordem ? 'para-dir' : 'para-esq' }
  const dir = ultima.current.dir
  useEffect(() => { window.scrollTo(0, 0) }, [ordem])
  const [novoDesafio, vistoDesafio] = useDesafio()
  const [desafio, setDesafio] = useState(null) // desafio aceite, à espera da foto

  // Fotos que ficaram por enviar: tenta ao abrir, quando volta a rede e de 30 em 30s
  useEffect(() => {
    processarFila()
    const t = setInterval(processarFila, 30000)
    window.addEventListener('online', processarFila)
    return () => { clearInterval(t); window.removeEventListener('online', processarFila) }
  }, [])
  // Entra na lista da festa e avisa quando chega alguém novo
  const [chegou, setChegou] = useState(null)
  useEffect(() => {
    if (!name) return
    entrar(name).catch(() => {})
    let t
    const off = subscribe((p) => {
      const n = p.new?.name
      if (p.eventType !== 'INSERT' || !n || n === name) return
      setChegou(n)
      clearTimeout(t)
      t = setTimeout(() => setChegou(null), 4000)
    }, 'pessoas')
    return () => { off(); clearTimeout(t) }
  }, [name])
  const [aberto, setAberto] = useState(false) // tocar na ilha volta a abrir o menu
  useEffect(() => setAberto(false), [mini, tab])
  const encolhido = mini && !aberto

  if (!name) return <Entrada onEnter={(n) => { localStorage.setItem('wbw-name', n); setName(n) }} />

  const popDesafio = novoDesafio && (
        <div className="desafio-fundo">
          <div className="desafio-pop">
            <span className="desafio-icon"><Ic n="alvo" /></span>
            <small>Desafio surpresa</small>
            <p>{novoDesafio.txt}</p>
            <button className="cta" onClick={() => { setDesafio(novoDesafio); vistoDesafio(); abrirCamara() }}><Ic n="camara" /> Aceitar</button>
            <button className="ghost" onClick={vistoDesafio}>Agora não</button>
          </div>
        </div>
      )

  const abrirCamara = () => { if (tab !== 'foto') setAnterior(tab); setTab('foto') }

  if (tab === 'foto') return (
    <>
      <Foto name={name} desafio={desafio} onDesafioFeito={() => setDesafio(null)} onSair={() => setTab(anterior)} />
      {popDesafio}
    </>
  )

  return (
    <div className={`app ${encolhido ? 'mini' : ''} ${rolou ? 'rolou' : ''}`}>
      <header className="top">
        <Logo height={40} />
        <Countdown />
        <button
          className="me"
          style={{ '--c': corDe(name) }}
          aria-label={`${name} — mudar de nome`}
          onClick={() => { if (confirm(`Estás como ${name}. Mudar de nome?`)) { localStorage.removeItem('wbw-name'); setName('') } }}
        >
          {name.trim()[0]?.toUpperCase()}
          {host && (
            <span
              className="me-coroa"
              title="Modo anfitrião (toca para sair)"
              role="button"
              onClick={(e) => {
                e.stopPropagation()
                if (confirm('Sair do modo anfitrião?')) { sairAnfitriao(); setHost(false) }
              }}
            ><Ic n="coroa" /></span>
          )}
        </button>
      </header>
      <main key={tab} className={`troca ${dir}`}>
        {tab === 'lista' ? <Lista name={name} /> : tab === 'jogos' ? <Jogos name={name} /> : tab === 'musica' ? <Musica name={name} estado={som} /> : <Timeline name={name} />}
      </main>
      {tab !== 'musica' && <BarraAgora estado={som} onClick={() => setTab('musica')} />}
      {popDesafio}
      <MeiaNoite onFoto={abrirCamara} />
      {chegou && <div key={chegou} className="chegou" role="status"><b>{chegou}</b> chegou à festa</div>}
      <nav className={`tabs ${encolhido ? 'mini' : ''}`}>
        <div className="tabs-pilula" onClickCapture={(e) => { if (encolhido) { e.stopPropagation(); setAberto(true) } }}>
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">{ICONES[t.id]}</svg>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
        <button className="bola" aria-label="Abrir câmara" onClick={abrirCamara}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{ICONES.foto}</svg>
        </button>
      </nav>
    </div>
  )
}
