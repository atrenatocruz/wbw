import { useEffect, useRef, useState } from 'react'
import exifr from 'exifr/dist/lite.esm.js'
import { EMOJIS, addPhoto, listPhotos, listReactions, online, photoUrl, removePhoto, subscribe, toggleReaction } from './store.js'
import { loadImage } from './frame.js'

// Reduz a foto para no máximo 1600px, para poupar espaço e dados
async function shrink(file) {
  const img = await loadImage(file)
  const s = Math.min(1, 1600 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * s)
  c.height = Math.round(img.height * s)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85))
}

// Hora em que a foto foi tirada (EXIF); se não houver, a data do ficheiro
async function takenAt(file) {
  try {
    const d = (await exifr.parse(file, ['DateTimeOriginal']))?.DateTimeOriginal
    if (d instanceof Date && !isNaN(d)) return d
  } catch {}
  return new Date(file.lastModified || Date.now())
}

const hora = (d) => d.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })
const grupo = (d) =>
  `${d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' })} · ${String(d.getHours()).padStart(2, '0')}h`

const MEIA_NOITE = new Date(2027, 0, 1)

export default function Timeline({ name }) {
  const [fotos, setFotos] = useState([])
  const [reacoes, setReacoes] = useState([])
  const [aberta, setAberta] = useState(null) // índice da foto em grande
  const [aEnviar, setAEnviar] = useState(0)
  const [erro, setErro] = useState('')

  const load = () => listPhotos().then(setFotos).catch(() => setErro('Não deu para carregar as fotos.'))
  const loadReacoes = () => listReactions().then(setReacoes).catch(() => {})
  useEffect(() => {
    if (!online) return
    load()
    loadReacoes()
    const a = subscribe(load, 'photos')
    const b = subscribe(loadReacoes, 'reactions')
    return () => { a(); b() }
  }, [])

  if (!online) return <p className="vazio">A timeline precisa de ligação ao servidor.</p>

  const enviar = async (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    if (!files.length) return
    setErro('')
    setAEnviar(files.length)
    for (const f of files) {
      try {
        await addPhoto(await shrink(f), name, await takenAt(f))
      } catch {
        setErro('Alguma foto não foi enviada. Tenta outra vez.')
      }
      setAEnviar((n) => n - 1)
    }
    load()
  }

  const apagar = async (row) => {
    setAberta(null)
    await removePhoto(row).catch(() => setErro('Não deu para apagar.'))
    load()
  }

  const reagir = async (foto, emoji) => {
    const on = !reacoes.some((r) => r.photo_id === foto.id && r.name === name && r.emoji === emoji)
    // Mostra logo a mudança; o servidor confirma depois
    setReacoes((rs) => on
      ? [...rs, { photo_id: foto.id, name, emoji }]
      : rs.filter((r) => !(r.photo_id === foto.id && r.name === name && r.emoji === emoji)))
    await toggleReaction(foto.id, name, emoji, on).catch(loadReacoes)
  }

  // Agrupa por hora e marca a passagem para 2027
  const grupos = []
  let marcou = false
  fotos.forEach((f, i) => {
    const d = new Date(f.taken_at)
    if (!marcou && d >= MEIA_NOITE) {
      marcou = true
      grupos.push({ g: 'meia-noite' })
    }
    const g = grupo(d)
    if (grupos.at(-1)?.g !== g) grupos.push({ g, fotos: [] })
    grupos.at(-1).fotos.push({ ...f, i })
  })
  const falta = MEIA_NOITE - Date.now()

  return (
    <section>
      <h1>Timeline</h1>
      <p className="sub">A noite toda, por ordem. {fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}.</p>

      <label className="cta enviar">
        {aEnviar ? `A enviar ${aEnviar}…` : '➕ Adicionar fotos'}
        <input type="file" accept="image/*" multiple onChange={enviar} hidden disabled={aEnviar > 0} />
      </label>
      {erro && <p className="erro">{erro}</p>}

      {!fotos.length && <p className="vazio">Ainda não há fotos. Começa tu 📸</p>}

      <div className="tl">
        {grupos.map(({ g, fotos }) =>
          g === 'meia-noite' ? (
            <div key={g} className="tl-meia-noite">
              <span>00:00</span>
              🎆 Feliz 2027! 🎆
            </div>
          ) : (
            <div key={g} className="tl-grupo">
              <h3 className="tl-hora">{g} <small>{fotos.length}</small></h3>
              <div className="tl-grelha">
                {fotos.map((f) => {
                  const n = reacoes.filter((r) => r.photo_id === f.id).length
                  return (
                    <button key={f.id} className="tl-thumb" onClick={() => setAberta(f.i)}>
                      <img src={photoUrl(f.path)} alt={`Foto de ${f.name}`} loading="lazy" />
                      {n > 0 && <span className="tl-badge">🔥 {n}</span>}
                      {f.desafio && <span className="tl-desafio" title={f.desafio}>🎯</span>}
                    </button>
                  )
                })}
              </div>
            </div>
          ),
        )}
        {falta > 0 && fotos.length > 0 && (
          <p className="tl-falta">⏳ Meia-noite daqui a {Math.floor(falta / 36e5)}h {Math.floor(falta / 6e4) % 60}m</p>
        )}
      </div>

      {aberta !== null && fotos[aberta] && (
        <Grande
          fotos={fotos}
          i={aberta}
          setI={setAberta}
          name={name}
          reacoes={reacoes}
          reagir={reagir}
          apagar={apagar}
        />
      )}
    </section>
  )
}

// Foto em ecrã inteiro: desliza para a próxima, reage, apaga as tuas
function Grande({ fotos, i, setI, name, reacoes, reagir, apagar }) {
  const toque = useRef(0)
  const f = fotos[i]
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])
  const ir = (d) => setI(Math.min(fotos.length - 1, Math.max(0, i + d)))
  const minhas = reacoes.filter((r) => r.photo_id === f.id)

  return (
    <div
      className="grande"
      onTouchStart={(e) => { toque.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - toque.current
        if (Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1)
      }}
    >
      <div className="grande-topo">
        <button className="redondo" onClick={() => setI(null)} aria-label="Fechar">✕</button>
        <div className="grande-info">
          <b>{f.name}</b>
          <span>{hora(new Date(f.taken_at))} · {i + 1}/{fotos.length}</span>
          {f.desafio && <span className="grande-desafio">🎯 {f.desafio}</span>}
        </div>
        {f.name === name && (
          <button className="redondo" onClick={() => apagar(f)} aria-label="Apagar foto">🗑️</button>
        )}
      </div>

      <div className="grande-foto">
        <img src={photoUrl(f.path)} alt={`Foto de ${f.name}`} />
        {i > 0 && <button className="grande-seta esq" onClick={() => ir(-1)} aria-label="Anterior">‹</button>}
        {i < fotos.length - 1 && <button className="grande-seta dir" onClick={() => ir(1)} aria-label="Seguinte">›</button>}
      </div>

      <div className="grande-reacoes">
        {EMOJIS.map((e) => {
          const n = minhas.filter((r) => r.emoji === e).length
          const eu = minhas.some((r) => r.emoji === e && r.name === name)
          return (
            <button key={e} className={eu ? 'on' : ''} onClick={() => reagir(f, e)}>
              {e} {n > 0 && <span>{n}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
