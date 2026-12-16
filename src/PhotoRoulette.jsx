import { useEffect, useRef, useState } from 'react'
import { photoUrl, prAvancar, prComecar, prEnviar, prNova, prPalpite, prPartida, prTirar, subscribe } from './store.js'
import { Confetti } from './Lista.jsx'
import Ic from './Ic.jsx'
import { Esqueleto } from './Estados.jsx'

const TEMPO = 10 // segundos para adivinhar
const REVELAR = 5 // segundos a mostrar de quem era
const MAX_FOTOS = 5
const MAX_RONDAS = 15
const MIN_JOGADORES = 3
const MIN_GALERIA = 15 // fotos selecionadas no mínimo, para a sorte decidir

const baralhar = (a) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}
const nomes = (lista) => [...new Set(lista.map((f) => f.name))].sort((a, b) => a.localeCompare(b))

// Escolhe as fotos da partida: o mesmo número de cada pessoa, sempre que possível
function escolherFotos(lista) {
  const porPessoa = nomes(lista).map((n) => baralhar(lista.filter((f) => f.name === n)))
  const out = []
  for (let i = 0; out.length < MAX_RONDAS && porPessoa.some((l) => l[i]); i++) {
    baralhar(porPessoa).forEach((l) => l[i] && out.length < MAX_RONDAS && out.push(l[i].id))
  }
  return baralhar(out)
}

function pontos(palpites) {
  const t = {}
  palpites.forEach((g) => { t[g.name] = (t[g.name] || 0) + g.pontos })
  return Object.entries(t).sort((a, b) => b[1] - a[1])
}

export default function PhotoRoulette({ name, onClose }) {
  const [p, setP] = useState(undefined)
  const [erro, setErro] = useState('')

  const carregar = () => prPartida().then(setP).catch(() => setErro('Sem ligação.'))
  useEffect(() => {
    carregar()
    document.body.style.overflow = 'hidden'
    const subs = ['pr_partidas', 'pr_fotos', 'pr_palpites'].map((t) => subscribe(carregar, t))
    return () => { subs.forEach((f) => f()); document.body.style.overflow = '' }
  }, [])

  const nova = async () => {
    setErro('')
    try { await prNova(p) } catch { setErro('Não deu. Tenta outra vez.') }
    carregar()
  }

  let corpo
  if (p === undefined) corpo = <Esqueleto n={4} />
  else if (!p) corpo = (
    <div className="pr-vazio">
      <p>Ainda não há partida.</p>
      <button className="cta" onClick={nova}><Ic n="play" /> Nova partida</button>
    </div>
  )
  else if (p.estado === 'lobby') corpo = <Sala p={p} name={name} recarregar={carregar} setErro={setErro} />
  else if (p.estado === 'jogo') corpo = <Ronda p={p} name={name} recarregar={carregar} />
  else corpo = <Fim p={p} nova={nova} />

  return (
    <div className="grande pr">
      <div className="grande-topo">
        <button className="redondo" onClick={onClose} aria-label="Fechar"><Ic n="fechar" /></button>
        <div className="grande-info">
          <b>Photo Roulette</b>
          <span>
            {p?.estado === 'jogo' ? `Foto ${p.ronda + 1} de ${p.fotos.length}` : 'De quem é esta foto?'}
          </span>
        </div>
      </div>
      <div className="pr-corpo">
        {corpo}
        {erro && <p className="erro">{erro}</p>}
      </div>
    </div>
  )
}

