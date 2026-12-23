import { useContext, type CSSProperties, type ReactNode } from 'react'
import { add, at, DefsScope, num, polar, pt, samples, scoped, useDef, type Pt } from '../../battle/art'
import { COLLAR, SLEEVE, SLEEVE_BACK, SLEEVE_TORN, TORSO, UNDER_COLLAR } from '../YukiOnna'
import { drape, fold, frays, gather, licoris, maple, ribbon, spiderlet, stream, veins, webFan, type Folds } from './cloth'
import { EDGE, GOLD, KIMONO, line, mix, MOONLIGHT, pick, poly, RED } from './look'

/*
 * O kimono: furisode negro-violeta de seda adamascada (asanoha tom sobre tom), tingido de carmim na barra e nas pontas das
 * mangas, com a cena da lenda bordada: a teia que se arma nos cantos, a água da cachoeira, as folhas de bordo que ela
 * leva, a higanbana da margem e a aranha pendurada no fio. O lado direito fecha por cima, como se vestem os mortos.
 * Cada ponto perdido (hits) abre um rasgo a mais; o ouro do bordado se apaga com a faixa s.
 */
const GILT = '#E3B54A'
const DYE = '#A3183A'
const LEAF = { crimson: '#B3202E', ember: '#D9572B', ochre: '#C98B2E' }

// ---- Contornos -------------------------------------------------------------------------------------------------------
const SKIRT = 'M328 190C322 206 310 222 294 236C306 244 324 248 344 248C368 249 392 246 412 238C424 233 432 226 436 220C424 210 410 200 397 188Z'
const HEM: Pt[][] = [
  [[294, 236], [306, 244], [324, 248], [344, 248]],
  [[344, 248], [368, 249], [392, 246], [412, 238]],
  [[412, 238], [424, 233], [432, 226], [436, 220]],
]
const along = (curves: Pt[][]) => (u: number) => {
  const k = Math.min(curves.length - 1, Math.floor(u * curves.length))
  return at(curves[k], u * curves.length - k)
}
const waist = (u: number): Pt => [328 + u * 69, 190 - u * 2]

// Na isca a barra arrasta no chão, em ondas de altura desigual, e marca o quadril antes de cair.
const LURE_HEM: Pt[] = [[298, 299], [312, 302.4], [326, 299.6], [342, 303], [360, 300], [376, 303.4], [392, 300.4], [410, 303.6], [428, 300.6], [446, 303.2], [462, 300], [475, 300.6]]
const LURE_SIDE = 'M328 190C321 200 316 212 316 226C315.6 250 310 276 298 299'
export const LURE_SKIRT = `${LURE_SIDE}${LURE_HEM.slice(1).map((p, k) => `Q${pt(add(LURE_HEM[k], [7, 1.6]))} ${pt(p)}`).join('')}C462 292 448 280 438 264C426 246 416 234 412 222C407 206 401 196 397 188Z`
const lureHem = (u: number) => mix([298, 300], [474, 301], u)

