import { degreeOf, DROPPING, FIRST_SPIKE, FREED, loosening, STEPS } from '../../monsters/earth/damage'
import { ATTACKS, BURST, CAVE_IN, FALL, RISE } from '../../monsters/earth/motion'
import { BATS } from '../../scenes/cavern/detail/bats'
import { SCARE } from '../../scenes/cavern/detail/drift'
import { DROPS, falling } from '../../scenes/cavern/detail/drops'
import { duck, sample, take, thump } from '../../sound'
import { awake, fall, lured, mass, smack, swing, vary } from '../foley'
import type { Beat, Score } from '../score'

// Numa caverna funda, tudo volta molhado. As patas, a respiração e o rosnado vêm das marcas que a simulação avisa
// (monsters/earth/world.ts); os tempos dos ataques e da queda são os de monsters/earth/motion.ts.

/** Voz de pedra: o ronco do peito, o urro soprado e, por baixo, um mugido desacelerado que treme o chão. */
function roar(at: number, dur: number, gain: number, rate = 1) {
  take('roar-drake', 3, 3.2, { at, rate: vary(0.62 * rate, 0.04), dur, gain, pan: 0.35, wet: 0.5, attack: 0.08, fade: dur * 0.4 })
  sample('roar-airy', { at, rate: vary(0.42 * rate, 0.04), dur, gain: gain * 0.55, pan: 0.35, wet: 0.5, attack: 0.1, fade: dur * 0.4 })
  take('bellow-ox', 3, 2.45, { at: at + 0.04, rate: vary(0.3 * rate, 0.04), dur, gain: gain * 0.7, pan: 0.3, wet: 0.45, attack: 0.12, fade: dur * 0.4, muffle: 1400 })
  mass(at, dur, gain * 1.3, 0.2)
}
/** Placa que racha, se solta do corpo e bate no chão uns 0,95 s depois. */
function plate(at: number, size: number, pan: number) {
  take('stone-break', 3, 1.3, { at, rate: vary(0.75), dur: 0.8, gain: 0.26 * size, pan, wet: 0.35 })
  take('ice-lake', 6, 1.5, { at, rate: vary(0.6), dur: 0.5, gain: 0.14 * size, pan, wet: 0.35, muffle: 3200 })
  slab(at + 0.95, size * 0.8, pan)
}
/** Laje ou placa no chão: o baque, o quique e as lascas. */
function slab(at: number, size: number, pan: number) {
  take('thud', 3, 0.85, { at, rate: vary(0.7), gain: 0.24 * size, pan, wet: 0.35, muffle: 2400 })
  take('step-stone-dry', 4, 0.25, { at: at + 0.02, rate: vary(0.5), gain: 0.3 * size, pan, wet: 0.35 })
  take('step-stone-dry', 4, 0.25, { at: at + 0.24, rate: vary(0.6), gain: 0.14 * size, pan, wet: 0.35 })
  rubble(at + 0.05, 0.7, 0.1 * size, pan)
}
const rubble = (at: number, dur: number, gain: number, pan = 0) => sample('stones-clatter', { at, offset: Math.random() * 0.6, rate: vary(0.7), dur, gain, pan, wet: 0.4, fade: dur * 0.7, muffle: 4000 })
/** O chão que abala: o grave longo e o entulho que vem atrás. */
function quake(at: number, size: number, pan = 0) {
  sample('boom-far', { at, rate: 0.6, dur: 2.6, gain: 0.34 * size, pan, wet: 0.45, fade: 1.8, muffle: 1500 })
  sample('boom-rubble', { at: at + 0.1, offset: 3.2, rate: vary(0.7), dur: 2.2, gain: 0.2 * size, pan, wet: 0.45, attack: 0.1, fade: 1.5, muffle: 2800 })
  thump(at, 2.2, 0.6 * size, pan, 0.35)
  duck(0.45 * size, 1.2, at)
}
/** Asas miúdas de couro, batendo por dur segundos. */
function flutter(at: number, dur: number, gain: number, pan: number) {
  for (let t = 0; t < dur; t += 0.3 + Math.random() * 0.25) take('cloth-flap', 5, 0.8, { at: at + t, rate: vary(2.1, 0.12), dur: 0.14, gain: gain * Math.sin((Math.PI * (t + 0.2)) / (dur + 0.4)), pan, wet: 0.6, muffle: 4200 })
}
/** A n-ésima estalactite de um golpe: o estalo no teto, a queda e o chão. */
function spike(n: number) {
  const pan = Math.random() * 1.2 - 0.6
  const lands = loosening(n) + DROPPING
  take('ice-lake', 6, 1.5, { at: loosening(n) - 0.05, rate: vary(0.8), dur: 0.5, gain: 0.16, pan, wet: 0.5, muffle: 3500 })
  take('stone-break', 3, 1.3, { at: lands, rate: vary(0.85), gain: 0.22, pan, wet: 0.45 })
  rubble(lands + 0.1, 1, 0.15, pan)
}

