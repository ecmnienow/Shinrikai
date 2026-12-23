import { useContext, type ReactNode } from 'react'
import { blob, Censored, noise, num, pt, samples, STILL, type Pt } from '../../battle/art'
import { vars } from '../../monsters/dracolich/wounded'
import { crest, pick, ridge, tufts } from '../graveyard/layout'
import { Still } from '../Still'
import { Crow } from './Birds'
import { Dead, figure, pile, POSES, type Fig, type Harm } from './Corpse'
import { Jotunn, JOTUNN_DEFS } from './Jotunn'
import { backbone, BLOOD, BONE, bundle, danglers, FLESH, longBone, MUD, oozes, scatter, skulls, tube, type Spine } from './layout'
import { FUNGUS_DEFS, Fungi, MAGGOTS, Rats, Scurry } from './Vermin'

/*
 * A margem dos mortos (é o que Náströnd quer dizer), de mais de duas telas de largura: a carcaça de um gigante, com a carne em
 * tiras, e a cabeça dele mais adiante (Jotunn); a despensa de Níðhöggr, o monte dos que ele ainda está sugando (Völuspá 39), e adiante o dos ossos que sobraram;
 * os lobos que "rasgam os homens", na mesma estrofe; os empalados; os recém-chegados, ainda na mortalha; e a níðstöng, a
 * estaca de maldição com a cabeça de um cavalo, que tem no nome o mesmo níð do dragão. Os corvos chegam mais a cada
 * faixa de dano, e os lobos também.
 */
export const BANK_DEFS = (
  <>
    {JOTUNN_DEFS}
    {FUNGUS_DEFS}
    <linearGradient id="nastrond-mud" gradientUnits="userSpaceOnUse" x1="0" y1="282" x2="0" y2="304">
      <stop offset="0" stopColor="#33483A" />
      <stop offset=".3" stopColor={MUD.body} />
      <stop offset="1" stopColor={MUD.deep} />
    </linearGradient>
    <linearGradient id="nastrond-ivory" x1="0" y1="0" x2="1" y2=".6">
      <stop offset="0" stopColor={BONE.rim} />
      <stop offset=".4" stopColor={BONE.body} />
      <stop offset="1" stopColor={BONE.deep} />
    </linearGradient>
    <linearGradient id="nastrond-meat" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#D0604A" />
      <stop offset=".35" stopColor={FLESH.body} />
      <stop offset="1" stopColor={FLESH.deep} />
    </linearGradient>
    <linearGradient id="nastrond-wolf" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#56655A" />
      <stop offset=".3" stopColor="#262E2A" />
      <stop offset="1" stopColor="#0A0D0C" />
    </linearGradient>
    <radialGradient id="nastrond-heap-shade">
      <stop offset="0" stopColor="#020303" stopOpacity={0.85} />
      <stop offset="1" stopColor="#020303" stopOpacity={0} />
    </radialGradient>
  </>
)

export const BANK_WIDTH = 1564
const GROUND = ridge(290, 4, 34, 17000, BANK_WIDTH)
const EDGE = crest(290, 4, 34, 17000, BANK_WIDTH)

// Corpo amortalhado: o linho manchado, as amarras e a cabeça mais estreita à esquerda.
export function Shroud({ at, turn = 0, k = 1 }: { at: Pt; turn?: number; k?: number }) {
  const censored = useContext(Censored)
  return (
    <g transform={`translate(${pt(at)}) rotate(${turn}) scale(${k})`}>
      {/* Cabeça à esquerda, ombros, o vão da cintura, os joelhos e os pés para cima, sob o pano. */}
      <path d="M-24 -1C-27 -4 -26 -9 -21 -9.5C-18 -10 -16 -8 -15 -9C-12 -11 -6 -10 -3 -8.4C0 -7.6 4 -7.8 8 -8.8C12 -9.6 15 -8 17 -7C19 -9 22 -10 23 -7.6C24.4 -4 23.6 0 20 1.2C8 2.4 -10 2.4 -24 -1Z" fill="#8A8670" stroke="#16140F" strokeWidth={0.8} />
      <path d="M-24 -1C-26 -3 -26 -5 -24.6 -7C-18 -4 -8 -3 2 -3.4S18 -3 23.6 -4C24 -1.6 23 0.4 20 1.2C8 2.4 -10 2.4 -24 -1Z" fill="#2A281E" opacity={0.5} />
      <path d="M-15 -8.8V1.6M-6 -9.6V2M4 -7.8V2.1M13 -8.4V1.8" stroke="#2A2620" strokeWidth={1.2} />
      <path d="M-22 -6q4 1 6 -1M-13 -6.4q4 2 6 0M-4 -5.4q4 1.6 7 -0.6M6 -5.8q4 1.4 6 -0.8" fill="none" stroke="#3A362A" strokeWidth={0.6} />
      <path d={blob([-2, -4], 7, 2.6, 70, 0.6)} fill="#4A4A2E" opacity={0.6} />
      {!censored && <path d={blob([15, -3], 4, 2, 74, 0.6)} fill="#5A2A20" opacity={0.55} />}
      <path d="M-23 -8C-19 -9.6 -16 -8.4 -14 -9.4C-8 -10.6 -2 -8 2 -8.2C8 -8.8 13 -9.4 17 -7.4M19 -8.6C21 -9.6 22.6 -8.8 23 -7" fill="none" stroke="#E2DCBC" strokeWidth={0.8} opacity={0.7} />
      <path d="M-24 -1C-10 2 8 2 20 1.2" fill="none" stroke="#050504" strokeWidth={1.4} opacity={0.6} />
    </g>
  )
}

