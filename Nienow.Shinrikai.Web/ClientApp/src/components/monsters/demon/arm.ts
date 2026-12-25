import type { Pt } from '../../battle/art'
import { clamp, cos, disc, dot, lerp, minus, mix3, mixPt, p2, pill, plus, ramp, sin, times, unit, type V3 } from '../body/kin'
import { sampled } from './curve'
import { onPalm } from './detail/knuckles'
import type { Tone } from './detail/pen'
import { RELIEF } from './detail/relief'
import { VEINS } from './detail/veins'
import type { Ink } from './ink'
import { HUES, lit, shade } from './look'
import { BONES, type Frame } from './skeleton'
import { digits, facing, flex, forearm, limb, outline, parse, pinned, placed, rim, skinned, spurred, type Outline, type Skin } from './skin'
import { apply, lift, nearness, project, rotate } from './space'
import { TRACE } from './trace'
import { spread } from './wounds'

/*
 * Antebraço e mão de cá em volume. No desenho eles são uma chapa, que passaria de quina ao trocar de rumo na virada. Enquanto ela
 * não está de frente para nós, valem estes: um tubo de seção oval, com as placas do desenho nas duas faces, e dedos roliços.
 */
/** Seções do antebraço no desenho, do cotovelo ao pulso: o centro, a profundidade dele e o raio de cada eixo da seção. */
type Section = [x: number, y: number, z: number, wide: number, deep: number]
const FORE: Section[] = [[366, 303, 12, 13, 12], [378, 308, 19, 23, 18.5], [395, 322, 30, 23, 17], [410, 335.5, 40, 17.5, 14], [420, 346, 47, 13, 11.5]]
/** Rumo do antebraço no desenho e o lado de fora dele, o das escamas. */
const [ALONG, OUT]: [Pt, Pt] = [[0.796, 0.605], [0.605, -0.796]]
const along = (x: number, y: number) => x * ALONG[0] + y * ALONG[1]
const [ELBOW, CUFF] = [along(FORE[0][0], FORE[0][1]), along(FORE[4][0], FORE[4][1])]
function sectionAt(s: number) {
  const next = FORE.findIndex(([x, y]) => along(x, y) > s)
  const k = next < 0 ? FORE.length - 2 : Math.max(0, next - 1)
  const [a, b] = [FORE[k], FORE[k + 1]]
  const from = along(a[0], a[1])
  return a.map((v, i) => lerp(v, b[i], (s - from) / (along(b[0], b[1]) - from))) as Section
}
/** O avesso é o reflexo da face no plano do osso e da crista: é onde o desenho, visto por trás, mostra a mesma coisa. */
const AXIS = unit(minus(BONES.foreR.to, BONES.foreR.from))
const FACE = unit(minus([0, 0, 1], times(AXIS, AXIS[2])))
const across = (v: V3, face: number) => (face < 0 ? minus(v, times(FACE, 2 * dot(v, FACE))) : v)
/** Ponto da pele do tubo, na altura s; turn é a volta em graus: 0 é a face do desenho, 90 a crista das escamas e 180 o avesso. */
function onTube(s: number, turn: number): V3 {
  const [x, y, z, wide, deep] = sectionAt(s)
  const middle = lift(x, y, z)
  return plus(middle, across(minus(lift(x + OUT[0] * wide * sin(turn), y + OUT[1] * wide * sin(turn), z + deep * Math.abs(cos(turn))), middle), cos(turn)))
}
const outward = (turn: number) => unit(across([OUT[0] * sin(turn), OUT[1] * sin(turn), Math.abs(cos(turn))], cos(turn)))
export const turnAt = (x: number, y: number) => {
  const [cx, cy, , wide] = sectionAt(along(x, y))
  return (Math.asin(clamp(((x - cx) * OUT[0] + (y - cy) * OUT[1]) / wide, -0.97, 0.97)) * 180) / Math.PI
}
const loopsIn = (d: string) => d.split(/(?=[Mm])/)
/** Laço do desenho levado à pele do tubo; n é para onde ele olha, e y, a altura dele, que lhe dá o tom. */
type Patch = { skin: Skin; n: V3; y: number }
const wrapped = (d: string): Patch[] => [1, -1].flatMap((face) => loopsIn(d).map((loop) => {
  const round = (turn: number) => (face > 0 ? turn : 180 - turn)
  const { xy } = parse(loop)
  const [x, y] = [0, 1].map((c) => xy.reduce((sum, spot) => sum + spot[c], 0) / xy.length)
  return { skin: placed(loop, [limb('foreR')], (px, py) => onTube(along(px, py), round(turnAt(px, py)))), n: outward(round(turnAt(x, y))), y }
}))
/** Os laços que olham para nós. */
const around = (patches: Patch[], f: Frame) => patches.filter(({ n }) => rotate(f.foreR, n)[2] > 0.08).map(({ skin }) => outline(flex(skin, f))).join('')

