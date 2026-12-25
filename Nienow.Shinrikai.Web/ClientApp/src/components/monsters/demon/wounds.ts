import { noise, type Pt } from '../../battle/art'
import { clamp, fix, lerp, p2, ramp } from '../body/kin'
import { WOUNDS } from './detail/wounds'
import type { Ink } from './ink'
import { molten } from './look'
import type { Mood } from './motion'
import type { Outline, Skin } from './skin'
import { lift } from './space'

/*
 * Feridas em movimento: cada uma se abre num estalo, solta lascas, jorra quente e esfria; o pedaço maior cai e fica no chão até
 * ela fechar.
 */
/** Quanto cada ferida está aberta, de 0 a 1. */
export const openings = ({ wounds: { hurt, since, shut } }: Mood, t: number) => WOUNDS.map((_, i) => {
  const age = t - since[i]
  return i < hurt ? clamp(age / 0.12) * (1 + 0.35 * Math.exp(-age * 7) * Math.sin(age * 26)) : 1 - ramp(t - shut[i], 0, 0.9)
})
/** Lava exposta: sai branca de quente e leva uns segundos para ficar pouco acima da do corpo; hot é quanto o miolo passa disso. */
export const exposed = (heat: number, age: number, hot = 1) => molten(hot * lerp(1.6, Math.max(0.22, heat * 1.15), ramp(age, 0.2, 11)))

/** Abre ou fecha um contorno em torno do meio dele. */
export function spread({ p, ends }: Outline, l: number, k: number) {
  const [from, to] = [(l ? ends[l - 1] : 0) * 3, ends[l] * 3]
  for (let c = 0; c < 3; c++) {
    let mid = 0
    for (let i = from + c; i < to; i += 3) mid += p[i]
    mid /= (to - from) / 3
    for (let i = from + c; i < to; i += 3) p[i] = lerp(mid, p[i], k)
  }
}

/** Meia largura do chifre na altura do corte. */
const STUMP = 6.5
const TIP = WOUNDS.findIndex((w) => w.kind === 'snap')
/** O que passa do corte recua até ele: a ponta do chifre se foi. depth é a profundidade do meio do corte. */
export function snapped(skin: Skin, home: Float64Array, open: number[], depth: number) {
  const cut = WOUNDS[TIP]
  if (cut.kind !== 'snap') return
  const [nx, ny] = cut.toward
  const [endX, endY] = lift(cut.at[0], cut.at[1], depth)
  for (let i = 0; i < home.length; i += 3) {
    const [x0, y0] = lift(cut.at[0], cut.at[1], home[i + 2])
    const beyond = (home[i] - x0) * nx + (home[i + 1] - y0) * ny
    const across = (home[i] - x0) * -ny + (home[i + 1] - y0) * nx
    // O chifre é curvo: a ponta, que pendia para o lado, também volta para dentro da largura do corte.
    const inside = 0.8 * clamp(across, -STUMP, STUMP)
    const gone = beyond > 0 ? open[TIP] : 0
    // Um pouco para dentro, por baixo da face partida.
    skin.rest[i] = lerp(home[i], endX - ny * inside - nx * 1.5, gone)
    skin.rest[i + 1] = lerp(home[i + 1], endY + nx * inside - ny * 1.5, gone)
    skin.rest[i + 2] = lerp(home[i + 2], depth, gone)
  }
}

