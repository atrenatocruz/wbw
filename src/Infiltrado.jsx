import { useEffect, useState } from 'react'
import { infAbrirVoto, infAdivinhar, infComecar, infEntrar, infNova, infPartida, infSair, infVotar, subscribe } from './store.js'
import Ic from './Ic.jsx'
import Emoji from './Emoji.jsx'
import { Esqueleto } from './Estados.jsx'
import { Confetti } from './Lista.jsx'
import { eAnfitriao } from './anfitriao.js'

// Infiltrado: cada um vê a sua palavra no telemóvel, as pistas são em voz alta e o voto é secreto
const MIN = 4
const PAPEL = {
  civil: { nome: 'Civil', e: '🙂' },
  infiltrado: { nome: 'Infiltrado', e: '🕵️' },
  white: { nome: 'Mr. White', e: '🎩' },
}
const VENCE = {
  civis: { t: 'Os civis ganharam', e: '🙂' },
  infiltrados: { t: 'Os infiltrados ganharam', e: '🕵️' },
  white: { t: 'O Mr. White ganhou', e: '🎩' },
}
const CORES = ['#c8412b', '#d4a24c', '#9fb8a8', '#e8c77a', '#b07a5a', '#8a9fc8']
const corDe = (n) => CORES[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % CORES.length]

function Avatar({ name, fora }) {
  return <span className={`avatar inf-av ${fora ? 'fora' : ''}`} style={{ '--cor': corDe(name) }}>{name.trim()[0]?.toUpperCase()}</span>
}

export default function Infiltrado({ name, onClose }) {
  const [p, setP] = useState(undefined)
  const [erro, setErro] = useState('')
  const carregar = () => infPartida(name).then(setP).catch((e) => setErro(
    e?.message === 'sem-migracao' ? 'Falta correr a migração do Infiltrado no Supabase.' : 'Sem ligação.',
  ))
  useEffect(() => {
    carregar()
    document.body.style.overflow = 'hidden'
    // O tempo real vem de um contador: as tabelas do jogo já não são legíveis
    const subs = [subscribe(carregar, 'inf_ticks')]
    return () => { subs.forEach((f) => f()); document.body.style.overflow = '' }
  }, [])

  const fazer = (fn) => async () => {
    setErro('')
    navigator.vibrate?.(20)
    try { await fn() } catch { setErro('Não deu. Tenta outra vez.') }
    carregar()
  }
  // Só quem criou a sala avança; numa sala sem dono (app antiga) avança qualquer um
  const mando = !!p && (!p.dono || p.dono === name)
  const eu = p?.meu // só o que é meu: a minha palavra, o meu voto, se estou vivo

  // Recomeça com a mesma malta: sala nova com todos lá dentro e os papéis sorteados logo.
  // O par de palavras é escolhido no servidor, por isso nunca repete o da partida anterior.
  const novaPalavra = async () => {
    const nomes = p.jogadores.map((j) => j.name)
    const dono = p.dono || name // um anfitrião de fora não entra no jogo nem fica com a sala
    const nova = await infNova(p, dono, nomes)
    await infComecar({ id: nova }, dono)
  }

  let corpo
  if (p === undefined) corpo = <Esqueleto n={4} />
  else if (!p) corpo = (
    <div className="inf-hero">
      <Emoji e="🕵️" className="inf-hero-ic" />
      <p>Ainda não há partida.</p>
      <button className="cta" onClick={fazer(() => infNova(null, name))}><Ic n="play" /> Criar sala</button>
    </div>
  )
  else if (p.estado === 'sala') corpo = <Sala p={p} name={name} eu={eu} mando={mando} fazer={fazer} />
  else if (p.estado === 'fim') corpo = <Fim p={p} name={name} mando={mando} fazer={fazer} />
  else if (!eu) corpo = (
    <div className="inf-hero">
      <Emoji e="👀" className="inf-hero-ic" />
      <p>Há uma partida a decorrer.<br />Entras na próxima.</p>
    </div>
  )
  else corpo = <Jogo p={p} name={name} eu={eu} mando={mando} fazer={fazer} />

  return (
    <div className="grande pr inf">
      <div className="grande-topo">
        <button className="redondo" onClick={onClose} aria-label="Fechar"><Ic n="fechar" /></button>
        <div className="grande-info">
          <b>Infiltrado</b>
          <span>{p && !['sala', 'fim'].includes(p.estado) ? `Ronda ${p.ronda}` : 'Quem tem a palavra diferente?'}</span>
        </div>
      </div>
      <div className="pr-corpo">
        {corpo}
        {/* Recomeçar a meio com outra palavra, sem perder ninguém */}
        {p && !['sala', 'fim'].includes(p.estado) && (p.dono === name || eAnfitriao()) && (
          <button className="ghost" onClick={() => window.confirm('Nova palavra para todos, com os mesmos jogadores?') && fazer(novaPalavra)()}><Ic n="virar" /> Nova palavra para todos</button>
        )}
        {/* Saída para quando alguém desaparece a meio: o dono ou um anfitrião */}
        {p && !['sala', 'fim'].includes(p.estado) && (p.dono === name || eAnfitriao()) && (
          <button className="ghost" onClick={() => window.confirm('Acabar esta partida e abrir uma sala nova?') && fazer(() => infNova(p, name))()}>Acabar a partida</button>
        )}
        {erro && <p className="erro">{erro}</p>}
      </div>
    </div>
  )
}

