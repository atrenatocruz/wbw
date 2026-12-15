import { useEffect, useState } from 'react'
import { Confetti } from './Lista.jsx'
import Ic from './Ic.jsx'

const ANO = new Date(2027, 0, 1)
const FIM = new Date(2027, 0, 1, 0, 15)

// À meia-noite, ecrã inteiro com "Feliz 2027" (uma vez por telemóvel)
export default function MeiaNoite({ onFoto }) {
  const [agora, setAgora] = useState(Date.now())
  const [visto, setVisto] = useState(() => localStorage.getItem('wbw-2027') === '1')
  useEffect(() => {
    if (visto) return
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [visto])
  const ativo = !visto && agora >= ANO.getTime() && agora < FIM.getTime()
  useEffect(() => { if (ativo) navigator.vibrate?.([300, 120, 300, 120, 600]) }, [ativo])
  if (!ativo) return null
  const fechar = () => { localStorage.setItem('wbw-2027', '1'); setVisto(true) }
  return (
    <div className="meia-noite" role="dialog" aria-label="Feliz 2027">
      <Confetti />
      <p>00:00</p>
      <h2>Feliz <em>2027</em></h2>
      <button className="cta" onClick={() => { fechar(); onFoto() }}><Ic n="camara" /> Primeira foto do ano</button>
      <button className="ghost" onClick={fechar}>Fechar</button>
    </div>
  )
}
