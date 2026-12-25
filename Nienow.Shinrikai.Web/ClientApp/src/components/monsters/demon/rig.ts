import type { Pt } from '../../battle/art'
import { drawArm, gashed, onUpperArm, roaming, turnAt } from './arm'
import { lerp, minus, mix3, mixPt, p2, plateau, plus, ramp, times, unit, type V3 } from '../body/kin'
import { BACK_LINES, BACK_PLATES, onPalm } from './detail/knuckles'
import { DORSAL, LASH, SEAMED } from './detail/lash'
import { MEMBRANE, MEMBRANE_PAINT } from './detail/membrane'
import { drawMouth } from './detail/mouth'
import { shape, type Detail, type Tone } from './detail/pen'
import { RELIEF } from './detail/relief'
import { VEINS } from './detail/veins'
import { WOUNDS } from './detail/wounds'
import { drawEye } from './eye'
import { drawFire, drawTrails, trailTimes } from './fire'
import type { Ink } from './ink'
import { dusk, HEAT, HUES, lit, molten, shade, toned, type Hue, type Shade } from './look'
import { drawMane } from './mane'
import { blaze, eyelid, fury, gaze, limp, poseAt, surge, tailAt, wear, wingAt, type Mood } from './motion'
import { drawFlames } from './flames'
import { drawNeck, neckOf } from './neck'
import { digits, facing, flex, forearm, grip, KEPT, limb, limbsOf, nape, outline, parse, parted, placed as sided, refined, rim, skinned, spurred, strands, type Limb, type Outline, type Skin } from './skin'
import { BONES, framed, mixed, type Bone, type Frame, type Side } from './skeleton'
import { about, apply, lift, mul, project, rotate, spin, type Mat } from './space'
import { crossed, faced, flank, halved, HALVES_OF, HEM_ART, homeOf, straddles, HALVES_ART, LEGS_ART, onTorso, SHOULDER_ART, sprouted, TORSO_ART, tube, tubeEdge, tubeSides, lineAt, sectionAt, turnedSkin } from './torso'
import { FLANK } from './flank'
import { crestOf, flankFacing, flanksOf, laid, poseTail, pulled, pullOf, SPAN, STILL_TAIL, sweep, tailed, tubeOf, turned, type TailSkin } from './tail'
import { behind, hemmed, onThroat, withdrawn, repeated, swung, edgeOf, throatFill, throatOf } from './throat'
import { TRACE } from './trace'
import { drawTresses } from './tresses'
import { curled, headRelief, HORN_L, HORN_R, hornRelief, sheened, slide, spineOf, twist, type Horn, type Relief, type Sheen } from './volume'
import { crowned, poseWing, stretch, WING_LAYERS, winged } from './wing'
import { drawDebris, exposed, openings, snapped, spread } from './wounds'

/*
 * Rig do dragão demoníaco: a cada quadro calcula o esqueleto no espaço, leva a pele de cada parte com ele, projeta na tela
 * e ilumina escama por escama. Os traços do desenho são marcados com data-r: parte.camada.número.
 */
const TRUNK: Bone[] = ['pelvis', 'spine', 'chest', 'collar', 'clavL', 'clavR', 'thighL', 'tibiaL', 'metaL', 'footL', 'toesL', 'thighR', 'tibiaR', 'metaR', 'footR']
const NECK: Bone[] = ['collar', 'neck1', 'neck2', 'skull', 'jaw']
/** Ombro e braço seguem a junta, e não o giro do tronco: o desenho só os mostra deste lado. */
const cap = (side: Side, b: Bone): Limb => ({ ...BONES[b], of: (f) => mixed(f[b], f.cap[side], f.loose) })
const shoulder = (side: Side) => [cap(side, 'collar'), cap(side, 'chest'), cap(side, `clav${side}`), ...limbsOf(side, 'arm', 'fore')]
/**
 * Os chifres nascem da cervical, no meio da juba, e são do pescoço o tempo todo: presos também à cabeça, a raiz subiria para a nuca
 * quando ele se vira. root é a raiz no desenho, de cada lado do pescoço, e aside, onde ela fica quando ele está de perfil.
 */
const NEAR = { root: lift(394, 160, 52), aside: lift(357, 187, 52) }
const FAR = { root: lift(290, 160, 52), aside: lift(341, 180, 20), size: 0.86 }
const nearHorn = (f: Frame) => grip(NAPE, f)
const farHorn = (f: Frame) => mul(f.stem, about(spin([0, 0, 1], -14 * f.bow), FAR.root))
const [NEAR_SPINE, FAR_SPINE] = [spineOf(HORN_R), spineOf(HORN_L)]
/** Quanto um osso já girou no plano da tela, em graus. */
const tilt = (m: Mat) => {
  const [x, y] = rotate(m, [1, 0, 0])
  return (Math.atan2(y, x) * 180) / Math.PI
}
/**
 * O chifre de cá do desenho, a partir de root, curvado pelo rumo da cabeça: na imagem a ponta corre quase paralela ao focinho, e follow é
 * o quanto ela acompanha o crânio; a base continua de pé sobre a cervical.
 */
const UPRIGHT = 24
function hooked(f: Frame, root: V3, size: number, follow: number): V3[] {
  const [low, high] = [UPRIGHT + 0.25 * tilt(nearHorn(f)), follow * tilt(f.skull)]
  const line = [root]
  for (let i = 1; i < NEAR_SPINE.length; i++) {
    const step = rotate(spin([0, 0, 1], lerp(low, high, (i / (NEAR_SPINE.length - 1)) ** 1.2)), minus(NEAR_SPINE[i], NEAR_SPINE[i - 1]))
    line.push(plus(line[i - 1], times(step, size)))
  }
  return line
}
/** A espinha do de cá quando ele se vira ou olha adiante; caído, o chifre vai com o crânio. */
function nearSpine(f: Frame, fallen: number): V3[] {
  const base = nearHorn(f)
  const root = apply(base, plus(NEAR_SPINE[0], times(minus(NEAR.aside, NEAR.root), ramp(f.side, 0, 0.8))))
  const bent = hooked(f, root, 1, 0.9)
  const turned = Math.max(ramp(f.side, 0, 0.6), f.bow)
  return NEAR_SPINE.map((p, i) => mix3(mix3(plus(root, rotate(base, minus(p, NEAR_SPINE[0]))), bent[i], turned), apply(f.skull, p), fallen))
}
/**
 * A espinha do de lá na virada. Em pé, ele cruzaria por cima do focinho: deita-se atrás da cabeça enquanto a raiz dá a volta no pescoço
 * e só se levanta, com a curva do outro, quando ela já está atrás dele.
 */
