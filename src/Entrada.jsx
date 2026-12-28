import { useEffect, useRef, useState } from 'react'
import Logo from './Logo.jsx'
import Countdown from './Contagem.jsx'
import Ic from './Ic.jsx'
import { ADMIN } from './store.js'
import { CODIGO, eAnfitriao, tentarAnfitriao } from './anfitriao.js'

const ua = navigator.userAgent
const IOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const ANDROID = /android/i.test(ua)
const SAFARI_IOS = IOS && !/crios|fxios|edgios/i.test(ua)
const INSTALADA = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

// Mostra o passo de instalar só no telemóvel, no browser, e só uma vez
const mostrarInstalar = () => (IOS || ANDROID) && !INSTALADA && !localStorage.getItem('wbw-instalar-visto')

const CORES = ['#c8412b', '#d4a24c', '#8a7a5c', '#e8c77a', '#9fb8a8']
const corDe = (n) => CORES[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % CORES.length]

export default function Entrada({ onEnter }) {
  const [passo, setPasso] = useState(mostrarInstalar() ? 'instalar' : 'nome')
  const seguir = () => {
    localStorage.setItem('wbw-instalar-visto', '1')
    setPasso('nome')
  }
  // 10 toques seguidos em qualquer sítio (ou ?anfitriao no link): pede o código de anfitrião
  const [host] = useState(() => eAnfitriao())
  const [pedir, setPedir] = useState(() => new URLSearchParams(location.search).has('anfitriao'))
  const [codigo, setCodigo] = useState('')
  const [erroCodigo, setErroCodigo] = useState('')
  const toques = useRef([])
  const tocar = () => {
    const agora = Date.now()
    toques.current = [...toques.current.filter((t) => agora - t < 4000), agora]
    if (toques.current.length < 10) return
    toques.current = []
    navigator.vibrate?.(60)
    setErroCodigo('')
    setPedir(true)
  }
  const entrarComoAnfitriao = (e) => {
    e.preventDefault()
    const r = tentarAnfitriao(codigo)
    if (r === 'sem-codigo') return setErroCodigo('Falta definir VITE_HOST_CODE no Vercel e voltar a publicar.')
    if (r === 'errado') return setErroCodigo('Código errado.')
    localStorage.setItem('wbw-instalar-visto', '1')
    navigator.vibrate?.([80, 60, 80])
    onEnter(ADMIN)
  }
  return (
    <div onPointerDown={tocar}>
      {host && <div className="modo-host"><Ic n="coroa" /> Modo anfitrião</div>}
      {passo === 'instalar' ? <Instalar onSeguir={seguir} /> : <Nome onEnter={onEnter} />}
      {pedir && (
        <div className="desafio-fundo">
          <form className="desafio-pop" onSubmit={entrarComoAnfitriao}>
            <span className="desafio-icon"><Ic n="coroa" /></span>
            <small>Modo anfitrião</small>
            <input
              autoFocus
              type="password"
              inputMode="text"
              placeholder="Código de anfitrião"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              aria-label="Código de anfitrião"
            />
            {erroCodigo && <p className="erro">{erroCodigo}</p>}
            <button className="cta" disabled={!codigo.trim() || !CODIGO}>Entrar</button>
            <button type="button" className="ghost" onClick={() => { setPedir(false); setCodigo(''); setErroCodigo('') }}>Cancelar</button>
          </form>
        </div>
      )}
    </div>
  )
}

function Nome({ onEnter }) {
  const [v, setV] = useState('')
  const nome = v.trim()
  const submit = (e) => {
    e.preventDefault()
    if (nome) onEnter(nome)
  }
  return (
    <form className="entrada" onSubmit={submit}>
      <div className="entrada-logo"><Logo height={150} /></div>
      <Countdown />

      <label className="entrada-campo">
        <span className="entrada-avatar" style={{ '--c': nome ? corDe(nome) : '#3a342d' }}>
          {nome ? nome[0].toUpperCase() : '?'}
        </span>
        <input autoFocus maxLength={40} placeholder="Como te chamas?" value={v} onChange={(e) => setV(e.target.value)} />
      </label>
      <button className="cta entrada-cta" disabled={!nome}>
        Entrar na festa <Ic n="seta" />
      </button>
      <small className="entrada-nota">Usa o nome que a malta conhece.</small>
    </form>
  )
}

function Instalar({ onSeguir }) {
  const [pedido, setPedido] = useState(() => window.pedidoInstalar || null)
  useEffect(() => {
    const f = () => setPedido(window.pedidoInstalar)
    window.addEventListener('pode-instalar', f)
    return () => window.removeEventListener('pode-instalar', f)
  }, [])

  const instalar = async () => {
    pedido.prompt()
    const { outcome } = await pedido.userChoice
    window.pedidoInstalar = null
    setPedido(null)
    if (outcome === 'accepted') onSeguir()
  }

  return (
    <div className="entrada instalar">
      <div className="instalar-icone">
        <img src="/icon-192.png" alt="" />
        <span>PDA 26/27</span>
      </div>
      <h1>Põe a app no ecrã principal</h1>
      <p className="entrada-frase">Assim abre em ecrã inteiro, sem a barra do browser.</p>

      {ANDROID && pedido ? (
        <button className="cta entrada-cta" onClick={instalar}>
          <Ic n="mais" /> Adicionar ao ecrã principal
        </button>
      ) : (
        <ol className="instalar-passos">
          {IOS ? (
            <>
              <li><span>1</span><p>Toca em <b className="instalar-btn"><Ic n="partilhar" /> Partilhar</b> {SAFARI_IOS ? 'na barra em baixo' : 'na barra do browser'}.</p></li>
              <li><span>2</span><p>Desliza e escolhe <b className="instalar-btn"><Ic n="maisquadrado" /> Adicionar ao ecrã principal</b>.</p></li>
              <li><span>3</span><p>Toca em <b>Adicionar</b>, no canto superior direito.</p></li>
              <li><span>4</span><p>Abre a app pelo ícone novo e entra lá.</p></li>
            </>
          ) : (
            <>
              <li><span>1</span><p>Toca no menu <b className="instalar-btn"><Ic n="pontos" /></b> no canto superior direito.</p></li>
              <li><span>2</span><p>Escolhe <b>Adicionar ao ecrã principal</b> ou <b>Instalar app</b>.</p></li>
              <li><span>3</span><p>Confirma e abre a app pelo ícone novo.</p></li>
            </>
          )}
        </ol>
      )}

      <button className="ghost entrada-saltar" onClick={onSeguir}>Continuar no browser</button>
      {SAFARI_IOS && /iphone|ipod/i.test(ua) && <span className="instalar-seta" aria-hidden="true"><Ic n="baixo" linha /></span>}
    </div>
  )
}
