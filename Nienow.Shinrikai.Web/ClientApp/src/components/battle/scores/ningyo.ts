import { duck, noise, sample, take, thump } from '../../sound'
import { awake, fall, lightning, lured, mass, smack, swing, vary } from '../foley'
import type { Beat, Score } from '../score'

// A costa de Obama em noite de lua: a moça canta de boca fechada e se penteia, a nadadeira bate na água e o pescador
// rema ao longe. Revelada, o canto vira grito, e a tempestade cresce a cada faixa. Derrotada, a cauda escorrega para o
// mar, a monja toca o sino e amanhece.
const RAIN = [0.03, 0.045, 0.06, 0.07, 0]

/** A voz do povo do mar: a mulher que grita e, por baixo, a gaivota à metade da velocidade, que lamenta. */
function wail(at: number, pan: number, gain = 0.4, rate = 0.95, dur = 1.5) {
  take('scream-woman', 3, 1.55, { at, rate: vary(rate), gain, pan, wet: 0.45, dur, fade: 0.6 })
  take('gull-cry', 3, 1.65, { at, rate: vary(rate * 0.5), gain: gain * 0.9, pan, wet: 0.5, attack: 0.08, dur: dur * 1.5, fade: 0.8, muffle: 3500 })
}
const drip = (at: number, pan: number, gain = 0.03, rate = 0.9) => take('drip-water', 7, 0.4, { at, rate: vary(rate, 0.25), gain, pan, wet: 0.35 })
const plop = (at: number, pan: number, gain = 0.1, rate = 1) => take('splash-small', 6, 0.8, { at, rate: vary(rate, 0.15), gain, pan, wet: 0.25 })
const hair = (at: number, pan: number, gain = 0.09, dur = 1.2, rate = 1.2) =>
  take('wet-cloth', 4, 1.75, { at, rate: vary(rate), gain, pan, wet: 0.15, attack: 0.05, dur, fade: 0.4 })
/** Pérola ou coral caindo na laje. */
const pearl = (at: number, pan: number, gain = 0.06) => take('spider-tap', 10, 0.3, { at, rate: vary(2.4, 0.15), gain, pan, wet: 0.35 })
/** Escamas da cauda arrastando na pedra molhada. */
function drag(at: number, pan: number, gain = 0.12, rate = 0.85, dur = 1.6) {
  take('scales', 3, 2.6, { at, rate: vary(rate), gain, pan, wet: 0.2, attack: 0.12, dur, fade: 0.5, muffle: 4000 })
  take('squelch', 6, 0.8, { at: at + 0.1, rate: vary(0.7), gain: gain * 0.6, pan, wet: 0.2, fade: 0.3 })
}
/** Uma passada do pente de laca na mecha encharcada. */
function comb(at: number, dur: number) {
  hair(at, -0.12, 0.13, dur, 1.35)
  take('scales', 3, 2.6, { at: at + 0.05, rate: vary(1.7), gain: 0.02, pan: -0.12, wet: 0.15, attack: 0.2, dur: dur * 0.9, fade: 0.5 })
}

// Os relógios dos gestos (ningyo/gestures.ts): o pente e o canto, em 18 s, e os braços da luta, que mudam com a faixa.
const lap = (t: number, play: (at: number) => void): Beat => [18, t, (at, _, scene) => lured(scene) && play(at)]
const fight = (period: number, t: number, on: (s: number) => boolean, play: (at: number) => void): Beat => [period, t, (at, _, scene) => awake(scene) && on(scene.s) && play(at)]
const whole = (s: number) => s < 2
const fury = (s: number) => s === 2
const spent = (s: number) => s === 3
const claw = (at: number, pan: number) => swing(at - 0.1, 0.3, pan, 0.09)
// Quando a água do pente cai dos dentes (COMB_SHEDS) e o que leva até a laje.
const SHEDS = [1.6, 2.7, 3.5, 7.6, 8.4, 10.2, 11, 13.4, 14.6, 16.2].map((t) => t + 0.45)