/** Instante, dentro do laço de period segundos, em que passa at. */
const within = (period: number, at: number) => ((at % period) + period) % period

const STRIKES = ATTACKS.map((a) => a.strikes)
const SCREAMS: ((s: number) => void)[] = [
  // Pisão: a pata sobe com um ronco, bate, e a onda de lajes corre para a direita.
  () => {
    take('growl-drake', 3, 2.7, { at: 0.15, rate: 0.6, dur: 1, gain: 0.3, pan: 0.3, wet: 0.4, attack: 0.3, fade: 0.3 })
    swing(STRIKES[0] - 0.22, 1, 0.05, 0.22)
    fall(STRIKES[0], 1.5, 0.05)
    quake(STRIKES[0], 1.1, 0.1)
    for (let k = 0; k < 6; k++) {
      take('stone-break', 3, 1.3, { at: STRIKES[0] + 0.06 + 0.075 * k, rate: vary(0.62), dur: 0.8, gain: 0.2, pan: 0.25 + 0.12 * k, wet: 0.35 })
      slab(STRIKES[0] + 0.95 + 0.08 * k, 0.5, 0.25 + 0.12 * k)
    }
  },
  // Rugido: enche o peito, solta, e o sopro varre a poeira e o cascalho.
  (s) => {
    sample('roar-hiss', { rate: 0.38, dur: 0.7, gain: 0.2, pan: 0.35, wet: 0.35, attack: 0.45, fade: 0.1, muffle: 2400 })
    roar(0.62, 2.1, 0.75, 1 + s * 0.03)
    take('wind-gust', 4, 2.5, { at: 0.72, rate: 0.8, dur: 1.7, gain: 0.34, pan: 0.7, wet: 0.4, attack: 0.15, fade: 0.9 })
    rubble(0.95, 1.3, 0.16, 0.8)
    duck(0.45, 2, 0.6)
  },
  // Chifrada: recua, mergulha e arranca o chão para cima.
  () => {
    take('growl-lion', 2, 2.2, { at: 0.05, rate: 0.5, dur: 0.8, gain: 0.3, pan: 0.3, wet: 0.4, attack: 0.15, fade: 0.3 })
    swing(0.74, 1, 0.5, 0.3)
    take('stone-break', 3, 1.3, { at: STRIKES[2], rate: 0.6, gain: 0.34, pan: 0.6, wet: 0.35 })
    quake(STRIKES[2], 0.6, 0.6)
    swing(1.08, 0.9, 0.6, 0.26)
    roar(1.02, 0.9, 0.45, 1.15)
    slab(2, 0.7, 0.8)
    slab(1.8, 0.6, 0.6)
  },
]

