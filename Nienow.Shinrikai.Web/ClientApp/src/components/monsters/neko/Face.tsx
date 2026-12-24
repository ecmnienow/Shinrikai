import type { ReactNode } from 'react'
import { curveOf, noise, num, pathOf, useDef, type Pt, type Shape } from '../../battle/art'
import { litBy, pelt, ruff } from '../kitsune/fur'
import { Fringe, Fur, Soft } from './Pelt'
import { both, CREAM, EDGE, except, FUR, INK, inkOf, insideOf, STRIPE, rimmed, striped, tabby, white, type Stripe } from './coat'
import { closed } from './limb'

// Cabeça de gato em três quartos, olhando para a esquerda: testa, cocuruto, nuca, bochecha, queixo e focinho curto.
const HEAD: Shape = {
  start: [284, 92],
  segs: [
    [[296, 82], [318, 82], [330, 90]],
    [[340, 97], [344, 110], [341, 122]],
    [[338, 134], [326, 142], [310, 144]],
    [[298, 146], [288, 143], [282, 138]],
    [[276, 133], [270, 128], [268, 121]],
    [[266, 114], [268, 107], [272, 102]],
    [[275, 97], [279, 94], [284, 92]],
  ],
}
export const HEAD_PATH = pathOf(HEAD)
const inside = insideOf(HEAD)

// Na cara o pelo se abre a partir do nariz: curto e rente no focinho, comprido na bochecha, para trás na testa.
const NOSE_AT: Pt = [268, 112]
const FLOW = (x: number, y: number) => (Math.atan2(y - NOSE_AT[1], x - NOSE_AT[0]) * 180) / Math.PI + (y > 128 ? 18 : 0)
const reach = (x: number, y: number) => Math.min(6.4, 1.8 + Math.hypot(x - NOSE_AT[0], y - NOSE_AT[1]) * 0.09)
// Arcada da sobrancelha e maçã do rosto saltadas; a órbita, o vão atrás do coxim e a papada no fundo.
const LIT = litBy(() => 0.66, [
  [290, 97, 12, 4, -10, 0.3], [303, 120, 11, 9, 20, 0.24], [276, 104, 3, 8, 14, 0.24],
  [292, 111, 11, 3, 0, -0.3], [291, 124, 4, 12, 12, -0.3], [306, 140, 22, 7, -8, -0.5], [272, 108, 2, 6, 10, -0.2],
])

// Focinho, coxim dos bigodes e queixo brancos, num campo só; as mechas da borda entram pelo pelo listrado.
const MUZZLE = closed([[266, 113], [271, 109.6], [279, 110.4], [286, 114], [290, 120], [291, 128], [296, 136], [303, 142], [298, 147], [286, 144], [276, 138], [266, 128], [264, 119]])
const inMuzzle = insideOf(MUZZLE)
const MUZZLE_RIM: Pt[][] = [[[272, 110], [280, 109.4], [287, 113], [290, 120]], [[290, 120], [292, 128], [295, 134], [303, 141]]]

// O "M" da testa, as listras da bochecha, a linha escura que sai do canto do olho e as do cocuruto.
const MARKED: Stripe[] = [
  [[[280, 99], [281, 95], [283, 92], [287, 88]], 1.4], [[[286.6, 97], [287, 93], [288, 89], [291, 85]], 1.5], [[[293, 96.6], [293, 92], [294, 88], [297, 84]], 1.5],
  [[[299, 98], [299, 94], [299, 90], [301, 85]], 1.4], [[[299, 105], [305, 102.6], [311, 104], [318, 110]], 1.5],
  [[[299, 113], [306, 114.6], [312, 113], [320, 106]], 1.5], [[[299, 119], [306, 122.4], [313, 122], [322, 118]], 1.7], [[[301, 126], [308, 129.4], [315, 129], [324, 126]], 1.6],
  [[[306, 88], [311, 91], [313, 96], [313, 103]], 1.7], [[[315, 86], [320, 90], [322, 96], [321, 103]], 1.7], [[[324, 88], [329, 93], [331, 99], [329, 107]], 1.7],
]
const onMark = both(striped(MARKED), except(inside, inMuzzle))
const RISKS = inkOf(MARKED)
const BOX = [262, 80, 346, 148]
const COAT = pelt(BOX, FLOW, { step: 2.5, len: reach, seed: 91, width: 0.72, within: except(inside, inMuzzle), lit: LIT })
const MARKS = pelt(BOX, FLOW, { step: 1.7, len: reach, seed: 92, width: 0.66, within: onMark, lit: LIT })
const SNOUT = pelt([262, 106, 306, 148], FLOW, { step: 2.1, len: (x, y) => reach(x, y) * 0.9, seed: 93, width: 0.6, within: both(inside, inMuzzle), lit: litBy(() => 0.72, [[278, 117, 7, 5, 0, 0.3], [280, 128, 11, 2.4, 30, -0.6], [294, 140, 12, 4, 30, -0.3]]) })
const RIM = MUZZLE_RIM.map((curve, k) => ruff(curve, 16, (t) => -20 + k * 50 + t * 50, () => 4.4, 94 + k, 0.26, 2))
const rim = (part: 'fill' | 'shade') => RIM.map((m) => m[part]).join('')

