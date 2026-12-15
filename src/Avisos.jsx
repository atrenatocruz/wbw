import { useEffect, useState } from 'react'
import { VAPID, guardarSub } from './store.js'
import Ic from './Ic.jsx'

const IOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
const INSTALADA = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
// No iPhone os avisos só funcionam com a app no ecrã principal
const suporta = 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator && (!IOS || INSTALADA)

const chave = (b64) => {
  const s = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}

async function subscrever(name) {
  const reg = await navigator.serviceWorker.ready
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave(VAPID) }))
  await guardarSub(sub.toJSON(), name)
}

// Cartão para ativar os avisos (desafios, prémios, recap)
export default function Avisos({ name }) {
  const [estado, setEstado] = useState(() => (!suporta ? 'nada' : Notification.permission))
  const [fechado, setFechado] = useState(() => localStorage.getItem('wbw-avisos-nao') === '1')
  const [erro, setErro] = useState('')

  // Já deu autorização: garante que a subscrição está guardada no servidor
  useEffect(() => { if (estado === 'granted') subscrever(name).catch(() => {}) }, [estado, name])

  if (estado !== 'default' || fechado) return null

  const ativar = async () => {
    setErro('')
    const p = await Notification.requestPermission()
    setEstado(p)
    if (p === 'granted') {
      try { await subscrever(name) } catch { setErro('Não deu para ativar. Tenta outra vez.'); setEstado('default') }
    }
  }
  const nao = () => { localStorage.setItem('wbw-avisos-nao', '1'); setFechado(true) }

  return (
    <div className="avisos">
      <span className="avisos-ic"><Ic n="sino" /></span>
      <div>
        <b>Ativa os avisos</b>
        <small>Sabes logo quando há desafio novo ou prémios.</small>
        {erro && <small className="erro">{erro}</small>}
      </div>
      <button className="cta" onClick={ativar}>Ativar</button>
      <button className="avisos-x" onClick={nao} aria-label="Agora não"><Ic n="fechar" /></button>
    </div>
  )
}
