import { crackle, duck, metal, noise, sample, take, thump } from '../../sound'
import { awake, fall, lightning, lured, mass, smack, swing, vary } from '../foley'
import type { Score } from '../score'

// O nobe-okuri na chuva: antes do kasha, só o canto do monge, os pratos do acólito e o gato ronronando no caixão, e os
// relâmpagos da nuvem são mudos. O primeiro golpe traz o raio, e dali em diante o fogo dele e o vento crescem com ele.
const FIRE = [1, 0.8, 0.55, 0.3, 0]

/** A voz do gato-monstro: a briga de gatos bem mais grave, com o peito roncando por baixo. */
function yowl(at: number, pan: number, rate = 0.55, gain = 0.5) {
  take('cat-yowl', 3, 2.5, { at, rate: vary(rate), gain, pan, wet: 0.35, fade: 0.5 })
  sample('cat-growl', { at, offset: Math.random() * 2, dur: 1.6, rate: rate * 0.8, gain: gain * 0.5, pan, wet: 0.3, attack: 0.1, fade: 0.7 })
  mass(at, 1.3, gain, pan)
}
const flare = (at: number, pan: number, gain = 0.25, rate = 0.7) => take('fire-whoosh', 3, 1, { at, rate: vary(rate), gain, pan, wet: 0.25 })

// Passeio (PERIOD, em Kasha.tsx): anda 3,15 s com uma pata no chão a cada quarto de passo, para, se agacha e vira.
const HALF = 6.2
const PAWS = [0, HALF].flatMap((from) => Array.from({ length: 11 }, (_, k) => from + (k + 1) * 0.2625))

