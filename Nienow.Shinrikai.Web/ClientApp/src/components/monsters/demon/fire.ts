import { noise, type Pt } from '../../battle/art'
import { clamp, fix, lerp, minus, mix3, plus, ramp, smooth, times, unit, type V3 } from '../body/kin'
import type { Ink } from './ink'
import { attackOf, breathed, clawing, coughed, downwash, stomped, type Mood } from './motion'
import { DIGITS, type Frame } from './skeleton'
import { apply, lift, nearness, project } from './space'

/*
 * Fogo e faíscas: tudo é função da hora em que cada pedaço nasceu, para o jato correr para fora com a boca se mexendo.
 */
const THROAT = lift(318, 108, 66)
const UPPER = lift(301, 82, 96)
const LOWER = lift(288, 98, 90)
const LIFE = 0.85
const STEPS = 26
/** Do halo ao miolo: quanto da largura cada camada ocupa e até que altura do jato ela chega. */
export const FIRE_LAYERS = [
  { wide: 1, far: 1, fill: '#a81f05', opacity: 0.5 },
  { wide: 0.76, far: 0.9, fill: '#f45206', opacity: 0.85 },
  { wide: 0.5, far: 0.74, fill: '#ff9a26', opacity: 0.95 },
  { wide: 0.26, far: 0.56, fill: '#ffe39c', opacity: 1 },
]
type Mouth = { from: V3; toward: V3 }
const mouthOf = (f: Frame): Mouth => {
  const throat = apply(f.skull, THROAT)
  const lip = mix3(apply(f.skull, UPPER), apply(f.jaw, LOWER), 0.5)
  return { from: mix3(throat, lip, 0.45), toward: unit(minus(lip, throat)) }
}
/** De quanto em quanto tempo, para trás, a boca é lembrada: o fogo solto segue de onde saiu, e não a cabeça de agora. */
const MEMORY = LIFE / 5
const at = (mouths: Mouth[], age: number): Mouth => {
  const i = clamp(age / MEMORY, 0, 4.999)
  const [a, b] = [mouths[Math.floor(i)], mouths[Math.floor(i) + 1]]
  return { from: mix3(a.from, b.from, i % 1), toward: unit(mix3(a.toward, b.toward, i % 1)) }
}
/** Ruído contínuo: vai de um sorteio ao seguinte sem degrau. */
const flow = (x: number) => {
  const i = Math.floor(x)
  const u = x - i
  return lerp(noise(i), noise(i + 1), u * u * (3 - 2 * u)) * 2 - 1
}

/**
 * O jato: uma fita que alarga e se rasga em línguas, com as beiradas correndo junto com o fogo. Acabado o sopro, o que já
 * saiu se solta da boca e se apaga no ar: lit é quanto dele ainda brilha.
 */
function jet(mood: Mood, t: number, mouths: Mouth[]): { shapes: string[]; lit: number } {
  // O jato inteiro se alonga quando o sopro firma; cada pedaço por si, a fita dobraria.
  const push = lerp(0.35, 1, ramp(Math.max(...[0, 1, 2, 3].map((k) => breathed(mood, t - k * 0.06))), 0, 0.4))
  const all = Array.from({ length: STEPS + 1 }, (_, k) => {
    const age = (k / STEPS) * LIFE
    const born = t - age
    const { from, toward } = at(mouths, age)
    const force = breathed(mood, born)
    const run = push * (560 * age - 230 * age * age)
    const p = plus(plus(from, times(toward, run)), [9 * age * flow(born * 9 + 40), -64 * age * age + 14 * age * flow(born * 11), 40 * age])
    return { p, force, born, k }
  })
  // Só o fogo do último sopro: o que viria antes dele sairia da boca de outra hora, e a fita daria a volta.
  const first = all.findIndex(({ force }) => force > 0.02)
  const end = all.findIndex(({ force }, k) => k > first && force <= 0.02)
  const spine = first < 0 ? [] : all.slice(first, end < 0 ? undefined : end)
  if (spine.length < 3) return { shapes: FIRE_LAYERS.map(() => ''), lit: 0 }
  const last = spine.length - 1
  const loose = (spine[0].k / STEPS) * LIFE
  const side = spine.map((_, i): Pt => {
    const [a, b] = [spine[Math.max(0, i - 1)].p, spine[Math.min(last, i + 1)].p]
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
    const len = Math.hypot(dx, dy) || 1
    return [-dy / len, dx / len]
  })
  const shapes = FIRE_LAYERS.map(({ wide, far }) => {
    const edge = (sign: 1 | -1) => spine.map(({ p, force, born, k }, i): Pt => {
      const u = k / STEPS / far
      const round = ramp(i, loose ? -4 : -1.5, 3) * ramp(last - i, -1, 3)
      const body = (8 + 53 * Math.min(1, u) ** 0.85) * Math.sqrt(clamp(1.02 - u ** 2.6)) * round
      const torn = 1 + 0.42 * flow(born * 21 + sign * 7) * clamp(u * 2) + 0.2 * flow(born * 47 + sign * 3)
      const w = wide * Math.sqrt(force) * (0.3 + 0.7 * force) * body * torn * nearness(p[2]) * sign
      const [x, y] = project(p)
      return [x + side[i][0] * w, y + side[i][1] * w]
    })
    const [left, right] = [edge(1), edge(-1).reverse()]
    return `M${fix(left[0][0])} ${fix(left[0][1])}${smooth([...left, ...right])}Z`
  })
  return { shapes, lit: 1 - ramp(loose, 0.05, 0.42) }
}

