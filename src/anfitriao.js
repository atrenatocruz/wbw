// Modo anfitrião: para entrar é preciso um código que não está no repositório.
// Define VITE_HOST_CODE no Vercel (Settings -> Environment Variables) e volta a fazer deploy.
// Sem essa variável o modo fica fechado, para ninguém entrar só por saber o link.
export const CODIGO = (import.meta.env.VITE_HOST_CODE || '').trim()

export const eAnfitriao = () => localStorage.getItem('wbw-host') === '1'
export const sairAnfitriao = () => localStorage.removeItem('wbw-host')

// Devolve 'ok', 'errado' ou 'sem-codigo'
export function tentarAnfitriao(codigo) {
  if (!CODIGO) return 'sem-codigo'
  if ((codigo || '').trim() !== CODIGO) return 'errado'
  localStorage.setItem('wbw-host', '1')
  return 'ok'
}
