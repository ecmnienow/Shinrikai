import type { ReactNode } from 'react'
import { noise, useDef, type Pt } from '../../battle/art'
import { DUSK, EDGE, FRONT_LEG, FUR, HIND_LEG, MOONLIGHT, SHADE, UNDERCOAT } from './coat'
import { blade, edgeFur, flowOf, join, litBy, pelt, relief, type Mass } from './fur'
import { Masses } from './Masses'

type Kind = 'front' | 'hind'

// Dedos de cada pé: a borda entre eles, a unha de cada um, a almofada que toca o chão e o esporão, que fica acima do pé da
// frente, por dentro do punho.
type Paw = { toes: string; claws: string; pads: string; knuckles: string; crease: string }

const FRONT_PAW: Paw = {
  toes: 'M315.2 293.4C314.6 296 314.6 298.4 315.2 300.6M318.8 291.6C318.6 294.6 318.8 298 319.6 300.6M323.4 291.8C323.8 294.8 324.2 298 325.2 300.4',
  claws: 'M311.6 298.2C309.8 298.4 308.6 299.4 308 301C309.6 301 311.2 300.8 312.4 300.2ZM315.4 299C313.8 299.2 312.8 300.2 312.4 301.6C313.8 301.6 315.4 301.4 316.6 300.6ZM320 299.2C318.6 299.4 317.6 300.4 317.4 301.7C318.8 301.7 320.2 301.4 321.2 300.6ZM325.8 299C324.6 299.4 324 300.2 323.8 301.3C325 301.3 326.2 301 327 300.3Z',
  pads: 'M313 300.4C317 301.8 325 301.8 329.4 300.4L328 299.4H314Z',
  knuckles: 'M312.8 294.8Q314.2 293.2 316 293M316.8 292.4Q318.6 291 320.6 291.2M321.6 291.2Q323.6 290.6 325.4 291.8',
  crease: 'M333.6 275.6C332.6 277.4 330.8 278.2 329.2 280.4',
}
const HIND_PAW: Paw = {
  toes: 'M497.2 293.4C496.6 296 496.6 298.4 497.2 300.6M500.8 291.6C500.6 294.6 500.8 298 501.6 300.6M505.4 291.8C505.8 294.8 506.2 298 507.2 300.4',
  claws: 'M493.8 298.2C492 298.4 490.8 299.4 490.2 301C491.8 301 493.4 300.8 494.6 300.2ZM497.4 299C495.8 299.2 494.8 300.2 494.4 301.6C495.8 301.6 497.4 301.4 498.6 300.6ZM502 299.2C500.6 299.4 499.6 300.4 499.4 301.7C500.8 301.7 502.2 301.4 503.2 300.6ZM507.8 299C506.6 299.4 506 300.2 505.8 301.3C507 301.3 508.2 301 509 300.3Z',
  pads: 'M495 300.4C499 301.8 507 301.8 511.4 300.4L510 299.4H496Z',
  knuckles: 'M494.8 294.8Q496.2 293.2 498 293M498.8 292.4Q500.6 291 502.6 291.2M503.6 291.2Q505.6 290.6 507.4 291.8',
  crease: 'M515.4 262.6C513.6 263.4 512.6 265.4 512.4 268M511.6 284C511.8 287 512 289.6 511.4 292.6',
}

/*
 * Relevo sob o pelo curto. Na da frente: o tríceps, o extensor do antebraço, o tendão que desce atrás do osso até o
 * carpo e os metacarpos. Na de trás: o quadríceps, a panturrilha, a cova entre ela e o tendão de Aquiles e o jarrete.
 */
const FRONT_FORM = {
  hollows: [[343, 224, 5, 16, 24, 0.7], [334, 256, 2.4, 14, 4, 0.8], [322, 278, 2, 8, 12, 0.6], [330, 290, 3, 6, 0, 0.7]] as Mass[],
  swells: [[329, 226, 7, 17, 4, 0.8], [326, 254, 3, 16, 4, 0.9], [327, 274, 3, 4, 0, 0.8], [318, 294, 5, 3, -14, 0.9]] as Mass[],
  flow: flowOf([[322, 214, 82], [336, 216, 74], [324, 240, 84], [334, 244, 96], [325, 262, 84], [328, 280, 104], [318, 294, 160], [328, 296, 120]], 11),
}
const HIND_FORM = {
  hollows: [[510, 246, 3.4, 16, -14, 0.8], [482, 224, 4, 16, -6, 0.45], [506, 280, 1.8, 12, 4, 0.7], [512, 292, 3, 6, 0, 0.7], [500, 240, 4, 10, -40, 0.3]] as Mass[],
  swells: [[492, 220, 10, 18, -20, 0.9], [503, 250, 4, 12, -38, 0.7], [516, 238, 3, 18, 8, 0.6], [509, 268, 3, 8, 4, 0.9], [500, 294, 5, 3, -14, 0.9]] as Mass[],
  flow: flowOf([[484, 212, 72], [504, 206, 70], [482, 232, 58], [496, 246, 46], [512, 230, 96], [508, 258, 70], [508, 278, 98], [500, 294, 160], [510, 296, 120]], 11),
}