// ---- Dobras ----------------------------------------------------------------------------------------------------------
const SKIRT_FOLDS = drape(waist, along(HEM), [0.05, 0.15, 0.24, 0.36, 0.47, 0.57, 0.68, 0.79, 0.89, 0.96], 6.4, 11)
const LURE_FOLDS = drape(waist, lureHem, [0.05, 0.14, 0.22, 0.33, 0.43, 0.54, 0.65, 0.75, 0.85, 0.94], 11, 31)
// Pregas curtas que o obi aperta na cintura e não chegam à barra.
const TUCKS = gather([0.1, 0.2, 0.31, 0.42, 0.52, 0.62, 0.73, 0.84, 0.93].map((u, k) => {
  const [x, y] = waist(u)
  return fold([[x, y], [x - 1.4 + u * 3, y + 6], [x - 3 + u * 6, y + 12], [x - 4 + u * 9, y + pick(k + 60, 14, 24)]], 1.7, false)
}))
// Tensão do pano no tronco: sobe do obi para os ombros e para a gola.
const CHEST_FOLDS = gather([
  fold([[333, 170], [327, 158], [325, 146], [331, 131]], 3, false),
  fold([[341, 170], [335, 160], [331, 148], [338, 128]], 2.2, false),
  fold([[350, 170], [345, 163], [340, 154], [340, 142]], 1.8, false),
  fold([[389, 168], [396, 156], [398, 146], [392, 132]], 3.2, false),
  fold([[381, 170], [389, 160], [392, 150], [387, 137]], 2, false),
  fold([[372, 171], [381, 165], [386, 157], [387, 149]], 1.6, false),
  fold([[330, 137], [337, 134], [343, 128], [345, 120]], 1.6, false),
  fold([[392, 134], [385, 130], [376, 126], [370, 121]], 1.6, false),
])
const SLEEVE_TOP: Pt[] = [[331, 128], [307.6, 128], [281.9, 132], [254.9, 137]]
const SLEEVE_LOW: Pt[][] = [[[331, 170], [328.7, 182], [322.8, 192], [315.8, 200]], [[315.8, 200], [301.8, 214], [285.4, 225], [269, 224]], [[269, 224], [257.3, 223], [251.4, 216], [249.1, 206]]]
const SLEEVE_FOLDS = gather([
  drape((u) => at(SLEEVE_TOP, u), along(SLEEVE_LOW), [0.1, 0.22, 0.34, 0.47, 0.6, 0.72, 0.84, 0.94], 6, 71),
  // O pano repuxa do ombro para o cotovelo, onde o braço o sustenta.
  fold([[329, 134], [314, 137], [296, 141], [276, 143]], 1.8, false),
  fold([[328, 142], [312, 148], [294, 151], [272, 149]], 2.2, false),
])
const BACK_TOP: Pt[] = [[386, 130], [398, 134], [407, 148], [411, 164]]
const BACK_LOW: Pt[] = [[388, 210], [391, 230], [398, 238], [410, 238]]
const BACK_FOLDS = gather([
  drape((u) => at(BACK_TOP, u), (u) => at(BACK_LOW, u), [0.12, 0.36, 0.6, 0.86], 4.6, 91),
  fold([[411, 164], [416, 184], [421, 202], [423, 220]], 3),
])

function Drapery({ folds, depth = 1 }: { folds: Folds; depth?: number }) {
  return (
    <g>
      <path d={folds.dark} fill="#07040F" opacity={0.42 * depth} />
      <path d={folds.lit} fill="#A98BE0" opacity={0.2 * depth} />
      <path d={folds.crease} fill="none" stroke="#07040F" strokeWidth={0.5} opacity={0.5 * depth} />
    </g>
  )
}

// ---- Adamascado ------------------------------------------------------------------------------------------------------
// Asanoha (folha de cânhamo), a estrela de seis pontas em losangos, num ladrilho de 12 por 20,8.
const [TW, TH] = [12, 20.8]
const ASANOHA = [[0, 0], [TW, 0], [TW / 2, TH / 2], [0, TH], [TW, TH]].map(([cx, cy]) => Array.from({ length: 6 }, (_, k) => {
  const [a, b] = [polar(TW * 0.58, k * 60 + 30), polar(TW, k * 60)]
  return `M${num(cx)} ${num(cy)}l${num(a[0])} ${num(a[1])}M${num(cx)} ${num(cy)}l${num(b[0] / 2)} ${num(b[1] / 2)}M${num(cx + a[0])} ${num(cy + a[1])}L${num(cx + b[0] / 2)} ${num(cy + b[1] / 2)}`
}).join('')).join('')

export function RobeDefs({ s }: { s: number }) {
  const def = scoped(useContext(DefsScope))
  return (
    <>
      <pattern id={def.id('joro-weave')} width={TW} height={TH} patternUnits="userSpaceOnUse" patternTransform="rotate(8) scale(.8)">
        <path d={ASANOHA} fill="none" stroke="#C9B2F2" strokeWidth={0.4} />
      </pattern>
      {([['skirt', 206, 248], ['lure', 236, 302], ['sleeve', 176, 226], ['back', 196, 238]] as const).map(([name, y1, y2]) => (
        <linearGradient key={name} id={def.id(`joro-dye-${name}`)} gradientUnits="userSpaceOnUse" x1="0" y1={y1} x2="0" y2={y2}>
          <stop offset="0" stopColor={DYE} stopOpacity={0} />
          <stop offset=".5" stopColor={DYE} stopOpacity={0.3} />
          <stop offset="1" stopColor={DYE} stopOpacity={0.78} />
        </linearGradient>
      ))}
      <linearGradient id={def.id('joro-falls-light')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#B9A6F0" stopOpacity={0.4} />
        <stop offset=".42" stopColor="#B9A6F0" stopOpacity={0} />
        <stop offset=".72" stopColor="#000000" stopOpacity={0.12} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.46} />
      </linearGradient>
      <linearGradient id={def.id('joro-hang')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#B9A6F0" stopOpacity={0.34} />
        <stop offset=".34" stopColor="#B9A6F0" stopOpacity={0} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.4} />
      </linearGradient>
      <radialGradient id={def.id('joro-swell')} cx=".42" cy=".3" r=".7">
        <stop offset="0" stopColor="#C3ACF2" stopOpacity={0.26} />
        <stop offset=".6" stopColor="#C3ACF2" stopOpacity={0.03} />
        <stop offset=".82" stopColor="#05030B" stopOpacity={0.05} />
        <stop offset="1" stopColor="#05030B" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('joro-eri')} gradientUnits="userSpaceOnUse" x1="340" y1="130" x2="384" y2="152">
        <stop offset="0" stopColor="#D8324C" />
        <stop offset=".5" stopColor={RED} />
        <stop offset="1" stopColor="#6E0A1E" />
      </linearGradient>
      <clipPath id={def.id('joro-skirt-clip')}><path d={SKIRT} /></clipPath>
      <clipPath id={def.id('joro-lure-clip')}><path d={LURE_SKIRT} /></clipPath>
      <clipPath id={def.id('joro-back-clip')}><path d={SLEEVE_BACK} /></clipPath>
      <clipPath id={def.id('joro-sleeve-cut')}><path d={s < 2 ? SLEEVE : SLEEVE_TORN} /></clipPath>
    </>
  )
}

