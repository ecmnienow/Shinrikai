import { duck, sample, take, thump } from '../../sound'
import { awake, lured, mass, swing, vary } from '../foley'
import type { Beat, Bed, Scene, Score } from '../score'

// O vau de Watari no fim do outono, sem lua: o rio largo, a garoa e um grilo atrasado. Ela é uma mãe morta, não um susto:
// embala, pede e suspira, o choro do filho vem de longe, e quem faz barulho é a água. Libertada, o rio corre limpo e ela
// canta para ele de boca fechada.
/** O sangue e as vísceras só existem na versão sem censura. */
const gory = (scene: Scene) => awake(scene) && !scene.censored

const drip = (at: number, pan: number, gain = 0.03, rate = 0.85) => take('drip-water', 7, 0.4, { at, rate: vary(rate, 0.2), gain, pan, wet: 0.4 })
const plop = (at: number, pan: number, gain = 0.09, rate = 0.9) => take('splash-small', 6, 0.8, { at, rate: vary(rate, 0.15), gain, pan, wet: 0.3 })
/** Mortalha e quimono encharcados. */
const cloth = (at: number, pan: number, gain = 0.09, rate = 0.9, dur = 1.2) =>
  take('wet-cloth', 4, 1.75, { at, rate: vary(rate), gain, pan, wet: 0.2, attack: 0.08, dur, fade: 0.4 })
const wade = (at: number, pan: number, gain = 0.05, rate = 0.75) => take('wade', 3, 1.1, { at, rate: vary(rate), gain, pan, wet: 0.3, attack: 0.15, fade: 0.5 })
const sigh = (at: number, gain = 0.12, rate = 0.88) => take('sigh-woman', 4, 1.15, { at, rate: vary(rate, 0.05), gain, pan: 0, wet: 0.45, attack: 0.05, fade: 0.3 })
/** O filho: resmungo no colo dela ou, revelada, um choro que vem do outro lado do rio. */
const cry = (at: number, pan: number, far: number, gain = 0.06, dur = 3) =>
  take('baby-cry', 3, 3.4, { at, rate: vary(1 - far * 0.12, 0.04), gain, pan, wet: 0.3 + far * 0.6, attack: 0.15, dur, fade: 0.7, muffle: 3200 - far * 1900 })
const bleed = (at: number, pan: number, gain = 0.25) => {
  take('squelch', 6, 0.8, { at, rate: vary(0.65), gain, pan, wet: 0.2 })
  take('splat', 4, 0.65, { at: at + 0.04, rate: vary(0.8), gain, pan, wet: 0.2 })
}

// Os relógios dos braços (ubume/gestures.ts): o de cá leva o bebê, a pedra e o pano; o de lá pede e segura o ventre.
const beat = (period: number, t: number, on: (scene: Scene) => boolean, play: (at: number) => void): Beat => [period, t, (at, _, scene) => on(scene) && play(at)]
const at0 = (scene: Scene) => awake(scene) && scene.s === 0
const heavy = (scene: Scene) => awake(scene) && (scene.s === 1 || scene.s === 2)
const spent = (scene: Scene) => awake(scene) && scene.s === 3
const open = (scene: Scene) => gory(scene) && scene.s > 1

