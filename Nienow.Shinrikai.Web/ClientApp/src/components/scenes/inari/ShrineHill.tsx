import { add, at, noise, num, polar, pt, samples, useDef, type Pt } from '../../battle/art'
import { pick, tufts } from '../graveyard/layout'
import { DAWN } from './layout'
import { Growth } from './ShrineKit'
import { bush, leaf, mix, MOONLIT, STONE, sugi, type Mass } from './ShrineShapes'

/*
 * Morro de Inari: três planos de cedros, o de trás lavado pela névoa, o bambuzal na encosta da esquerda e as moitas que
 * apertam o caminho dos torii. À esquerda, atrás da criatura, tudo fica em tons próximos, para o pelo branco aparecer.
 */

const SLOPE = 'M462 294C478 288 488 272 498 252C508 230 514 206 522 188C532 180 560 178 574 184C596 176 632 162 684 154V296Z'

const grove = (list: [number, number, number][], seed: number) => list.map(([x, y, h], i) => sugi(x, y, h, seed + i * 17))
const FAR_TREES = grove(samples(19).map((u, i): [number, number, number] => [512 + u * 172, 184 - u * 26, 42 + u * 20 + noise(i + 5) * 16]), 100)
const FAR = { dark: FAR_TREES.map((t) => t.dark).join(''), mid: FAR_TREES.map((t) => t.mid).join('') }
const row = (n: number, x0: number, x1: number, y: number, fall: number, h: number, seed: number) => samples(n).map((u, i): [number, number, number] => [x0 + u * (x1 - x0) + pick(seed + i, -3, 3), y + u * fall + pick(seed + i + 30, -3, 3), h * pick(seed + i + 60, 0.72, 1.12) * (1 + u * 0.3)])
const MIDDLE = grove([[508, 214, 46], [518, 206, 52], ...row(13, 574, 682, 204, -8, 58, 310)], 300)
const NEAR = grove([...row(11, 580, 684, 212, 2, 46, 510), ...row(8, 604, 684, 236, 8, 54, 540)], 500)
// Mata baixa que esconde o pé dos cedros e fecha a encosta.
const UNDER = [...samples(9).map((u, i) => bush([586 + u * 98, 179 - u * 23 + pick(i + 65, -2, 2)], 12, 8, 1900 + i * 31)), ...samples(9).map((u, i) => bush([576 + u * 108, 200 - u * 10 + pick(i + 5, -3, 4)], 13, 9, 900 + i * 31))]
// Moitas que assentam os cantos do terraço do honden na encosta.
const SKIRT = ([[508, 187, 11, 8], [519, 196, 13, 9], [530, 201, 9, 7], [584, 187, 11, 8], [572, 197, 12, 9], [560, 201, 8, 6]] as const).map(([x, y, rx, ry], i) => bush([x, y], rx, ry, 2300 + i * 29))
const LOW = ([
  [618, 240, 13, 10], [634, 248, 15, 11], [652, 256, 18, 13], [674, 262, 18, 15], [642, 272, 17, 12], [664, 282, 20, 13], [680, 292, 16, 12], [636, 288, 12, 9],
] as const).map(([x, y, rx, ry], i) => bush([x, y], rx, ry, 700 + i * 41))
const LEFT = ([
  [500, 262, 17, 14], [514, 240, 14, 13], [488, 280, 18, 12], [520, 266, 17, 14], [508, 288, 20, 10], [540, 286, 22, 11], [530, 244, 11, 12],
] as const).map(([x, y, rx, ry], i) => bush([x, y], rx, ry, 1100 + i * 37))

// Bambuzal: colmos que vergam para a estrada, com a folhagem em tufos caídos na ponta.
const CULMS = [494, 500, 505, 511, 517, 523, 530].map((x, k): Pt[] => {
  const top = 176 + noise(k + 40) * 22 - k * 2
  return [[x, 288 - k * 4], [x + 1, 250], [x + 1 + noise(k) * 3, 220], [x - 6 - noise(k + 9) * 7, top]]
})
const BAMBOO = {
  culms: CULMS.map((c) => `M${pt(c[0])}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`).join(''),
  nodes: CULMS.flatMap((c) => samples(11).slice(1, 11).map((u) => { const [x, y] = at(c, u); return `M${num(x - 0.9)} ${num(y)}h1.8` })).join(''),
  leaves: [0, 1].map((tone) => CULMS.flatMap((c, k) => samples(9).flatMap((u, i) => {
    const p = add(at(c, 0.42 + u * 0.58), [pick(k * 31 + i, -6, 6), pick(k * 17 + i, -2, 3)])
    return samples(4).map((v, j) => leaf(p, 30 + v * 120 + pick(k + i * 7 + j, -14, 14), pick(k * 5 + i + j, 4.4, 7.6), 0.8)).filter((_, j) => (j < 2 ? 1 : 0) === tone)
  })).join('')),
}

