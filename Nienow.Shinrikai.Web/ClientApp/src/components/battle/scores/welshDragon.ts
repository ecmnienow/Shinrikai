import { degreeOf, FREED, openAt, STEPS, WOUNDS } from '../../monsters/welsh/damage'
import { ATTACKS, BURST, DIVE, FALL, FLAME, FLAP, RISE } from '../../monsters/welsh/motion'
import { crackle, duck, sample, take, thump } from '../../sound'
import { awake, fall, lured, mass, smack, swing, vary } from '../foley'
import type { Score } from '../score'

// Numa noite de serra, com a lava estalando. As patas, a respiração, o rugido, as asas e a torre vêm das marcas que a simulação
// avisa (monsters/welsh/world.ts); os tempos dos ataques e da queda são os de monsters/welsh/motion.ts.

/** A voz do vermelho: o berro que, no Mabinogion, se ouve por toda a ilha. Sobe rasgado e só depois desce ao peito. */
function roar(at: number, dur: number, gain: number, rate = 1) {
  sample('roar-dragon', { at, rate: vary(0.78 * rate, 0.04), dur, gain, pan: 0.45, wet: 0.45, attack: 0.06, fade: dur * 0.4 })
  take('roar-drake', 3, 3.2, { at: at + 0.05, rate: vary(0.7 * rate, 0.04), dur, gain: gain * 0.6, pan: 0.45, wet: 0.4, attack: 0.08, fade: dur * 0.4 })
  sample('fire-roar', { at: at + 0.1, offset: 0.25, rate: 0.6, dur, gain: gain * 0.3, pan: 0.45, wet: 0.3, attack: 0.15, fade: dur * 0.4 })
  mass(at, dur, gain, 0.35)
}
/** O branco: a mesma fera, mais aguda, vinda de cima. */
function white(at: number, gain: number, pan = 0.5) {
  take('hawk-cry', 4, 0.7, { at, rate: vary(0.5, 0.05), gain, pan, wet: 0.5 })
  sample('roar-airy', { at, rate: vary(1.25, 0.05), dur: 0.9, gain: gain * 0.7, pan, wet: 0.45, attack: 0.04, fade: 0.5 })
}
/** Asa de couro do tamanho de uma vela, empurrando o ar. */
function wing(at: number, size: number, pan: number) {
  take('cloth-flap', 5, 0.8, { at, rate: vary(0.4), gain: 0.32 * size, pan, wet: 0.3, muffle: 3400 })
  take('wind-gust', 4, 2.5, { at: at - 0.1, rate: 1.1, dur: 1, gain: 0.2 * size, pan, wet: 0.3, attack: 0.15, fade: 0.6, muffle: 2600 })
  mass(at, 0.5, 0.3 * size, pan)
}
/** Bloco de pedra que bate no chão e rola. */
function block(at: number, size: number, pan: number) {
  take('thud', 3, 0.85, { at, rate: vary(0.75), gain: 0.24 * size, pan, wet: 0.35, muffle: 2600 })
  take('step-stone-dry', 4, 0.25, { at: at + 0.02, rate: vary(0.5), gain: 0.28 * size, pan, wet: 0.3 })
  rubble(at + 0.08, 0.6, 0.1 * size, pan)
}
const rubble = (at: number, dur: number, gain: number, pan = 0) => sample('stones-clatter', { at, offset: Math.random() * 0.6, rate: vary(0.75), dur, gain, pan, wet: 0.35, fade: dur * 0.7, muffle: 4200 })
/** A água da lagoa que salta. */
function splash(at: number, size: number, pan: number) {
  sample('splash', { at, rate: vary(1.15 - 0.45 * size), gain: 0.42 * size, pan, wet: 0.35, fade: 0.8 })
  ;[0.35, 0.55, 0.8].forEach((late) => take('splash-small', 6, 0.8, { at: at + late, rate: vary(0.8), gain: 0.14 * size, pan: pan + Math.random() * 0.6 - 0.3, wet: 0.35 }))
}
function quake(at: number, size: number, pan = 0) {
  sample('boom-far', { at, rate: 0.7, dur: 2.2, gain: 0.32 * size, pan, wet: 0.4, fade: 1.6, muffle: 1600 })
  thump(at, 2, 0.6 * size, pan, 0.3)
  duck(0.4 * size, 1.1, at)
}
/** O que cada tipo de ferida quebra: chifre estala, pano rasga, escama se solta e tilinta no chão. */
const BREAKS = {
  rake: (at: number, pan: number) => {
    sample('scales', { at, offset: 5.3 + Math.random(), rate: 0.7, dur: 0.5, gain: 0.3, pan, wet: 0.25, fade: 0.3 })
    take('squelch', 6, 0.8, { at: at + 0.03, rate: vary(0.7), gain: 0.2, pan, wet: 0.2 })
    ;[0.5, 0.64, 0.83].forEach((late) => take('step-stone-dry', 4, 0.25, { at: at + late, rate: vary(1.3), gain: 0.1, pan: pan + Math.random() * 0.4 - 0.2, wet: 0.25 }))
    crackle({ at: at + 0.05, dur: 0.7, rate: 40, gain: 0.07, pan })
  },
  rip: (at: number, pan: number) => sample('cloth-rip', { at, rate: vary(0.62), gain: 0.34, pan, wet: 0.25 }),
  hole: (at: number, pan: number) => {
    sample('cloth-rip', { at, rate: vary(0.5), gain: 0.4, pan, wet: 0.25 })
    take('cloth-flap', 5, 0.8, { at: at + 0.25, rate: vary(0.6), gain: 0.16, pan, wet: 0.3 })
  },
  snap: (at: number, pan: number) => {
    take('bones-crack', 4, 1.05, { at, rate: vary(0.62), gain: 0.5, pan, wet: 0.3 })
    take('thud', 3, 0.85, { at: at + 0.85, rate: vary(1.2), gain: 0.16, pan, wet: 0.3 })
  },
}