/** Laço que anda pela volta do tubo: a altura e a volta de cada ponto; middle é a volta do meio dele. */
type Roamer = Outline & { spots: Pt[]; middle: number }
export const roaming = (d: string, middle?: number) => loopsIn(d).map((loop): Roamer => {
  const { xy, on, ends } = parse(loop)
  const spots = xy.map(([x, y]): Pt => [along(x, y), turnAt(x, y)])
  return { on, ends, p: new Float64Array(xy.length * 3), spots, middle: middle ?? spots.reduce((sum, [, turn]) => sum + turn, 0) / spots.length }
})
/** Põe o laço com o meio na volta to, com o tamanho k. */
function roamed(one: Roamer, f: Frame, to: number, k: number) {
  one.spots.forEach(([s, turn], i) => one.p.set(apply(f.foreR, onTube(s, turn + to - one.middle)), i * 3))
  spread(one, 0, k)
  return outline(one)
}
/** A ferida é uma só: na volta ela passa de uma face para a outra por cima da crista. */
export function gashed(loops: Roamer[], f: Frame, open: number) {
  const over = ramp(-rotate(f.foreR, [0, 0, 1])[2], -0.8, 0.8)
  return loops.map((one) => roamed(one, f, lerp(one.middle, 180 - one.middle, over), open)).join('')
}
/** O que fica no braço, e não no antebraço, quando este troca de rumo. */
export const onUpperArm = (d: string) => parse(d).xy.every(([x, y]) => x < 388 && y < 306)
const onForearm = (d: string) => !onUpperArm(d) && parse(d).xy.every(([x, y]) => along(x, y) < CUFF)
/** A primeira escama do desenho é do cotovelo, e as que passam do pulso são as garras. */
const PLATES = loopsIn(TRACE.foreR.scale).slice(1, 9)
export const PLATE_COUNT = PLATES.length * 2
/** As que cavalgam a crista, onde as duas faces se encontram: sem elas o braço, apontado para nós, pareceria partido ao meio. */
const CROWN = [1, 3, 5].map((i) => PLATES[i])
export const CROWN_COUNT = CROWN.length
export const FINE_TONES = ['soft', 'edge', 'crack', 'hot'] as const
const SLEEVE = Array.from({ length: 10 }, (_, i) => sectionAt(lerp(ELBOW, CUFF, i / 9)))
/** Pontas das escamas que saem da crista: a altura e até onde vão. */
const SPIKES: [number, number][] = [[0.42, 13], [0.6, 12], [0.76, 10], [0.92, 8]]

/**
 * Um dedo: o meio dele no desenho, com o raio, da raiz à ponta da garra; claw é a altura em que a garra começa, e aside, quanto ele se
 * afasta dos vizinhos quando a mão é vista de cima (no desenho estão todos no mesmo plano).
 */
