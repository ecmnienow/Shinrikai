import { crackle, duck, metal, noise, sample, take, thump } from '../../sound'
import { dragonCues } from '../dragonFoley'
import { fall, mass, smack, swing, vary } from '../foley'
import type { Scene, Score } from '../score'

// Zirnitra, o dragão da feitiçaria dos vendos. Três degraus de ídolo: a noite calma de Rethra, com a reza, o tambor e os
// grilos; o bronze que racha; o bronze que cai e respira. Desperto, a voz dele é encantamento: canto de garganta com
// urro por baixo, e a cada golpe uma runa do nome se apaga. Morto, a magia se desfaz e os pássaros da aurora cantam.
const STEPS = 24
const LURE_STEPS = 3
const stepOf = ({ hp, max }: Scene) => Math.floor(((max - hp) * STEPS) / max + 1e-9)
const lured = (scene: Scene) => stepOf(scene) < LURE_STEPS
const awake = (scene: Scene) => !lured(scene) && scene.s < 4
// A bruxaria que resta nele (glowOf, em Zirnitra.tsx).
const glowOf = (scene: Scene) => 1 - ((stepOf(scene) - LURE_STEPS) * 0.85) / (STEPS - 1 - LURE_STEPS)
const somewhere = () => Math.random() * 1.6 - 0.8

/** A voz: o encantamento cantado na garganta, com o urro por baixo e a fala lenta, que não se entende, na ponta. */
function incant(at: number, pan: number, rate = 0.55, gain = 0.5, dur = 2.6) {
  sample('throat-song', { at, offset: Math.random() * 4, dur, rate: vary(rate, 0.03), gain: gain * 0.9, pan, wet: 0.5, attack: 0.12, fade: 0.9 })
  sample('roar-bear', { at: at + 0.05, rate: vary(rate * 1.05), gain, pan, wet: 0.35, dur, fade: 0.9 })
  sample('growl-voice', { at: at + dur * 0.45, rate: vary(rate * 1.1), gain: gain * 0.7, pan, wet: 0.6 })
  mass(at, dur * 0.6, gain, pan)
}
/** Bronze oco rachando: a chapa grande que estala e geme, sem badalar. */
function bronze(at: number, pan: number, size: number) {
  metal({ at, f0: vary(118 - size * 20), decay: 1.1, gain: 0.03 * size, modes: 26, damp: 0.7, hard: 0.006, pan, wet: 0.4 })
  take('anvil', 4, 0.85, { at, rate: vary(0.5), gain: 0.28 * size, pan, wet: 0.35, muffle: 4000 })
  take('ice-lake', 6, 1.5, { at: at + 0.02, rate: 0.6, gain: 0.35 * size, pan, wet: 0.3 })
}
/** Feitiço que se acende: cresce ao contrário e solta uma labareda sem estalo. */
const spell = (at: number, pan: number, gain: number, dur = 1.8) => {
  noise({ at, color: 'pink', filter: 'bandpass', from: 240, to: 1500, q: 3, dur: dur * 0.6, attack: dur * 0.45, gain: gain * 0.6, pan, wet: 0.7 })
  sample('ghost-flame', { at, offset: Math.random() * 2, dur, rate: vary(0.7), gain, pan, wet: 0.5, attack: dur * 0.4, fade: dur * 0.4 })
  sample('throat-song', { at: at + dur * 0.2, offset: Math.random() * 4, dur, rate: 0.82, gain: gain * 0.35, pan, wet: 0.8, attack: 0.4, fade: dur * 0.5, muffle: 1800 })
}
const shard = (at: number, pan: number, gain: number, rate = 0.8) =>
  take('metal-drops', 12, 0.7, { at, rate: vary(rate, 0.2), gain, pan, wet: 0.3 })
const cryOut = (at: number, pan: number, gain: number) =>
  take('shout-man', 2, 1.1, { at, rate: vary(0.9, 0.1), gain, pan, wet: 0.5, muffle: 2600 })

