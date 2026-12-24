import type { Pt } from '../../battle/art'
import { lerp, p2, plateau, ramp, times, type V3 } from '../nure/kin'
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
import { digits, facing, flex, grip, KEPT, limb, outline, parse, rim, skinned, strands, type Limb, type Outline, type Skin } from './skin'
import { BONES, framed, type Bone, type Frame, type Side } from './skeleton'
import { lift, project } from './space'
import { crestOf, flankFacing, flanksOf, laid, poseTail, SPAN, STILL_TAIL, sweep, tailed, tubeOf, turned, type TailSkin } from './tail'
import { TRACE } from './trace'
import { headRelief, HORN_L, HORN_R, hornRelief, sheened, slide, twist, type Horn, type Relief, type Sheen } from './volume'
import { crowned, poseWing, stretch, WING_LAYERS, winged } from './wing'
import { drawDebris, exposed, openings, snapped, spread } from './wounds'

/*
 * Rig do dragão demoníaco: a cada quadro calcula o esqueleto no espaço, leva a pele de cada parte com ele, projeta na tela
 * e ilumina escama por escama. Os traços do desenho são marcados com data-r: parte.camada.número.
 */
const TRUNK: Bone[] = ['pelvis', 'spine', 'chest', 'collar', 'clavL', 'clavR', 'thighL', 'tibiaL', 'metaL', 'footL', 'toesL', 'thighR', 'tibiaR', 'metaR', 'footR']
const NECK: Bone[] = ['collar', 'neck1', 'neck2', 'skull', 'jaw']
const limbsOf = (side: Side, ...bones: string[]) => bones.map((b) => limb(`${b}${side}` as Bone))
const forearm = (side: Side) => [...limbsOf(side, 'arm', 'fore', 'hand'), ...digits(side)]
const shoulder = (side: Side) => [limb('collar'), limb('chest'), ...limbsOf(side, 'clav', 'arm', 'fore')]
/**
 * No desenho os chifres nascem da juba: presos à cabeça, se soltariam dela a cada aceno. O de cá sai da pele da nuca, sem escorregar
 * sobre ela, e só na queda vai com o crânio.
 */
const NAPE = skinned('M391 160', NECK.map(limb))
const HORN = [{ ...BONES.skull, of: (f: Frame) => grip(NAPE, f) }, limb('skull')]
/**
 * O do lado de lá nasce atrás do pescoço: mais perto de nós do que isto, a base passaria para a frente do peito quando o corpo
 * gira. Na queda ele fica com o pescoço: o crânio o levaria para baixo do queixo.
 */
const FAR_HORN = [{ ...BONES.skull, of: (f: Frame) => f.stem, from: lift(296, 172, 50), to: lift(276, 76, 74), depth: 8 }]
function holdHorn({ bone, weight }: Skin, fallen: number) {
  bone.forEach((b, i) => (weight[i] = b ? fallen : i % KEPT ? 0 : Math.max(1e-9, 1 - fallen)))
}
/** Os dois cantos da base do chifre de cá. */
const STUB = skinned('M382 146L399 168', HORN, 4, hornRelief(HORN_R))
/** A espora sai do nó do dedo dela e gira com a primeira falange. */
const spurred = (side: Side, root: Pt, tip: Pt): Limb[] => {
  const finger = digits(side).slice(-2)
  return [limb(`hand${side}`), ...finger, { ...finger[0], from: lift(...root, 58), to: lift(...tip, 50) }]
}
const RIGS = {
  hornL: FAR_HORN,
  trunk: TRUNK.map(limb),
  bicepL: limbsOf('L', 'clav', 'arm', 'fore'),
  upperL: shoulder('L'),
  upperR: shoulder('R'),
  nape: NECK.map(limb),
  head: NECK.map(limb),
  padL: [limb('collar'), ...limbsOf('L', 'clav', 'arm')],
  padR: [limb('collar'), ...limbsOf('R', 'clav', 'arm')],
  hornR: HORN,
  foreL: forearm('L'),
  foreR: forearm('R'),
  spurL: spurred('L', [141, 328], [152.6, 312]),
  spurR: spurred('R', [454, 330], [442, 314]),
}
export type Part = keyof typeof RIGS | 'tailA' | 'tailB'
/** Camadas iluminadas escama por escama; as outras vão inteiras. */
const isHue = (layer: string): layer is Hue => layer in HUES