type Finger = { path: [number, number, number][]; claw: number; aside: number; of: number }
const FINGERS: Finger[] = [
  { path: [[428, 361, 6], [421, 370, 6.4], [413, 374, 5.9], [405, 371.5, 3.4], [398, 362, 0.4]], claw: 0.33, aside: 13, of: 0 },
  { path: [[437.5, 360, 8.6], [446.7, 368, 9.6], [446, 379.3, 8.2], [440, 390.8, 4.4], [426.5, 397, 0.4]], claw: 0.33, aside: -2, of: 1 },
  { path: [[456, 344, 6], [466.8, 343.8, 5.4], [473, 349.4, 5.7], [474.6, 362, 4.4], [468, 378, 0.4]], claw: 0.42, aside: -13, of: 2 },
  { path: [[446.5, 339.5, 5.4], [456, 333, 6.4], [461, 338, 5.2], [462.9, 347, 4], [461.2, 357.8, 0.4]], claw: 0.4, aside: 7, of: 3 },
]
const SPUR: Finger = { path: [[455, 330, 4.6], [450, 319.6, 2.4], [442.3, 313.6, 0.3]], claw: 0, aside: 7, of: 3 }
/** Os pontos da mão no contorno do desenho, e cada dedo como um pedaço dele, fechado no meio da palma. */
const HAND = loopsIn(TRACE.foreR.ink)[1].match(/[MLQ][^MLQ]*/g)!.map((one) => one.replace('M', 'L'))
const cutOut = (...runs: Pt[]) => `M421 349${runs.map(([from, to]) => HAND.slice(from, to).join('')).join('')}`
const SHAPES = [cutOut([8, 31]), cutOut([71, 85], [0, 9]), cutOut([49, 72]), TRACE.spurR.ink]
/** A tinta das garras e as miúdas da mão. */
export const HAND_TONES = ['scale', 'soft', 'edge', 'groove', 'bone'] as const
/** Em quantos pedaços cada dedo é feito. */
const N = 12
function jointed({ path, of, claw, aside }: Finger) {
  const radii = sampled(path, N).map(([, , r]) => Math.max(0.3, r))
  const spine = sampled(path.map(([x, y], i): V3 => [x, y, 56 + (8 * i) / path.length]), N)
  // A crista corre pelo lado de fora do gancho.
  const [[ax, ay], [bx, by], [cx, cy]] = [spine[0], spine[N / 2], spine[N]]
  const hook = (bx - ax) * (cy - by) - (by - ay) * (cx - bx) > 0 ? 1 : -1
  const crest = spine.map(([x, y, z], i): V3 => {
    const [a, b] = [spine[Math.max(0, i - 1)], spine[Math.min(N, i + 1)]]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const reach = (hook * radii[i]) / Math.hypot(dx, dy)
    return [x + dy * reach, y - dx * reach, z]
  })
  const limbs = [limb('handR'), ...digits('R').slice(of * 2, of * 2 + 2)]
  return { aside, radii, root: Math.round(claw * N), spine: pinned(spine, limbs), crest: pinned(crest, limbs) }
}
type Joint = ReturnType<typeof jointed>
/** O quanto o dedo, na altura u, se afasta dos vizinhos. */
const strayed = (u: number) => 0.45 + 0.55 * Math.min(1, u * 2.4)
/** O dedo no desenho: o contorno e cada tinta dele, à parte a que só a palma mostra; near é o trecho do dedo mais perto de cada ponto. */
function drawn({ path, of }: Finger, i: number) {
  const rig = i === 3 ? spurred('R', [454, 330], [442, 314]) : forearm('R')
  const spine = sampled(path, N)
  const held = (d: string) => ({
    skin: skinned(d, rig),
    near: parse(d).xy.map(([x, y]) => {
      const away = spine.map((p) => Math.hypot(p[0] - x, p[1] - y))
      const least = Math.min(...away)
      // Longe do dedo é a pele entre ele e o pulso, que fica com a raiz.
      return least > 10.5 ? 0 : away.indexOf(least)
    }),
  })
  const loops = [...Object.entries({ foreR: TRACE.foreR.scale, spurR: TRACE.spurR.scale }).map(([part, d]) => ({ part, tone: 'scale', d })), ...RELIEF]
    .filter(({ part }) => part === (i === 3 ? 'spurR' : 'foreR'))
    .flatMap(({ tone, d }) => loopsIn(d).map((loop) => ({ tone, d: loop })))
    .filter(({ d }) => i === 3 || (!onUpperArm(d) && !onForearm(d) && fingerAt(d) === of))
  const tones = HAND_TONES.map((tone) => [false, true].map((palm) => held(loops.filter((one) => one.tone === tone && onPalm(one.d) === palm).map(({ d }) => d).join(''))))
  return { shape: held(SHAPES[i]), kept: Uint8Array.from(parse(SHAPES[i]).xy, ([x, y], k) => (i === 3 ? (x > 452.6 || (x > 436.5 && y < 338) ? 1 : 0) : Math.sign(k))), tones }
}
/** O dedo mais perto de um laço do desenho, fora o da espora. */
function fingerAt(d: string) {
  const { xy } = parse(d)
  const [x, y] = [0, 1].map((c) => xy.reduce((sum, spot) => sum + spot[c], 0) / xy.length)
  const away = FINGERS.slice(0, 3).map(({ path }) => Math.min(...path.map(([px, py]) => Math.hypot(px - x, py - y))))
  return away.indexOf(Math.min(...away))
}
export const FINGER_COUNT = FINGERS.length
/** Meio da mão, do pulso à raiz dos dedos. */
const PALM: [V3, number][] = [[lift(420, 346, 47), 12], [lift(431, 349, 52), 11.5], [lift(442, 350, 55), 10]]

