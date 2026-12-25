import { noise, type Pt } from '../../battle/art'
import { waterAt } from './bath'
import type { Side } from '../body/clips'
import type { Mood } from './gestures'
import { cupped, fistEnds, palmOf, rivulets, tipOf, type HandPose } from '../body/hand'
import { clamp, disc, fix, lerp, mixPt, p2, ramp, type Pen } from '../body/kin'

/*
 * A água (e, no fim, o sangue) que as mãos levam: a concha cheia, o jorro que cai no ombro, o que escorre do punho que
 * torce a mecha, os pingos sacudidos e os que se soltam das pontas dos dedos. Cada gota sai de onde a mão estava no
 * instante em que se soltou (past) e dali em diante só cai.
 */
const FALL = 210
/** Linha d'água da poça no espaço do tronco, já descido até ela. */
const POOL_LINE = 192
const ROCK = 296
/** Onde o jorro bate: no alto do ombro de cá. */
const SPLASH: Pt = [334, 127]

const tear = (x: number, y: number, r: number, stretch = 1) =>
  `M${fix(x)} ${fix(y - r * 1.8 * stretch)}Q${fix(x + r * 1.15)} ${fix(y)} ${fix(x)} ${fix(y + r)}Q${fix(x - r * 1.15)} ${fix(y)} ${fix(x)} ${fix(y - r * 1.8 * stretch)}Z`
const ringOn = (x: number, y: number, r: number) => `M${fix(x - r)} ${fix(y)}a${fix(r)} ${fix(r * 0.2)} 0 1 1 ${fix(r * 2)} 0a${fix(r)} ${fix(r * 0.2)} 0 1 1 ${fix(-r * 2)} 0`

/** Pingos das pontas dos dedos: um dedo de cada vez, a cada wait segundos. */
function drips(past: (t: number) => HandPose, t: number, wait: number, floor: number, seed: number) {
  let d = ''
  for (let j = 0; j < 2; j++) {
    const born = Math.floor(t / wait - j * 0.5) * wait + j * 0.5 * wait
    const age = t - born
    const [grow, fall] = [clamp(age / (wait * 0.4)), Math.max(0, age - wait * 0.4)]
    const finger = Math.floor(5 * noise(seed + Math.round(born * 10)))
    const [x, y] = tipOf(past(born + wait * 0.4 < t ? born + wait * 0.4 : t), finger)
    const at = y + 0.6 + FALL * fall * fall
    if (at < floor) d += tear(x, at, 0.35 + 0.55 * grow, 1 + fall * 2)
  }
  return d
}