// ---- Bordado ---------------------------------------------------------------------------------------------------------
const Lily = ({ at: [x, y], r, seed, turn = 0 }: { at: Pt; r: number; seed: number; turn?: number }) => {
  const { petals, stamens, anthers } = licoris(r, seed)
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} strokeLinecap="round">
      <path d={stamens} fill="none" stroke={GILT} strokeWidth={0.3} />
      <path d={petals} fill="#D3263F" stroke="#F2A08A" strokeWidth={0.16} />
      <path d={anthers} stroke="#F6D88A" strokeWidth={0.6} />
      <circle r={r * 0.09} fill="#7E9A5A" />
    </g>
  )
}
const LEAVES = { 3: maple(3), 4: maple(4), 5: maple(5), 6: maple(6), 7: maple(7), 9: maple(9) }
const RIBS = { 3: veins(3), 4: veins(4), 5: veins(5), 6: veins(6), 7: veins(7), 9: veins(9) }
type Leaf = [x: number, y: number, r: keyof typeof LEAVES, turn: number, tone: keyof typeof LEAF]
const Leaves = ({ list }: { list: Leaf[] }) => (
  <g>
    {list.map(([x, y, r, turn, tone]) => (
      <g key={`${x} ${y}`} transform={`translate(${x} ${y}) rotate(${turn})`}>
        <path d={LEAVES[r]} fill={LEAF[tone]} stroke={GILT} strokeWidth={0.28} strokeLinejoin="round" />
        <path d={RIBS[r]} fill="none" stroke="#F3CF7C" strokeWidth={0.22} opacity={0.8} />
      </g>
    ))}
  </g>
)
const SPIDER = spiderlet(6)
const Hanging = ({ from: [x, y], len, size = 1 }: { from: Pt; len: number; size?: number }) => (
  <g>
    <path d={`M${x} ${y}V${y + len}`} stroke={GILT} strokeWidth={0.35} />
    <g transform={`translate(${x} ${y + len + 4 * size}) scale(${size})`}>
      <path d={SPIDER.legs} fill="none" stroke={GILT} strokeWidth={0.55} strokeLinejoin="round" />
      <path d={SPIDER.body} fill={GILT} />
      <path d="M-1.4 -3.4Q0 -2.8 1.4 -3.4M-1.7 -2Q0 -1.4 1.7 -2M-1.4 -0.7Q0 -0.1 1.4 -0.7" fill="none" stroke="#5B1424" strokeWidth={0.5} />
    </g>
  </g>
)
// Fio de bordado largo por baixo do fino: a seda dourada faz relevo.
const Gilt = ({ d, width = 0.45 }: { d: string; width?: number }) => (
  <g fill="none" strokeLinecap="round">
    <path d={d} stroke="#3A2208" strokeWidth={width * 2} opacity={0.45} transform="translate(-.4 .5)" />
    <path d={d} stroke={GILT} strokeWidth={width} />
  </g>
)
const Water = ({ d }: { d: string }) => (
  <g fill="none" strokeLinecap="round">
    <path d={d} stroke="#7E9BD0" strokeWidth={0.9} opacity={0.35} />
    <path d={d} stroke="#D9E6F6" strokeWidth={0.35} opacity={0.75} />
  </g>
)

