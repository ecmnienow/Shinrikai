import { duck, noise, sample, take, thump } from '../../sound'
import { awake, fall, lightning, lured, mass, smack, swing, vary } from '../foley'
import type { Beat, Scene, Score } from '../score'

// A praia de Iwami na chuva: na isca só o mar, a água da poça e o cabelo encharcado que ela lava, com o bebê
// resmungando na rocha. O golpe a tira da água, o bebê vira pedra, e dali em diante são as escamas na laje, o silvo e o
// ushi-oni mugindo mais perto a cada faixa. Derrotada, a chuva para e amanhece com gaivotas.
const RAIN = [0.05, 0.042, 0.03, 0.018, 0]

const hiss = (at: number, pan: number, gain = 0.3, rate = 0.75, dur = 1.4) =>
  take('hiss-snake', 4, 1.4, { at, rate: vary(rate), gain, pan, wet: 0.25, attack: 0.04, dur, fade: 0.35 })
const drip = (at: number, pan: number, gain = 0.03, rate = 0.9) => take('drip-water', 7, 0.4, { at, rate: vary(rate, 0.25), gain, pan, wet: 0.35 })
/** Cabelo encharcado: escorrido, torcido ou largado. */
const hair = (at: number, pan: number, gain = 0.09, dur = 1.2, rate = 1.1) =>
  take('wet-cloth', 4, 1.75, { at, rate: vary(rate), gain, pan, wet: 0.15, attack: 0.05, dur, fade: 0.4 })
const dabble = (at: number, pan: number, gain = 0.05, rate = 0.9) => take('wade', 3, 1.1, { at, rate: vary(rate), gain, pan, wet: 0.2, attack: 0.08, fade: 0.3 })
const plop = (at: number, pan: number, gain = 0.1, rate = 1) => take('splash-small', 6, 0.8, { at, rate: vary(rate, 0.15), gain, pan, wet: 0.2 })
/** As voltas da serpente arrastando na laje, com o peso por baixo. */
function scales(at: number, pan: number, gain = 0.12, rate = 0.8, dur = 2) {
  take('scales', 3, 2.6, { at, rate: vary(rate), gain, pan, wet: 0.2, attack: 0.15, dur, fade: 0.6, muffle: 4200 })
  mass(at, dur * 0.7, gain * 1.2, pan)
}
/** O ushi-oni: o mugido de touro grave demais, com o mar se abrindo em volta. */
function ox(at: number, near: number) {
  take('bellow-ox', 3, 2.45, { at, rate: vary(0.42), gain: 0.1 + near * 0.16, pan: 0.5, wet: 0.5, fade: 1, muffle: 900 + near * 1600 })
  mass(at, 1.8, 0.15 + near * 0.35, 0.5)
}

// O relógio do banho (nure/bath.ts), dois ciclos de 18 s: lava o cabelo; depois brinca com a água e aponta o bebê. A mão
// de lá só penteia e joga o cabelo na censurada.
const bath = (t: number, play: (at: number, scene: Scene) => void): Beat => [36, t, (at, _, scene) => lured(scene) && play(at, scene)]
// O relógio dos braços dela na luta (nure/gestures.ts), que muda com a faixa.
const fight = (period: number, t: number, on: (s: number) => boolean, play: (at: number) => void): Beat => [period, t, (at, _, scene) => awake(scene) && on(scene.s) && play(at)]
const proud = (s: number) => s < 2
const fury = (s: number) => s === 2
const spent = (s: number) => s === 3
const claw = (at: number, pan: number) => swing(at - 0.1, 0.35, pan, 0.09)