// O pelo claro em volta dos olhos, que no tigrado os destaca de longe.
const RINGS = [
  ruff([[282, 109], [286, 113.6], [295, 113], [300.4, 106]], 22, (t) => 118 - t * 90, () => 3, 105, 0.24, 1), ruff([[282, 108], [285, 100.6], [294, 98.6], [300.4, 104.6]], 20, (t) => -120 + t * 90, () => 2.4, 106, 0.22, 1),
  ruff([[270, 106.4], [272, 109.6], [277, 109], [279.6, 104]], 12, (t) => 118 - t * 80, () => 2.4, 107, 0.2, 0.8), ruff([[270, 105], [272, 100], [276, 98.6], [279.6, 102]], 10, (t) => -120 + t * 80, () => 2, 108, 0.2, 0.8),
].map((m) => m.fill).join('')

// Bochecha de gato velho (o "colar" que cresce com a idade), a nuca e o queixo passam da silhueta.
const JOWL = ruff([[336, 134], [326, 142], [312, 146], [298, 146]], 26, (t) => 76 + t * 34, () => 10, 96, 0.55, 3)
const NAPE = rimmed([curveOf(HEAD, 0), curveOf(HEAD, 1)], 16, 3, 1, 97, 1)
const CHIN = ruff([[301, 141.6], [293, 140.6], [286, 136.6], [280.6, 131.4]], 20, (t) => 98 + t * 12, () => 7.4, 98, 0.5, 1.5)

// Nariz com volume: o plano de cima, as asas das narinas e o filtro que desce até o lábio.
const NOSE = 'M265.8 112.6C266.6 110.2 270.4 109 273.2 110.6C274 113.4 271.6 116.4 268.6 116.9C266.4 116.6 265.2 114.6 265.8 112.6Z'
const NOSE_TOP = 'M266.6 112.2Q269.4 109.9 272.6 111.1Q271.4 112.6 268.8 112.9Z'
const NOSE_WING = 'M271.4 113.4Q273.4 113.2 273 111.8Q273.6 114.6 270.4 116.2Z'
const NOSE_PEBBLES = Array.from({ length: 12 }, (_, k): Pt => [267 + noise(k + 610) * 5, 111 + noise(k + 640) * 4])

// Fios grisalhos de dez anos ou mais, na sobrancelha, na bochecha e em volta do nariz, e as cicatrizes velhas de rua.
const frost = (x0: number, y0: number, w: number, h: number, count: number, seed: number) => Array.from({ length: count }, (_, k) => {
  const [x, y] = [x0 + noise(seed + k) * w, y0 + noise(seed + k + 40) * h]
  const a = (FLOW(x, y) * Math.PI) / 180
  return `M${num(x)} ${num(y)}l${num(Math.cos(a) * 2.4)} ${num(Math.sin(a) * 2.4)}`
}).join('')
const GRIZZLE = frost(282, 95, 18, 5, 20, 300) + frost(284, 113, 14, 6, 14, 360) + frost(271, 99, 8, 9, 14, 420)
const OLD_SCARS = 'M273.6 99.6Q275.6 101 276 103.8M306 110.6Q309 110.6 311.4 108.8M319 118.4Q321.6 119 322.4 121.4'

