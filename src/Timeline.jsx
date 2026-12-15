import { useEffect, useState } from 'react'
import exifr from 'exifr/dist/lite.esm.js'
import { addPhoto, listPhotos, online, photoUrl, removePhoto, subscribe } from './store.js'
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

export default function Timeline({ name }) {
  const [fotos, setFotos] = useState([])
  const [aEnviar, setAEnviar] = useState(0)
  const [erro, setErro] = useState('')

  const load = () => listPhotos().then(setFotos).catch(() => setErro('Não deu para carregar as fotos.'))
  useEffect(() => {
    if (!online) return
    load()
    return subscribe(load, 'photos')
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
    await removePhoto(row).catch(() => setErro('Não deu para apagar.'))
    load()
  }

  // Agrupa por hora
  const grupos = []
  fotos.forEach((f) => {
    const g = grupo(new Date(f.taken_at))
    if (grupos.at(-1)?.g !== g) grupos.push({ g, fotos: [] })
    grupos.at(-1).fotos.push(f)
  })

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
        {grupos.map(({ g, fotos }) => (
          <div key={g} className="tl-grupo">
            <h3 className="tl-hora">{g}</h3>
            {fotos.map((f) => (
              <figure key={f.id} className="tl-foto">
                <img src={photoUrl(f.path)} alt={`Foto de ${f.name}`} loading="lazy" />
                <figcaption>
                  <b>{f.name}</b> · {hora(new Date(f.taken_at))}
                  {f.name === name && (
                    <button className="x" aria-label="Apagar foto" onClick={() => apagar(f)}>×</button>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}
