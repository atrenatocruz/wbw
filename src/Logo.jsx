// Logo "PDA 26/27" no estilo néon: letras lima com sombra rosa e confetti.
export default function Logo({ height = 40 }) {
  return (
    <svg className="logo" height={height} viewBox="0 0 160 120" role="img" aria-label="PDA 26/27">
      <text x="80" y="52" textAnchor="middle" fontFamily="Bungee" fontSize="46" fill="#c6ff3d">PDA</text>
      <text x="84" y="106" textAnchor="middle" fontFamily="Bungee" fontSize="40" fill="#ff3ea5">26/27</text>
      <text x="80" y="102" textAnchor="middle" fontFamily="Bungee" fontSize="40" fill="#c6ff3d">26/27</text>
      <rect x="10" y="62" width="9" height="9" fill="#6b4cff" transform="rotate(20 14 66)" />
      <rect x="142" y="58" width="9" height="9" fill="#ff3ea5" transform="rotate(-15 146 62)" />
      <rect x="20" y="10" width="7" height="7" fill="#ff3ea5" transform="rotate(35 23 13)" />
      <rect x="136" y="12" width="7" height="7" fill="#6b4cff" transform="rotate(-25 139 15)" />
    </svg>
  )
}