const SKIRT_WEB = webFan([297, 238], 50, -84, -4, 6, 6, 7)
const SKIRT_WATER = stream([[306, 236], [322, 231], [338, 236], [356, 229], [374, 235], [392, 226], [410, 229], [434, 217]], 5, 1.7)
const SKIRT_LEAVES: Leaf[] = [[345, 228, 5, 24, 'crimson'], [362, 233, 4, -40, 'ochre'], [332, 217, 4, 70, 'ember'], [379, 224, 5, -12, 'ember'], [354, 212, 3, 130, 'crimson'], [390, 209, 3, 50, 'ochre'], [368, 203, 3, -70, 'crimson']]
const LURE_WEB = webFan([298, 302], 92, -86, -6, 8, 9, 17)
const LURE_WATER = stream([[300, 288], [322, 282], [344, 291], [366, 281], [388, 289], [412, 279], [438, 288], [474, 283]], 7, 2.3)
const LURE_LEAVES: Leaf[] = [[336, 262, 7, 20, 'crimson'], [356, 278, 6, -36, 'ember'], [372, 262, 5, 80, 'ochre'], [330, 236, 5, -64, 'ember'], [384, 281, 7, 12, 'crimson'], [348, 246, 4, 140, 'ochre'], [390, 240, 5, -20, 'crimson'], [366, 226, 4, 44, 'ember'], [340, 212, 4, 100, 'crimson'], [404, 226, 3, -90, 'ochre'], [380, 210, 3, 30, 'ember'], [322, 290, 5, 60, 'ochre']]
const LURE_LILIES: [Pt, number, number][] = [[[432, 258], 13, 3], [[448, 272], 11, 5], [[416, 268], 11, 8], [[404, 252], 9, 12]]
const STEMS = 'M432 260C431 274 434 288 432 302M448 274C447 284 450 294 449 302M416 270C417 282 414 292 415 302M404 254C405 270 402 288 404 302'
const SLEEVE_WEB = webFan([331, 127], 58, 98, 172, 7, 7, 23)
const SLEEVE_WATER = stream([[247, 196], [260, 191], [274, 198], [288, 189], [302, 195], [330, 180]], 5, 1.7)
const SLEEVE_LEAVES: Leaf[] = [[268, 176, 5, 30, 'crimson'], [284, 170, 4, -50, 'ochre'], [262, 158, 4, 80, 'ember'], [297, 181, 5, 10, 'ember'], [278, 154, 3, 140, 'crimson'], [312, 188, 3, -30, 'ochre'], [292, 203, 4, 60, 'crimson']]
const BACK_WEB = webFan([387, 129], 40, 24, 96, 5, 5, 29)
const BACK_LEAVES: Leaf[] = [[402, 178, 4, -20, 'crimson'], [410, 196, 5, 50, 'ember'], [396, 198, 3, 110, 'ochre'], [414, 212, 4, -70, 'crimson']]
const CHEST_LEAVES: Leaf[] = [[391, 158, 4, 16, 'crimson'], [384, 164, 3, -60, 'ochre'], [329, 158, 4, 40, 'ember'], [335, 148, 3, -30, 'crimson'], [326, 145, 3, 90, 'ochre']]

// Mon da casa: a teia dentro do anel, tingida em branco.
const Crest = ({ at: [x, y], r }: { at: Pt; r: number }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke="#EFE6D2" strokeWidth={0.4}>
    <circle r={r} />
    <path d={Array.from({ length: 6 }, (_, k) => `M0 0L${pt(polar(r * 0.9, k * 60))}`).join('') + [0.35, 0.6, 0.85].map((f) => poly(Array.from({ length: 6 }, (_, k) => polar(r * f, k * 60)))).join('')} />
  </g>
)

