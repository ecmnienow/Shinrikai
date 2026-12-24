import type { ReactNode } from 'react'
import { curveOf, pathOf, useDef, type Pt, type Shape } from '../../battle/art'
import { flowOf, litBy, pelt, ruff } from '../kitsune/fur'
import { Fringe, Fur, Soft } from './Pelt'
import { back, BLOOD, both, CREAM, EDGE, except, FUR, FUR_FAR, INK, inkOf, insideOf, PAD, PAD_DARK, STRIPE, rimmed, striped, tabby, white, type Stripe } from './coat'
import { band, closed, limb } from './limb'

// Perna de trás de pé: quadril (no meio da coxa), joelho para a frente, jarrete e o pé comprido no chão.
export const HIP: Pt = [350, 228]
export const KNEE: Pt = [328, 262]
export const ANKLE: Pt = [348, 290]
export const FAR_LEG = 'translate(22 -3)'

// Coxa de gato, não bola: a massa do músculo larga no quadril, que some dentro da garupa, e afinando em gota inclinada
// até o joelho, lá na frente e embaixo. A de lá é mais estreita atrás: fica escondida pelo corpo e pela de cá, e
// só a ponta do joelho aparece; larga, ela sairia atrás da garupa como uma segunda nádega.
const THIGH: Shape = {
  start: [372, 214],
  segs: [
    [[384, 224], [382, 242], [368, 254]],
    [[356, 262], [342, 268], [330, 268]],
    [[320, 268], [316, 258], [322, 250]],
    [[328, 240], [334, 228], [344, 220]],
    [[352, 214], [362, 211], [372, 214]],
  ],
}
const FAR_THIGH: Shape = {
  start: [352, 216],
  segs: [
    [[362, 224], [362, 244], [352, 256]],
    [[346, 262], [338, 268], [330, 268]],
    [[320, 268], [316, 258], [322, 250]],
    [[328, 240], [334, 228], [340, 220]],
    [[344, 216], [348, 215], [352, 216]],
  ],
}
// Canela: a panturrilha atrás, o tendão fundo logo abaixo dela e a ponta do jarrete saltada, que é o calcanhar do gato.
const SHIN = limb(KNEE, ANKLE, [[-0.3, 3, 4], [-0.14, 8, 8.4], [0.08, 9, 10], [0.32, 7.6, 9.2], [0.58, 6, 6.4], [0.8, 5.4, 5.2], [0.98, 5.6, 7], [1.14, 4, 6], [1.26, 1.6, 2.4]])
// Pé de lado: o calcanhar arredondado, o peito do pé que desce do jarrete e a ponta larga dos dedos.
const FOOT = closed([[343, 283], [352, 283], [357.4, 289], [356.6, 297.4], [350, 300.6], [336, 300.4], [322, 300.8], [312.4, 300.6], [308.4, 296.6], [311, 291], [319, 288.4], [331, 287.6]])
export const THIGH_PATH = pathOf(THIGH)
export const FAR_THIGH_PATH = pathOf(FAR_THIGH)
export const SHIN_PATH = pathOf(SHIN)
const FOOT_PATH = pathOf(FOOT)
const [inThigh, inShin, inFoot] = [THIGH, SHIN, FOOT].map(insideOf)

// O pelo da coxa vem da garupa e se deita para o joelho; na canela desce até o jarrete e no pé corre para os dedos.
const FLOW = flowOf([[372, 220, 100], [376, 240, 122], [360, 256, 156], [350, 222, 104], [346, 244, 122], [330, 252, 128], [326, 264, 86], [336, 272, 62], [346, 286, 74]], 11)
const thighLit = litBy((x, y) => 0.62 + (x - 350) * 0.004 - (y - 236) * 0.006, [[366, 222, 13, 11, 30, 0.34], [340, 244, 9, 14, 34, 0.2], [354, 238, 4, 20, 34, -0.3], [364, 250, 22, 6, -24, -0.4], [326, 264, 9, 6, 0, -0.26]])
const shinLit = litBy((x, y) => 0.52 + (x - 338) * 0.012 - (y - 270) * 0.012, [[330, 260, 12, 7, 0, -0.45], [342, 274, 4, 12, -36, 0.24]])