function Sala({ p, name, eu, mando, fazer }) {
  const n = p.jogadores.length
  const comecar = () => infComecar(p, name) // os papéis e as palavras são sorteados no servidor
  return (
    <>
      <div className="inf-hero">
        <Emoji e="🕵️" className="inf-hero-ic" />
        <p>Uma palavra. Alguém tem outra.<br />Descobre quem.</p>
      </div>
      <div className="inf-passos">
        <span><Emoji e="🤫" /> Vê a palavra</span>
        <span><Emoji e="👉" /> Dá uma pista</span>
        <span><Emoji e="🗳️" /> Vota</span>
      </div>

      <h3 className="pr-titulo">Na sala <small>{n}</small></h3>
      <div className="inf-sala">
        {p.jogadores.map((j) => (
          <div key={j.name} className={`inf-sala-j ${j.name === name ? 'eu' : ''}`}>
            <Avatar name={j.name} />
            <span>{j.name}{j.name === p.dono && ' 👑'}</span>
          </div>
        ))}
        {Array.from({ length: Math.max(0, MIN - n) }, (_, i) => (
          <div key={`v${i}`} className="inf-sala-j vazio"><span className="avatar inf-av">?</span><span>À espera</span></div>
        ))}
      </div>

      <div className="inf-acoes">
        {!eu && <button className="cta" onClick={fazer(() => infEntrar(p, name))}><Ic n="play" /> Entrar na sala</button>}
        {eu && n >= MIN && !mando && <p className="sub inf-centro">À espera que {p.dono} comece.</p>}
        {eu && n >= MIN && mando && <button className="cta" onClick={fazer(comecar)}><Ic n="play" /> Começar com {n}</button>}
        {eu && n < MIN && <p className="sub inf-centro">Faltam {MIN - n} para começar.</p>}
        {eu && <button className="ghost" onClick={fazer(() => infSair(p, name))}>Sair da sala</button>}
      </div>
    </>
  )
}

function Palavra({ p, eu }) {
  const [ver, setVer] = useState(false)
  // Esconde-se sozinha ao fim de 5 segundos
  useEffect(() => {
    if (!ver) return
    const t = setTimeout(() => setVer(false), 5000)
    return () => clearTimeout(t)
  }, [ver])
  const white = eu.papel === 'white'
  const txt = white ? 'Mr. White' : eu.palavra
  return (
    <button className={`inf-palavra ${ver ? 'on' : ''}`} onClick={() => setVer(!ver)} aria-live="polite">
      {ver ? (
        <>
          <small>{white ? 'Não tens palavra' : 'A tua palavra'}</small>
          {white && <Emoji e="🎩" className="inf-palavra-ic" />}
          <b>{txt}</b>
          <small>{white ? 'Ouve as pistas e faz bluff.' : 'Esconde-se sozinha daqui a pouco.'}</small>
        </>
      ) : (
        <>
          <Emoji e="🤫" className="inf-palavra-ic" />
          <b className="inf-palavra-tapa">Toca para ver</b>
          <small>Só tu. Tapa o ecrã.</small>
        </>
      )}
    </button>
  )
}

