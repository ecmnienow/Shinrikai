import { blob, noise, num, polar, pt, STILL, type Pt } from '../../battle/art'
import { vars } from '../../monsters/dracolich/wounded'
import { pick } from '../graveyard/layout'
import { Still } from '../Still'
import { Crow } from './Birds'
import { Dead, figure, POSES, type Fig, type Harm } from './Corpse'
import { BARK, BLOOD, bundle, curve, danglers, longBone, oozes, scatter, skull, tube, VENOM, type Spine } from './layout'

/*
 * A raiz de Yggdrasil que Níðhöggr rói (Grímnismál 35): desce do teto até o vale, com a casca erguida em placas, as
 * mordidas abertas até o lenho, de onde ela sangra, os sulcos das garras e as fendas por onde o veneno dele entrou. Dos
 * galhos pendem os enforcados: Yggdrasil é "a forca de Odin". A cada faixa de dano o dragão estremece o chão, uma
 * corda arrebenta e um deles cai no rio.
 */
export const ROOT_DEFS = (
  <>
    <linearGradient id="nastrond-bark" x1="0" y1="0" x2="1" y2=".25">
      <stop offset="0" stopColor="#4E6B57" />
      <stop offset=".28" stopColor="#2C3E34" />
      <stop offset=".7" stopColor={BARK.dark} />
      <stop offset="1" stopColor={BARK.deep} />
    </linearGradient>
    {/* O pé da raiz se perde na névoa do vale. */}
    <linearGradient id="nastrond-root-haze" gradientUnits="userSpaceOnUse" x1="0" y1="170" x2="0" y2="276">
      <stop offset="0" stopColor="#6E9A74" stopOpacity={0} />
      <stop offset="1" stopColor="#6E9A74" stopOpacity={0.75} />
    </linearGradient>
    <linearGradient id="nastrond-wood" x1="0" y1="0" x2="1" y2=".4">
      <stop offset="0" stopColor="#D9B27C" />
      <stop offset=".5" stopColor="#8A5E38" />
      <stop offset="1" stopColor="#3E2416" />
    </linearGradient>
  </>
)

const TRUNK: Spine = [[256, -14, 54], [230, 38, 45], [214, 92, 37], [224, 142, 31], [256, 186, 28], [286, 224, 25], [300, 252, 25], [306, 278, 32]]
// Os pés nascem finos, tronco acima, e engrossam como contrafortes.
const FEET: Spine[] = [
  [[276, 158, 0.6], [298, 194, 7], [318, 220, 11], [354, 242, 10], [398, 262, 6.4], [446, 275, 1.6]],
  [[250, 168, 0.6], [262, 206, 8], [246, 236, 11], [208, 260, 7], [160, 275, 1.6]],
  [[290, 196, 0.6], [306, 232, 8], [330, 256, 8], [366, 275, 3]],
  [[272, 190, 0.6], [286, 226, 8], [272, 254, 8], [236, 275, 2]],
]
// Os dois galhos de onde pendem os mortos.
const ARMS: Spine[] = [
  [[212, 74, 20], [164, 94, 13], [112, 88, 9], [64, 100, 6], [22, 92, 2]],
  [[258, 44, 19], [326, 70, 12], [390, 64, 9], [450, 80, 6], [512, 72, 2]],
  [[156, 92, 0.6], [130, 92, 5], [100, 111, 4], [70, 118, 2], [52, 134, 1]],
  [[368, 66, 0.6], [398, 70, 5], [430, 95, 4], [462, 104, 2], [480, 122, 1]],
]
const SECOND: Spine = [[616, -14, 34], [632, 46, 25], [616, 112, 19], [630, 186, 18], [618, 272, 34]]
const SECOND_ARM: Spine = [[616, 84, 11], [580, 104, 7], [546, 98, 4], [522, 108, 1]]

const MAIN = tube(TRUNK, 11000, 0.22)
const OTHER = tube(SECOND, 11200, 0.24)
const [BRANCHES, TOES] = [bundle([...ARMS, SECOND_ARM], 11300, 0.3, [-0.5, 0, 0.45]), bundle(FEET, 11350, 0.3, [-0.6, -0.2, 0.2, 0.6])]
const GRAIN = [-0.88, -0.74, -0.6, -0.46, -0.32, -0.18, -0.04, 0.1, 0.24, 0.38, 0.52, 0.65, 0.77, 0.88]