// Tigrado da coxa, que desce do dorso e se deita ao contornar o músculo; na canela, anéis que não chegam a fechar.
const THIGH_STRIPES: Stripe[] = [
  [[[342, 218], [345, 230], [338, 242], [326, 250]], 2.4], [[[351, 213], [355, 230], [348, 246], [332, 258]], 2.8, 0.6],
  [[[361, 211], [366, 230], [359, 248], [342, 261]], 3], [[[371, 213], [376, 232], [369, 248], [354, 259]], 2.8, 0.72],
  [[[380, 226], [381, 238], [375, 247], [366, 253]], 2],
]
const onThigh = striped(THIGH_STRIPES)
const SHIN_STRIPES: Stripe[] = [[band(KNEE, ANKLE, 0.12, 10, 7), 2.2, 0.8], [band(KNEE, ANKLE, 0.4, 9, 5), 2], [band(KNEE, ANKLE, 0.64, 6.4, 4), 1.7]]
const onShin = striped(SHIN_STRIPES)
const [THIGH_RISKS, SHIN_RISKS] = [THIGH_STRIPES, SHIN_STRIPES].map(inkOf)
const THIGH_BOX = [314, 208, 384, 270]
const SHIN_BOX = [314, 250, 362, 300]
const THIGH_FUR = pelt(THIGH_BOX, FLOW, { step: 2.9, len: () => 6.6, seed: 61, width: 0.85, within: inThigh, lit: thighLit })
const THIGH_INK = pelt(THIGH_BOX, FLOW, { step: 2.4, len: () => 6, seed: 62, width: 0.7, within: both(inThigh, onThigh), lit: thighLit })
const SHIN_FUR = pelt(SHIN_BOX, FLOW, { step: 2.6, len: () => 4.8, seed: 63, width: 0.75, within: inShin, lit: shinLit })
const SHIN_INK = pelt(SHIN_BOX, FLOW, { step: 1.9, len: () => 4.4, seed: 64, width: 0.75, within: both(inShin, onShin), lit: shinLit })
const inSock = (x: number, y: number) => y > 281 + (x - 340) * 0.35 + Math.sin(x * 1.3) * 0.8
const SHIN_SOCK = pelt(SHIN_BOX, FLOW, { step: 2.3, len: () => 4.4, seed: 65, width: 0.8, within: both(inShin, inSock), lit: () => 0.6 })
const SOCK_TOP = ruff([[333, 279], [338, 280], [346, 283], [355, 288]], 20, () => 78, () => 5.6, 66, 0.4, 4)
const FOOT_FUR = pelt([306, 280, 360, 302], (x, y) => 174 - (y - 290) * 2 - (x > 344 ? (x - 344) * 5 : 0), { step: 2.4, len: () => 4, seed: 67, width: 0.7, within: except(inFoot, (_, y) => y > 298), lit: (x, y) => 0.98 - (y - 284) * 0.032 - (x > 350 ? 0.14 : 0) })

const THIGH_EDGE = rimmed([back(curveOf(THIGH, 0))], 22, 3.8, -1, 71, 1.2)
const FAR_THIGH_EDGE = rimmed([back(curveOf(FAR_THIGH, 0))], 16, 3.4, -1, 72, 1.1)
// O culote: as mechas compridas da borda de trás da coxa, que caem sobre a canela.
const BREECH = ruff([[372, 248], [360, 258], [346, 266], [332, 267]], 24, (t) => 96 + t * 26, (t) => 9 - t * 3, 73, 0.5, 3)
const SHIN_REAR = rimmed([9, 10, 11, 12].map((k) => back(curveOf(SHIN, k))), 6, 2.8, 1, 74, 0.9)
const SHIN_FRONT = rimmed([2, 3, 4].map((k) => back(curveOf(SHIN, k))), 6, 2, -1, 75, 0.8)

// Os quatro dedos vistos de lado, um atrás do outro, com o sulco entre eles, e as almofadas que tocam o chão.
const TOE = 'M6 1C5.4 -2.8 2.6 -5.6 -0.6 -5.4C-3.8 -5.2 -5.6 -3 -6 -0.6C-6.4 1.6 -5 3.2 -2.6 3.4C0.6 3.6 4.4 3.4 6 1Z'
const TOES: [number, number, number][] = [[330.6, 297.4, 0.86], [323.6, 297.4, 0.95], [316, 297.4, 1]]
const SOLE: Pt[] = [[314.6, 300.4], [320.8, 300.7], [327.4, 300.7]]
const HEEL_PAD = 'M333 300.5C334 298.9 341 298.7 343.4 299.9C343 301.5 336 301.9 333 300.5Z'
const TOE_TUFTS = ruff([[312, 299], [318, 301], [326, 301], [333, 300]], 14, (t) => 160 - t * 40, () => 3.4, 77, 0.22, 1)
const HIND_CLAWS = [311.6, 317.6, 324.4].map((x) => `M${x} 297.4C${x - 3} 297.4 ${x - 5} 299 ${x - 5.4} 301.8C${x - 3.4} 300.4 ${x - 1.6} 299.8 ${x + 0.6} 299.8Z`).join('')
// Barro do campo na sola e entre os dedos, de quem andou a noite toda no orvalho.
const MUD = 'M309 299.4Q314 298 319 300Q324 298.2 329 300.2Q336 298.8 344 300.2Q350 299.2 355 298.8L353 301.2Q332 302.8 311 301.6Z'

type Joint = (j: number, children: ReactNode) => ReactNode

