import { useState } from 'react'

// Emoji 3D (Fluent Emoji, em /public/emoji). Se não houver imagem, mostra o emoji normal.
const nome = (e) => [...e].map((c) => c.codePointAt(0)).filter((c) => c !== 0xfe0f).map((c) => c.toString(16)).join('-')

export default function Emoji({ e, className = '' }) {
  const [falhou, setFalhou] = useState(false)
  if (falhou) return <span className={`emoji3d txt ${className}`}>{e}</span>
  return <img className={`emoji3d ${className}`} src={`/emoji/${nome(e)}.png`} alt={e} draggable="false" onError={() => setFalhou(true)} />
}
