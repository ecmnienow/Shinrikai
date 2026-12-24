import { duck, metal, noise, pick, sample, take, thump } from '../../sound'
import { dragonCues } from '../dragonFoley'
import { awake, lured, swing, vary } from '../foley'
import type { Score } from '../score'

// Só ossos e uma alma. Nada nele tem carne: o passo é seco e leve, a asa chacoalha sem bater vento, e quem grita é o
// espírito, com o ar assobiando dentro do crânio. A cada faixa a alma vaza para o cemitério; na derrota ele desmonta osso
// por osso, o sino para e as almas sobem com a claridade.
// O brilho do espírito no peito (GLOW, em BoneDragon.tsx).
const SOUL = [1, 0.8, 0.6, 0.35, 0]
const somewhere = () => Math.random() * 1.6 - 0.8
// As camadas do cenário têm uma cópia fora do quadro, que o motor às vezes escuta primeiro: a ela, um lugar qualquer.
const inside = (pan: number) => (Math.abs(pan) === 1 ? somewhere() : pan)

/** Um osso batendo noutro ou no chão: um grão da gravação do esqueleto; maior, mais grave. */
const clack = (at: number, pan: number, gain: number, rate = 0.8) =>
  sample('bones-rattle', { at, offset: 0.3 + Math.random() * 4.3, dur: 0.17, rate: vary(rate, 0.25), gain, pan, wet: 0.2, attack: 0.001, fade: 0.08 })
/** Punhado de ossos soltos sacudidos juntos. */
const rattle = (at: number, pan: number, gain: number, dur = 0.8, rate = 0.7) => {
  sample('bones-rattle', { at, offset: Math.random() * 2, dur, rate: vary(rate), gain, pan, wet: 0.25, fade: dur * 0.4 })
  take('hooves-shake', 2, 0.9, { at, rate: vary(rate * 0.6), gain: gain * 0.5, pan, wet: 0.25 })
}
/** A voz: sem garganta, é o espírito gemendo dentro do crânio oco, com a mandíbula batendo no fim. */
function wail(at: number, pan: number, rate = 0.6, gain = 0.45, dur = 2.4) {
  take('growl-hollow', 4, 2.65, { at, rate: vary(rate), gain, pan, wet: 0.6, dur, attack: 0.1, fade: 0.8 })
  take('moan-dead', 3, 3.2, { at: at + 0.08, rate: vary(rate * 1.15), gain: gain * 0.45, pan, wet: 0.8, dur, attack: 0.25, fade: 0.9, muffle: 1800 })
  noise({ at, color: 'pink', filter: 'bandpass', from: 380, to: 620, q: 9, dur, attack: 0.4, hold: dur * 0.3, gain: gain * 0.5, pan, wet: 0.6 })
  ;[0, 0.13, 0.31].forEach((dt, k) => clack(at + dur * 0.8 + dt, pan - 0.05, 0.6 - k * 0.15, 0.6))
}
/** A alma que passa: um sopro frio, sem estalo de fogo. */
const soul = (at: number, pan: number, gain: number, dur = 1.6, rate = 0.7) => {
  sample('ghost-flame', { at, offset: Math.random() * 3, dur, rate: vary(rate), gain, pan, wet: 0.5, attack: dur * 0.3, fade: dur * 0.5, muffle: 3000 })
  take('wind-gust', 4, 2.5, { at, rate: vary(rate * 1.2), gain: gain * 0.6, pan, wet: 0.6, dur, attack: dur * 0.2, fade: dur * 0.5 })
}
const earth = (at: number, pan: number, gain: number, rate = 0.5) =>
  sample('stones-clatter', { at, offset: pick('earth', 5) * 0.5, dur: 1, rate: vary(rate), gain, pan, wet: 0.3, attack: 0.02, fade: 0.7, muffle: 2600 })

