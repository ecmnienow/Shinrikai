import { add, at, frame, noise, num, polar, pt, shade, useDef, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { PALETTE, type Season } from './layout'

/** O que os devotos e o culto põem na raposa: o babador (yodarekake) e o símbolo na boca. Nas unidades de FoxBody. */
export type Held = 'espiga' | 'chave' | 'joia'

// Colmo (kan) da espiga: sai da boca, sobe e verga com o peso dos grãos.
const STALK: Pt[] = [[96, -169.4], [136, -160], [170, -246], [178, -122]]
const LEAF = 'M119 -171C124 -194 146 -216 178 -214C156 -209 136 -194 125 -172.6ZM111 -169C122 -164 133 -150 134 -132C125 -147 116 -158 107 -167.6Z'
type Grain = { c: Pt; a: number; tone: number }
// Raminhos que pendem do eixo, cada um com os grãos aos pares, o de fora mais claro.
const RACHIS = Array.from({ length: 11 }, (_, k) => {
  const t = 0.36 + 0.063 * k
  const { tx, ty } = frame(STALK, Math.min(0.98, t))
  const dir = (Math.atan2(ty, tx) * 180) / Math.PI
  const base = at(STALK, t)
  const len = 24 + noise(k + 3300) * 8
  const a = dir + (k % 2 ? 26 : -20) * (1 - k * 0.05) + (90 - dir) * 0.3
  return { base, a, len, k }
})
const GRAINS: Grain[] = RACHIS.flatMap(({ base, a, len, k }) => Array.from({ length: 7 }, (_, i): Grain => ({
  c: add(add(base, polar(3 + (len * i) / 6, a)), polar(i === 6 ? 0 : 2.6, a + (i % 2 ? 90 : -90))),
  a: a + (i === 6 ? 0 : i % 2 ? 22 : -22),
  tone: (k + i) % 3,
})))
const husk = ({ c, a }: Grain, r: number, w: number) => {
  const [tail, tip] = [add(c, polar(-r, a)), add(c, polar(r, a))]
  return `M${pt(tail)}Q${pt(add(c, polar(w, a - 90)))} ${pt(tip)}Q${pt(add(c, polar(w, a + 90)))} ${pt(tail)}Z`
}
const AWNS = GRAINS.filter((_, k) => k % 2 === 0).map((g, k) => `M${pt(add(g.c, polar(4.6, g.a)))}l${pt(polar(8 + noise(k + 3400) * 8, g.a + (noise(k + 3401) - 0.5) * 14))}`).join('')

function RiceEar({ s, fine }: { s: Season; fine: boolean }) {
  // Na primavera e no verão a espiga votiva ainda tem o verde na haste.
  const gold = PALETTE.gold[s]
  const straw = mix(shade(gold, 0.72), ['#7E9A44', '#5E8A34', '#A8782E', '#A89468'][s], 0.45)
  const inks = [shade(gold, 0.86), gold, mix(gold, '#FFF4C8', 0.5)]
  return (
    <g strokeLinecap="round">
      <path d={LEAF} fill={straw} />
      <path d="M122 -172C130 -194 148 -209 172 -213M112 -167.6C122 -161 130 -150 133 -138" fill="none" stroke={mix(straw, '#FFF4C8', 0.5)} strokeWidth="1" />
      <path d={`M${pt(STALK[0])}C${STALK.slice(1).map(pt).join(' ')}${RACHIS.map((r) => `M${pt(r.base)}l${pt(polar(r.len, r.a))}`).join('')}`} fill="none" stroke={straw} strokeWidth="2.4" />
      {fine && <path d="M97 -170.6C110 -168.6 120 -169.6 128 -173.6" fill="none" stroke={mix(straw, '#FFF4C8', 0.5)} strokeWidth="0.9" />}
      {fine && <path d="M118 -172.6l1.6 3.6M126 -175l2 3.4" stroke={shade(straw, 0.6)} strokeWidth="1" />}
      {fine && <path d={AWNS} fill="none" stroke={mix(gold, straw, 0.4)} strokeWidth="0.8" />}
      <path d={GRAINS.map((g) => husk({ ...g, c: add(g.c, [1.2, 1.6]) }, 6, 5)).join('')} fill={shade(gold, 0.5)} opacity="0.75" />
      {inks.map((ink, k) => <path key={ink} d={GRAINS.filter((g) => g.tone === k).map((g) => husk(g, 5.6, 4.8)).join('')} fill={ink} />)}
      {fine && <path d={GRAINS.map((g) => `M${pt(add(g.c, polar(-3.6, g.a)))}L${pt(add(g.c, polar(3.8, g.a)))}`).join('')} fill="none" stroke={shade(gold, 0.6)} strokeWidth="0.8" opacity="0.8" />}
      {fine && <path d={GRAINS.map((g) => `M${pt(add(add(g.c, [-1, -1.1]), polar(-2, g.a)))}l${pt(polar(3, g.a))}`).join('')} fill="none" stroke="#FFFBE0" strokeWidth="1.1" opacity="0.8" />}
    </g>
  )
}

function Key({ s }: { s: Season }) {
  const gold = PALETTE.gold[s]
  const shape = 'M84 -169L150 -161M148 -161V-142H132V-153M137 -162V-148'
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={shape} transform="translate(1.4 2)" stroke={shade(gold, 0.45)} strokeWidth="7" />
      <path d={shape} stroke={gold} strokeWidth="6" />
      <circle cx="75" cy="-168" r="8" stroke={shade(gold, 0.5)} strokeWidth="6.6" />
      <circle cx="74" cy="-169" r="8" stroke={gold} strokeWidth="5" />
      <path d="M86 -171L148 -163.4M68 -174C71 -178 77 -178 80 -174" stroke={mix(gold, '#FFFFFF', 0.6)} strokeWidth="1.8" />
    </g>
  )
}