type Mark = { key: string; layer: string; from: number; to: number; at: Pt; base?: [number, number, number]; still?: Shade }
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
const RELIEFS: Partial<Record<Part, Relief>> = { head: headRelief, hornL: hornRelief(HORN_L), hornR: hornRelief(HORN_R) }
const attached = (part: Part, d: string, layer = '') => (onTail(part) ? tailed(d, part, layer === 'ink') : skinned(d, RIGS[part as keyof typeof RIGS], 4, RELIEFS[part]))
const sheenOf = (part: Part, d: string) => HORNS[part] && sheened(parse(d).xy, HORNS[part])
function sheets(): Sheet[] {
  return (Object.keys({ ...SPAN, ...RIGS }) as Part[]).flatMap((part) =>
    Object.entries(TRACE[part] as Record<string, string>).map(([layer, d]) => {
      const skin = attached(part, d, layer)
      const rest = 'rest' in skin ? skin : sweep(skin, poseTail(REST, () => STILL_TAIL))
      const loops = skin.ends.slice(0, 'loops' in skin ? skin.loops : undefined).map((_, l) => ({ l, ...sizeOf(rest, l) }))
      const split = isHue(layer) || layer === 'lava'
      const marks: Mark[] = []
      loops.forEach(({ l, area, at }) => {
        const last = marks[marks.length - 1]
        const lone = split && (layer === 'lava' || area > LONE)
        if (last && !lone && !last.key.endsWith('!')) last.to = l + 1
        else marks.push({ key: `${part}.${layer}.${l}${lone ? '!' : ''}`, layer, from: l, to: l + 1, at, ...(isHue(layer) && { base: HUES[layer](at[1]), still: shade(facing(rest, l)) }) })
      })
      const cut = layer === 'ink' ? EDGES[part] : undefined
      const edge = cut && Uint8Array.from({ length: rest.p.length / 3 }, (_, i) => (cut(rest.p[i * 3], rest.p[i * 3 + 1]) ? 1 : 0))
      return { part, skin, marks, edge, sheen: layer === 'shine' ? sheenOf(part, d) : undefined }
    }))
}
const REST: Frame = framed({ root: [0, 0, 0], yaw: 0, turns: {}, swell: { neck1: 0, neck2: 0 }, breath: 0, hands: { L: { wrist: [168, 341, 30], pole: [0, 1, 0], turn: [0, 0, 0], curl: [0, 0, 0, 0] }, R: { wrist: [418, 346, 32], pole: [0, 1, 0], turn: [0, 0, 0], curl: [0, 0, 0, 0] } }, feet: { L: { move: [0, 0, 0], heel: 0 }, R: { move: [0, 0, 0], heel: 0 } } })

/** Detalhe de uma parte: um traço só por tinta e grossura, para dezenas de miudezas não pesarem. */
type Fine = { key: string; part: Part; tone: Tone; line?: number; skin: Skin | TailSkin; at: Pt; sheen?: Sheen }
function details(): Fine[] {
  const groups = new Map<string, Detail[]>()
  for (const d of [...RELIEF, ...VEINS, ...LASH]) {
    const key = `fine.${d.part}.${d.tone}.${d.line ?? 0}`
    groups.set(key, [...(groups.get(key) ?? []), d])
  }
  return [...groups].map(([key, list]) => {
    const [{ part, tone, line }] = list
    const d = list.map((one) => one.d).join('')
    const skin = attached(part, d)
    return { key, part, tone, line, skin, at: [skin.p[0], skin.p[1]], sheen: tone === 'edge' ? sheenOf(part, d) : undefined }
  })
}

