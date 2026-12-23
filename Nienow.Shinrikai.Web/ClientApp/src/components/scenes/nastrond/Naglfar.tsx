import { add, noise, num, polar, pt, samples, STILL, type Pt } from '../../battle/art'
import { pick, poly } from '../graveyard/layout'
import { Still } from '../Still'
import { Crow } from './Birds'
import { Dead, POSES, troop } from './Corpse'
import { bundle, curve, danglers, FLESH, longBone, scatter, skulls, tube, VENOM, VENOM_LIT, type Spine } from './layout'

/*
 * Naglfar, o navio que levará os mortos no Ragnarök, feito com as unhas deles (Gylfaginning 51; Völuspá 50), ainda no
 * estaleiro da praia: por isso se enterra um morto de unhas cortadas. O casco é de tábuas cobertas de unhas, em fileiras; no
 * meio falta tabuado e aparecem as cavernas, que são costelas. O mastro é uma espinha, a vela, peles costuradas, e ao pé
 * dele uns mortos arrancam as unhas de outros para o monte.
 */
const NAIL = { ink: '#0B1410', dark: '#26382E', body: '#5F7560', lit: '#B2C79C', rim: '#E9F7CC' }
export const SHIP_DEFS = (
  <>
    <linearGradient id="nastrond-hull" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#CFCBA2" />
      <stop offset=".45" stopColor="#7E8464" />
      <stop offset="1" stopColor="#1E2A21" />
    </linearGradient>
    <linearGradient id="nastrond-sail" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#C09A74" />
      <stop offset=".5" stopColor="#8A5E48" />
      <stop offset="1" stopColor="#4A2A24" />
    </linearGradient>
    <linearGradient id="nastrond-sail-linen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#A9AF90" />
      <stop offset=".5" stopColor="#6E7A62" />
      <stop offset="1" stopColor="#38463A" />
    </linearGradient>
  </>
)

const [STERN, STEM, KEEL] = [28, 250, 266]
// Borda e quilha em x: a borda sobe nas duas pontas, a quilha também, só no fim.
const u = (x: number) => (x - STERN) / (STEM - STERN)
const rail = (x: number) => 232 - 38 * Math.abs(u(x) - 0.52) ** 2.1 * 3.6
const keel = (x: number) => KEEL - 60 * Math.max(0, Math.abs(u(x) - 0.5) - 0.3) ** 1.6 * 5
const across = (v: number) => samples(16).map((t): Pt => {
  const x = STERN + t * (STEM - STERN)
  return [x, rail(x) + (keel(x) - rail(x)) * v]
})
const STRAKES = 7
const HULL = `${curve(across(0))}L${curve(across(1).reverse()).slice(1)}Z`
const SEAMS = samples(STRAKES).slice(1, -1).map((v) => curve(across(v))).join('')
// O vão sem tabuado: borda quebrada, por onde se veem as cavernas.
const GAP: Pt[] = [[126, 236], [139, 238], [137, 244], [150, 243], [153, 238], [178, 236], [182, 241], [196, 240], [190, 247], [195, 252], [182, 253], [178, 259], [160, 257], [152, 262], [141, 257], [130, 258], [134, 250], [122, 247]]
const inside = ([x, y]: Pt) => x > 122 && x < 196 && y > 236 && y < 260 && y > 236 + Math.abs(x - 158) * 0.08
// Unhas: placas de ponta redonda, com a meia-lua clara na raiz, em fileiras que se cobrem da proa para a popa.
const ROWS = 11
const NAILS = Array.from({ length: ROWS }, (_, row) => Array.from({ length: 34 }, (_, k): [Pt, number] => {
  const x = STEM - 9 - ((k + (row % 2) * 0.5) / 34) * (STEM - STERN - 14)
  return [[x, rail(x) + 3 + (keel(x) - rail(x) - 4) * ((row + 0.3) / ROWS)], noise(row * 60 + k + 13400)]
})).flat().filter(([p]) => !inside(p))
const nail = ([[x, y], r]: [Pt, number]) => {
  const [w, h] = [7.4 + r * 2.4, 2.5 + r * 0.8]
  return `M${num(x + w * 0.4)} ${num(y - h)}C${num(x - w * 0.3)} ${num(y - h * 1.1)} ${num(x - w * 0.62)} ${num(y - h * 0.6)} ${num(x - w * 0.62)} ${num(y + r * 0.6)}C${num(x - w * 0.62)} ${num(y + h * 0.7)} ${num(x - w * 0.3)} ${num(y + h * 1.1)} ${num(x + w * 0.4)} ${num(y + h)}Z`
}
const lunula = ([[x, y], r]: [Pt, number]) => `M${num(x + 1.8)} ${num(y - 1.7 - r * 0.4)}q-2.6 ${num(1.7 + r * 0.4)} 0 ${num(3.4 + r * 0.8)}Z`
const FRESH = NAILS.filter(([, r]) => r > 0.72)