function farSpine(f: Frame): V3[] {
  const { side } = f
  const [a, b] = [FAR_SPINE.map((p) => apply(farHorn(f), p)), hooked(f, apply(nearHorn(f), FAR.aside), FAR.size, 0.74)]
  const around = (ramp(side, 0, 0.4) * Math.PI) / 2
  const [near, far] = [Math.sin(around), Math.cos(around)]
  const axis = apply(f.stem, lift(342, 160, 52))[0]
  const [down, up] = [spin([0, 0, 1], 78 * ramp(side, 0, 0.26)), spin([0, 0, 1], 46 * ramp(side, 0.95, 0.45))]
  // Deitado, ele aponta para longe de nós.
  const k = 1 - 0.72 * plateau(side, 0.04, 0.24, 0.5, 0.92)
  const root: V3 = [axis + (a[0][0] - axis) * far + (b[0][0] - axis) * near, lerp(b[0][1], a[0][1], far), lerp(b[0][2], a[0][2], far)]
  return a.map((p, i) => plus(root, times(mix3(rotate(down, minus(p, a[0])), rotate(up, minus(b[i], b[0])), ramp(side, 0.18, 0.42)), k)))
}
/**
 * No desenho os chifres nascem da juba: presos à cabeça, se soltariam dela a cada aceno. O de cá sai da pele da nuca, sem escorregar
 * sobre ela, e só na queda vai com o crânio.
 */
const NAPE = skinned('M391 160', NECK.map(nape))
const HORN = [{ ...BONES.skull, of: nearHorn }, limb('skull')]
/**
 * O do lado de lá nasce atrás do pescoço: mais perto de nós do que isto, a base passaria para a frente do peito quando o corpo
 * gira. Na queda ele fica com o pescoço: o crânio o levaria para baixo do queixo.
 */
const FAR_HORN = [{ ...BONES.skull, of: farHorn, from: lift(296, 172, 50), to: lift(276, 76, 74), depth: 8 }]
function holdHorn({ bone, weight }: Skin, fallen: number) {
  bone.forEach((b, i) => (weight[i] = b ? fallen : i % KEPT ? 0 : Math.max(1e-9, 1 - fallen)))
}
/** Os dois cantos da base do chifre de cá. */
const STUB = skinned('M382 146L399 168', HORN, 4, hornRelief(HORN_R))
const RIGS = {
  hornL: FAR_HORN,
  torso: TRUNK.map(limb),
  halves: TRUNK.map(limb),
  chipsL: [cap('L', 'collar'), cap('L', 'clavL')],
  chipsR: [cap('R', 'collar'), cap('R', 'clavR')],
  legs: TRUNK.map(limb),
  bicepL: [cap('L', 'clavL'), ...limbsOf('L', 'arm', 'fore')],
  upperL: shoulder('L'),
  upperR: shoulder('R'),
  nape: NECK.map(nape),
  head: NECK.map(nape),
  gorge: NECK.map(nape),
  gullet: NECK.map(nape),
  stub: NECK.map(nape),
  bib: TRUNK.map(limb),
  padL: [cap('L', 'collar'), cap('L', 'clavL'), ...limbsOf('L', 'arm')],
  padR: [cap('R', 'collar'), cap('R', 'clavR'), ...limbsOf('R', 'arm')],
  hornR: HORN,
  foreL: forearm('L'),
  foreR: forearm('R'),
  backR: forearm('R'),
  elbowR: [limb('armR'), parted('foreR', 'armR'), limb('handR'), ...digits('R')],
  spurL: spurred('L', [141, 328], [152.6, 312]),
  spurR: spurred('R', [454, 330], [442, 314]),
}
export type Part = keyof typeof RIGS | 'hem' | 'rump' | 'tailA' | 'tailB' | 'trunk'
/** A lava e a escama de cima do cotovelo de cá ficam no braço quando o antebraço troca de rumo. */
const [ELBOW_VEIN, ...FORE_VEINS] = TRACE.foreR.lava.split(/(?=[Mm])/)
const [ELBOW_SCALE, ...FORE_SCALES] = TRACE.foreR.scale.split(/(?=[Mm])/)
const { throat: THROAT, ...HEAD } = TRACE.head
const THROATS = THROAT.split(/(?=[Mm])/)
const ART: Record<string, Record<string, string>> = { ...TRACE, hornL: Object.fromEntries(Object.entries(TRACE.hornL).map(([layer, d]) => [layer, refined(d)])), head: HEAD, gorge: { throat: THROATS.slice(0, 4).join('') }, stub: { throat: THROATS[4] }, bib: { throat: THROATS.slice(5).join('') }, gullet: { throat: THROATS.map(repeated).join('') }, foreR: { ...TRACE.foreR, scale: FORE_SCALES.join(''), lava: FORE_VEINS.join('') }, elbowR: { scale: ELBOW_SCALE, lava: ELBOW_VEIN }, backR: { scale: BACK_PLATES }, torso: TORSO_ART, halves: HALVES_ART, hem: HEM_ART, chipsL: SHOULDER_ART.L, chipsR: SHOULDER_ART.R, legs: LEGS_ART }
const partOf = (part: Part, d: string): Part => (part === 'trunk' ? (onTorso(d) ? 'torso' : 'legs') : part === 'foreR' && onUpperArm(d) ? 'elbowR' : part === 'head' && onThroat(d) ? 'gorge' : part)
/** gullet são as escamas repetidas embaixo da garganta, que só aparecem de lado, stub, os pedaços que o desenho mostra ali, e bib, o pé dela, que assenta no peito e vira com ele. */
const isThroat = (part: Part) => part === 'gorge' || part === 'gullet' || part === 'stub'
/** Camadas iluminadas escama por escama; as outras vão inteiras. */
const isHue = (layer: string): layer is Hue => layer in HUES