// Moitas de um lado e do outro do túnel, entre um portal e o seguinte: cortam as pontas dos kasagi de trás e tiram do
// conjunto a cara de escada de mão.
const HEDGES: Record<number, Mass[]> = Object.fromEntries(([
  [1, [[566, 264, 15, 8], [622, 262, 13, 11]]],
  [2, [[549, 252, 14, 9], [604, 250, 12, 12]]],
  [3, [[537, 239, 13, 9], [588, 236, 11, 13]]],
  [4, [[529, 225, 11, 10], [577, 222, 10, 14]]],
  [5, [[529, 211, 7, 11], [568, 208, 9, 13]]],
  [6, [[531, 198, 6, 9], [562, 196, 8, 10]]],
  [7, [[534, 188, 5, 6], [558, 187, 6, 6]]],
] as [number, [number, number, number, number][]][]).map(([k, list]) => [k, list.map(([x, y, rx, ry], i) => bush([x, y], rx, ry, 1500 + k * 61 + i * 23))]))

const FERNS = samples(8).map((u, k): [Pt, number] => [[526 + u * 154, 293 + noise(k) * 2], pick(k + 5, 7, 11)])
// Samambaia da beira: cada fronde é um arco com os folíolos encolhendo até a ponta.
const FERN_LEAVES = FERNS.flatMap(([[x, y], r], k) => [-64, -30, 4, 36, 66].flatMap((lean, i) => samples(7).slice(1).flatMap((u) => {
  const droop = lean * (0.5 + u * 0.75) - 90
  const p = add([x, y], polar(r * u, droop))
  return [-62, 62].map((side) => leaf(p, droop + side, (1 - u * 0.75) * r * 0.32, 0.45 + noise(k + i) * 0.1))
}))).join('')

export const HILL_DEFS = (def: ReturnType<typeof useDef>) => (
  <>
    <linearGradient id={def.id('inari-shrinehill-slope')} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#1C2747" />
      <stop offset=".5" stopColor="#131B35" />
      <stop offset="1" stopColor="#0C1226" />
    </linearGradient>
    <linearGradient id={def.id('inari-shrinehill-far')} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#1B2747" />
      <stop offset="1" stopColor="#34446E" />
    </linearGradient>
    <linearGradient id={def.id('inari-shrinehill-dawn')} x1="0" y1="0" x2="1" y2=".4">
      <stop offset="0" stopColor="#D98F7A" stopOpacity={0.26} />
      <stop offset="1" stopColor="#8A6A8E" stopOpacity={0.2} />
    </linearGradient>
    <radialGradient id={def.id('inari-shrinehill-mist')}>
      <stop offset="0" stopColor="#A9BBE6" stopOpacity={0.42} />
      <stop offset="1" stopColor="#A9BBE6" stopOpacity={0} />
    </radialGradient>
    <radialGradient id={def.id('inari-shrinehill-dew')}>
      <stop offset="0" stopColor="#FFE9D2" stopOpacity={0.75} />
      <stop offset="1" stopColor="#FFE2C6" stopOpacity={0} />
    </radialGradient>
  </>
)

