import type { ReactNode } from 'react'
import { curveOf, noise, num, pathOf, useDef, type Pt, type Shape } from '../../battle/art'
import { blade, flowOf, litBy, pelt, ruff, type Mass } from '../kitsune/fur'
import { Fringe, Fur, Soft } from './Pelt'
import { along, back, both, CREAM, EDGE, except, FUR, INK, inkOf, insideOf, STRIPE, rimmed, striped, tabby, white, type Stripe } from './coat'

// Tronco de pé, um pouco inclinado para a frente: nuca, peito, barriga, virilha, garupa e dorso, de perfil para a
// esquerda. É de gata magra e velha: peito estreito, a garupa ossuda e a barriga que pende um pouco.
const TORSO: Shape = {
  start: [318, 134],
  segs: [
    [[304, 142], [294, 160], [294, 180]],
    [[294, 202], [300, 222], [312, 238]],
    [[322, 250], [344, 254], [360, 246]],
    [[376, 238], [382, 218], [378, 198]],
    [[372, 176], [360, 154], [348, 142]],
    [[340, 134], [330, 130], [318, 134]],
  ],
}
export const torso = (k: number) => curveOf(TORSO, k)
export const TORSO_PATH = pathOf(TORSO)
const inside = insideOf(TORSO)

// O pelo desce da nuca para a garupa: deitado no dorso, quase a prumo no flanco e virado para a frente no peito.
const FLOW = flowOf([
  [322, 138, 84], [346, 146, 52], [362, 162, 60], [376, 190, 74], [380, 220, 96], [364, 244, 128], [346, 178, 74], [348, 214, 82],
  [328, 200, 92], [300, 160, 112], [298, 190, 98], [306, 224, 74], [322, 244, 40], [342, 248, 18],
], 16)
// Volumes: a escápula e as costelas saltam, a lombar e a ponta do quadril de gata magra aparecem; atrás do ombro, no vazio
// do flanco e debaixo do queixo é fundo.
const MASSES: Mass[] = [
  [342, 154, 11, 15, 24, 0.3], [346, 184, 13, 22, -14, 0.2], [368, 180, 8, 26, -18, 0.32], [366, 210, 9, 9, 0, 0.24], [304, 178, 8, 30, 0, 0.3],
  [354, 172, 5, 20, -22, -0.24], [338, 224, 13, 13, 0, -0.42], [324, 172, 9, 16, 0, -0.3], [318, 142, 16, 7, 0, -0.45], [352, 250, 26, 7, 0, -0.4],
]
const LIT = litBy(() => 0.6, MASSES)
const LENGTH = along([[134, 4.6], [170, 6.4], [210, 7], [250, 8]])

// Peito e barriga brancos: a divisa serpenteia pelo flanco, e as mechas brancas passam por cima das marrons.
const BIB_EDGE = along([[134, 317], [146, 324], [160, 320], [176, 325], [192, 321], [208, 324], [224, 319], [238, 326], [252, 340]])
const inBib = (x: number, y: number) => x < BIB_EDGE(y) + Math.sin(y * 1.7) * 1.2
const DIVIDE: Pt[][] = [[[320, 138], [326, 152], [318, 168], [324, 184]], [[324, 184], [319, 198], [326, 212], [320, 226]], [[320, 226], [320, 234], [326, 240], [336, 246]]]

// Tigrado cavala: a faixa da espinha e os riscos que saem dela, contornam as costelas e afinam até o branco; alguns se partem.
const STRIPES: Stripe[] = [
  [[[336, 132], [336, 144], [330, 152], [322, 157]], 2.6],
  [[[349, 142], [347, 157], [340, 166], [327, 170]], 3.1, 0.62],
  [[[359, 153], [356, 171], [347, 181], [328, 185]], 3.3],
  [[[367, 166], [364, 185], [353, 197], [327, 201]], 3.4, 0.5],
  [[[373, 180], [370, 199], [358, 211], [330, 216]], 3.3, 0.74],
  [[[377, 194], [374, 212], [361, 224], [335, 231]], 3],
  [[[380, 209], [376, 226], [364, 237], [342, 242]], 2.8],
  [[[354, 148], [353, 156], [350, 162], [345, 166]], 1.7],
  [[[364, 160], [362, 170], [358, 177], [351, 182]], 1.7],
  [[[371, 173], [368, 184], [364, 191], [357, 196]], 1.8],
  [[[376, 187], [373, 198], [368, 206], [361, 211]], 1.7],
]
const SPINE: Stripe[] = [[[[344, 139], [360, 152], [373, 176], [378, 200]], 4.2], [[[378, 200], [382, 216], [378, 234], [364, 244]], 3.4]]
const onStripe = striped([...STRIPES, ...SPINE])
const RISKS = inkOf([...STRIPES, ...SPINE])
// Os "colares" quebrados do peito e os "botões do colete" da barriga, que todo tigrado tem.
const onVest = striped([
  [[[322, 150], [314, 155], [306, 155], [299, 151]], 1.8, 0.45], [[[324, 163], [315, 169], [305, 168], [296, 164]], 1.7, 0.6],
  [[[304, 199], [305, 201], [306, 202], [307, 203]], 1.7], [[[313, 206], [314, 208], [314, 209], [314, 210]], 1.3],
  [[[303, 216], [304, 218], [305, 219], [306, 220]], 1.5], [[[312, 224], [313, 226], [314, 227], [315, 228]], 1.4],
])

