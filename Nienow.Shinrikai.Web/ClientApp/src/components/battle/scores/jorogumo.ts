import { duck, noise, sample, take, thump } from '../../sound'
import { awake, fall, lured, mass, smack, swing, vary } from '../foley'
import type { Beat, Bed, Cue, Scene, Score } from '../score'

// A cachoeira de Jōren numa noite de fim de setembro: na isca, a queda, os grilos, a seda do kimono e os fios que ela
// dedilha como cordas de biwa. Revelada, são as oito patas tamborilando na pedra, os fios que esticam e estalam e a voz
// que sai da névoa. Derrotada, as patas se encolhem, e amanhece com o canto do misosazai.

// O golpe da vez, pelo id do evento (HITS, em joro/Strikes.tsx): o quarto solta cacos do rosto.
const porcelain = (scene: Scene) => !lured(scene) && (scene.event?.id ?? 0) % 4 === 3

const silk = (at: number, pan: number, gain = 0.06, rate = 1) => take('silk', 4, 0.8, { at, rate: vary(rate), gain, pan, wet: 0.15, attack: 0.04, fade: 0.25 })
/** Fio dedilhado: a corda grave e áspera da biwa. */
const pluck = (at: number, pan: number, gain = 0.1, rate = 1) => take('biwa', 2, 2.95, { at, rate, gain, pan, wet: 0.5, fade: 0.8 })
const strain = (at: number, pan: number, gain = 0.12, rate = 0.8, dur = 1) =>
  take('web-stretch', 2, 1.05, { at, rate: vary(rate), gain, pan, wet: 0.2, attack: 0.05, dur, fade: 0.2 })
/** Fio que arrebenta: o estalo e a corda que chicoteia. */
function snap(at: number, pan: number, gain = 0.25, rate = 1) {
  sample('web-snap', { at, rate: vary(rate), gain, pan, wet: 0.3, dur: 0.6 / rate, fade: 0.2 })
  swing(at + 0.03, 0.1, pan, gain * 0.4)
}
const tap = (at: number, pan: number, gain = 0.06, rate = 0.8) => take('spider-tap', 10, 0.3, { at, rate: vary(rate, 0.12), gain, pan, wet: 0.25 })
/** As patas tamborilando depressa, da primeira à última. */
const drum = (at: number, pan: number, n: number, dur: number, gain = 0.12, rate = 0.9) =>
  Array.from({ length: n }, (_, k) => tap(at + (k / n) * dur + Math.random() * 0.02, pan + (Math.random() - 0.5) * 0.7, gain * (0.6 + Math.random() * 0.5), rate))
const claw = (at: number, pan: number) => swing(at - 0.1, 0.3, pan, 0.09)

// A passada parada (joro/gait.ts): cada pata sobe na sua vez e volta à pedra nesta fração do ciclo da faixa. As que já
// quebraram não pisam; as de lá soam mais longe.
const CYCLE = [2.6, 3, 3.6, 4.4]
const LANDS: [at: number, pan: number][] = [[0.5, -0.5], [0.21, -0.28], [0.92, 0.39], [0.63, 0.76], [0.34, -0.4], [0.05, -0.17], [0.76, 0.29], [0.47, 0.65]]
const BROKEN = [[], [], [5], [5, 2]]
const PACE = CYCLE.flatMap((cycle, s) => LANDS.flatMap(([u, pan], k): Beat[] =>
  BROKEN[s].includes(k) ? [] : [[cycle, u * cycle, (at, _, scene) => awake(scene) && scene.s === s && tap(at, pan, (k > 3 ? 0.055 : 0.09) * (1 - s * 0.12), k > 3 ? 1.05 : 0.72)]]))

// A isca segue o rosto (tamamo-shy, 24 s); a gola que ela puxa é só da sem censura, e o grampo e o fio de mão a mão, da outra.
const coy = (t: number, play: (at: number, scene: Scene) => void): Cue => ['tamamo-shy', t / 24, (at, _, scene) => lured(scene) && play(at, scene), 1]
// Os braços da luta (joro/gestures.ts), que mudam com a faixa.
const fight = (period: number, t: number, on: (s: number) => boolean, play: (at: number) => void): Beat => [period, t, (at, _, scene) => awake(scene) && on(scene.s) && play(at)]
const proud = (s: number) => s < 2
const fury = (s: number) => s === 2
const spent = (s: number) => s === 3