const line = (...p: Pt[]) => p
const shortCoat = (box: number[], form: typeof FRONT_FORM, seed: number) => pelt(box, form.flow, {
  step: 3, seed, width: 0.75, len: (_, y) => 6.4 - Math.max(0, y - 240) * 0.045,
  lit: litBy((_, y) => 0.4 + Math.min(0.2, Math.max(0, y - 214) / 160), relief(form.swells, form.hollows)),
})

// Pluma comprida atrás do antebraço, no jarrete e no calção da coxa; penugem rente no resto da silhueta e entre os dedos.
const tuftsAt = (list: [number, number, number, number][], w: number) => join(...list.map(([x, y, a, l], k) => blade(x, y, a, l, w, k % 2 ? 0.2 : 0.06)))
const FRONT_EDGE = [
  edgeFur([line([349, 226], [346, 234], [340, 238], [336, 244])], 15, 8, 1, 811, 1.2),
  edgeFur([line([336, 244], [331.5, 250], [330.5, 260], [331.5, 268.5])], 14, 4.2, 1, 831, 0.9),
  edgeFur([line([322, 258], [319, 244], [318, 226], [322, 210])], 16, 3, -1, 851, 0.8),
]
const HIND_EDGE = [
  edgeFur([line([520, 196], [525, 206], [524, 220], [521, 232])], 16, 7.4, 1, 871, 1.2),
  edgeFur([line([521, 232], [519, 242], [518, 252], [516.5, 259])], 13, 4.4, 1, 891, 0.9),
  edgeFur([line([492, 249], [487, 245], [482, 242], [479, 237])], 9, 4, -1, 911, 0.9),
  edgeFur([line([479, 237], [474, 228], [474, 216], [478, 204])], 12, 5, -1, 921, 1),
]
const FRONT_TUFTS = tuftsAt([[315.6, 297.6, 116, 4], [319.4, 297.4, 104, 4], [324.6, 297.4, 96, 4], [332.6, 277, 72, 6], [331.6, 279, 84, 5]], 0.8)
const HIND_TUFTS = tuftsAt([[497.6, 297.6, 116, 4], [501.4, 297.4, 104, 4], [506.6, 297.4, 96, 4], [515.4, 262, 64, 6], [514, 266, 82, 5]], 0.8)

// Lama e poeira da estrada, que sobem pelas patas conforme a luta se arrasta.
const mudOf = (x: number, seed: number) => Array.from({ length: 46 }, (_, k) => {
  const y = 300 - 26 * noise(seed + k) ** 2.2
  return blade(x + (noise(seed + k + 60) - 0.5) * (y > 290 ? 15 : 8), y, -84 + 30 * (noise(seed + k + 120) - 0.5), 3 + 4 * noise(seed + k + 180), 1.4)
}).join('')
const MUD = { front: mudOf(321, 941), hind: mudOf(503, 961) }
const MUDDY = [0, 0.18, 0.4, 0.6, 0.6]

const LEGS = {
  front: {
    part: FRONT_LEG,
    paw: FRONT_PAW,
    form: FRONT_FORM,
    edge: FRONT_EDGE,
    tufts: FRONT_TUFTS,
    coat: shortCoat([314, 204, 352, 300], FRONT_FORM, 31),
    tendon: 'M334.4 246C332 254 331.6 262 332.4 269M326.6 280C326 285 323.4 288.6 320 291',
  },
  hind: {
    part: HIND_LEG,
    paw: HIND_PAW,
    form: HIND_FORM,
    edge: HIND_EDGE,
    tufts: HIND_TUFTS,
    coat: shortCoat([472, 194, 526, 300], HIND_FORM, 47),
    tendon: 'M519.4 236C517.4 246 516.4 254 514.6 261M509.6 270C509 279 507.6 286 505 291',
  },
}

