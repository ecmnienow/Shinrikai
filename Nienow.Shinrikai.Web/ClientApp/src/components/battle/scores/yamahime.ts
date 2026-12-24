import { duck, sample, take, thump } from '../../sound'
import { awake, lured, smack, swing, vary } from '../foley'
import type { Beat, Bed, Play, Scene, Score } from '../score'

// O vale de Shiratani num entardecer de outono: o riacho, as cigarras do fim do verão e o misosazai, e a moça que canta de
// boca fechada enquanto se penteia. Quando ela se revela a mata se cala, e o que há é a risada, que mata quem ri junto, e o
// cabelo que se arrasta e estala no ar. Calada pelo sakaki, vem o silêncio, e só depois os pássaros.

const drip = (at: number, pan: number, gain = 0.03, rate = 0.95) => take('drip-water', 7, 0.4, { at, rate: vary(rate, 0.25), gain, pan, wet: 0.4 })
const plop = (at: number, pan: number, gain = 0.09, rate = 1) => take('splash-small', 6, 0.8, { at, rate: vary(rate, 0.15), gain, pan, wet: 0.3 })
const dabble = (at: number, pan: number, gain = 0.04, rate = 1) => take('wade', 3, 1.1, { at, rate: vary(rate), gain, pan, wet: 0.25, attack: 0.1, fade: 0.4 })
/** A cabeleira comprida: seca no alto, encharcada na ponta, que arrasta. */
function mane(at: number, pan: number, gain = 0.12, dur = 1.2, rate = 0.85) {
  take('silk', 4, 0.8, { at, rate: vary(rate), gain, pan, wet: 0.2, attack: 0.08, fade: 0.3 })
  take('wet-cloth', 4, 1.75, { at: at + 0.05, rate: vary(rate), gain: gain * 0.9, pan, wet: 0.2, attack: 0.1, dur, fade: 0.4 })
}
/** Uma passada do pente de buxo. */
function comb(at: number, dur: number) {
  take('silk', 4, 0.8, { at, rate: vary(0.75), gain: 0.07, pan: -0.12, wet: 0.15, attack: 0.1, dur, fade: 0.4 })
  take('scales', 3, 2.6, { at: at + 0.05, rate: vary(1.85), gain: 0.024, pan: -0.12, wet: 0.15, attack: 0.2, dur, fade: 0.4 })
}
/** Folhagem que o vento ou o ramo sacode. */
const foliage = (at: number, pan: number, gain = 0.2, rate = 1) => take('leaves', 4, 1.35, { at, rate: vary(rate), gain, pan, wet: 0.25, attack: 0.02, fade: 0.4 })
/** A gargalhada dela, que a mata devolve de dois lados. */
function cackle(at: number, gain = 0.5, rate = 1, dur = 2.4) {
  sample('laugh-evil', { at, rate, gain, wet: 0.45, dur, fade: 0.6 })
  ;[[0.27, 0.75], [0.52, -0.8]].forEach(([dt, pan], k) => sample('laugh-evil', { at: at + dt, rate: rate * (0.985 - k * 0.02), gain: gain * (0.24 - k * 0.1), pan, wet: 0.9, dur, fade: 0.8, muffle: 1800 }))
}
const claw = (at: number, pan: number) => swing(at - 0.1, 0.3, pan, 0.09)

// Os relógios dos braços (yama/gestures.ts). Isca, dois ciclos de 18 s: penteia cantando; depois repara no aluno e ri.
const lap = (t: number, play: (at: number, scene: Scene) => void): Beat => [36, t, (at, _, scene) => lured(scene) && play(at, scene)]
const fight = (period: number, t: number, s: number, play: (at: number, scene: Scene) => void): Beat => [period, t, (at, _, scene) => awake(scene) && scene.s === s && play(at, scene)]