const score: Score = {
  files: ['arrow-hit', 'baby-cry', 'bellow-ox', 'cloth-whip', 'drip-water', 'gasp-woman', 'giggle-woman', 'gull-cry', 'hiss-snake', 'plunge', 'pour-basin', 'rain-heavy', 'roar-hiss', 'scales', 'scream-woman', 'sea-rocks', 'sea-waves', 'sigh-woman', 'spider-tap', 'splash', 'splash-small', 'splat', 'squelch', 'steam', 'stone-break', 'swoosh', 'thud', 'thunder-crack', 'thunder-roll', 'wade', 'wave-break', 'web-stretch', 'wet-cloth', 'wood-clap'],
  beds: (scene) => {
    if (scene.s === 4) return [{ file: 'sea-waves', gain: 0.05, rate: 0.9, muffle: 5000 }]
    const sea = lured(scene) ? 0.045 : 0.06 + scene.s * 0.012
    return [
      { file: 'sea-rocks', gain: sea, rate: 0.9, muffle: 5000 },
      { file: 'rain-heavy', gain: RAIN[scene.s], muffle: lured(scene) ? 5000 : 7000 },
    ]
  },
  clock: [
    // Lavagem: remexe a poça, enche a concha, despeja no ombro, corre os dedos na mecha, sacode, torce e chama.
    bath(0.6, (at) => dabble(at, -0.1, 0.07)),
    bath(1.5, (at) => dabble(at, -0.1, 0.05)),
    bath(2.3, (at) => plop(at, -0.1, 0.12, 0.75)),
    bath(4.5, (at) => {
      take('pour-basin', 3, 2.4, { at, rate: vary(1.05), gain: 0.2, pan: -0.05, wet: 0.2, attack: 0.1, dur: 1.4, fade: 0.6 })
      hair(at + 0.4, -0.05, 0.08)
    }),
    bath(6.1, (at) => hair(at, -0.08, 0.14, 1.5, 1.25)),
    bath(8.5, (at) => [0, 0.09, 0.2].forEach((dt) => plop(at + dt, -0.2, 0.07, 1.6))),
    bath(9.4, (at) => plop(at, -0.1, 0.1, 0.8)),
    bath(10.4, (at, { censored }) => censored && hair(at, 0.2, 0.09, 1.7, 1.4)),
    bath(11.9, (at) => {
      hair(at, -0.12, 0.2, 1.3, 0.95)
      sample('pour-basin', { at: at + 0.4, offset: 2.6, rate: 1.35, gain: 0.09, pan: -0.12, wet: 0.2, attack: 0.15, dur: 0.9, fade: 0.5 })
    }),
    bath(14.3, (at) => take('giggle-woman', 4, 0.85, { at, rate: 0.9, gain: 0.05, pan: 0, wet: 0.35, muffle: 3500 })),
    bath(17.7, (at) => plop(at, -0.1, 0.08, 0.8)),
    // Brincadeira: círculos na água, o punhado que escorre, o dedo nos lábios, o respingo no aluno e o bebê na rocha.
    ...[18.9, 19.9, 20.9].map((t) => bath(t, (at) => dabble(at, -0.12, 0.045, 1.1))),
    bath(22.7, (at) => sample('pour-basin', { at, offset: 2.5, rate: 1.4, gain: 0.12, pan: -0.15, wet: 0.2, attack: 0.1, dur: 1.4, fade: 0.7 })),
    bath(24.9, (at) => hiss(at, 0, 0.04, 0.9, 0.7)),
    bath(26.65, (at) => {
      swing(at - 0.1, 0.1, -0.2, 0.05)
      ;[0, 0.07, 0.16, 0.3].forEach((dt) => plop(at + dt, -0.4, 0.13, 1.4))
    }),
    bath(26.75, (at, { censored }) => censored && take('cloth-whip', 2, 0.85, { at, rate: 0.7, gain: 0.07, pan: 0.2, wet: 0.2, muffle: 2500 })),
    bath(27.5, (at) => plop(at, -0.1, 0.09, 0.8)),
    bath(29.1, (at) => take('baby-cry', 3, 3.4, { at, rate: vary(1.08), gain: 0.05, pan: -0.25, wet: 0.3, attack: 0.1, dur: 1.3, fade: 0.4, muffle: 2600 })),
    bath(31.5, (at) => take('sigh-woman', 4, 1.15, { at, rate: 0.95, gain: 0.07, pan: 0, wet: 0.3 })),
    // A água que pinga dos dedos, um pingo a cada 1,1 s na isca e 1,9 s na luta; no fim, é sangue.
    [1.1, 0.95, (at, _, scene) => lured(scene) && Math.random() < 0.6 && drip(at, -0.1, 0.035)],
    [1.9, 1.35, (at, _, scene) => awake(scene) && drip(at, -0.2, 0.03, scene.s === 3 ? 0.6 : 0.85)],

    // Até a metade da vida: a mão-serpente dá dois botes; a de lá joga o cabelo e solta o cacho.
    ...[18.2, 21.45].map((t) => fight(26, t, proud, (at) => {
      claw(at, -0.35)
      hiss(at - 0.05, -0.3, 0.12, 1, 0.6)
    })),
    fight(32, 8.1, proud, (at) => {
      take('cloth-whip', 2, 0.85, { at, rate: 0.7, gain: 0.12, pan: 0.15, wet: 0.2, muffle: 2800 })
      hair(at + 0.15, 0.15, 0.09)
    }),
    fight(32, 26.8, proud, (at) => hair(at, 0.2, 0.08, 0.5, 1.5)),
    // Fúria: as garras riscam o ar, se afiam uma na outra e correm pela própria cabeleira.
    ...[1.6, 6.05, 14.75, 15.55].map((t) => fight(18, t, fury, (at) => claw(at, -0.35))),
    ...[10.2, 11.0, 11.7, 12.4].map((t) => fight(18, t, fury, (at) => [0, 0.09, 0.17].forEach((dt) => take('spider-tap', 10, 0.3, { at: at + dt, rate: vary(1.5, 0.2), gain: 0.07, pan: -0.15, wet: 0.2 })))),
    ...[2.5, 11.4].map((t) => fight(14.8, t, fury, (at) => claw(at, 0.25))),
    fight(14.8, 8.6, fury, (at) => hair(at, 0.2, 0.12, 1.5, 0.9)),
    // No fim: solta a ferida, estende a mão, que se fecha no vazio e cai.
    fight(22, 13, spent, (at) => take('sigh-woman', 4, 1.15, { at, rate: 0.85, gain: 0.13, pan: -0.1, wet: 0.3 })),
    fight(22, 18.4, spent, (at) => smack(at, 0.15, -0.1)),
  ],
  css: [
    // Revelação: rompe a água, as voltas sobem na laje, o bebê vira pedra e o ushi-oni responde do mar.
    ['nure-column', 0.02, (at, pan) => {
      sample('splash', { at, rate: 0.72, gain: 0.5, pan, wet: 0.35 })
      sample('plunge', { at, rate: 0.7, gain: 0.35, pan, wet: 0.3 })
      thump(at, 2, 0.4, pan, 0.3)
      duck(0.4, 1.5, at)
    }],
    ['nure-coil-rise', 0.05, (at, pan) => {
      scales(at, pan, 0.35, 0.6, 2.6)
      take('pour-basin', 3, 2.4, { at: at + 0.5, rate: 0.8, gain: 0.25, pan, wet: 0.25, attack: 0.2, fade: 1 })
    }],
    ['nure-rise', 0.5, (at) => {
      hiss(at, 0, 0.55, 0.62, 2.1)
      take('roar-hiss', 2, 1.1, { at: at + 0.1, rate: 0.7, gain: 0.3, wet: 0.35, fade: 0.5 })
    }],
    ['iwami-petrify', 0, (at, pan) => take('baby-cry', 3, 3.4, { at: at - 0.2, rate: 1, gain: 0.16, pan, wet: 0.25, dur: 1.2, fade: 0.5 })],
    ['iwami-petrify', 0.85, (at, pan) => {
      sample('stone-break', { at: at - 0.15, rate: 0.7, gain: 0.12, pan, wet: 0.2, dur: 0.8, fade: 0.4, muffle: 2200 })
      thump(at, 1.2, 0.3, pan)
      ox(at + 0.9, 0.1)
    }],
    ['iwami-flee', 0.15, (at, pan) => [0, 0.07, 0.13, 0.2, 0.28, 0.35].forEach((dt) => take('spider-tap', 10, 0.3, { at: at + dt, rate: vary(2.2, 0.2), gain: 0.05, pan })), 0.4],
    // A volta à isca: a serpente afunda e a poça se fecha.
    ['nure-coil-sink', 0.35, (at, pan) => {
      sample('plunge', { at, rate: 0.6, gain: 0.35, pan, wet: 0.3 })
      scales(at - 0.4, pan, 0.2, 0.6, 1.6)
    }],

    // Bote: o raio no mar, o silvo, o tronco que se lança, a língua que estala e a cauda que chicoteia.
    ['iwami-flash', 0.1, (at) => lightning(at + 0.12, 0.6, 0.1), 0.5],
    ['nure-lunge', 0, (at, pan) => {
      hiss(at, pan, 0.75, 0.68, 1.6)
      take('roar-hiss', 2, 1.1, { at: at + 0.05, rate: vary(0.8), gain: 0.45, pan, wet: 0.3 })
      duck(0.4, 1.1, at)
    }],
    ['nure-lunge', 0.35, (at, pan) => swing(at - 0.08, 0.7, pan - 0.2, 0.25)],
    ['nure-lick', 0.33, (at, pan) => {
      take('splat', 4, 0.65, { at, rate: vary(1.25), gain: 0.22, pan: pan - 0.3, wet: 0.15 })
      take('squelch', 6, 0.8, { at: at + 0.2, rate: vary(1.1), gain: 0.12, pan: pan - 0.2, wet: 0.15, fade: 0.3 })
    }],
    ['nure-lash', 0.3, (at, pan) => {
      swing(at - 0.1, 0.8, pan, 0.22)
      take('scales', 3, 2.6, { at: at - 0.1, rate: 1, gain: 0.16, pan, wet: 0.2, attack: 0.05, dur: 0.6, fade: 0.3 })
      thump(at + 0.02, 0.9, 0.3, pan)
    }],

    // Golpe: a pedra da praia que bate, quica e para; da metade em diante a fisga, que crava, treme e é arrancada.
    ['nure-pebble-x', 0.1, (at) => {
      smack(at, 0.75, 0)
      take('gasp-woman', 4, 0.7, { at: at + 0.05, rate: vary(0.88), gain: 0.45, pan: 0, wet: 0.25 })
      hiss(at + 0.25, 0, 0.36, 0.9, 0.7)
      duck(0.3, 0.6, at)
    }],
    ['nure-pebble-y', 0.36, (at, pan, scene) => {
      if (lured(scene)) {
        plop(at, pan, 0.22, 0.8)
        return
      }
      take('spider-tap', 10, 0.3, { at, rate: 0.55, gain: 0.22, pan, wet: 0.2 })
      take('spider-tap', 10, 0.3, { at: at + 0.16, rate: 0.7, gain: 0.1, pan, wet: 0.2 })
    }],
    ['nure-spear', 0, (at) => swing(at, 0.2, -0.5, 0.2)],
    ['nure-spear', 0.1, (at) => {
      sample('arrow-hit', { at, rate: 0.8, gain: 0.45, pan: 0, wet: 0.2 })
      take('splat', 4, 0.65, { at, rate: 0.9, gain: 0.35, pan: 0, wet: 0.15 })
      smack(at, 0.7, 0)
      take('scream-woman', 3, 1.55, { at: at + 0.04, rate: vary(0.85), gain: 0.36, pan: 0, wet: 0.35, dur: 0.8, fade: 0.4 })
      hiss(at + 0.1, 0, 0.3, 0.7, 1)
      duck(0.4, 0.9, at)
    }],
    ['nure-spear', 0.5, (at) => take('web-stretch', 2, 1.05, { at, rate: 0.6, gain: 0.3, pan: -0.4, wet: 0.15, dur: 0.6 })],
    ['nure-spear', 0.58, (at) => {
      take('squelch', 6, 0.8, { at, rate: 0.85, gain: 0.35, pan: 0, wet: 0.15 })
      take('splat', 4, 0.65, { at: at + 0.05, rate: 1.1, gain: 0.25, pan: 0, wet: 0.15 })
      take('gasp-woman', 4, 0.7, { at: at + 0.05, rate: 0.82, gain: 0.35, pan: 0, wet: 0.25 })
    }],
    ['nure-trickle', 0.9, (at, pan) => [0, 0.35, 0.8].forEach((dt) => drip(at + dt, pan, 0.06, 0.55)), 0.5],
    ['iwami-crown', 0.02, (at, pan) => sample('splash', { at, rate: 1.05, gain: 0.3, pan, wet: 0.3 })],
    ['iwami-drop', 0.6, (at, pan) => [0, 0.08, 0.19, 0.3].forEach((dt) => plop(at + dt, pan, 0.07, 1.3)), 0.6],

    // Perde uma faixa: a onda cresce, quebra no peito dela e escorre pela rocha. Curada, a água sobe devagar.
    ['nure-break', 0, (at) => {
      take('wave-break', 3, 3, { at, rate: 0.95, gain: 0.45, wet: 0.3, attack: 0.3, fade: 1 })
      mass(at + 0.2, 0.9, 0.5, 0.1)
    }],
    ['nure-burst', 0, (at, pan) => {
      sample('splash', { at, rate: 0.85, gain: 0.45, pan, wet: 0.3 })
      thump(at, 1.8, 0.45, pan, 0.3)
      take('gasp-woman', 4, 0.7, { at: at + 0.12, rate: 0.8, gain: 0.3, pan, wet: 0.3 })
      duck(0.4, 1.2, at)
    }],
    ['nure-sheet', 0.1, (at, pan) => take('pour-basin', 3, 2.4, { at, rate: 0.75, gain: 0.25, pan, wet: 0.2, attack: 0.2, fade: 1 })],
    ['nure-heal', 0, (at, pan) => take('wade', 3, 1.1, { at, rate: 0.6, gain: 0.2, pan, wet: 0.3, attack: 0.3, fade: 0.6 }), 0.5],
    ['yuki-fall-piece', 0.97, (at, pan) => [0, 0.13].forEach((dt, k) => take('wood-clap', 4, 0.35, { at: at + dt, rate: 1.5, gain: 0.14 - k * 0.07, pan, wet: 0.25 }))],

    // Miudezas da praia: a onda na borda, a goteira do barco, os caranguejos, o queixo que pinga e a serpente que sangra.
    ['iwami-breaker', 0.6, (at, pan) => take('wave-break', 3, 3, { at, rate: vary(1.05), gain: 0.05, pan, wet: 0.3, attack: 0.2, fade: 1.2, muffle: 4500 }), 3],
    ['iwami-fall', 0.98, (at, pan) => drip(at, pan, 0.018, 1.2), 0.9],
    ['iwami-scuttle', 0.42, (at, pan) => [0, 0.09, 0.17, 0.27].forEach((dt) => take('spider-tap', 10, 0.3, { at: at + dt, rate: vary(2.4, 0.2), gain: 0.022, pan })), 2.5],
    ['iwami-glimmer', 0.89, (at) => sample('thunder-roll', { at: at + 1.5, rate: vary(0.8), gain: 0.05, pan: 0.2, wet: 0.5, attack: 0.5, fade: 3, muffle: 700 }), 13],
    ['yuki-drop', 0.97, (at, pan) => drip(at, pan, 0.03, 1), 1.2],
    ['yuki-ooze', 0.7, (at, pan) => drip(at, pan, 0.035, 0.5), 2],
    ['iwami-breath', 0.05, (at, pan, { s }) => s > 0 && s < 4 && take('roar-hiss', 2, 1.1, { at, rate: vary(0.45), gain: 0.012 + s * 0.014, pan, wet: 0.4, attack: 0.2, fade: 0.8, muffle: 1500 }), 3],
    // Fraca (25%), o fôlego chia.
    ['nure-breath', 0.45, (at, pan, { s }) => s === 3 && take('sigh-woman', 4, 1.15, { at, rate: vary(0.75), gain: 0.09, pan, wet: 0.2, attack: 0.2, fade: 0.4, muffle: 3000 })],
  ],
  react(scene, was, event) {
    if (event?.kind === 'attack') {
      // Bote, garras e chicote de cabelo se revezam (ATTACK, RAKE e LASH, em nure/gestures.ts).
      if (awake(scene)) {
        if (scene.strikes % 3 === 2) [0.42, 0.58].forEach((at, k) => {
          claw(at, k * 0.2 - 0.35)
          noise({ at, color: 'white', filter: 'bandpass', from: 4600, to: 1700, q: 1.3, dur: 0.14, gain: 0.09, pan: k * 0.2 - 0.35, wet: 0.2 })
        })
        if (scene.strikes % 3 === 0) {
          swing(0.4, 0.5, -0.2, 0.2)
          take('cloth-whip', 2, 0.85, { at: 0.52, rate: 0.75, gain: 0.35, pan: -0.3, wet: 0.2 })
          hair(0.5, -0.3, 0.3, 0.8, 1.2)
        }
      }
    }
    if (scene.s <= was.s) return
    if (scene.s === 4) {
      take('scream-woman', 3, 1.55, { rate: 0.75, gain: 0.35, wet: 0.45, fade: 0.8 })
      hiss(0.5, 0, 0.35, 0.5, 2.4)
      fall(1.15, 0.75, 0.1)
      take('splat', 4, 0.65, { at: 1.15, rate: 0.7, gain: 0.3, pan: 0.1, wet: 0.3 })
      hair(1.25, -0.1, 0.4, 1.7, 0.75)
      scales(1.3, 0.3, 0.3, 0.55, 3)
      ox(2.6, 0.2)
      sample('plunge', { at: 4, rate: 0.5, gain: 0.2, pan: 0.5, wet: 0.5, muffle: 1500 })
      return
    }
    // O ushi-oni avança a cada faixa; da metade em diante, a lanterna do barco se apaga na chuva.
    ox(1.6, scene.s / 3)
    take('wade', 3, 1.1, { at: 2, rate: 0.5, gain: 0.05 + scene.s * 0.05, pan: 0.5, wet: 0.45, attack: 0.3, fade: 0.8, muffle: 2000 })
    if (scene.s === 2) sample('steam', { at: 0.8, offset: 1, dur: 0.9, rate: 1.4, gain: 0.05, pan: -0.8, wet: 0.15, attack: 0.03, fade: 0.7 })
  },
  loose: [
    [6, (at, _, scene) => awake(scene) && scales(at, 0.2 + Math.random() * 0.3, 0.09, 0.75)],
    [8, (at, _, scene) => awake(scene) && scene.s < 3 && hiss(at, 0, 0.09, 0.7, 1.2)],
    [5, (at, _, { s }) => s === 4 && take('gull-cry', 3, 1.65, { at, rate: vary(1), gain: 0.05, pan: Math.random() * 1.4 - 0.7, wet: 0.5, attack: 0.1, fade: 0.5 })],
  ],
}
export default score