let model: { plates: Patch[]; crown: Roamer[]; vein: Patch[]; fine: Patch[][]; fingers: Joint[]; spur: Joint; hand: ReturnType<typeof drawn>[] } | null = null
const modelOf = () => (model ??= {
  plates: wrapped(PLATES.join('')),
  crown: roaming(CROWN.join('')),
  vein: wrapped(loopsIn(TRACE.foreR.lava)[1]),
  fine: FINE_TONES.map((tone) => wrapped([...RELIEF, ...VEINS].filter((one) => one.part === 'foreR' && one.tone === tone && !one.line).flatMap(({ d }) => loopsIn(d).filter(onForearm)).join(''))),
  fingers: FINGERS.map(jointed),
  spur: jointed(SPUR),
  hand: FINGERS.map(drawn),
})

/** p é o meio dela no espaço, e crest, onde a crista passa, na tela. */
type Bead = { p: V3; at: Pt; r: number; z: number; crest: Pt }
const bead = (p: V3, r: number, crest = p): Bead => ({ p, at: project(p), r: r * nearness(p[2]), z: p[2], crest: project(crest) })
/** Cápsulas emendadas e um disco em cada junta: de topo, uma cápsula sozinha mostraria só meia volta. */
const strung = (beads: Bead[]) => beads.map(({ at, r }, i) => (i ? pill(beads[i - 1].at, at, beads[i - 1].r, r) : '') + disc(at[0], at[1], r)).join('')
/** Faixa roliça que nasce e morre em ponta ao longo da garra: off é o quanto ela vai do meio para a crista, e wide, a largura, em raios. */
const ridge = (beads: Bead[], off: number, wide: number) => (wide ? strung(beads.map((one, i) => ({ ...one, at: mixPt(one.at, one.crest, off), r: Math.max(0.05, one.r * wide * Math.sin(Math.PI * Math.min(1, 0.12 + (0.88 * i) / (beads.length - 1)))) }))) : '')
/** A falange de um dedo, como no desenho: roliça atrás e cavada na frente, onde a bainha da garra encaixa; e o fio de luz da beirada dela. */
function knuckle([, from]: Bead[], to: Bead, tip: Bead, k: number) {
  const [x, y] = mixPt(from.at, to.at, 0.5)
  const r = ((from.r + to.r) / 2) * k
  const long = Math.hypot(tip.at[0] - x, tip.at[1] - y) || 1
  const [dx, dy] = [(tip.at[0] - x) / long, (tip.at[1] - y) / long]
  const reach = Math.max(r * 0.86, (Math.hypot(to.at[0] - from.at[0], to.at[1] - from.at[1]) / 2) * k)
  const at = (along: number, aside: number) => p2([x + dx * along * reach - dy * aside * r, y + dy * along * reach + dx * aside * r])
  return {
    joint: `M${at(-0.62, -0.74)}Q${at(-1.3, 0)} ${at(-0.62, 0.74)}Q${at(0, 0.98)} ${at(0.72, 0.72)}Q${at(0.28, 0)} ${at(0.72, -0.72)}Q${at(0, -0.98)} ${at(-0.62, -0.74)}Z`,
    brow: `M${at(-0.7, -0.66)}Q${at(0, -1)} ${at(0.72, -0.72)}Q${at(0, -0.72)} ${at(-0.7, -0.66)}Z`,
  }
}

