import { noise, num, samples } from './art'

// Cenário da Yuki-onna: passo de montanha numa noite de nevasca, como no conto de Lafcadio Hearn, com a cabana dos
// lenhadores ao longe (a janela ainda acesa), pinheiros carregados de neve e o chão branco.
const W = 680
const MOUNTAINS_FAR = 'M0 168L52 132L98 150L160 96L214 138L270 112L330 146L392 104L452 140L520 92L580 130L640 108L680 124V330H0Z'
const SNOWCAPS = 'M142 108L160 96L178 112L168 108L160 114L152 106Z M378 114L392 104L406 116L398 113L391 119L384 112Z M504 104L520 92L536 106L527 103L520 110L512 102Z'
const MOUNTAINS_NEAR = 'M0 210L60 182L124 200L186 176L250 204L310 192L380 212L446 194L512 214L574 190L636 206L680 196V330H0Z'
const GROUND = 'M0 284C70 278 140 290 220 284C300 279 380 290 460 284C540 279 620 288 680 282V330H0Z'
const PINES: [number, number, number][] = [[28, 230, 1.1], [70, 246, 0.8], [600, 236, 1], [646, 222, 1.2], [560, 252, 0.7]]

// Pinheiro em três andares de galhos, cada um com a neve assentada por cima.
const pine = (x: number, y: number, k: number) => [0, 1, 2].map((n) => {
  const top = y - (n + 1) * 26 * k
  const w = (34 - n * 9) * k
  const base = top + 34 * k
  return {
    tree: `M${num(x - w)} ${num(base)}L${num(x)} ${num(top)}L${num(x + w)} ${num(base)}Z`,
    snow: `M${num(x - w * 0.7)} ${num(base - 8 * k)}L${num(x)} ${num(top)}L${num(x + w * 0.75)} ${num(base - 9 * k)}Q${num(x + w * 0.3)} ${num(base - 14 * k)} ${num(x)} ${num(base - 10 * k)}Q${num(x - w * 0.3)} ${num(base - 14 * k)} ${num(x - w * 0.7)} ${num(base - 8 * k)}Z`,
  }
})

export function SnowPass() {
  return (
    <g>
      <defs>
        <linearGradient id="snowpass-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141C30" />
          <stop offset=".6" stopColor="#2E3D5C" />
          <stop offset="1" stopColor="#5C6E8E" />
        </linearGradient>
        <linearGradient id="snowpass-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E6EEF7" />
          <stop offset="1" stopColor="#9FB2C9" />
        </linearGradient>
        <radialGradient id="snowpass-moon">
          <stop offset=".25" stopColor="#E8F0FA" stopOpacity={0.4} />
          <stop offset="1" stopColor="#E8F0FA" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="snowpass-window">
          <stop offset="0" stopColor="#FFC870" stopOpacity={0.8} />
          <stop offset="1" stopColor="#FFC870" stopOpacity={0} />
        </radialGradient>
        <clipPath id="snowpass-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#snowpass-frame)">
        <rect width={W} height={330} fill="url(#snowpass-sky)" />
        {samples(16).map((u, k) => <circle key={k} cx={num(20 + u * 640)} cy={num(8 + noise(k + 960) * 80)} r={num(0.4 + noise(k + 980) * 0.6)} fill="#E8EEF8" opacity={num(0.2 + noise(k + 990) * 0.35)} />)}
        <circle cx="170" cy="54" r="60" fill="url(#snowpass-moon)" />
        <circle cx="170" cy="54" r="15" fill="#E8EEF6" />
        <path d="M120 60C140 50 170 54 186 62C200 58 222 60 232 68C210 72 150 72 120 60Z" fill="#3A4866" opacity={0.85} />
        <path d={MOUNTAINS_FAR} fill="#3C4C6C" />
        <path d={SNOWCAPS} fill="#C9D6E8" opacity={0.8} />
        <path d={MOUNTAINS_NEAR} fill="#2E3B56" />

        {/* A cabana dos lenhadores, onde a Yuki-onna apareceu: telhado de palha nevado e a janela acesa. */}
        <g transform="translate(118 206)">
          <path d="M0 22H40V40H0Z" fill="#2A2420" />
          <path d="M-6 24L20 4L46 24Z" fill="#3A3028" />
          <path d="M-6 24L20 4L46 24L40 20L20 7L0 20Z" fill="#DDE6F0" />
          <circle cx="12" cy="30" r="14" fill="url(#snowpass-window)" />
          <path d="M9 27H15V33H9Z" fill="#FFC870" />
        </g>
        {PINES.flatMap(([x, y, k]) => pine(x, y, k).map((p, n) => (
          <g key={`${x}-${n}`}>
            <path d={p.tree} fill="#1C2A2A" />
            <path d={p.snow} fill="#DCE6F2" opacity={0.9} />
          </g>
        )))}
        <path d={GROUND} fill="url(#snowpass-ground)" />
      </g>
    </g>
  )
}