const STRIKES = ATTACKS.map((a) => a.strikes)
const SCREAMS: ((s: number) => void)[] = [
  // Fogo: o peito puxa o ar, o jato estoura, ruge enquanto varre e morre num sopro.
  () => {
    sample('roar-hiss', { at: 0.05, rate: 0.42, dur: 0.95, gain: 0.3, pan: 0.2, wet: 0.35, attack: 0.6, fade: 0.1, muffle: 2600 })
    sample('fire-ignite', { at: STRIKES[0] - 0.42, rate: 1.05, gain: 0.3, pan: 0.45, wet: 0.3 })
    sample('flamethrower', { at: STRIKES[0], rate: 0.7, gain: 0.5, pan: 0.6, wet: 0.3, fade: 0.8 })
    sample('fire-roar', { at: STRIKES[0], offset: 0.25, dur: FLAME + 0.5, rate: 0.72, gain: 0.6, pan: 0.6, wet: 0.3, attack: 0.08, fade: 0.8 })
    mass(STRIKES[0], FLAME, 0.9, 0.5)
    crackle({ at: STRIKES[0] + 0.5, dur: 2.2, rate: 34, gain: 0.08, pan: 0.6 })
    duck(0.5, FLAME, STRIKES[0])
  },
  // Vendaval: empina rugindo, as asas caem, o ar varre tudo e as patas racham o chão.
  () => {
    roar(0.45, 1.3, 0.5, 1.05)
    wing(0.75, 0.9, -0.2)
    wing(STRIKES[1] - 0.12, 1.5, -0.1)
    fall(STRIKES[1], 1.4, 0.3)
    quake(STRIKES[1], 1.1, 0.3)
    take('wind-gust', 4, 2.5, { at: STRIKES[1] - 0.05, rate: 0.75, dur: 2.2, gain: 0.55, pan: 0.6, wet: 0.35, attack: 0.1, fade: 1.3 })
    rubble(STRIKES[1] + 0.05, 1.5, 0.24, 0.7)
    ;[0.5, 0.62, 0.8].forEach((late, k) => block(STRIKES[1] + late, 0.45, 0.5 + k * 0.15))
  },
  // Garra: a pata sobe com um rosnado, corta o ar e abre o chão, que fica ardendo.
  () => {
    take('growl-drake', 3, 2.7, { at: 0.1, rate: 0.8, dur: 0.95, gain: 0.4, pan: 0.4, wet: 0.35, attack: 0.25, fade: 0.3 })
    swing(STRIKES[2] - 0.2, 1, 0.4, 0.32)
    fall(STRIKES[2], 1, 0.4)
    take('stone-break', 3, 1.3, { at: STRIKES[2], rate: 0.75, gain: 0.36, pan: 0.45, wet: 0.3 })
    take('blade-scrape', 7, 0.5, { at: STRIKES[2] + 0.02, rate: 0.42, gain: 0.3, pan: 0.5, wet: 0.3 })
    sample('fire-burst', { at: STRIKES[2] + 0.08, rate: 0.9, dur: 2, gain: 0.32, pan: 0.5, wet: 0.3, fade: 1.4 })
    crackle({ at: STRIKES[2] + 0.2, dur: 2.6, rate: 26, gain: 0.06, pan: 0.45 })
  },
]