const score: Score = {
  files: ['bell-iron', 'bones-break', 'bones-crack', 'bones-rattle', 'boom-rubble', 'choir-uh', 'cloth-flap', 'crow', 'doom', 'ghost-flame', 'growl-hollow', 'hooves-shake', 'moan-dead', 'owl-hoot', 'step-dirt', 'stones-clatter', 'strings-eerie', 'swoosh', 'thud', 'wind-gust', 'wind-ruin', 'wings-takeoff'],
  beds: (scene) => {
    const { s } = scene
    if (s === 4) return [{ file: 'wind-ruin', gain: 0.035, muffle: 1500 }, { file: 'choir-uh', gain: 0.03, rate: 0.9, muffle: 1800, wet: 0.8 }]
    return [
      { file: 'wind-ruin', gain: lured(scene) ? 0.034 : 0.026 + s * 0.007, muffle: 1300 + s * 500 },
      { file: 'ghost-flame', gain: lured(scene) ? 0.03 : 0.018 * SOUL[s], rate: 0.6, muffle: 1600, pan: 0.25 },
      ...(s > 0 ? [{ file: 'strings-eerie' as const, gain: 0.004 + s * 0.003, rate: 0.5, muffle: 1100, wet: 0.7 }] : []),
    ]
  },
  smil: [
    ...dragonCues({
      // Passo: os dedos caem secos, um osso depois do outro, e a terra solta quase não sente o peso.
      step: (at, pan, weight) => {
        take('step-dirt', 6, 0.55, { at, rate: vary(0.8), gain: 0.09 * weight, pan, wet: 0.15 })
        ;[0, 0.045, 0.1, 0.17].forEach((dt, k) => clack(at + dt, pan, (0.36 - k * 0.07) * weight, 0.7 + k * 0.12))
      },
      // Baforada fria: as almas passam pela boca com um gemido.
      breath: (at, pan, { s }) => {
        soul(at - 0.1, pan, 0.4 * SOUL[s] + 0.1, 2, 0.8)
        take('moan-dead', 3, 3.2, { at, rate: vary(1.25), gain: 0.14, pan, wet: 0.8, dur: 1.5, attack: 0.15, fade: 0.7, muffle: 2500 })
        duck(0.3, 1.4, at)
      },
      beat: (at, pan) => {
        rattle(at, pan, 0.3, 0.6, 0.65)
        swing(at + 0.05, 0.5, pan, 0.06)
      },
      fold: (at, pan) => rattle(at, pan, 0.16, 0.9, 0.9),
    }),
    ['[data-sound=breath]', () => 0.25, (at) => [0, 0.12, 0.2].forEach((dt) => clack(at + dt, -0.45, 0.35, 0.55))],
    // O sino do túmulo de quem teme ser enterrado vivo: a corda sacode seis vezes e descansa.
    ...[0.06, 0.14, 0.22, 0.3, 0.38].map((p, k): [string, number, (at: number, pan: number) => void, number] => ['[data-sound=bell]', p, (at, pan) => sample('bell-iron', { at, rate: vary(1.7, 0.01), gain: (Math.abs(pan) === 1 ? 0.03 : 0.06) - k * 0.005, pan, wet: 0.5, dur: 1.2, fade: 0.9, muffle: 5000 }), 0.2]),
    // A cabeça e as patas de trás que caem inteiras.
    ['.drop-fall[type="translate"]', 0.96, (at, pan) => {
      take('thud', 3, 0.85, { at, rate: 0.8, gain: 0.35, pan, wet: 0.25 })
      take('bones-crack', 4, 1.05, { at, rate: 0.6, gain: 0.6, pan, wet: 0.25 })
      rattle(at + 0.05, pan, 0.6, 1, 0.55)
      duck(0.4, 1, at)
    }, 0.4],
  ],
  css: [
    // O espírito mergulha na ossada, um clarão, e os ossos sobem e se encaixam.
    ['spirit-dive', 0, (at, pan) => {
      soul(at, pan, 0.5, 1.2, 1.1)
      noise({ at, color: 'pink', filter: 'bandpass', from: 300, to: 2200, q: 2, dur: 0.75, attack: 0.55, gain: 0.2, pan, wet: 0.6 })
    }],
    ['spirit-flash', 0, (at, pan) => {
      sample('doom', { at: at + 0.04, rate: 0.7, gain: 0.4, pan, wet: 0.5 })
      rattle(at + 0.05, pan, 0.9, 2.2, 0.6)
      wail(at + 1.1, pan - 0.4, 0.62, 0.7, 3)
      duck(0.6, 3, at)
    }],
    // Cada osso: a três quartos da queda, no chão; na subida, a mesma animação ao contrário, no fim, encaixado.
    ['bone-fall', 0.75, (at, pan, scene) => {
      if (scene.s === 0 && !lured(scene)) return
      clack(at, pan, 0.5, 0.75)
      if (Math.random() < 0.2) take('step-dirt', 6, 0.55, { at, rate: vary(0.7), gain: 0.12, pan, wet: 0.2 })
    }, 0.045],
    ['bone-fall', 0.97, (at, pan, scene) => scene.s === 0 && !lured(scene) && clack(at, pan, 0.4, 1), 0.05],
    ['bone-slide', 0, (at, pan) => earth(at, pan, 0.03, 0.8), 0.7],

    ['graveyard-flee', 0.01, (at, x) => {
      const pan = inside(x)
      take('wings-takeoff', 3, 1.7, { at, rate: vary(1), gain: 0.12, pan, wet: 0.35 })
      take('crow', 3, 1.2, { at: at + 0.12, rate: vary(0.95), gain: 0.12, pan, wet: 0.5 })
    }, 0.14],
    ['graveyard-ghost', 0.05, (at, x) => {
      const pan = inside(x)
      soul(at, pan, 0.14, 2.2, 0.9)
      take('moan-dead', 3, 3.2, { at: at + 0.3, rate: vary(1.35, 0.12), gain: 0.07, pan, wet: 0.9, dur: 2, attack: 0.4, fade: 1, muffle: 1500 })
    }, 0.6],
    ['graveyard-dawn', 0.02, (at, x, { s }) => {
      if (s === 4) return
      const pan = inside(x)
      earth(at, pan, 0.3, 0.42)
      sample('boom-rubble', { at, offset: 3.2, dur: 2.2, rate: 0.7, gain: 0.14, pan, wet: 0.35, attack: 0.1, fade: 1.4, muffle: 2000 })
      thump(at, 2, 0.2, pan, 0.4)
    }, 1.5],
    ['graveyard-hand', 0.08, (at, x) => {
      const pan = inside(x)
      earth(at, pan, 0.16, 0.75)
      ;[0.2, 0.28, 0.4].forEach((dt) => clack(at + dt, pan, 0.3, 1.1))
    }, 0.2],

    // Golpe: osso que trinca, e o corpo inteiro que chacoalha no lugar.
    ['dragon-hit', 0.2, (at, pan, scene) => {
      take('bones-crack', 4, 1.05, { at, rate: vary(0.7), gain: 0.9, pan, wet: 0.25 })
      take('thud', 3, 0.85, { at, rate: vary(1.4), gain: 0.22, pan, wet: 0.2, dur: 0.3 })
      rattle(at + 0.03, pan, 0.75, 1.1, 0.7)
      if (scene.s < 4) wail(at + 0.12, pan - 0.35, vary(0.85), 0.32, 1.2)
      duck(0.4, 1, at)
    }, 0.5],
    // Bote: ele se arma chacoalhando, corta o ar e fecha a mandíbula.
    ['dragon-attack', 0, (at, pan, scene) => {
      if (lured(scene)) return
      wail(at + 0.04, pan - 0.3, 0.7, 0.65, 2)
      rattle(at, pan, 0.6, 0.7, 0.8)
      swing(at + 0.12, 0.9, pan - 0.4, 0.28)
      take('bones-crack', 4, 1.05, { at: at + 0.27, rate: 0.55, gain: 1, pan: pan - 0.5, wet: 0.3 })
      soul(at + 0.2, pan - 0.5, 0.35, 1.6, 0.9)
      duck(0.5, 1.5, at)
    }, 1],
    ['dragon-lunge', 0.42, (at, pan, scene) => awake(scene) && rattle(at, pan - 0.4, 0.14, 0.5, 0.85)],

    // Derrota: o esqueleto perde quem o segurava e desaba de uma vez, com a queda de cada osso por cima.
    ['graveyard-freed', 0.04, (at, pan) => soul(at, inside(pan), 0.13, 4, 0.7), 0.8],
  ],
  react(scene, was, event) {
    // Na isca a ossada só estremece, e o espírito se queixa.
    if (event?.kind === 'hit' && lured(scene)) {
      rattle(0.02, 0.1, 0.7, 0.9, 0.7)
      wail(0.1, 0.25, 0.75, 0.22, 1.6)
    }
    if (scene.s !== 4 || was.s === 4) return
    wail(0.03, -0.2, 0.45, 0.6, 3.4)
    sample('bones-break', { at: 0.35, rate: 0.65, gain: 0.45, wet: 0.35, fade: 2 })
    rattle(0.5, 0, 1, 2.6, 0.55)
    take('thud', 3, 0.85, { at: 0.95, rate: 0.6, gain: 0.4, wet: 0.35, muffle: 2500 })
    soul(2.6, 0.2, 0.3, 4, 0.6)
    duck(0.6, 3)
  },
  loose: [
    // A noite: a coruja, o corvo enquanto não foge, a bandeira do castelo e o lampião de ferro.
    [9, (at, _, scene) => scene.s < 4 && take('owl-hoot', 4, 1.6, { at, rate: vary(0.95, 0.04), gain: 0.04, pan: -0.6, wet: 0.6, muffle: 2600 })],
    [6, (at, _, scene) => scene.s === 0 && take('crow', 3, 1.2, { at, rate: vary(0.9), gain: 0.04, pan: somewhere(), wet: 0.6, muffle: 2500 })],
    [7, (at) => take('cloth-flap', 5, 0.8, { at, rate: vary(0.9), gain: 0.012, pan: 0.5, wet: 0.6, muffle: 1500 })],
    [11, (at) => metal({ at, f0: vary(300), decay: 0.5, gain: 0.003, modes: 10, pan: -0.3, wet: 0.6 })],
    // A alma na isca geme baixo; de pé, os ossos rangem parados.
    [5, (at, _, scene) => (lured(scene) ? take('moan-dead', 3, 3.2, { at, rate: vary(0.8), gain: 0.06, pan: 0.2, wet: 0.9, attack: 0.6, fade: 1.2, muffle: 1000 }) : awake(scene) && take('growl-hollow', 4, 2.65, { at, rate: vary(0.5), gain: 0.06, pan: -0.35, wet: 0.6, attack: 0.3, fade: 0.9, muffle: 1800 }))],
  ],
}
export default score