// ---- Rasgos ----------------------------------------------------------------------------------------------------------
type Rip = { hits: number; from: Pt; to: Pt; open: number }
const RIPS: Record<'skirt' | 'torso' | 'sleeve' | 'back', Rip[]> = {
  skirt: [{ hits: 3, from: [318, 226], to: [330, 210], open: 2.6 }, { hits: 5, from: [398, 236], to: [390, 216], open: 3 }, { hits: 8, from: [352, 244], to: [348, 222], open: 3.4 }, { hits: 10, from: [416, 230], to: [408, 212], open: 2.8 }],
  torso: [{ hits: 4, from: [392, 162], to: [385, 148], open: 1.9 }, { hits: 7, from: [327, 162], to: [336, 151], open: 2.2 }, { hits: 9, from: [394, 146], to: [386, 139], open: 1.7 }],
  sleeve: [{ hits: 2, from: [262, 172], to: [274, 163], open: 2.2 }, { hits: 5, from: [296, 196], to: [303, 176], open: 3.2 }, { hits: 7, from: [264, 206], to: [270, 188], open: 3 }, { hits: 9, from: [312, 162], to: [322, 148], open: 2.6 }, { hits: 11, from: [283, 184], to: [288, 164], open: 2.8 }],
  back: [{ hits: 6, from: [416, 206], to: [408, 190], open: 2.4 }, { hits: 10, from: [399, 224], to: [401, 206], open: 2.4 }],
}
// Fenda: duas bordas desfiadas em volta do vermelho do forro, a de baixo com a luz do corte e os fios puxados.
const rip = ({ from, to, open }: Rip, seed: number) => {
  const deg = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
  const edge = (side: number) => samples(8).map((u, k): Pt => add(mix(from, to, u), polar(side * open * Math.sin(Math.PI * u) * pick(seed + k + (side > 0 ? 20 : 0), 0.6, 1.15), deg + 90)))
  const [a, b] = [edge(1), edge(-1)]
  return { hole: poly([...a, ...b.slice().reverse()]), lip: line(a), far: line(b), threads: frays([a[2], a[4], a[5], b[3]], open * 2.1, seed) }
}
function Rips({ part, hits }: { part: keyof typeof RIPS; hits: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {RIPS[part].filter((r) => r.hits <= hits).map((r, k) => {
        const { hole, lip, far, threads } = rip(r, r.hits * 7 + k)
        return (
          <g key={r.hits}>
            <path d={hole} fill="#4A0A18" />
            <path d={hole} fill="#12060C" opacity={0.5} transform="translate(-.6 -.5)" />
            <path d={far} stroke="#05030A" strokeWidth={0.7} />
            <path d={lip} stroke="#9C86CC" strokeWidth={0.6} />
            <path d={threads} stroke="#8D78B8" strokeWidth={0.28} />
          </g>
        )
      })}
    </g>
  )
}

/** Uma peça do kimono: seda, adamascado, tintura, bordado, dobras por cima do bordado e a luz. */
function Cloth({ d, clip, s, dye, light, folds, children }: { d: string; clip: string; s: number; dye?: string; light: string; folds: Folds; children?: ReactNode }) {
  const def = useDef()
  return (
    <g>
      <path d={d} fill={KIMONO[s]} stroke={EDGE} strokeWidth={0.8} />
      <g clipPath={def.url(clip)}>
        <path d={d} fill={def.url('joro-weave')} opacity={0.13} />
        {dye && <path d={d} fill={def.url(dye)} opacity={1 - s * 0.17} />}
        <g opacity={0.4 + 0.6 * GOLD[s]}>{children}</g>
        <Drapery folds={folds} />
        <path d={d} fill={def.url(light)} />
      </g>
    </g>
  )
}

/** Retalho solto da mesma seda: a aba da gola e o punho da isca. */
export function Silk({ d, s, light }: { d: string; s: number; light: string }) {
  const def = useDef()
  return (
    <g>
      <path d={d} fill={KIMONO[s]} stroke={EDGE} strokeWidth={0.6} />
      <path d={d} fill={def.url('joro-weave')} opacity={0.13} />
      <path d={d} fill={def.url(light)} />
    </g>
  )
}

/** Barra acolchoada (fuki) sobre a curva c: o rolo de seda vermelha com volume e o fio de ouro que a prende. */
const padded = (curves: Pt[][], w: number) => ({
  roll: curves.map((c) => ribbon(c, () => w)).join(''),
  lit: curves.map((c) => ribbon(c, () => w * 0.28, () => -w * 0.4)).join(''),
  shade: curves.map((c) => ribbon(c, () => w * 0.3, () => w * 0.66)).join(''),
  thread: curves.map((c) => line(samples(12).map((t) => add(at(c, t), [0, -w - 1.6])))).join(''),
})
function Fuki({ roll, lit, shade, thread, s }: ReturnType<typeof padded> & { s: number }) {
  return (
    <g>
      <path d={roll} fill="#B4163A" />
      <path d={shade} fill="#3E0412" opacity={0.7} />
      <path d={lit} fill="#F0708A" opacity={0.75} />
      <path d={thread} fill="none" stroke={GILT} strokeWidth={0.7} opacity={GOLD[s]} />
      <path d={thread} fill="none" stroke={GILT} strokeWidth={0.35} opacity={GOLD[s] * 0.7} transform="translate(0 -1.6)" />
    </g>
  )
}
const SKIRT_FUKI = padded(HEM, 1.9)
const LURE_FUKI = padded(LURE_HEM.slice(1).map((p, k): Pt[] => [LURE_HEM[k], add(LURE_HEM[k], [4.6, 1.1]), add(p, [-9, 0.6]), p]), 1.9)
// Forro vermelho e o branco do nagajuban, que aparecem por baixo da barra erguida pelo corpo de aranha.
const UNDERSKIRT = 'M300 240C312 248 326 253 344 253.4C368 254 390 251 410 243C420 239 428 233 433 226L430 222C410 240 380 247 344 247C326 247 312 243 300 240Z'