type Mark = { key: string; layer: string; from: number; to: number; at: Pt; palm?: boolean; base?: [number, number, number]; still?: Shade }
type Sheet = { part: Part; skin: Skin | TailSkin; marks: Mark[]; edge?: Uint8Array; sheen?: Sheen }
const awayFrom = ([jx, jy]: Pt) => (x: number, y: number) => Math.hypot(x - jx, y - jy) > 44
/** Partes que passam na frente do corpo ganham um fio de luz, menos onde foram cortadas: preto sobre preto, sumiriam. */
export const EDGES: Partial<Record<Part, (x: number, y: number) => boolean>> = {
  foreL: awayFrom([226, 312]),
  foreR: awayFrom([368, 306]),
  // Na palma, de onde ele nasce, o dedo da espora não tem fio.
  bicepL: (x, y) => x > 247 || (x > 243 && y > 290),
  spurL: (x, y) => x < 145.5 || (x < 165 && y < 333),
  spurR: (x, y) => x > 452.6 || (x > 436.5 && y < 338),
  head: (x, y) => y < 137 || (x < 300 && y < 146),
}
/** De lado, as lascas de cima do antebraço passam sobre o corpo, e o fio de luz delas viraria rabisco. */
const jagged = ({ rest }: Skin, i: number) => rest[i * 3] < 436 && rest[i * 3 + 1] < 340
const sizeOf = ({ p, ends }: Outline, l: number) => {
  let [sum, x, y] = [0, 0, 0]
  const [a, b] = [l ? ends[l - 1] : 0, ends[l]]
  for (let i = a, j = b - 1; i < b; j = i++) {
    sum += p[j * 3] * p[i * 3 + 1] - p[i * 3] * p[j * 3 + 1]
    x += p[i * 3] / (b - a)
    y += p[i * 3 + 1] / (b - a)
  }
  return { area: Math.abs(sum / 2), at: [x, y] as Pt }
}
/** Escama menor que isto vai num traço só com as outras miúdas da parte. */
const LONE = 40
const onTail = (part: Part): part is keyof typeof SPAN => part in SPAN
const HORNS: Partial<Record<Part, Horn>> = { hornL: HORN_L, hornR: HORN_R }
/** Partes com volume próprio (volume.ts); as outras têm o dos ossos. */
const RELIEFS: Partial<Record<Part, Relief>> = { head: headRelief, gorge: headRelief, gullet: headRelief, stub: headRelief, hornL: hornRelief(HORN_L), hornR: hornRelief(HORN_R) }
/** A última placa da barriga presa ao peito, onde ela está de frente: na virada ela passa dali para a fileira da cauda. */
const onChest = new WeakMap<TailSkin, Skin>()
function hemmedIn(d: string) {
  const skin = tailed(d, 'hem', false)
  onChest.set(skin, skinned(d, RIGS.torso))
  return skin
}
const attached = (part: Part, d: string, layer = '') => (part === 'hem' ? hemmedIn(d) : onTail(part) ? tailed(d, part, layer === 'ink') : skinned(d, RIGS[part as keyof typeof RIGS], 4, RELIEFS[part]))
const sheenOf = (part: Part, d: string) => HORNS[part] && sheened(parse(d).xy, HORNS[part])
function sheets(): Sheet[] {
  return (Object.keys({ ...SPAN, ...RIGS }) as Part[]).flatMap((part) =>
    Object.entries(ART[part]).filter(([, d]) => d).map(([layer, d]) => {
      const skin = attached(part, d, layer)
      const rest = 'rest' in skin ? skin : sweep(skin, poseTail(REST, () => STILL_TAIL))
      const loops = skin.ends.slice(0, 'loops' in skin ? skin.loops : undefined).map((_, l) => ({ l, ...sizeOf(rest, l) }))
      const split = isHue(layer) || layer === 'lava'
      const marks: Mark[] = []
      loops.forEach(({ l, area, at }) => {
        const last = marks[marks.length - 1]
        const lone = split && (layer === 'lava' || area > LONE)
        if (last && !lone && !last.key.endsWith('!')) last.to = l + 1
        else marks.push({ key: `${part}.${layer}.${l}${lone ? '!' : ''}`, layer, from: l, to: l + 1, at, palm: part === 'foreR' && layer === 'scale' && onPalm(d.split(/(?=[Mm])/)[l]), ...(isHue(layer) && { base: HUES[layer](at[1]), still: shade(facing(rest, l)) }) })
      })
      const cut = layer === 'ink' ? EDGES[part] : undefined
      const edge = cut && Uint8Array.from({ length: rest.p.length / 3 }, (_, i) => (cut(rest.p[i * 3], rest.p[i * 3 + 1]) ? 1 : 0))
      return { part, skin, marks, edge, sheen: layer === 'shine' ? sheenOf(part, d) : undefined }
    }))
}
const REST: Frame = framed({ root: [0, 0, 0], yaw: 0, turns: {}, side: 0, trail: 0, furl: 0, bow: 0, swell: { neck1: 0, neck2: 0 }, breath: 0, hands: { L: { goal: [0, 0, 0], wrist: [168, 341, 30], pole: [0, 1, 0], turn: [0, 0, 0], curl: [0, 0, 0, 0] }, R: { goal: [0, 0, 0], wrist: [418, 346, 32], pole: [0, 1, 0], turn: [0, 0, 0], curl: [0, 0, 0, 0] } }, feet: { L: { move: [0, 0, 0], heel: 0 }, R: { move: [0, 0, 0], heel: 0 } } })

/** Detalhe de uma parte: um traço só por tinta e grossura, para dezenas de miudezas não pesarem. */
type Fine = { key: string; part: Part; tone: Tone; line?: number; skin: Skin | TailSkin; at: Pt; sheen?: Sheen; whole: boolean; palm: boolean }
function details(): Fine[] {
  const groups = new Map<string, Detail[]>()
  // A lava do braço vem numa peça só, que se divide no cotovelo, e as rachaduras da cabeça descem até a garganta.
  const all = [...RELIEF, ...VEINS, ...LASH, ...BACK_LINES].flatMap((one) => (one.part === 'foreR' || one.part === 'spurR' || (one.part === 'head' && !one.line) ? one.d.split(/(?=[Mm])/).map((d) => ({ ...one, d })) : one))
  for (const one of all) {
    // O miolo claro da lava é da cabeça, mesmo onde encosta na garganta.
    const d = { ...one, part: one.part === 'head' && one.tone === 'hot' ? one.part : partOf(one.part, one.d) }
    // Os riscos que atravessam o meio do peito são cortados com as placas, e de lado só os cortados valem.
    const middle = d.part === 'torso' && !d.line && straddles(d.d)
    const copies: Detail[] = middle ? [{ ...d, part: 'halves', d: halved(d.d) }] : d.part === 'gorge' && d.tone !== 'crack' && repeated(d.d) ? [{ ...d, part: 'gullet', d: repeated(d.d) }] : []
    for (const copy of [d, ...copies]) {
      const palm = (d.part === 'foreR' || d.part === 'spurR') && onPalm(d.d)
      const key = `fine.${copy.part}.${copy.tone}.${copy.line ?? 0}${middle && copy === d ? '.whole' : palm ? '.palm' : ''}`
      groups.set(key, [...(groups.get(key) ?? []), copy])
    }
  }
  return [...groups].map(([key, list]) => {
    const [{ part, tone, line }] = list
    const drawn = list.map((one) => one.d).join('')
    const d = part === 'hornL' ? refined(drawn) : drawn
    const skin = attached(part, d)
    return { key, part, tone, line, skin, whole: key.endsWith('.whole'), palm: key.endsWith('.palm'), at: [skin.p[0], skin.p[1]], sheen: tone === 'edge' ? sheenOf(part, d) : undefined }
  })
}

/** Uma ferida na pele, camada por camada; pin acompanha o meio dela e o ponto de onde pinga. */
type Gash = { i: number; part: Part; pin: Skin | TailSkin; layers: { layer: (typeof GASH)[number]; skin: Skin | TailSkin; round: ReturnType<typeof roaming> }[] }
export const GASH = ['lip', 'raw', 'core', 'heart', 'glint'] as const
const cuts = () => WOUNDS.flatMap((w, i): Gash[] => {
  if (w.kind === 'hole') return []
  const [part, drip] = w.kind === 'snap' ? ['hornR' as const, w.from] : [partOf(w.part, shape([w.at, w.at])), w.drip ?? w.at]
  return [{ i, part, pin: attached(part, shape([w.at, drip])), layers: GASH.map((layer) => ({ layer, skin: attached(part, w[layer]), round: part === 'foreR' ? roaming(w[layer], turnAt(...w.at)) : [] })) }]
})
/** O chifre inteiro, para a ponta quebrada voltar na cura. */
const whole = new WeakMap<Skin, Float64Array>()
function chip(skin: Skin, open: number[], depth: number, moved: boolean) {
  if (!whole.has(skin)) whole.set(skin, skin.rest.slice())
  snapped(skin, moved ? skin.rest : whole.get(skin)!, open, depth)
}