/** A cabeça de pelo, sem olhos nem boca; children é o que fica dentro da silhueta (feridas, marcas). */
export function Face({ s, children }: { s: number; children: ReactNode }) {
  const def = useDef()
  const [fur, cream] = [tabby(FUR[s]), white(CREAM[s])]
  return (
    <g>
      <g className="neko-ruff">
        <path d={JOWL.shade} fill={fur.deep} />
        <path d={JOWL.fill} fill={fur.dark} />
        <path d={JOWL.glint} fill={fur.light} opacity={0.8} />
      </g>
      <Fringe of={NAPE} color={fur.dark} moon={0.4} />
      <path d={CHIN.fill} fill={cream.dark} />
      <path d={HEAD_PATH} fill={fur.skin} />
      <g clipPath={def.url('neko-head-clip')}>
        <Fur of={COAT} tones={fur} />
        <path d={RISKS} fill={STRIPE} opacity={0.8} />
        <Fur of={MARKS} tones={INK} />
        <path d={pathOf(MUZZLE)} fill={cream.skin} />
        <Fur of={SNOUT} tones={cream} />
        <path d={rim('shade')} fill={cream.deep} opacity={0.5} />
        <path d={rim('fill')} fill={cream.light} />
        {/* Órbitas no fundo, o coxim estufado e o alto da testa acesos; a boca corta o focinho em dois. */}
        <Soft at={[291, 108]} r={[12, 6]} turn={-8} opacity={0.7} />
        <Soft at={[274, 105]} r={[5, 5]} opacity={0.6} />
        <Soft at={[282, 129]} r={[14, 4]} turn={30} opacity={0.5} />
        <Soft at={[306, 142]} r={[30, 9]} turn={-10} opacity={0.8} />
        <Soft at={[277, 117]} r={[8, 5]} light opacity={0.8} />
        <Soft at={[290, 95]} r={[14, 5]} turn={-14} light opacity={0.4} />
        <Soft at={[304, 119]} r={[12, 8]} turn={16} light opacity={0.35} />
        <path d={RINGS} fill={cream.light} opacity={0.85} />
        <path d={GRIZZLE} fill="none" stroke="#F4F0E8" strokeWidth={0.4} strokeLinecap="round" opacity={0.75} />
        <path d={OLD_SCARS} fill="none" stroke="#D8B8A0" strokeWidth={0.9} strokeLinecap="round" opacity={0.8} />
        {children}
      </g>
      <path d={NOSE} fill={s === 3 ? '#B8948E' : '#C98A84'} stroke="#5A2E2A" strokeWidth={0.4} />
      <path d={NOSE_WING} fill="#8A4E4A" opacity={0.7} />
      <path d={NOSE_TOP} fill="#F2C4BC" opacity={0.6} />
      <path d={NOSE_PEBBLES.map(([x, y]) => `M${num(x)} ${num(y)}h.1`).join('')} stroke="#8E5550" strokeWidth={0.45} strokeLinecap="round" opacity={0.7} />
      <path d="M268.8 116.9Q269 118 268.4 119" fill="none" stroke="#5A2E2A" strokeWidth={0.5} strokeLinecap="round" />
    </g>
  )
}