/** Joia que realiza desejos (hōju): a gota com a chama em volta. */
function Jewel({ s }: { s: Season }) {
  const gold = PALETTE.gold[s]
  return (
    <g>
      <path d="M92 -178C84 -196 96 -206 100 -222C106 -212 108 -208 110 -204C114 -210 114 -216 113 -222C126 -210 132 -192 124 -176Z" fill={PALETTE.vermilion[s]} />
      <path d="M98 -182C94 -194 102 -202 104 -212C112 -202 120 -194 117 -182Z" fill={mix(gold, PALETTE.vermilionLight[s], 0.4)} />
      <path d="M108 -200C112 -190 126 -188 126 -174C126 -164 118 -157 108 -157S90 -164 90 -174C90 -188 104 -190 108 -200Z" fill={gold} />
      <path d="M116 -188C122 -184 126 -180 126 -174C126 -164 118 -157 108 -157C102 -157 97 -159 94 -163C108 -160 120 -168 116 -188Z" fill={shade(gold, 0.62)} />
      <ellipse cx="102" cy="-178" rx="4.4" ry="6" transform="rotate(30 102 -178)" fill="#FFF8DC" />
    </g>
  )
}
export const Offering = ({ held, s, fine }: { held: Held; s: Season; fine: boolean }) =>
  held === 'espiga' ? <RiceEar s={s} fine={fine} /> : held === 'chave' ? <Key s={s} /> : <Jewel s={s} />

const BIB = 'M2 -148C18 -134 42 -126 66 -132C76 -118 82 -100 80 -82C74 -76 68 -80 62 -75C56 -70 50 -75 43 -72C36 -70 31 -76 24 -76C17 -78 13 -85 6 -88C6 -108 4 -128 2 -148Z'
const HEM: Pt[][] = [[[6, -88], [13, -85], [17, -78], [24, -76]], [[24, -76], [31, -76], [36, -70], [43, -72]], [[43, -72], [50, -75], [56, -70], [62, -75]], [[62, -75], [68, -80], [74, -76], [80, -82]]]
// Pregas: nascem apertadas no cordão e abrem até a barra.
const FOLDS =
  'M10 -141C15 -120 17 -100 18 -80C22 -98 20 -122 14 -138ZM26 -133C31 -114 33 -92 34 -74C40 -94 37 -116 31 -131ZM42 -129C49 -112 52 -92 52 -73C58 -92 55 -114 47 -129ZM56 -130C65 -114 70 -96 70 -78C76 -84 74 -108 61 -131Z'
