import { duck, sample, take } from '../../sound'
import { awake, fall, lured, smack, swing, vary } from '../foley'
import type { Beat, Cue, Scene, Score } from '../score'

// O tanuki-bayashi do Shōjō-ji em noite de lua: a banda batuca na pança (ponpoko), o monge responde no shamisen e os grilos do
// outono enchem o jardim. Na isca, a chaleira do Bunbuku ferve no meio da festa; depois, o batuque dele manda, no compasso
// da animação, e a banda vai fugindo a cada faixa.
const AMPLITUDE = [1, 0.8, 0.62, 0.45, 0]

// O monge, numa nota por batida da palheta (0,45 s), em modo miyako-bushi: trecho de shamisen.ogg (1 ré, 2 mi bemol, 4 sol,
// 5 lá), ou -1, a pausa.
const TUNE = [5, -1, 5, 4, 2, -1, 1, -1, 1, 2, 4, -1, 5, -1, -1, -1, 4, -1, 2, 1, -1, 1, 2, -1, 4, 5, 4, 2, 1, -1, -1, -1]
let beat = 0

// Quando ele sai da nuvem (relógio da página, em s): até lá as animações do corpo já correm, mas invisíveis.
let born = 0
const here = (at: number, scene: Scene) => awake(scene) && performance.now() / 1000 + at > born

/** Ferro da chaleira: trechos 0 e 1 soam; 2 e 3 são secos, de tampa que bate. */
const iron = (at: number, pan: number, gain: number, rate = 1, dry = true) =>
  sample('iron-lid', { at, offset: ((dry ? 2 : 0) + Math.floor(Math.random() * 2)) * 1.1, dur: dry ? 0.3 : 1.05, rate: vary(rate, 0.05), gain, pan, wet: 0.2, fade: dry ? 0.1 : 0.5 })

// Passeio (PERIOD, em BakeDanuki.tsx): cinco passos de 0,55 s, dois pés em cada um; parado, toca a pança e vira num pulinho.
const HALF = 5.65
const STEPS = [0, 1].flatMap((back) => [...Array.from({ length: 10 }, (_, k) => 0.11 + k * 0.275), HALF - 0.02].map((w, k): Beat => [HALF * 2, back * HALF + w, (at, _, scene) => {
  if (!here(at, scene) || scene.s === 3) return
  take('step-dirt', 6, 0.55, { at, rate: vary(0.95), gain: k === 10 ? 0.12 : 0.08, pan: back ? -0.25 + k * 0.025 : -k * 0.025, wet: 0.1, muffle: 4000 })
}]))