/** Gota ou faísca em voo: um traço fino na direção em que ela vai. */
const streak = (p: V3, v: V3, length: number, w: number) => {
  const [a, b] = [project(p), project(minus(p, times(v, length)))]
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const len = Math.hypot(dx, dy) || 1
  const [nx, ny] = [(-dy / len) * w, (dx / len) * w]
  return `M${fix(a[0] + nx)} ${fix(a[1] + ny)}L${fix(b[0])} ${fix(b[1])}L${fix(a[0] - nx)} ${fix(a[1] - ny)}L${fix(a[0] - (dx / len) * w * 1.4)} ${fix(a[1] - (dy / len) * w * 1.4)}Z`
}
/** Lascas de lava que o golpe arranca de onde acertou, em leque para um lado só. */
function chips(mood: Mood, t: number, struck: V3) {
  const age = t - mood.marks.hit
  if (age < 0 || age > 1.1) return ''
  return Array.from({ length: 20 }, (_, i) => {
    const life = 0.5 + 0.6 * noise(i + 30)
    if (age > life) return ''
    const [turn, push] = [-2.5 + 1.1 * noise(i + 10), 150 + 260 * noise(i + 20)]
    const v: V3 = [Math.cos(turn) * push, Math.sin(turn) * push + 620 * age, 120 * noise(i)]
    // Já nascem espalhadas: juntas, no primeiro instante, viravam uma mancha.
    const gone = age + 0.03 + 0.07 * noise(i + 50)
    const p = plus(struck, [Math.cos(turn) * push * gone, Math.sin(turn) * push * gone + 310 * age * age, 120 * noise(i) * age])
    return streak(p, v, 0.035, (1.2 + 2.2 * noise(i + 40)) * (1 - age / life))
  }).join('')
}
/** O vento das asas arrasta as brasas do chão para os dois lados: duas rajadas no vendaval, uma fraca em cada batida forte. */
function gust(mood: Mood, t: number) {
  const storm = t - mood.marks.attack
  if (attackOf(mood) === 'gale' && storm > 0.6 && storm < 3) return blown(64, (i) => storm - (i % 2 ? 0.72 : 1.62), 1)
  const wash = downwash(mood, t)
  return wash < 0 ? '' : blown(26, () => wash, 0.6)
}
const blown = (count: number, since: (i: number) => number, force: number) =>
  Array.from({ length: count }, (_, i) => {
    const age = since(i) - 0.22 * noise(i)
    const life = 0.6 + 0.5 * noise(i + 90)
    if (age < 0 || age > life) return ''
    const away = i % 4 < 2 ? 1 : -1
    const push = (420 + 380 * noise(i + 60)) * away * force
    const p: V3 = [335 + away * (60 + 90 * noise(i + 70)) + push * age, lerp(480, 250, force) + lerp(110, 320, force) * noise(i + 80) - 70 * age + 26 * Math.sin(age * 8 + i), 40 + 180 * noise(i + 50) * age]
    return streak(p, [push, -70 + 208 * Math.cos(age * 8 + i), 0], 0.05, (0.8 + 1.7 * noise(i + 40)) * (1 - age / life))
  }).join('')
