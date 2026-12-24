import { crackle, duck, noise, pick, sample, take, thump } from '../../sound'
import { awake, fall, lightning, lured, mass, smack, swing, vary } from '../foley'
import type { Beat, Score } from '../score'

// O pátio do Seiryō-den à hora do boi, na primavera: as fogueiras, a água do jardim, a rã, o sino nas colinas e, da nuvem,
// o assobio longo e triste do tora-tsugumi. Quando o Nue desce, o assobio anda com ele. Derrotado, canta o hototogisu.
const LAMPS = [1, 0.8, 0.6, 0.45, 0.6]

/** O tora-tsugumi: uma nota só, longa, ora mais aguda, ora mais grave, como quem responde a si mesmo. */
const whistle = (at: number, pan: number, gain: number) =>
  take('whistle-thrush', 2, 1.8, { at, dur: 1.5, rate: vary([1.2, 0.94][pick('tora-tsugumi', 2)], 0.012), gain, pan, wet: 0.7, attack: 0.3, fade: 0.7 })

/** O grito do Nue: o bramido e o guincho de macaco, graves, com o assobio por cima. */
function cry(at: number, pan: number, rate: number, gain: number) {
  sample('monkey-howl', { at, offset: Math.random(), dur: 1.4, rate: vary(rate), gain, pan, wet: 0.4, attack: 0.03, fade: 0.7 })
  take('monkey-screech', 3, 0.75, { at: at + 0.04, rate: vary(rate * 0.85), gain: gain * 0.7, pan, wet: 0.4 })
  whistle(at + 0.1, pan, gain * 0.35)
  mass(at, 0.9, gain * 0.8, pan)
}

/** A flecha de kabura, a ponta oca que assobia no voo, cruzando em dur segundos. */
function kabura(at: number, pan: number, dur: number) {
  sample('whistle-thrush', { at, offset: 0.4, dur, rate: 1.55, rateTo: 1.3, gain: 0.14, pan, wet: 0.35, attack: 0.03, fade: 0.05 })
  swing(at, 0.1, pan, 0.16)
}

// Passeio (PERIOD, em Nue.tsx): 3,3 s andando, uma pata no chão a cada quarto de passo (a de trás deste lado, que manca
// a partir de 50%, abre a roda), e no fim da parada o pulo em que ele se vira.
const HALF = 6.55
const paw = (at: number, pan: number, weight: number) => {
  take('step-dirt', 6, 0.55, { at, rate: vary(0.72), gain: 0.15 * weight, pan, wet: 0.12, muffle: 3500 })
  thump(at, 0.5, 0.12 * weight, pan)
}
const PAWS = [0, 1].flatMap((back) => Array.from({ length: 12 }, (_, k): Beat => [HALF * 2, back * HALF + (k + 1) * 0.275, (at, _pan, scene) => {
  if (!awake(scene) || scene.s === 3) return
  const near = k % 4 > 1
  paw(at, (back ? -0.35 + k * 0.025 : -0.05 - k * 0.025), scene.s === 2 && k % 4 === 3 ? 0.35 : near ? 1 : 0.65)
}]))