function Sala({ p, name, recarregar, setErro }) {
  const [envio, setEnvio] = useState(null)
  const galeria = useRef({ files: [], usados: new Set() }) // fica só neste telemóvel
  const input = useRef(null)
  const minhas = p.lista.filter((f) => f.name === name)
  const jogadores = nomes(p.lista)
  const falta = MIN_JOGADORES - jogadores.length

  // Tira 5 ao calhas das fotos que ainda não saíram (quando acabam, volta a usar todas)
  const sortear = async () => {
    const g = galeria.current
    let livres = g.files.map((_, i) => i).filter((i) => !g.usados.has(i))
    if (livres.length < MAX_FOTOS) { g.usados.clear(); livres = g.files.map((_, i) => i) }
    const saem = baralhar(livres).slice(0, MAX_FOTOS)
    saem.forEach((i) => g.usados.add(i))
    setErro('')
    setEnvio('A baralhar…')
    await Promise.all(minhas.map((f) => prTirar(f).catch(() => {})))
    for (let k = 0; k < saem.length; k++) {
      setEnvio(`A enviar ${k + 1} de ${saem.length}…`)
      try { await prEnviar(p.id, name, g.files[saem[k]]) } catch { setErro('Uma foto não foi. Baralha outra vez.') }
    }
    setEnvio(null)
    recarregar()
  }

  const escolher = (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    if (files.length < MIN_GALERIA) {
      setErro(`Seleciona pelo menos ${MIN_GALERIA} fotos (escolheste ${files.length}). Quantas mais, melhor.`)
      return
    }
    galeria.current = { files, usados: new Set() }
    sortear()
  }

  // Sem galeria carregada (ex.: depois de fechar a app), baralhar volta a pedir as fotos
  const baralharDeNovo = () => (galeria.current.files.length ? sortear() : input.current.click())

  return (
    <>
      <ol className="pr-regras">
        <li>Abre a galeria e seleciona muitas fotos de uma vez, sem pensar (pelo menos {MIN_GALERIA}).</li>
        <li>A app tira {MAX_FOTOS} ao calhas. Não dá para tirar nenhuma, só baralhar e sair outras {MAX_FOTOS}.</li>
        <li>Aparece uma foto em todos os telemóveis. Tens {TEMPO} segundos para adivinhar de quem é.</li>
      </ol>

      <h3 className="pr-titulo">As tuas fotos <small>{minhas.length}/{MAX_FOTOS}</small></h3>
      {minhas.length > 0 ? (
        <>
          <div className="pr-minhas">
            {minhas.map((f) => <div key={f.id} className="pr-mini"><img src={photoUrl(f.path)} alt="" /></div>)}
          </div>
          <button className="cta pink" onClick={baralharDeNovo} disabled={!!envio}>
            {envio || <><Ic n="dado" /> Baralhar: outras {MAX_FOTOS}</>}
          </button>
        </>
      ) : (
        <button className="pr-mini pr-mais pr-galeria" onClick={() => input.current.click()} disabled={!!envio}>
          <Ic n="maisquadrado" />
          <span>{envio || 'Abrir a galeria'}</span>
        </button>
      )}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={escolher} />
      <p className="pr-nota">As fotos só aparecem neste jogo e são apagadas quando começa uma partida nova.</p>

      <h3 className="pr-titulo">Quem joga <small>{jogadores.length}</small></h3>
      <div className="pr-jogadores">
        {jogadores.map((n) => <span key={n}>{n}</span>)}
        {!jogadores.length && <span className="pr-ninguem">Ainda ninguém entrou.</span>}
      </div>

      <button className="cta pr-comecar" onClick={comecar} disabled={falta > 0 || !!envio}>
        {falta > 0 ? `Faltam ${falta} ${falta === 1 ? 'pessoa' : 'pessoas'}` : <><Ic n="play" /> Começar</>}
      </button>
    </>
  )

  async function comecar() {
    try { await prComecar(p.id, escolherFotos(p.lista)) } catch { setErro('Não deu para começar. Tenta outra vez.') }
    recarregar()
  }
}