export function LegDefs() {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('kitsune-limb')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={DUSK} stopOpacity={0.34} />
        <stop offset=".34" stopColor={DUSK} stopOpacity={0.04} />
        <stop offset=".62" stopColor="#FFFFFF" stopOpacity={0.28} />
        <stop offset="1" stopColor={DUSK} stopOpacity={0.2} />
      </linearGradient>
      {/* Sombra da barriga no alto (mesma altura em todas, para emendar com o corpo) e meia de fumaça no pé. */}
      <linearGradient id={def.id('kitsune-stocking')} gradientUnits="userSpaceOnUse" x1="0" y1="214" x2="0" y2="301">
        <stop offset="0" stopColor="#3A3450" stopOpacity={0.7} />
        <stop offset=".32" stopColor={DUSK} stopOpacity={0.44} />
        <stop offset=".56" stopColor={DUSK} stopOpacity={0.04} />
        <stop offset=".78" stopColor="#5A4A4A" stopOpacity={0.12} />
        <stop offset="1" stopColor="#4A3A3C" stopOpacity={0.5} />
      </linearGradient>
      <radialGradient id={def.id('kitsune-contact')}>
        <stop offset="0" stopColor="#0E0A10" stopOpacity={0.6} />
        <stop offset=".5" stopColor="#0E0A10" stopOpacity={0.28} />
        <stop offset="1" stopColor="#0E0A10" stopOpacity={0} />
      </radialGradient>
      {(['front', 'hind'] as Kind[]).map((kind) => <clipPath key={kind} id={def.id(`kitsune-${kind}-clip`)}><path d={LEGS[kind].part.d} /></clipPath>)}
    </>
  )
}

/** Pata com pelo curto sobre o músculo; far é a do lado de lá, a mesma deslocada e na sombra do corpo. */
export function Leg({ kind, s, far = false, children }: { kind: Kind; s: number; far?: boolean; children?: ReactNode }) {
  const def = useDef()
  const { part, paw, form, edge, tufts, coat, tendon } = LEGS[kind]
  const [dx, dy] = far ? [kind === 'front' ? 22 : -22, -3] : [0, 0]
  const fill = far ? SHADE[s] : FUR[s]
  const fur = join(...edge.map((e) => e.fill))
  return (
    <g className={`kitsune-leg ${kind} ${far ? '' : 'near'}`} style={{ transformOrigin: `${part.origin[0] + dx}px ${part.origin[1] + dy}px` }}>
      <g transform={far ? `translate(${dx} ${dy})` : undefined}>
        <path d={fur} fill={fill} />
        <path d={fur} fill={def.url('kitsune-stocking')} />
        <path d={paw.pads} fill="#2A1E22" />
        <path d={part.d} fill={fill} stroke={EDGE} strokeWidth={0.5} strokeOpacity={0.4} />
        <g clipPath={def.url(`kitsune-${kind}-clip`)}>
          <path d={part.d} fill={def.url('kitsune-limb')} />
          <Masses list={form.hollows} fill={def.url('kitsune-occlusion')} grow={1.4} />
          <Masses list={form.swells} fill={def.url('kitsune-muscle')} grow={1.3} />
          <path d={coat.deep} fill={DUSK} opacity={0.14} />
          <path d={coat.dark} fill={UNDERCOAT} opacity={0.32} />
          <path d={coat.light} fill="#FFFFFF" opacity={0.5} />
          <path d={part.d} fill={def.url('kitsune-stocking')} />
          <path d={coat.bright} fill={MOONLIGHT} opacity={far ? 0.2 : 0.5} />
          <path d={MUD[kind]} fill="#4A3A34" opacity={MUDDY[s]} />
          <path d={tendon} fill="none" stroke={DUSK} strokeWidth={1} strokeLinecap="round" opacity={0.3} />
          <path d={tendon} transform="translate(-1 -.4)" fill="none" stroke="#FFFFFF" strokeWidth={0.7} strokeLinecap="round" opacity={0.4} />
        </g>
        <path d={paw.crease} fill="none" stroke="#4A3C40" strokeWidth={0.6} strokeLinecap="round" opacity={0.5} />
        <path d={paw.toes} fill="none" stroke="#3E3236" strokeWidth={0.8} strokeLinecap="round" opacity={0.55} />
        <path d={paw.knuckles} fill="none" stroke="#FFFFFF" strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
        <path d={tufts} fill={fill} opacity={0.9} />
        <path d={paw.claws} fill="#33262A" />
        <path d={paw.claws} fill="none" stroke="#8C7C80" strokeWidth={0.25} opacity={0.8} />
        {far && <path d={part.d} fill="#2A2640" opacity={0.26} />}
        {children}
      </g>
    </g>
  )
}

/*
 * Derrotada, ela cai de bruços, no espaço da pose (o chão fica 58 acima do da estrada). A pata de trás dobra sob a coxa e o
 * metatarso inteiro encosta na estrada, com o jarrete atrás; a da frente estica o antebraço ao lado do focinho.
 */