const score: Score = {
  files: ['bell-rin', 'bones-crack', 'drip-water', 'gasp-woman', 'giggle-woman', 'gull-cry', 'hum-woman', 'leaves', 'plunge', 'pour-basin', 'rain-heavy', 'scales', 'scream-woman', 'sea-cave', 'sea-rocks', 'sea-waves', 'shout-man', 'sigh-woman', 'spider-tap', 'splash', 'splash-small', 'splat', 'squelch', 'swoosh', 'thud', 'thunder-crack', 'thunder-roll', 'wade', 'wave-break', 'waves-lap', 'web-snap', 'wet-cloth', 'wind-gust', 'wind-howl', 'wood-clap'],
  beds: (scene) => {
    const { s } = scene
    if (s === 4) return [{ file: 'sea-waves', gain: 0.05, rate: 0.85, muffle: 4500 }]
    const cave = { file: 'sea-cave' as const, gain: 0.045, pan: -0.75, wet: 0.4, muffle: 1800 }
    if (lured(scene)) return [{ file: 'waves-lap', gain: 0.09, muffle: 5500 }, cave]
    return [
      { file: 'sea-rocks', gain: 0.05 + s * 0.012, rate: 0.85, muffle: 5500 },
      { file: 'rain-heavy', gain: RAIN[s], muffle: 7000 },
      { file: 'wind-howl', gain: 0.012 + s * 0.008, rate: 0.75, muffle: 1800 },
      cave,
    ]
  },
  clock: [
    // Penteia em três passadas: a primeira acaba em duas sacudidas, a segunda acha um nó, a terceira é a mais longa.
    lap(0.3, (at) => comb(at, 1.9)),
    lap(2.2, (at) => comb(at, 1.8)),
    lap(6.3, (at) => comb(at, 1.5)),
    ...[7.95, 8.5].map((t) => lap(t, (at) => comb(at, 0.35))),
    lap(8.9, (at) => comb(at, 1.3)),
    lap(12.3, (at) => comb(at, 1.9)),
    lap(14.3, (at) => comb(at, 1.9)),
    ...[4.6, 4.96].map((t) => lap(t, (at) => [0, 0.06, 0.13].forEach((dt) => plop(at + dt, -0.25, 0.05, 1.7)))),
    ...SHEDS.map((t) => lap(t, (at) => drip(at, -0.15, 0.035))),
    ...[4.35, 10.35, 16.35].map((t) => lap(t, (at) => hair(at, -0.2, 0.08, 0.5, 1.5))),
    // Rola a pérola do colar entre os dedos e, na piscadela, ri.
    ...[9.9, 10.6, 11.2, 11.8].map((t) => lap(t, (at) => pearl(at, 0.08, 0.035))),
    lap(14.5, (at) => take('giggle-woman', 4, 0.85, { at, rate: 0.97, gain: 0.07, pan: 0, wet: 0.45, muffle: 4500 })),

    // Revelada: a mão alisa a tona d'água; na fúria, as garras no ar e na laje; no fim, ela se arrasta na pedra.
    fight(14, 5.7, whole, (at) => take('wade', 3, 1.1, { at, rate: 0.95, gain: 0.07, pan: -0.2, wet: 0.25, attack: 0.2, fade: 0.4 })),
    ...[7.9, 8.4, 9.1].map((t) => fight(13, t, whole, (at) => drip(at, 0.3, 0.04, 0.8))),
    ...[2.5, 3.6].map((t) => fight(10, t, fury, (at) => claw(at, -0.3))),
    fight(10, 5.6, fury, (at) => take('scales', 3, 2.6, { at, rate: vary(1.15), gain: 0.1, pan: -0.15, wet: 0.25, attack: 0.1, dur: 1.7, fade: 0.5 })),
    fight(8.4, 6.95, fury, (at) => [0, 0.04, 0.09, 0.13].forEach((dt) => take('spider-tap', 10, 0.3, { at: at + dt, rate: vary(1.2), gain: 0.08, pan: 0.2, wet: 0.2 }))),
    fight(12, 6.72, spent, (at) => take('splat', 4, 0.65, { at, rate: vary(1.05), gain: 0.14, pan: -0.15, wet: 0.2 })),
    fight(12, 9, spent, (at) => drag(at, -0.1, 0.1, 1.1, 1.5)),
    // As lágrimas que viram pérola e quicam na laje (a partir da metade; a segunda, a partir de um quarto).
    [4.2, 4.1, (at, _, scene) => awake(scene) && scene.s > 1 && [0, 0.12, 0.2].forEach((dt, k) => pearl(at + dt, 0, 0.06 / (k + 1)))],
    [5.5, 1.75, (at, _, scene) => awake(scene) && scene.s > 2 && [0, 0.13].forEach((dt, k) => pearl(at + dt, -0.05, 0.05 / (k + 1)))],
  ],
  css: [
    // O canto: de olhos fechados até 44% do ciclo, duas frases de boca fechada; ela abre os olhos e se cala.
    ['ningyo-sing', 0.012, (at) => sample('hum-woman', { at, rate: 0.93, gain: 0.17, wet: 0.55, attack: 0.2, dur: 5.1, fade: 0.5, muffle: 5000 })],
    ['ningyo-sing', 0.31, (at) => sample('hum-woman', { at, offset: 5, rate: 0.93, gain: 0.15, wet: 0.55, attack: 0.2, dur: 2.4, fade: 1, muffle: 5000 })],

    // Revelação: o mar estoura, a cauda se ergue, os chifres brotam, o pescador foge e a monja toca o sino na gruta.
    ['nure-column', 0.02, (at, pan) => {
      sample('splash', { at, rate: 0.65, gain: 0.55, pan, wet: 0.35 })
      take('wave-break', 3, 3, { at: at - 0.3, rate: 0.8, gain: 0.35, pan, wet: 0.3, fade: 1.2 })
      thump(at, 2.2, 0.45, pan, 0.35)
      duck(0.4, 1.6, at)
    }],
    ['ningyo-tail-rise', 0.15, (at, pan) => {
      sample('plunge', { at, rate: 0.62, gain: 0.4, pan, wet: 0.3 })
      drag(at + 0.15, pan, 0.25, 0.7, 2)
      take('pour-basin', 3, 2.4, { at: at + 0.5, rate: 0.75, gain: 0.35, pan, wet: 0.25, attack: 0.15, fade: 1 })
      mass(at, 1.2, 0.5, pan)
    }],
    ['ningyo-sprout', 0.1, (at, pan) => take('bones-crack', 4, 1.05, { at, rate: vary(0.8), gain: 0.2, pan, wet: 0.25 }), 0.15],
    ['ningyo-hair-lift', 0.25, (at, pan) => {
      wail(at, pan, 0.42, 0.88)
      sample('shout-man', { at: at + 1.3, rate: 0.95, gain: 0.08, pan: -0.5, wet: 0.6, muffle: 2500 })
      sample('bell-rin', { at: at + 2, rate: 0.9, gain: 0.07, pan: -0.75, wet: 0.6, fade: 2 })
    }],

    // Bote: o raio, o grito em anéis, a garra que rasga e a cauda que chicoteia a água.
    ['wakasa-bolt', 0, (at) => lightning(at, 0.3, -0.3), 0.6],
    ['ningyo-shriek', 0, (at, pan) => {
      wail(at, pan, 0.55, 1.08, 1.4)
      duck(0.5, 1.2, at)
    }, 0.8],
    ['ningyo-lunge', 0.33, (at, pan) => swing(at - 0.08, 0.6, pan - 0.2, 0.24)],
    ['ningyo-slash-draw', 0.2, (at) => noise({ at, color: 'white', filter: 'bandpass', from: 4800, to: 1700, q: 1.3, dur: 0.16, gain: 0.12, pan: -0.35, wet: 0.2 }), 0.3],
    ['ningyo-lash', 0.32, (at, pan) => {
      swing(at - 0.12, 0.9, pan, 0.22)
      sample('splash', { at: at + 0.03, rate: 0.95, gain: 0.34, pan, wet: 0.3 })
      thump(at + 0.03, 1, 0.3, pan)
    }],

    // Golpe: o baque nas escamas, que voam e tinem na laje, e o grito cortado.
    ['ningyo-flinch', 0, (at, pan) => {
      smack(at, 0.75, pan)
      take('splat', 4, 0.65, { at, rate: vary(1.05), gain: 0.32, pan, wet: 0.15 })
      take('gasp-woman', 4, 0.7, { at: at + 0.04, rate: vary(1.02), gain: 0.38, pan, wet: 0.35 })
      duck(0.35, 0.7, at)
    }, 0.3],
    ['ningyo-flinch-wave', 0.05, (at, pan, scene) => awake(scene) && wail(at, pan, 0.24, 1.15, 0.6), 0.5],
    ['yuki-shard', 0.7, (at, pan) => pearl(at, pan, 0.07), 0.05],
    ['ningyo-spray', 0.05, (at, pan) => sample('splash', { at, rate: vary(1.2), gain: 0.14, pan, wet: 0.3 }), 0.9],
    ['ningyo-wash', 0.1, (at, pan) => take('pour-basin', 3, 2.4, { at, rate: 1.15, gain: 0.14, pan, wet: 0.2, attack: 0.15, dur: 1.2, fade: 0.6 }), 1],

    // Perde uma faixa: a onda chega e quebra sobre ela. Curada, o mar sobe em volta.
    ['nure-wave', 0, (at) => {
      take('wave-break', 3, 3, { at, rate: 1, gain: 0.45, wet: 0.3, attack: 0.2, fade: 1.2 })
      mass(at + 0.2, 0.8, 0.5)
    }],
    ['nure-wave', 0.52, (at) => {
      sample('splash', { at, rate: 0.8, gain: 0.45, wet: 0.3 })
      thump(at, 1.8, 0.4, 0, 0.3)
      take('gasp-woman', 4, 0.7, { at: at + 0.1, rate: 0.95, gain: 0.32, wet: 0.35 })
      duck(0.4, 1.2, at)
    }],
    ['nure-heal', 0, (at, pan) => take('wade', 3, 1.1, { at, rate: 0.6, gain: 0.2, pan, wet: 0.3, attack: 0.3, fade: 0.6 }), 0.5],
    // O colar arrebenta: cada pérola quica e rola; o grampo de coral cai depois.
    ['ningyo-roll', 0.72, (at, pan) => {
      pearl(at, pan, 0.11)
      pearl(at + 0.11, pan, 0.05)
    }, 0.05],
    ['yuki-fall-piece', 0.97, (at, pan) => take('wood-clap', 4, 0.35, { at, rate: 2.1, gain: 0.12, pan, wet: 0.3 })],

    // Miudezas da costa: a nadadeira na água, o remo, a gruta que pinga, a camélia que cai inteira, o peixe na rede.
    ['ningyo-slap', 0.03, (at, pan) => {
      plop(at, pan, 0.1, 0.72)
      take('wade', 3, 1.1, { at: at + 0.1, rate: 1, gain: 0.04, pan, wet: 0.25, fade: 0.5 })
    }, 1.5],
    ['wakasa-row', 0.45, (at, pan, scene) => scene.s < 3 && take('wade', 3, 1.1, { at, rate: vary(lured(scene) ? 0.8 : 1.1), gain: 0.035, pan, wet: 0.45, attack: 0.15, fade: 0.5, muffle: 2200 }), 1],
    ['wakasa-drip', 0.8, (at, pan) => drip(at, pan, 0.03, 0.7), 1.5],
    ['wakasa-fall', 0.29, (at, pan) => take('leaves', 4, 1.35, { at, rate: 1.5, gain: 0.02, pan, wet: 0.3, dur: 0.3 }), 3],
    ['wakasa-flop', 0.76, (at, pan) => take('splat', 4, 0.65, { at, rate: vary(1.7), gain: 0.022, pan, wet: 0.3, dur: 0.25 }), 3],
    ['wakasa-crab', 0.7, (at, pan) => [0, 0.1, 0.19].forEach((dt) => pearl(at + dt, pan, 0.02)), 4],
    ['wakasa-roller', 0.5, (at, pan) => take('wave-break', 3, 3, { at, rate: 0.9, gain: 0.12, pan, wet: 0.3, attack: 0.3, fade: 1.2, muffle: 4000 }), 4],
    ['wakasa-spray', 0.03, (at, pan) => plop(at, pan, 0.04, 0.9), 1.7],
    ['wakasa-gust', 0.2, (at) => take('wind-gust', 4, 2.5, { at, rate: vary(0.85), gain: 0.06, pan: Math.random() - 0.5, wet: 0.3, attack: 0.4, fade: 1, muffle: 2500 }), 7],
    ['wakasa-far-bolt', 0.89, (at) => sample('thunder-roll', { at: at + 1.4, rate: vary(0.8), gain: 0.07, pan: 0.4, wet: 0.5, attack: 0.4, fade: 3, muffle: 900 }), 12],
    ['yuki-drop', 0.98, (at, pan) => drip(at, pan, 0.022, 1.1), 1.1],
    ['yuki-ooze', 0.7, (at, pan) => drip(at, pan, 0.04, 0.5), 1.8],
    // Fraca (25%), ela arfa e o coração se ouve.
    ['ningyo-breath', 0.4, (at, pan, { s }) => s === 3 && take('sigh-woman', 4, 1.15, { at, rate: vary(1.05), gain: 0.1, pan, wet: 0.2, attack: 0.15, dur: 0.9, fade: 0.4, muffle: 3500 }), 1],
    ['ningyo-heart', 0.12, (at, pan, { s }) => s === 3 && [0, 0.2].forEach((dt) => thump(at + dt, 0.5, 0.09, pan, 0)), 0.5],

    // Derrota: tomba de bruços na laje, a cauda escorrega para o mar; depois, o último fôlego.
    ['ningyo-slump', 0.95, (at, pan) => {
      fall(at, 0.7, pan)
      take('splat', 4, 0.65, { at, rate: 0.7, gain: 0.35, pan, wet: 0.3 })
      hair(at + 0.1, pan, 0.35, 1.5, 0.8)
    }, 0.5],
    ['ningyo-last-breath', 0.4, (at, pan) => take('sigh-woman', 4, 1.15, { at, rate: 0.75, gain: 0.16, pan, wet: 0.4, attack: 0.15 }), 1],
    ['wakasa-dive', 0.47, (at, pan) => plop(at, pan, 0.05, 1), 2],
  ],
  react(scene, was) {
    if (scene.s <= was.s) return
    if (scene.s === 4) {
      wail(0, 0, 0.42, 0.72, 2)
      drag(0.5, 0.3, 0.32, 0.6, 2.4)
      sample('plunge', { at: 1.5, rate: 0.6, gain: 0.35, pan: 0.45, wet: 0.4 })
      sample('bell-rin', { at: 5.2, rate: 0.85, gain: 0.12, pan: -0.75, wet: 0.6, fade: 2 })
      return
    }
    if (scene.s === 2) sample('web-snap', { at: 0.15, rate: 1.7, gain: 0.3, wet: 0.2, dur: 0.4 })
    if (!lured(was)) lightning(0.4, 0.75, 0.5)
  },
  loose: [
    [5, (at, _, { s }) => s === 4 && take('gull-cry', 3, 1.65, { at, rate: vary(1), gain: 0.05, pan: Math.random() * 1.4 - 0.7, wet: 0.5, attack: 0.1, fade: 0.5 })],
    [5, (at, _, scene) => awake(scene) && scene.s < 3 && take('squelch', 6, 0.8, { at, rate: vary(0.6), gain: 0.05, pan: 0.4, wet: 0.2, fade: 0.3 })],
  ],
}
export default score