/**
 * O que a cauda aberta mostra e o desenho não tem: o dorso da ponta e a ligação dela com a raiz. when diz quanto a
 * cauda já rolou quando a peça começa e acaba de aparecer, e de sumir: o dorso espera a lava da raiz sair do caminho; a ligação, os dois lados se
 * encontrarem na beirada de baixo, onde nasce escondida.
 */
const seams = () => {
  // O brilho do pé do espinho grande vem dos dois lados quando o dorso está de frente: dois pontos brancos, como olhos.
  const [spark] = TRACE.tailB.shine.split(/(?=M)/)
  return [
    { tone: 'ink' as const, skin: tailed(spark, 'tailB', false), when: [0.05, 0.2, 2, 3], dim: 1 },
    ...DORSAL.map(({ tone, d, brief }) => ({ tone, skin: laid(d, 'tailB'), when: [0.28, 0.45, ...(brief ? [0.65, 0.85] : [2, 3])], dim: 0.62 })),
    ...SEAMED.map(({ tone, d }) => ({ tone, skin: laid(d, 'seam'), when: [0.5, 0.6, 2, 3], dim: 0.84 })),
  ].map(({ tone, skin, when, dim }, i) => {
    const { at } = sizeOf(sweep(skin, poseTail(REST, () => STILL_TAIL)), 0)
    const still = skin.part === 'seam' ? shade(facing(skin, 0)) : undefined
    return { key: `seam.${i}`, tone, skin, when, at, still, base: tone === 'scale' ? times(HUES.scale(at[1]), dim) : undefined }
  })
}
/** Para onde olha o dorso quando aparece: sem pose de repouso para comparar, a luz da lava o deixaria marrom. */
const BACK: V3 = [-0.2, -0.6, 0.77]

/** O modelo é montado uma vez por página, na primeira vez que o dragão aparece. */
let model: { sheets: Sheet[]; details: Fine[]; seams: ReturnType<typeof seams>; cuts: Gash[]; wings: Record<Side, ReturnType<typeof winged>> } | null = null
export const modelOf = () => (model ??= { sheets: sheets(), details: details(), seams: seams(), cuts: cuts(), wings: { L: winged('L', { ...TRACE.wingL, ...MEMBRANE.L }), R: winged('R', { ...TRACE.wingR, ...MEMBRANE.R }) } })

const HEART: Pt = [272, 268]
/** Pinta a pose do instante t. */
/** Só os laços à vista. */
const only = (o: Outline, shown: boolean[], paint: typeof outline, from = 0, to = o.ends.length) => {
  let d = ''
  for (let l = from; l < to; l++) if (shown[l]) d += paint(o, l, l + 1)
  return d
}
/** A última placa da barriga, na fileira da cauda; o quinto ponto é o canto de cima, do lado de lá. */
const HEM = hemmedIn(HEM_ART.plate)
/** Os pontos dela que tocam a primeira placa da cauda: os de baixo, menos o fundo do V. */
const NOTCH = 5
const HEM_EDGE = parse(HEM_ART.plate).xy.flatMap(([, y], i) => (y > 380 && i !== NOTCH ? [i] : []))
const HEM_DRAWN = parse(HEM_ART.plate).xy
/**
 * Fundo preto da virilha: de lado, entre a barriga e a coxa de lá, que gira menos, apareceria uma lasca do cenário. Corre no mesmo sentido do
 * corpo liso, com quem divide o traço: ao contrário, os dois se anulariam onde se cobrem.
 */
const GROIN = skinned('M232 400L246 424L262 430L292 428L290 345L262 336L246 341L234 362', [limb('pelvis'), limb('thighL')])
/** Leva um ponto do desenho para onde a última placa da barriga foi parar, com o giro e o achatamento dela. */
function carriedBy(p: Float64Array) {
  const now = HEM_DRAWN.map((_, i) => project([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]))
  const [[ax, ay], [bx, by]] = [HEM_DRAWN, now].map((list) => [0, 1].map((c) => list.reduce((sum, spot) => sum + spot[c], 0) / list.length))
  const sum = [0, 0, 0, 0, 0, 0, 0]
  HEM_DRAWN.forEach(([x, y], i) => {
    const [dx, dy, ex, ey] = [x - ax, y - ay, now[i][0] - bx, now[i][1] - by]
    ;[dx * dx, dx * dy, dy * dy, ex * dx, ex * dy, ey * dx, ey * dy].forEach((v, k) => (sum[k] += v))
  })
  const [xx, xy, yy, ux, uy, vx, vy] = sum
  const area = xx * yy - xy * xy
  const [a, b, c, d] = [ux * yy - uy * xy, uy * xx - ux * xy, vx * yy - vy * xy, vy * xx - vx * xy].map((v) => v / area)
  return ([x, y]: Pt): Pt => [bx + a * (x - ax) + b * (y - ay), by + c * (x - ax) + d * (y - ay)]
}
/** Os cantos de fora das três últimas placas da barriga, no desenho: por eles passa a beirada da fileira. */
const ROW: Pt[] = [[238.5, 314.2], [244.1, 341.9], [249.5, 370.8]]
/** Na virada a barriga se torce entre o peito, que gira muito, e a pelve, quase nada: de cima para baixo, ela passa a seguir a última placa. */
function twisted(skin: Skin, carry: (p: Pt) => Pt, turned: number) {
  const home = homeOf(skin)
  for (let i = 0; i < skin.p.length; i += 3) {
    const k = turned * ramp(home[i + 1], 268, 372)
    if (k) skin.p.set(lift(...mixPt(project([skin.p[i], skin.p[i + 1], skin.p[i + 2]]), carry(project([home[i], home[i + 1], home[i + 2]])), k), skin.p[i + 2]), i)
  }
  return skin
}
/** O que se recolhe atrás do corpo quando ele vira. */
const FAR_SHOULDER = { padL: true, upperL: true }
/** Os laços à vista das placas cortadas: os da metade de lá, só até ela virar um fio na beirada, com o giro em until. */
const cutsOf = new WeakMap<Skin, { near: boolean; low: boolean; last: boolean }[]>()
/** Que metade é cada laço, se é das placas de baixo, que seguem a pelve e não chegam a virar, e se é da última, que na virada é desenhada à parte (hem). */
function cutOf(skin: Skin) {
  if (!cutsOf.has(skin)) cutsOf.set(skin, skin.ends.map((_, l) => {
    const [x, y] = sizeOf({ ...skin, p: homeOf(skin) }, l).at
    // O brilho das placas de cá passa um pouco do meio.
    return { near: x > sectionAt(y).middle - 6, low: y > 325, last: y > 374 && x < 292 }
  }))
  return cutsOf.get(skin)!
}
const halvesIn = (skin: Skin, { side }: Frame, until: number) => cutOf(skin).map(({ near, low, last }) => !last && (near || low || side < until))
/** Para onde olha e a que altura está, no desenho, cada placa cortada: os dois pedaços pegam a mesma luz, ou o corte apareceria. */
const uncut = new WeakMap<Skin, { n: V3; y: number }[]>()
function platesOf(skin: Skin, layer: string) {
  if (!uncut.has(skin)) {
    const rest = { ...skin, p: homeOf(skin) }
    const pieces = HALVES_OF[layer].map((of, l) => ({ of, n: facing(rest, l), ...sizeOf(rest, l) }))
    uncut.set(skin, [...new Set(HALVES_OF[layer])].map((k) => {
      const mine = pieces.filter(({ of }) => of === k)
      const area = mine.reduce((sum, piece) => sum + piece.area, 0) || 1
      return { n: unit(mine.reduce((sum, piece) => plus(sum, times(piece.n, piece.area)), [0, 0, 0] as V3)), y: mine.reduce((sum, piece) => sum + (piece.at[1] * piece.area) / area, 0) }
    }))
  }
  return uncut.get(skin)!
}
/** As seções do tronco cobertas pelo pescoço, e os laços da primeira placa do peito. */
const [UPPER, FIRST] = [[0, 1], [0]]
/** O corpo liso do tronco e as placas do flanco e das costas, que só existem com ele virado. */
const BARREL = tube(TRUNK.map(limb))
export const SIDE = FLANK.map(({ tone, d, out }, i) => {
  const skin = sided(d, TRUNK.map(limb), (x, y) => flank(x, y, out))
  return { key: `flank.${i}`, tone, skin, y: skin.rest[1] }
})
/** O que a vista de frente mostra em volta do pescoço e de perfil sobraria: to diz para onde cada ponto vai; at é o meio do contorno dele. */
type Tuck = (p: Pt, side: number, at: Pt) => Pt
const combed = new WeakMap<Skin, { home: Float64Array; middles: Pt[] }>()
function tuck(skin: Skin, side: number, to: Tuck) {
  if (!side && !combed.has(skin)) return
  if (!combed.has(skin)) combed.set(skin, { home: skin.rest.slice(), middles: skin.ends.map((_, l) => sizeOf({ ...skin, p: skin.rest }, l).at) })
  const { home, middles } = combed.get(skin)!
  skin.ends.forEach((end, l) => {
    for (let i = l ? skin.ends[l - 1] : 0; i < end; i++) skin.rest.set(to([home[i * 3], home[i * 3 + 1]], side, middles[l]), i * 3)
  })
}
/** A altura do pescoço em que a juba já cobre a nuca. */
const HAIRLINE = 197
/**
 * O preto por baixo das mechas do ombro de lá some com elas atrás do pescoço (mane.ts), e as escamas que ficavam atrás do chifre encolhem.
 * A quina da nuca, que ele também escondia, desce até a juba.
 */
