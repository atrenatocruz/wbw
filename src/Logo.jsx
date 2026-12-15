// Logo "PDA 26/27": duas linhas, creme e dourado.
export default function Logo({ height = 40 }) {
  return (
    <svg className="logo" height={height} viewBox="0 0 160 120" role="img" aria-label="PDA 26/27">
      <text x="80" y="52" textAnchor="middle" fontFamily="Bungee" fontSize="46" fill="#f3ead8">PDA</text>
      <text x="80" y="104" textAnchor="middle" fontFamily="Bungee" fontSize="40" fill="#d4a24c">26/27</text>
    </svg>
  )
}
