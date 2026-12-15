import { useEffect, useState } from 'react'

// Contagem decrescente para a meia-noite de 2027
export default function Countdown() {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const diff = new Date(2027, 0, 1).getTime() - now
  if (diff <= 0) return <div className="contagem festa">Feliz 2027!</div>
  const d = Math.floor(diff / 864e5)
  const h = String(Math.floor(diff / 36e5) % 24).padStart(2, '0')
  const m = String(Math.floor(diff / 6e4) % 60).padStart(2, '0')
  const s = String(Math.floor(diff / 1e3) % 60).padStart(2, '0')
  const partes = [[d, 'dias'], [h, 'horas'], [m, 'min'], [s, 'seg']]
  return (
    <div className="contagem" aria-label={`Faltam ${d} dias, ${h} horas, ${m} minutos e ${s} segundos`}>
      {partes.map(([v, u]) => (
        <span key={u}><b>{String(v).padStart(2, '0')}</b><small>{u}</small></span>
      ))}
    </div>
  )
}