const AREA = [290, 132, 384, 254]
const GROW = { step: 3, len: (_: number, y: number) => LENGTH(y), lit: LIT }
const BROWN = pelt(AREA, FLOW, { ...GROW, seed: 11, width: 0.85, within: except(inside, inBib) })
const BLACK = pelt(AREA, FLOW, { ...GROW, step: 2.4, seed: 12, width: 0.7, within: both(except(inside, inBib), onStripe) })
const PALE = pelt(AREA, FLOW, { ...GROW, step: 3.2, seed: 13, width: 0.95, within: both(inside, inBib) })
const VEST = pelt(AREA, FLOW, { ...GROW, step: 2.2, seed: 14, width: 0.7, within: both(both(inside, inBib), onVest) })
const SEAM = DIVIDE.map((curve, k) => ruff(curve, 26, (t) => 62 + k * 4 + t * 10, () => 7, 400 + k * 40, 0.42, 3))
const seam = (part: 'fill' | 'shade' | 'glint') => SEAM.map((m) => m[part]).join('')

// Silhueta: o dorso arrepiado pelo ar frio, a barriga que pende em mechas e o peitilho de gato velho.
const BACK = rimmed([back(torso(4)), back(torso(3))], 30, 3.6, 1, 21, 1.3)
const BELLY = rimmed([back(torso(2)), back(torso(1))], 24, 5, -1, 23, 1.2)
const CHEST = rimmed([back(torso(0))], 22, 5.4, -1, 25, 1.3)
const NECK = ruff([[316, 139], [308, 147], [303, 157], [301, 170]], 24, (t) => 84 + t * 20, (t) => 15 - t * 4, 27, 0.7, 7)
// No susto e no chiado o pelo do dorso inteiro se põe de pé.
const BRISTLE = rimmed([back(torso(4)), back(torso(3))], 40, 9, 0.35, 29, 1.5)

// Bolsa primordial: a dobra de pele solta da barriga, que em gata velha pende à frente das coxas e balança no passo.
const POUCH: Shape = { start: [299, 220], segs: [[[298, 240], [308, 258], [328, 258]], [[334, 254], [332, 246], [322, 240]], [[314, 236], [306, 230], [299, 220]]] }
const POUCH_PATH = pathOf(POUCH)
const POUCH_FUR = pelt([294, 218, 336, 262], flowOf([[300, 228, 80], [310, 248, 58], [328, 254, 24]], 12), { step: 3, len: () => 7, seed: 15, within: insideOf(POUCH), lit: (_, y) => 0.95 - (y - 218) * 0.014 })
const POUCH_EDGE = rimmed([back(curveOf(POUCH, 0))], 26, 5.6, -1, 31, 1.3)

// Na lombar que a velha já não alcança para se lamber, o pelo embola em nós e a caspa fica.
const MATS = ([[366, 190], [371, 201], [362, 204]] as Pt[]).map(([x, y], k) => Array.from({ length: 9 }, (_, i) => {
  const [a, b] = [noise(k * 40 + i), noise(k * 40 + i + 20)]
  return blade(x + (a - 0.5) * 5, y + (b - 0.5) * 4, 40 + a * 120, 3.4 + b * 2.4, 0.9, (b - 0.5) * 1.6)
}).join('')).join('')
const DANDRUFF = Array.from({ length: 16 }, (_, k): Pt => [356 + noise(k + 500) * 20, 184 + noise(k + 520) * 30])

// Ossos que marcam o pelo da gata magra: a borda da escápula, a crista do quadril e, mais fundas conforme ela apanha, as costelas.
const RIBS = [0, 1, 2, 3].map((k) => `M${num(357 + k * 2.4)} ${176 + k * 9}Q${num(346 + k)} ${184 + k * 9} ${num(332 + k)} ${181 + k * 9}`).join('')
const BONES = 'M334 144Q344 144 350 154M362 206Q370 205 374 214'

