import { useEffect, useState } from 'react'
import { gravarInfo, infoFesta, online, subscribe } from './store.js'
import Ic from './Ic.jsx'
import Emoji from './Emoji.jsx'

const CAMPOS = [
  ['morada', 'Morada', 'Rua, localidade', 200],
  ['hora', 'Hora', 'Ex: a partir das 20h', 80],
  ['wifi', 'Nome do Wi-Fi', '', 80],
  ['wifi_pass', 'Password do Wi-Fi', '', 80],
  ['contactos', 'Contactos, um por linha', 'Ana 912 345 678', 300],
  ['notas', 'Outras notas', 'Ex: onde estacionar', 500],
]
const LONGOS = ['contactos', 'notas']

// Info prática da festa. Os anfitriões preenchem, todos veem
export default function Info({ anfitriao }) {
  const [info, setInfo] = useState(null)
  const [editar, setEditar] = useState(null)
  const [copiado, setCopiado] = useState(false)
  const [erro, setErro] = useState('')
  const load = () => infoFesta().then(setInfo).catch(() => {})
  useEffect(() => {
    if (!online) return
    load()
    return subscribe(load, 'info_festa')
  }, [])

  if (!info) return null
  const vazia = CAMPOS.every(([id]) => !info[id])
  if (vazia && !anfitriao) return null

  const gravar = async (e) => {
    e.preventDefault()
    setErro('')
    try {
      await gravarInfo(Object.fromEntries(CAMPOS.map(([id]) => [id, editar[id].trim()])))
      setEditar(null)
      load()
    } catch { setErro('Não deu para guardar. Tenta outra vez.') }
  }
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(info.wifi_pass)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch { /* a password está à vista */ }
  }

  return (
    <details className="faltas na-app info-festa">
      <summary className="faltas-topo">
        <h3><Emoji e="📍" /> Info da festa</h3>
        <small>{vazia ? 'Por preencher' : info.hora}</small>
      </summary>
      {editar ? (
        <form className="info-form" onSubmit={gravar}>
          <p className="na-app-resumo">Quem tiver o link da app consegue ver isto.</p>
          {CAMPOS.map(([id, nome, ex, max]) => (
            <label key={id}>{nome}
              {LONGOS.includes(id)
                ? <textarea rows={2} maxLength={max} placeholder={ex} value={editar[id]} onChange={(e) => setEditar({ ...editar, [id]: e.target.value })} />
                : <input maxLength={max} placeholder={ex} value={editar[id]} onChange={(e) => setEditar({ ...editar, [id]: e.target.value })} />}
            </label>
          ))}
          <button className="cta">Guardar</button>
          <button type="button" className="ghost" onClick={() => setEditar(null)}>Cancelar</button>
          {erro && <p className="erro">{erro}</p>}
        </form>
      ) : (
        <>
          {info.morada && (
            <div className="na-app-linha">
              <Emoji e="📍" />
              <span className="card-txt">{info.morada}</span>
              <a className="cta mini" target="_blank" rel="noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(info.morada)}`}>Mapa</a>
            </div>
          )}
          {info.hora && <div className="na-app-linha"><Emoji e="⏰" /><span className="card-txt">{info.hora}</span></div>}
          {(info.wifi || info.wifi_pass) && (
            <div className="na-app-linha">
              <Emoji e="📶" />
              <span className="card-txt"><span className="what">{info.wifi || 'Wi-Fi'}</span><span className="who">{info.wifi_pass}</span></span>
              {info.wifi_pass && <button className="cta mini" onClick={copiar}>{copiado ? 'Copiada' : 'Copiar'}</button>}
            </div>
          )}
          {info.contactos.split('\n').filter((l) => l.trim()).map((l) => {
            const tel = l.match(/\+?\d[\d\s]{7,}\d/)?.[0]
            return (
              <div key={l} className="na-app-linha">
                <Emoji e="📞" />
                <span className="card-txt">{l}</span>
                {tel && <a className="cta mini" href={`tel:${tel.replace(/\s/g, '')}`}>Ligar</a>}
              </div>
            )
          })}
          {info.notas && <div className="na-app-linha"><Emoji e="📝" /><span className="card-txt info-notas">{info.notas}</span></div>}
          {anfitriao && <button className="ghost info-editar" onClick={() => setEditar(info)}><Ic n="lapis" /> {vazia ? 'Preencher' : 'Editar'}</button>}
        </>
      )}
    </details>
  )
}