const score: Score = {
  files: ['bird-wren', 'brook', 'cicada-dusk', 'cloth-rip', 'cloth-whip', 'drip-water', 'gasp-woman', 'giggle-woman', 'hum-woman', 'laugh-evil', 'laugh-woman', 'leaves', 'monkey-screech', 'paper', 'roar-hiss', 'scales', 'scream-woman', 'sigh-woman', 'silk', 'spider-tap', 'splash', 'splash-small', 'squelch', 'step-dirt', 'stream', 'swoosh', 'thud', 'wade', 'wet-cloth', 'wind-gust', 'wind-ruin', 'wood-clap'],
  beds: (scene) => {
    const { s } = scene
    // O riacho nos pés dela e a cascatinha ao fundo.
    const water: Bed[] = [{ file: 'brook', gain: s === 4 ? 0.07 : 0.095, muffle: 6500 }, { file: 'stream', gain: 0.018, rate: 0.8, pan: -0.45, wet: 0.35, muffle: 2800 }]
    if (s === 4) return water
    if (lured(scene)) return [...water, { file: 'cicada-dusk', gain: 0.022, pan: 0.5, wet: 0.5, muffle: 5500 }]
    return [...water, { file: 'wind-ruin', gain: 0.018 + s * 0.008, rate: 0.85, wet: 0.2, muffle: 1600 }]
  },
  clock: [
    // Penteia: três passadas, cada uma mais longa, cantando de olhos fechados; joga a mecha e prende o pente no cabelo.
    ...[0.6, 1.3].map((t) => lap(t, (at) => [0, 0.09, 0.17, 0.26].forEach((dt) => take('spider-tap', 10, 0.3, { at: at + dt, rate: vary(1.1), gain: 0.03, pan: 0.2, wet: 0.2, muffle: 2200 })))),
    lap(3, (at) => sample('hum-woman', { at, rate: 0.98, gain: 0.16, wet: 0.6, attack: 0.25, dur: 5, fade: 0.6, muffle: 5000 })),
    lap(8, (at) => sample('hum-woman', { at, offset: 5, rate: 0.98, gain: 0.14, wet: 0.6, attack: 0.25, dur: 2.2, fade: 0.9, muffle: 5000 })),
    lap(3.25, (at) => comb(at, 1)),
    lap(5.95, (at) => comb(at, 1)),
    lap(8.5, (at) => comb(at, 1.1)),
    lap(10.55, (at) => mane(at, -0.15, 0.07, 0.6, 1.2)),
    lap(13.3, (at) => take('wood-clap', 4, 0.35, { at, rate: 2.4, gain: 0.035, pan: -0.05, wet: 0.25 })),
    lap(15.2, (at) => mane(at, -0.1, 0.05, 1.1, 1.05)),
    lap(15.65, (at) => take('cloth-whip', 2, 0.85, { at, rate: 0.75, gain: 0.05, pan: 0.2, wet: 0.25, muffle: 2800 })),
    // Repara no aluno, ri por trás da mão e pede segredo.
    lap(22, (at) => take('giggle-woman', 4, 0.85, { at, rate: 1, gain: 0.13, wet: 0.45 })),
    lap(23, (at) => take('laugh-woman', 3, 1.55, { at, rate: 0.98, gain: 0.14, wet: 0.45, dur: 1.4, fade: 0.4 })),
    lap(28.3, (at) => take('sigh-woman', 4, 1.15, { at, rate: 1, gain: 0.05, wet: 0.35 })),
    lap(34.45, (at) => take('wood-clap', 4, 0.35, { at, rate: 2.2, gain: 0.03, pan: -0.05, wet: 0.25 })),

    // Desperta, ela rege o cabelo; ferida, ri por trás da mão; em fúria, arranha o ar; no fim, lambe os dedos.
    fight(10, 1.5, 0, (at) => mane(at, 0.1, 0.13, 1.2, 0.8)),
    fight(10, 2.5, 0, (at) => take('cloth-whip', 2, 0.85, { at, rate: 0.85, gain: 0.14, pan: -0.1, wet: 0.3 })),
    fight(11, 3.6, 0, (at) => mane(at, 0.35, 0.1, 1.4, 0.9)),
    fight(8, 1.15, 1, (at) => cackle(at, 0.17, vary(0.98, 0.03), 2.5)),
    ...[1.6, 6.05].map((t) => fight(9, t, 2, (at) => claw(at, -0.35))),
    fight(7.4, 2.5, 2, (at) => claw(at, 0.25)),
    fight(10, 1.9, 3, (at, { censored }) => !censored && [0, 0.7].forEach((dt) => take('squelch', 6, 0.8, { at: at + dt, rate: vary(1.3), gain: 0.05, wet: 0.2, dur: 0.5, fade: 0.25 }))),
    fight(10, 5, 3, (at) => take('sigh-woman', 4, 1.15, { at, rate: 0.85, gain: 0.15, wet: 0.35 })),
  ],
  css: [
    // Revelação: a água estoura nos pés, o cabelo se ergue do riacho, a corça e o macaco fogem e ela gargalha.
    ['yama-chill', 0, (at) => {
      sample('splash', { at, rate: 0.9, gain: 0.42, pan: -0.1, wet: 0.35 })
      thump(at, 1.6, 0.35, 0, 0.3)
      mane(at + 0.2, 0.2, 0.4, 1.7, 0.65)
      swing(at + 0.35, 0.9, 0.2, 0.25)
      cackle(at + 0.35, 0.62, 0.94)
      cackle(at + 1.7, 0.4, 0.86)
      duck(0.4, 2, at)
    }],
    ['shiratani-spring', 0.02, (at, pan) => take('monkey-screech', 3, 0.75, { at, rate: 1.1, gain: 0.14, pan, wet: 0.5 })],
    ['shiratani-spring', 0.55, (at, pan) => foliage(at, pan, 0.14, 1.1)],
    ...[0.02, 0.42, 0.79].map((when): [string, number, Play] => ['shiratani-bound', when, (at, pan) => {
      ;[0, 0.07].forEach((dt) => take('step-dirt', 6, 0.55, { at: at + dt, rate: 1.1, gain: 0.13, pan, wet: 0.35, dur: 0.3 }))
      foliage(at, pan, 0.07, 1.2)
    }]),

    // Golpe: o ramo de sakaki entra, bate duas vezes diante dela com o papel tremendo e sai.
    ['yama-bough', 0.02, (at) => {
      foliage(at, -0.6, 0.2, 1.1)
      swing(at + 0.05, 0.5, -0.5, 0.18)
    }],
    ['yama-flash', 0, (at) => {
      foliage(at - 0.03, -0.1, 0.55, 1.25)
      take('paper', 4, 0.75, { at, rate: vary(1.2), gain: 0.3, pan: -0.2, wet: 0.25, dur: 0.4, fade: 0.2 })
      smack(at, 0.45, 0)
      take('gasp-woman', 4, 0.7, { at: at + 0.05, rate: vary(0.95), gain: 0.34, wet: 0.4 })
      duck(0.3, 0.7, at)
    }],
    ['yama-bough', 0.72, (at) => foliage(at, -0.5, 0.14, 0.9)],
    ['shiratani-gust', 0.12, (at) => {
      take('wind-gust', 4, 2.5, { at, rate: 1.1, gain: 0.1, wet: 0.3, attack: 0.15, dur: 1.4, fade: 0.8, muffle: 3500 })
      ;[-0.7, 0.7].forEach((pan) => foliage(at + 0.05, pan, 0.07, 0.8))
    }, 1],

    // Perde uma faixa: a rajada de folhas mortas arranca fios do cabelo; a saia larga duas frondes no riacho.
    ['yama-gust', 0.1, (at) => {
      take('wind-gust', 4, 2.5, { at, rate: 0.8, gain: 0.42, wet: 0.35, attack: 0.1, fade: 1 })
      ;[-0.5, 0.1, 0.6].forEach((pan, k) => foliage(at + k * 0.12, pan, 0.26, 0.9))
      take('scream-woman', 3, 1.55, { at: at + 0.1, rate: 0.84, gain: 0.32, wet: 0.5, dur: 1, fade: 0.5 })
      duck(0.35, 1.4, at)
    }, 1],
    ['yama-shed', 0.29, (at, pan) => foliage(at, pan, 0.08, 1.4)],
    ['yama-mote', 0, (at) => take('giggle-woman', 4, 0.85, { at: at + 0.9, rate: 0.9, gain: 0.12, wet: 0.5 }), 1.5],

    // Derrota: as folhas de sakaki pousam na água e um anel de silêncio se fecha nela.
    ['yama-hush', 0, (at) => duck(0.85, 5, at + 0.4), 1],
    ['yama-fall', 0.78, (at, pan) => drip(at, pan, 0.05, 1.3), 0.08],
  ],
  react(scene, was, event) {
    if (event?.kind === 'attack') {
      if (lured(scene)) {
        // Ainda disfarçada: ri por trás da mão enquanto uma mecha rasteja pela água até o aluno.
        take('laugh-woman', 3, 1.55, { at: 0.12, rate: 0.96, gain: 0.3, wet: 0.5 })
        mane(0.1, 0.1, 0.16, 0.9, 0.7)
        dabble(0.45, -0.4, 0.14, 0.8)
        mane(1.75, -0.4, 0.13, 0.8, 0.75)
      } else if (awake(scene)) {
        // Três mechas disparam por cima da cabeça, bebem e voltam arrastando.
        cackle(0.05, 0.6, 1.02, 2)
        ;[0.1, 0.17, 0.24].forEach((at, k) => {
          swing(at, 0.45, -0.1 - k * 0.2, 0.2)
          take('cloth-whip', 2, 0.85, { at: at + 0.28, rate: vary(0.95), gain: 0.35, pan: -0.75 + k * 0.1, wet: 0.2 })
        })
        take('roar-hiss', 2, 1.1, { at: 0.08, rate: 0.9, gain: 0.25, wet: 0.35 })
        ;[0.5, 0.72, 0.94].forEach((at) => take('squelch', 6, 0.8, { at, rate: vary(0.75), gain: 0.16, pan: -0.7, wet: 0.2, dur: 0.35 }))
        mane(1.25, -0.4, 0.26, 1, 0.7)
        duck(0.45, 1.6)
      }
    }
    // De volta ao disfarce, o cabelo deita outra vez na água.
    if (lured(scene) && !lured(was)) {
      mane(0.5, 0.3, 0.22, 1.5, 0.7)
      dabble(1.1, 0.4, 0.12, 0.7)
    }
    if (scene.s <= was.s) return
    if (scene.s === 4) {
      take('sigh-woman', 4, 1.15, { at: 0.5, rate: 0.78, gain: 0.3, wet: 0.55 })
      mane(0.4, 0.3, 0.3, 1.8, 0.6)
      sample('splash', { at: 1.1, rate: 0.75, gain: 0.14, pan: 0.45, wet: 0.45, muffle: 3000 })
      return
    }
    // A um quarto, o ramo corta duas mechas, que caem no riacho.
    if (scene.s === 3) {
      ;[0.02, 0.1].forEach((at) => take('cloth-rip', 3, 1.5, { at, rate: 1.7, gain: 0.25, pan: 0.05, wet: 0.2, dur: 0.3, fade: 0.1 }))
      ;[1.1, 1.22].forEach((at, k) => {
        plop(at, k ? 0.3 : -0.2, 0.2, 0.75)
        take('wet-cloth', 4, 1.75, { at, rate: 0.9, gain: 0.2, pan: k ? 0.3 : -0.2, wet: 0.25, dur: 0.8, fade: 0.3 })
      })
    }
  },
  loose: [
    [2.2, (at, _, { s }) => drip(at, Math.random() * 1.6 - 0.8, s === 4 ? 0.018 : 0.026)],
    [5, (at) => dabble(at, -0.1, 0.025, 1.1)],
    [7, (at, _, scene) => (lured(scene) || scene.s === 4) && take('bird-wren', 4, 2.1, { at, rate: vary(0.97), gain: 0.05, pan: Math.random() * 1.4 - 0.7, wet: 0.55 })],
    [9, (at, _, scene) => lured(scene) && foliage(at, Math.random() < 0.5 ? -0.8 : 0.8, 0.02, 0.8)],
    [3, (at, _, scene) => awake(scene) && mane(at, 0.1 + Math.random() * 0.4, 0.055, 1.3, 0.75)],
  ],
}
export default score