// Placas de casca: escamas compridas que se erguem ao longo do tronco, com a beirada acesa.
const plates = (t: ReturnType<typeof tube>, rows: number[], seed: number) => rows.flatMap((k, r) => {
  const rail = t.rail(k)
  return rail.slice(0, -1).flatMap(([x, y], i) => [0.1, 0.6].map((u, j) => {
    const n = seed + r * 40 + i * 5 + j
    const [nx, ny] = [x + (rail[i + 1][0] - x) * (u + noise(n) * 0.2), y + (rail[i + 1][1] - y) * (u + noise(n) * 0.2)]
    const [w, h] = [pick(n + 3, 3, 7), pick(n + 7, 12, 24)]
    return `M${num(nx)} ${num(ny)}q${num(-w)} ${num(h * 0.4)} ${num(-w * 0.3)} ${num(h)}q${num(w * 0.9)} ${num(-h * 0.35)} ${num(w * 0.3)} ${num(-h)}Z`
  }))
}).join('')
const PLATES = plates(MAIN, [-0.6, -0.2, 0.2, 0.6], 11400) + plates(OTHER, [-0.4, 0.3], 11600)

/**
 * Mordida: um naco arrancado no sentido do lenho, inclinado tilt graus. Os lados são o corte dos dentes; em cima e embaixo a
 * madeira rachou em lascas compridas e desiguais. Por dentro, a parede da direita recebe a luz e o fundo é um oco.
 */
const bite = (c: Pt, rx: number, ry: number, tilt: number, seed: number) => {
  const [cos, sin] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)]
  const at = (u: number, v: number): Pt => [c[0] + u * rx * cos - v * ry * sin, c[1] + u * rx * sin + v * ry * cos]
  // Contorno: as lascas de cima, o lado direito, as de baixo e o esquerdo; k encolhe, spike alonga as pontas.
  const outline = (k: number, spike: number, sd: number) => {
    const row = (sign: number) => Array.from({ length: 13 }, (_, i) => {
      const u = sign * (i / 12 - 0.5) * 1.72
      const arch = 0.42 + 0.56 * Math.sqrt(1 - Math.min(1, u * u))
      return at(u * k, -sign * k * (arch + (i % 2 ? spike * (0.15 + noise(seed + sd + i + sign * 20) ** 1.6) : 0)))
    })
    const [top, bottom] = [row(1), row(-1)]
    return `M${top.map(pt).join('L')}Q${pt(at(1.12 * k, 0))} ${bottom.map(pt).join('L')}Q${pt(at(-1.12 * k, 0))} ${pt(top[0])}Z`
  }
  return {
    rim: outline(1.14, 0.95, 0),
    wood: outline(1, 0.8, 3),
    hollow: outline(0.62, 0.7, 7),
    shade: `M${pt(at(-0.98, -0.5))}Q${pt(at(-0.5, 0))} ${pt(at(-0.86, 0.62))}Q${pt(at(-1.14, 0))} ${pt(at(-0.98, -0.5))}Z`,
    gleam: `M${pt(at(0.72, -0.62))}Q${pt(at(0.98, 0))} ${pt(at(0.7, 0.6))}`,
    fibers: Array.from({ length: 19 }, (_, i) => {
      const u = (i / 18 - 0.5) * 1.8
      const [a, b] = [0.34 + noise(seed + i + 40) * 0.3, 0.9 + noise(seed + i + 50) * 0.35]
      return `M${pt(at(u * 0.9, -a))}L${pt(at(u, -b * (1 - u * u * 0.4)))}M${pt(at(u * 0.9, a))}L${pt(at(u, b * (1 - u * u * 0.4)))}`
    }).join(''),
    // Lascas que ficaram em pé para fora da ferida.
    splinters: Array.from({ length: 8 }, (_, i) => {
      const [side, u] = [i % 2 ? 1 : -1, (noise(seed + i + 80) - 0.5) * 1.5]
      const tip = 1.25 + noise(seed + i + 90) * 0.75
      return `M${pt(at(u - 0.09, side * 0.6))}L${pt(at(u + (noise(seed + i + 95) - 0.3) * 0.5, side * tip))}L${pt(at(u + 0.1, side * 0.55))}Z`
    }).join(''),
    weep: scatter(at(-0.6, 0.72), at(0.6, 0.72), 7, seed + 100, 3),
  }
}
const BITES = [bite([232, 92], 18, 27, 6, 11700), bite([212, 160], 11, 17, -14, 11800), bite([274, 196], 13, 19, -34, 11900), bite([262, 26], 13, 20, 16, 12000), bite([626, 132], 10, 21, 4, 12100)]
const all = (key: 'rim' | 'wood' | 'hollow' | 'shade' | 'gleam' | 'fibers' | 'splinters') => BITES.map((b) => b[key]).join('')

