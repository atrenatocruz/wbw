import { useEffect, useRef, useState } from 'react'
import { listMusicas, online, spotify, subscribe } from './store.js'
import { CartaoAgora } from './AgoraTocar.jsx'
import Ic from './Ic.jsx'
import { Esqueleto, Vazio } from './Estados.jsx'

// A partir das 20h do dia 31, o normal é mandar para a fila
const FESTA = new Date(2026, 11, 31, 20)

export default function Musica({ name, estado }) {
  const [destino, setDestino] = useState(() => (Date.now() >= FESTA ? 'fila' : 'playlist'))
  const [q, setQ] = useState('')
  const [faixas, setFaixas] = useState([])
  const [aProcurar, setAProcurar] = useState(false)
  const [feitas, setFeitas] = useState({}) // uri -> 'a enviar' | 'ok'
  const [musicas, setMusicas] = useState([])
  const [aviso, setAviso] = useState('')
  const [lista, setLista] = useState([]) // músicas que já estão na playlist
  const [verLista, setVerLista] = useState(false)
  const ultima = useRef('')

  const loadMusicas = () => listMusicas().then(setMusicas).catch(() => {})
  const loadLista = () => spotify({ acao: 'playlist' }).then((d) => setLista(d.faixas)).catch(() => {})
  useEffect(() => {
    if (!online) return
    loadMusicas()
    loadLista()
    return subscribe(() => { loadMusicas(); loadLista() }, 'musicas')
  }, [])
  const naPlaylist = new Set(lista.map((f) => f.uri))

  // Pesquisa enquanto escreves (espera um bocadinho para não gastar pedidos)
  useEffect(() => {
    const texto = q.trim()
    if (!texto) return setFaixas([])
    const t = setTimeout(async () => {
      ultima.current = texto
      setAProcurar(true)
      try {
        const d = await spotify({ acao: 'pesquisar', q: texto })
        if (ultima.current === texto) setFaixas(d.faixas)
      } catch {
        setAviso('A pesquisa falhou. Tenta outra vez.')
      }
      setAProcurar(false)
    }, 450)
    return () => clearTimeout(t)
  }, [q])

  const adicionar = async (f) => {
    setAviso('')
    setFeitas((x) => ({ ...x, [f.uri]: 'a enviar' }))
    try {
      await spotify({ acao: 'adicionar', destino, nome: name, ...f })
      setFeitas((x) => ({ ...x, [f.uri]: 'ok' }))
      if (destino === 'playlist') setLista((l) => [...l, f])
    } catch (e) {
      setFeitas((x) => ({ ...x, [f.uri]: undefined }))
      setAviso(e.message === 'sem-aparelho'
        ? 'O Spotify não está a tocar. Põe na playlist ou pede ao anfitrião para dar play.'
        : 'Não deu para adicionar. Tenta outra vez.')
    }
  }

  if (!online) return <p className="vazio">A música precisa de ligação ao servidor.</p>
  if (!estado) return <section><h1>Playlist</h1><Esqueleto n={4} /></section>
  if (!estado.ligado) return (
    <section>
      <h1>Playlist</h1>
      <Vazio ic="relogio" titulo="O Spotify ainda não está ligado" texto="O anfitrião tem de ligar a conta. Volta daqui a pouco." />
    </section>
  )

  return (
    <section>
      <h1>Playlist</h1>

      {estado.aTocar ? (
        <CartaoAgora estado={estado} />
      ) : estado.playlist && (
        <a className="a-tocar" href={estado.playlist.url} target="_blank" rel="noreferrer">
          {estado.playlist.imagem && <img src={estado.playlist.imagem} alt="" />}
          <div>
            <small><Ic n="lista" /> Playlist da festa</small>
            <b>{estado.playlist.nome}</b>
            <span>Abrir no Spotify ↗</span>
          </div>
        </a>
      )}

      <div className="destino">
        <button className={destino === 'playlist' ? 'on' : ''} onClick={() => setDestino('playlist')}><Ic n="lista" /> Playlist</button>
        <button className={destino === 'fila' ? 'on' : ''} onClick={() => setDestino('fila')}><Ic n="fila" /> Fila agora</button>
      </div>
      <p className="sub destino-dica">
        {destino === 'fila' ? 'Toca a seguir, na festa.' : 'Vai para a playlist da festa.'}
      </p>

      {lista.length > 0 && (
        <button className="ghost ver-lista" onClick={() => setVerLista(true)}>
          <Ic n="lista" /> Ver playlist completa ({lista.length})
        </button>
      )}

      <input
        className="pesquisa"
        type="search"
        placeholder="Procura música ou artista"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {aviso && <p className="erro">{aviso}</p>}

      <div className="faixas">
        {aProcurar && !faixas.length && <Esqueleto n={4} />}
        {faixas.map((f) => {
          const ja = feitas[f.uri] === 'ok' || (destino === 'playlist' && naPlaylist.has(f.uri))
          return (
          <div key={f.uri} className="faixa">
            {f.imagem ? <img src={f.imagem} alt="" /> : <span className="faixa-sem" />}
            <div className="faixa-txt">
              <b>{f.titulo}</b>
              <span>{f.artista}</span>
            </div>
            <button
              className={`faixa-add ${ja ? 'feita' : ''}`}
              onClick={() => adicionar(f)}
              disabled={ja || !!feitas[f.uri]}
              aria-label={ja ? 'Já está na playlist' : 'Adicionar'}
            >
              {ja ? '✓' : feitas[f.uri] ? '…' : '+'}
            </button>
          </div>
          )
        })}
      </div>

      {verLista && (
        <div className="grande">
          <div className="grande-topo">
            <button className="redondo" onClick={() => setVerLista(false)} aria-label="Fechar"><Ic n="fechar" /></button>
            <div className="grande-info">
              <b>{estado.playlist?.nome || 'Playlist'}</b>
              <span>{lista.length} {lista.length === 1 ? 'música' : 'músicas'}</span>
            </div>
          </div>
          <div className="lista-completa">
            {lista.map((f, i) => (
              <div key={`${f.uri}-${i}`} className="faixa">
                <span className="faixa-n">{i + 1}</span>
                {f.imagem ? <img src={f.imagem} alt="" /> : <span className="faixa-sem" />}
                <div className="faixa-txt">
                  <b>{f.titulo}</b>
                  <span>{f.artista}</span>
                </div>
              </div>
            ))}
          </div>
          {estado.playlist?.url && (
            <a className="cta abrir-spotify" href={estado.playlist.url} target="_blank" rel="noreferrer">Abrir no Spotify ↗</a>
          )}
        </div>
      )}

      {musicas.length > 0 && !q && (
        <>
          <h3 className="musicas-titulo">Últimas pedidas</h3>
          {musicas.map((m) => (
            <div key={m.id} className="faixa">
              {m.imagem ? <img src={m.imagem} alt="" /> : <span className="faixa-sem" />}
              <div className="faixa-txt">
                <b>{m.titulo}</b>
                <span>{m.artista}</span>
              </div>
              <span className="musica-quem">{m.destino === 'fila' ? '▶️' : '📋'} {m.name}</span>
            </div>
          ))}
        </>
      )}
    </section>
  )
}