// Carcaça do gigante: as costelas de lá, a espinha meio enterrada e as de cá, com o que resta de carne entre elas.
const GIANT_X = 112
const arc = (x: number, h: number, lean: number, w: number): Spine => [[x, 294, w], [x - 9 + lean, 294 - h * 0.45, w * 0.92], [x - 3 + lean * 1.6, 294 - h * 0.85, w * 0.7], [x + 11 + lean * 1.4, 294 - h, w * 0.42], [x + 22 + lean, 294 - h * 0.93, w * 0.12]]
const FAR_ARCS = bundle([40, 62, 84, 106, 128, 150, 172].map((d, k) => arc(GIANT_X - 88 + d + 9, 52 + Math.sin((k / 6) * Math.PI) * 14, 4, 2.6)), 17100, 0.1, [0])
const NEAR_SPINES = [34, 58, 82, 106, 130, 154].map((d, k) => arc(GIANT_X - 88 + d, 56 + Math.sin((k / 5) * Math.PI) * 18, 0, 3.6))
const NEAR_ARCS = bundle(NEAR_SPINES, 17200, 0.12, [-0.3, 0.2])
// A espinha, meio enterrada.
const CHINE = backbone([[GIANT_X - 74, 292], [GIANT_X - 20, 284], [GIANT_X + 40, 284], [GIANT_X + 92, 292]], 12, 7.6, 2, -1, 0.8)
// Carne que ficou entre duas costelas, presa nas duas, com as fibras na diagonal e a borda de baixo rasgada.
const rib = (k: number, t: number): Pt => {
  const s = NEAR_SPINES[k]
  const i = Math.min(s.length - 2, Math.floor(t * (s.length - 1)))
  const f = t * (s.length - 1) - i
  return [s[i][0] + (s[i + 1][0] - s[i][0]) * f, s[i][1] + (s[i + 1][1] - s[i][1]) * f]
}
const blend = (a: Pt, c: Pt, f: number): Pt => [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f]
const FLESHED: [number, number, number][] = [[0, 0.32, 0.74], [1, 0.12, 0.34], [2, 0.2, 0.8], [3, 0.42, 0.78], [4, 0.16, 0.46]]
const SHEETS = FLESHED.map(([k, t0, t1]) => {
  const up = samples(5).map((u) => rib(k, t0 + (t1 - t0) * u))
  const down = samples(5).map((u) => rib(k + 1, t1 - (t1 - t0) * u))
  // Em cima, um arco que cede; embaixo, tiras de comprimento desigual.
  const hem = samples(9).slice(1, -1).map((u, i) => {
    const [x, y] = blend(down[5], up[0], u)
    return `L${num(x)} ${num(y + (i % 2 ? -2 : 1) * (2 + noise(17400 + k * 20 + i) * 9))}`
  }).join('')
  const sag = blend(up[5], down[0], 0.5)
  return `M${up.map(pt).join('L')}Q${num(sag[0])} ${num(sag[1] + 7)} ${pt(down[0])}L${down.slice(1).map(pt).join('L')}${hem}Z`
})
const FIBERS = FLESHED.map(([k, t0, t1]) => samples(9).map((u) => {
  const t = t0 + (t1 - t0) * u * 0.96
  const [a, c] = [rib(k, t), rib(k + 1, Math.max(0, t - 0.07))]
  return `M${pt(a)}Q${num((a[0] + c[0]) / 2)} ${num((a[1] + c[1]) / 2 + 3)} ${pt(c)}`
}).join('')).join('')

const Giant = ({ gore }: { gore: boolean }) => (
  <g strokeLinejoin="round">
    <path d={FAR_ARCS.body} fill={BONE.dark} stroke="#0B0E09" strokeWidth={0.9} />
    <path d={FAR_ARCS.lit} fill={BONE.body} opacity={0.7} />
    {gore && (
      <>
        <path d={SHEETS.join('')} fill="url(#nastrond-meat)" stroke={FLESH.deep} strokeWidth={0.9} />
        <path d={FIBERS} fill="none" stroke={FLESH.deep} strokeWidth={1.1} opacity={0.7} />
        <path d={FIBERS} fill="none" stroke={FLESH.rim} strokeWidth={0.5} opacity={0.55} transform="translate(-0.8 0)" />
      </>
    )}
    <path d={danglers(samples(8).map((_, i) => rib(i % 6, 0.5 + noise(17600 + i) * 0.34)), 24, 17610, 8)} fill="none" stroke={gore ? '#6A1C18' : '#3A4A38'} strokeWidth={1.3} strokeLinecap="round" />
    <path d={CHINE.spike} fill={BONE.body} stroke="#0B0E09" strokeWidth={0.8} />
    <path d={CHINE.body} fill="url(#nastrond-ivory)" stroke="#0B0E09" strokeWidth={0.9} />
    <path d={CHINE.lit} fill="none" stroke={BONE.rim} strokeWidth={1.1} strokeLinecap="round" opacity={0.8} />
    <path d={NEAR_ARCS.body} fill="url(#nastrond-ivory)" stroke="#0B0E09" strokeWidth={1.1} />
    <path d={NEAR_ARCS.shade} fill={BONE.deep} opacity={0.5} />
    <path d={NEAR_ARCS.lit} fill={BONE.rim} opacity={0.75} />
    <path d={NEAR_ARCS.grain} fill="none" stroke={BONE.dark} strokeWidth={0.6} opacity={0.6} />
    {gore && <path d={oozes(samples(11).map((_, i) => rib(i % 6, 0.3 + noise(17650 + i) * 0.4)), 18, 1.2, 17660)} fill={BLOOD.body} />}
  </g>
)