const score: Score = {
  files: ['anvil', 'birds-field', 'bones-crack', 'chant-priests', 'cloth-flap', 'cloth-whip', 'crickets', 'doom', 'fire', 'fire-burst', 'fire-roar', 'frog', 'ghost-flame', 'growl-voice', 'gust', 'horse-whinny', 'howl-wolf', 'ice-lake', 'leaves', 'metal-drops', 'owl-hoot', 'raven', 'roar-bear', 'shout-man', 'snort-pig', 'splash', 'splash-small', 'squelch', 'steam', 'step-dirt', 'stones-clatter', 'strings-eerie', 'strings-rise', 'swoosh', 'taiko', 'throat-song', 'thud', 'waves-lap', 'wind-ruin'],
  beds: (scene) => {
    const { s } = scene
    if (s === 4) return [{ file: 'waves-lap', gain: 0.13, muffle: 3500, pan: 0.2 }, { file: 'birds-field', gain: 0.035, muffle: 5000, wet: 0.4 }, { file: 'fire', gain: 0.018, rate: 0.8, muffle: 2500 }]
    const n = stepOf(scene)
    if (n < LURE_STEPS) return [
      { file: 'waves-lap', gain: 0.08, muffle: 3000, pan: 0.2 },
      { file: 'fire', gain: 0.022 + n * 0.006, muffle: 5000 },
      // A noite de verão cala quando a bruxaria acorda.
      ...(n === 0 ? [{ file: 'crickets' as const, gain: 0.014, muffle: 6000, wet: 0.2 }] : [{ file: 'strings-eerie' as const, gain: 0.004 * n, rate: 0.45, muffle: 1000, wet: 0.7 }]),
    ]
    return [
      { file: 'waves-lap', gain: 0.05, muffle: 2000, pan: 0.2 },
      { file: 'ghost-flame', gain: 0.024 * glowOf(scene) + 0.006, rate: 0.6, muffle: 2200 },
      { file: 'strings-eerie', gain: 0.006 + s * 0.003, rate: 0.45, muffle: 1000, wet: 0.7 },
      { file: 'wind-ruin', gain: 0.018 + s * 0.006, rate: 0.85, muffle: 1300 },
    ]
  },
  smil: [
    ...dragonCues({
      // Passo: pata macia e pesada na folhagem do bosque, com a brasa violeta chiando onde ela aperta.
      step: (at, pan, weight) => {
        take('thud', 3, 0.85, { at, rate: vary(0.55), gain: 0.11 * weight, pan, wet: 0.2, dur: 0.5, muffle: 900 })
        take('leaves', 4, 1.35, { at, rate: vary(0.8), gain: 0.08 * weight, pan, wet: 0.15, dur: 0.4, fade: 0.25 })
        thump(at, 2, 0.07 * weight, pan, 0.25)
        sample('steam', { at: at + 0.06, offset: 1.5, dur: 0.35, rate: 1.1, gain: 0.012 * weight, pan, wet: 0.3, attack: 0.05, fade: 0.25 })
      },
      // Baforada: a palavra puxa o ar ao contrário e a chama violeta sai cantando.
      breath: (at, pan, scene) => {
        const k = glowOf(scene)
        sample('fire-roar', { at, offset: 0.2, dur: 1.6, rate: 0.5, gain: 0.28 * k, pan, wet: 0.4, attack: 0.05, fade: 0.8, muffle: 3500 })
        sample('ghost-flame', { at, dur: 1.7, rate: 0.95, gain: 0.3 * k, pan, wet: 0.5, attack: 0.1, fade: 0.8 })
        sample('throat-song', { at, offset: 1, dur: 1.5, rate: 0.62, gain: 0.2, pan, wet: 0.6, attack: 0.1, fade: 0.6 })
        duck(0.35, 1.5, at)
      },
      beat: (at, pan) => {
        take('cloth-whip', 2, 0.85, { at: at - 0.05, rate: vary(0.4), gain: 0.2, pan, wet: 0.35, muffle: 2600 })
        sample('gust', { at: at - 0.1, dur: 1.1, rate: 0.5, gain: 0.05, pan, wet: 0.4, attack: 0.15, fade: 0.6, muffle: 1200 })
        crackle({ at, dur: 0.3, rate: 12, gain: 0.03, pan, from: 1800 })
      },
      fold: (at, pan) => take('cloth-whip', 2, 0.85, { at, rate: vary(0.6), gain: 0.03, pan, wet: 0.2, attack: 0.04, muffle: 1800 }),
    }),
    ['[data-sound=breath]', () => 0.05, (at, _, scene) => {
      noise({ at, color: 'pink', filter: 'bandpass', from: 260, to: 1900, q: 3, dur: 1.15, attack: 1, gain: 0.12 * glowOf(scene), pan: -0.45, wet: 0.6 })
      sample('growl-voice', { at: at + 0.1, rate: vary(0.62), gain: 0.11, pan: -0.45, wet: 0.5 })
    }],
    // Os ritos: o tambor de moldura, que se apressa com a bruxaria; o remo do barqueiro; o cavalo sagrado que bate a pata.
    ['[data-sound=drum]', 0.52, (at, pan, scene) => scene.s < 4 && take('taiko', 4, 1.7, { at, rate: vary(1.5, 0.03), gain: lured(scene) ? 0.05 : 0.028, pan: Math.abs(pan) === 1 ? pan * 0.7 : pan, wet: 0.4, dur: 0.6, fade: 0.4, muffle: 1600 }), 0.25],
    ['[data-sound=oar]', 0.06, (at, pan) => take('splash-small', 6, 0.8, { at, rate: vary(0.8), gain: 0.02, pan, wet: 0.5, dur: 0.6, fade: 0.3, muffle: 2000 }), 2],
    ['[data-sound=hoof]', 0.85, (at, pan) => take('step-dirt', 6, 0.55, { at, rate: vary(1.05), gain: 0.05, pan: Math.abs(pan) === 1 ? pan * 0.7 : pan, wet: 0.2 }), 1],
  ],
  css: [
    // Cada degrau do ídolo: a poeira do altar.
    ['zirnitra-dust', 0.02, (at, pan) => sample('stones-clatter', { at, dur: 0.8, rate: 0.6, gain: 0.05, pan, wet: 0.3, fade: 0.6, muffle: 2500 }), 0.5],
    ['zirnitra-breath', 0.05, (at, pan) => sample('roar-bear', { at, offset: 0.9, dur: 2, rate: 0.42, gain: 0.07, pan, wet: 0.5, attack: 0.5, fade: 0.9, muffle: 900 }), 2],

    // O despertar: o chão treme, as velas se apagam, o altar se parte, ele salta e cai, e o bronze chove em volta.
    ['barrow-shake', 0, (at) => {
      mass(at, 1.1, 1.2)
      sample('stones-clatter', { at, dur: 1.2, rate: 0.42, gain: 0.25, wet: 0.35, fade: 0.7, muffle: 2500 })
      duck(0.5, 3, at)
    }, 2],
    ['zirnitra-snuff', 0, (at, pan) => sample('steam', { at, offset: 1.2, dur: 0.5, rate: 1.6, gain: 0.03, pan, wet: 0.3, fade: 0.4 }), 0.07],
    ['zirnitra-flash', 0.02, (at, pan) => {
      bronze(at, pan, 1.5)
      sample('fire-burst', { at, dur: 1.8, rate: 0.6, gain: 0.35, pan, wet: 0.4, fade: 1.1 })
    }],
    ['zirnitra-block', 0.75, (at, pan) => sample('stones-clatter', { at, offset: Math.random() * 2, dur: 0.7, rate: vary(0.5), gain: 0.16, pan, wet: 0.3, fade: 0.4, muffle: 3500 }), 0.12],
    ['zirnitra-flake', 0.85, (at, pan) => shard(at, pan, 0.13, 0.75), 0.07],
    ['zirnitra-shock', 0, (at, pan) => {
      fall(at, 1.7, pan)
      sample('doom', { at, rate: 0.6, gain: 0.5, pan, wet: 0.5 })
      incant(at + 0.7, pan - 0.35, 0.52, 0.75, 3.6)
    }],
    ['rethra-omen', 0.1, (at, _, { s }) => s === 0 && sample('gust', { at, dur: 1.8, rate: 0.7, gain: 0.05, wet: 0.5, attack: 0.4, fade: 1, muffle: 1500 }), 3],

    // Golpe: a garra rasga o couro negro, o icor respinga e as faíscas da bruxaria voam da ferida.
    ['dragon-hit', 0.2, (at, pan, scene) => {
      if (lured(scene)) return
      smack(at, 1, pan)
      sample('growl-voice', { at: at + 0.05, rate: vary(0.7), gain: 0.45, pan: pan - 0.35, wet: 0.45 })
      sample('roar-bear', { at: at + 0.08, rate: vary(0.75), gain: 0.4, pan: pan - 0.35, wet: 0.35, dur: 1.4, fade: 0.7 })
      duck(0.4, 1, at)
    }, 0.5],
    ['zirnitra-spark', 0, (at, pan, scene) => {
      crackle({ at, dur: 0.5, rate: 45, gain: 0.14, pan, wet: 0.2, from: 3200 })
      spell(at, pan, 0.1 + 0.12 * glowOf(scene), 0.9)
    }, 0.6],
    ['zirnitra-tear', 0.15, (at, pan) => {
      take('squelch', 6, 0.8, { at, rate: vary(0.5), gain: 0.3, pan, wet: 0.2 })
      noise({ at, color: 'pink', filter: 'bandpass', from: 500, to: 2000, q: 1.3, dur: 0.3, attack: 0.02, gain: 0.1, pan, wet: 0.25 })
    }, 0.4],
    ['zirnitra-fall', 0.23, (at, pan) => sample('steam', { at, offset: 1.4, dur: 0.4, rate: 1.4, gain: 0.018, pan, wet: 0.25, attack: 0.02, fade: 0.3 }), 0.9],

    // Ataque: o círculo de runas se acende no chão e ele avança cantando.
    ['zirnitra-sigil', 0.02, (at, pan) => {
      spell(at, pan, 0.4, 1.7)
      take('strings-rise', 2, 3.9, { at, rate: 1.7, gain: 0.12, pan, wet: 0.6, muffle: 3000 })
    }],
    ['dragon-attack', 0, (at, pan, scene) => {
      if (lured(scene)) return
      incant(at, pan - 0.35, 0.6, 0.65, 2.6)
      swing(at + 0.12, 1, pan - 0.4, 0.25)
      sample('fire-burst', { at: at + 0.3, dur: 1.7, rate: 0.55, gain: 0.3, pan: pan - 0.5, wet: 0.4, fade: 1 })
      fall(at + 0.45, 0.6, pan - 0.2)
      duck(0.5, 1.7, at)
    }, 1],
    ['dragon-lunge', 0.3, (at, pan, scene) => awake(scene) && sample('growl-voice', { at, rate: vary(0.5), gain: 0.07 + scene.s * 0.015, pan: pan - 0.3, wet: 0.5, muffle: 2500 })],

    // Derrota: o corpo cai, a magia se solta dele num sopro e as últimas chamas estalam no chão.
    ['dragon-fall', 0.97, (at) => {
      fall(at, 1.6, 0.1)
      sample('leaves', { at, dur: 1.2, rate: 0.7, gain: 0.25, wet: 0.25, fade: 0.6 })
      spell(at + 0.5, 0.1, 0.3, 3.4)
      sample('steam', { at: at + 0.6, dur: 3.4, rate: 0.55, gain: 0.09, wet: 0.45, attack: 0.4, fade: 2.8 })
    }, 3],
    ['zirnitra-dying', 0.1, (at, pan) => crackle({ at, dur: 0.6, rate: 8, gain: 0.018, pan, from: 1800 }), 1.3],
  ],
  react(scene, was, event) {
    const [n, before] = [stepOf(scene), stepOf(was)]
    // No ídolo nada balança: o golpe é só o bronze, que racha e depois descasca, com o violeta soprando pelas fendas.
    if (event?.kind === 'hit' && n < LURE_STEPS) {
      bronze(0.02, 0.05, 0.7 + n * 0.3)
      spell(0.2, 0.05, 0.16 * n, 2.2)
      // Os sacerdotes recuam e, no degrau seguinte, fogem.
      if (n === 1) cryOut(0.15, -0.5, 0.16)
      if (n === 2) {
        ;[0.35, 0.5, 0.62, 0.8, 1.05].forEach((at) => shard(at, Math.random() * 0.6 - 0.2, 0.16, 0.8))
        ;[0.5, 0.9, 1.3].forEach((at, k) => cryOut(at, k - 0.8, 0.14 - k * 0.03))
        sample('horse-whinny', { at: 1.2, rate: 0.95, gain: 0.12, pan: 0.6, wet: 0.45, muffle: 4000 })
      }
    }
    // Uma runa do nome se apaga ou um espinho quebra.
    if (event?.kind === 'hit' && awake(scene)) {
      if (n % 2 === 0) take('bones-crack', 4, 1.05, { at: 0.12, rate: 0.7, gain: 0.5, pan: -0.3, wet: 0.25 })
      else noise({ at: 0.15, color: 'pink', filter: 'bandpass', from: 1700, to: 220, q: 5, dur: 1.2, attack: 0.04, gain: 0.12, pan: 0.1, wet: 0.7 })
    }
    // O javali agourento sai do lago na metade da vida.
    if (scene.s === 2 && was.s < 2) {
      sample('splash', { at: 0.9, rate: 0.9, gain: 0.12, pan: -0.6, wet: 0.45, muffle: 3500 })
      ;[1.5, 1.95, 2.6].forEach((at) => sample('snort-pig', { at, rate: vary(0.55), gain: 0.3, pan: -0.6, wet: 0.35 }))
    }
    if (scene.s === 4 && before < STEPS) {
      incant(0.03, -0.3, 0.42, 0.6, 3.6)
      sample('growl-voice', { at: 3, rate: 0.36, gain: 0.16, pan: -0.3, wet: 0.7, fade: 1.5, muffle: 1800 })
    }
  },
  loose: [
    // A reza dos sacerdotes, enquanto ele é ídolo; na derrota, prostrados, ela volta baixa.
    [5, (at, _, scene) => (stepOf(scene) < 2 || scene.s === 4) && take('chant-priests', 2, 5.6, { at, rate: 0.72, dur: 6.5, gain: scene.s === 4 ? 0.02 : 0.045, pan: Math.random() * 0.6 - 0.3, wet: 0.6, attack: 0.4, fade: 1.5, muffle: 1500 })],
    [6, (at, _, scene) => stepOf(scene) === 0 && take('frog', 5, 0.42, { at, rate: vary(0.9), gain: 0.03, pan: 0.6, wet: 0.4, muffle: 3000 })],
    [9, (at, _, scene) => scene.s < 2 && take('owl-hoot', 4, 1.6, { at, rate: vary(1, 0.04), gain: 0.035, pan: -0.7, wet: 0.6, muffle: 2600 })],
    [12, (at, _, scene) => scene.s < 4 && take('splash-small', 6, 0.8, { at, rate: vary(0.7), gain: 0.03, pan: somewhere(), wet: 0.5, muffle: 2800 })],
    // Desperto: os estandartes de guerra à porta do templo, os corvos dos crânios, os lobos e o javali.
    [3.5, (at, _, scene) => awake(scene) && take('cloth-flap', 5, 0.8, { at, rate: vary(0.8), gain: 0.03, pan: 0.35, wet: 0.45, muffle: 2200 })],
    [7, (at, _, scene) => awake(scene) && take('raven', 2, 0.9, { at, rate: vary(0.85), gain: 0.05, pan: somewhere(), wet: 0.5, muffle: 3500 })],
    [18, (at, _, scene) => awake(scene) && take('howl-wolf', 4, 2.7, { at, rate: vary(0.78), gain: 0.04, pan: 0.7, wet: 0.75, muffle: 1300, fade: 0.8 })],
    [8, (at, _, { s }) => (s === 2 || s === 3) && sample('snort-pig', { at, rate: vary(0.55), gain: 0.14, pan: -0.6, wet: 0.35 })],
    [7, (at, _, scene) => awake(scene) && Math.random() < 0.4 && sample('horse-whinny', { at, rate: vary(0.95), gain: 0.05, pan: 0.6, wet: 0.5, muffle: 3000 })],
  ],
}
export default score
