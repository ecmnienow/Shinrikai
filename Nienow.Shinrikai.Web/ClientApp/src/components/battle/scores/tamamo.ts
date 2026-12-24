import { duck, noise, sample, take, thump } from '../../sound'
import { awake, fall, lured, mass, smack, swing, vary } from '../foley'
import type { Beat, Cue, Play, Score } from '../score'

// O banquete de outono no Seiryōden: o sō ao longe, a fogueira e o leque dela. Revelada, o koto se cala (só o vento e o fogo
// da raposa), as luzes se apagam uma a uma e o onmyōji reza; na derrota não há mais palácio, só o vapor de Nasu.

// Notas do koto gravadas (offset de 2,45 s), em semitons a partir do ré3.
const STRINGS = [5, 19, 0]
function koto(at: number, note: number, gain: number, pan = 0.55, muffle = 2600) {
  const k = STRINGS.reduce((best, base, i) => (Math.abs(base - note) < Math.abs(STRINGS[best] - note) ? i : best), 0)
  sample('koto', { at, offset: k * 2.45, rate: vary(2 ** ((note - STRINGS[k]) / 12), 0.003), dur: 2, gain: vary(gain, 0.2), pan, wet: 0.5, fade: 1.2, muffle })
}
// Frase lenta de gagaku no modo ritsu de ré, com o arpejo que fecha cada volta (segundo, semitom).
const PHRASE: [number, number][] = [
  [0, 0], [0.9, 12], [1.8, 7], [3.4, 9], [4.3, 14], [5.2, 12], [7, 5], [7.9, 17], [8.8, 14], [10.4, 12], [11.3, 9], [12.2, 7],
  [14, 0], [14.12, 7], [14.24, 12], [14.36, 14], [14.5, 19], [16.2, 12],
]

const foxfire = (at: number, pan: number, gain = 0.2, rate = 0.6) => take('fire-whoosh', 3, 1, { at, rate: vary(rate), gain, pan, wet: 0.35, muffle: 5000 })
/** A seda das doze camadas: o mesmo roçar mais grave e, por baixo, o peso do pano. */
function silk(at: number, pan: number, gain = 0.07, rate = 0.72) {
  take('silk', 4, 0.8, { at, rate: vary(rate), gain, pan, wet: 0.15 })
  noise({ at, color: 'pink', filter: 'bandpass', from: 700, to: 420, q: 0.8, dur: 0.5, attack: 0.15, gain: gain * 0.35, pan, wet: 0.1 })
}
/** O hiōgi: as varetas de cipreste correndo uma na outra, para abrir ou, mais grave e curto, para fechar. */
const fan = (at: number, pan: number, gain: number, open = true) => take('card-fan', 2, 1.5, { at, rate: open ? vary(2.6) : vary(2.1), gain, pan, wet: 0.2, dur: open ? 0.45 : 0.35, fade: 0.1 })
const wave = (at: number, pan: number, size: number, gain: number) => {
  swing(at, size, pan, gain)
  silk(at, pan, gain * 0.5)
}

// Isca: o ciclo de 24 s do rosto (tamamo-shy), que os braços e o leque seguem (LURE_CYCLE, em tamamo/stage.ts).
const lady = (second: number, play: Play): Cue => ['tamamo-shy', second / 24, play]
let fanning = false
// Gestos dela fora da isca, no relógio do svg (PROUD, FURY e SPENT, em tamamo/gestures.ts).
const gesture = (period: number, second: number, stages: number[], play: Play): Beat =>
  [period, second, (at, _, scene) => awake(scene) && stages.includes(scene.s) && play(at, -0.05, scene)]

// Fração de vida em que cada luz do jardim se apaga (garden/layout.ts) e de que lado ela está.
const LIGHTS = [[0.82, -0.5], [0.76, -0.2], [0.7, 0.3], [0.62, 0.85], [0.55, 0.6]]