function Jogo({ p, name, eu, mando, fazer }) {
  const vivos = p.jogadores.filter((j) => j.vivo)
  const votantes = p.votantes || [] // quem já votou (não em quem)
  const meuVoto = p.meu?.voto || null
  const [palpite, setPalpite] = useState('')
  const fora = p.jogadores.find((j) => j.name === p.ultimo)
  const faltam = vivos.filter((j) => !votantes.includes(j.name)).map((j) => j.name)

  return (
    <>
      {eu.vivo
        ? <Palavra key={`${p.id}-${p.ronda}`} p={p} eu={eu} />
        : <div className="inf-aviso fora"><Emoji e="👀" /> Foste expulso. Agora só assistes.</div>}

      {fora && p.estado === 'jogo' && (
        <div className="inf-saiu">
          <Emoji e={PAPEL[fora.papel]?.e || '🙂'} className="inf-saiu-ic" />
          <div><b>{fora.name}</b> saiu<small>Era {PAPEL[fora.papel]?.nome}</small></div>
        </div>
      )}
      {p.aviso && <p className="inf-aviso">{p.aviso}</p>}

      <div className="inf-estado">
        {p.jogadores.map((j) => (
          <span key={j.name} className={j.vivo ? '' : 'fora'}><Avatar name={j.name} fora={!j.vivo} />{j.name}</span>
        ))}
      </div>

      {p.estado === 'jogo' && (
        <>
          <h3 className="pr-titulo">Pistas, por esta ordem</h3>
          <ol className="inf-ordem">
            {p.ordem.map((n, i) => (
              <li key={n} className={n === name ? 'eu' : ''}>
                <span className="inf-num">{i + 1}</span><Avatar name={n} /><span>{n}</span>{n === name && <small>tu</small>}
              </li>
            ))}
          </ol>
          <p className="sub">Uma palavra ou frase sobre a tua palavra, sem a dizer.</p>
          {!mando && <p className="sub inf-centro">Quando todos falarem, {p.dono} abre a votação.</p>}
          {mando && (eu.vivo || p.dono) && <button className="cta inf-fixo" onClick={fazer(() => infAbrirVoto(p, name))}><Ic n="voto" /> Todos falaram: votar</button>}
        </>
      )}

      {p.estado === 'voto' && (
        <>
          <h3 className="pr-titulo">Quem é o infiltrado?</h3>
          <div className="inf-barra"><i style={{ width: `${(votantes.length / vivos.length) * 100}%` }} /></div>
          <p className="sub">{votantes.length} de {vivos.length} votaram{faltam.length > 0 && faltam.length <= 4 ? ` · falta ${faltam.join(', ')}` : ''}</p>
          {!eu.vivo ? null
            : meuVoto ? <div className="inf-aviso"><Ic n="check" /> Votaste em <b>{meuVoto}</b>. À espera dos outros.</div>
            : (
              <div className="inf-votos">
                {vivos.filter((j) => j.name !== name).map((j) => (
                  <button key={j.name} onClick={fazer(() => infVotar(p, name, j.name))}>
                    <Avatar name={j.name} /><span>{j.name}</span>
                  </button>
                ))}
              </div>
            )}
        </>
      )}

      {p.estado === 'white' && (
        p.ultimo === name ? (
          <form className="inf-adivinha" onSubmit={(e) => { e.preventDefault(); if (palpite.trim()) fazer(() => infAdivinhar(p, name, palpite.trim()))() }}>
            <Emoji e="🎩" className="inf-hero-ic" />
            <h3 className="pr-titulo">Apanhado. Última hipótese</h3>
            <p className="sub">Qual é a palavra dos civis? Se acertares, ganhas.</p>
            <input value={palpite} onChange={(e) => setPalpite(e.target.value)} placeholder="A palavra deles" maxLength={40} autoFocus />
            <button className="cta" disabled={!palpite.trim()}>Arriscar</button>
          </form>
        ) : (
          <div className="inf-saiu">
            <Emoji e="🎩" className="inf-saiu-ic" />
            <div><b>{p.ultimo}</b> era o Mr. White<small>Está a tentar adivinhar a palavra…</small></div>
          </div>
        )
      )}
    </>
  )
}

function Fim({ p, name, mando, fazer }) {
  const v = VENCE[p.vencedor] || { t: 'Fim', e: '🎉' }
  const eu = p.jogadores.find((j) => j.name === name)
  const ganhei = eu && (p.vencedor === 'civis' ? eu.papel === 'civil' : p.vencedor === 'white' ? eu.papel === 'white' : eu.papel !== 'civil')
  const nomes = p.jogadores.map((j) => j.name)
  const ordem = [...p.jogadores].sort((a, b) => (a.papel === 'civil') - (b.papel === 'civil'))
  return (
    <>
      {ganhei && <Confetti />}
      <div className="inf-hero">
        <Emoji e={v.e} className="inf-hero-ic" />
        <h3 className="inf-vence">{v.t}</h3>
        {eu && <p>{ganhei ? 'Ganhaste.' : 'Perdeste. Bebe!'}</p>}
      </div>
      {p.aviso && <p className="inf-aviso">{p.aviso}</p>}
      <div className="inf-duas">
        <div><small>Civis</small><b>{p.civil}</b></div>
        <div className="mau"><small>Infiltrados</small><b>{p.infiltrado}</b></div>
      </div>
      <ul className="inf-papeis">
        {ordem.map((j) => (
          <li key={j.name} className={j.papel !== 'civil' ? 'mau' : ''}>
            <Avatar name={j.name} fora={!j.vivo} />
            <span>{j.name}</span>
            <small><Emoji e={PAPEL[j.papel]?.e || '🙂'} /> {PAPEL[j.papel]?.nome || '—'}</small>
          </li>
        ))}
      </ul>
      <div className="inf-acoes">
        {mando && <button className="cta" onClick={fazer(async () => {
          const nova = await infNova(p, name, nomes)
          await infComecar({ id: nova }, name)
        })}><Ic n="play" /> Jogar outra vez</button>}
        {!mando && <p className="sub inf-centro">À espera que {p.dono} comece outra.</p>}
        {(mando || eAnfitriao()) && <button className="ghost" onClick={fazer(() => infNova(p, name))}>Nova sala</button>}
      </div>
    </>
  )
}
