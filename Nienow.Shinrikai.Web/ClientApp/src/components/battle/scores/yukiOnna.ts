import { crackle, duck, noise, sample, take, thump } from '../../sound'
import { lured, mass, swing, vary } from '../foley'
import type { Beat, Cue, Play, Score } from '../score'

// A nevasca é a força dela: o vento cai a cada faixa e, no lugar dele, o gelo do rio estala e o degelo pinga, até o amanhecer.
// Ela quase não tem voz: na isca, um acalanto de boca fechada; depois, só o sopro.
const STORM = [0.12, 0.09, 0.06, 0.035, 0.045]

/** O sopro gelado: o ar solto devagar, o chiado da geada se formando nele e os cristais que ele deixa cair. */
function chill(at: number, pan: number, gain: number, dur = 1.4) {
  take('sigh-woman', 4, 1.15, { at, rate: vary(0.62), gain, pan, wet: 0.35, attack: 0.08, fade: 0.4 })
  noise({ at: at + 0.05, color: 'white', filter: 'bandpass', from: 7600, to: 5200, q: 0.9, dur, attack: dur * 0.35, gain: gain * 0.3, pan: pan - 0.15, wet: 0.3 })
  crackle({ at: at + 0.3, dur, rate: 14, gain: gain * 0.35, pan: pan - 0.3, wet: 0.4, from: 6500 })
}
const crack = (at: number, pan: number, gain: number, rate = 1) => take('ice-crack', 5, 1.1, { at, rate: vary(rate), gain, pan, wet: 0.35 })
const shatter = (at: number, pan: number, gain: number, rate = 1) => take('ice-shatter', 3, 0.95, { at, rate: vary(rate), gain, pan, wet: 0.35 })
/** O gelo do rio trincando ao longo: a mesma rachadura mais grave, com o ronco da placa por baixo. */
function river(at: number, gain: number) {
  sample('ice-crack', { at, offset: 4.4, rate: vary(0.42), gain, pan: 0.55, wet: 0.55, muffle: 3200 })
  mass(at, 1.2, gain * 1.6, 0.5)
}
const gust = (at: number, pan: number, gain: number, rate = 1) => take('wind-gust', 4, 2.5, { at, rate: vary(rate), gain, pan, wet: 0.25, attack: 0.25, fade: 1 })
const cloth = (at: number, pan: number, gain = 0.05) => take('silk', 4, 0.8, { at, rate: vary(0.8), gain, pan, wet: 0.15 })

// Gestos do corpo no relógio do svg, por faixa (LURE_CYCLE, CALL, STORM, CRACKED e SPENT, em yuki/gestures.ts).
const holding = (second: number, play: Play): Beat => [18, second, (at, _, scene) => lured(scene) && play(at, -0.1, scene)]
const gesture = (period: number, second: number, stages: number[], play: Play): Beat =>
  [period, second, (at, _, scene) => !lured(scene) && stages.includes(scene.s) && play(at, 0, scene)]