/** Logo acima da linha dos dedos dos pés: mais abaixo, a fumaça engoliria o que cai. */
const GROUND = 562
const FALL = 1150
/** Segundos até o maior dos pedaços parar. */
const LANDED = 1.4
/** Quanto a ponta do chifre gira na queda, para parar deitada. */
const LYING = -2.25 * Math.PI
/** Lugar de um estilhaço age segundos depois de se soltar: cai na direção de rest, quica uma vez e para. */
function dropped([x, y]: Pt, rest: number, age: number, seed: number, turn: number) {
  const height = GROUND + 7 * noise(seed + 3) - y
  const [land, hop] = [Math.sqrt((2 * height) / FALL), 0.26]
  const away = rest - x
  const run = clamp(age / (land + hop))
  const lift = age < land ? height - 0.5 * FALL * age * age : 26 * Math.sin(Math.PI * clamp((age - land) / hop))
  return { x: x + away * run, y: y + height - lift, turn: turn * run }
}
const CHIPS = 9
/** Lascas miúdas que saltam na hora em que a ferida se abre. */
function chips([x, y]: Pt, age: number, seed: number) {
  if (age < 0 || age > 0.75) return ''
  return Array.from({ length: CHIPS }, (_, i) => {
    const [turn, push, life] = [-Math.PI * (0.1 + 0.8 * noise(seed + i)), 90 + 190 * noise(seed + i + 20), 0.4 + 0.35 * noise(seed + i + 40)]
    if (age > life) return ''
    const [cx, cy] = [x + Math.cos(turn) * push * age, y + Math.sin(turn) * push * age + 340 * age * age]
    const r = (1.2 + 2.6 * noise(seed + i + 60)) * (1 - age / life)
    const a = turn + age * 14
    return `M${[0, 2.3, 4].map((o) => p2([cx + r * Math.cos(a + o), cy + r * Math.sin(a + o)])).join('L')}Z`
  }).join('')
}
/** Gota que se junta na beirada, pinga e some no caminho. */
function drop([x, y]: Pt, t: number, seed: number) {
  const age = (t + seed * 0.7) % (1.7 + 0.5 * noise(seed))
  const fall = Math.max(0, age - 0.6)
  const r = 1.9 * ramp(age, 0, 0.6) * (1 - ramp(fall, 0.45, 0.8))
  if (r < 0.1) return ''
  const [cy, long] = [y + 330 * fall * fall, r * (1.4 + 5 * fall)]
  return `M${fix(x)} ${fix(cy - long)}Q${fix(x + r * 1.5)} ${fix(cy)} ${fix(x)} ${fix(cy + r)}Q${fix(x - r * 1.5)} ${fix(cy)} ${fix(x)} ${fix(cy - long)}Z`
}

export const RUBBLE = WOUNDS.flatMap((w, i) => (w.kind === 'hole' ? [] : [{ i, horn: w.kind === 'snap' }]))
/** Lascas, gotas e o entulho no chão. spot diz onde está agora um ponto da ferida i. */
export function drawDebris(ink: Ink, mood: Mood, t: number, open: number[], heat: number, spot: (i: number, at: Pt) => Pt) {
  const { since, hurt } = mood.wounds
  let [flying, falling] = ['', '']
  WOUNDS.forEach((w, i) => {
    const age = t - since[i]
    if (i < hurt) flying += chips(spot(i, w.at), age, i * 100)
    if (w.kind === 'cut' && w.drip && open[i] > 0.9 && heat > 0.3) falling += drop(spot(i, w.drip), t, i)
    if (w.kind === 'hole') return
    // Na queda ele desaba por cima do que já estava no chão.
    const under = mood.s === 4 && age > LANDED
    const id = `rubble.${under ? 'under' : 'over'}.${i}`
    ink.show(`rubble.${under ? 'over' : 'under'}.${i}`, false)
    ink.show(id, open[i] > 0.02)
    if (open[i] <= 0.02) return
    const { x, y, turn } = dropped(age < 1.5 && i < hurt ? spot(i, w.kind === 'snap' ? w.from : w.at) : w.from, w.rest, i < hurt ? age : 1e3, i * 31, w.kind === 'snap' ? LYING : (noise(i * 31 + 1) * 5 - 2.5) * Math.PI)
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    // No chão ele assenta: visto de lado, fica mais baixo.
    const lay = (shape: Pt[]) => shape.map(([px, py]): Pt => [x + 1.25 * (px * c - py * s), y + 0.9 * (px * s + py * c)])
    const points = lay(w.shard)
    ink.d(`${id}.rock`, `M${points.map(p2).join('L')}Z`)
    const closed = (shape: Pt[]) => `M${shape.map(p2).join('L')}Z`
    if (w.kind === 'snap') {
      ink.d(`${id}.face`, closed(lay(w.shine)))
      ink.d(`${id}.ember`, closed(lay(w.stub)))
      ink.d(`${id}.rings`, w.rings.map((ring) => `M${lay(ring).map(p2).join('L')}`).join(''))
    } else {
      // A face de cima pega a luz, e a de baixo, que encostava na lava, ainda guarda calor.
      const top = points.filter(([, py]) => py < y + 1)
      const toward = (k: number) => ([px, py]: Pt): Pt => [px + (x - px) * k, py + (y - py) * k]
      ink.d(`${id}.face`, closed([...top, ...[...top].reverse().map(toward(0.55))]))
      ink.d(`${id}.ember`, closed(points.slice(-3).map(toward(0.12))))
    }
    ink.tint(`${id}.ember`, exposed(0.1, age * 0.8))
    ink.fade(id, i < hurt ? 1 : open[i])
  })
  ink.d('wound.chips', flying)
  ink.d('wound.drops', falling)
  ink.tint('wound.drops', molten(heat * 1.2))
}
