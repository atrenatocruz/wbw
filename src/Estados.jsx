import Ic from './Ic.jsx'

// Estado vazio: ícone num círculo a brilhar, título e uma frase
export function Vazio({ ic, titulo, texto }) {
  return (
    <div className="vazio-bloco">
      <span className="vazio-ic"><Ic n={ic} /></span>
      <b>{titulo}</b>
      {texto && <p>{texto}</p>}
    </div>
  )
}

// Blocos cinzentos a piscar enquanto carrega
export function Esqueleto({ tipo = 'linhas', n = 3 }) {
  if (tipo === 'post') return (
    <div className="esq-post">
      <div className="esq-topo"><i className="esq esq-bola" /><i className="esq esq-linha curta" /></div>
      <i className="esq esq-foto" />
      <i className="esq esq-linha media" />
    </div>
  )
  return (
    <div className="esq-lista">
      {Array.from({ length: n }, (_, i) => <i key={i} className="esq esq-bloco" style={{ animationDelay: `${i * 120}ms` }} />)}
    </div>
  )
}
