import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

// Guarda o pedido de instalação do Android (chega cedo, antes de a app estar pronta)
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  window.pedidoInstalar = e
  window.dispatchEvent(new Event('pode-instalar'))
})
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {})

createRoot(document.getElementById('root')).render(<App />)