const score: Score = {
  files: ['arcs', 'arrow-hit', 'bell-temple', 'bow-release', 'cloth-flap', 'crow', 'cuckoo-plaintive', 'drip', 'fire', 'fire-whoosh', 'frog', 'gasp-woman', 'geese-far', 'groan-man', 'growl-lion', 'gust', 'hiss-snake', 'monkey-howl', 'monkey-screech', 'paper', 'steam', 'step-dirt', 'step-wood', 'stream', 'swoosh', 'thud', 'thunder-crack', 'thunder-roll', 'whistle-thrush', 'wind-howl', 'wood-clap', 'wood-crack'],
  beds: (scene) => [
    { file: 'fire', gain: 0.09 * LAMPS[scene.s], muffle: 5000 },
    { file: 'stream', gain: 0.1, muffle: 3500, pan: 0.2 },
    { file: 'wind-howl', gain: awake(scene) ? 0.05 - scene.s * 0.01 : 0.012, rate: 0.7, muffle: 1100 },
  ],
  clock: [
    ...PAWS,
    ...[HALF, HALF * 2 - 0.01].map((t): Beat => [HALF * 2, t, (at, _, scene) => {
      if (!awake(scene) || scene.s === 3) return
      ;[0, 0.05].forEach((dt) => paw(at + dt, t > HALF ? -0.05 : -0.35, 1.1))
    }]),
  ],
  css: [
    // O palácio: o sino da hora do boi, a rã, os gansos que voltam ao norte, as fagulhas das fogueiras.
    ['seiryoden-toll', 0, (at, pan) => sample('bell-temple', { at, rate: 0.8, gain: 0.05, pan, wet: 0.7, fade: 4, muffle: 1500 }), 13],
    ['seiryoden-croak', 0.66, (at, pan) => take('frog', 5, 0.42, { at, rate: vary(0.95, 0.12), gain: 0.05, pan, wet: 0.3 }), 1],
    ['seiryoden-geese', 0.3, (at, pan) => sample('geese-far', { at, rate: 0.95, gain: 0.03, pan, wet: 0.6, attack: 1, muffle: 2200 })],
    ['seiryoden-spark', 0.05, (at, pan, { s }) => crackle({ at, dur: 0.12, rate: 50, gain: 0.07 * LAMPS[s], pan, from: 2600 }), 0.6],
    // O canto: na isca sai da nuvem; depois, da boca dele, cada vez mais espaçado e fraco.
    ['seiryoden-call', 0.02, (at, pan) => whistle(at, pan, 0.11), 2],
    ['nue-call', 0.72, (at, pan, scene) => awake(scene) && whistle(at, pan, 0.13 - scene.s * 0.025), 2],
    // O relâmpago: rola abafado dentro da nuvem da isca e, na fumaça que anda com ele, estala fraco.
    ['nue-flicker', 0.91, (at, pan, scene) =>
      lured(scene)
        ? sample('thunder-roll', { at: at + 0.25, offset: 0.4, dur: 3.5, rate: 0.8, gain: 0.13, pan, wet: 0.4, attack: 0.3, fade: 2.2, muffle: 700 })
        : awake(scene) && scene.s < 3 && sample('arcs', { at, offset: pick('arcs', 7) * 0.6, dur: 0.18, rate: 0.9, gain: 0.06, pan, wet: 0.3, fade: 0.08, muffle: 4000 }), 2],

    // O arco de Yorimasa na varanda e a flecha que assobia: na isca ela some na nuvem; depois, crava no flanco.
    ['seiryoden-twang', 0, (at, pan) => {
      sample('bow-release', { at, rate: 0.75, gain: 0.35, pan, wet: 0.35 })
      noise({ at, color: 'pink', from: 480, to: 300, q: 14, dur: 0.35, gain: 0.35, pan, wet: 0.3 })
    }, 0.4],
    ['nue-skyshot', 0, (at, pan) => kabura(at, pan, 0.44)],
    ['nue-skyshot', 0.85, (at, pan) => {
      sample('gust', { at, dur: 1.2, rate: 1.1, gain: 0.12, pan, wet: 0.5, attack: 0.05, fade: 0.9, muffle: 1800 })
      sample('thunder-roll', { at: at + 0.1, offset: 0.3, dur: 2.5, rate: 0.9, gain: 0.16, pan, wet: 0.4, attack: 0.1, fade: 1.6, muffle: 800 })
    }],
    ['nue-shot', 0, (at, pan) => kabura(at, pan - 0.3, 0.29)],
    ['nue-shot', 0.84, (at, pan, { s }) => {
      sample('arrow-hit', { at, rate: vary(0.8), gain: 0.7, pan, wet: 0.2 })
      smack(at, 0.7, pan)
      duck(0.4, 0.8, at)
      if (s === 4) return
      take('monkey-screech', 3, 0.75, { at: at + 0.05, rate: vary(0.8), gain: 0.3, pan, wet: 0.3 })
      take('growl-lion', 2, 2.2, { at: at + 0.1, dur: 1, rate: vary(0.9), gain: 0.26, pan, wet: 0.25, fade: 0.5 })
      if (s < 3) take('hiss-snake', 4, 1.4, { at: at + 0.12, dur: 0.7, rate: vary(0.95), gain: 0.16, pan: pan + 0.3, wet: 0.2, fade: 0.3 })
    }],

    // A chegada: a nuvem desaba com um raio, arranca a casca do telhado, e ele pousa no pátio.
    ['nue-burst', 0, (at, pan, scene) => {
      if (lured(scene)) return
      lightning(at + 0.45, 0.1, pan)
      sample('gust', { at, rate: 0.7, gain: 0.35, pan, wet: 0.4, attack: 0.2, fade: 2 })
      cry(at + 0.8, pan, 0.6, 0.5)
    }, 3],
    ['nue-shingle', 0.02, (at, pan) => take('wood-crack', 3, 0.8, { at, rate: vary(1.5), gain: 0.12, pan, wet: 0.25 }), 0.15],
    ['nue-shingle', 0.9, (at, pan) => take('wood-clap', 4, 0.35, { at, rate: vary(0.9, 0.2), gain: 0.09, pan, wet: 0.15 }), 0.1],
    ['nue-arrive', 0.97, (at, pan, scene) => {
      if (lured(scene)) return
      fall(at, 0.6, pan)
      ;[0, 0.05, 0.11].forEach((dt) => paw(at + dt, pan, 1.3))
    }],

    // Parado ou andando: o macaco arreganha os dentes e ronca, a serpente sibila, o ferido arqueja e pinga.
    ['nue-grin', 0.6, (at, pan, scene) => awake(scene) && take('growl-lion', 2, 2.2, { at, dur: 1.2, rate: vary(0.62), gain: 0.1, pan, wet: 0.2, attack: 0.15, fade: 0.6 }), 2],
    ['nue-hiss', 0.82, (at, pan, { s }) => s < 3 && take('hiss-snake', 4, 1.4, { at, dur: 0.8, rate: vary(1.05), gain: 0.09, pan, wet: 0.15, attack: 0.08, fade: 0.35 }), 1],
    ['nue-pant', 0.1, (at, pan, scene) => awake(scene) && sample('growl-lion', { at, offset: 0.9, dur: 0.6, rate: 0.5, gain: 0.07, pan, wet: 0.15, attack: 0.2, fade: 0.3, muffle: 1200 }), 1.4],
    ['nue-drip', 0.95, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(0.8), gain: 0.035, pan, wet: 0.1 }), 1.3],

    // Ataque: o grito; e o palácio inteiro se encolhe (as damas, os ofuda, a lamparina, a rã, o tordo do jardim).
    ['nue-cry', 0, (at, pan) => {
      cry(at, pan, 0.8, 0.5)
      duck(0.5, 1.4, at)
    }],
    ['seiryoden-cower', 0.08, (at, pan) => take('gasp-woman', 4, 0.7, { at, rate: vary(1), gain: 0.07, pan, wet: 0.4 }), 1],
    ['seiryoden-dim', 0.08, (at, pan) => take('fire-whoosh', 3, 1, { at, rate: 1.5, gain: 0.07, pan, wet: 0.3 }), 0.5],
    ['seiryoden-gust', 0.1, (at, pan) => take('paper', 4, 0.75, { at, dur: 0.4, rate: vary(1.15, 0.15), gain: 0.07, pan, wet: 0.25, fade: 0.2 }), 0.14],
    ['seiryoden-hop', 0.2, (at, pan) => take('drip', 4, 0.3, { at, rate: 0.5, gain: 0.16, pan, wet: 0.3 })],
    ['seiryoden-flee', 0.11, (at, pan) => [0, 0.08, 0.16, 0.25, 0.35].forEach((dt, k) => take('cloth-flap', 5, 0.8, { at: at + dt, dur: 0.09, rate: 2.2, gain: 0.07 - k * 0.01, pan: pan - k * 0.05, wet: 0.2, fade: 0.05 }))],
    // O bote da serpente, com o raio que a nuvem solta na areia…
    ['nue-strike', 0.42, (at, pan) => swing(at, 0.5, pan, 0.22)],
    ['nue-bite', 0.45, (at, pan) => {
      take('hiss-snake', 4, 1.4, { at: at - 0.2, dur: 0.6, rate: 0.85, gain: 0.34, pan, wet: 0.2, attack: 0.05, fade: 0.15 })
      take('wood-clap', 4, 0.35, { at: at + 0.16, rate: 1.3, gain: 0.3, pan, wet: 0.15 })
    }],
    ['nue-bolt', 0.37, (at, pan, { s }) => s < 3 && lightning(at, 0, pan - 0.2), 0.5],
    ['nue-scorch', 0.05, (at, pan, { s }) => s < 3 && sample('steam', { at, offset: 0.9, dur: 1.3, rate: 1.4, gain: 0.08, pan, wet: 0.2, attack: 0.05, fade: 1 }), 1],
    // …ou o pulo com a patada, que rasga o ar e risca a areia.
    ['nue-swipe', 0.4, (at, pan) => swing(at, 0.75, pan - 0.15, 0.32)],
    ['nue-slash', 0.48, (at, pan) => {
      noise({ at, color: 'white', filter: 'bandpass', from: 5200, to: 1700, q: 1.4, dur: 0.16, gain: 0.14, pan, wet: 0.25 })
      take('growl-lion', 2, 2.2, { at, dur: 1, rate: 0.8, gain: 0.4, pan, wet: 0.3, fade: 0.5 })
    }],
    ['nue-grooves', 0.5, (at, pan) => noise({ at, color: 'pink', filter: 'bandpass', from: 900, to: 340, q: 1.5, dur: 0.45, attack: 0.03, gain: 0.22, pan, wet: 0.15 })],
    ['nue-pounce', 0.9, (at, pan) => {
      fall(at, 0.55, pan)
      paw(at, pan, 1.6)
    }],

    // Derrota: ele tomba de lado, a serpente dá o último espasmo, a nuvem se desfaz e o espírito sobe assobiando.
    ['dragon-fall', 0.93, (at, pan) => {
      fall(at, 1.1, pan)
      ;[0, 0.07, 0.16].forEach((dt) => paw(at + dt, pan, 1.6))
    }, 0.5],
    ['nue-spasm', 0.2, (at, pan) => take('hiss-snake', 4, 1.4, { at, dur: 1.1, rate: 0.7, gain: 0.14, pan, wet: 0.3, fade: 0.7 })],
    ['nue-dissipate', 0, (at, pan) => sample('gust', { at: at + 0.3, rate: 0.6, gain: 0.14, pan, wet: 0.5, attack: 0.5, fade: 3, muffle: 2200 }), 2],
    ['nue-spirit', 0.12, (at, pan) => whistle(at, pan, 0.09)],
    // Um hototogisu cruza a lua, e o corpo é fechado no tronco oco, com a cauda ainda batendo por dentro.
    ['nue-cuckoo', 0.16, (at, pan) => sample('cuckoo-plaintive', { at, rate: 1.1, gain: 0.13, pan, wet: 0.5, muffle: 6000 })],
    ['nue-boat', 0.45, (at, pan) => {
      take('thud', 3, 0.85, { at, rate: 0.7, gain: 0.26, pan, wet: 0.35 })
      take('step-wood', 6, 0.5, { at: at + 0.02, rate: 0.55, gain: 0.35, pan, wet: 0.3 })
    }],
    ['nue-tail-twitch', 0.32, (at, pan) => take('step-wood', 6, 0.5, { at, rate: vary(0.8), gain: 0.12, pan, wet: 0.3, muffle: 1400 })],
    ['nue-seep', 0.05, (at, pan) => sample('steam', { at, offset: 1.2, dur: 1.6, rate: 0.9, gain: 0.018, pan, wet: 0.3, attack: 0.4, fade: 1 }), 0.9],
    ['seiryoden-birds', 0.3, (at, pan) => take('crow', 3, 1.2, { at, rate: 0.9, gain: 0.035, pan, wet: 0.6, muffle: 2500 })],
  ],
  react(scene, was, event) {
    // Na isca, o ataque dele é o canto que cai da nuvem mais perto, com o trovão.
    if (lured(scene) && event?.kind === 'attack') {
      cry(0.1, 0.4, 0.55, 0.3)
      lightning(0.5, 0.75, 0.4)
    }
    if (scene.s <= was.s) return
    if (scene.s === 4) cry(0.03, 0, 0.5, 0.5)
    // A cada faixa mais um ofuda pega fogo e uma lamparina do salão se apaga.
    else if (!lured(was)) take('fire-whoosh', 3, 1, { at: 0.2, rate: 1.1, gain: 0.12, pan: -0.2, wet: 0.35 })
  },
  loose: [
    // O imperador ardendo em febre atrás da sudare.
    [11, (at, _, scene) => scene.s < 4 && take('groan-man', 2, 1.8, { at, rate: vary(1.05), gain: 0.07, pan: -0.05, wet: 0.4, attack: 0.1, muffle: 1600 })],
  ],
}
export default score
