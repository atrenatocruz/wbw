import { useRef, useState } from 'react'
import { drawFramed, loadImage } from './frame.js'
import { addPhoto, online } from './store.js'

export default function Foto({ name }) {
  const canvas = useRef(null)
  const [pronta, setPronta] = useState(false)
  const [erro, setErro] = useState('')
  const [envio, setEnvio] = useState('') // '', 'a enviar', 'enviada'

  const escolher = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      await drawFramed(canvas.current, await loadImage(file))
      setPronta(true)
      setErro('')
      setEnvio('')
    } catch {
      setErro('Não deu para abrir essa foto. Tenta outra.')
    }
  }

  const blob = () => new Promise((r) => canvas.current.toBlob(r, 'image/jpeg', 0.92))
  const nome = () => `festa-26-27-${Date.now()}.jpg`

  const guardar = async () => {
    const url = URL.createObjectURL(await blob())
    const a = document.createElement('a')
    a.href = url
    a.download = nome()
    a.click()
    URL.revokeObjectURL(url)
  }

  const file = async () => new File([await blob()], nome(), { type: 'image/jpeg' })
  const podePartilhar = typeof navigator.canShare === 'function'
  const partilhar = async () => {
    const f = await file()
    if (navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).catch(() => {})
    else guardar()
  }

  const timeline = async () => {
    setEnvio('a enviar')
    try {
      await addPhoto(await blob(), name, new Date())
      setEnvio('enviada')
    } catch {
      setEnvio('')
      setErro('Não deu para enviar. Tenta outra vez.')
    }
  }

  return (
    <section>
      <h1>Foto<br />da festa</h1>
      <p className="sub">Tira uma foto e ela leva logo a moldura 26/27</p>

      <canvas ref={canvas} className={`foto ${pronta ? '' : 'hidden'}`} />
      {!pronta && (
        <div className="foto-vazia">
          <span>📸</span>
          A tua foto aparece aqui
        </div>
      )}

      <div className="foto-acoes">
        <label className="cta">
          📸 Tirar foto
          <input type="file" accept="image/*" capture="environment" onChange={escolher} hidden />
        </label>
        <label className="ghost">
          🖼️ Da galeria
          <input type="file" accept="image/*" onChange={escolher} hidden />
        </label>
      </div>

      {pronta && (
        <div className="foto-acoes">
          {podePartilhar && <button className="cta pink" onClick={partilhar}>Partilhar</button>}
          <button className="ghost" onClick={guardar}>Guardar</button>
        </div>
      )}
      {pronta && online && (
        <button className="cta enviar-tl" onClick={timeline} disabled={envio !== ''}>
          {envio === 'a enviar' ? 'A enviar…' : envio === 'enviada' ? '✅ Está na timeline' : '🎞️ Pôr na timeline'}
        </button>
      )}
      {erro && <p className="erro">{erro}</p>}
    </section>
  )
}