const score: Score = {
  files: ['beads', 'bell-temple', 'cat-growl', 'cat-hiss', 'cat-yowl', 'chant-monk', 'cloth-flap', 'coins', 'crow', 'fire', 'fire-burst', 'fire-whoosh', 'rain-heavy', 'shout-man', 'steam', 'step-wet', 'stone-break', 'swoosh', 'thud', 'thunder-crack', 'thunder-roll', 'wind-howl', 'wood-crack'],
  beds: (scene) => {
    const { s } = scene
    if (s === 4) return [{ file: 'rain-heavy', gain: 0.02, muffle: 2500 }]
    if (lured(scene)) return [{ file: 'rain-heavy', gain: 0.1, muffle: 6000 }, { file: 'chant-monk', gain: 0.05, rate: 0.9, pan: 0.25, wet: 0.3, muffle: 2200 }]
    return [
      { file: 'rain-heavy', gain: 0.13 },
      { file: 'wind-howl', gain: 0.04 + s * 0.012, rate: 0.85, muffle: 2500 },
      { file: 'fire', gain: 0.11 * FIRE[s], rate: 0.8, muffle: 5000 },
      { file: 'chant-monk', gain: 0.03, rate: 0.9, pan: 0.6, wet: 0.4, muffle: 1800 },
    ]
  },
  clock: PAWS.map((t) => [HALF * 2, t, (at, _, scene) => awake(scene) && scene.s < 3 && take('step-wet', 6, 0.45, { at, rate: vary(0.75), gain: 0.09, pan: 0.05, wet: 0.15 })]),
  css: [
    // Isca: os pratos (hachi) que o acólito encosta de leve, volta sim, volta não.
    ['nobe-clash', 0.5, (at, pan) => metal({ at, f0: 620, decay: 0.9, gain: 0.006, modes: 12, damp: 0.25, hard: 0.002, pan, wet: 0.4 }), 2],

    // O raio no caixão, o salto do gato e o kasha crescendo no fogo; o roxo do rugido usa o mesmo relâmpago, mais longe.
    ['nobe-strike', 0.33, (at, pan, { hp, max }) => lightning(at, hp / max > 0.8 ? 0 : 0.45, pan), 0.8],
    ['nobe-leap', 0.05, (at, pan) => take('cat-yowl', 3, 2.5, { at, rate: 0.95, gain: 0.3, pan, wet: 0.3, dur: 1 })],
    ['kasha-arrive', 0.25, (at) => {
      sample('fire-burst', { at, rate: 0.7, gain: 0.45, wet: 0.3, fade: 2 })
      yowl(at + 0.7, 0)
    }],
    ['nobe-topple', 0.78, (at, pan) => {
      take('wood-crack', 3, 0.8, { at, rate: 0.8, gain: 0.2, pan, wet: 0.2 })
      take('cloth-flap', 5, 0.8, { at: at - 0.3, rate: 0.8, gain: 0.15, pan, wet: 0.2 })
    }, 0.5],
    ['nobe-coin', 0.95, (at, pan) => take('coins', 6, 0.85, { at, rate: vary(1.1), gain: 0.1, pan, wet: 0.2 }), 0.07],
    ['nobe-crow', 0.12, (at, pan) => take('crow', 3, 1.2, { at, rate: vary(0.95), gain: 0.09, pan, wet: 0.45 }), 1.1],

    // Golpe: o "katsu!" do monge com as contas do juzu, ou o mantra; as contas acertam 0,3 s depois.
    ['nobe-katsu', 0, (at, pan) => sample('shout-man', { at, dur: 0.36, rate: 0.85, gain: 0.35, pan, wet: 0.45 }), 0.5],
    ['nobe-mantra', 0, (at, pan) => sample('chant-monk', { at, offset: Math.random() * 6, dur: 1.4, rate: 0.95, gain: 0.3, pan, wet: 0.5, attack: 0.1, fade: 0.6 }), 0.9],
    ['kasha-whip', 0, (at, pan) => swing(at + 0.1, 0.3, pan, 0.12)],
    ['kasha-spark', 0, (at, pan) => {
      smack(at, 0.8, pan)
      take('beads', 3, 0.8, { at, rate: vary(1), gain: 0.22, pan, wet: 0.2 })
      take('cat-yowl', 3, 2.5, { at: at + 0.06, rate: vary(0.75), gain: 0.38, pan, wet: 0.3, dur: 1.1, fade: 0.4 })
      sample('steam', { at: at + 0.05, offset: 1, dur: 0.7, rate: 1.3, gain: 0.08, pan, wet: 0.2, fade: 0.5 })
      duck(0.4, 0.8, at)
    }],

    // Rugido: a roda de fogo girando atrás dele.
    ['kasha-cry', 0, (at, pan) => yowl(at, pan, 0.5, 0.6)],
    ['kasha-wheel', 0.05, (at, pan) => {
      sample('fire-burst', { at, dur: 1.5, rate: 0.85, gain: 0.35, pan, wet: 0.3, fade: 0.9 })
      ;[0.1, 0.38, 0.62].forEach((dt, k) => flare(at + dt, pan, 0.2, 0.6 + k * 0.08))
      duck(0.4, 1.2, at)
    }],
    // Bote: arma, corta o ar, rasga e cai na lama, arrastando as garras.
    ['kasha-pounce', 0, (at, pan) => take('cat-hiss', 2, 1.5, { at, rate: vary(0.6), gain: 0.4, pan, wet: 0.25, dur: 0.9 })],
    ['kasha-swipe', 0.36, (at, pan) => {
      swing(at, 0.7, pan - 0.1, 0.3)
      flare(at, pan, 0.2)
    }],
    ['kasha-slash', 0.5, (at, pan) => {
      noise({ at, color: 'white', filter: 'bandpass', from: 5200, to: 1800, q: 1.4, dur: 0.16, gain: 0.12, pan, wet: 0.25 })
      yowl(at, pan, 0.65, 0.4)
      fall(at + 0.05, 0.6, pan)
      take('step-wet', 6, 0.45, { at: at + 0.05, rate: 0.6, gain: 0.3, pan, wet: 0.2 })
    }],
    ['kasha-scrape', 0.1, (at, pan) => noise({ at, color: 'pink', filter: 'bandpass', from: 700, to: 260, q: 1.6, dur: 0.5, attack: 0.05, gain: 0.16, pan, wet: 0.15 }), 0.5],

    // O fogo pinga, chia na chuva e encolhe com um clarão a cada faixa.
    ['kasha-drip', 0.85, (at, pan, { s }) => s < 4 && crackle({ at, dur: 0.12, rate: 60, gain: 0.05 * FIRE[s], pan, from: 3200 }), 0.35],
    ['kasha-splash', 0.74, (at, pan, { s }) => s < 4 && sample('steam', { at, offset: 1 + Math.random(), dur: 0.35, rate: 1.7, gain: 0.018, pan, wet: 0.1, attack: 0.04, fade: 0.25 }), 0.7],
    ['kasha-falter', 0.1, (at, pan) => {
      flare(at, pan, 0.3, 0.55)
      sample('steam', { at: at + 0.35, offset: 0.8, dur: 1.4, rate: 0.95, gain: 0.12, pan, wet: 0.3, attack: 0.1, fade: 1.1 })
    }, 1],
    // Fraco (25%), o fôlego arfado.
    ['kasha-heave', 0, (at, pan) => sample('cat-growl', { at, offset: 1.5 + Math.random() * 2, dur: 0.8, rate: 0.42, gain: 0.11, pan, wet: 0.2, attack: 0.25, fade: 0.4, muffle: 1600 })],

    // Derrota: tomba, as almas de fogo o deixam, o kesa cai sobre ele e o sino do templo toca.
    ['kasha-kesa', 0.55, (at, pan) => take('cloth-flap', 5, 0.8, { at, rate: 0.65, gain: 0.25, pan, wet: 0.3 })],
    ['kasha-depart', 0.05, (at, pan) => sample('fire-whoosh', { at, rate: 0.4, gain: 0.05, pan, wet: 0.7, attack: 0.3, muffle: 1600 }), 1.2],
    ['nobe-toll', 0, (at) => sample('bell-temple', { at, gain: 0.22, pan: -0.15, wet: 0.5, fade: 4 }), 3],
  ],
  react(scene, was) {
    if (scene.s <= was.s) return
    if (scene.s === 4) {
      take('cat-yowl', 3, 2.5, { rate: 0.42, gain: 0.45, wet: 0.4, fade: 1 })
      fall(0.7, 1.1)
      sample('steam', { at: 0.8, dur: 3.5, rate: 0.8, gain: 0.16, wet: 0.35, attack: 0.1, fade: 2.8 })
      return
    }
    // A cada faixa a tempestade leva mais do cenário: o cedro, o papel do shōji, as telhas.
    if (lured(was)) return
    lightning(0.1, 0.2, -0.6)
    take('wood-crack', 3, 0.8, { at: 0.35, rate: 0.55, gain: 0.35, pan: -0.6, wet: 0.35 })
    thump(0.9, 2, 0.35, -0.6, 0.4)
    take('stone-break', 3, 1.3, { at: 1.2, rate: 1.15, gain: 0.16, pan: 0.6, wet: 0.35 })
  },
  loose: [
    // O gato no caixão ronrona e o kasha rosna; longe, a tempestade só rola depois que ele desce.
    [4, (at, _, scene) => lured(scene) && sample('cat-growl', { at, offset: Math.random() * 3, dur: 1.8, rate: 0.8, gain: 0.035, pan: 0.65, attack: 0.5, fade: 0.8 })],
    [4, (at, _, scene) => awake(scene) && sample('cat-growl', { at, offset: Math.random() * 2, dur: 2, rate: 0.5, gain: 0.085, wet: 0.25, attack: 0.4, fade: 0.9 })],
    [11, (at, _, scene) => awake(scene) && lightning(at, 1, Math.random() * 1.6 - 0.8)],
    [3.5, (at, _, scene) => scene.s < 4 && take('wood-crack', 3, 0.8, { at, rate: vary(1.5, 0.2), gain: 0.02, pan: -0.7, wet: 0.2, muffle: 2200 })],
  ],
}
export default score