// Névoa: bancos (x, y, rx, ry) que abraçam o morro entre um plano e outro.
const Mist = ({ list, dawn = false, k = 1 }: { list: [number, number, number, number][]; dawn?: boolean; k?: number }) => {
  const def = useDef()
  return <g className="inari-dawn" opacity={k}>{list.map(([cx, cy, rx, ry]) => <ellipse key={`${cx} ${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url(`inari-shrinehill-${dawn ? 'dew' : 'mist'}`)} />)}</g>
}

/** Tudo o que fica atrás do santuário e do caminho. */
export function Slope({ s }: { s: number }) {
  const def = useDef()
  return (
    <g>
      <path d={FAR.dark} fill={def.url('inari-shrinehill-far')} />
      <path d={FAR.mid} fill="#3A4B78" opacity={0.6} />
      <path className="inari-dawn" d={FAR.dark} fill={def.url('inari-shrinehill-dawn')} opacity={DAWN[s]} />
      <Mist list={[[600, 176, 96, 20], [660, 160, 60, 18]]} />
      <Growth of={MIDDLE} tones={['#131C38', '#22305A', '#7C94CC']} s={s} shine={0.6} haze={0.5} />
      <path d={SLOPE} fill={def.url('inari-shrinehill-slope')} />
      <path className="inari-dawn" d={SLOPE} fill="#33473F" opacity={DAWN[s] * 0.9} />
      <Mist list={[[628, 208, 70, 16]]} k={0.8} />
      <Growth of={UNDER} tones={['#0F1730', '#1C2949', '#5E76A8']} s={s} shine={0.5} haze={0.3} />
      <Growth of={NEAR} tones={['#0D142A', '#1A2648', '#7088C0']} s={s} shine={0.62} haze={0.2} />
      <g fill="none">
        <path d={BAMBOO.culms} stroke="#1C2A3E" strokeWidth={1.7} />
        <path d={BAMBOO.culms} transform="translate(0.5 0)" stroke="#46608A" strokeWidth={0.5} opacity={0.7} />
        <path d={BAMBOO.nodes} stroke="#0B1122" strokeWidth={0.6} />
      </g>
      <path d={BAMBOO.leaves[0]} fill="#121C30" />
      <path d={BAMBOO.leaves[1]} fill="#2B3E5C" />
      <path className="inari-dawn" d={BAMBOO.leaves[0]} fill="#3C5A42" opacity={DAWN[s]} />
      <path className="inari-dawn" d={BAMBOO.leaves[1]} fill="#8C9A5A" opacity={DAWN[s] * 0.9} />
      <path className="inari-dawn" d={BAMBOO.culms} fill="none" stroke="#A8A06A" strokeWidth={1} opacity={DAWN[s] * 0.8} />
      <Growth of={LEFT} tones={['#0C1328', '#141E38', '#3E5480']} s={s} haze={0.1} />
      <Growth of={LOW} tones={['#0B1124', '#16213C', '#5E76A8']} s={s} />
    </g>
  )
}

export const Skirt = ({ s }: { s: number }) => <Growth of={SKIRT} tones={['#0F1730', '#1C2949', '#6A82B4']} s={s} shine={0.55} haze={0.4} />

export const Hedge = ({ k, s }: { k: number; s: number }) => {
  const far = k / 9
  const tones = ['#0B1124', '#17233F', '#7C96C4'].map((c) => mix(c, '#22305A', far * 0.5))
  return HEDGES[k] && <Growth of={HEDGES[k]} tones={tones} s={s} shine={0.8 - far * 0.4} haze={far * 0.4} />
}

/** Beira do morro, já na estrada: samambaias, capim e a névoa que escorre pelo pé. */
export const Foot = ({ s }: { s: number }) => (
  <g>
    <path d={tufts(520, 586, 294, 14, 9, 21) + tufts(640, 682, 294, 10, 10, 41)} fill="none" stroke="#1C2A3A" strokeWidth={0.9} strokeLinecap="round" />
    <path d={FERN_LEAVES} fill="#22344A" />
    <path d={FERN_LEAVES} transform="translate(0.4 -0.5) " fill={STONE.mossLit} opacity={0.28} />
    <path d={tufts(524, 582, 295, 7, 8, 61) + tufts(642, 680, 295, 6, 9, 81)} fill="none" stroke={MOONLIT} strokeWidth={0.45} strokeLinecap="round" opacity={0.35} />
    <Mist list={[[500, 284, 60, 12], [660, 278, 60, 13]]} k={0.7 * (1 - DAWN[s])} />
    <Mist dawn list={[[520, 276, 110, 16], [640, 262, 90, 16], [590, 292, 130, 9]]} k={DAWN[s] * 0.8} />
  </g>
)