// Cavernas: costelas de gigante que sobem da quilha, à vista no vão e acima da borda onde ela ainda não chegou.
const FRAMES: Spine[] = [130, 146, 162, 178, 194].map((x, k): Spine => [[x + 3, 264, 2.8], [x - 3, 250, 2.6], [x - 5, 236, 2.3], [x - 2 + k * 0.4, 222, 1.8], [x + 4, 213 - (k % 2) * 4, 0.7]])
const RIBS = bundle(FRAMES, 13800, 0.1, [0])

// Proa e popa: garras enroladas, também cobertas de unha.
const PROW = tube([[240, 214, 9], [252, 196, 7.4], [262, 176, 6], [262, 158, 4.8], [250, 148, 3.6], [240, 153, 2.4], [242, 161, 1]], 13900, 0.06)
const POOP = tube([[38, 214, 8], [26, 198, 6.4], [18, 180, 5], [20, 164, 3.8], [30, 158, 2.4], [35, 164, 1]], 13920, 0.06)
const CURLS = PROW.body + POOP.body
const RINGS = [PROW, POOP].map((t) => {
  const [a, b] = [t.rail(-0.9), t.rail(0.9)]
  return a.slice(0, -2).flatMap((p, i) => [0, 0.33, 0.66].map((f) => `M${pt([p[0] + (a[i + 1][0] - p[0]) * f, p[1] + (a[i + 1][1] - p[1]) * f])}L${pt([b[i][0] + (b[i + 1][0] - b[i][0]) * f, b[i][1] + (b[i + 1][1] - b[i][1]) * f])}`)).join('')
}).join('')