/** A pisada levanta brasas em volta do pé. */
function stomp(mood: Mood, t: number) {
  const age = stomped(mood, t)
  if (age < 0 || age > 0.9) return ''
  return Array.from({ length: 22 }, (_, i) => {
    const life = 0.45 + 0.45 * noise(i + 210)
    if (age > life) return ''
    const [turn, push] = [-Math.PI * noise(i + 220), 170 + 290 * noise(i + 230)]
    const v: V3 = [Math.cos(turn) * push * 1.5, Math.sin(turn) * push + 520 * age, 0]
    return streak([160 + Math.cos(turn) * (26 + push * 1.5 * age), 572 + Math.sin(turn) * push * age + 260 * age * age, 40], v, 0.05, (1 + 2 * noise(i + 240)) * (1 - age / life))
  }).join('')
}
/** Fumaça que ele tosse quando já não há fogo para o rugido: baforadas soltas, cada uma do seu tamanho. */
export const PUFFS = 12
function cough(ink: Ink, mood: Mood, t: number, { from, toward }: Mouth) {
  for (let i = 0; i < PUFFS; i++) {
    const age = (t + i * 0.19 + 0.12 * noise(i + 300)) % 2.3
    const strong = coughed(mood, t - age)
    ink.fade(`cough.${i}`, strong * 0.75 * Math.sin(Math.PI * Math.min(1, age / 2.3)))
    if (strong < 0.02) continue
    const [x, y] = project(plus(from, [toward[0] * (14 + 78 * age) + 16 * (noise(i + 310) - 0.5) * age, toward[1] * (14 + 44 * age) - 24 * age * age + 14 * (noise(i + 320) - 0.5), 30]))
    ink.move(`cough.${i}`, `translate(${fix(x)} ${fix(y)}) rotate(${fix(i * 40 + 30 * age)}) scale(${fix((0.3 + 0.62 * age) * (0.7 + 0.6 * noise(i + 330)))} ${fix((0.24 + 0.5 * age) * (0.7 + 0.6 * noise(i + 340)))})`)
  }
}
/** Baba de lava: engrossa na mandíbula, solta e cai. */
const DRIPS = [{ x: 286, y: 104, every: 2.3, seed: 0 }, { x: 290, y: 146, every: 3.1, seed: 1.1 }, { x: 297, y: 112, every: 3.7, seed: 2.2 }]
function drool(t: number, f: Frame, heat: number) {
  if (heat < 0.3) return ''
  return DRIPS.map(({ x, y, every, seed }) => {
    const age = (t + seed) % every
    const [px, py] = project(apply(f.jaw, lift(x, y, 88)))
    const fall = Math.max(0, age - 0.7)
    const r = 2.3 * ramp(age, 0, 0.7) * (1 - ramp(fall, 0.5, 0.9))
    if (r < 0.1) return ''
    const [cy, long] = [py + 260 * fall * fall, r * (1.3 + 5 * fall)]
    return `M${fix(px)} ${fix(cy - long)}Q${fix(px + r * 1.5)} ${fix(cy)} ${fix(px)} ${fix(cy + r)}Q${fix(px - r * 1.5)} ${fix(cy)} ${fix(px)} ${fix(cy - long)}Z`
  }).join('')
}

const TRAIL = 6
/** Rastro das garras: por onde a ponta de cada uma passou há pouco. */
export const trailTimes = (mood: Mood, t: number) => (Math.max(clawing(mood, t, 'L'), clawing(mood, t, 'R')) > 0.02 ? Array.from({ length: TRAIL }, (_, k) => t - 0.021 * (k + 1)) : [])
export function drawTrails(ink: Ink, mood: Mood, t: number, frames: Frame[]) {
  for (const s of ['L', 'R'] as const) {
    const power = clawing(mood, t, s)
    ink.fade(`trail.${s}`, power)
    ink.d(`trail.${s}`, power > 0.02 && frames.length > 1 ? DIGITS[s].slice(1, 4).map(({ tip }, i) => ribbon(frames.map((f) => apply(f.digits[s][i + 1][1], tip)))).join('') : '')
  }
}
const ribbon = (points: V3[]) => {
  const flat = points.map(project)
  const side = (sign: number) => flat.map((p, k): Pt => {
    const [a, b] = [flat[Math.max(0, k - 1)], flat[Math.min(flat.length - 1, k + 1)]]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const w = (5 * Math.sin((Math.PI * (k + 0.4)) / (flat.length - 0.2)) * sign) / len
    return [p[0] - (b[1] - a[1]) * w, p[1] + (b[0] - a[0]) * w]
  })
  const left = side(1)
  return `M${fix(left[0][0])} ${fix(left[0][1])}${smooth([...left, ...side(-1).reverse()])}Z`
}

export function drawFire(ink: Ink, mood: Mood, t: number, frame: Frame, ago: (age: number) => Frame, { heat, fire, struck }: { heat: number; fire: number; struck?: Pt }) {
  const mouth = mouthOf(frame)
  const blowing = breathed(mood, t) + breathed(mood, t - LIFE / 2) + breathed(mood, t - LIFE) > 0.05
  const { shapes, lit } = blowing ? jet(mood, t, [mouth, ...[1, 2, 3, 4, 5].map((k) => mouthOf(ago(k * MEMORY)))]) : { shapes: FIRE_LAYERS.map(() => ''), lit: 0 }
  FIRE_LAYERS.forEach(({ opacity }, l) => {
    ink.d(`fire.${l}`, shapes[l])
    ink.fade(`fire.${l}`, opacity * lit)
  })
  const [gx, gy] = project(mouth.from)
  ink.move('fire.glow', `translate(${fix(gx)} ${fix(gy)}) scale(${fix(0.6 + 1.7 * fire + 0.06 * Math.sin(t * 17))})`)
  ink.fade('fire.glow', heat * (0.22 + 0.78 * fire))
  ink.d('fire.chips', chips(mood, t, struck ? lift(...struck, 120) : apply(frame.chest, lift(280, 290, 120))))
  ink.d('fire.gust', gust(mood, t))
  ink.d('fire.stomp', stomp(mood, t))
  cough(ink, mood, t, mouth)
  ink.d('fire.drool', drool(t, frame, heat))
}