// A despensa: três fileiras de mortos largados uns sobre os outros, da de trás para a da frente.
const HEAP_X = 452
type Slot = [x: number, y: number, k: number, pose: keyof typeof POSES, harm: Harm]
const LARDER: Slot[][] = [
  [[-30, 262, 1.02, 'heapA', { belly: true }], [0, 253, 1.06, 'heapD', { chest: true, torn: [0] }], [28, 262, 1.02, 'heapB', { bare: [0, 2] }], [4, 266, 1, 'slump', { headless: true, chest: true }]],
  [[-54, 276, 1.1, 'heapB', { torn: [2], belly: true }], [-20, 270, 1.12, 'heapC', { chest: true, bare: [0] }], [14, 272, 1.1, 'supine', { belly: true, bare: [2] }], [46, 275, 1.12, 'heapA', { torn: [1], chest: true }]],
  [[-76, 290, 1.2, 'heapA', { chest: true, torn: [3] }], [-40, 286, 1.22, 'supine', { belly: true, torn: [0] }], [0, 288, 1.24, 'heapB', { chest: true, bare: [0, 2] }], [38, 287, 1.2, 'heapD', { belly: true, headless: true }], [74, 290, 1.18, 'prone', { bare: [0] }]],
]
const LARDER_ROWS: Fig[] = LARDER.map((row, r) => pile(row.map(([x, y, k, pose, harm], i) => figure([HEAP_X + x, y], k, POSES[pose], harm, 1700 + r * 20 + i))))
// Restos sem dono entre eles: nacos, um tórax aberto, mãos.
const LUMPS = [[-48, 268], [-8, 262], [34, 270], [-62, 284], [-18, 281], [22, 282], [60, 284], [-88, 293], [88, 293]].map(([x, y], k) => blob([HEAP_X + x, y], pick(17800 + k, 8, 13), pick(17820 + k, 4.4, 7), 17840 + k * 13, 0.5))
const RIVULETS = [[-70, 292, 34], [-34, 294, 40], [6, 293, 46], [44, 294, 36], [80, 293, 30]].map(([x, y, w], k) => `M${HEAP_X + x - w / 2} ${y}C${HEAP_X + x - w * 0.3} ${y + 5} ${HEAP_X + x - w * 0.4} ${y + 10} ${HEAP_X + x - w * 0.2 - k} 330H${HEAP_X + x + w * 0.3}C${HEAP_X + x + w * 0.2} ${y + 10} ${HEAP_X + x + w * 0.4} ${y + 5} ${HEAP_X + x + w / 2} ${y}Z`).join('')

function Larder() {
  return (
    <g>
      <ellipse cx={HEAP_X} cy={290} rx={128} ry={18} fill="url(#nastrond-heap-shade)" />
      <path d={RIVULETS} fill={BLOOD.dark} opacity={0.85} />
      {LARDER_ROWS.map((f, r) => (
        <g key={r}>
          <path d={LUMPS.slice(r * 3, r * 3 + 3).join('')} fill="url(#nastrond-meat)" stroke={FLESH.deep} strokeWidth={0.9} />
          <Dead f={f} tone="bank" k={1 + r * 0.1} />
          {r < 2 && <ellipse cx={HEAP_X} cy={274 + r * 12} rx={62 + r * 22} ry={9} fill="url(#nastrond-heap-shade)" opacity={0.6} />}
        </g>
      ))}
    </g>
  )
}

const Steam = () => !STILL && [0, 1].map((k) => (
  <ellipse key={k} cx={HEAP_X - 20 + k * 44} cy={262} rx={18} ry={9} fill="url(#nastrond-fog)" opacity={0}>
    <animateTransform attributeName="transform" type="translate" values="0 0;-8 -30" dur="6s" begin={`${-k * 3}s`} repeatCount="indefinite" />
    <animate attributeName="opacity" values="0;0.6;0" dur="6s" begin={`${-k * 3}s`} repeatCount="indefinite" />
  </ellipse>
))

// O monte do que sobra: fileiras de crânios que se cobrem de cima para baixo, com ossos longos enfiados entre elas.
const CAIRN_X = 1064
const cairnTop = (x: number) => 50 * Math.max(0, 1 - Math.abs(x / 96) ** 1.8)
const LEVELS = 5
const CAIRN = Array.from({ length: LEVELS }, (_, r) => {
  const n = 6 + r * 3
  const lift = 1 - r / LEVELS
  const place = (k: number, count: number, seed: number): Pt => {
    const x = ((k + 0.5) / count - 0.5) * (64 + r * 30) + (noise(seed + k) - 0.5) * 4
    return [CAIRN_X + x, 294 - cairnTop(x) * lift + (noise(seed + k + 40) - 0.5) * 4]
  }
  return {
    heads: skulls(Array.from({ length: n }, (_, k): [Pt, number, number] => [place(k, n, 17900 + r * 90), pick(17950 + r * 40 + k, 4, 5) + r * 0.22, (noise(18000 + r * 40 + k) - 0.5) * 90])),
    long: Array.from({ length: n + 3 }, (_, k) => longBone(place(k, n + 3, 18200 + r * 90), pick(18260 + r * 30 + k, 14, 24), noise(18300 + r * 30 + k) * 180, 1.4)).join(''),
  }
})
const CAIRN_BODY = `M${CAIRN_X - 94} 298${samples(14).map((u) => { const x = -92 + u * 184; return `L${num(CAIRN_X + x)} ${num(296 - cairnTop(x) * 0.86)}` }).join('')}L${CAIRN_X + 94} 298Z`
const TINTS = ['#6E7159', BONE.body, '#A3A585', '#B7B997', BONE.lit]
const Cairn = () => (
  <g strokeLinejoin="round">
    <ellipse cx={CAIRN_X} cy={292} rx={116} ry={14} fill="url(#nastrond-heap-shade)" />
    <path d={CAIRN_BODY} fill="#2A2E22" />
    {CAIRN.map(({ heads, long }, r) => (
      <g key={r}>
        <path d={long} fill={TINTS[r]} stroke="#0B0E09" strokeWidth={0.8} />
        <path d={heads.bone} fill={TINTS[r]} stroke="#0B0E09" strokeWidth={0.8} />
        <path d={heads.lit} fill={BONE.rim} opacity={0.6} />
        <path d={heads.dark} fill="#0B0E09" />
      </g>
    ))}
  </g>
)