// Mastro de vértebras, a verga (um fêmur) e a vela de peles costuradas, rasgada.
const MAST = Array.from({ length: 17 }, (_, k) => `M${num(100 - 3 + k * 0.05)} ${num(230 - k * 6.4)}q3 1.6 6 0l-0.6 -5.2q-2.4 -1.4 -4.8 0ZM${num(97 + k * 0.05)} ${num(228 - k * 6.4)}l-3.4 -1.4l3.2 -1.6ZM${num(103 + k * 0.05)} ${num(228 - k * 6.4)}l3.4 -1.4l-3.2 -1.6Z`).join('')
const YARD = longBone([102, 134], 104, -4, 2.2)
const SAIL = 'M54 139C52 156 57 170 52 190L60 184L63 198L71 188L78 206L86 190L95 200L101 187L110 210L117 191L126 199L131 184L141 194L146 178L151 186C146 168 150 150 149 132C118 139 84 141 54 139Z'
const HOLES = 'M72 160q6 -5 11 1q-2 9 -8 8q-5 -3 -3 -9ZM118 152q8 -3 10 4q-4 8 -9 5q-4 -4 -1 -9ZM132 170q4 -4 7 1q-1 7 -5 6q-4 -2 -2 -7Z'
const PATCHES = 'M54 162C74 158 88 164 102 160S136 158 149 162M78 139C76 152 82 160 78 176S82 190 80 200M110 138C114 150 108 162 112 178S108 190 110 200M134 136C132 148 138 156 134 168'
const STAYS = 'M102 122L30 170M102 122L258 160M102 128L60 214M104 128L196 216M102 122L230 206'
// Rostos que ficaram nas peles da vela, murchos e repuxados: lugar, giro, os vãos e os vincos.
const FACES: [Pt, number, string, string][] = [
  [[66, 150], -8, 'M-4.6 -1.6C-4 -3 -2.4 -2.6 -2 -1C-2.2 1 -3.4 1.8 -4 0.8C-4.6 0 -4.8 -0.8 -4.6 -1.6ZM1.6 -0.4C2.4 -1.4 4 -1 4.4 0.4C4 2.2 2.6 2.8 1.8 1.6ZM-2 6.4C-1 5.2 1.6 5.6 2.4 7C2.6 9.4 0.4 10.6 -1.2 9.6C-2.2 8.8 -2.4 7.4 -2 6.4Z', 'M-6.4 -5C-7 0 -6 5 -3.4 10M6 -4C7 1 5.6 6 3.6 10.4M-4 2.4C-4.4 4.4 -3.8 6 -3 7.4M4.4 3C5 5 4.6 7 3.6 8.6'],
  [[96, 172], 10, 'M-4.4 -1.4L-1.4 -0.6L-2 0.4L-4.2 -0.4ZM1.4 -1.6C2.6 -3 4.6 -2 4.6 0C4.4 2.6 2.4 3 1.6 1.4ZM-2.6 7.4C-1 6.4 1 7.8 2.8 6.6L2.6 7.8C1 9 -1 7.8 -2.4 8.6Z', 'M-5 -2.4l0.6 3M-3.6 -2l0.6 3M-2.2 -1.8l0.4 2.6M-6 -6C-7.4 0 -6.4 6 -2 11M6 -6C7 2 5 8 1 11.4M-2 5.8v3.4M-0.4 6v3.2M1.2 5.8v3.4'],
  [[124, 177], -5, 'M-4.2 -2C-3 -3 -1.6 -2 -1.8 -0.2C-1.8 2.4 -2.8 4.6 -3.6 4.6C-4.4 3 -4.8 -0.6 -4.2 -2ZM1.8 -1.4C2.8 -2.4 4 -1.6 4 0C4 2 3.4 3.6 2.8 3.6C2 2.6 1.6 0 1.8 -1.4ZM-1.4 7C-0.6 6 1 6.2 1.4 7.4C1.8 10 1 13 0 13.2C-1.2 13 -2 9.4 -1.4 7Z', 'M-6 -5C-7 1 -6 7 -2.6 13M5.6 -5C6.8 1 5.4 8 2.4 13M-0.4 1.4L-0.9 4L0.7 4.2'],
]

const SHORES: Spine[] = [[[60, 238, 2.2], [48, 274, 2.6]], [[100, 250, 2.2], [92, 276, 2.6]], [[196, 252, 2.2], [208, 276, 2.6]], [[232, 236, 2.2], [246, 274, 2.6]]]
const PROPS = bundle(SHORES, 14000, 0.1)

// O monte de unhas cortadas, ainda por pregar.
const HEAP = `${curve([[176, 278], [196, 268], [214, 258], [230, 256], [246, 263], [262, 271], [284, 278]])}Z`
const LOOSE = Array.from({ length: 90 }, (_, k) => {
  const [a, b] = [noise(k + 14100), noise(k + 14300)]
  const x = 182 + a * 96
  const top = 278 - 22 * Math.max(0, 1 - ((x - 230) / 52) ** 2)
  const p: Pt = [x, top + (278 - top) * b]
  const d = noise(k + 14500) * 360
  return `M${pt(p)}L${pt(add(p, polar(3.6, d)))}Q${pt(add(p, polar(4.6, d + 24)))} ${pt(add(p, polar(3.4, d + 48)))}Z`
})

const CREW = troop([
  [[164, 274], 0.86, POSES.slump, { torn: [1], belly: true }, 1401],
  [[152, 272], 0.92, POSES.kneel, { chest: true }, 1402],
  [[276, 273], 0.88, POSES.grope, { bare: [0] }, 1403],
  [[298, 275], 0.84, POSES.heapB, { torn: [0], belly: true }, 1404],
])
const OARSMEN = troop([58, 78, 210, 226].map((x, k) => [[x, rail(x) + 5], 0.72, [POSES.wade, POSES.grope, POSES.slump, POSES.wade][k], { chest: k % 2 === 0 }, 1410 + k, false]))
// Escudos partidos na borda e caveiras penduradas nos estais.
const SHIELDS: [number, number][] = [[50, 0.9], [68, 1], [86, 0.95], [108, 0.9], [206, 1], [222, 0.9]]
const CHARMS = skulls([[[142, 172], 3, 10], [[180, 200], 3, -8], [[66, 146], 0, 0], [[212, 142], 2.8, 12], [[56, 152], 2.8, -14]].filter(([, r]) => r as number > 0) as [Pt, number, number][])

