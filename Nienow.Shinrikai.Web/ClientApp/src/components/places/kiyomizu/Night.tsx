import { noise, pt, useDef, type Pt } from '../../battle/art'
import { GLOW, NightLights, NightTint, starField, twinkle, type Pool } from '../night'
import { HORIZON, on, OTOWA, P, PAGODA, type Season } from './layout'

/**
 * Noite do Kiyomizu-dera (as camadas são as de ../night): os holofotes da visita noturna acendem o pagode, o salão, o
 * palco e a cascata; por cima, a cidade, as lanternas e o facho azul.
 */
const FACADE = P(18, 9, 2)
const POOLS: Pool[] = [
  [[PAGODA.x, PAGODA.base - 86], 54, 104, 0.75],
  [FACADE, 215, 62, 0.62],
  [[FACADE[0] - 8, FACADE[1] + 96], 220, 120, 0.4],
  [[OTOWA.x0 + 36, OTOWA.y0 + 22], 62, 40, 0.7],
  [[OTOWA.x1 - 20, OTOWA.y0 + 42], 40, 28, 0.6],
]
export const Tint = () => <NightTint pools={POOLS} />

// Céu livre: entre o galho da esquerda e o bordo da direita, acima da cumeeira e da água esquerda do telhado.
const STARS = starField(7000, [334, 974], 190, ([x, y]) => y < 58 || (x < 600 && x < 640 - (y - 100) * 1.7 - 24))
const MOON: Pt = [440, 78]

// Luzes da bacia: janelas e postes espalhados pelos dois trechos de cidade à vista, mais densos perto do horizonte.
const CITY = Array.from({ length: 230 }, (_, k): Pt => {
  const x = noise(k + 7100) < 0.6 ? noise(k + 7101) * 174 : 286 + noise(k + 7101) * 112
  return [x, HORIZON - 3 + noise(k + 7102) ** 1.6 * 36]
})
const cityPath = (part: number) => CITY.filter((_, k) => k % 3 === part).map((p) => `M${pt(p)}h.01`).join('')
const CITY_INK = ['#FFD9A0', '#FFF2D8', '#FFB86A']
const TOWER: Pt = [104, 243]

// Lanternas penduradas ao longo do raidō e no palco, as do alpendre da cascata e a da casa de chá.
const LAMPS: Pt[] = [
  ...Array.from({ length: 9 }, (_, k) => P(10 + k * 2, 10.4, 2.5)),
  ...[9.6, 26.4].flatMap((w) => [1, 5, 9].map((n) => P(w, n, 1.3))),
  ...[18, 36, 54].map((dx): Pt => [OTOWA.x0 + dx, OTOWA.y0 + 16]),
  [OTOWA.x1 - 20, OTOWA.y0 + 40],
]
// Os três andares do pagode acesos por baixo dos beirais.
const TIERS: Pt[] = [110, 68, 24].map((h) => [PAGODA.x, PAGODA.base - h])
// O facho azul das visitas noturnas (primavera, verão e outono), que sai de trás do salão e cruza o céu da cidade.
const BEAM: [Pt, Pt] = [[652, 112], [352, 0]]

export function Lights({ s }: { s: Season }) {
  const def = useDef()
  return (
    <NightLights s={s} moon={MOON} stars={STARS} lamps={LAMPS}>
      <defs>
        <linearGradient id={def.id('kz-night-beam')} gradientUnits="userSpaceOnUse" x1={BEAM[0][0]} y1={BEAM[0][1]} x2={BEAM[1][0]} y2={BEAM[1][1]}>
          <stop offset="0" stopColor="#9CC8FF" stopOpacity="0.9" />
          <stop offset="1" stopColor="#6CA0FF" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <g opacity={on(s, 0, 1, 2)}>
        <path d={`M${pt(BEAM[0])}L${pt(BEAM[1])}`} stroke="#7CB0FF" strokeWidth={5} opacity={0.16} />
        <path d={`M${pt(BEAM[0])}L${pt(BEAM[1])}`} stroke={def.url('kz-night-beam')} strokeWidth={1.4} />
      </g>
      {[0, 1, 2].map((k) => (
        <path key={k} className={k ? 'place-night-twinkle' : undefined} style={twinkle(k, 5 + k * 2)} d={cityPath(k)} stroke={CITY_INK[k]} strokeWidth={1.3} />
      ))}
      <path d={`M${pt(TOWER)}v10`} stroke="#FFF4E0" strokeWidth={1.6} />
      <circle cx={TOWER[0]} cy={TOWER[1]} r="9" fill={def.url(GLOW)} />
      {TIERS.map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx={30 - k * 4} ry="10" fill={def.url(GLOW)} opacity={0.7} />)}
    </NightLights>
  )
}
