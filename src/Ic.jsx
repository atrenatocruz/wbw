// Ícones da interface (mesmo traço dos ícones do menu). Os emojis ficam só para o conteúdo.
const P = {
  camara: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  dado: <><rect x="4" y="4" width="16" height="16" rx="4" /><circle cx="9" cy="9" r="1" fill="currentColor" /><circle cx="15" cy="15" r="1" fill="currentColor" /><circle cx="15" cy="9" r="1" fill="currentColor" /><circle cx="9" cy="15" r="1" fill="currentColor" /></>,
  roda: <><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5v17M3.5 12h17M6 6l12 12M18 6 6 18" /></>,
  cartas: <><rect x="8" y="3" width="12" height="16" rx="2" /><path d="M5 7v12a2 2 0 0 0 2 2h9" /></>,
  voto: <><path d="M4 20h16M6 20v-8h12v8" /><path d="m9 8 2 2 4-5" /></>,
  play: <path d="M8 5v14l11-7z" />,
  saltar: <><path d="M6 5v14l9-7z" /><path d="M18 5v14" /></>,
  mais: <path d="M12 5v14M5 12h14" />,
  lista: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
  lixo: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  alvo: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r=".8" fill="currentColor" /></>,
  trofeu: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8" />,
  relogio: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  sair: <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />,
  lapis: <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />,
  olhos: <><circle cx="8" cy="12" r="3.5" /><circle cx="16" cy="12" r="3.5" /></>,
  fila: <path d="M4 6h10M4 12h10M4 18h7M17 14v6l4-3z" />,
  fechar: <path d="M6 6l12 12M18 6 6 18" />,
  seta: <path d="M5 12h14m-5-5 5 5-5 5" />,
  baixo: <path d="M12 4v15m-6-6 6 6 6-6" />,
  partilhar: <><path d="M12 15V3m-4 4 4-4 4 4" /><path d="M7 10H5v11h14V10h-2" /></>,
  maisquadrado: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></>,
  pontos: <path d="M12 5h.01M12 12h.01M12 19h.01" strokeWidth="3" />,
}

export default function Ic({ n, className = '' }) {
  return <svg className={`ic ${className}`} viewBox="0 0 24 24" aria-hidden="true">{P[n]}</svg>
}