const score: Score = {
  files: ['bellow-ox', 'boom-far', 'boom-rubble', 'breath-dying', 'cloth-flap', 'drip', 'drip-water', 'drone-low', 'glass-sing', 'growl-drake', 'growl-hollow', 'growl-lion', 'ice-lake', 'roar-airy', 'roar-drake', 'roar-hiss', 'scales', 'step-dirt', 'step-stone-dry', 'stone-break', 'stone-grind', 'stones-clatter', 'swoosh', 'thud', 'wind-gust', 'wind-ruin'],
  beds: (scene) => [
    { file: 'drone-low', gain: scene.s === 4 ? 0.006 : lured(scene) ? 0.026 : 0.014, rate: 0.5, muffle: 320 },
    // Os cristais zunem baixinho.
    { file: 'glass-sing', gain: 0.004, rate: 0.5, muffle: 1600, pan: 0.5, wet: 0.6 },
    // A brecha no teto deixa entrar o vento de fora.
    { file: 'wind-ruin', gain: 0.006 + 0.022 * (degreeOf(scene.hp, scene.max) / STEPS), rate: 0.7, muffle: 1100, pan: 0.35 },
  ],
  smil: [
    ['[data-sound=terra-fore]', 0, (at, pan, scene) => awake(scene) && step(at, 1, pan)],
    ['[data-sound=terra-hind]', 0, (at, pan, scene) => awake(scene) && step(at, 0.75, pan)],
    ['[data-sound=terra-breath]', 0, (at, pan, scene) => {
      if (lured(scene)) {
        // Debaixo da terra: só o grave, e o monte que assenta.
        take('growl-hollow', 4, 2.65, { at, rate: vary(0.42), dur: 2.6, gain: 0.2, wet: 0.5, attack: 0.7, fade: 1.3, muffle: 700 })
        rubble(at + 0.4, 1, 0.035)
        return
      }
      const tired = scene.s === 4 ? 0.5 : 0.7 + scene.s * 0.2
      take('roar-hiss', 2, 1.1, { at, rate: vary(0.36), gain: 0.09 * tired, pan, wet: 0.4, attack: 0.5, fade: 1, muffle: 1100 + scene.s * 400 })
    }],
    ['[data-sound=terra-bats]', 0, (at) => [-0.6, 0.05, 0.65].forEach((pan, i) => flutter(at + 0.1 + i * 0.12, SCARE - 1.6, 0.05, pan))],
    ['[data-sound=terra-growl]', 0, (at, pan, scene) => awake(scene) && take('growl-drake', 3, 2.7, { at: at + 0.15, rate: vary(0.6), dur: 2.5, gain: 0.34, pan, wet: 0.45, attack: 0.3, fade: 1.1 })],
  ],
  clock: [
    // Cada gota, no instante em que bate: na poça, a água; na pedra, só o estalo.
    ...DROPS.map((drop): Beat => [drop.every, within(drop.every, falling(drop) - drop.ahead), (at) =>
      take(drop.ring ? 'drip' : 'drip-water', drop.ring ? 4 : 7, drop.ring ? 0.3 : 0.4, { at, rate: vary(drop.ring ? 0.85 : 1.15, 0.12), gain: 0.05 * drop.size, pan: Math.random() * 1.2 - 0.6, wet: 0.75 })]),
    // A volta que cada morcego dá de tempos em tempos.
    ...BATS.map(({ every, ahead, lasts }): Beat => [every, within(every, -ahead), (at, _, { s }) => s < 4 && flutter(at, lasts, 0.022, 0.3)]),
  ],
  loose: [
    // O teto que esfarela mais a cada ferida.
    [7, (at, _, { hp, max }) => Math.random() < 0.2 + degreeOf(hp, max) / STEPS && rubble(at, 0.9, 0.06, Math.random() * 1.4 - 0.7)],
    // O bicho enterrado se mexe, e a pedra range em volta dele.
    [9, (at, _, scene) => lured(scene) && take('stone-grind', 2, 5.2, { at, rate: 0.42, dur: 2.4, gain: 0.07, pan: 0.55, wet: 0.5, attack: 0.7, fade: 1.4, muffle: 1200 })],
  ],
  react(scene, was, event) {
    const { s } = scene
    const asleep = lured(scene)
    if (event?.kind === 'attack') {
      if (asleep) {
        quake(0.03, 1)
        ;[0, 0.12, 0.24, 0.36].forEach((at, k) => slab(at + 0.85, 0.6, k * 0.35 - 0.4))
      } else if (s < 4) SCREAMS[(scene.strikes - 1) % SCREAMS.length](s)
    }
    if (event?.kind === 'hit') {
      if (asleep) quake(0.03, 0.6)
      else if (s < 4) {
        smack(0.03, 1, 0.1)
        rubble(0.04, 0.6, 0.16, 0)
        if (!lured(was)) roar(0.08, 0.8, 0.4, 1.25)
      }
    }
    const [from, to] = [degreeOf(was.hp, was.max), degreeOf(scene.hp, scene.max)]
    if (to <= from) return
    if (asleep) {
      // Ele acorda: a ponta do monte se abre, a terra escorre e a cabeça sai rosnando.
      take('stone-break', 3, 1.3, { at: 0.03, rate: 0.6, gain: 0.34, pan: 0.4, wet: 0.45 })
      take('stone-grind', 2, 5.2, { at: 0.05, rate: 0.5, dur: 1.4, gain: 0.2, pan: 0.4, wet: 0.45, attack: 0.05, fade: 0.9, muffle: 2200 })
      rubble(0.15, 1.5, 0.2, 0.3)
      ;[0.6, 0.75, 0.9].forEach((at, k) => slab(at, 0.55, 0.3 + k * 0.15))
      take('growl-drake', 3, 2.7, { at: 0.45, rate: vary(0.55), dur: 2.3, gain: 0.4, pan: 0.4, wet: 0.45, attack: 0.3, fade: 1 })
      return
    }
    for (let n = Math.max(from + 1, FIRST_SPIKE); n <= to; n++) spike(n - Math.max(from + 1, FIRST_SPIKE))
    if (lured(was)) {
      // Ele força a terra, o monte estoura e ele se firma rugindo.
      take('stone-grind', 2, 5.2, { rate: 0.6, dur: 1, gain: 0.26, pan: 0.4, wet: 0.4, fade: 0.2 })
      quake(BURST, 1.4)
      take('stone-break', 3, 1.3, { at: BURST, rate: 0.5, gain: 0.4, wet: 0.35 })
      ;[1.15, 1.25, 1.4, 1.6].forEach((at, k) => slab(at, 0.8, k * 0.45 - 0.7))
      if (to > FREED && s < 4) plate(RISE, 0.8, 0.1)
      if (s < 4) roar(1.25, 1.7, 0.7)
    } else if (s < 4) plate(0.02, 1, Math.random() * 0.6 - 0.3)
    if (s < 4) return
    // A queda: o urro que quebra, os joelhos, a garupa, a cabeça; o teto que desaba em volta. Depois, só a goteira.
    roar(0.05, 1.4, 0.65, 1.1)
    fall(FALL.knees, 1.2, 0.05)
    plate(FALL.knees, 0.8, -0.2)
    fall(FALL.rump, 1.1, -0.45)
    fall(FALL.head, 0.9, 0.5)
    rubble(FALL.head + 0.05, 1.2, 0.16, 0.4)
    take('stone-break', 3, 1.3, { at: FALL.vault - CAVE_IN, rate: 0.55, gain: 0.38, pan: 0.3, wet: 0.5 })
    rubble(FALL.vault - CAVE_IN, 1.2, 0.18, 0.3)
    quake(FALL.vault, 1.1, 0.3)
    ;[-0.08, 0, 0.07, 0.16].forEach((late, k) => slab(FALL.vault + late, 1, 0.1 + k * 0.15))
    sample('breath-dying', { at: FALL.vault + 0.7, offset: 1.1, rate: 0.5, dur: 4, gain: 0.2, pan: 0.45, wet: 0.5, attack: 0.3, fade: 2.4, muffle: 1800 })
  },
}
/** Pata de toneladas: o baque surdo, a terra que cede e as placas do ombro batendo umas nas outras. */
function step(at: number, size: number, pan: number) {
  thump(at, 1.5 * size, 0.42 * size, pan, 0.3)
  take('step-dirt', 6, 0.55, { at, rate: vary(0.42), gain: 0.3 * size, pan, wet: 0.35, muffle: 2600 })
  take('step-stone-dry', 4, 0.25, { at: at + 0.06, rate: vary(0.45), gain: 0.08 * size, pan, wet: 0.35 })
  sample('scales', { at: at - 0.15, offset: 5.3 + Math.random(), rate: vary(0.4), dur: 0.5, gain: 0.05 * size, pan, wet: 0.3, fade: 0.3, muffle: 1300 })
}
export default score