/** Perna inteira: joint envolve cada parte na junta dela (0 quadril, 1 joelho, 2 jarrete); children fica na coxa. */
export function Leg({ s, near, joint, children }: { s: number; near: boolean; joint: Joint; children?: ReactNode }) {
  const def = useDef()
  const fur = tabby(near ? FUR[s] : FUR_FAR[s])
  const cream = white(CREAM[near ? s : 4])
  const pad = near ? PAD : PAD_DARK
  return joint(0, (
    <>
      {joint(1, (
        <>
          <path d={SHIN_FRONT.fill} fill={fur.dark} />
          <Fringe of={SHIN_REAR} color={fur.dark} moon={near ? 0.45 : 0.2} />
          <path d={SHIN_PATH} fill={fur.skin} />
          <g clipPath={def.url('neko-shin-clip')}>
            <Fur of={SHIN_FUR} tones={fur} />
            <path d={SHIN_RISKS} fill={STRIPE} opacity={0.8} />
            <Fur of={SHIN_INK} tones={INK} />
            <path d="M330 278L360 288V304H330Z" fill={cream.skin} />
            <Fur of={SHIN_SOCK} tones={cream} />
            <path d={SOCK_TOP.shade} fill={cream.deep} opacity={0.6} />
            <path d={SOCK_TOP.fill} fill={cream.light} />
            {/* A coxa faz sombra no alto da canela; o tendão de Aquiles afunda atrás dela. */}
            <Soft at={[334, 264]} r={[18, 11]} turn={30} opacity={0.85} />
            <Soft at={[349, 276]} r={[3, 9]} turn={-34} opacity={0.6} />
          </g>
          {joint(2, (
            <>
              <path d={FOOT_PATH} fill={cream.skin} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
              <Fur of={FOOT_FUR} tones={cream} />
              <Soft at={[341, 299]} r={[18, 4]} opacity={0.6} />
              <Soft at={[330, 289]} r={[16, 3]} turn={-8} light opacity={near ? 0.8 : 0.3} />
              <g fill={pad} opacity={0.9}>
                {SOLE.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="2.6" ry="1" />)}
                <path d={HEEL_PAD} />
              </g>
              <path className="neko-claws" d={HIND_CLAWS} fill="#F4EEE2" stroke="#8A7E6A" strokeWidth={0.3} />
              {TOES.map(([x, y, k], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${k} ${k * 0.88})`}>
                  <path d="M-5.6 0.4C-7 1 -7.8 2.4 -7.6 3.8C-6.6 3 -5.6 2.6 -4.6 2.8Z" fill="#E8E0D0" stroke="#8A7E6A" strokeWidth={0.25} />
                  <path d={TOE} fill={cream.light} />
                  <path d="M6 1C5.4 -2.8 2.6 -5.6 -0.6 -5.4C-3.8 -5.2 -5.6 -3 -6 -0.6" fill="none" stroke={EDGE} strokeWidth={0.45} strokeLinecap="round" opacity={0.36} />
                  <path d="M-4.4 -1.6Q-1.8 -4.4 1.4 -4" fill="none" stroke={cream.bright} strokeWidth={1} strokeLinecap="round" opacity={0.7} />
                  <path d="M4.6 -0.8C4.8 1 3 2.6 0 3.2C2.6 3.4 5 2.6 6 1C5.8 0 5.2 -0.6 4.6 -0.8Z" fill={cream.deep} opacity={0.7} />
                  <path d="M-3.6 1.4l-.6 -1.6M-1.4 1.8l-.4 -1.9M1 1.7l-.2 -1.8" fill="none" stroke={cream.dark} strokeWidth={0.45} strokeLinecap="round" />
                </g>
              ))}
              <path d={TOE_TUFTS.fill} fill={cream.light} />
              {near && s >= 2 && <path d="M317 300.6Q325 302.2 333 300.6" fill="none" stroke={BLOOD} strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />}
              {s >= 2 && <path d={MUD} fill="#4A3A28" opacity={near ? 0.55 : 0.35} />}
            </>
          ))}
        </>
      ))}
      <Fringe of={near ? THIGH_EDGE : FAR_THIGH_EDGE} color={fur.dark} moon={near ? 0.45 : 0} />
      <path d={near ? THIGH_PATH : FAR_THIGH_PATH} fill={fur.skin} />
      <g clipPath={def.url(near ? 'neko-thigh-clip' : 'neko-far-thigh-clip')}>
        <Fur of={THIGH_FUR} tones={fur} />
        <path d={THIGH_RISKS} fill={STRIPE} opacity={0.9} />
        <Fur of={THIGH_INK} tones={INK} />
        {/* O músculo da frente e o de trás, com o sulco entre eles, e o alto da garupa ao luar. */}
        <Soft at={[353, 240]} r={[4, 20]} turn={36} opacity={0.6} />
        <Soft at={[352, 262]} r={[28, 8]} turn={-22} opacity={0.8} />
        <Soft at={[366, 222]} r={[14, 11]} turn={24} light opacity={near ? 0.25 : 0.1} />
        {children}
      </g>
      {/* A de lá não tem culote: a coxa dela é mais estreita, e as mechas ficariam no ar. */}
      {near && (
        <>
          <path d={BREECH.shade} fill={fur.deep} opacity={0.5} />
          <path d={BREECH.fill} fill={fur.dark} />
          <path d={BREECH.glint} fill={fur.light} opacity={0.7} />
        </>
      )}
    </>
  ))
}