// A pele do ombro cai por cima da raiz do braço erguido: ele sai de dentro do pelo, e não de um encaixe.
const CAPE = [ruff([[316, 141], [324, 137], [334, 139], [341, 148]], 34, (t) => 96 - t * 26, (t) => 13 + t * 3, 33, 0.62, 7), ruff([[336, 142], [341, 148], [342, 156], [339, 164]], 16, (t) => 92 + t * 14, () => 10, 34, 0.55, 4)]
export const Cape = ({ s }: { s: number }) => {
  const fur = tabby(FUR[s])
  return CAPE.map(({ fill, shade, glint }, i) => (
    <g key={i}>
      <path d={shade} fill={fur.deep} opacity={0.7} />
      <path d={fill} fill={i ? fur.dark : fur.skin} />
      <path d={glint} fill={fur.light} opacity={0.8} />
    </g>
  ))
}

// Molhado, o pelo do peito e do flanco se junta em pontas escuras, com a água correndo entre elas.
const SOAKED = pelt([292, 150, 372, 244], FLOW, { step: 7, len: () => 12, seed: 16, width: 1.5, within: inside, lit: () => 0.4 })
export const Soaked = ({ lost }: { lost: number }) => (
  <g opacity={0.3 + lost * 0.5}>
    <path d={SOAKED.deep + SOAKED.dark} fill="#2A2018" opacity={0.55} />
    <path d={SOAKED.bright} fill="#E8F4FF" opacity={0.6} />
  </g>
)

const Bristle = ({ s }: { s: number }) => (
  <g className="neko-bristle">
    <path d={BRISTLE.fill} fill={FUR[s]} />
    <path d={BRISTLE.glint} fill="#1A120C" opacity={0.6} />
  </g>
)

/** O tronco com o pelo; children é o que fica dentro da silhueta (água, feridas, luz da loja). */
export function Torso({ s, children }: { s: number; children: ReactNode }) {
  const def = useDef()
  const [fur, cream] = [tabby(FUR[s]), white(CREAM[s])]
  return (
    <g>
      {/* O dorso ao luar e, na derrota, ao sol que nasce. */}
      <Fringe of={BACK} color={fur.dark} moon={0.5} glow={s === 4 ? '#FFB868' : undefined} />
      <Bristle s={s} />
      <path d={BELLY.fill} fill={cream.dark} />
      <g className="neko-pouch">
        <path d={POUCH_EDGE.fill} fill={cream.light} />
        <path d={POUCH_PATH} fill={cream.skin} />
        <Fur of={POUCH_FUR} tones={cream} />
      </g>
      <Fringe of={CHEST} color={cream.light} />
      <path d={TORSO_PATH} fill={fur.skin} />
      <g clipPath={def.url('neko-torso-clip')}>
        <path d={`M280 128H317Q328 148 320 170Q327 190 321 210Q318 232 336 256H280Z`} fill={cream.skin} />
        <Fur of={BROWN} tones={fur} />
        <path d={RISKS} fill={STRIPE} opacity={0.9} />
        <Fur of={BLACK} tones={INK} />
        <Fur of={PALE} tones={cream} />
        <g opacity={0.5}><Fur of={VEST} tones={INK} /></g>
        <path d={seam('shade')} fill={cream.deep} opacity={0.7} />
        <path d={seam('fill')} fill={cream.light} />
        <path d={seam('glint')} fill={cream.bright} opacity={0.8} />
        <path d={MATS} fill={fur.deep} opacity={0.85} />
        {DANDRUFF.map(([x, y], i) => <circle key={i} cx={num(x)} cy={num(y)} r="0.3" fill="#F4F0E8" opacity={0.6} />)}
        {/* O queixo faz sombra na garganta, o braço no peito e a coxa no flanco. */}
        <Soft at={[312, 140]} r={[24, 13]} turn={-12} />
        <Soft at={[327, 176]} r={[11, 24]} turn={10} opacity={0.6} />
        <Soft at={[346, 236]} r={[34, 24]} turn={-24} opacity={0.75} />
        <Soft at={[302, 232]} r={[10, 22]} turn={-18} opacity={0.4} />
        <Soft at={[343, 153]} r={[9, 13]} turn={24} light opacity={0.25} />
        <Soft at={[370, 178]} r={[7, 26]} turn={-20} light opacity={0.35} />
        <Soft at={[302, 180]} r={[8, 30]} light opacity={0.5} />
        <path d={RIBS} fill="none" stroke={EDGE} strokeWidth={2.2} strokeLinecap="round" opacity={0.12 + s * 0.07} />
        <path d={BONES} fill="none" stroke="#F4E8D0" strokeWidth={1.4} strokeLinecap="round" opacity={0.14 + s * 0.04} />
        {children}
      </g>
      <path d={NECK.shade} fill={cream.deep} opacity={0.5} />
      <path d={NECK.fill} fill={cream.light} />
      <path d={NECK.glint} fill={cream.bright} opacity={0.7} />
    </g>
  )
}