/** Uma ferida na pele, camada por camada; pin acompanha o meio dela e o ponto de onde pinga. */
type Gash = { i: number; part: Part; pin: Skin | TailSkin; layers: { layer: (typeof GASH)[number]; skin: Skin | TailSkin }[] }
export const GASH = ['lip', 'raw', 'core', 'heart', 'glint'] as const
const cuts = () => WOUNDS.flatMap((w, i): Gash[] => {
  if (w.kind === 'hole') return []
  const [part, drip] = w.kind === 'snap' ? ['hornR' as const, w.from] : [w.part, w.drip ?? w.at]
  return [{ i, part, pin: attached(part, shape([w.at, drip])), layers: GASH.map((layer) => ({ layer, skin: attached(part, w[layer]) })) }]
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
export function draw(ink: Ink, mood: Mood, t: number) {
  const { sheets, details, seams, cuts, wings } = modelOf()
  const open = openings(mood, t)
  const stump = cuts.find(({ part }) => part === 'hornR')!.pin as Skin
  const frame = framed(poseAt(mood, t))
  const before = [0.16, 0.32].map((lag) => framed(poseAt(mood, t - lag)))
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
  const surging = (part: Part, y: number) => (part === 'head' ? rising(y) + rage : part === 'trunk' ? rising(y) : 0)
  const tail = poseTail(frame, tailAt(mood, t))
  ink.d('tail.tube', tubeOf(tail) + crestOf(tail))
  ink.d('tail.crest', crestOf(tail, 0.01))
  const placed = (part: Part, skin: Skin | TailSkin, { wound = false, sheen }: { wound?: boolean; sheen?: Sheen } = {}) => {
    if (!('rest' in skin)) return sweep(skin, tail)
    if (sheen) slide(sheen, skin, frame.stem)
    if (part === 'hornR' && !wound) chip(skin, open, stump.rest[2], !!sheen)
    if (part === 'hornR') holdHorn(skin, limp(mood, t))
    return flex(skin, frame)
  }
  for (const { part, skin, marks, edge, sheen } of sheets) {
    const core = part === 'trunk' || part === 'head'
    const posed = placed(part, skin, { sheen })
    if (edge) ink.d(`${part}.edge`, rim(posed, edge))
    for (const { key, layer, from, to, at, base, still } of marks) {
      ink.d(key, 'loops' in posed ? flanksOf(posed, outline, from, to) : outline(posed, from, to))
      // Virado para a esquerda, o chifre de lá passa atrás da boca, e o brilho dele pareceria dente solto.
      if (sheen && part === 'hornL') ink.fade(key, 1 - 0.85 * ramp(-twist(frame.stem), 0.12, 0.35))
      if (base) ink.tint(key, lit(base, 'loops' in posed ? flankFacing(posed, from) : facing(posed, from), heat * (0.55 + 0.9 * fire + 0.5 * flash + (core ? 1.6 * rising(at[1]) : 0)), ash, still))
      else if (layer === 'lava') ink.tint(key, molten(pulse(at, surging(part, at[1]))))
    }
  }
  for (const { key, part, tone, line, skin, at, sheen } of details) {
    const posed = placed(part, skin, { sheen })
    const draw = line ? strands : outline
    ink.d(key, 'loops' in posed ? flanksOf(posed, draw) : draw(posed))
    const { color, opacity } = toned(tone, pulse(at, surging(part, at[1])), ash)
    if (line) ink.line(key, color)
    else ink.tint(key, color)
    ink.fade(key, opacity)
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
  const spots = new Map<number, Pt[]>()
  for (const { i, part, pin, layers } of cuts) {
    ink.show(`cut.${i}`, open[i] > 0.02)
    if (i >= mood.wounds.hurt && open[i] <= 0.02) continue
    const { p } = placed(part, pin, { wound: true })
    spots.set(i, [project([p[0], p[1], p[2]]), project([p[3], p[4], p[5]])])
    layers.forEach(({ layer, skin }) => {
      const posed = placed(part, skin, { wound: true })
      posed.ends.forEach((_, l) => spread(posed, l, open[i]))
      ink.d(`cut.${i}.${layer}`, outline(posed))
    })
    const age = t - mood.wounds.since[i]
    ink.tint(`cut.${i}.core`, exposed(heat, age))
    ink.tint(`cut.${i}.heart`, exposed(heat, age, 1.5))
  }
  for (const side of ['L', 'R'] as const) {
    const at = wingAt(side, mood, t)
    const pose = poseWing(wings[side], frame, at)
    const panels = wings[side].panels.map((panel) => ({ panel, ...stretch(panel, pose, frame.chest, at, wings[side].spec.m) })).sort((a, b) => a.depth - b.depth)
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
  ink.d('horn.root', fallen ? `M${[near, far, neck.on(0.8, 0.5), neck.on(1, 0.5)].map(p2).join('L')}Z` : '')
  const light = { ember: heat * (0.55 + 0.9 * fire + 0.5 * flash), ash }
  drawNeck(ink, neck, { ...light, lava: molten(pulse([345, 170], surging('head', 170))) })
  drawFlames(ink, neck, t, [frame, ...before], light)
  drawMouth(ink, frame, { t, heat: heat * (1 + rage), fire, ash })
  drawEye(ink, frame, { open: eyelid(mood, t), look: gaze(t), fire, rage })
  drawMane(ink, t, [frame, ...before], ash)
  drawFire(ink, mood, t, frame, (age) => framed(poseAt(mood, t - age)), { heat, fire, struck: spots.get(mood.wounds.hurt - 1)?.[0] })
  drawDebris(ink, mood, t, open, heat, (i, at) => {
    const [middle, drip] = spots.get(i)!
    const w = WOUNDS[i]
    return (w.kind === 'cut' && at === w.drip) || (w.kind === 'snap' && at === w.from) ? drip : middle
  })
  drawTrails(ink, mood, t, [frame, ...trailTimes(mood, t).map((at) => framed(poseAt(mood, at)))])
}