/** Saia da aranha: curta, aberta sobre a carapaça. */
export function Skirt({ s, hits }: { s: number; hits: number }) {
  return (
    <g>
      <path d={UNDERSKIRT} fill="#E9DFD6" />
      <path d={UNDERSKIRT} fill="#5A3048" opacity={0.42} transform="translate(0 -1.6)" />
      <Cloth d={SKIRT} clip="joro-skirt-clip" s={s} dye="joro-dye-skirt" light="joro-falls-light" folds={SKIRT_FOLDS}>
        <Water d={SKIRT_WATER} />
        <Gilt d={SKIRT_WEB} />
        <Leaves list={SKIRT_LEAVES} />
        <Lily at={[412, 222]} r={9} seed={3} turn={14} />
        <Lily at={[398, 230]} r={7.5} seed={9} turn={4} />
        <Hanging from={[346, 190]} len={14} size={0.8} />
      </Cloth>
      <Drapery folds={TUCKS} depth={1.2} />
      <path d="M397 188C410 200 424 210 436 220" fill="none" stroke={MOONLIGHT} strokeWidth={0.9} strokeLinecap="round" opacity={0.55} />
      <Fuki {...SKIRT_FUKI} s={s} />
      <Rips part="skirt" hits={hits} />
      {s >= 2 && <path d={HEM.map((c, k) => [0.2, 0.5, 0.8].map((t, n) => `M${pt(add(at(c, t), [0, 1]))}l${num(pick(k * 9 + n, -1.6, 1.6))} ${num(pick(k * 9 + n + 5, 3, 7))}`).join('')).join('')} stroke="#B4163A" strokeWidth={0.5} strokeLinecap="round" />}
    </g>
  )
}

// Okumi: o painel que fecha por cima, com a beirada do forro virada à mostra do obi à barra.
const OKUMI: Pt[] = [[372, 190], [374, 228], [380, 264], [387, 302]]
const OKUMI_LINING = ribbon(OKUMI, (t) => 0.9 + 1.9 * t)
const OKUMI_SHADE = ribbon(OKUMI, (t) => 2 + 3.4 * t, (t) => -(2.6 + 4 * t))
const HIP_LIGHT = 'M325.6 196C320.6 204 318.2 214 318 224'

/** Saia da isca: até o chão, com a cena inteira bordada. Também é ela que cai em fumaça na revelação. */
export function LureSkirt({ s }: { s: number }) {
  return (
    <g>
      <Cloth d={LURE_SKIRT} clip="joro-lure-clip" s={s} dye="joro-dye-lure" light="joro-falls-light" folds={LURE_FOLDS}>
        <Water d={LURE_WATER} />
        <Gilt d={LURE_WEB} width={0.5} />
        <path d={STEMS} fill="none" stroke="#6F8A4E" strokeWidth={0.9} />
        {LURE_LILIES.map(([p, r, seed]) => <Lily key={seed} at={p} r={r} seed={seed} />)}
        <Leaves list={LURE_LEAVES} />
        <Hanging from={[352, 190]} len={34} size={1.15} />
      </Cloth>
      <Drapery folds={TUCKS} depth={1.2} />
      <path d={OKUMI_SHADE} fill="#05030A" opacity={0.42} />
      <path d={OKUMI_LINING} fill="#C01C3E" />
      <path d={line(samples(12).map((t) => add(at(OKUMI, t), [-2 - 2.4 * t, 0])))} fill="none" stroke={GILT} strokeWidth={0.6} opacity={GOLD[s]} />
      {/* A seda esticada no quadril pega o clarão da queda de um lado e a lua do outro, logo abaixo do obi. */}
      <path d={HIP_LIGHT} fill="none" stroke="#C9B6F4" strokeWidth={1.4} strokeLinecap="round" opacity={0.45} />
      <path d="M397 188C401 196 407 206 412 222C416 234 426 246 438 264C448 280 462 292 475 300.6" fill="none" stroke={MOONLIGHT} strokeWidth={0.9} strokeLinecap="round" opacity={0.5} />
      <Fuki {...LURE_FUKI} s={s} />
    </g>
  )
}