const score: Score = {
  files: ['baby-cry', 'bell-rin', 'brook', 'choir-ah', 'choir-uh', 'cricket-lone', 'doom', 'drip-water', 'gasp-woman', 'hum-woman', 'leaves', 'plunge', 'pour-basin', 'rain-heavy', 'river', 'scream-woman', 'sigh-woman', 'splash', 'splash-small', 'splat', 'squelch', 'swoosh', 'thud', 'wade', 'wave-break', 'web-snap', 'wet-cloth', 'wind-gust', 'wind-ruin'],
  beds: (scene) => {
    const { s } = scene
    if (s === 4) return [{ file: 'river', gain: 0.045, rate: 1, muffle: 5000 }, { file: 'brook', gain: 0.05, pan: -0.3, muffle: 6000 }]
    const base: Bed[] = [
      { file: 'river', gain: lured(scene) ? 0.045 : 0.055 + s * 0.005, rate: lured(scene) ? 0.95 : 0.85 - s * 0.03, muffle: lured(scene) ? 4500 : 3200 },
      { file: 'rain-heavy', gain: 0.018, rate: 1.15, muffle: 4000 },
    ]
    if (lured(scene)) return [...base, { file: 'cricket-lone', gain: 0.018, pan: -0.7, wet: 0.4, muffle: 6000 }]
    // As outras mortas do Lago de Sangue, um coro de boca fechada que sobe com o rio.
    return [...base, { file: 'wind-ruin', gain: 0.02, rate: 0.8, muffle: 1500 }, { file: 'choir-uh', gain: s * 0.01, rate: 0.72, wet: 0.6, muffle: 1600 }]
  },
  clock: [
    // Isca: afaga o bebê, põe a mecha molhada atrás da orelha, estende a palma e pede; ele resmunga e ela o embala.
    beat(16, 1.2, lured, (at) => cloth(at, 0.05, 0.05, 1.2, 1)),
    beat(16, 5.3, lured, (at) => cloth(at, 0.15, 0.08, 1.45, 1.4)),
    beat(16, 9.2, lured, (at) => sigh(at, 0.09, 0.95)),
    beat(16, 12.2, lured, (at) => cry(at, 0, 0, 0.05, 1.8)),
    beat(16, 13.9, lured, (at) => sample('hum-woman', { at, rate: 0.86, gain: 0.1, wet: 0.4, attack: 0.4, dur: 4.6, fade: 1.2, muffle: 3000 })),
    [4.8, 2.2, (at, _, scene) => lured(scene) && wade(at, 0, 0.03)],
    // O pano do rito, esticado sobre a água, pinga sem parar.
    [1.9, 1.75, (at, _, { s }) => s < 4 && drip(at, -0.65, 0.022, 1)],
    [2.85, 1.7, (at, _, { s }) => s < 4 && drip(at, -0.55, 0.016, 1.15)],

    // A mão de fantasma chama; depois a pedra pesa, e ela a ergue num tranco.
    beat(13, 5, at0, (at) => sigh(at, 0.12, 0.8)),
    beat(7.6, 1.8, at0, (at) => cloth(at, 0, 0.07, 0.95)),
    beat(6.4, 3.75, heavy, (at) => {
      cloth(at, -0.1, 0.13, 0.75)
      mass(at, 0.5, 0.18, -0.1)
      sigh(at + 0.1, 0.1, 0.78)
    }),
    // O ventre aberto que escorrega da mão, e a mão que volta suja.
    beat(5.2, 2.85, open, (at) => take('squelch', 6, 0.8, { at, rate: vary(0.75), gain: 0.12, pan: 0.05, wet: 0.2, fade: 0.3 })),
    beat(10, 3.4, (scene) => gory(scene) && scene.s === 1, (at) => take('squelch', 6, 0.8, { at, rate: 0.85, gain: 0.1, pan: 0.1, wet: 0.2, fade: 0.3 })),
    // No fim só há o pano com folhas, que ela torce sem entender; e a mão que se estende e cai.
    beat(7, 2.4, spent, (at) => {
      take('leaves', 4, 1.35, { at, rate: vary(1.2), gain: 0.06, pan: -0.15, wet: 0.25, attack: 0.1, fade: 0.4 })
      cloth(at + 0.1, -0.15, 0.09, 0.9)
    }),
    beat(12, 7, spent, (at) => sigh(at, 0.16, 0.76)),
    beat(12, 10.2, spent, (at) => plop(at, 0.1, 0.09, 0.7)),
  ],
  css: [
    // Revelação: o rio salta em volta dela e as outras mortas sobem da água; o choro do bebê vai parar longe.
    ['nure-quake', 0, (at) => {
      sample('doom', { at, rate: 0.55, gain: 0.35, wet: 0.5, muffle: 700 })
      sample('splash', { at, rate: 0.7, gain: 0.38, wet: 0.4 })
      take('gasp-woman', 4, 0.7, { at: at + 0.1, rate: 0.8, gain: 0.2, wet: 0.5 })
      cry(at + 1.1, 0.5, 1, 0.12, 3.2)
      duck(0.35, 2, at)
    }],
    ['ubume-rise', 0.2, (at, pan) => {
      wade(at, pan, 0.2, 0.55)
      take('pour-basin', 3, 2.4, { at: at + 0.25, rate: vary(0.8), gain: 0.18, pan, wet: 0.35, attack: 0.2, fade: 1 })
    }, 0.7],
    ['ubume-lost', 0.38, (at, pan) => plop(at, pan, 0.12, 1.2)],

    // Golpe: a concha gira, a água voa e bate nela, e também lava o pano da margem.
    ['ubume-ladle', 0.06, (at) => {
      swing(at, 0.15, -0.5, 0.16)
      take('pour-basin', 3, 2.4, { at: at + 0.06, rate: 1.5, gain: 0.16, pan: -0.35, wet: 0.2, attack: 0.03, dur: 0.5, fade: 0.25 })
    }],
    ['ubume-flinch', 0, (at) => {
      sample('splash', { at, rate: vary(1.35), gain: 0.42, pan: 0, wet: 0.3 })
      take('splat', 4, 0.65, { at, rate: 1, gain: 0.32, wet: 0.2 })
      thump(at, 0.8, 0.3, 0)
      take('gasp-woman', 4, 0.7, { at: at + 0.06, rate: vary(0.84), gain: 0.32, wet: 0.45 })
      sigh(at + 0.7, 0.16, 0.8)
      duck(0.3, 0.9, at)
    }],
    ['ubume-jet', 0.05, (at, pan, scene) => {
      if (gory(scene)) bleed(at, pan, 0.28)
    }, 0.5],
    ['ubume-fly', 0.95, (at, pan) => plop(at, pan, 0.07, 1.2), 0.09],

    // Ataque: o rio se levanta num paredão com as mortas por cima, corre e desaba sobre o aluno.
    ['ubume-surge', 0, (at) => {
      take('wave-break', 3, 3, { at, rate: 0.62, gain: 0.55, wet: 0.35, attack: 0.25, fade: 1.2 })
      take('pour-basin', 3, 2.4, { at: at + 0.1, rate: 0.65, gain: 0.3, pan: 0.2, wet: 0.3, attack: 0.2, fade: 1 })
      mass(at, 1.1, 0.7, 0.1)
      take('scream-woman', 3, 1.55, { at: at + 0.2, rate: 0.68, gain: 0.26, wet: 0.8, attack: 0.2, fade: 0.8, muffle: 2200 })
      sample('choir-uh', { at, offset: 1, rate: 0.62, gain: 0.3, wet: 0.7, attack: 0.5, dur: 1.9, fade: 0.9, muffle: 1500 })
    }, 2.5],
    ['ubume-smears', 0, (at) => {
      sample('splash', { at, rate: 0.6, gain: 0.6, pan: -0.25, wet: 0.35 })
      sample('plunge', { at: at + 0.05, rate: 0.7, gain: 0.35, pan: -0.25, wet: 0.35 })
      thump(at, 2.4, 0.5, -0.25, 0.35)
      duck(0.45, 1.8, at)
    }, 2.5],
    ['ubume-smear-run', 0.3, (at, pan) => drip(at, pan, 0.05, 0.6), 0.22],

    // Perde uma faixa: a costura cede e o ventre se derrama no rio; censurada, é só a água que salta.
    ['ubume-gush', 0.12, (at, pan) => {
      bleed(at, pan, 0.36)
      take('pour-basin', 3, 2.4, { at: at + 0.15, rate: 0.7, gain: 0.35, pan, wet: 0.25, attack: 0.1, fade: 1 })
    }, 2],
    ['dragon-hit', 0.05, (at) => {
      sample('splash', { at, rate: 0.8, gain: 0.35, wet: 0.35 })
      take('gasp-woman', 4, 0.7, { at: at + 0.05, rate: 0.78, gain: 0.3, wet: 0.5 })
      sigh(at + 0.9, 0.18, 0.72)
      duck(0.3, 1.2, at)
    }],
    ['ubume-mend', 0.1, (at) => take('wade', 3, 1.1, { at, rate: 0.55, gain: 0.18, wet: 0.4, attack: 0.3, fade: 0.6 }), 0.9],

    // Libertação: o clarão, a água limpa que a lava e as mortas que voltam ao fundo.
    ['ubume-column', 0.05, (at) => {
      sample('choir-ah', { at, rate: 0.84, gain: 0.16, wet: 0.7, attack: 0.9, fade: 2, muffle: 3500 })
      sample('bell-rin', { at: at + 1.1, rate: 0.8, gain: 0.14, pan: -0.55, wet: 0.6, fade: 2 })
    }],
    ['ubume-sink', 0.5, (at, pan) => sample('plunge', { at, rate: 0.75, gain: 0.22, pan, wet: 0.45, muffle: 2500 }), 0.4],
    ['ubume-wash', 0, (at) => take('pour-basin', 3, 2.4, { at, rate: 1, gain: 0.32, wet: 0.35, attack: 0.3, fade: 1 }), 1],
  ],
  smil: [
    // O pano do rito, lavado pela concha, e o vento da onda no salgueiro e no susuki.
    ['animate[data-on=hit]', 0.08, (at, pan) => take('pour-basin', 3, 2.4, { at, rate: 1.2, gain: 0.1, pan, wet: 0.3, attack: 0.05, dur: 1, fade: 0.5 }), 0.5],
    ['animateTransform[data-on=attack]', 0.05, (at) => {
      take('wind-gust', 4, 2.5, { at, rate: 0.8, gain: 0.22, wet: 0.35, attack: 0.3, fade: 1, muffle: 2500 })
      take('leaves', 4, 1.35, { at: at + 0.15, rate: 0.75, gain: 0.12, pan: 0.6, wet: 0.35, attack: 0.1, fade: 0.5 })
    }, 1.5],
    // As bolhas do Lago de Sangue.
    ['[data-sound=bubble]', 0.74, (at, pan) => drip(at, pan, 0.035, 0.45), 0.5],
  ],
  react(scene, was) {
    // De volta ao disfarce, o rio assenta e ela torna a embalar o filho.
    if (lured(scene) && !lured(was)) {
      wade(0.2, 0, 0.18, 0.6)
      cloth(0.7, 0, 0.12)
      return
    }
    if (scene.s <= was.s) return
    if (scene.s === 4) {
      sigh(0.3, 0.22, 0.75)
      sample('hum-woman', { at: 5.2, rate: 0.84, gain: 0.13, wet: 0.45, attack: 0.5, dur: 5.6, fade: 1.5, muffle: 3500 })
      return
    }
    // Os pontos do ventre rebentam um a um.
    if (!scene.censored) [0.05, 0.19, 0.38].forEach((at) => sample('web-snap', { at, rate: vary(2.2), gain: 0.12, wet: 0.2, dur: 0.25 }))
    // O bebê vira pedra e, por fim, só folhas no pano.
    if (scene.s === 3) {
      sample('plunge', { at: 0.75, rate: 0.85, gain: 0.3, pan: -0.15, wet: 0.35 })
      take('leaves', 4, 1.35, { at: 1.2, rate: 1.1, gain: 0.14, pan: -0.15, wet: 0.35, fade: 0.5 })
    } else if (was.s === 0) take('thud', 3, 0.85, { at: 0.7, rate: 0.55, gain: 0.25, pan: -0.1, wet: 0.3, muffle: 900 })
  },
  loose: [
    // Longe, do outro lado do rio, até sobrar só o pano.
    [12, (at, _, scene) => awake(scene) && scene.s < 3 && cry(at, Math.random() < 0.5 ? -0.7 : 0.7, 1, 0.09)],
    [4.5, (at, _, scene) => awake(scene) && wade(at, Math.random() - 0.5, 0.045, 0.6)],
    [1.6, (at, _, scene) => gory(scene) && drip(at, 0.02, 0.03, 0.55)],
    [3.5, (at, _, { s }) => s < 4 && plop(at, Math.random() * 1.6 - 0.8, 0.018, 1.1)],
    [9, (at, _, scene) => scene.s < 4 && take('leaves', 4, 1.35, { at, rate: vary(0.8), gain: 0.018, pan: 0.75, wet: 0.4, attack: 0.2, fade: 0.5, muffle: 2800 })],
  ],
}
export default score