const score: Score = {
  files: ['blade-scrape', 'bones-crack', 'boom-far', 'breath-dying', 'bubbles', 'cloth-flap', 'cloth-rip', 'crickets', 'deep-water', 'fire', 'fire-burst', 'fire-ignite', 'fire-roar', 'flamethrower', 'frog', 'growl-drake', 'growl-hollow', 'hawk-cry', 'mud-bubbles', 'roar-airy', 'roar-dragon', 'roar-drake', 'roar-hiss', 'scales', 'splash', 'splash-small', 'squelch', 'steam-leak', 'step-dirt', 'step-stone-dry', 'stone-break', 'stone-grind', 'stones-clatter', 'swoosh', 'thud', 'waves-lap', 'wind-gust', 'wind-ruin', 'wood-crack', 'wood-creak'],
  beds: (scene) => {
    const hurt = degreeOf(scene.hp, scene.max) / STEPS
    const wind = { file: 'wind-ruin', gain: 0.012 + 0.012 * hurt, rate: 0.8, muffle: 1500 } as const
    if (scene.s === 4) return [wind, { file: 'waves-lap', gain: 0.03, rate: 0.8, muffle: 2400 }, { file: 'crickets', gain: 0.005, muffle: 5000, pan: -0.4 }]
    if (lured(scene)) return [
      wind,
      { file: 'crickets', gain: hurt > 0 ? 0 : 0.012, muffle: 6000, pan: -0.4 },
      { file: 'fire', gain: 0.012, rate: 1.1, muffle: 3500, pan: 0.25 },
      // A lagoa: mansa, com o ronco lá no fundo; depois do primeiro golpe, ferve.
      { file: 'deep-water', gain: 0.022, rate: 0.7, muffle: 500 },
      { file: 'bubbles', gain: hurt > 0 ? 0.05 : 0.01, rate: 0.7, muffle: 1800 },
    ]
    return [wind, { file: 'mud-bubbles', gain: 0.016 + 0.014 * hurt, rate: 0.5, muffle: 1500, pan: -0.2 }, { file: 'fire', gain: 0.014 + 0.026 * hurt, rate: 0.85, muffle: 2600, pan: 0.3 }]
  },
  smil: [
    ['[data-sound^=goch-fore]', 0, (at, pan, scene) => awake(scene) && step(at, 1, pan)],
    ['[data-sound^=goch-hind]', 0, (at, pan, scene) => awake(scene) && step(at, 0.75, pan)],
    ['[data-sound=goch-breath]', 0, (at, pan, scene) => {
      if (lured(scene)) {
        take('growl-hollow', 4, 2.65, { at, rate: vary(0.42), dur: 2.6, gain: 0.16, wet: 0.5, attack: 0.7, fade: 1.3, muffle: 600 })
        return
      }
      // Adormecido, ronca manso.
      const deep = scene.s === 4 ? 0.6 : 0.8 + scene.s * 0.2
      take('roar-hiss', 2, 1.1, { at, rate: vary(scene.s === 4 ? 0.3 : 0.42), gain: 0.08 * deep, pan, wet: 0.35, attack: 0.5, fade: 1, muffle: 1100 + scene.s * 300 })
    }],
    ['[data-sound=goch-cry]', 0, (at, _, scene) => {
      if (!awake(scene)) return
      sample('roar-hiss', { at: at + 0.05, rate: 0.5, dur: 0.5, gain: 0.16, pan: 0.4, wet: 0.3, attack: 0.3, fade: 0.1, muffle: 2400 })
      roar(at + 0.5, 2.7, 0.62, 1 + scene.s * 0.03)
      duck(0.4, 2.4, at + 0.5)
    }],
    ['[data-sound=goch-flap]', 0, (at, pan, scene) => awake(scene) && [0.3, 1.22].forEach((p) => wing(at + p * FLAP, 1, pan))],
    // A terra puxa a torre: a madeira range, a pedra raspa, um bloco cai.
    ['[data-sound=goch-tremor]', 0, (at, pan) => {
      thump(at, 2, 0.4, pan, 0.4)
      take('stone-grind', 2, 5.2, { at, rate: 0.5, dur: 1.6, gain: 0.14, pan, wet: 0.45, attack: 0.1, fade: 1, muffle: 1800 })
      take('wood-creak', 4, 2.3, { at: at + 0.2, rate: vary(0.75), gain: 0.14, pan: pan - 0.2, wet: 0.4 })
      block(at + 0.95, 0.4, pan)
    }],
    ['[data-sound=goch-vent]', 0, (at) => {
      const pan = Math.random() * 1.4 - 0.7
      sample('fire-burst', { at, rate: vary(1.1), dur: 1.3, gain: 0.18, pan, wet: 0.3, fade: 0.8 })
      crackle({ at: at + 0.1, dur: 0.9, rate: 30, gain: 0.06, pan })
    }],
    // O mergulho: o grito, o ar que assobia nas asas e a garra que passa.
    ['[data-sound=goch-white]', 0, (at) => {
      white(at, 0.26)
      take('wind-gust', 4, 2.5, { at, rate: 1.7, dur: 0.9, gain: 0.3, pan: 0.5, wet: 0.3, attack: 0.05, fade: 0.5 })
      swing(at + DIVE - 0.1, 0.7, 0.2, 0.3)
      wing(at + DIVE + 0.35, 0.6, -0.3)
    }],
  ],
  loose: [
    // Rãs na beira da lagoa, enquanto ele dorme e depois que volta a dormir.
    [5, (at, _, scene) => (scene.s === 4 || scene.hp === scene.max) && take('frog', 5, 0.42, { at, rate: vary(0.9), gain: 0.05, pan: Math.random() < 0.5 ? -0.5 : 0.55, wet: 0.5 })],
    [14, (at, _, { s }) => s < 4 && white(at, 0.045, 0.6)],
  ],
  react(scene, was, event) {
    const { s } = scene
    const asleep = lured(scene)
    if (event?.kind === 'attack') {
      if (asleep) {
        quake(0.03, 0.9)
        splash(0.05, 1, 0)
        ;[0.7, 0.85, 1.05].forEach((at, k) => block(at, 0.45, 0.2 + k * 0.15))
      } else if (s < 4) SCREAMS[(scene.strikes - 1) % SCREAMS.length](s)
    }
    // O som do golpe é o da garra que chega, não o do acerto do aluno.
    const [from, to] = [degreeOf(was.hp, was.max), degreeOf(scene.hp, scene.max)]
    const struck = event?.kind === 'hit' || to > from
    const lands = struck ? DIVE : 0
    if (struck) {
      if (lured(was)) take('stone-break', 3, 1.3, { at: lands, rate: 0.8, gain: 0.34, pan: 0.3, wet: 0.35 })
      else {
        smack(lands, 1, 0.2)
        if (s < 4) roar(lands + 0.05, 0.8, 0.4, 1.3)
      }
    }
    if (to <= from) return
    if (asleep) {
      quake(lands, 0.6, 0.3)
      ;[0.5, 0.65, 0.8, 1].forEach((late, k) => block(lands + late, 0.6, k * 0.15))
      take('wood-crack', 3, 0.8, { at: lands + 0.1, rate: 0.8, gain: 0.26, pan: 0.2, wet: 0.35 })
      splash(lands + 0.1, 0.5, 0)
      take('growl-drake', 3, 2.7, { at: lands + 0.5, rate: vary(0.62), dur: 2.4, gain: 0.36, pan: 0.3, wet: 0.5, attack: 0.4, fade: 1, muffle: 1800 })
      return
    }
    const opens = lands + (lured(was) ? RISE : 0)
    if (lured(was)) {
      // A terra engole a torre e ele rompe a água, abre as asas e ruge.
      take('stone-grind', 2, 5.2, { at: lands, rate: 0.6, dur: 1.4, gain: 0.34, pan: 0.3, wet: 0.4, fade: 0.6 })
      take('wood-crack', 3, 0.8, { at: lands + 0.15, rate: 0.65, gain: 0.36, pan: 0.3, wet: 0.35 })
      quake(lands + BURST, 1.3, 0.1)
      splash(lands + BURST, 1.6, 0.1)
      splash(lands + BURST + 0.25, 1.1, -0.4)
      ;[1.1, 1.25, 1.4, 1.65].forEach((late, k) => block(lands + late, 0.8, k * 0.4 - 0.5))
      if (s < 4) {
        wing(lands + 1.55, 1.3, -0.2)
        roar(lands + 1.25, 2.3, 0.75)
        duck(0.5, 2.4, lands + 1.2)
      }
    }
    const had = openAt(from)
    if (to > FREED) [...new Set(openAt(to).filter((i) => !had.includes(i)).map((i) => WOUNDS[i].kind))].forEach((kind) => BREAKS[kind](opens + 0.02, 0.1))
    if (s < 4) return
    // A queda: o berro que falha, os joelhos, a garupa, a cabeça na água; a lava chia, apaga, e fica a lagoa.
    roar(opens + 0.05, 1.5, 0.6, 1.1)
    fall(opens + FALL.knees, 1.3, 0.3)
    fall(opens + FALL.rump, 1.1, -0.1)
    splash(opens + FALL.head, 0.9, 0.6)
    fall(opens + FALL.head, 0.7, 0.6)
    ;[2.4, 3.2].forEach((late) => wing(opens + late, 0.5, -0.4))
    sample('steam-leak', { at: opens + FALL.rump, rate: 0.7, dur: FALL.water - FALL.rump, gain: 0.16, wet: 0.35, attack: 1, fade: 2.4, muffle: 3600 })
    sample('waves-lap', { at: opens + FALL.head, dur: 4, gain: 0.14, wet: 0.3, attack: 1, fade: 2 })
    sample('breath-dying', { at: opens + FALL.head + 0.9, offset: 1.1, rate: 0.5, dur: 4, gain: 0.16, pan: 0.5, wet: 0.4, attack: 0.3, fade: 2.4, muffle: 1700 })
  },
}
/** Pata de toneladas em rocha quebrada: o baque, a crosta que cede e as garras. */
function step(at: number, size: number, pan: number) {
  thump(at, 1.4 * size, 0.38 * size, pan, 0.25)
  take('step-dirt', 6, 0.55, { at, rate: vary(0.45), gain: 0.24 * size, pan, wet: 0.25, muffle: 2800 })
  take('step-stone-dry', 4, 0.25, { at: at + 0.05, rate: vary(0.6), gain: 0.1 * size, pan, wet: 0.25 })
  sample('scales', { at: at - 0.15, offset: 5.3 + Math.random(), rate: vary(0.55), dur: 0.45, gain: 0.035 * size, pan, wet: 0.2, fade: 0.3, muffle: 2200 })
}
export default score