// Garras: três sulcos paralelos que descem a casca.
const CLAWS = ([[196, 34, 74, 40], [244, 132, 66, 34], [262, 158, 60, 26], [612, 60, 80, 34]] as const).map(([x, y, deg, len]) => [0, 6, 12].map((d) => {
  const [dx, dy] = polar(len, deg)
  return `M${x + d} ${y + d * 0.2}q${num(dx * 0.5 - 2)} ${num(dy * 0.5)} ${num(dx)} ${num(dy)}q${num(-dx * 0.5 + 4)} ${num(-dy * 0.4)} ${num(-dx)} ${num(-dy)}Z`
}).join('')).join('')
// Fendas acesas por onde o veneno se espalhou a partir das mordidas.
const CRACKS = 'M250 122C246 136 252 146 246 158L254 170M206 176C212 186 220 188 226 200L236 204M222 72C212 64 210 52 200 46M296 214C304 222 304 234 312 242M242 58L236 70M634 150C640 164 632 176 640 190M618 116L608 104'

// Cogumelos em prateleira na madeira morta.
const SHELVES: [Pt, number][] = [[[182, 118], 1], [[188, 128], 0.8], [[184, 137], 0.6], [[262, 176], -0.9], [[600, 160], 0.9], [[603, 169], 0.7]]

type Hung = { from: Pt; rope: number; pose: keyof typeof POSES; k: number; harm: Harm; seed: number; sway: number; dur: number; falls?: number }
/** Enforcado: corda, nó e corpo na vertical do ponto de onde pende. Os de cabeça para baixo pendem pelos pés. */
const LENGTH: Partial<Record<keyof typeof POSES, number>> = { heels: 20.4, ankle: 20.4, wrist: 29.2 }
const HUNG: Hung[] = [
  { from: [150, 100], rope: 20, pose: 'noose', k: 1.28, harm: { belly: true }, seed: 21, sway: 2.4, dur: 5.2 },
  { from: [106, 94], rope: 34, pose: 'heels', k: 1.20, harm: { chest: true, headless: true }, seed: 33, sway: 3, dur: 6.1, falls: 1 },
  { from: [68, 102], rope: 14, pose: 'wrist', k: 1.10, harm: { bare: [2], belly: true }, seed: 47, sway: 3.4, dur: 4.6 },
  { from: [34, 96], rope: 26, pose: 'noose2', k: 1.12, harm: { torn: [3], chest: true }, seed: 58, sway: 2.2, dur: 5.7, falls: 3 },
  { from: [338, 80], rope: 16, pose: 'ankle', k: 1.22, harm: { belly: true, bare: [1] }, seed: 66, sway: 3.2, dur: 5 },
  { from: [384, 72], rope: 40, pose: 'noose', k: 1.16, harm: { torn: [2, 3], belly: true }, seed: 72, sway: 2, dur: 6.4, falls: 2 },
  { from: [440, 84], rope: 18, pose: 'heels', k: 1.22, harm: { belly: true, torn: [0] }, seed: 85, sway: 2.8, dur: 5.5 },
  { from: [494, 78], rope: 30, pose: 'noose2', k: 1.10, harm: { chest: true, bare: [3] }, seed: 93, sway: 3, dur: 4.9 },
  { from: [560, 104], rope: 22, pose: 'wrist', k: 1.12, harm: { torn: [2], belly: true }, seed: 104, sway: 2.6, dur: 5.9, falls: 3 },
]
const HUNG_ART: [Hung, Fig, Pt][] = HUNG.map((h) => {
  const knot: Pt = [h.from[0], h.from[1] + h.rope]
  return [h, figure([knot[0], knot[1] + (LENGTH[h.pose] ?? 15.4) * h.k], h.k, POSES[h.pose], h.harm, h.seed * 10), knot]
})
const twist = ([x, y]: Pt, len: number) => Array.from({ length: Math.floor(len / 3) }, (_, i) => `M${num(x - 0.8)} ${num(y + i * 3 + 1.6)}l1.6 -1`).join('')