/*
 * Lobo de perfil para a esquerda, a pata da frente na origem: magro, de costelas marcadas e pelo eriçado, puxando com os
 * dentes. As pernas são tubos com o cotovelo para trás, o joelho para a frente e o jarrete para trás, até os dedos no chão.
 */
const WOLF = 'M-21 -8.8C-19 -11.6 -15 -13.6 -11 -15L-11.4 -21L-7.2 -17.8L-5.4 -21.6L-2.8 -18C2 -20 5 -23.8 10 -25.4C17 -25.8 23 -23 29 -22.6C35 -22.8 42 -22.2 45 -17.4C47 -13.6 45 -9.4 41 -8.6C36 -8.6 33 -11.4 29 -14C22 -15.6 14 -10.8 8 -9.8C3 -9.6 0 -11.6 -3 -11.6C-7 -9 -11 -7.2 -17.8 -5.8Z'
const NEAR_LEGS = bundle([
  [[6, -15, 4], [3.2, -8.4, 2.2], [5, -4.2, 1.4], [3, -1, 1.3], [-1.4, 0.2, 1.1]],
  [[40, -15, 5.4], [35, -9, 3.2], [41.4, -5.4, 1.6], [39, -1, 1.4], [34.6, 0.2, 1.1]],
], 17000, 0.04)
const FAR_LEGS = bundle([
  [[10, -14, 3.4], [11.4, -8, 1.9], [10, -4, 1.2], [9, -0.8, 1.2], [5.4, 0, 1]],
  [[43, -14, 4.4], [40.4, -9, 2.6], [46.6, -5.6, 1.4], [45, -1, 1.2], [41, 0.1, 1]],
], 17010, 0.04)
const BRUSH = tube([[43, -18, 2.4], [49.4, -13.4, 3], [53, -7.4, 2.8], [57, -3.4, 1.6], [61, -2.6, 0.3]], 17020, 0.3)
const CLAWS = [-1.4, 34.6].map((x) => `M${x - 0.6} -0.4l-1.6 1.2M${x + 0.4} 0l-1.2 1.4M${x + 1.6} 0.4l-0.9 1.2`).join('')
const FUR = samples(26).map((t, k) => {
  const [x, y] = [-4 + t * 46, -19.4 - Math.sin(t * Math.PI) * 5]
  return `M${num(x)} ${num(y)}l${num(3 + noise(18500 + k) * 3)} ${num(-2.6 - noise(18530 + k) * 3)}l0.6 ${num(3.4)}Z`
}).join('')
function Wolf({ meat }: { meat: boolean }) {
  return (
    <g strokeLinejoin="round">
      <path d={FUR} fill="#2E3833" />
      <path d={FAR_LEGS.body} fill="#0C100E" stroke="#050706" strokeWidth={0.6} />
      <path d={BRUSH.body} fill="#1C2320" stroke="#050706" strokeWidth={0.8} />
      <path d={BRUSH.band(0.3, 0.9)} fill="#7C9080" opacity={0.5} />
      <path d={NEAR_LEGS.body} fill="#1A211E" stroke="#050706" strokeWidth={0.8} />
      <path d={WOLF} fill="url(#nastrond-wolf)" stroke="#050706" strokeWidth={0.8} />
      <path d={NEAR_LEGS.lit} fill="#8FA594" opacity={0.45} />
      <path d={CLAWS} stroke="#C9CBA4" strokeWidth={0.6} strokeLinecap="round" />
      <path d="M36 -20C33 -16 33 -12 36 -9M8 -20C5 -17 4.6 -13 6.4 -10.6" fill="none" stroke="#050706" strokeWidth={0.8} opacity={0.6} />
      <path d="M12 -20q2 4 0.6 8M16 -20.4q2.4 4.4 1 8.6M20 -20q2.4 4 1.2 8M24 -19.4q2 3.4 1.2 6.6" fill="none" stroke="#050706" strokeWidth={1} opacity={0.7} />
      <path d="M11.4 -20q2 4 0.6 8M15.4 -20.4q2.4 4.4 1 8.6M19.4 -20q2.4 4 1.2 8" fill="none" stroke="#7C9080" strokeWidth={0.5} opacity={0.6} />
      <path d="M-11 -20.4L-7.2 -17.8M-5.2 -21L-2.8 -18C2 -20 5 -23.8 10 -25.4C17 -25.8 23 -23 29 -22.6C35 -22.8 42 -22.2 45 -17.4" fill="none" stroke="#B9D4B4" strokeWidth={0.7} opacity={0.75} />
      <path d="M-18.8 -8.4C-15.4 -9 -12 -9.6 -9.6 -11.4L-12 -7.4Z" fill="#1A0606" />
      <path d="M-17.4 -8.6l0.7 2l0.8 -2.2M-14.6 -9.2l0.7 2l0.8 -2.2" fill="#F0EED2" />
      <path d="M-12.6 -13.4l2.6 -0.6l-1 1.4Z" fill="#D8FFB8" />
      {meat && <path d="M-18.6 -8.4C-20.6 -5 -19.6 -2.6 -22.4 0.6L-20 -0.2L-19.8 3L-17.6 -0.6L-16.4 2C-16.4 -2 -14.6 -4 -13.8 -7Z" fill="url(#nastrond-meat)" stroke={FLESH.deep} strokeWidth={0.7} />}
    </g>
  )
}
const Pack = ({ at: [x, y], k, flip, tag }: { at: Pt; k: number; flip?: boolean; tag: string }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -k : k} ${k})`}>
    <Still name={`nastrond-wolf${tag}`} box={[-28, -34, 94, 42]}><Wolf meat={tag === ''} /></Still>
  </g>
)
// O homem que eles disputam: um puxa por cada ponta.
const PREY = figure([734, 288], 1.24, { spine: 4, head: 20, arms: [[-30, -8], [52, 20]], legs: [[186, 172], [166, 178]] }, { belly: true, chest: true, bare: [2] }, 1811)
const PREY_SHROUD = [734, 292] as Pt
const Tug = ({ d, children }: { d: number; children: ReactNode }) => (
  <g>
    {!STILL && <animateTransform attributeName="transform" type="translate" values={`0 0;${d} -0.4;${d * 0.3} 0;${d * 1.2} -0.8;0 0;0 0`} keyTimes="0;0.12;0.2;0.32;0.46;1" dur="2.6s" repeatCount="indefinite" />}
    {children}
  </g>
)

// Empalados e a níðstöng.
const STAKES = [[880, 216, 1.16], [912, 228, 1.04], [606, 218, 1.14]]
const [PALES, TIPS] = [82, 22].map((len, i) => bundle(STAKES.map(([x, y, k]): Spine => [[x + 0.6, i ? y + 14 * k : y + len, 2.6 * k], [x - 0.6, y + 6 * k, 2.4 * k], [x + 0.2, y - 6 * k, 1.9 * k], [x - 0.2, y - 12 * k, 1.2 * k], [x, y - 17 * k, 0.2]]), 18650, 0.2, [0]))
// Na versão censurada, só crânios enfiados na ponta.
const STAKED = skulls(STAKES.flatMap(([x, y, k], i): [Pt, number, number][] => [[[x, y - 4 * k], 6.4 * k, 10 - i * 9], [[x + 1, y + 10 * k], 5.6 * k, -8 + i * 7]]))
const PIERCED: [Pt, number, keyof typeof POSES, Harm][] = [[[884, 236], 1.16, 'pierced', { belly: true, bare: [0] }], [[908, 246], 1.04, 'heapC', { chest: true, torn: [2] }], [[610, 238], 1.14, 'pierced', { chest: true, headless: true }]]
const PIERCED_ART = pile(PIERCED.map(([at, k, pose, harm], i) => figure(at, k, POSES[pose], harm, 1840 + i)))
const NID_X = 1262
// A cabeça e o couro, com a estaca entrando pela garganta.
const ON_POLE = `translate(${NID_X - 5} 194) rotate(-6) scale(1.02)`
const POLE = tube([[600, 298, 2.6], [597, 272, 2.4], [602, 244, 2.1], [600, 214, 1.8]], 18700, 0.24)
// Cabeça de cavalo degolada, de perfil para a esquerda, com a estaca entrando pela garganta (4, 22): metade da cara sem couro.
const HORSE = 'M2 -1C-3 -1 -8 2 -12 6C-18 11 -24 15 -30 18C-34 20 -37.6 22.6 -37.4 26C-36.6 29.4 -33 29.4 -30 28.4C-25 27 -20 25.4 -15 23.6C-11 27 -5 28.6 0 26.6C5 24.6 8 20 10 15L15 20L13 13L18 15L15.4 8C13 3 8 -1 2 -1Z'
const HORSE_JAW = 'M-13 23.6C-19 28 -25 31.4 -30 33.4C-33 35.2 -32 38.6 -28 38.6C-20 37.6 -11 33.6 -2.6 27.4C-6 27.6 -10.4 26.6 -13 23.6Z'
const HORSE_EARS = 'M1 0C-0.4 -6 1 -11.6 4.6 -14C6.6 -9.4 6.4 -4 5 0.6ZM-3.6 1C-6.4 -4 -6 -9 -3.6 -12C-0.6 -8.4 0.8 -4 0.6 0Z'
// O osso à mostra do focinho até o olho, com a borda do couro repuxada.
const HORSE_BARE = 'M-9 12.6C-13 11.4 -18 14 -23 16.8C-28 19 -34.6 21.4 -35.6 25C-35 27 -32.6 27.4 -30 26.4C-24 25 -19 23.6 -14.6 21.6C-12 20 -8.4 16.6 -9 12.6Z'
const HORSE_TEETH = Array.from({ length: 9 }, (_, k) => `M${num(-33.4 + k * 2.1)} ${num(28.4 - k * 0.72)}l0.5 ${num(3.2 - k * 0.12)}l1.4 -0.5l-0.2 -3.2Z`).join('') + Array.from({ length: 7 }, (_, k) => `M${num(-30.6 + k * 2.2)} ${num(34 - k * 1.05)}l0.3 -2.8l1.4 -0.6l0.4 2.8Z`).join('')
const MANE = Array.from({ length: 12 }, (_, k) => {
  const [x, y] = [1 + k * 1.3, -1.4 + k * k * 0.1]
  return `M${num(x)} ${num(y)}q${num(5 + noise(18750 + k) * 5)} ${num(2 + noise(18760 + k) * 4)} ${num(4 + noise(18770 + k) * 5)} ${num(14 + noise(18780 + k) * 12)}l${num(-3)} ${num(-6)}Z`
}).join('')
const NID = (
  <g transform={`translate(${NID_X - 600} 0)`} strokeLinejoin="round">
    <path d={POLE.body} fill="#3E3424" stroke="#0B0E09" strokeWidth={0.9} />
    <path d={POLE.band(0.3, 0.9)} fill="#A9966A" opacity={0.6} />
    {/* Runas da maldição, cortadas na estaca. */}
    <path d="M597 252l4 -2M599 249v5M597 262l4 2M597 266l4 -2M598 274v6M598 275l3 2l-3 2" stroke="#0B0E09" strokeWidth={0.8} fill="none" />
  </g>
)
// Na versão censurada, o crânio limpo: a órbita alta, o nariz em ponta, o vão entre os incisivos e os molares, a queixada.
const EQUINE = 'M6 -2C0 -4 -7 -1 -12 5C-18 11 -25 16 -33 19.4L-28.6 21C-32 22.4 -36.4 24.4 -38.6 27.4L-36.4 30C-32 28.8 -28 27 -25 25.6L-21.6 22.6C-19.6 22 -18 22.6 -17 24.2L-4 22.4C0 21.4 2.4 18.4 4 15C8 14 12 9 12 4C12 0 9 -2 6 -2Z'
const EQUINE_JAW = 'M-3 22.6C-7 28 -14 31.4 -22 33.4C-28 35 -33.4 36 -34.6 38.4C-31 40.6 -24 39.6 -18 37.4C-8 34.4 5 30.4 9 22C10 18 8.6 13.6 6.4 11.6L3.4 14C4.4 18 2 21 -3 22.6Z'
const MOLARS = Array.from({ length: 6 }, (_, k) => `M${num(-17 + k * 2.3)} ${num(24 - k * 0.32)}l0.2 3.2l1.8 -0.3l-0.1 -3.2ZM${num(-15.6 + k * 2.2)} ${num(31.4 - k * 0.9)}l0 -3l1.7 -0.7l0.2 3Z`).join('')
const INCISORS = 'M-38.4 27.6l-0.8 3.6l2 0.6l0.8 -2.2ZM-36 29.6l-0.4 2.8l1.9 0.2l0.4 -2.8ZM-34.8 37.6l-1.4 -3.4l2 -0.5l1 3ZM-32.4 36.6l-0.6 -3l1.8 -0.4l0.6 2.6Z'
// O couro vazio, atrás da estaca: pende mole do pescoço, aberto na barriga, com as patas penduradas e os cascos.
const HIDE = 'M-6 13C2 9 14 10 20 16C23 26 25 40 24 52C24.6 58 27 64 26.4 74L22.8 86L19 85.6C20 76 19 68 16.6 62C14 60 11.6 62.6 9 60C6 62.6 3 60 0.6 62C-1 70 -1.6 78 -4.6 88L-8.6 87C-7.6 76 -7 66 -7.6 56C-8.6 42 -9 26 -6 13ZM-6.6 20C-12 27 -14.4 36 -13 48L-15.6 60L-11.8 60.6C-10 50 -9.4 42 -6.6 35ZM21 20C27 28 28.4 38 26.8 48L29 62L25 62.4C23.6 52 22.4 44 20.6 36Z'
const SLIT = 'M2 20C-0.6 32 0.6 46 2.6 57L11 57C13.4 45 13.6 31 11 18Z'
const HOOVES = [[20.8, 85.6, -8], [-6.6, 87.4, 10], [-13.6, 60.2, 12], [27, 62, -8]].map(([x, y, lean]) => `M${x - 2.4} ${y}L${x + 2.4} ${y}L${num(x + 3 - lean * 0.2)} ${y + 5.4}L${num(x - 3 - lean * 0.2)} ${y + 5}Z`).join('')
const TAIL = Array.from({ length: 9 }, (_, k) => `M${num(6 + k * 0.7)} 60q${num(-1.4 + k * 0.35)} 12 ${num(-2 + k * 0.5 + (noise(18790 + k) - 0.5) * 3)} ${num(20 + noise(18800 + k) * 7)}`).join('')
function Horse({ gore }: { gore: boolean }) {
  return (
    <g strokeLinejoin="round">
      <g transform={ON_POLE}>
        <path d={TAIL} fill="none" stroke="#14110C" strokeWidth={1.5} strokeLinecap="round" />
        <path d={HIDE} fill="#3A2E23" stroke="#0B0E09" strokeWidth={1} />
        <path d={SLIT} fill={gore ? '#4A1814' : '#241C15'} stroke={gore ? FLESH.lit : '#5A4A36'} strokeWidth={0.9} />
        <path d="M19 18C21 30 21.6 44 20 58M15.4 22C17 34 17 46 15 58M-5.6 18C-6 32 -5 46 -5.6 58M-2.6 24C-3.4 36 -2 48 -2.6 57M-8.6 26C-11 32 -12.4 40 -12 47M23.6 27C25.4 34 25.6 41 25 47" fill="none" stroke="#8E7A58" strokeWidth={0.8} opacity={0.5} />
        <path d={HOOVES} fill="#1A1712" stroke="#0B0E09" strokeWidth={0.7} />
      </g>
      {NID}
      <g transform={ON_POLE}>
        <path d={MANE} fill="#12100C" stroke="#4A4234" strokeWidth={0.4} />
        {gore ? (
          <>
            <path d={HORSE_EARS} fill="#3E3024" stroke="#0B0E09" strokeWidth={0.9} />
            <path d={HORSE_JAW} fill="#5A2A20" stroke="#0B0E09" strokeWidth={0.9} />
            <path d={HORSE} fill="#4E3D2E" stroke="#0B0E09" strokeWidth={1} />
            <path d="M10 15C8 20 5 24.6 0 26.6C-5 28.6 -11 27 -15 23.6C-8 24 -2 20 2 14C5 9 8 6 15.4 8L18 15L13 13L15 20Z" fill="#0B0705" opacity={0.5} />
            <path d={HORSE_BARE} fill="url(#nastrond-ivory)" stroke="#6E2018" strokeWidth={1} />
            <path d="M-33.4 22.6C-31.4 21.4 -28.6 21.6 -27 22.8C-29 24.4 -32 24.8 -33.4 22.6ZM-24 20.6C-20 18.4 -16 17.4 -12 17" fill="#14100A" stroke="#4C4E3C" strokeWidth={0.6} />
            <path d={HORSE_TEETH} fill="#E9E2C0" stroke="#0B0E09" strokeWidth={0.5} />
            <path d="M-10.4 8.6C-8.6 6 -4.4 5.8 -2.6 8.4C-4.4 11 -8.6 11.4 -10.4 8.6Z" fill="#0B0705" stroke="#0B0E09" strokeWidth={0.8} />
            <path d="M-8.6 9.4C-7 10.4 -5 10.2 -3.6 9" fill="none" stroke="#C9BF9C" strokeWidth={0.9} />
            <path d="M-11.6 6.4C-9 3.4 -4.6 3 -1.6 5.6M-1 -0.4C-7 2 -12 7 -20 12.4M4 16C1 21 -4 24 -9 24" fill="none" stroke="#A28A66" strokeWidth={0.8} opacity={0.75} />
            <path d="M10 15L15 20L13 13L18 15L15.4 8C12 9 10 11.4 10 15Z" fill="url(#nastrond-meat)" stroke={FLESH.deep} strokeWidth={0.7} />
            <path d={oozes([[-28, 29], [-18, 25], [-6, 28], [3, 26], [13, 18]], 20, 1.2, 18800)} fill={BLOOD.body} />
          </>
        ) : (
          <>
            <path d={EQUINE_JAW} fill="url(#nastrond-ivory)" stroke="#0B0E09" strokeWidth={1} />
            <path d={EQUINE} fill="url(#nastrond-ivory)" stroke="#0B0E09" strokeWidth={1.1} />
            <path d={MOLARS + INCISORS} fill={BONE.lit} stroke="#0B0E09" strokeWidth={0.5} />
            <ellipse cx={-4.6} cy={7.6} rx={5} ry={4.4} fill="#0B0E09" stroke={BONE.lit} strokeWidth={0.9} />
            <path d="M0.4 9.6C4 10.4 8 9 11.6 5.4M-9.6 11C-15 14.4 -20 17 -26 19M-8 16.4C-12 18.6 -16 19.6 -20 20.4" fill="none" stroke={BONE.dark} strokeWidth={1.1} />
            <path d="M5 -1.4C-1 -2.6 -7 0 -11.4 5.4C-17 11 -23.6 15.6 -30.6 18.6" fill="none" stroke={BONE.rim} strokeWidth={1.1} opacity={0.8} />
            <path d="M12 4C12 9 8 14 4 15C2.4 18.4 0 21.4 -4 22.4C0 17 3 11 4 4ZM9 22C5 30.4 -8 34.4 -18 37.4C-8 32 2 28 5 20Z" fill="#0B0E09" opacity={0.35} />
          </>
        )}
      </g>
    </g>
  )
}

const SHROUDS: [Pt, number, number][] = [[[252, 292], -4, 1.2], [[306, 294], 5, 1.05], [[652, 294], 3, 1.12], [[968, 293], -5, 1.1], [[1180, 293], 4, 1.18], [[1320, 294], -3, 1]]
const LOST = pile([figure([284, 290], 1.16, POSES.kneel, { torn: [0] }, 1861), figure([1206, 288], 1.16, POSES.slump, { belly: true, bare: [0] }, 1862), figure([348, 292], 1.12, POSES.prone, { torn: [2] }, 1863)])
// Corvos na margem: poleiro, espelhado (olhando para a direita) e faixa em que chegam.
const PERCHES: [Pt, boolean, number][] = [
  [[104, 220], false, 0], [[452, 240], true, 0], [[246, 281], false, 0], [[880, 218], true, 0], [[1060, 248], false, 0], [[314, 284], true, 1], [[606, 200], true, 1], [[420, 252], false, 1],
  [[1310, 284], true, 1], [[70, 238], true, 2], [[338, 285], false, 2], [[486, 262], true, 2], [[1100, 262], true, 2], [[1262, 190], false, 2], [[150, 232], false, 3], [[968, 282], true, 3], [[1016, 270], false, 3], [[396, 276], false, 3],
]
const POOLS = [[1452, 297, 84], [180, 296, 46], [452, 297, 96], [734, 296, 60], [896, 297, 44], [1206, 296, 36], [1262, 297, 30]].map(([x, y, w], k) => blob([x, y], w, 4.6, 18900 + k * 13, 0.4)).join('')

const POOL_SHINE = [[1452, 298, 84], [180, 296, 46], [452, 298, 96], [734, 296, 60], [896, 297, 44], [1206, 296, 36], [1262, 297, 30]].map(([x, y, w]) => `M${num(x - w * 0.7)} ${y - 2}h${num(w * 0.3)}M${num(x - w * 0.2)} ${y - 3}h${num(w * 0.4)}M${num(x + w * 0.4)} ${y - 1.4}h${num(w * 0.24)}`).join('')

export function Bank({ s, censored }: { s: number; censored: boolean }) {
  const gore = !censored
  const tag = censored ? 'c' : ''
  return (
    <g>
      <Still name={`nastrond-bank-${tag}`} box={[0, 166, BANK_WIDTH, 164]}>
        <path d={GROUND} fill="url(#nastrond-mud)" />
        <path d={EDGE} fill="none" stroke={MUD.rim} strokeWidth={1.1} opacity={0.8} />
        <path d={tufts(8, BANK_WIDTH - 8, 291, 70, 12, 19000)} fill="none" stroke="#0A0F0C" strokeWidth={0.9} strokeLinecap="round" />
        <path d={scatter([10, 295], [BANK_WIDTH - 10, 296], 90, 19100, 8).map(([x, y], k) => `M${num(x)} ${num(y)}h${num(3 + noise(k + 19300) * 7)}`).join('')} stroke={MUD.lit} strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
        {gore && (
          <>
            <path d={POOLS} fill={BLOOD.dark} opacity={0.9} />
            <path d={POOL_SHINE} stroke="#E07A66" strokeWidth={0.9} strokeLinecap="round" opacity={0.5} />
          </>
        )}
        <Fungi gore={gore} />
        <Giant gore={gore} />
        {SHROUDS.map(([at, turn, k], i) => <Shroud key={i} at={at} turn={turn} k={k} />)}
        {gore && <Dead f={LOST} tone="bank" k={1.14} />}
        {gore ? <Larder /> : <g transform={`translate(${HEAP_X - CAIRN_X} 0)`}><Cairn /></g>}
        {gore && <path d={MAGGOTS} fill="#EDE3BE" stroke="#5A4A2E" strokeWidth={0.4} />}
        <Rats />
        <Horse gore={gore} />
        {!gore && <Shroud at={PREY_SHROUD} k={1.3} />}
      </Still>
      {gore && <Steam />}
      <Jotunn at={[1452, 291]} gore={gore} />
      <Scurry gore={gore} />
      {gore && <Tug d={1.4}><Still name="nastrond-prey" box={[680, 250, 110, 52]}><Dead f={PREY} tone="bank" k={1.24} /></Still></Tug>}
      <Tug d={2.6}><Pack at={[790, 293]} k={1.12} tag={tag} /></Tug>
      {s >= 1 && <g className="nastrond-come" style={vars({ '--from': '-720px' })}><Tug d={-2.4}><Pack at={[688, 294]} k={1.06} flip tag={tag} /></Tug></g>}
      <Still name={`nastrond-stakes-${tag}`} box={[556, 180, 620, 120]}>
        <path d={PALES.body} fill="#3E3426" stroke="#0B0E09" strokeWidth={0.9} />
        <path d={PALES.lit} fill="#A08E68" opacity={0.6} />
        {gore && <Dead f={PIERCED_ART} tone="bank" k={1.12} />}
        {/* A ponta que sai pelo peito. */}
        <path d={TIPS.body} fill={gore ? '#3A2A1E' : '#5A4C36'} stroke="#0B0E09" strokeWidth={0.8} />
        <path d={TIPS.lit} fill="#A9926A" opacity={0.6} />
        {gore && <path d={oozes(STAKES.flatMap(([x, y, k]): Pt[] => [[x - 0.8, y - 9 * k], [x + 1.4, y - 5 * k], [x - 1.6, y - 1 * k], [x + 0.4, y + 3 * k]]), 13, 1, 18660)} fill={BLOOD.body} />}
        {!gore && (
          <g strokeLinejoin="round">
            <path d={STAKED.bone} fill={BONE.lit} stroke="#0B0E09" strokeWidth={0.9} />
            <path d={STAKED.lit} fill={BONE.rim} opacity={0.7} />
            <path d={STAKED.dark} fill="#0B0E09" />
          </g>
        )}
        <Cairn />
      </Still>
      {s >= 2 && <g className="nastrond-come" style={vars({ '--from': '720px' })}><Pack at={[1140, 294]} k={1.04} tag={tag} /></g>}
      {s >= 3 && <g className="nastrond-come" style={vars({ '--from': '720px' })}><Pack at={[540, 295]} k={1.08} tag={tag} /></g>}
      {PERCHES.filter(([, , from]) => from <= s).map(([at, flip, from], k) => (
        <g key={k} className={from > 0 ? 'nastrond-land' : undefined}><Crow at={at} flip={flip} k={0.85} seed={k * 7 + 4800} calm={k % 2 === 1} /></g>
      ))}
    </g>
  )
}