const score: Score = {
  files: ['baby-cry', 'cloth-flap', 'crow', 'crystal', 'drip', 'gasp-woman', 'gust', 'hum-woman', 'ice-crack', 'ice-shatter', 'sigh-woman', 'silk', 'snow-fall', 'steam', 'step-snow', 'stream', 'swoosh', 'wind-gust', 'wind-howl', 'wind-snow'],
  beds: (scene) => {
    const { s } = scene
    const calm = lured(scene) ? 0.55 : 1
    return [
      { file: 'wind-snow', gain: STORM[s] * calm, muffle: lured(scene) ? 2600 : 5000 },
      ...(s < 3 ? [{ file: 'wind-howl' as const, gain: (0.035 - s * 0.01) * calm, rate: 0.8, pan: -0.3, muffle: 2200 }] : []),
      // A água do rio aparece quando o gelo abre, e fica no amanhecer.
      ...(s > 1 ? [{ file: 'stream' as const, gain: [0, 0, 0.012, 0.02, 0.09][s], pan: 0.5, wet: 0.3, muffle: 2400 }] : []),
    ]
  },
  clock: [
    // Isca: nina o bebê cantarolando, ajeita a manta, e o estende ao viajante com um suspiro.
    holding(0.2, (at, pan) => sample('hum-woman', { at, offset: 5, dur: 4.6, rate: 0.93, gain: 0.075, pan, wet: 0.45, attack: 0.2, fade: 1, muffle: 2600 })),
    ...[4.4, 5.3].map((t) => holding(t, (at, pan) => cloth(at, pan, 0.045))),
    holding(10.6, (at, pan) => cloth(at, pan, 0.06)),
    holding(11.7, (at, pan) => take('sigh-woman', 4, 1.15, { at, rate: 0.98, gain: 0.07, pan, wet: 0.3 })),
    holding(12.3, (at, pan) => take('baby-cry', 3, 3.4, { at, rate: vary(1.05), gain: 0.03, pan, wet: 0.35, dur: 1.6, attack: 0.2, fade: 0.7, muffle: 1800 })),
    holding(14.2, (at, pan) => cloth(at, pan, 0.05)),

    // Mulher das neves: chama com a manga, junta neve na palma, sopra-a, e a outra mão rege as rajadas.
    ...[1.8, 3].map((t) => gesture(14, t, [0, 1], (at, pan) => cloth(at, pan - 0.25))),
    gesture(14, 5.5, [0, 1], (at, pan) => take('step-snow', 6, 0.48, { at, rate: 1.3, gain: 0.07, pan: pan - 0.2, wet: 0.15 })),
    gesture(14, 8, [0, 1], (at, pan) => chill(at, pan - 0.1, 0.2, 1.8)),
    gesture(14, 9.6, [0, 1], (at, pan) => gust(at, pan - 0.4, 0.09, 1.1)),
    ...[5.4, 7.6, 8.7, 9.7, 10.7, 12].map((t, k) => gesture(17, t, [0, 1], (at, pan) => {
      swing(at, 0.7, pan + 0.3, 0.035)
      gust(at + 0.1, pan + (k % 2 ? -0.5 : 0.4), 0.075, 0.9 + (k % 3) * 0.12)
    })),
    // Trincada: fecha a mão para sentir o gelo, e o braço cede.
    gesture(10, 4, [2], (at, pan) => crack(at, pan - 0.2, 0.09, 1.3)),
    gesture(10, 7.3, [2], (at, pan) => cloth(at, pan - 0.2, 0.07)),
    gesture(9, 5.2, [2], (at, pan) => gust(at, pan + 0.4, 0.08, 1.15)),
    // No fim, um palmo de esforço, o fôlego curto e a mão que cai.
    gesture(9, 4.3, [3], (at, pan) => chill(at, pan - 0.1, 0.11, 0.9)),
    gesture(9, 6.8, [3], (at, pan) => {
      cloth(at, pan - 0.2, 0.06)
      crack(at + 0.1, pan - 0.2, 0.05, 1.5)
    }),
  ],
  css: [
    ['yuki-shiver', 0.86, (at, pan) => take('gasp-woman', 4, 0.7, { at, rate: 0.92, gain: 0.035, pan, wet: 0.2, muffle: 4000 })],
    ['yuki-breath', 0.08, (at, pan, scene) => chill(at, pan, lured(scene) ? 0.014 : 0.03 - scene.s * 0.006, 1), 4.6],
    ['yuki-crystal', 0.5, (at, pan) => take('crystal', 3, 1.45, { at, rate: vary(1.8), gain: 0.012, pan, wet: 0.6 }), 2.2],
    ['snowpass-wind', 0.25, (at, pan, { s }) => gust(at, pan, 0.05 - s * 0.012, 0.85), 5],

    // Revelação: o gelo toma o bebê estalando, ele se parte, e a nevasca a ergue do chão.
    ['yuki-freeze', 0, (at, pan) => {
      ;[0, 0.12, 0.22, 0.31, 0.38].forEach((dt, k) => crack(at + dt, pan, 0.1 + k * 0.05, 1.5 - k * 0.12))
      take('gasp-woman', 4, 0.7, { at, rate: 0.95, gain: 0.16, pan, wet: 0.3 })
    }],
    ['yuki-freeze', 0.69, (at, pan) => {
      shatter(at, pan, 0.55, 1.05)
      take('crystal', 3, 1.45, { at, rate: 1.2, gain: 0.22, pan, wet: 0.5 })
      ;[0.42, 0.55, 0.7].forEach((dt, k) => crack(at + dt, pan + (k - 1) * 0.2, 0.1, 1.6))
      duck(0.3, 0.6, at)
    }],
    ['yuki-burst', 0.05, (at, pan) => {
      sample('gust', { at, rate: 0.72, gain: 0.5, pan, wet: 0.35, attack: 0.12, fade: 1.6 })
      gust(at + 0.3, pan - 0.4, 0.25, 0.75)
      take('cloth-flap', 5, 0.8, { at: at + 0.2, rate: 0.8, gain: 0.16, pan, wet: 0.3 })
      mass(at, 1.8, 0.7, pan)
    }, 2],
    ['yuki-rise', 0.55, (at, pan) => chill(at, pan, 0.3, 2)],

    // Golpe: o gelo dela estala e solta lascas; dos pinheiros, a neve despenca.
    ['dragon-hit', 0.02, (at, pan, scene) => {
      if (lured(scene)) {
        take('gasp-woman', 4, 0.7, { at, rate: 0.98, gain: 0.28, pan, wet: 0.25 })
        cloth(at + 0.15, pan, 0.14)
        return
      }
      crack(at, pan, 0.5, 0.95 - scene.s * 0.07)
      shatter(at + 0.02, pan, 0.26 + scene.s * 0.05, 1.25)
      thump(at, 0.6, 0.35, pan)
      take('gasp-woman', 4, 0.7, { at: at + 0.12, rate: 0.85, gain: 0.16, pan, wet: 0.35 })
      duck(0.35, 0.7, at)
    }],
    ['snowpass-drop', 0.8, (at, pan) => take('snow-fall', 2, 1.6, { at, rate: vary(1.15), gain: 0.14, pan, wet: 0.2 }), 0.3],
    // As agulhas de gelo tombam (0,55 s antes das lascas) e se quebram; o que cai dela tilinta no chão.
    ['yuki-appear', 0, (at, pan) => {
      swing(Math.max(0, at - 0.2), 0.5, pan, 0.08)
      shatter(at, pan, 0.3, 0.8)
      thump(at, 0.9, 0.25, pan)
    }, 0.25],
    ['yuki-fall-piece', 0.97, (at, pan) => take('crystal', 3, 1.45, { at, rate: vary(1.5), gain: 0.16, pan, wet: 0.3, dur: 0.6 }), 0.2],

    // Ataque: puxa o ar com as mãos na boca e empurra o frio; a rajada varre a neve do chão.
    ['dragon-attack', 0, (at, pan, scene) => (lured(scene) ? undefined : take('gasp-woman', 4, 0.7, { at, rate: 0.6, gain: 0.2, pan, wet: 0.3 }))],
    ['yuki-gust', 0.05, (at, pan, scene) => {
      const { s } = scene
      sample('gust', { at, dur: 2.2, rate: 0.95, gain: 0.55 - s * 0.05, pan, wet: 0.3, attack: 0.06, fade: 1.2 })
      gust(at, pan - 0.4, 0.3, 1.1)
      chill(at, pan, 0.4, 1.1)
      crackle({ at: at + 0.1, dur: 0.9, rate: 45, gain: 0.12, pan: pan - 0.4, wet: 0.3, from: 5200 })
      mass(at, 0.8, 0.5, pan)
      duck(0.35, 1, at)
    }],
    ['snowpass-sweep', 0.15, (at, pan) => take('snow-fall', 2, 1.6, { at, rate: 1.4, gain: 0.2, pan, wet: 0.2, attack: 0.1 }), 0.5],

    // Degelo: os pingentes do beiral e as rachaduras dela pingam na poça.
    ['snowpass-drip', 0.98, (at, pan, { s }) => take('drip', 4, 0.3, { at, rate: vary(1.25), gain: 0.012 + s * 0.005, pan, wet: 0.25 }), 0.7],
    ['yuki-drop', 0.95, (at, pan, { s }) => take('drip', 4, 0.3, { at, rate: vary(0.95), gain: 0.03 + s * 0.008, pan, wet: 0.2 }), 0.5],

    // Derrota: desce na neve, a saia se quebra em gelo miúdo, o último sopro, e ela derrete na poça que fumega.
    ['dragon-fall', 0, (at, pan) => chill(at, pan, 0.36, 2.4), 1],
    ['dragon-fall', 0.9, (at, pan) => {
      take('snow-fall', 2, 1.6, { at, rate: 0.75, gain: 0.45, pan, wet: 0.25 })
      shatter(at, pan, 0.3, 0.7)
      thump(at, 1.6, 0.4, pan, 0.3)
      ;[0.3, 0.6, 1].forEach((dt, k) => crack(at + dt, pan + (k - 1) * 0.2, 0.13 - k * 0.03, 1.2))
      duck(0.3, 1, at)
    }, 1],
    ...[0.1, 0.25, 0.36, 0.5, 0.61, 0.74, 0.9].map((p): Cue => ['yuki-melt', p, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(0.85), gain: 0.06, pan, wet: 0.25 })]),
    ['yuki-vapor', 0.1, (at, pan) => sample('steam', { at, offset: 1.2, dur: 2, rate: 0.75, gain: 0.018, pan, wet: 0.3, attack: 0.6, fade: 1.2, muffle: 3000 }), 3],
  ],
  react(scene, was, event) {
    // Isca, o aluno erra: ela estende de novo o bebê, que choraminga.
    if (event?.kind === 'attack' && lured(scene) && lured(was)) {
      cloth(0.2, -0.1, 0.12)
      take('baby-cry', 3, 3.4, { at: 0.55, rate: 1.05, gain: 0.12, pan: -0.1, wet: 0.35, dur: 1.8, attack: 0.1, fade: 0.8, muffle: 2600 })
      take('sigh-woman', 4, 1.15, { at: 0.7, rate: 0.98, gain: 0.14, wet: 0.3 })
    }
    if (scene.s <= was.s) return
    // Cada faixa abre mais o rio e derruba a neve do telhado da cabana.
    river(0.6, 0.3)
    take('snow-fall', 2, 1.6, { at: 1.3, rate: 0.7, gain: 0.2, pan: -0.6, wet: 0.35 })
  },
  loose: [
    // Os pinheiros largam a neve e o gelo do rio se acomoda.
    [11, (at, _, { s }) => s < 4 && take('snow-fall', 2, 1.6, { at, rate: 0.8, gain: 0.05, pan: Math.random() < 0.5 ? -0.8 : 0.8, wet: 0.4, muffle: 2200 })],
    [9, (at, _, { s }) => s < 4 && river(at, 0.05 + s * 0.015)],
    [12, (at, _, { s }) => s === 4 && take('crow', 3, 1.2, { at, rate: 0.95, gain: 0.03, pan: 0.6, wet: 0.7, muffle: 1800 })],
  ],
}
export default score