export function drawWater(ink: Pen, mood: Mood, t: number, hands: Partial<Record<Side, HandPose>>, past: Record<Side, (t: number) => HandPose>) {
  const { near } = hands
  const { s, lure } = mood
  const floor = lure ? POOL_LINE : ROCK
  if (s < 4) {
    ink.d('drip.near', drips(past.near, t, lure ? 1.1 : 1.9, floor, 3))
    if (hands.far) ink.d('drip.far', drips(past.far, t + 0.7, 2.6, floor, 8))
  }
  if (s === 3 && near) {
    // O sangue do rasgo mancha as pontas dos dedos que o apertam e pinga delas.
    ink.d('blood.near', [0, 1, 2, 3].map((i) => {
      const [x, y] = tipOf(near, i)
      return disc(x, y, 1 + 0.3 * noise(i))
    }).join('') + drips(past.near, t + 0.4, 1.5, floor, 21))
  }
  if (!lure || !near) return

  const { full, pour, sift, wring, wet, stir, fling, dips } = waterAt(t)
  ink.d('water.cup', full > 0 ? cupped(near) : '')
  ink.fade('water.cup', 0.55 * full)
  const [gx, gy] = palmOf(near, 9.4, 0.6, 2.8)
  ink.d('water.cup.glint', full > 0 ? `M${fix(gx - 1.6)} ${fix(gy)}Q${fix(gx)} ${fix(gy - 0.7)} ${fix(gx + 1.6)} ${fix(gy - 0.1)}` : '')
  ink.fade('water.cup.glint', full)
  ink.d('water.film', wet > 0 ? rivulets(near) : '')
  ink.fade('water.film', 0.5 * wet)

  // Jorro: um fio por dedo, que se juntam num só antes de bater no ombro e correr por ele.
  if (pour > 0) {
    const mouths = [0, 1, 2, 3].map((i): Pt => [tipOf(near, i)[0], tipOf(near, i)[1]])
    const neck = mixPt(mixPt(mouths[1], SPLASH, 0.5), SPLASH, 0.1)
    ink.d('water.pour', mouths.map((m, i) => `M${p2(m)}C${fix(m[0] + 1.4)} ${fix(m[1] + 1)} ${fix(neck[0] + i * 0.5 - 0.8)} ${fix(neck[1] - 4)} ${fix(neck[0] + i * 0.35 - 0.5)} ${fix(neck[1])}L${fix(SPLASH[0] + i * 0.7 - 1)} ${fix(SPLASH[1])}`).join(''))
    ink.d('water.splash', Array.from({ length: 11 }, (_, i) => {
      const u = (t * 2.3 + noise(i + 60)) % 1
      const [vx, vy] = [(noise(i + 61) - 0.45) * 22, -9 - 10 * noise(i + 62)]
      return disc(SPLASH[0] + vx * u, SPLASH[1] + vy * u + 24 * u * u, 0.7 * (1 - 0.5 * u))
    }).join(''))
  }
  ink.fade('water.pour', 0.85 * pour)
  ink.fade('water.splash', 0.9 * pour)

  // Punhado que escorre entre os dedos abertos: um fio por dedo, que afina e se quebra em contas antes da poça.
  if (sift > 0) {
    const tips = [0, 1, 2, 3].map((i) => tipOf(near, i))
    ink.d('water.sift', tips.map(([x, y], i) => {
      const cut = y + (POOL_LINE - y) * (0.55 + 0.12 * Math.sin(t * 5 + i * 1.7))
      return `M${fix(x)} ${fix(y)}Q${fix(x + 0.6 * Math.sin(t * 7 + i))} ${fix((y + cut) / 2)} ${fix(x)} ${fix(cut)}`
    }).join(''))
    ink.d('water.sift.drops', tips.flatMap(([x, y], i) => [0, 1, 2].map((j) => {
      const u = (t * 1.5 + i * 0.23 + j / 3) % 1
      return tear(x + 0.5 * Math.sin(i + j), lerp(y + (POOL_LINE - y) * 0.45, POOL_LINE, u * u), 0.62, 1 + u)
    })).join(''))
  }
  ink.fade('water.sift', 0.85 * sift)
  ink.fade('water.sift.drops', 0.9 * sift)

  // Punho que torce a mecha: a água sai espremida do lado do mínimo, em fio enquanto há força e em pingos no fim.
  if (wring > 0) {
    const [, [x, y]] = fistEnds(near)
    const run = Array.from({ length: 6 }, (_, i) => y + (POOL_LINE - y) * (i / 5))
    const jet = (dx: number, k: number) => `M${fix(x + dx)} ${fix(y)}${run.slice(1).map((yy, i) => `L${fix(x + dx + 0.7 * Math.sin(t * 17 - i * 1.3 + k))} ${fix(yy)}`).join('')}`
    ink.d('water.wring', jet(-0.8, 0) + jet(1, 2))
    ink.d('water.wring.drops', Array.from({ length: 12 }, (_, i) => {
      const u = (t * 1.7 + noise(i + 80)) % 1
      return tear(x + (noise(i + 81) - 0.5) * 9, y + (POOL_LINE - y) * u * u, 0.7, 1 + u)
    }).join(''))
  }
  ink.fade('water.wring', 0.8 * wring)
  ink.fade('water.wring.drops', 0.9 * wring)

  // Estalo dos dedos: um leque de pingos que voa para o lado do aluno.
  ink.d('water.fling', fling > 0 && fling < 0.7
    ? [0, 1, 2, 3].flatMap((i) => {
        const [x, y] = tipOf(past.near(t - fling), i)
        return [0, 1, 2].map((j) => {
          const [vx, vy] = [-58 - 46 * noise(i * 3 + j + 90), -34 + 40 * noise(i * 3 + j + 95)]
          return disc(x + vx * fling, y + vy * fling + 120 * fling * fling, 0.85 * (1 - fling))
        })
      }).join('')
    : '')

  // Anéis na poça: onde a mão mergulhou, sob a ponta do dedo que a remexe e onde cai o que escorre das mãos.
  const rings = dips.map((at) => ({ x: past.near(at).wrist[0], age: t - at })).filter(({ age }) => age < 2)
  const falls = [[tipOf(near, 0)[0], stir], [fistEnds(near)[1][0], wring], [tipOf(near, 1)[0], sift]].filter(([, on]) => on > 0.05)
  ink.d('water.rings', rings.map(({ x, age }) => ringOn(x, POOL_LINE, 3 + 15 * age) + ringOn(x, POOL_LINE, 1 + 9 * age)).join('')
    + falls.map(([x]) => [0, 0.5].map((p) => ringOn(x, POOL_LINE + 1, lerp(2, 13, (t * 0.9 + p) % 1))).join('')).join(''))
  ink.fade('water.rings', 0.55 * Math.max(0, ...rings.map(({ age }) => 1 - ramp(age, 0.4, 2)), ...falls.map(([, on]) => on)))
  // Esteira que o dedo risca na água: o caminho dele no último segundo, deitado na superfície.
  ink.d('water.wake', stir > 0 ? `M${[0, 0.12, 0.24, 0.36, 0.5, 0.66, 0.84].map((back) => {
    const tip = tipOf(past.near(t - back), 0)
    return `${fix(tip[0])} ${fix(POOL_LINE + 1 + tip[2] * 0.14)}`
  }).join('L')}` : '')
  ink.fade('water.wake', 0.6 * stir)
}