// Na versão censurada, no lugar dos mortos pendem lanternas de caveira, com o veneno aceso dentro e ossos de guizo.
function Lantern({ at: [x, y], k, seed }: { at: Pt; k: number; seed: number }) {
  const [cy, r] = [y + 8 * k, 6.4 * k]
  const face = skull([x, cy], r)
  const chimes = [-1, 0, 1].map((i) => [x + i * r * 0.7, cy + r * 1.5, (7 + noise(seed + i) * 9) * k])
  return (
    <g>
      <circle cx={x} cy={cy} r={r * 2.6} fill="url(#nastrond-door-glow)" opacity={0.55} />
      <path d={chimes.map(([a, b, len]) => `M${num(a)} ${num(b)}v${num(len)}`).join('')} stroke="#7F7A58" strokeWidth={0.7} />
      <path d={chimes.map(([a, b, len], i) => longBone([a, b + len + 5 * k], 10 * k, 84 + i * 6, 0.9 * k)).join('')} fill="#A9AB8A" stroke="#0C0F0B" strokeWidth={0.6} />
      <path d={face.bone} fill="#B7B997" stroke="#0C0F0B" strokeWidth={0.8} />
      <path d={face.lit} fill="#F0F2CE" opacity={0.7} />
      <path d={face.dark} fill={VENOM} stroke="#0C0F0B" strokeWidth={0.7} />
    </g>
  )
}

const WRAP = [-3.4, -1, 1.4]
// Onde o corpo some ao cair, atrás do salão e do navio.
const LANDS = 262
function Gallows({ s, censored }: { s: number; censored: boolean }) {
  return (
    <g>
      {HUNG_ART.map(([h, art, knot], k) => {
        const fell = h.falls !== undefined && s >= h.falls
        const [x, y] = h.from
        return (
          <g key={k}>
            {!STILL && <animateTransform attributeName="transform" type="rotate" values={`${-h.sway} ${x} ${y};${h.sway} ${x} ${y};${-h.sway} ${x} ${y}`} dur={`${h.dur}s`} begin={`${-k * 0.7}s`} calcMode="spline" keyTimes="0;0.5;1" keySplines=".45 0 .55 1;.45 0 .55 1" repeatCount="indefinite" />}
            <Still name={`nastrond-rope-${k}-${fell}`} box={[x - 6, y - 22, 12, h.rope + 30]}>
              <path d={`M${x} ${y - 5}V${num(fell ? y + h.rope * 0.4 : knot[1])}`} stroke="#0C0F0B" strokeWidth={2} />
              <path d={`M${x} ${y - 5}V${num(fell ? y + h.rope * 0.4 : knot[1])}`} stroke="#7F7A58" strokeWidth={1.1} />
              <path d={twist([x, y - 4], fell ? h.rope * 0.4 : h.rope + 3)} stroke="#2A2A1C" strokeWidth={0.5} />
              {/* As voltas que prendem a corda no galho. */}
              <path d={WRAP.map((d) => `M${x - 2.4} ${y - 6 + d}q2.4 2 4.8 -0.4`).join('')} fill="none" stroke="#0C0F0B" strokeWidth={2.4} />
              <path d={WRAP.map((d) => `M${x - 2.4} ${y - 6 + d}q2.4 2 4.8 -0.4`).join('')} fill="none" stroke="#8E8862" strokeWidth={1.3} />
              {/* Arrebentada, a corda fica desfiada. */}
              {fell && <path d={`M${x} ${num(y + h.rope * 0.4)}l-2 5M${x} ${num(y + h.rope * 0.4)}l0.4 6M${x} ${num(y + h.rope * 0.4)}l2.4 4`} stroke="#A09A72" strokeWidth={0.5} />}
            </Still>
            <g className={fell ? 'nastrond-snap' : undefined} style={fell ? vars({ '--fall': `${num(LANDS - knot[1])}px`, '--d': `${0.3 + (k % 3) * 0.35}s` }) : undefined}>
              <Still name={`nastrond-hung-${k}${censored ? 'c' : ''}`} box={[knot[0] - 32, knot[1] - 14, 64, 96]}>
                <path d={`M${num(x - 1.8)} ${num(knot[1] - 1.4)}h3.6v3h-3.6Z`} fill="#8E8862" stroke="#0C0F0B" strokeWidth={0.6} />
                {censored ? <Lantern at={knot} k={h.k} seed={h.seed} /> : <Dead f={art} tone="bank" k={h.k} />}
              </Still>
            </g>
          </g>
        )
      })}
    </g>
  )
}