const score: Score = {
  files: ['bird-wren', 'biwa', 'bones-break', 'bones-crack', 'bones-rattle', 'brook', 'cloth-flap', 'cloth-rip', 'coins', 'crickets', 'doom', 'drip-water', 'fire', 'fire-whoosh', 'gasp-woman', 'giggle-woman', 'gurgle', 'ice-shatter', 'laugh-evil', 'laugh-woman', 'leaves', 'plunge', 'roar-hiss', 'scales', 'scream-woman', 'shells', 'sigh-woman', 'silk', 'spider-tap', 'splash', 'splat', 'squelch', 'swoosh', 'thud', 'waterfall', 'web-snap', 'web-stretch', 'wood-crack'],
  beds: (scene) => {
    const { s } = scene
    const base: Bed[] = [
      { file: 'waterfall', gain: s === 4 ? 0.045 : 0.055 + (lured(scene) ? 0 : s * 0.006), rate: 0.85, pan: -0.55, wet: 0.2, muffle: 4500 },
      { file: 'brook', gain: 0.045, pan: 0.6, wet: 0.2, muffle: 5000 },
    ]
    if (s === 4) return base
    if (lured(scene)) return [...base, { file: 'crickets', gain: 0.022, pan: 0.4, wet: 0.3, muffle: 7000 }]
    // As luzinhas da água agora são aranhas cuspindo fogo, menos a cada faixa.
    return [...base, { file: 'fire', gain: [0.05, 0.042, 0.03, 0.018][s], rate: 1.25, pan: -0.3, wet: 0.2, muffle: 4500 }]
  },
  clock: [
    ...PACE,
    // Inteira: chama, dedilha os fios, puxa um deles com a outra mão e o solta.
    ...[1.4, 2.6].map((t) => fight(16, t, proud, (at) => silk(at, -0.3, 0.09, 1.2))),
    ...[5.5, 7.3, 8.8].map((t, k) => fight(16, t, proud, (at) => pluck(at, -0.25, 0.1, [1, 1.335, 0.89][k]))),
    fight(16, 9.6, proud, (at) => strain(at, -0.05, 0.12, 0.55, 1.6)),
    fight(16, 12, proud, (at) => snap(at, 0.1, 0.12, 1.5)),
    // Fúria: a garra que risca o ar e os fios retesados até arrebentar.
    ...[1.65, 6.35].map((t) => fight(9, t, fury, (at) => claw(at, -0.3))),
    fight(9, 4.7, fury, (at) => strain(at, -0.2, 0.2, 0.5, 1.7)),
    fight(9, 6.3, fury, (at) => snap(at, -0.3, 0.16, 1.2)),
    fight(8, 2.45, fury, (at) => claw(at, 0.25)),
    // No fim, tenta chamar uma vez, e a mão cai.
    fight(12, 6.4, spent, (at) => take('sigh-woman', 4, 1.15, { at, rate: 0.9, gain: 0.16, pan: -0.05, wet: 0.35 })),
    fight(12, 9.3, spent, (at) => silk(at, -0.25, 0.12, 0.8)),
  ],
  css: [
    // Isca: chama duas vezes, e a manga acompanha; brinca com os fios que pendem dos dedos.
    ...[2.3, 3.6, 4.8, 7].map((t) => coy(t, (at) => silk(at, -0.25, 0.07, 1.1))),
    ...[7.5, 9.3, 10.9].map((t, k) => coy(t, (at) => pluck(at, -0.25, 0.055, [1, 1.335, 1.19][k]))),
    coy(6.1, (at, { censored }) => censored && [0, 0.09, 0.5].forEach((dt) => take('coins', 6, 0.85, { at: at + dt, rate: vary(2), gain: 0.014, pan: 0.1, wet: 0.3, dur: 0.25 }))),
    coy(12.6, (at, { censored }) => censored && strain(at, 0, 0.07, 0.6, 1.6)),
    coy(14.7, (at, { censored }) => censored && snap(at, 0.1, 0.07, 1.7)),
    ...[0.6, 3.6, 6.6, 9.6, 12.6].map((t) => coy(t, (at, { censored }) => !censored && silk(at, 0.1, 0.06, 1.25))),
    // O susto, a vergonha com a manga na boca e a piscadela.
    coy(16.6, (at) => silk(at, 0.1, 0.1, 0.9)),
    coy(16.95, (at) => take('gasp-woman', 4, 0.7, { at, rate: 1, gain: 0.08, wet: 0.35 })),
    coy(18.2, (at) => silk(at, -0.1, 0.09, 1)),
    coy(22.2, (at) => take('giggle-woman', 4, 0.85, { at, rate: 0.94, gain: 0.08, wet: 0.4 })),

    // Revelação: a saia cai em fumaça, as patas se desdobram estalando, o toco vai para o poço, a voz ri na névoa e a teia
    // se tece no arpejo da biwa.
    ['joro-flash', 0.1, (at) => {
      sample('doom', { at, rate: 0.75, gain: 0.45, wet: 0.45 })
      take('fire-whoosh', 3, 1, { at, rate: 0.6, gain: 0.3, wet: 0.35 })
      take('gasp-woman', 4, 0.7, { at: at + 0.05, rate: 0.85, gain: 0.25, wet: 0.4 })
      duck(0.45, 1.8, at)
    }],
    ['joro-shed', 0.2, (at, pan) => [0, 0.35].forEach((dt) => take('cloth-flap', 5, 0.8, { at: at + dt, rate: vary(0.65), gain: 0.35, pan, wet: 0.25 }))],
    ['joren-drag', 0.05, (at) => {
      take('wood-crack', 3, 0.8, { at, rate: 0.6, gain: 0.3, pan: -0.35, wet: 0.3 })
      take('scales', 3, 2.6, { at: at + 0.1, rate: 0.7, gain: 0.3, pan: -0.45, wet: 0.25, attack: 0.15, dur: 1.1, fade: 0.2, muffle: 2500 })
    }],
    ['joren-drag', 0.85, (at) => {
      sample('splash', { at, rate: 0.85, gain: 0.4, pan: -0.65, wet: 0.35 })
      sample('plunge', { at: at + 0.1, rate: 0.8, gain: 0.25, pan: -0.65, wet: 0.35 })
    }],
    ['joro-unfold', 0.2, (at, pan) => {
      take('bones-crack', 4, 1.05, { at, rate: vary(0.75), gain: 0.35, pan, wet: 0.25 })
      drum(at + 0.35, pan, 8, 0.7, 0.3, 0.55)
      mass(at, 0.9, 0.5, pan)
    }, 0.2],
    ['joro-swell', 0.1, (at, pan) => {
      take('squelch', 6, 0.8, { at, rate: 0.55, gain: 0.35, pan, wet: 0.25 })
      take('gurgle', 4, 2.2, { at: at + 0.1, rate: 0.7, gain: 0.2, pan, wet: 0.25, dur: 1.2, fade: 0.5 })
    }, 0.3],
    ['joro-weave', 0.05, (at, pan) => {
      ;[1, 1.19, 1.335, 1.78].forEach((rate, k) => pluck(at + k * 0.13, pan + k * 0.15 - 0.2, 0.3, rate))
      strain(at + 0.4, pan, 0.25, 0.8, 1.2)
    }],
    ['joren-voice', 0.2, (at) => take('laugh-woman', 3, 1.55, { at, rate: 0.72, gain: 0.2, pan: -0.55, wet: 0.9, muffle: 3500 })],

    // Bote. A rede sai da mão girando e se abre; ou a ninhada salta e cospe fogo; ou o laço corre no chão e se fecha.
    ['dragon-attack', 0.05, (at, pan, scene) => {
      if (lured(scene)) return
      drum(at, pan, 7, 0.35, 0.3, 0.8)
      take('roar-hiss', 2, 1.1, { at, rate: vary(0.95), gain: 0.45, pan, wet: 0.3 })
      duck(0.4, 1.2, at)
    }],
    ['joro-net', 0.02, (at) => {
      swing(at, 0.4, -0.3, 0.3)
      pluck(at, -0.3, 0.45, 0.75)
      sample('laugh-evil', { at: at + 0.15, rate: 0.95, gain: 0.35, pan: 0.05, wet: 0.45, dur: 1.7, fade: 0.7 })
    }],
    ['joro-net', 0.42, (at) => {
      take('cloth-flap', 5, 0.8, { at, rate: 1.1, gain: 0.35, pan: -0.7, wet: 0.2 })
      strain(at + 0.05, -0.7, 0.3, 1.1, 0.6)
      snap(at + 0.1, -0.7, 0.2, 1.4)
    }],
    ['joro-leap', 0.31, (at, pan) => drum(at, pan - 0.35, 3, 0.07, 0.2, 1.7), 0.04],
    ['joro-spit', 0.12, (at, pan) => take('fire-whoosh', 3, 1, { at, rate: vary(1.35), gain: 0.32, pan: pan - 0.1, wet: 0.2, dur: 0.6, fade: 0.3 }), 0.05],
    ['joro-creep', 0.02, (at) => {
      take('scales', 3, 2.6, { at, rate: 1.9, gain: 0.3, pan: -0.55, wet: 0.2, attack: 0.03, dur: 0.5, fade: 0.2 })
      noise({ at, color: 'pink', filter: 'bandpass', from: 900, to: 2600, q: 1.4, dur: 0.45, attack: 0.05, gain: 0.12, pan: -0.55, wet: 0.2 })
    }, 0.3],
    ['joro-noose', 0.5, (at) => {
      strain(at - 0.1, -0.7, 0.4, 0.9, 0.35)
      sample('web-snap', { at: at + 0.08, offset: 0.75, rate: 0.9, gain: 0.45, pan: -0.7, wet: 0.3 })
      pluck(at + 0.08, -0.6, 0.4, 0.67)
    }],
    ['joro-coil', 0.35, (at) => snap(at, -0.7, 0.12, 1.6), 0.05],

    // Golpe: o baque e o gesto da vez (o bordado que rasga, a hemolinfa que esguicha, a teia ou a porcelana do rosto).
    ['dragon-hit', 0.05, (at, pan) => {
      smack(at, 0.75, pan)
      take('gasp-woman', 4, 0.7, { at: at + 0.05, rate: vary(0.92), gain: 0.42, pan, wet: 0.35 })
      duck(0.35, 0.8, at)
    }, 0.3],
    ['joro-fly', 0.02, (at, pan, scene) => {
      if (porcelain(scene)) take('ice-shatter', 3, 0.95, { at, rate: vary(1.35), gain: 0.28, pan, wet: 0.35, dur: 0.7, fade: 0.3 })
      else take('cloth-rip', 3, 1.5, { at, rate: vary(1.3), gain: 0.3, pan, wet: 0.2, dur: 0.6, fade: 0.2 })
    }, 1.2],
    ['joro-fly', 0.75, (at, pan, scene) => porcelain(scene) && take('shells', 5, 1.7, { at, rate: vary(1.3), gain: 0.05, pan, wet: 0.3, dur: 0.5, fade: 0.2 }), 0.15],
    ['joro-spray', 0.05, (at, pan) => {
      take('splat', 4, 0.65, { at, rate: 0.95, gain: 0.45, pan, wet: 0.2 })
      take('squelch', 6, 0.8, { at: at + 0.12, rate: 0.75, gain: 0.35, pan, wet: 0.2 })
      take('scream-woman', 3, 1.55, { at: at + 0.05, rate: vary(0.82), gain: 0.3, pan, wet: 0.45, dur: 0.9, fade: 0.4 })
    }],
    ['joro-spray', 0.9, (at, pan) => [0, 0.09, 0.2, 0.36].forEach((dt) => take('drip-water', 7, 0.4, { at: at + dt, rate: vary(0.6, 0.2), gain: 0.09, pan, wet: 0.3 }))],
    ['joro-lash', 0.02, (at, pan) => {
      snap(at, pan, 0.4, vary(1, 0.2))
      pluck(at, pan, 0.25, 1.5)
    }, 0.06],
    ['joren-crown', 0.05, (at) => sample('splash', { at, rate: 1.15, gain: 0.22, pan: -0.6, wet: 0.3 }), 0.4],

    // A faixa que ela perde: a pata que parte e tomba, os grampos de ouro, o obi que escorrega.
    ['joro-topple', 0, (at, pan) => sample('bones-break', { at, offset: 1.8, rate: 0.85, gain: 0.35, pan, wet: 0.25, dur: 0.5, fade: 0.2 }), 0.5],
    ['joro-topple', 0.74, (at, pan) => {
      take('thud', 3, 0.85, { at, rate: 0.95, gain: 0.4, pan, wet: 0.25, muffle: 3500 })
      drum(at, pan, 4, 0.2, 0.3, 0.5)
      thump(at, 1, 0.35, pan)
    }, 0.12],
    ['joro-pin', 0.8, (at, pan) => take('coins', 6, 0.85, { at, rate: vary(0.85), gain: 0.16, pan, wet: 0.35 }), 0.05],
    ['joro-obi-fall', 0.8, (at, pan) => {
      take('cloth-flap', 5, 0.8, { at, rate: 0.6, gain: 0.3, pan, wet: 0.2 })
      silk(at - 0.6, pan, 0.2, 0.8)
    }],

    // Morta, as patas se encolhem; depois, silêncio de água e o amanhecer.
    ['dragon-fall', 0.88, (at, pan) => {
      fall(at, 1.1, pan)
      drum(at, pan, 9, 0.8, 0.3, 0.5)
      take('squelch', 6, 0.8, { at: at + 0.1, rate: 0.5, gain: 0.35, pan, wet: 0.3 })
      ;[0.7, 1.5, 2.1].forEach((dt, k) => take('bones-crack', 4, 1.05, { at: at + dt, rate: vary(0.65), gain: 0.22 - k * 0.05, pan, wet: 0.3 }))
      pluck(at + 3, 0, 0.3, 0.6)
    }],
    ['joren-scatter', 0.1, (at, pan) => drum(at, pan, 12, 1.2, 0.08, 2.2)],
  ],
  react(scene, was) {
    // De volta ao disfarce: as patas se recolhem sob a saia.
    if (lured(scene) && !lured(was)) {
      drum(0.1, 0.1, 8, 0.6, 0.2, 0.9)
      ;[0.4, 0.8].forEach((at) => silk(at, 0, 0.2, 0.8))
      pluck(0.9, 0, 0.18, 0.89)
      return
    }
    if (scene.s <= was.s) return
    if (scene.s === 4) {
      take('scream-woman', 3, 1.55, { rate: 0.7, gain: 0.45, wet: 0.5, fade: 0.8 })
      take('roar-hiss', 2, 1.1, { at: 0.2, rate: 0.55, gain: 0.35, wet: 0.4, fade: 0.8 })
      return
    }
    if (lured(was)) return
    // Mais uma teia rasga na mata, e da metade em diante um casulo se abre e mostra os ossos.
    ;[0.15, 0.3].forEach((at, k) => snap(at, 0.6 - k, 0.2, 1.1 + k * 0.4))
    take('scream-woman', 3, 1.55, { at: 0.1, rate: 0.8, gain: 0.3, wet: 0.45, dur: 1.1, fade: 0.5 })
    if (scene.s < 2) return
    take('cloth-rip', 3, 1.5, { at: 0.9, rate: 0.7, gain: 0.12, pan: 0.75, wet: 0.4, muffle: 3500 })
    sample('bones-rattle', { at: 1.5, offset: 1, rate: 0.9, gain: 0.12, pan: 0.75, wet: 0.45, dur: 1.2, fade: 0.6 })
  },
  loose: [
    [2.5, (at) => take('drip-water', 7, 0.4, { at, rate: vary(0.9, 0.25), gain: 0.022, pan: Math.random() * 1.6 - 0.8, wet: 0.5 })],
    [6, (at, _, scene) => awake(scene) && drum(at, Math.random() - 0.3, 6, 0.4, 0.035, 2.3)],
    [7, (at, _, scene) => awake(scene) && take('squelch', 6, 0.8, { at, rate: vary(0.5), gain: 0.06, pan: 0.45, wet: 0.2, fade: 0.3, muffle: 2000 })],
    [9, (at, _, { s }) => s < 4 && take('leaves', 4, 1.35, { at, rate: vary(0.9), gain: 0.02, pan: 0.7, wet: 0.4, muffle: 3000 })],
    [4, (at, _, { s }) => s === 4 && take('bird-wren', 4, 2.1, { at, rate: vary(0.95), gain: 0.05, pan: 0.6 - Math.random(), wet: 0.5 })],
  ],
}
export default score