const LYING = {
  hind: {
    d: 'M531 222C536 229 536 239 529 243.6C522 246.8 506 246 494 246.6C484 247.2 472 248.4 466 246.4C461.6 244.4 462.4 239.4 467.4 237.2C473 235 480 236.4 488 235.4C498 234 506 228.6 511 220Z',
    coat: pelt([460, 218, 538, 249], flowOf([[524, 226, 104], [528, 238, 150], [506, 240, 178], [484, 241, 180], [468, 242, 176]], 14), {
      step: 3.2, seed: 53, width: 0.8, len: (x) => 4 + Math.max(0, x - 480) * 0.06,
      lit: litBy((_, y) => 0.94 - (y - 218) / 34, [[500, 243, 34, 4, 0, -0.4], [524, 230, 6, 8, 20, 0.3]]),
    }),
    edge: [
      edgeFur([line([511, 220], [506, 228.6], [498, 234], [488, 235.4])], 16, 4, 1, 971, 0.9),
      edgeFur([line([488, 235.4], [480, 236.4], [473, 235], [467.4, 237.2])], 14, 3, 1, 981, 0.8),
      edgeFur([line([531, 222], [536, 229], [536, 239], [529, 243.6])], 16, 6, 1, 991, 1.1),
    ],
    under: 'M466 245.6C484 246.4 508 245.4 528 242.6',
    ridge: 'M514 224C508 231 500 235 489 236.4',
    paw: 0,
  },
  front: {
    d: 'M346 220C349 231 342 241 328 244.6C312 247.8 288 246.8 268 247.6C257 248 247 249 241.8 246.8C237.4 244.8 238.2 239.8 243.2 237.6C248.8 235.4 256 236.8 264 236C282 234.4 304 232.4 318 224Z',
    coat: pelt([236, 218, 350, 249], flowOf([[340, 226, 118], [328, 240, 160], [300, 240, 180], [270, 241, 180], [246, 242, 176]], 16), {
      step: 3.2, seed: 57, width: 0.8, len: (x) => 4 + Math.max(0, x - 280) * 0.05,
      lit: litBy((_, y) => 0.94 - (y - 220) / 34, [[290, 244, 50, 4, 0, -0.4], [334, 230, 8, 8, 20, 0.3]]),
    }),
    edge: [
      edgeFur([line([318, 224], [304, 232.4], [282, 234.4], [264, 236])], 22, 4, 1, 1001, 0.9),
      edgeFur([line([264, 236], [256, 236.8], [248.8, 235.4], [243.2, 237.6])], 14, 3, 1, 1011, 0.8),
      edgeFur([line([346, 220], [349, 231], [342, 241], [328, 244.6])], 18, 8, 1, 1021, 1.2),
    ],
    under: 'M242 246C266 247 300 246.4 326 243.4',
    ridge: 'M320 226C306 233.4 286 235.6 266 237',
    // Os dedos são os mesmos da de trás, levados até a ponta desta.
    paw: -224.2,
  },
}
const LYING_TOES = 'M470.4 237C466.6 239.6 465.8 243 467.4 246M475.4 236.2C472.4 239.4 471.8 243.4 473.6 246.8M481 236C479 239.4 478.8 243.4 480.4 246.8'
const LYING_CLAWS = 'M464 240.4C461.4 240.2 459.6 241.4 458.4 243.6C460.6 244 463 243.6 464.6 242.4ZM465.4 244.2C463 244.4 461.4 245.8 460.6 248C462.8 248 465 247.4 466.4 246.2ZM471.6 245.4C469.4 246 468.2 247.4 467.8 249.4C469.8 249.2 471.8 248.2 472.8 247Z'

/** Pata dobrada no chão; far é a do lado de lá, um palmo atrás e na sombra. */
export function LyingLeg({ kind, s, far = false, children }: { kind: Kind; s: number; far?: boolean; children?: ReactNode }) {
  const def = useDef()
  const { d, coat, edge, under, ridge, paw } = LYING[kind]
  const fill = far ? SHADE[s] : FUR[s]
  return (
    <g className="kitsune-lying" transform={far ? 'translate(-20 -3)' : undefined}>
      <path d={d} transform="translate(-2 3)" fill="#0E0A10" opacity={0.3} />
      <path d={join(d, ...edge.map((e) => e.fill))} fill={fill} />
      <path d={coat.deep} fill={DUSK} opacity={0.16} />
      <path d={coat.dark} fill={UNDERCOAT} opacity={0.36} />
      <path d={coat.light} fill="#FFFFFF" opacity={0.5} />
      <path d={under} fill="none" stroke="#3A3450" strokeWidth={4} strokeLinecap="round" opacity={0.26} />
      <path d={d} fill={def.url('kitsune-dawnlight')} />
      <path d={ridge} fill="none" stroke="#FFE4C4" strokeWidth={1} strokeLinecap="round" opacity={0.6} />
      <g transform={`translate(${paw} .3)`}>
        <path d={LYING_TOES} fill="none" stroke="#3E3236" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
        <path d={LYING_CLAWS} fill="#33262A" stroke="#8C7C80" strokeWidth={0.25} />
      </g>
      {far && <path d={d} fill="#2A2640" opacity={0.34} />}
      {children}
    </g>
  )
}