const TANGLE = danglers(scatter([170, 98], [44, 106], 9, 12300, 8), 34, 12310, 10) + danglers(scatter([300, 76], [490, 84], 12, 12340, 10), 38, 12350, 10) + danglers(scatter([190, 150], [230, 214], 7, 12370, 12), 44, 12380, 14)

const Limbs = ({ of }: { of: ReturnType<typeof bundle> }) => (
  <g>
    <path d={of.body} fill="url(#nastrond-bark)" stroke={BARK.deep} strokeWidth={1.1} />
    <path d={of.shade} fill="#050807" opacity={0.45} />
    <path d={of.grain} fill="none" stroke={BARK.deep} strokeWidth={0.8} opacity={0.6} />
    <path d={of.lit} fill={BARK.rim} opacity={0.5} />
  </g>
)

// A cada faixa o tronco racha mais: fendas que se abrem de mordida a mordida e sangram.
const rift = (pts: Pt[], w: number, seed: number) => {
  const side = (s: number) => pts.map(([x, y], i): Pt => [x + s * (i === 0 || i === pts.length - 1 ? 0.2 : w * (0.45 + noise(seed + i + s * 9) * 0.8)), y])
  return `${curve(side(-1))}L${curve(side(1).reverse()).slice(1)}Z`
}
const RIFTS: { split: string; weep: Pt[] }[] = [
  [[238, 120], [236, 130], [238, 140], [234, 150], [235, 160], [230, 174]] as Pt[],
  [[262, 46], [257, 55], [256, 64], [250, 73], [248, 84]] as Pt[],
  [[226, 174], [233, 184], [237, 193], [244, 203], [248, 213], [256, 224], [260, 236], [270, 254]] as Pt[],
].map((pts, k) => ({ split: rift(pts, 3.2 + k * 0.7, 12800 + k * 30), weep: pts.slice(1, -1) }))

