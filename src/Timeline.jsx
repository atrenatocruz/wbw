import { useEffect, useRef, useState } from 'react'
import { EMOJIS, contarFila, listPhotos, listReactions, online, photoUrl, removePhoto, subscribe, toggleReaction } from './store.js'
import { enviarDaGaleria } from './galeria.js'
import Ic from './Ic.jsx'
import { Esqueleto, Vazio } from './Estados.jsx'
import Emoji from './Emoji.jsx'
import Recap, { recapAberto } from './Recap.jsx'

const hora = (d) => d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
const MEIA_NOITE = new Date(2027, 0, 1)
const CORES = ['#ff3ea5', '#c6ff3d', '#6b4cff', '#ffd23e', '#3ee0ff']
const cor = (n) => CORES[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % CORES.length]

// "agora", "há 5 min", ou a hora
function quando(d) {
  const min = Math.floor((Date.now() - d) / 60000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  return hora(d)
}

export default function Timeline({ name }) {
  const [fotos, setFotos] = useState(null)
  const [reacoes, setReacoes] = useState([])
  const [aEnviar, setAEnviar] = useState(0)
  const [erro, setErro] = useState('')
  const [naFila, setNaFila] = useState(0)
  const [recap, setRecap] = useState(() => new URLSearchParams(location.search).has('recap') && recapAberto())

  const load = () => listPhotos().then(setFotos).catch(() => { setErro('Não deu para carregar as fotos.'); setFotos((x) => x || []) })
  const loadReacoes = () => listReactions().then(setReacoes).catch(() => {})
  useEffect(() => {
    if (!online) return
    load()
    loadReacoes()
    const a = subscribe(load, 'photos')
    const b = subscribe(loadReacoes, 'reactions')
    const f = (e) => setNaFila(e.detail)
    window.addEventListener('wbw-fila', f)
    contarFila()
    return () => { a(); b(); window.removeEventListener('wbw-fila', f) }
  }, [])

  if (!online) return <p className="vazio">A timeline precisa de ligação ao servidor.</p>

  const enviar = async (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    if (!files.length) return
    setErro('')
    setAEnviar(files.length)
    if (await enviarDaGaleria(files, name, setAEnviar)) setErro('Alguma foto não foi enviada. Tenta outra vez.')
    load()
  }

  const apagar = async (row) => {
    if (!confirm('Apagar esta foto?')) return
    await removePhoto(row).catch(() => setErro('Não deu para apagar.'))
    load()
  }

  // on = true põe, false tira, undefined troca
  const reagir = async (foto, emoji, on) => {
    const tenho = reacoes.some((r) => r.photo_id === foto.id && r.name === name && r.emoji === emoji)
    if (on === undefined) on = !tenho
    if (on === tenho) return
    // Mostra logo a mudança; o servidor confirma depois
    setReacoes((rs) => on
      ? [...rs, { photo_id: foto.id, name, emoji }]
      : rs.filter((r) => !(r.photo_id === foto.id && r.name === name && r.emoji === emoji)))
    await toggleReaction(foto.id, name, emoji, on).catch(loadReacoes)
  }

  // Mais recentes primeiro, com a passagem para 2027 assinalada
  const feed = []
  ;[...(fotos || [])].reverse().forEach((f, i, arr) => {
    const antes = arr[i - 1]
    if (antes && new Date(antes.taken_at) >= MEIA_NOITE && new Date(f.taken_at) < MEIA_NOITE) feed.push({ meiaNoite: true })
    feed.push(f)
  })

  return (
    <section>
      <h1>Timeline</h1>
      <p className="sub">A noite toda, ao vivo.{fotos?.length > 0 && <> {fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}.</>}</p>

      {recapAberto() && (
        <button className="recap-entrada" onClick={() => setRecap(true)}>
          <Emoji e="🎞️" />
          <span><b>Recap da noite</b><small>As melhores fotos e os vencedores</small></span>
          <Ic n="play" />
        </button>
      )}
      {recap && <Recap onClose={() => setRecap(false)} />}

      <label className="cta enviar">
        {aEnviar ? `A enviar ${aEnviar}…` : <><Ic n="mais" /> Adicionar fotos</>}
        <input type="file" accept="image/*" multiple onChange={enviar} hidden disabled={aEnviar > 0} />
      </label>
      {erro && <p className="erro">{erro}</p>}
      {naFila > 0 && (
        <p className="fila-aviso"><Ic n="relogio" /> {naFila} {naFila === 1 ? 'foto tua à espera' : 'fotos tuas à espera'} de rede. Enviam sozinhas.</p>
      )}

      {fotos === null && <><Esqueleto tipo="post" /><Esqueleto tipo="post" /></>}
      {fotos?.length === 0 && <Vazio ic="camara" titulo="Ainda não há fotos" texto="Tira a primeira com a bola rosa, em baixo." />}

      <div className="feed">
        {feed.map((f) => f.meiaNoite ? (
          <div key="meia-noite" className="tl-meia-noite">
            <span>00:00</span>
            🎆 Feliz 2027! 🎆
          </div>
        ) : (
          <Post
            key={f.id}
            f={f}
            name={name}
            reacoes={reacoes.filter((r) => r.photo_id === f.id)}
            reagir={reagir}
            apagar={apagar}
          />
        ))}
      </div>
    </section>
  )
}

// Um post do feed: toque duplo na foto dá ❤️
function Post({ f, name, reacoes, reagir, apagar }) {
  const ultimo = useRef(0)
  const [coracao, setCoracao] = useState(0)
  const [carregou, setCarregou] = useState(false)

  const tocar = () => {
    const agora = Date.now()
    if (agora - ultimo.current < 300) {
      ultimo.current = 0
      setCoracao(agora)
      navigator.vibrate?.(15)
      reagir(f, '❤️', true)
    } else ultimo.current = agora
  }

  const quem = [...new Set(reacoes.map((r) => r.name))]
  const d = new Date(f.taken_at)

  return (
    <article className="post">
      <header className="post-topo">
        <span className="post-avatar" style={{ '--c': cor(f.name) }}>{f.name.trim()[0]?.toUpperCase()}</span>
        <div className="post-quem">
          <b>{f.name}</b>
          <span>{quando(d)}</span>
        </div>
        {f.name === name && (
          <button className="post-apagar" onClick={() => apagar(f)} aria-label="Apagar foto"><Ic n="lixo" /></button>
        )}
      </header>

      <div
        className="post-foto"
        onClick={tocar}
        style={f.thumb ? { backgroundImage: `url(${photoUrl(f.thumb)})` } : undefined}
      >
        <img
          src={photoUrl(f.path)}
          alt={`Foto de ${f.name}`}
          loading="lazy"
          className={carregou ? 'ok' : ''}
          onLoad={() => setCarregou(true)}
          draggable="false"
        />
        {coracao > 0 && <span key={coracao} className="post-coracao"><Emoji e="❤️" /></span>}
      </div>

      <div className="post-reacoes">
        {EMOJIS.map((e) => {
          const n = reacoes.filter((r) => r.emoji === e).length
          const eu = reacoes.some((r) => r.emoji === e && r.name === name)
          return (
            <button key={e} className={eu ? 'on' : ''} onClick={() => reagir(f, e)}>
              <span key={eu ? 'on' : 'off'}><Emoji e={e} /></span>{n > 0 && <small>{n}</small>}
            </button>
          )
        })}
      </div>

      {quem.length > 0 && (
        <p className="post-gostos">
          Reagiram <b>{quem.slice(0, 2).join(', ')}</b>
          {quem.length > 2 && <> e mais <b>{quem.length - 2}</b></>}
        </p>
      )}
      {f.desafio && <p className="post-legenda"><b>{f.name}</b> 🎯 {f.desafio}</p>}
    </article>
  )
}