/** flat é o quanto o desenho da mão está de frente para nós (0 a 1), e palmar, se ela mostra a palma; fine dá a cor de cada tinta miúda. */
export function drawArm(ink: Ink, f: Frame, flat: number, { palmar, ember, ash, lava, fine }: { palmar: boolean; ember: number; ash: number; lava: string; fine: (tone: Tone) => { color: string; opacity: number } }) {
  const { plates, crown, vein, fine: small, fingers, spur, hand } = modelOf()
  // De frente vale o que é do desenho; o que é do volume nasce do meio das peças conforme a mão fica de quina.
  const grown = 1 - ramp(flat, 0.4, 0.8)
  const girth = lerp(0.8, 1, grown)
  const sunk = ramp(flat, 0.64, 0.36)
  const out = rotate(f.foreR, [OUT[0], OUT[1], 0])
  const [n, up] = [rotate(f.foreR, [0, 0, 1])[2] ** 2, out[2] ** 2]
  const posed = (p: V3) => apply(f.foreR, p)
  const sleeve = SLEEVE.map(([x, y, z, wide, deep]) => bead(posed(lift(x, y, z)), Math.sqrt(wide * wide * n + deep * deep * up + wide * deep * Math.max(0, 1 - n - up))))
  const spikes = SPIKES.map(([at, long]) => {
    const [root, tip] = [onTube(lerp(ELBOW, CUFF, at), 90), onTube(lerp(ELBOW, CUFF, at) + long, 90)]
    return pill(project(posed(root)), project(posed(plus(tip, [OUT[0] * 6, OUT[1] * 6, 0]))), 4, 0.4)
  }).join('')
  const palm = PALM.map(([p, r]) => bead(apply(f.handR, p), r * girth))
  // Vista de cima, a mão se abre: os dedos saem do plano do desenho.
  const apart = rotate(f.handR, [0, 0, 1 - ramp(flat, 0.1, 0.6)])
  const beads = ({ spine, crest, radii, aside }: Joint) => radii.map((r, i) => {
    const [at, top] = [spine, crest].map((skin) => {
      const { p } = i ? skin : flex(skin, f)
      return plus([p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], times(apart, aside * strayed(i / N)))
    })
    return bead(at, r * girth, top)
  })
  const chains = fingers.map(beads)
  const web = chains.map(([{ at, r }]) => pill(palm[1].at, at, palm[1].r * 0.7, r)).join('')
  ink.d('solid.palm', strung(palm) + web)
  // Só a beirada de baixo tem fio de luz, como no desenho: em cima ele riscaria o peito.
  ink.d('solid.under', `M${sleeve.slice(3).map(({ at, r }, i) => {
    const [a, b] = [sleeve[i + 2].at, at]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const reach = (r * (dy * out[0] - dx * out[1] > 0 ? -1 : 1)) / (Math.hypot(dx, dy) || 1)
    return p2([at[0] + dy * reach, at[1] - dx * reach])
  }).join('L')}`)
  ink.d('solid.ink', strung(sleeve) + spikes + strung(palm) + web)
  plates.forEach((plate, i) => {
    const side = rotate(f.foreR, plate.n)
    ink.d(`solid.plate.${i}`, around([plate], f))
    ink.tint(`solid.plate.${i}`, lit(HUES.scale(plate.y), side, ember, ash, shade(plates[i % PLATES.length].n)))
  })
  crown.forEach((one, i) => {
    ink.d(`solid.crown.${i}`, grown ? roamed(one, f, 90, grown) : '')
    ink.tint(`solid.crown.${i}`, lit(HUES.scale(315), out, ember, ash, shade(outward(60))))
  })
  ink.d('solid.vein', around(vein, f))
  ink.tint('solid.vein', lava)
  FINE_TONES.forEach((tone, i) => {
    const { color, opacity } = fine(tone)
    ink.d(`solid.fine.${tone}`, around(small[i], f))
    ink.tint(`solid.fine.${tone}`, color)
    ink.fade(`solid.fine.${tone}`, opacity)
  })
  chains.map((chain, i) => {
    const { root } = fingers[i]
    const claw = chain.slice(root)
    const horn = i === 3 ? beads(spur) : null
    const { joint, brow } = grown ? knuckle(chain, chain[root], chain[N], grown) : { joint: '', brow: '' }
    return {
      z: chain.reduce((sum, b) => sum + b.z, 0),
      rim: strung(chain.slice(3)) + (horn ? strung(horn) : ''),
      ink: strung(chain) + (horn ? strung(horn) : ''),
      joint,
      core: ridge(claw, 0.24, 0.74 * grown) + (horn ? ridge(horn, 0.2, 0.7 * grown) : ''),
      glint: brow + ridge(claw, 0.8, 0.27 * grown) + (horn ? ridge(horn, 0.74, 0.28 * grown) : ''),
      y: claw[2].at[1],
      i,
    }
  }).sort((a, b) => a.z - b.z).forEach(({ y, i, ...piece }, slot) => {
    for (const layer of ['rim', 'ink', 'joint', 'core', 'glint'] as const) ink.d(`solid.${slot}.${layer}`, piece[layer])
    ink.tint(`solid.${slot}.core`, lit(HUES.scale(y), [-0.3, -0.3, 0.9], ember * 0.6, ash))
    ink.tint(`solid.${slot}.joint`, lit(times(HUES.scale(y), 0.8), [-0.3, -0.3, 0.9], ember * 0.6, ash))
    const { shape, kept, tones } = hand[i]
    // De quina o contorno se recolhe para o meio do dedo: chato, ele poria uma segunda ponta ao lado da garra.
    const held = ({ skin, near }: typeof shape) => {
      const { p } = flex(skin, f)
      near.forEach((k, at) => p.set(mix3(plus([p[at * 3], p[at * 3 + 1], p[at * 3 + 2]], times(apart, fingers[i].aside * strayed(k / N))), chains[i][k].p, sunk), at * 3))
      return skin
    }
    const posed = held(shape)
    ink.d(`hand.${slot}.ink`, outline(posed))
    ink.d(`hand.${slot}.rim`, rim(posed, kept))
    tones.forEach((pair, n) => {
      const key = `hand.${slot}.${HAND_TONES[n]}`
      const seen = grown < 1 ? pair.slice(0, palmar ? 2 : 1).map(held) : []
      ink.d(key, seen.map((skin) => {
        skin.ends.forEach((_, l) => spread(skin, l, 1 - grown))
        return outline(skin)
      }).join(''))
      if (HAND_TONES[n] === 'scale' && seen.length) {
        const [{ rest, ends }] = seen
        const [x, y, z] = facing(seen[0], 0)
        ink.tint(key, lit(HUES.scale(rest[1]), [x, y, z * Math.sign(rotate(f.foreR, [0, 0, 1])[2])], ember, ash, shade(facing({ ...seen[0], p: rest, ends }, 0))))
      } else if (seen.length) {
        const { color, opacity } = fine(HAND_TONES[n] as Tone)
        ink.tint(key, color)
        ink.fade(key, opacity)
      }
    })
  })
}