/** Pano do tronco; closed inclui o volume do peito sob a seda, o mon e as golas são de quem fecha o kimono. */
export function Bodice({ s, hits, closed }: { s: number; hits: number; closed: boolean }) {
  const def = useDef()
  return (
    <g>
      <Cloth d={TORSO} clip="joro-torso-clip" s={s} light="joro-falls-light" folds={CHEST_FOLDS}>
        <Leaves list={CHEST_LEAVES} />
      </Cloth>
      {closed && (
        <g clipPath={def.url('joro-torso-clip')}>
          <ellipse cx="342" cy="151" rx="18" ry="18" fill={def.url('joro-swell')} />
          <ellipse cx="380" cy="151" rx="17" ry="18" fill={def.url('joro-swell')} />
          <Crest at={[385, 143]} r={4.2} />
          <Rips part="torso" hits={hits} />
        </g>
      )}
      <path d="M369 119C380 121 390 126 395 133C400.4 143 401 157 397.6 172" fill="none" stroke={MOONLIGHT} strokeWidth={0.8} strokeLinecap="round" opacity={0.5} />
    </g>
  )
}

const COLLAR_LINE: Pt[] = [[347, 117.5], [354.5, 133], [364, 151], [376, 171]]
const UNDER_LINE: Pt[] = [[365, 117.4], [361.6, 126], [358.4, 133], [355.6, 139]]
// Shippō (os sete tesouros), círculos entrelaçados, na gola: um arco de cada lado a cada passo.
const SHIPPO = samples(13).map((u) => {
  const [x, y] = at(COLLAR_LINE, 0.03 + u * 0.94)
  return `M${num(x - 2.6)} ${num(y)}Q${num(x)} ${num(y - 2.8)} ${num(x + 2.6)} ${num(y)}Q${num(x)} ${num(y + 2.8)} ${num(x - 2.6)} ${num(y)}`
}).join('')

/** Golas fechadas: a de baixo cor de creme bordada, o debrum dourado e a vermelha por cima, com a sombra que ela faz. */
export function Collars({ s }: { s: number }) {
  const def = useDef()
  return (
    <g>
      <path d={UNDER_COLLAR} fill="#F6EAC6" stroke={EDGE} strokeWidth={0.5} />
      <path d={ribbon(UNDER_LINE, () => 0.9, () => -1.6)} fill="#A98A6A" opacity={0.5} />
      <path d={ribbon(UNDER_LINE, () => 0.5, () => 2)} fill="#C8243F" />
      <path d={samples(6).map((u) => { const [x, y] = at(UNDER_LINE, 0.1 + u * 0.75); return `M${num(x - 1.2)} ${num(y)}l1.2 -1.1l1.2 1.1l-1.2 1.1Z` }).join('')} fill={GILT} opacity={0.55 * GOLD[s] + 0.2} />
      <path d={ribbon(COLLAR_LINE, () => 5.4, () => -1.6)} fill="#05030A" opacity={0.35} clipPath={def.url('joro-torso-clip')} />
      <path d={ribbon(COLLAR_LINE, () => 5)} fill="#E9C978" opacity={0.35 + 0.65 * GOLD[s]} />
      <path d={COLLAR} fill={def.url('joro-eri')} stroke="#4C0614" strokeWidth={0.5} />
      <path d={SHIPPO} fill="none" stroke="#F0A25A" strokeWidth={0.3} opacity={0.6 * GOLD[s] + 0.15} />
      <path d={ribbon(COLLAR_LINE, () => 0.35, () => 2.4)} fill="#F7A6B0" opacity={0.6} />
      <path d={ribbon(COLLAR_LINE, () => 0.8, () => -2.6)} fill="#3E0412" opacity={0.6} />
    </g>
  )
}

const CUFF: Pt[] = [[254.9, 137], [253, 143.5], [251.6, 150], [250.3, 157]]
const SLEEVE_HEM: Pt[][] = [[[249.1, 200], [252.6, 216], [259.6, 222], [269, 224]], [[269, 224], [285.4, 225], [301.8, 214], [315.8, 200]]]
const SLEEVE_ROLL = padded(SLEEVE_HEM, 1.5)
// Bordas do rasgo de baixo (SLEEVE_TORN), de onde pendem os fios.
const SLEEVE_FRAYS = frays([[257, 220], [260.8, 221], [266.6, 212.6], [269, 216], [272.5, 222], [299.4, 211], [302, 214], [305.3, 217.6], [309, 211]], 6, 41)

