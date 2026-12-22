import { blob, noise, num, pt, useDef, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { on, PALETTE, SNOW, SNOW_SHADE, speck, type Season } from './layout'
import { Carve, crust, stoneTones } from './stone'

/**
 * Pedestal da raposa, com o pé da frente em y = 0 e o tampo em y = -80. O pátio está abaixo do olho: aparecem o tampo e
 * uma fresta da face lateral, de largura side, maior quanto mais longe do eixo da câmera. mirror desvira a inscrição e o sol na raposa espelhada.
 */
const recede = (y: number) => 0.55 + 0.003 * y
type Course = [y0: number, a0: number, y1: number, a1: number]
// Sapata, degrau, toro, dado, gola e cornija: base e topo de cada fiada, com a meia largura.
const COURSES: Course[] = [[0, 58, -8, 58], [-8, 53, -14, 52], [-14, 48, -17, 46], [-17, 44.5, -64, 41], [-64, 43, -69, 49], [-69, 53, -80, 53]]
const front = ([y0, a0, y1, a1]: Course, d: number) => `M${pt([-a0, y0])}L${pt([a0 - d, y0])}L${pt([a1 - d, y1])}L${pt([-a1, y1])}Z`
const flank = ([y0, a0, y1, a1]: Course, d: number) => `M${pt([a0 - d, y0])}L${pt([a0, y0 - recede(y0) * d])}L${pt([a1, y1 - recede(y1) * d])}L${pt([a1 - d, y1])}Z`
const top = ([, , y, a]: Course, d: number) => {
  const h = 2.5 + d * recede(y)
  return `M${pt([-a, y])}L${pt([a - d, y])}L${pt([a, y - h])}L${pt([-a + d * 1.4, y - h])}Z`
}
const edge = ([, , y, a]: Course, d: number) => `M${pt([-a, y])}H${num(a - d)}`

// Quinas gastas: lascas que mordem a aresta de cima da cornija e da sapata.
const CHIPS: [Pt, number, number][] = [[[-49, -79.5], 3.4, 1.7], [[-21, -80], 2.6, 1], [[14, -79.8], 3, 1.2], [[37, -78], 2.4, 2.6], [[-55, -7], 3, 1.8], [[-12, -8], 2.4, 1], [[41, -6.6], 3, 2]]
const FACE = Array.from({ length: 150 }, (_, k): Pt => [-42 + noise(k + 200) * 70, -18 - noise(k + 201) * 45])
const grain = (part: number) => FACE.filter((_, k) => k % 3 === part).map(speck).join('')
// A face lateral, na sombra, guarda o limo e mostra menos o grão.
const flankPoint = (k: number, side: number): Pt => {
  const [u, v] = [noise(k + 280), noise(k + 281)]
  const y = -19 - v * 42
  return [44 - side + u * side - v * 3, y - recede(y) * u * side]
}
const LICHEN: [Pt, number][] = [[[-34, -25], 4.6], [[-28, -21], 3], [[-38, -33], 2.4], [[20, -58], 3.6], [[15, -61], 2], [[-46, -74], 3.4], [[-39, -72], 1.8], [[24, -11], 2.6], [[-50, -3.4], 2.6]]
// A chuva escorre da pingadeira da cornija e mancha o dado em línguas que afinam.
const STREAKS = Array.from({ length: 11 }, (_, k) => {
  const [x, w, h] = [-37 + k * 6.3 + noise(k + 260) * 4, 1.2 + noise(k + 261) * 1.8, 12 + noise(k + 262) * 27]
  return `M${pt([x - w, -64])}C${pt([x - w * 0.8, -64 + h * 0.5])} ${pt([x - 0.5, -64 + h * 0.7])} ${pt([x, -64 + h])}C${pt([x + 0.6, -64 + h * 0.6])} ${pt([x + w, -64 + h * 0.4])} ${pt([x + w, -64])}Z`
}).join('')

// Quinas quebradas: o pedaço que falta mostra a pedra de dentro, com a face da fratura em dois planos.
const BREAKS = [
  { hole: 'M-53.6 -80.6L-44.6 -80.4L-46.4 -77.4L-50 -76L-51.6 -72.4L-53.6 -71.6Z', plane: 'M-46.4 -77.4L-50 -76L-51.6 -72.4L-53.4 -71.4L-53.4 -76L-49 -79.8L-45 -80Z' },
  { hole: 'M-58.6 -8.6L-51.4 -8.2L-53 -5.4L-56 -3.6L-58.6 -3.2Z', plane: 'M-53 -5.4L-56 -3.6L-58.4 -3.2L-58.2 -6L-54 -7.8L-51.6 -8Z' },
]
// Joia flamejante (hōju) gravada na face lateral, na perspectiva da fresta: u vai da quina da frente à de trás.
const onFlank = (side: number, u: number, y: number): Pt => [43 - side + u * side + (y + 17) * 0.07, y - recede(y) * u * side]
const jewel = (side: number) => {
  const p = (u: number, y: number) => pt(onFlank(side, u, y))
  return `M${p(0.5, -33)}C${p(0.24, -33)} ${p(0.22, -42)} ${p(0.5, -47)}C${p(0.78, -42)} ${p(0.76, -33)} ${p(0.5, -33)}M${p(0.2, -31)}C${p(0.06, -40)} ${p(0.24, -46)} ${p(0.3, -52)}C${p(0.38, -49)} ${p(0.44, -51)} ${p(0.5, -57)}C${p(0.58, -51)} ${p(0.66, -49)} ${p(0.74, -52)}C${p(0.78, -46)} ${p(0.94, -40)} ${p(0.8, -31)}M${p(0.22, -28)}Q${p(0.5, -25)} ${p(0.8, -28)}M${p(0.3, -25)}Q${p(0.5, -22.6)} ${p(0.72, -25)}`
}
const panel = (side: number) => `M${[[0.1, -21], [0.9, -21], [0.9, -60], [0.1, -60]].map(([u, y]) => pt(onFlank(side, u, y))).join('L')}Z`

function Offerings({ s }: { s: Season }) {
  const red = PALETTE.vermilion[s]
  return (
    <g>
      <path d="M-49 -13.6h17l5 -1.6v1.8l-4 1.6h-18ZM17 -13.4c5 1.6 14 1.6 21 -0.6l4 -2c-6 3 -18 3.6 -25 1.4Z" fill="#2A2432" opacity="0.4" />
      {/* Torii em miniatura, a oferenda própria do Inari. */}
      <path d="M-44.6 -12L-43.8 -28H-41.6L-42 -12ZM-33.6 -12L-34.4 -28H-32.2L-31 -12ZM-46 -25.2H-30V-23.2H-46Z" fill={red} />
      <path d="M-44.6 -12L-43.8 -28H-43L-43.7 -12ZM-33.6 -12L-34.4 -28H-33.6L-32.7 -12ZM-46 -25.2H-30V-24.5H-46Z" fill={PALETTE.vermilionLight[s]} />
      <path d="M-48.6 -31.4Q-38 -28.8 -27.4 -31.4L-28.4 -28Q-38 -26.4 -47.6 -28Z" fill={PALETTE.vermilionDark[s]} />
      <path d="M-49 -32.6Q-38 -30 -27 -32.6L-27.4 -31Q-38 -28.4 -48.6 -31Z" fill={PALETTE.black[s]} />
      <path d="M-44.8 -14.4h3v2.4h-3ZM-33.9 -14.4h3v2.4h-3Z" fill={PALETTE.black[s]} />
      {/* Garrafinhas de saquê (miki) e o pires de sal. */}
      {[21, 30].map((x) => (
        <g key={x} transform={`translate(${x} -12)`}>
          <path d="M-3 0C-5 -4 -3.6 -8 -1.6 -9.6L-1.8 -13H1.8L1.6 -9.6C3.6 -8 5 -4 3 0Z" fill="#F2F0EA" />
          <path d="M0.8 0C2.4 -4 1.6 -8 0.6 -9.8L0.8 -13H1.8L1.6 -9.6C3.6 -8 5 -4 3 0Z" fill="#8E90A4" opacity="0.6" />
          <path d="M-2.6 -2.4C-3.4 -5 -2.6 -7 -1.5 -8.4" fill="none" stroke="#FFFFFF" strokeWidth="0.9" strokeLinecap="round" />
          <path d="M-3.7 -4.6Q0 -3.6 3.7 -4.6" fill="none" stroke="#3E5A9A" strokeWidth="0.7" />
          <ellipse cy="-13" rx="1.9" ry="0.6" fill="#C8C6CE" />
        </g>
      ))}
      <path d="M8 -13.6H17.4C16.4 -11.4 15 -11 12.7 -11S9 -11.4 8 -13.6Z" fill="#E4E2E0" />
      <path d="M9.4 -13.6L12.6 -17.8L16 -13.6Z" fill="#FFFFFF" />
      <path d="M12.6 -17.8L16 -13.6H13.2ZM13.6 -13.4H17.4C16.4 -11.4 15 -11 13 -11Z" fill="#9EA2B8" opacity="0.6" />
    </g>
  )
}

export function Pedestal({ s, id, side, mirror, fine }: { s: Season; id: string; side: number; mirror: 1 | -1; fine: boolean }) {
  const def = useDef()
  const t = stoneTones(s)
  const faces = [`${id}-ped`, `${id}-flank`]
  const all = COURSES.map((c) => front(c, side)).join('')
  return (
    <g>
      <defs>
        <linearGradient id={def.id(faces[0])} gradientUnits="userSpaceOnUse" x1={-56 * mirror} y1="-60" x2={50 * mirror} y2="-22">
          <stop offset="0" stopColor={t.lit} />
          <stop offset="0.4" stopColor={t.base} />
          <stop offset="1" stopColor={t.half} />
        </linearGradient>
        <linearGradient id={def.id(faces[1])} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={t.shade} />
          <stop offset="0.7" stopColor={mix(t.shade, t.deep, 0.35)} />
          <stop offset="1" stopColor={t.bounce} />
        </linearGradient>
        <clipPath id={def.id(`${id}-pedclip`)}><path d={all} /></clipPath>
      </defs>
      {COURSES.map((c, k) => (
        <g key={c[0]}>
          <path d={front(c, side)} fill={def.url(faces[0])} />
          <path d={flank(c, side)} fill={def.url(faces[1])} />
          {/* O tampo aparece onde a fiada de cima recua. */}
          {k !== 3 && k !== 4 && <path d={top(c, side)} fill={k === 5 ? t.lit : t.base} />}
        </g>
      ))}
      <path d={`M-43.7 -64H${41 - side}L${41.4 - side} -58L-42 -55ZM-52 -14H${52 - side}V-12.6H-52Z`} fill={t.deep} opacity="0.4" />
      <path d={`M-53 -69H${53 - side}V-70.6H-53ZM-58 0H${58 - side}V-1.6H-58ZM-43 -64L-46 -66.6H${46 - side}L${43 - side} -64Z`} fill={t.deep} opacity="0.35" />
      <path d={[COURSES[0], COURSES[1], COURSES[5]].map((c) => edge(c, side)).join('')} stroke={t.lit} strokeWidth="1.3" fill="none" />
      {fine && (
        <g>
          <g clipPath={def.url(`${id}-pedclip`)}>
            <path d={STREAKS} fill={t.deep} opacity="0.17" />
            <path d={grain(0)} stroke={t.deep} strokeWidth="0.9" strokeLinecap="round" opacity="0.5" />
            <path d={grain(1)} stroke={t.lit} strokeWidth="1" strokeLinecap="round" />
            <path d={grain(2)} stroke={t.shade} strokeWidth="1.6" strokeLinecap="round" opacity="0.35" />
            <path d={LICHEN.map(([p, r], k) => crust(p, r, r * 0.8, 300 + k * 150)).join('')} fill={t.lichen} opacity="0.85" />
            <path d={LICHEN.map(([p, r], k) => crust(p, r * 0.5, r * 0.4, 340 + k * 150, 5)).join('')} fill={t.half} opacity="0.7" />
            <path d={Array.from({ length: 34 }, (_, k) => blob([-58 + k * 3.2, noise(k + 390) * -2.4], 3.4, 1.4 + noise(k + 391) * 2, 400 + k * 13, 0.5)).join('')} fill={t.moss} opacity={s === 3 ? 0.4 : 0.8} />
            <path d={Array.from({ length: 22 }, (_, k) => blob([-49 + k * 4.2, -14], 2.6, 0.5 + noise(k + 700) * 1.1, 710 + k * 13, 0.5)).join('')} fill={t.moss} opacity="0.65" />
          </g>
          <path d={Array.from({ length: 34 }, (_, k) => speck(flankPoint(k * 3, side))).join('')} stroke={t.pit} strokeWidth="0.9" strokeLinecap="round" opacity="0.4" />
          <path d={Array.from({ length: 9 }, (_, k) => crust(flankPoint(k * 3 + 500, side), 2.4, 1.6, 640 + k * 150, 6)).join('')} fill={t.moss} opacity={s === 3 ? 0.25 : 0.5} />
          <Carve d={panel(side)} w={0.8} t={t} o={0.6} />
          <Carve d={jewel(side)} w={1.1} t={t} o={0.85} />
          <path d={BREAKS.map((b) => b.hole).join('')} fill={t.shade} />
          <path d={BREAKS.map((b) => b.plane).join('')} fill={t.base} />
          <path d="M-46.4 -77.4L-50 -76L-51.6 -72.4M-53 -5.4L-56 -3.6" fill="none" stroke={t.lit} strokeWidth="0.8" />
          <path d={CHIPS.map(([p, rx, ry], k) => blob(p, rx, ry, 800 + k * 13, 0.6)).join('')} fill={t.shade} opacity="0.75" />
          <path d={CHIPS.map(([[x, y], rx, ry], k) => blob([x + 0.6, y + 0.8], rx * 0.7, ry * 0.6, 900 + k * 13, 0.6)).join('')} fill={t.base} />
        </g>
      )}
      {/* Moldura rebaixada e a inscrição de oferenda (奉納) em sulco. */}
      <Carve d={`M-37 -59H${34 - side}L${36.5 - side} -21.5H-39.5Z`} w={fine ? 0.9 : 1.6} t={t} o={0.6} />
      <g fontFamily="'Yu Mincho', 'Noto Serif JP', serif" fontWeight="700" fontSize="18" textAnchor="middle" transform={`translate(${-side / 2} 0) scale(${mirror} 1)`}>
        {(fine ? [[0.7, 0.8, t.lit], [-0.5, -0.5, t.pit], [0, 0, t.deep]] : [[0, 0, t.deep]]).map(([dx, dy, ink]) => (
          <g key={String(dx)} fill={String(ink)} transform={`translate(${dx} ${dy})`}>
            <text y="-42.5">奉</text>
            <text y="-23.5">納</text>
          </g>
        ))}
      </g>
      {fine && <Offerings s={s} />}
      <g opacity={on(s, 3)}>
        <path d={`M-54 -78.5C-50 -86 -40 -88 -30 -89H46C54 -89 55 -84 53.5 -83L${54 - side} -78C34 -76.6 30 -79 18 -77.6S-8 -76.4 -20 -78S-44 -76.6 -54 -78.5Z`} fill={SNOW} />
        <path d={`M-54 -78.5C-44 -76.6 -32 -79.4 -20 -78S6 -76.2 18 -77.6S34 -76.6 ${54 - side} -78L53.5 -82L${53 - side} -79.6C30 -78.4 -30 -79 -54 -78.5Z`} fill={SNOW_SHADE} />
        <path d={`M-59 -7.4C-58 -13 -52 -14.6 -46 -13H${48 - side}C${56 - side} -14 ${59 - side} -10 ${59 - side} -7C36 -5.6 20 -8 0 -6.8S-40 -5.8 -59 -7.4Z`} fill={SNOW} />
      </g>
    </g>
  )
}