export function Root({ s, censored }: { s: number; censored: boolean }) {
  return (
    <g>
      <Still name={`nastrond-root${censored ? 'c' : ''}`} box={[0, -4, 680, 284]}>
        <path d={TANGLE} fill="none" stroke="#1B2A22" strokeWidth={1.3} strokeLinecap="round" />
        <Limbs of={BRANCHES} />
        {[OTHER, MAIN].map((t, k) => (
          <g key={k}>
            <path d={t.body} fill="url(#nastrond-bark)" stroke={BARK.deep} strokeWidth={1.4} />
            <path d={t.band(-1, -0.45)} fill="#030504" opacity={0.5} />
            <path d={t.band(0.2, 0.95)} fill={BARK.lit} opacity={0.22} />
            <path d={t.band(0.6, 0.98)} fill={BARK.rim} opacity={0.18} />
            <path d={t.grain(GRAIN)} fill="none" stroke={BARK.deep} strokeWidth={1.1} opacity={0.75} />
            <path d={t.grain(GRAIN)} fill="none" stroke={BARK.lit} strokeWidth={0.6} opacity={0.6} transform="translate(1.2 0.4)" />
            <path d={t.band(0.93, 1)} fill="#D5F0C4" opacity={0.7} />
          </g>
        ))}
        <Limbs of={TOES} />
        <path d={PLATES} fill="#1C2822" stroke="#080D0A" strokeWidth={0.7} />
        <path d={PLATES} fill="none" stroke={BARK.rim} strokeWidth={0.6} strokeDasharray="14 60" opacity={0.6} />
        <path d={CLAWS} fill="#0A0605" stroke="#A9835A" strokeWidth={0.7} />
        <path d={CRACKS} fill="none" stroke={VENOM} strokeWidth={3.4} strokeLinecap="round" opacity={0.16} />
        <g>
          <path d={all('rim')} fill="#060907" stroke="#5E7A60" strokeWidth={0.5} />
          <path d={all('wood')} fill="url(#nastrond-wood)" stroke="#1E1009" strokeWidth={0.6} />
          <path d={all('shade')} fill="#1C0D06" opacity={0.7} />
          <path d={all('fibers')} fill="none" stroke="#3A2012" strokeWidth={0.9} />
          <path d={all('fibers')} fill="none" stroke="#F0CE98" strokeWidth={0.4} transform="translate(-0.6 0)" opacity={0.75} />
          <path d={all('hollow')} fill={censored ? '#170C06' : '#1E0506'} stroke={censored ? '#5A3A20' : '#7A2A1C'} strokeWidth={0.8} />
          <path d={all('gleam')} fill="none" stroke="#FFE2B0" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
          <path d={all('splinters')} fill="#B98C58" stroke="#1A0E08" strokeWidth={0.5} />
          {/* A seiva: sangue, ou âmbar na versão censurada. */}
          <path d={BITES.map((b, k) => oozes(b.weep, 30, 1.7, 12500 + k * 9)).join('')} fill={censored ? '#A66A1E' : BLOOD.body} />
          <path d={BITES.flatMap((b) => b.weep).map(([x, y]) => `M${num(x - 0.5)} ${num(y + 2)}v8`).join('')} stroke={censored ? '#F0C878' : '#E8705A'} strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
        </g>
        {SHELVES.map(([[x, y], k], i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${k} ${Math.abs(k)})`}>
            <path d="M4 0C-4 -4 -12 -2 -15 2C-10 5 -2 5 4 4Z" fill="#8FA07C" stroke="#0E1410" strokeWidth={0.7} />
            <path d="M3 0.4C-4 -3 -11 -1.4 -14 1.6" fill="none" stroke="#E2EFC4" strokeWidth={0.8} />
            <path d="M3 4C-2 5 -9 4.6 -13 2.6" fill="none" stroke="#3A4634" strokeWidth={1.1} />
          </g>
        ))}
        <path d={`${MAIN.body}${TOES.body}${OTHER.body}`} fill="url(#nastrond-root-haze)" />
        <path d={blob([300, 272], 60, 5, 12700, 0.3)} fill="url(#nastrond-fog)" />
      </Still>
      <path d={CRACKS} fill="none" stroke="#C9FFB4" strokeWidth={0.9} strokeLinecap="round" opacity={0.85}>
        {!STILL && <animate attributeName="opacity" values="0.45;0.95;0.45" dur="4.4s" repeatCount="indefinite" />}
      </path>
      {RIFTS.slice(0, Math.min(s, 3)).map(({ split, weep }, k) => (
        <g key={k} className="nastrond-rift">
          <path d={split} fill="#120506" stroke="#9A6A40" strokeWidth={1.2} strokeLinejoin="round" />
          <path d={oozes(weep, 17, 1, 12900 + k * 11)} fill={censored ? '#A66A1E' : BLOOD.body} />
        </g>
      ))}
      <Gallows s={s} censored={censored} />
      <Crow at={[128, 80]} k={0.7} seed={12600} calm />
      <Crow at={[362, 56]} flip k={0.7} seed={12610} calm />
      <Crow at={[420, 62]} k={0.6} seed={12620} calm />
    </g>
  )
}