const RIDGES = 'M7 -140C11 -120 12 -104 12 -90C16 -106 13 -126 10 -139ZM21 -134C25 -114 27 -96 27 -80C31 -98 28 -118 25 -132ZM37 -130C42 -112 44 -94 44 -78C48 -96 46 -114 41 -129ZM51 -130C58 -114 62 -96 62 -80C66 -96 63 -114 55 -130Z'

export function Bib({ s, id, fine }: { s: Season; id: string; fine: boolean }) {
  const def = useDef()
  const [red, light, dark] = [PALETTE.vermilion[s], PALETTE.vermilionLight[s], PALETTE.vermilionDark[s]]
  const rope = mix('#FFF6E4', PALETTE.stoneLight[s], 0.2)
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <defs>
        <linearGradient id={def.id(`${id}-bib`)} gradientUnits="userSpaceOnUse" x1="4" y1="-128" x2="82" y2="-96">
          <stop offset="0" stopColor={mix(red, light, 0.45)} />
          <stop offset="0.45" stopColor={red} />
          <stop offset="1" stopColor={mix(red, dark, 0.75)} />
        </linearGradient>
      </defs>
      {/* Sombra do pano no peito. */}
      <path d={BIB} transform="translate(3 5)" fill="#2A1C28" opacity="0.4" />
      <path d={BIB} fill={def.url(`${id}-bib`)} />
      <path d={FOLDS} fill={dark} opacity="0.5" />
      {fine && <path d={RIDGES} fill={light} opacity="0.5" />}
      <path d={HEM.map((c) => `M${pt(c[0])}C${c.slice(1).map(pt).join(' ')}`).join('')} stroke={dark} strokeWidth="1.4" opacity="0.7" />
      {/* Galão branco costurado acima da barra. */}
      <path d={HEM.map((c) => `M${c.map(([x, y]) => pt([x * 0.97 + 0.6, y - 6]))[0]}C${c.slice(1).map(([x, y]) => pt([x * 0.97 + 0.6, y - 6])).join(' ')}`).join('')} stroke={rope} strokeWidth={fine ? 2.6 : 4} />
      {fine && <path d={HEM.map((c) => `M${pt([c[0][0] * 0.97 + 0.6, c[0][1] - 3.4])}C${c.slice(1).map(([x, y]) => pt([x * 0.97 + 0.6, y - 3.4])).join(' ')}`).join('')} stroke={light} strokeWidth="0.9" strokeDasharray="2.2 2" />}
      {/* Cordão torcido e o laço na nuca. */}
      <path d="M0 -150C16 -135 42 -127 67 -134" stroke={shade(rope, 0.55)} strokeWidth="7" transform="translate(0.6 1.6)" />
      <path d="M0 -150C16 -135 42 -127 67 -134" stroke={rope} strokeWidth="5" />
      {fine && <path d="M0 -150C16 -135 42 -127 67 -134" stroke={shade(rope, 0.66)} strokeWidth="5" strokeLinecap="butt" strokeDasharray="0.9 3.6" />}
      <path d="M0 -150C-12 -162 -22 -156 -18 -149C-14 -144 -6 -146 0 -150C-6 -136 -16 -134 -17 -141M0 -150C-4 -138 -8 -128 -16 -118M1 -149C1 -136 -2 -126 -6 -114" stroke={shade(rope, 0.6)} strokeWidth="4.4" transform="translate(0.8 1.4)" />
      <path d="M0 -150C-12 -162 -22 -156 -18 -149C-14 -144 -6 -146 0 -150C-6 -136 -16 -134 -17 -141M0 -150C-4 -138 -8 -128 -16 -118M1 -149C1 -136 -2 -126 -6 -114" stroke={rope} strokeWidth="3.2" />
      <circle cx="0" cy="-149.6" r="3.8" fill={rope} />
      <path d={`M${num(-2)} -151.6q2 -1.6 4 0M-1.6 -147.4q2 1 3.4 0`} stroke={shade(rope, 0.62)} strokeWidth="0.9" />
    </g>
  )
}