function Ronda({ p, name, recarregar }) {
  const [agora, setAgora] = useState(Date.now())
  const [relogio, setRelogio] = useState(null) // { chave, t }
  const [envio, setEnviado] = useState(null)
  const revelouEm = useRef(null)
  const chave = `${p.id}-${p.ronda}`

  // Relógio por ronda: começa quando a foto desta ronda acaba de carregar
  const inicio = relogio?.chave === chave ? relogio.t : null
  const enviado = envio?.chave === chave ? envio : null
  useEffect(() => { revelouEm.current = null }, [chave])
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 100)
    return () => clearInterval(t)
  }, [])

  const foto = p.lista.find((f) => f.id === p.fotos[p.ronda])
  const seguinte = p.lista.find((f) => f.id === p.fotos[p.ronda + 1])
  const jogadores = nomes(p.lista)
  const dono = foto?.name
  const daRonda = p.palpites.filter((g) => g.foto_id === foto?.id)
  const meu = daRonda.find((g) => g.name === name) || enviado
  const passou = inicio ? (agora - inicio) / 1000 : 0
  const todos = jogadores.filter((n) => n !== dono).every((n) => daRonda.some((g) => g.name === n))
  const revelar = !!inicio && (passou >= TEMPO || todos)

  useEffect(() => {
    if (!revelar) return
    if (!revelouEm.current) {
      revelouEm.current = Date.now()
      if (meu?.pontos) navigator.vibrate?.(80)
    }
    if (Date.now() - revelouEm.current >= REVELAR * 1000) prAvancar(p).then(recarregar)
  }, [revelar, agora])

  const adivinhar = async (n) => {
    if (meu || revelar) return
    const ms = Date.now() - inicio
    const row = { partida_id: p.id, foto_id: foto.id, name, palpite: n, pontos: n === dono ? Math.max(100, Math.round(1000 - ms / 10)) : 0 }
    setEnviado({ ...row, chave })
    try { await prPalpite(row) } catch { setEnviado(null) }
  }

  if (!foto) return <Esqueleto n={3} />
  const certos = daRonda.filter((g) => g.palpite === dono).sort((a, b) => b.pontos - a.pontos)
  const top = pontos(p.palpites).slice(0, 3)

  return (
    <>
      <div className={`pr-foto ${revelar ? 'revelada' : ''}`}>
        <img key={foto.id} src={photoUrl(foto.path)} alt="" onLoad={() => setRelogio((x) => (x?.chave === chave ? x : { chave, t: Date.now() }))} />
        {!revelar && <i className="pr-tempo" style={{ transform: `scaleX(${Math.max(0, 1 - passou / TEMPO)})` }} />}
        {revelar && <div className="pr-dono">Foto de <b>{dono}</b></div>}
      </div>
      {seguinte && <img className="pr-pre" src={photoUrl(seguinte.path)} alt="" />}

      {!revelar && (
        dono === name ? (
          <p className="pr-tua">É tua. Faz cara de póquer.</p>
        ) : meu ? (
          <p className="pr-tua">Escolheste <b>{meu.palpite}</b>. Já vamos ver…</p>
        ) : (
          <div className="pr-opcoes">
            {jogadores.map((n) => <button key={n} onClick={() => adivinhar(n)}>{n}</button>)}
          </div>
        )
      )}

      {revelar && (
        <div className="pr-revelar">
          {meu && dono !== name && (
            <p className={`pr-meu ${meu.pontos ? 'certo' : ''}`}>
              {meu.pontos ? `Acertaste! +${meu.pontos}` : `Disseste ${meu.palpite}. Errado.`}
            </p>
          )}
          {certos.length ? (
            <ul className="pr-certos">
              {certos.map((g) => <li key={g.name}>{g.name}<b>+{g.pontos}</b></li>)}
            </ul>
          ) : <p className="pr-tua">Ninguém acertou.</p>}
          {top.length > 0 && (
            <p className="pr-top">{top.map(([n, s], i) => <span key={n}>{i + 1}. {n} <b>{s}</b></span>)}</p>
          )}
        </div>
      )}
    </>
  )
}

function Fim({ p, nova }) {
  const tabela = pontos(p.palpites)
  nomes(p.lista).forEach((n) => tabela.some(([m]) => m === n) || tabela.push([n, 0]))
  return (
    <>
      <Confetti />
      <div className="pr-campeao">
        <Ic n="coroa" />
        <small>Campeão</small>
        <b>{tabela[0]?.[0] || 'Ninguém'}</b>
        {tabela[0] && <span>{tabela[0][1]} pontos</span>}
      </div>
      <ol className="pr-tabela">
        {tabela.map(([n, s]) => <li key={n}><span>{n}</span><b>{s}</b></li>)}
      </ol>
      <button className="cta" onClick={nova}><Ic n="dado" /> Nova partida</button>
    </>
  )
}