/** Manga do braço que chama; vai por cima da mão, dentro do .joro-arm. */
export function NearSleeve({ s, hits }: { s: number; hits: number }) {
  const def = useDef()
  return (
    <g>
      <Cloth d={s < 2 ? SLEEVE : SLEEVE_TORN} clip="joro-sleeve-cut" s={s} dye="joro-dye-sleeve" light="joro-hang" folds={SLEEVE_FOLDS}>
        <Water d={SLEEVE_WATER} />
        <Gilt d={SLEEVE_WEB} />
        <Leaves list={SLEEVE_LEAVES} />
        <Lily at={[279, 212]} r={10} seed={13} turn={-6} />
        <Lily at={[262, 209]} r={7} seed={17} turn={-14} />
        <Lily at={[299, 206]} r={7.4} seed={21} turn={10} />
        <Hanging from={[310, 128]} len={36} size={0.8} />
      </Cloth>
      <g clipPath={def.url('joro-sleeve-cut')}><Fuki {...SLEEVE_ROLL} s={s} /></g>
      {/* Boca da manga: o forro, o branco do juban por dentro e a sombra em volta do pulso. */}
      <path d={ribbon(CUFF, () => 2.4, () => 1.2)} fill="#F1E7DE" />
      <path d={ribbon(CUFF, () => 1.6, () => -0.6)} fill="#C01C3E" />
      <path d={ribbon(CUFF, () => 0.5, () => -1.6)} fill="#F0708A" opacity={0.7} />
      <path d={line(samples(10).map((t) => add(at(SLEEVE_TOP, t), [0, 0.5])))} fill="none" stroke={MOONLIGHT} strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
      <Rips part="sleeve" hits={hits} />
      {s >= 2 && <path d={SLEEVE_FRAYS} fill="none" stroke="#B4163A" strokeWidth={0.35} strokeLinecap="round" />}
    </g>
  )
}

const BACK_MOUTH: Pt[] = [[389, 216], [392, 230], [400, 237], [409.6, 236.4]]
/** Manga de lá, pendendo atrás da cintura. */
export function FarSleeve({ s, hits }: { s: number; hits: number }) {
  return (
    <g>
      <Cloth d={SLEEVE_BACK} clip="joro-back-clip" s={s} dye="joro-dye-back" light="joro-hang" folds={BACK_FOLDS}>
        <Gilt d={BACK_WEB} />
        <Leaves list={BACK_LEAVES} />
        <Lily at={[407, 226]} r={7} seed={33} turn={8} />
      </Cloth>
      <path d={ribbon(BACK_MOUTH, () => 1.4)} fill="#C01C3E" />
      <path d={ribbon(BACK_MOUTH, () => 0.4, () => -1)} fill="#F0708A" opacity={0.7} />
      <path d="M398 132.6C407 144 409 154 411 162C415 180 421 200 425 218" fill="none" stroke={MOONLIGHT} strokeWidth={0.9} strokeLinecap="round" opacity={0.55} />
      <Rips part="back" hits={hits} />
    </g>
  )
}

// Tira da ponta da manga que o golpe de 50% levou: serpenteia no chão, com a barra acolchoada de um lado e a seda esfiapada
// do outro.
const STRIP: Pt[] = [[-24, 1.4], [-9, -5], [6, 6.4], [25, -0.6]]
const STRIP_EDGE = samples(14).map((t) => add(at(STRIP, t), [0, -3]))
export const Scrap = ({ at: [x, y] }: { at: Pt }) => (
  <g className="joro-pin" transform={`translate(${x} ${y})`} style={{ '--from-x': '-52px', '--from-y': '-90px' } as CSSProperties}>
    <path d={ribbon(STRIP, () => 2.6, () => 1.6)} fill="#04050A" opacity={0.45} />
    <path d={frays(STRIP_EDGE, -2.2, 67)} fill="none" stroke="#6E5AA6" strokeWidth={0.35} strokeLinecap="round" />
    <path d={ribbon(STRIP, (t) => 1.9 + 0.5 * Math.sin(t * 9), () => -1.2)} fill="#35235C" stroke={EDGE} strokeWidth={0.3} />
    <path d={ribbon(STRIP, () => 0.4, () => -1.6)} fill="#7A62B8" opacity={0.6} />
    <path d={ribbon(STRIP, () => 0.95, () => 1.3)} fill="#B4163A" />
    <path d={ribbon(STRIP, () => 0.25, () => 0.9)} fill="#F0708A" opacity={0.8} />
    <path d={line(samples(12).map((t) => add(at(STRIP, t), [0, -0.4])))} fill="none" stroke={GILT} strokeWidth={0.35} opacity={0.8} />
  </g>
)