// "Naglfar se solta" (Völuspá 50): conforme o dragão cai, as lanternas da borda se acendem e, no fim, saem os remos.
const LAMPS = [40, 72, 104, 136, 168, 200, 232].map((x): Pt => [x, rail(x) - 9])
const LIT = [2, 3, 5, 6, 7]
const OARS = [60, 82, 104, 206, 226].map((x): Spine => [[x, rail(x) + 9, 1.2], [x - 12, 254, 1.2], [x - 22, 270, 1.4], [x - 29, 282, 3.4], [x - 32, 287, 1.6]])
const OAR_ART = bundle(OARS, 14800, 0.04)

export function Naglfar({ s, censored }: { s: number; censored: boolean }) {
  return (
    <g strokeLinejoin="round">
      <Still name={`nastrond-ship${censored ? 'c' : ''}`} box={[0, 110, 340, 176]}>
        <path d={STAYS} fill="none" stroke={NAIL.ink} strokeWidth={0.9} opacity={0.8} />
        <path d={CHARMS.bone} fill={NAIL.lit} stroke={NAIL.ink} strokeWidth={0.6} />
        <path d={CHARMS.dark} fill={NAIL.ink} />
        <path d={MAST} fill={NAIL.lit} stroke={NAIL.ink} strokeWidth={0.7} />
        <path d={SAIL} fill={`url(#nastrond-sail${censored ? '-linen' : ''})`} stroke={NAIL.ink} strokeWidth={1.1} />
        <path d="M54 139C52 156 57 170 52 190L60 184C62 168 58 152 62 140ZM92 141C88 160 94 176 86 190L95 200C98 180 94 160 100 141ZM126 139C124 154 130 170 126 199L131 184C136 168 130 154 134 137Z" fill="#1E100C" opacity={0.28} />
        <path d={PATCHES} fill="none" stroke="#2A1610" strokeWidth={0.9} opacity={0.8} />
        <path d={PATCHES} fill="none" stroke="#E6CDA0" strokeWidth={3} strokeDasharray="0.6 3.4" opacity={0.6} />
        <path d={HOLES} fill="#2B4A3C" stroke={NAIL.ink} strokeWidth={0.7} />
        {!censored && FACES.map(([at, turn, eyes, creases], k) => (
          <g key={k} transform={`translate(${pt(at)}) rotate(${turn}) scale(1.1 1.35)`}>
            <path d={creases} fill="none" stroke="#3E2018" strokeWidth={0.55} opacity={0.6} />
            <path d={eyes} fill="#1A0A08" stroke="#4A241A" strokeWidth={0.6} opacity={0.88} />
          </g>
        ))}
        {!censored && <path d="M53 180L52 190L60 184L63 198L71 188L78 206L86 190L95 200L101 187L110 210L117 191L126 199L131 184L141 194L146 178L151 186L150 176" fill="none" stroke={FLESH.lit} strokeWidth={1.1} opacity={0.75} />}
        <path d={YARD} fill={NAIL.lit} stroke={NAIL.ink} strokeWidth={0.8} />
        <path d={danglers(scatter([56, 138], [148, 132], 9, 14600, 3), 12, 14610, 4)} fill="none" stroke={NAIL.ink} strokeWidth={0.7} />
        <Dead f={OARSMEN[Number(censored)]} tone="haze" k={0.72} />
        <path d={PROPS.body} fill={NAIL.dark} stroke={NAIL.ink} strokeWidth={0.8} />
        <path d={PROPS.lit} fill={NAIL.lit} opacity={0.5} />
        <path d={CURLS} fill="url(#nastrond-hull)" stroke={NAIL.ink} strokeWidth={1.2} />
        <path d={RINGS} fill="none" stroke={NAIL.ink} strokeWidth={0.8} opacity={0.65} />
        <path d={PROW.band(0.5, 0.95) + POOP.band(0.5, 0.95)} fill={NAIL.rim} opacity={0.6} />
        <path d={HULL} fill="url(#nastrond-hull)" stroke={NAIL.ink} strokeWidth={1.4} />
        <path d={NAILS.map(nail).join('')} fill="url(#nastrond-hull)" stroke={NAIL.ink} strokeWidth={0.6} />
        <path d={FRESH.map(nail).join('')} fill="#EDE6BE" opacity={0.4} />
        <path d={NAILS.map(lunula).join('')} fill="#F2EFD0" opacity={0.55} />
        <path d={NAILS.map(([[x, y], r]) => `M${num(x - 3.6 - r)} ${num(y - 1.4)}q2 -1 4.6 -0.9`).join('')} fill="none" stroke="#FBF8DC" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
        <path d={SEAMS} fill="none" stroke={NAIL.ink} strokeWidth={1} opacity={0.7} />
        <path d={poly(GAP)} fill="#050A08" stroke={NAIL.lit} strokeWidth={0.7} />
        <path d={RIBS.body} fill={NAIL.body} stroke={NAIL.ink} strokeWidth={0.8} />
        <path d={RIBS.lit} fill={NAIL.rim} opacity={0.75} />
        <path d={curve(across(0))} fill="none" stroke={NAIL.ink} strokeWidth={4} />
        <path d={curve(across(0))} fill="none" stroke={NAIL.lit} strokeWidth={2.2} />
        {SHIELDS.map(([x, k], i) => (
          <g key={i} transform={`translate(${x} ${num(rail(x) + 4)}) scale(${k})`}>
            <circle r={7.6} fill={i % 2 ? '#3E2320' : '#33473A'} stroke={NAIL.ink} strokeWidth={1} />
            <path d="M-7 -2A7.6 7.6 0 0 1 3 -7M-6 5L5 -5M-3 7L7 -2" fill="none" stroke={NAIL.lit} strokeWidth={0.8} opacity={0.6} />
            <circle r={2.2} fill={NAIL.lit} stroke={NAIL.ink} strokeWidth={0.7} />
          </g>
        ))}
        <path d={HEAP} fill="#33463A" stroke={NAIL.ink} strokeWidth={1} />
        <path d={LOOSE.filter((_, k) => k % 2).join('')} fill={NAIL.body} stroke={NAIL.ink} strokeWidth={0.4} />
        <path d={LOOSE.filter((_, k) => k % 2 === 0).join('')} fill={NAIL.rim} stroke={NAIL.ink} strokeWidth={0.4} />
        <Dead f={CREW[Number(censored)]} tone="haze" k={0.86} />
      </Still>
      {s >= 3 && (
        <g className="nastrond-rift">
          <path d={OAR_ART.body} fill="#3E4A3A" stroke={NAIL.ink} strokeWidth={0.8} />
          <path d={OAR_ART.lit} fill={NAIL.lit} opacity={0.6} />
        </g>
      )}
      {LAMPS.slice(0, LIT[s]).map(([x, y], k) => (
        <g key={k} className={k < LIT[0] ? undefined : 'nastrond-rift'} transform={`translate(${x} ${num(y)})`}>
          <circle r={13} fill="url(#nastrond-door-glow)">
            {!STILL && <animate attributeName="opacity" values="0.7;1;0.6;0.9;0.7" dur={`${1.4 + (k % 3) * 0.3}s`} repeatCount="indefinite" />}
          </circle>
          <path d="M0 9V3M-2.4 3H2.4L1.8 -1H-1.8Z" fill={NAIL.dark} stroke={NAIL.ink} strokeWidth={0.8} />
          <path d="M-1.7 -1C-3 -4 -0.6 -5 0 -8.4C0.8 -5.4 3 -4 1.7 -1Z" fill={VENOM_LIT} stroke={VENOM} strokeWidth={0.6} />
        </g>
      ))}
      <Crow at={[70, 131]} k={0.66} seed={14700} calm />
      <Crow at={[250, 147]} flip k={0.6} seed={14710} calm />
      <Crow at={[pick(14720, 128, 134), 127]} k={0.6} seed={14720} calm />
    </g>
  )
}