// Orelha de perto: a concha em pé, com a bolsa de Henry (a dobra da borda de fora), o fundo escuro e os pelos longos de
// dentro; a borda fina deixa a lua passar, rosada. A de lá aparece de frente, atrás da testa.
const EAR: Shape = { start: [313, 90], segs: [[[317, 77], [326, 66], [338, 58]], [[342, 70], [342, 84], [337, 100]], [[329, 97], [321, 94], [313, 90]]] }
const FAR_EAR: Shape = { start: [276, 98], segs: [[[276, 84], [279, 72], [285, 62]], [[293, 68], [298, 78], [301, 88]], [[292, 90], [283, 93], [276, 98]]] }
export const EAR_PATH = pathOf(EAR)
export const FAR_EAR_PATH = pathOf(FAR_EAR)
const TORN_EAR = 'M313 90C317 77 324 68 329.6 63.6C330.6 66 331.4 68 331 70.6C333 69 334 66 334.8 62.6L336.4 60.8L338 58C342 70 342 84 337 100C329 97 321 94 313 90Z'
const SHELL = 'M319 88C322 78.4 329 70 335.6 65C338 75 337.6 86 333.6 95C328 93.4 323 91 319 88Z'
const FAR_SHELL = 'M279.4 93.6C279.4 84 281.4 75.4 285.4 68.4C290.4 73.4 293.6 80 295.6 87.4C290 88.6 284 90.6 279.4 93.6Z'
// O pelo curto das costas da orelha aparece na borda em volta da concha, deitado para a ponta.
const earFur = (ear: Shape, shell: Pt[], box: number[], lean: number, seed: number) => pelt(box, () => lean, { step: 1.9, len: () => 3.4, seed, width: 0.5, within: except(insideOf(ear), insideOf(closed(shell))), lit: litBy((x) => 0.5 + (x - box[0]) * 0.008, []) })
const EAR_FUR = earFur(EAR, [[318.4, 88.6], [324, 77], [335.8, 64.4], [337.8, 80], [334, 95.6], [326, 93]], [310, 56, 344, 102], -62, 111)
const FAR_FUR = earFur(FAR_EAR, [[279, 94], [280.8, 78], [285.4, 67.8], [292, 76], [296, 87.6], [287, 90]], [274, 60, 303, 99], -80, 112)
const CANAL = 'M321.6 90C325 86.6 331 88 334 94.4C329.6 95.6 325 93.4 321.6 90Z'
const CARTILAGE = 'M322.6 87.4Q327 83 333.6 83.4M325 83.6Q328.6 79.6 334.6 79.4M331 94Q331.4 88 336 82'
const VEINS = 'M331 90Q331.6 80 334.4 70M331.6 84Q329.4 80 329.6 76.4M332.6 79Q334.6 77 335.6 74.6'
const TUFTS = ruff([[317, 90], [320, 91.4], [324, 93], [329, 95]], 18, (t) => -62 + t * 22, (t) => 17 - t * 5, 101, 0.3, 1.4)
const FAR_TUFTS = ruff([[280, 95], [284, 93], [290, 91], [296, 89.4]], 14, (t) => -78 + t * 10, () => 12, 102, 0.26, 1)
const EAR_BACK = rimmed([curveOf(EAR, 0), curveOf(EAR, 1)], 13, 1.8, -1, 103, 0.7)
const FAR_BACK = rimmed([curveOf(FAR_EAR, 0), curveOf(FAR_EAR, 1)], 11, 1.6, -1, 104, 0.7)

export function Ear({ s, near }: { s: number; near: boolean }) {
  const fur = tabby(near ? FUR[s] : FUR[Math.min(4, s + 2)])
  const [edge, coat, shell, tufts] = near ? [EAR_BACK, EAR_FUR, SHELL, TUFTS] : [FAR_BACK, FAR_FUR, FAR_SHELL, FAR_TUFTS]
  return (
    <>
      <Fringe of={edge} color={fur.dark} moon={near && s < 2 ? 0.5 : 0} />
      <path d={!near ? FAR_EAR_PATH : s >= 2 ? TORN_EAR : EAR_PATH} fill={fur.skin} stroke={EDGE} strokeWidth={0.7} strokeLinejoin="round" />
      {/* Rasgada, a borda perde a ponta, e com ela o pelo dali. */}
      {(!near || s < 2) && <Fur of={coat} tones={fur} />}
      <path d={shell} fill={near ? '#B87A74' : '#94605A'} />
      {near && (
        <>
          <path d="M332 70C336.6 78 337 88 333.6 95C338 88 339 74 335.6 65Z" fill="#F0B4A6" opacity={0.6} />
          <path d={CANAL} fill="#3A1C18" opacity={0.75} />
          <path d={CARTILAGE} fill="none" stroke="#8A4A46" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
          <path d={VEINS} fill="none" stroke="#A04A50" strokeWidth={0.35} strokeLinecap="round" opacity={0.6} />
          <path d="M340.4 82.6C336.8 84 336.4 88.6 339 91.6C340.4 89 340.8 86 340.4 82.6Z" fill="#3E2C20" />
        </>
      )}
      <path d={tufts.fill} fill="#EDE4D4" opacity={near ? 0.85 : 0.55} />
      <path d={tufts.shade} fill="#8A6A5C" opacity={0.4} />
    </>
  )
}