const CORNER: Pt = [384, 138]
const throat: Tuck = ([x, y], side, at) => {
  if ((at[0] > 370 && at[1] > 139) || (at[0] < 270 && at[1] > 195)) return mixPt([x, y], at, ramp(side, 0.06, 0.32))
  const down = Math.max(0, 15 - 0.6 * Math.hypot(x - CORNER[0], y - CORNER[1])) * ramp(side, 0.2, 0.6)
  return [behind([x, y], side) - 0.82 * down, y + 0.57 * down]
}
/** As escamas miúdas da virilha, que de frente ficam no preto ao lado da barriga, de lado cairiam por cima das placas dela. */
const flaked: Tuck = (p, side, at) => (at[0] > 230 && at[0] < 245 && at[1] > 344 && at[1] < 380 ? mixPt(p, at, ramp(side, 0.3, 0.55)) : p)
/** Farpas de baixo do antebraço de cá, no contorno do desenho: de lado, penduradas, elas cortariam a barriga. De que ponto a que ponto, e a raiz. */
const BARBS = [[67, 70, 66], [72, 73, 71]]
function trimmed(skin: Skin) {
  for (const [from, to, root] of BARBS) for (let i = from; i <= to; i++) skin.p.copyWithin(i * 3, root * 3, root * 3 + 3)
  return skin
}
/** As lascas do ombro de lá encolhem no lugar delas. */
const chipped: Tuck = (p, side, at) => mixPt(p, at, ramp(side, 0.02, 0.15))
/** O alto da nuca, onde o chifre nascia, ficaria de pé atrás dele, e a beirada dela, em quina sobre a asa. */
const scruff: Tuck = ([x, y], side) => mixPt([x, y], [Math.min(x, 350), Math.max(y, HAIRLINE)], ramp(side, 0.2, 0.64))
/** Ao se dobrar, o antebraço tapa o pé do braço: a lava dali encurta, em vez de ser cortada. */
const sheath: Tuck = ([x, y], side) => {
  const down = 0.42 * ramp(side, 0.2, 0.5) * Math.max(0, (x - 346) * 0.354 + (y - 250) * 0.935 - 18)
  return [x - 0.354 * down, y - 0.935 * down]
}
/** O quanto o desenho do antebraço e da mão de cá está de frente para nós, de 0 (de quina) a 1. */
const flatness = (f: Frame) => Math.min(...[f.foreR, f.handR].map((m) => Math.abs(rotate(m, [0, 0, 1])[2])))
/** Ordem de pintura de frente e de lado: o braço e a asa de lá passam para trás do corpo. */
const FRONT = ['g.under', 'g.wingR', 'g.wingL', 'g.tail', 'g.hornL', 'g.bicepL', 'g.body', 'g.nape', 'g.capL', 'g.capR', 'g.head', 'g.handL', 'g.handR', 'g.over']
/** O ombro e o braço de lá passam para trás do tronco antes de alcançarem as placas do peito. */
const FAR_ARM = ['g.capL', 'g.handL']
const TURNING = FRONT.filter((key) => !FAR_ARM.includes(key)).flatMap((key) => (key === 'g.body' ? [...FAR_ARM, key] : key))
const ASIDE = ['g.under', 'g.wingL', 'g.bicepL', 'g.capL', 'g.handL', 'g.tail', 'g.wingR', 'g.hornL', 'g.body', 'g.nape', 'g.capR', 'g.head', 'g.handR', 'g.over']
export function draw(ink: Ink, mood: Mood, t: number) {
  const { sheets, details, seams, cuts, wings } = modelOf()
  const open = openings(mood, t)
  const stump = cuts.find(({ part }) => part === 'hornR')!.pin as Skin
  const frame = framed(poseAt(mood, t))
  const before = [0.16, 0.32].map((lag) => framed(poseAt(mood, t - lag)))
  ink.stack(frame.side < 0.13 ? FRONT : frame.side < 0.42 ? TURNING : ASIDE)
  const gorge = throatOf(frame)
  const edge = edgeOf(gorge, frame)
  ink.d('neck.front', frame.side ? throatFill(edge) : '')
  // O alto do tronco não passa da beirada do pescoço: no meio da volta, ele seria uma faixa preta na frente dela.
  const { left: front, right: spine, heights } = tubeSides(BARREL, frame)
  // O peito só se ajusta à beirada do pescoço no fim: antes, ela passa por dentro dele, e a primeira fileira de placas se amassaria.
  const late = ramp(frame.side, 0.7, 0.92)
  UPPER.forEach((k) => (front[k] = [lerp(front[k][0], Math.max(front[k][0], lineAt(edge, front[k][1]) + 1), k ? late : 1), front[k][1]]))
  const chin = lerp(heights[0] + 4, edge[edge.length - 1][1], late)
  const belly = front.map(([x], k): Pt => [x, heights[k]])
  /** A frente do corpo na altura y: a do pescoço e, abaixo dele, a do tronco. */
  const rimAt = (y: number) => lerp(lineAt(edge, y), lineAt(belly, y), ramp(y, chin - 8, chin + 12))
  // Em cima, entre o pescoço e o peito, a tinta fica para dentro do corpo liso: solta, ela deixaria um vão entre os dois.
  const inkAt = (y: number) => rimAt(y) + lerp(4, -2, ramp(y, heights[1], heights[1] + 14))
  const { p: groin } = flex(GROIN, frame)
  const patch = Array.from(GROIN.on, (_, i) => p2(project([groin[i * 3], groin[i * 3 + 1], groin[i * 3 + 2]]))).join('L')
  ink.d('torso.tube', frame.side ? `${tubeEdge(front, spine)}M${patch}Z` : '')
  ink.show('g.gullet', gorge.held < 1)
  // No começo da virada ele ainda é o desenho, por mais que a mão esteja torcida.
  const flat = lerp(1, flatness(frame), ramp(frame.side, 0, 0.12))
  // Troca seca: por um instante que fosse, um por cima do outro pareceriam dois braços.
  const solid = flat < 0.84
  ink.show('g.armR', !solid)
  for (const key of ['g.sleeve', 'g.fist']) ink.show(key, solid)
  // De lado, a mão de cá mostra as costas, e o dedo da espora fica atrás dos outros.
  const away = -rotate(frame.handR, [0, 0, 1])[2]
  const backhand = !solid && away > 0
  // As placas das costas já nascem sobre a mão em volume: só com ela, a troca passaria por uma luva preta.
  const backed = frame.side ? ramp(away, 0.2, 0.7) * ramp(flat, 0.4, 0.6) : 0
  ink.show('g.backR', backed > 0.2)
  ink.stack(backhand ? ['g.spurR', 'g.foreR'] : ['g.foreR', 'g.spurR'])
  // Virado, o antebraço passa na frente do braço dobrado.
  ink.stack(frame.side > 0.5 ? ['g.elbowR', 'g.sleeve', 'g.armR', 'g.cutsR', 'g.fist', 'g.backR'] : ['g.sleeve', 'g.armR', 'g.elbowR', 'g.cutsR', 'g.fist', 'g.backR'])
  ink.show('g.chipsL', frame.side < 0.15)
  ink.show('g.capL', frame.side < 0.34)
  const s = mood.s === 4 ? 3 + Math.min(1, Math.max(0, (t - mood.marks.dead) / 1.6)) : wear(mood, t)
  const fire = blaze(mood, t)
  const heat = lerp(HEAT[Math.floor(s)], HEAT[Math.min(4, Math.floor(s) + 1)], s % 1)
  const ash = s / 4
  const flash = Math.max(0, 1 - Math.abs(t - mood.marks.hit - 0.08) / 0.3)
  // O pulso da lava sai do peito e corre para as pontas.
  const rising = surge(mood, t)
  const pulse = ([x, y]: Pt, extra = 0) => heat * (extra + 1 + 0.16 * Math.sin(t * 2.4 - Math.hypot(x - HEART[0], y - HEART[1]) * 0.022) + 0.55 * fire + 0.3 * flash)
  // Acuado, o calor que resta sobe à cabeça.
  const rage = fury(mood, t)
  const surging = (part: Part, y: number) => (part === 'head' || isThroat(part) ? rising(y) + rage : part === 'torso' || part === 'legs' ? rising(y) : 0)
  const tail = poseTail(frame, tailAt(mood, t))
  ink.d('tail.tube', tubeOf(tail) + crestOf(tail))
  ink.d('tail.crest', crestOf(tail, 0.01))
  const [nearer, farther] = [nearSpine(frame, limp(mood, t)), farSpine(frame)]
  // De lado, a fileira do ventre sai da linha da frente da barriga: presa só à cauda, a coxa a taparia.
  const loose = sweep(HEM, tail).p.slice()
  const [headX, headY] = project(loose.slice(12, 15) as unknown as V3)
  const lead = Math.min(0, rimAt(headY) + 4 - headX) * ramp(frame.side, 0.35, 0.85)
  /** A última placa da barriga: de frente é do peito, e na virada passa dele para a fileira da cauda. */
  const joined = (skin: TailSkin) => {
    const { p } = sweep(skin, tail)
    turnedSkin(onChest.get(skin)!, frame, true).p.forEach((v, i) => (p[i] = lerp(v, p[i] + (i % 3 ? 0 : lead), ramp(frame.side, 0.05, 0.55))))
    return skin
  }
  const settled = carriedBy(joined(HEM).p)
  /** De lado ela é o desenho inteiro inclinado: ponto por ponto em volta da cauda, a borda faria uma quina. */
  const evened = (skin: TailSkin) => {
    const { p } = joined(skin)
    const home = homeOf(onChest.get(skin)!)
    const k = ramp(frame.side, 0.25, 0.65)
    if (k) for (let i = 0; i < home.length; i += 3) p.set(lift(...mixPt(project([p[i], p[i + 1], p[i + 2]]), settled(project([home[i], home[i + 1], home[i + 2]])), k), p[i + 2]), i)
    return skin
  }
  const hem = evened(HEM).p
  const pull = pullOf(loose, hem, HEM_EDGE)
  const row = ROW.map(settled)
  // De lado, a fileira encosta na frente da barriga, que acima da pelve avança.
  const carry = (p: Pt): Pt => {
    const [x, y] = settled(p)
    return [x + Math.min(0, rimAt(y) + 9 - lineAt(row, y)) * ramp(frame.side, 0.35, 0.85), y]
  }
  const placed = (part: Part, skin: Skin | TailSkin, { wound = false, sheen, layer }: { wound?: boolean; sheen?: Sheen; layer?: string } = {}) => {
    if (!('rest' in skin)) {
      if (part === 'hem') return evened(skin)
      return part === 'rump' || part === 'tailA' ? pulled(sweep(skin, tail), pull) : sweep(skin, tail)
    }
    if (part === 'torso' || part === 'halves') {
      const flat = turnedSkin(skin, frame, layer !== 'ink', part === 'halves' ? rimAt : undefined)
      if (!frame.side) return flat
      return layer === 'ink' ? withdrawn(flat, inkAt, ramp(frame.side, 0.04, 0.17)) : twisted(flat, carry, ramp(frame.side, 0, 0.2))
    }
    if (part === 'head') tuck(skin, frame.side, throat)
    if (part === 'nape') tuck(skin, frame.side, scruff)
    if (part === 'elbowR') tuck(skin, frame.side, sheath)
    if (part === 'chipsL') tuck(skin, frame.side, chipped)
    if (part === 'legs' && layer !== 'ink') tuck(skin, frame.side, flaked)
    if (part === 'foreR' && layer === 'ink' && backhand) return trimmed(flex(skin, frame))
    if (sheen) slide(sheen, skin, frame.stem)
    if (part === 'hornR' && !wound) chip(skin, open, stump.rest[2], !!sheen)
    if (part === 'hornR') holdHorn(skin, limp(mood, t))
    if (part === 'hornL' && frame.side) return curled(skin, FAR_SPINE, farther)
    if (part === 'hornR' && (frame.side || frame.bow)) return curled(skin, NEAR_SPINE, nearer, 1 + 0.16 * ramp(frame.side, 0, 0.8))
    if (part in FAR_SHOULDER && frame.side) return withdrawn(flex(skin, frame), rimAt, ramp(frame.side, 0.04, 0.17))
    if (part === 'head' && layer === 'ink' && frame.side) return hemmed(flex(skin, frame), edge, ramp(frame.side, 0.1, 0.3))
    if (part === 'backR') {
      const back = flex(skin, frame)
      back.ends.forEach((_, l) => spread(back, l, backed))
      return back
    }
    if (part === 'bib') {
      const foot = turnedSkin(skin, frame, true, rimAt)
      // De lado, as escamas repetidas tomam o lugar dele.
      foot.ends.forEach((_, l) => spread(foot, l, ramp(frame.side, 0.8, 0.5)))
      return foot
    }
    return isThroat(part) ? swung(flex(skin, frame), gorge, part === 'gullet') : flex(skin, frame)
  }
  for (const { part, skin, marks, edge: cut, sheen } of sheets) {
    const core = part === 'torso' || part === 'halves' || part === 'legs' || part === 'head' || part === 'bib' || isThroat(part)
    const posed = placed(part, skin, { sheen, layer: marks[0].layer })
    // De lado, o antebraço de cá mostra o avesso do desenho, e a luz tem de bater nele como na frente.
    const reversed = (part === 'foreR' || part === 'spurR' || part === 'backR') && rotate(frame.foreR, [0, 0, 1])[2] < 0
    const lightOn = (l: number): V3 => {
      // De lado, as escamas da garganta são postas à mão na frente do pescoço, e valem as cores do desenho.
      if (isThroat(part) && frame.side) return mix3(facing(posed, l), facing({ ...skin, p: (skin as Skin).rest }, l), gorge.turned)
      // O pé da garganta se espreme na beirada ao virar: a luz é a do peito, em que ele assenta.
      if (part === 'bib') return rotate(frame.chest, facing({ ...skin, p: homeOf(skin as Skin) }, l))
      const [x, y, z] = facing(posed, l)
      return [x, y, reversed ? -z : z]
    }
    const shown = part === 'halves' && frame.side ? halvesIn(skin as Skin, frame, 0.9) : null
    const plates = part === 'halves' ? platesOf(skin as Skin, marks[0].layer) : null
    // A primeira placa do peito dá lugar às da garganta, encolhendo atrás delas.
    if (part === 'halves' && marks[0].layer === 'scale' && frame.side) for (const l of FIRST) spread(posed as Skin, l, 1 - ramp(gorge.turned, 0.4, 0.8))
    if (cut) ink.d(`${part}.edge`, rim(posed, part === 'foreR' && frame.side > 0.5 ? cut.map((kept, i) => (jagged(skin as Skin, i) ? 0 : kept)) : cut))
    for (const { key, layer, from, to, at, base, still, palm } of marks) {
      if (palm && backhand) {
        ink.d(key, '')
        continue
      }
      ink.d(key, 'loops' in posed ? (part === 'hem' && !frame.side ? '' : flanksOf(posed, outline, from, to)) : shown ? only(posed, shown, outline, from, to) : (part === 'halves' && !frame.side) || (part === 'torso' && frame.side && (layer === 'scale' || layer === 'plate')) ? '' : outline(posed, from, to))
      // Virado para a esquerda, o chifre de lá passa atrás da boca, e o brilho dele pareceria dente solto; de perfil, ele está na sombra.
      if (sheen && part === 'hornL') ink.fade(key, 1 - 0.85 * Math.max(ramp(-twist(frame.stem), 0.12, 0.35), ramp(frame.side, 0, 0.3)))
      if (plates) {
        const { n, y } = plates[HALVES_OF[layer][from]]
        ink.tint(key, lit(HUES[layer as Hue](y), rotate(frame.chest, n), heat * (0.55 + 0.9 * fire + 0.5 * flash + 1.6 * rising(y)), ash, shade(n)))
      } else if (base) ink.tint(key, lit(base, 'loops' in posed ? flankFacing(posed, from) : lightOn(from), heat * (0.55 + 0.9 * fire + 0.5 * flash + (core ? 1.6 * rising(at[1]) : 0)), ash, still))
      else if (layer === 'lava') ink.tint(key, molten(pulse(at, surging(part, at[1]))))
    }
  }
  for (const { key, part, tone, line, skin, at, sheen, whole, palm } of details) {
    if (whole ? frame.side : palm ? backhand : (part === 'halves' || part === 'hem') && !frame.side) {
      ink.d(key, '')
      continue
    }
    const posed = placed(part, skin, { sheen })
    const draw = line ? strands : outline
    ink.d(key, 'loops' in posed ? flanksOf(posed, draw) : part === 'halves' ? only(posed, halvesIn(skin as Skin, frame, 0.4), draw) : part === 'torso' && frame.side ? only(posed, cutOf(skin as Skin).map(({ low, last }, l) => !last && (low || !crossed.get(skin as Skin)![l])), draw) : draw(posed))
    const { color, opacity } = toned(tone, pulse(at, surging(part, at[1])), ash)
    if (line) ink.line(key, color)
    else ink.tint(key, color)
    // Os fios de luz do chifre de lá têm poucos pontos para a dobra da virada: de perfil, na sombra, eles se apagam.
    const gone = sheen && part === 'hornL' ? ramp(frame.side, 0, 0.3) : 0
    ink.fade(key, opacity * (1 - gone))
  }
  for (const { key, tone, skin, when, at, base, still } of seams) {
    const joined = plateau(turned(skin, tail), when[0], when[1], when[2], when[3])
    ink.d(key, joined ? flanksOf(sweep(skin, tail), tone === 'rim' ? strands : outline) : '')
    const fine = tone === 'ink' || tone === 'scale' || tone === 'rim' || tone === 'magma' ? null : toned(tone, pulse(at), ash)
    if (base) ink.tint(key, lit(base, still ? flankFacing(skin, 0) : BACK, heat, ash, still))
    else if (tone === 'magma') ink.tint(key, molten(pulse(at)))
    else if (fine) ink.tint(key, fine.color)
    ink.fade(key, (fine?.opacity ?? 1) * joined)
  }
  for (const { key, tone, skin, y } of SIDE) {
    const posed = frame.side ? sprouted(skin, frame) : null
    ink.d(key, posed ? outline(posed) : '')
    if (!posed) continue
    if (tone === 'lava') ink.tint(key, molten(pulse([300, y], rising(y))))
    else if (tone === 'scale' || tone === 'plate') ink.tint(key, lit(HUES[tone](y), facing(skin, 0), heat * 0.6, ash, { day: 1, warm: 0.3 }))
    else if (tone !== 'ink') {
      const { color, opacity } = toned(tone, pulse([300, y]), ash)
      ink.tint(key, color)
      ink.fade(key, opacity)
    }
  }
  if (solid) drawArm(ink, frame, flat, { palmar: away < 0, ember: heat * (0.55 + 0.9 * fire + 0.5 * flash), ash, lava: molten(pulse([388, 332])), fine: (tone) => toned(tone, pulse([388, 332]), ash) })
  const spots = new Map<number, Pt[]>()
  for (const { i, part, pin, layers } of cuts) {
    ink.show(`cut.${i}`, open[i] > 0.02)
    if (i >= mood.wounds.hurt && open[i] <= 0.02) continue
    const { p } = placed(part, pin, { wound: true })
    // A do peito some com a placa quando ela passa para o lado de lá.
    const wide = open[i] * (part === 'torso' && frame.side ? ramp(faced(pin as Skin, frame)[0], 0.05, 0.4) : 1)
    spots.set(i, [project([p[0], p[1], p[2]]), project([p[3], p[4], p[5]])])
    layers.forEach(({ layer, skin, round }) => {
      if (part === 'foreR' && solid) {
        ink.d(`cut.${i}.${layer}`, gashed(round, frame, open[i]))
        return
      }
      const posed = placed(part, skin, { wound: true })
      posed.ends.forEach((_, l) => spread(posed, l, wide))
      ink.d(`cut.${i}.${layer}`, outline(posed))
    })
    const age = t - mood.wounds.since[i]
    ink.tint(`cut.${i}.core`, exposed(heat, age))
    ink.tint(`cut.${i}.heart`, exposed(heat, age, 1.5))
  }
  for (const side of ['L', 'R'] as const) {
    const at = wingAt(side, mood, t)
    // De quina a asa é um risco: some, recolhida atrás do corpo, no instante em que se vira do avesso.
    // Quase de quina ela some: na ida já está atrás do corpo, e do outro lado sai pequena, atrás da de cá.
    ink.show(`g.web${side}`, frame.flip[side] > 0.68 || frame.flip[side] < -0.7)
    const pose = poseWing(wings[side], frame, at)
    const panels = wings[side].panels.map((panel) => ({ panel, ...stretch(panel, pose, frame.back[side], at, wings[side].spec.m * Math.sign(frame.flip[side])) })).sort((a, b) => a.depth - b.depth)
    panels.forEach(({ panel, out }, slot) => {
      for (const layer of WING_LAYERS) {
        const piece = panel.pieces[layer]
        piece?.bites.forEach(({ l, id, hole }) => {
          spread(piece, l, hole ? open[id] : Math.max(0, 1 - open[id]))
          if (layer !== 'skin') return
          const [from, to] = [l ? piece.ends[l - 1] : 0, piece.ends[l]]
          const mid = [0, 1, 2].map((c) => Array.from({ length: to - from }, (_, k) => piece.p[(from + k) * 3 + c]).reduce((a, b) => a + b, 0) / (to - from)) as V3
          spots.set(id, [project(mid), project(mid)])
        })
        const d = piece ? outline(piece) : ''
        ink.d(`wing${side}.${slot}.${layer}`, d)
        if (layer === 'skin') {
          ink.d(`wing${side}.${slot}.shade`, d)
          ink.d(`wing${side}.${slot}.rim`, d)
          ink.fade(`wing${side}.${slot}.shade`, dusk(out))
        }
        if (layer === 'ember' && piece?.bites.length) ink.tint(`wing${side}.${slot}.ember`, exposed(heat, t - Math.max(...piece.bites.map(({ id }) => mood.wounds.since[id]))))
        // Sem calor, o sangue da membrana também se apaga.
        if (layer === 'vein') ink.fade(`wing${side}.${slot}.vein`, MEMBRANE_PAINT.vein.opacity * Math.min(1, 0.12 + heat))
        if (layer === 'lava') ink.tint(`wing${side}.${slot}.lava`, molten(pulse([side === 'L' ? 90 : 560, 330])))
      }
    })
    WING_LAYERS.forEach((layer) => {
      const o = wings[side].crown[layer]
      if (!o) return
      const d = outline(crowned(o, pose.crown))
      ink.d(`wing${side}.crown.${layer}`, d)
      if (layer === 'skin') ink.d(`wing${side}.crown.rim`, d)
    })
  }
  const neck = neckOf(frame)
  // Caído, o chifre vai com o crânio e deixa a nuca para trás: a raiz dele fecha o vão.
  const fallen = limp(mood, t)
  holdHorn(STUB, fallen)
  const [near, far] = [0, 3].map((k) => project(flex(STUB, frame).p.slice(k, k + 3) as unknown as V3))
  const [low, high] = [neck.on(0.8, 0.5), neck.on(1, 0.5)]
  ink.d('horn.root', fallen ? `M${[near, far, low, high].map(p2).join('L')}Q${p2(mixPt(mixPt(high, near, 0.55), low, 0.22))} ${p2(near)}Z` : '')
  const light = { ember: heat * (0.55 + 0.9 * fire + 0.5 * flash), ash }
  drawNeck(ink, neck, frame.side ? edge : null, { ...light, lava: molten(pulse([345, 170], surging('head', 170))) })
  drawFlames(ink, neck, t, [frame, ...before], light)
  drawTresses(ink, neck, t, [frame, ...before], ash)
  drawMouth(ink, frame, { t, heat: heat * (1 + rage), fire, ash })
  drawEye(ink, frame, { open: eyelid(mood, t), look: gaze(t), fire, rage })
  drawMane(ink, t, [frame, ...before], ash, edge)
  drawFire(ink, mood, t, frame, (age) => framed(poseAt(mood, t - age)), { heat, fire, struck: spots.get(mood.wounds.hurt - 1)?.[0] })
  drawDebris(ink, mood, t, open, heat, (i, at) => {
    const [middle, drip] = spots.get(i)!
    const w = WOUNDS[i]
    return (w.kind === 'cut' && at === w.drip) || (w.kind === 'snap' && at === w.from) ? drip : middle
  })
  drawTrails(ink, mood, t, [frame, ...trailTimes(mood, t).map((at) => framed(poseAt(mood, at)))])
}