const score: Score = {
  files: ['arrow-hit', 'bow-release', 'card-fan', 'chant-monk', 'cloth-flap', 'cloth-whip', 'cricket-lone', 'crickets', 'dog-growl', 'fire', 'fire-burst', 'fire-whoosh', 'flute-bamboo', 'gasp-woman', 'ghost-flame', 'giggle-woman', 'gust', 'koto', 'laugh-evil', 'laugh-woman', 'leaves', 'paper', 'paper-tear', 'scream-woman', 'sigh-woman', 'silk', 'steam', 'steam-leak', 'stone-break', 'stone-grind', 'suzu', 'swoosh', 'thud', 'wind-gust', 'wind-ruin', 'wood-crack'],
  beds: (scene) => {
    const { s, hp, max } = scene
    if (s === 4) return [{ file: 'wind-ruin', gain: 0.04, muffle: 1800 }, { file: 'steam-leak', gain: 0.018, rate: 0.55, pan: 0.2, wet: 0.3, muffle: 1500 }]
    return [
      { file: 'crickets', gain: 0.032 - s * 0.009, pan: -0.4, muffle: 6000 },
      { file: 'wind-ruin', gain: hp > max * 0.82 ? 0.008 : 0.02 + s * 0.008, muffle: 1700 },
      ...(hp > max * 0.82 ? [{ file: 'fire' as const, gain: 0.035, pan: -0.5, muffle: 4500 }] : []),
      ...(lured(scene) ? [] : [{ file: 'ghost-flame' as const, gain: 0.028 - s * 0.006, rate: 0.6, muffle: 1500 }]),
      // Abe no Yasunari no altar, a partir da metade da vida.
      ...(s >= 2 ? [{ file: 'chant-monk' as const, gain: 0.022, rate: 1.03, pan: -0.6, wet: 0.45, muffle: 1600 }] : []),
    ]
  },
  clock: [
    ...PHRASE.map(([t, note]): Beat => [18, t, (at, _, scene) => lured(scene) && koto(at, note, 0.075)]),
    // O abano, uma ida e uma volta a cada 1,7 s, só enquanto o leque está solto.
    [1.7, 0.2, (at, _, scene) => fanning && lured(scene) && wave(at, -0.2, 0.5, 0.035)],
    [1.7, 1.05, (at, _, scene) => fanning && lured(scene) && wave(at, -0.15, 0.7, 0.025)],

    // Dona de si: aponta com o leque fechado, esconde o queixo na manga e o abre num floreio; a outra mão acende o fogo.
    gesture(15, 1.25, [0, 1], (at, pan) => wave(at, pan - 0.15, 0.2, 0.07)),
    gesture(15, 4, [0, 1], (at, pan) => silk(at, pan)),
    gesture(15, 8.85, [0, 1], (at, pan) => fan(at, pan - 0.15, 0.17)),
    gesture(15, 9.6, [0, 1], (at, pan) => wave(at, pan - 0.15, 0.6, 0.06)),
    gesture(15, 11.4, [0, 1], (at, pan) => fan(at, pan - 0.15, 0.13, false)),
    gesture(17, 4.9, [0, 1], (at, pan) => foxfire(at, pan + 0.3, 0.14, 0.75)),
    gesture(17, 8.6, [0, 1], (at, pan) => foxfire(at, pan + 0.3, 0.06, 1.1)),
    ...[10.5, 11.7].map((t) => gesture(17, t, [0, 1], (at, pan) => silk(at, pan + 0.3, 0.05))),
    gesture(17, 13, [0, 1], (at, pan) => silk(at, pan + 0.2)),
    // Em fúria: o leque fechado corta o ar e a garra atiça o fogo.
    gesture(9, 1.32, [2], (at, pan) => {
      swing(at, 0.3, pan - 0.2, 0.2)
      silk(at, pan - 0.1, 0.09)
    }),
    gesture(9, 5.5, [2], (at, pan) => fan(at, pan - 0.2, 0.2)),
    gesture(9, 7, [2], (at, pan) => fan(at, pan - 0.2, 0.15, false)),
    gesture(8.2, 1.4, [2], (at, pan) => foxfire(at, pan + 0.3, 0.17, 0.65)),
    gesture(8.2, 7, [2], (at, pan) => foxfire(at, pan + 0.3, 0.13, 0.75)),
    // No fim das forças: o leque abre pela metade e cai com a mão; a outra aperta a ferida.
    gesture(12, 6.3, [3], (at, pan) => fan(at, pan - 0.1, 0.1)),
    gesture(12, 8.4, [3], (at, pan) => {
      fan(at, pan - 0.1, 0.07, false)
      silk(at + 0.3, pan, 0.08)
    }),
    gesture(11, 5.3, [3], (at, pan) => take('sigh-woman', 4, 1.15, { at, rate: 0.92, gain: 0.12, pan, wet: 0.25 })),
  ],
  css: [
    // Isca: abre o leque, abana-se, passa a mão no cabelo, esconde-se atrás dele e o fecha na cintura.
    lady(1.75, (at, pan) => fan(at, pan - 0.1, 0.13)),
    lady(3.2, () => (fanning = true)),
    lady(15.3, () => (fanning = false)),
    lady(17.8, (at, pan) => silk(at, pan, 0.09)),
    lady(22.2, (at, pan) => take('giggle-woman', 4, 0.85, { at, rate: vary(0.93, 0.03), gain: 0.08, pan, wet: 0.35 })),
    lady(22.65, (at, pan) => fan(at, pan - 0.1, 0.1, false)),
    ...[4, 7.6, 9.4, 16.8, 21.6].map((t) => lady(t, (at, pan, { censored }) => censored && silk(at, pan + 0.1))),
    // Sem censura, a mão de lá mexe na gola em vez do cabelo: é a mesma seda, puxada e solta, e na sexta vez ela escorrega.
    ...[0.5, 3.5, 6.5, 9.5, 12.5].flatMap((t) => [lady(t, (at, pan, { censored }) => !censored && silk(at, pan + 0.1, 0.045)), lady(t + 1.25, (at, pan, { censored }) => !censored && silk(at, pan + 0.1, 0.03, 0.85))]),
    lady(15.85, (at, pan, { censored }) => !censored && silk(at, pan + 0.1, 0.1, 0.6)),
    ['face-gasp', 0.702, (at, pan) => take('gasp-woman', 4, 0.7, { at, rate: vary(0.96), gain: 0.12, pan, wet: 0.25 })],

    // Revelação: as mangas cruzadas se abrem num clarão, as nove caudas, as orelhas e as chamas, uma por vez.
    ['tamamo-flash', 0.02, (at) => {
      silk(at, 0, 0.2)
      ;[0, 1, 7, 13].forEach((note, k) => koto(at + 0.35 + k * 0.03, note, 0.26, 0.5, 5000))
      mass(at + 0.3, 1.2, 0.7)
      sample('fire-burst', { at: at + 0.4, dur: 2.2, rate: 0.6, gain: 0.32, wet: 0.45, attack: 0.1, fade: 1.4, muffle: 3800 })
      take('cloth-whip', 2, 0.85, { at: at + 0.6, rate: 0.75, gain: 0.32, wet: 0.3 })
      sample('laugh-evil', { at: at + 1.25, rate: 0.86, gain: 0.34, wet: 0.45, fade: 0.6 })
      duck(0.45, 2, at)
    }],
    ['tamamo-unfurl', 0.12, (at, pan) => {
      take('cloth-flap', 5, 0.8, { at, rate: vary(0.75), gain: 0.16, pan, wet: 0.3 })
      foxfire(at, pan, 0.13, 0.5)
    }, 0.06],
    ['tamamo-ignite', 0.05, (at, pan) => foxfire(at, pan, 0.17, 0.85), 0.1],
    ['tamamo-label', 0.05, (at, pan) => take('suzu', 3, 1.3, { at, rate: 1.1, gain: 0.03, pan, wet: 0.6 })],

    // Golpe: o leque aberto apara, o guizo da cintura sacode; o ofuda com a palavra paira, voa e se prega no palácio.
    ['dragon-hit', 0.05, (at, pan, scene) => {
      take('suzu', 3, 1.3, { at, rate: vary(1), gain: 0.2, pan, wet: 0.3, dur: 0.6, fade: 0.4 })
      silk(at, pan, 0.18)
      smack(at, 0.65, pan)
      if (!lured(scene)) fan(at + 0.06, pan - 0.1, 0.2)
      duck(0.3, 0.7, at)
    }],
    ['tamamo-ofuda', 0.06, (at, pan) => take('paper', 4, 0.75, { at, rate: vary(1.15), gain: 0.2, pan, wet: 0.2, dur: 0.4 }), 0.2],
    ['tamamo-ofuda', 0.64, (at, pan) => swing(at, 0.1, pan, 0.07), 0.2],
    ['tamamo-ofuda', 0.985, (at, pan) => {
      take('paper', 4, 0.75, { at, rate: 1.5, gain: 0.2, pan, wet: 0.35, dur: 0.25 })
      take('thud', 3, 0.85, { at, rate: 1.9, gain: 0.12, pan, wet: 0.35, dur: 0.2 })
    }, 0.2],
    ['tamamo-throw', 0.74, (at, pan) => take('paper', 4, 0.75, { at, rate: 1.4, gain: 0.28, pan, wet: 0.2, dur: 0.3 }), 0.06],
    ['tamamo-arrow', 0.02, (at, pan) => {
      sample('bow-release', { at, rate: vary(0.85), gain: 0.16, pan: pan - 0.6, wet: 0.4, muffle: 4000 })
      swing(at + 0.12, 0, pan - 0.2, 0.16)
    }, 0.1],
    ['tamamo-arrow', 0.35, (at, pan, { s }) => {
      sample('arrow-hit', { at, rate: vary(0.95), gain: 0.42, pan, wet: 0.2 })
      smack(at, 0.4, pan)
      if (s < 4) return
      // A flecha final: o grito que vira ganido.
      take('scream-woman', 3, 1.55, { at: at + 0.05, rate: 0.85, gain: 0.42, pan, wet: 0.5, fade: 0.8 })
      take('dog-growl', 2, 1.65, { at: at + 0.3, rate: 0.5, gain: 0.3, pan, wet: 0.5, fade: 1 })
    }, 0.1],
    ['face-react', 0.05, (at, pan, scene) => {
      const { s, event } = scene
      if (event?.kind === 'attack') {
        if (s < 2) take('laugh-woman', 3, 1.55, { at, rate: vary(0.88), gain: 0.3, pan, wet: 0.3 })
        else {
          take('scream-woman', 3, 1.55, { at, rate: vary(0.8), gain: 0.36, pan, wet: 0.35, dur: 0.9, fade: 0.4 })
          take('dog-growl', 2, 1.65, { at, rate: 0.62, gain: 0.35, pan, wet: 0.3, dur: 1.1, fade: 0.4 })
        }
      } else if (lured(scene)) take('gasp-woman', 4, 0.7, { at, rate: 0.95, gain: 0.3, pan, wet: 0.25 })
      else take('scream-woman', 3, 1.55, { at, rate: vary(1.05 - s * 0.06), gain: 0.34 + s * 0.04, pan, wet: 0.3, dur: 0.45 + s * 0.1, fade: 0.25 })
    }, 0.5],

    // Ataque: recolhe o leque, abre-o e varre. Dele saem o vento com folhas, a rajada de fogo ou o miasma, que a curam.
    ['tamamo-heal', 0.1, (at, pan) => {
      fan(at, pan - 0.1, 0.3)
      wave(at + 0.3, pan - 0.15, 0.7, 0.3)
      take('suzu', 3, 1.3, { at: at + 0.2, rate: 0.8, gain: 0.06, pan, wet: 0.6 })
      duck(0.4, 1, at)
    }, 0.5],
    ['tamamo-gust', 0.25, (at, pan) => {
      sample('gust', { at, dur: 1.7, rate: 0.9, gain: 0.42, pan: pan - 0.3, wet: 0.3, attack: 0.08, fade: 1 })
      take('leaves', 4, 1.35, { at: at + 0.15, rate: 1, gain: 0.2, pan: pan - 0.4, wet: 0.25 })
      mass(at, 0.8, 0.4, pan)
    }, 0.5],
    ['tamamo-blast', 0.12, (at, pan) => {
      sample('fire-burst', { at, dur: 1.4, rate: 0.8, gain: 0.5, pan, wet: 0.35, fade: 0.9 })
      ;[0, 0.18, 0.36].forEach((dt) => foxfire(at + dt, pan - dt, 0.26, 0.7))
      thump(at, 1.4, 0.4, pan)
    }],
    ['tamamo-miasma-puff', 0.08, (at, pan) => {
      sample('steam', { at, offset: 0.6 + Math.random(), dur: 1.4, rate: 0.55, gain: 0.24, pan, wet: 0.4, attack: 0.15, fade: 1, muffle: 2600 })
      mass(at, 0.9, 0.3, pan)
    }, 0.1],
    ['tamamo-wisp', 0.06, (at, pan) => foxfire(at, pan, 0.12, 0.5), 0.3],

    // O vento no jardim: a cortina de bambu, as lanternas, o papel do gohei e as folhas de bordo.
    ['garden-billow', 0.5, (at, pan) => take('card-fan', 2, 1.5, { at, rate: vary(0.8), gain: 0.012, pan, wet: 0.3, dur: 0.5, fade: 0.3, muffle: 2200 }), 3.5],
    ['garden-leaf', 0.8, (at, pan) => take('leaves', 4, 1.35, { at, rate: vary(1.5), gain: 0.016, pan, wet: 0.2, dur: 0.4 }), 3],
    ['seiryoden-flutter', 0.5, (at, pan) => take('paper', 4, 0.75, { at, rate: vary(1.3), gain: 0.014, pan, wet: 0.3, dur: 0.3 }), 2.5],

    // Derrota, depois da flecha: a nuvem, e a pedra que se ergue e racha na planície de Nasu.
    ['tamamo-rise', 0.42, (at, pan) => {
      sample('stone-grind', { at, dur: 1.6, rate: 0.6, gain: 0.4, pan, wet: 0.4, attack: 0.15, fade: 0.7 })
      sample('steam', { at, offset: 0.6, dur: 2.4, rate: 0.6, gain: 0.26, pan, wet: 0.4, attack: 0.2, fade: 1.8 })
      mass(at, 1.6, 1, pan)
    }],
    ['tamamo-rise', 0.97, (at, pan) => {
      fall(at, 1.1, pan)
      take('stone-break', 3, 1.3, { at, rate: 0.6, gain: 0.42, pan, wet: 0.45 })
    }],
    ['nasu-steam', 0.05, (at, pan) => sample('steam', { at, offset: 1 + Math.random(), dur: 2.2, rate: 0.7, gain: 0.03, pan, wet: 0.3, attack: 0.5, fade: 1.4, muffle: 2400 }), 1.8],
    ['nasu-spin', 0.5, (at, pan) => take('card-fan', 2, 1.5, { at, rate: vary(1.7), gain: 0.012, pan, wet: 0.2, dur: 0.35, fade: 0.2 }), 1.2],
  ],
  react(scene, was) {
    if (scene.hp >= was.hp || scene.s === 4) return
    const [now, before] = [scene.hp / scene.max, was.hp / was.max]
    // O vento do leque apaga a próxima luz.
    LIGHTS.filter(([f]) => before > f && now <= f).forEach(([, pan], k) => {
      take('wind-gust', 4, 2.5, { at: 0.2 + k * 0.4, rate: 1.1, gain: 0.16, pan, wet: 0.3, attack: 0.2, fade: 1 })
      sample('steam', { at: 0.75 + k * 0.4, offset: 1, dur: 0.6, rate: 1.4, gain: 0.07, pan, wet: 0.3, attack: 0.02, fade: 0.5 })
    })
    if (scene.s === 2 && was.s < 2) {
      take('paper-tear', 3, 0.8, { at: 0.9, rate: 0.6, gain: 0.28, pan: 0.5, wet: 0.35 })
      take('wood-crack', 3, 0.8, { at: 1, rate: 1.4, gain: 0.16, pan: 0.5, wet: 0.35 })
    }
    // Os caçadores de Nasu: a cada golpe, mais flechas cravadas no jardim.
    if (scene.s === 3) [0.55, 0.8, 1.15].forEach((at) => sample('arrow-hit', { at, rate: vary(0.85), gain: 0.14, pan: Math.random() * 1.6 - 0.8, wet: 0.45, muffle: 3500 }))
  },
  loose: [
    [6, (at, _, { s }) => s < 2 && sample('cricket-lone', { at, offset: 0.6, dur: 2.6, gain: 0.012, pan: -0.7, wet: 0.2, fade: 0.1 })],
    [26, (at, _, scene) => lured(scene) && sample('flute-bamboo', { at, dur: 8, gain: 0.018, pan: 0.65, wet: 0.7, attack: 0.5, fade: 2, muffle: 2000 })],
    [13, (at, _, scene) => awake(scene) && scene.s < 3 && take('laugh-woman', 3, 1.55, { at, rate: vary(0.86), gain: 0.09, wet: 0.4 })],
  ],
}
export default score