const score: Score = {
  files: ['bell-rin', 'belly-poko', 'belly-pon', 'boil', 'chant-monk', 'cricket-lone', 'crickets', 'doom', 'drip', 'fire', 'grunt-man', 'gust', 'iron-lid', 'laugh-deep', 'paper', 'pour', 'shamisen', 'shout-man', 'steam', 'steam-puff', 'step-dirt', 'step-wood', 'swoosh', 'taiko', 'thud', 'wood-clap'],
  beds: (scene) => [
    { file: 'crickets', gain: 0.022, pan: -0.3 },
    { file: 'cricket-lone', gain: 0.03, pan: 0.35 },
    ...(lured(scene) ? [{ file: 'boil', gain: 0.03, rate: 1.1, muffle: 2600 }, { file: 'fire', gain: 0.05, muffle: 4500 }] as const : []),
    ...(scene.s === 4 ? [{ file: 'chant-monk', gain: 0.022, rate: 0.95, pan: 0.6, wet: 0.35, muffle: 1800 }] as const : []),
  ],
  clock: STEPS,
  css: [
    // A banda: cada tanuki tem a sua altura (pelo lugar no quadro) e entra 0,23 s depois do vizinho; os da ponta soam "pon",
    // os do meio, o "poko" seco.
    ['shojo-drum', 0.45, (at, pan) => {
      const small = Math.abs(pan) < 0.6
      take(small ? 'belly-poko' : 'belly-pon', 4, small ? 0.6 : 1.4, { at, dur: 0.6, rate: vary(1.35 + pan * 0.2, 0.03), gain: small ? 0.075 : 0.06, pan, wet: 0.3, fade: 0.3, muffle: 5000 })
    }, 0.05],
    ['shojo-strum', 0.5, (at, pan) => {
      const note = TUNE[beat++ % TUNE.length]
      if (note < 0) return
      sample('shamisen', { at, offset: note * 1.4, dur: 0.8, rate: vary(1, 0.004), gain: 0.085, pan, wet: 0.3, fade: 0.6 })
      take('wood-clap', 4, 0.35, { at, dur: 0.08, rate: 1.7, gain: 0.025, pan, wet: 0.2, fade: 0.04 })
    }],

    // Isca: a tampa bate com a fervura; no golpe o ferro tine, no ataque ela pula com um jato de vapor.
    ...[0.78, 0.86].map((p): Cue => ['bake-rattle', p, (at, pan, scene) => lured(scene) && iron(at, pan, 0.1, 1.7)]),
    ['bake-steam', 0.05, (at, pan, scene) => lured(scene) && sample('steam', { at, offset: 1 + Math.random(), dur: 1.4, rate: 1.4, gain: 0.02, pan, wet: 0.1, attack: 0.3, fade: 0.9 }), 1.8],
    ['bake-clang', 0.18, (at, pan) => iron(at, pan, 0.36, 0.8, false)],
    ['bake-clang', 0.45, (at, pan) => iron(at, pan, 0.14, 1.2)],
    ['bake-gush', 0.03, (at, pan) => take('steam-puff', 3, 0.95, { at, rate: vary(1.1), gain: 0.24, pan, wet: 0.2, fade: 0.4 }), 0.5],
    ['bake-lid-hop', 0.6, (at, pan) => iron(at, pan, 0.32, 1.1, false)],
    ['bake-lid-hop', 0.97, (at, pan) => iron(at, pan, 0.14, 1.4)],

    // Ela acorda: sacode, salta do fogo criando perna e cauda, pousa e some na nuvem, com o doro-doro do teatro crescendo.
    ...[0.05, 0.11, 0.17, 0.23, 0.29].map((p): Cue => ['bake-kettle-run', p, (at, pan) => iron(at, pan, 0.22, 1.25)]),
    ['bake-kettle-run', 0.35, (at, pan) => {
      swing(at, 0.3, pan, 0.22)
      for (let k = 0; k < 9; k++) take('taiko', 4, 1.7, { at: at + 0.1 + k * 0.085, dur: 0.5, rate: vary(1.2, 0.05), gain: 0.05 + k * 0.018, pan, wet: 0.35, fade: 0.3, muffle: 1600 })
    }],
    ['bake-sprout', 0.1, (at, pan) => take('belly-poko', 4, 0.6, { at, rate: 2.1, gain: 0.2, pan, wet: 0.2 }), 0.3],
    ['bake-kettle-run', 0.74, (at, pan) => {
      iron(at, pan, 0.42, 0.7, false)
      fall(at, 0.45, pan)
    }],
    ['bake-poof', 0.02, (at, pan, { s }) => {
      sample('gust', { at, dur: 1.2, rate: 1.25, gain: 0.34, pan, wet: 0.3, attack: 0.04, fade: 0.9 })
      if (s < 4) take('taiko', 4, 1.7, { at, rate: 0.85, gain: 0.4, pan, wet: 0.35 })
    }, 1],
    ['bake-gone', 0.4, (at, pan) => sample('steam', { at, offset: 1, dur: 0.9, rate: 1.5, gain: 0.07, pan, wet: 0.2, attack: 0.05, fade: 0.7 }), 1],
    ['bake-arrive', 0.86, (at, pan, scene) => {
      if (lured(scene)) return
      ;[0, 0.12].forEach((dt) => take('step-dirt', 6, 0.55, { at: at + dt, rate: 0.85, gain: 0.16, pan, wet: 0.15 }))
      sample('laugh-deep', { at: at + 0.15, dur: 1.2, rate: 1.42, gain: 0.26, pan, wet: 0.25, fade: 0.4 })
    }],

    // O batuque: a pata cai na pança, que afunda, no 45% de cada volta; a garrafa de saquê balança e chapinha na outra mão.
    ['bake-thump', 0.46, (at, pan, scene) => {
      if (!here(at, scene)) return
      take('belly-pon', 4, 1.4, { at, rate: vary(1.02 - scene.s * 0.05, 0.025), gain: 0.34 * AMPLITUDE[scene.s], pan, wet: 0.25 })
      take('belly-poko', 4, 0.6, { at, rate: 0.9, gain: 0.13 * AMPLITUDE[scene.s], pan, wet: 0.15 })
    }],
    ['bake-sway', 0.5, (at, pan, scene) => here(at, scene) && sample('pour', { at, offset: 0.4 + Math.random() * 2, dur: 0.35, rate: 0.8, gain: 0.07, pan, wet: 0.15, attack: 0.05, fade: 0.2, muffle: 1500 })],
    ['bake-drip', 0.95, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(0.9), gain: 0.05, pan, wet: 0.15 }), 1.2],

    // Ataque: o avanço com o grito, o inchaço que estoura num batuque enorme, e a banda pula junto.
    ['dragon-attack', 0.05, (at, pan) => {
      sample('shout-man', { at, dur: 0.6, rate: 1.12, gain: 0.32, pan, wet: 0.3 })
      swing(at + 0.05, 0.7, pan, 0.26)
    }],
    ['bake-swell', 0.42, (at, pan) => {
      take('belly-pon', 4, 1.4, { at, rate: 0.6, gain: 0.75, pan, wet: 0.35 })
      take('taiko', 4, 1.7, { at, rate: 0.8, gain: 0.5, pan, wet: 0.35 })
      sample('doom', { at, rate: 0.8, gain: 0.3, pan, wet: 0.35 })
      duck(0.6, 1.2, at)
    }],
    ['bake-swell', 0.72, (at, pan) => take('belly-poko', 4, 0.6, { at, rate: 0.65, gain: 0.3, pan, wet: 0.2 })],
    ['shojo-jump', 0.88, (at, pan) => take('belly-poko', 4, 0.6, { at: at + Math.random() * 0.06, rate: vary(1.4, 0.12), gain: 0.24, pan, wet: 0.3 }), 0.01],

    // Derrota: a última batida ressoa como a do chefe do Shōjō-ji, a transformação vira fumaça e ele tomba de costas; a garrafa
    // rola, a folha pousa e o monge larga o shamisen e toca o sininho do altar.
    ['bake-last-beat', 0.17, (at, pan) => {
      sample('belly-pon', { at, offset: 4.2, dur: 2.8, rate: 0.5, gain: 1, pan, wet: 0.5, fade: 1.5 })
      take('taiko', 4, 1.7, { at, rate: 0.66, gain: 0.6, pan, wet: 0.5 })
      sample('doom', { at, rate: 0.6, gain: 0.45, pan, wet: 0.5 })
      duck(0.8, 3, at)
    }],
    ['bake-last-pon', 0.3, (at, pan) => take('belly-pon', 4, 1.4, { at: at + 0.35, rate: 0.55, gain: 0.2, pan: pan - 0.3, wet: 0.8, muffle: 1200 }), 0.05],
    ['bake-topple', 0.8, (at, pan) => fall(at, 1, pan)],
    ['bake-flop', 0.86, (at, pan) => take('belly-poko', 4, 0.6, { at, rate: 0.6, gain: 0.3, pan, wet: 0.2 })],
    ...[[0.18, 0.2], [0.34, 0.16], [0.52, 0.12], [0.72, 0.08], [0.95, 0.05]].map(([p, gain]): Cue => ['bake-roll', p, (at, pan) => take('step-wood', 6, 0.5, { at, dur: 0.15, rate: vary(1.6), gain, pan, wet: 0.2, fade: 0.08 }), 0.05]),
    ['bake-leaf-fall', 0.97, (at, pan) => take('paper', 4, 0.75, { at, dur: 0.3, rate: 1.3, gain: 0.04, pan, wet: 0.2, fade: 0.15 })],
    ['barrow-in', 0.05, (at) => sample('bell-rin', { at, gain: 0.16, pan: 0.6, wet: 0.5, fade: 2 })],
  ],
  react(scene, was, event) {
    if (lured(was) && !lured(scene)) born = performance.now() / 1000 + 1.75
    if (event?.kind === 'hit' && !lured(was) && scene.s < 4) {
      smack(0.02, 0.6)
      take('belly-pon', 4, 1.4, { at: 0.03, rate: 1.2, gain: 0.4, wet: 0.2 })
      take('grunt-man', 5, 0.65, { at: 0.08, rate: vary(1.12), gain: 0.3, wet: 0.2 })
      take('belly-poko', 4, 0.6, { at: 0.2, rate: 0.7, gain: 0.14, wet: 0.2 })
      duck(0.3, 0.6)
    }
    // A cada faixa um tanuki da banda larga o batuque e foge pelo mato.
    if (scene.s > was.s && scene.s < 4) [0.5, 0.6, 0.71, 0.83, 0.96, 1.1].forEach((at, k) => take('step-dirt', 6, 0.55, { at, rate: vary(1.35), gain: 0.12 - k * 0.017, pan: (scene.s === 2 ? 0.45 : -0.6) + (scene.s === 2 ? 0.08 : -0.06) * k, wet: 0.25, muffle: 3500 }))
  },
}
export default score
