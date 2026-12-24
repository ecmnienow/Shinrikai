import { duck, noise, sample, take, thump } from '../../sound'
import { dragonCues, stepOf } from '../dragonFoley'
import { fall, lightning, smack, vary } from '../foley'
import type { Scene, Score } from '../score'

// A fazenda dos Gardner em junho: pássaros, galinhas, o cachorro e o martelo do professor na pedra; depois a tempestade.
// A noite da Cor é sem vento: os grilos somem com a terra que seca, e sobra um zumbido de vidro. Ela não é bicho e não
// ruge: canta, chia e suga, e o corpo que veste é madeira morta e cinza.
const STEPS = 24
const LURE = 3
const HEART = 7
const FEVER = 12
const FADE = 19
const stage = (scene: Scene) => stepOf(scene, STEPS)
const awake = (scene: Scene) => stage(scene) >= LURE && scene.s < 4

/** A voz: bordas de taça desafinadas entre si, que batem, e as cordas geladas que crescem e cortam. Mais aguda na febre. */
function cry(at: number, pan: number, n: number, gain = 0.4, dur = 1.8) {
  const pitch = n >= FADE ? 1.1 : n >= FEVER ? 0.9 : 0.72
  ;[1, 1.06, 1.49].forEach((k, i) => sample('glass-sing', { at, offset: i * 2.5, rate: pitch * k, rateTo: pitch * k * (i === 2 ? 1.25 : 0.88), dur, gain: gain * (0.5 - i * 0.12), pan: pan + (i - 1) * 0.25, wet: 0.65, attack: dur * 0.15, fade: dur * 0.5 }))
  take('strings-rise', 2, 3.9, { at: at - 0.1, rate: 3 / dur, gain: gain * 0.5, pan, wet: 0.5, fade: 0.05, muffle: 4500 })
  sample('strings-eerie', { at, offset: Math.random() * 5, rate: pitch * 0.5, dur, gain: gain * 0.6, pan, wet: 0.5, attack: 0.1, fade: dur * 0.6, muffle: 2200 })
}
const wood = (at: number, pan: number, gain: number, rate = 0.8) => take('wood-crack', 3, 0.8, { at, rate: vary(rate, 0.12), gain, pan, wet: 0.3 })
/** Cinza e casca que escorrem. */
const ash = (at: number, pan: number, gain: number) => take('snow-fall', 2, 1.6, { at, rate: vary(0.9), gain, pan, wet: 0.3 })
const creak = (at: number, pan: number, gain: number, rate = 0.7) => take('wood-creak', 4, 2.3, { at, rate: vary(rate, 0.12), gain, pan, wet: 0.45, attack: 0.05, fade: 0.5 })

/** Macieira ou vaca que se desfaz em cinza. */
function crumble(at: number, pan: number) {
  creak(at, pan, 0.12, 0.6)
  wood(at + 0.4, pan, 0.15)
  ash(at + 0.55, pan, 0.2)
}
/** Muro, chaminé ou boca do poço. */
function tumble(at: number, pan: number) {
  take('stone-break', 3, 1.3, { at, rate: 0.7, gain: 0.2, pan, wet: 0.35 })
  sample('stones-clatter', { at: at + 0.15, rate: 0.7, dur: 1.5, gain: 0.14, pan, wet: 0.35, fade: 1 })
}
/** Construção de tábua que vem abaixo. */
function collapse(at: number, pan: number) {
  creak(at, pan, 0.18, 0.5)
  ;[0.5, 0.75, 0.95, 1.2].forEach((dt, k) => wood(at + dt, pan, 0.28 - k * 0.04, 0.5 + k * 0.08))
  fall(at + 1, 0.9, pan)
  ash(at + 1.1, pan, 0.16)
}
/** O que cai na fazenda em cada degrau, e de que lado (o cronograma está em Gardner.tsx). */
const FARM: Record<number, [(at: number, pan: number) => void, number]> = {
  4: [crumble, 0.6], 6: [collapse, 0.6], 8: [tumble, -0.4], 11: [tumble, -0.6], 13: [(at, pan) => wood(at, pan, 0.32, 0.6), -0.1], 14: [collapse, 0.6],
  15: [crumble, -0.7], 16: [crumble, 0.4], 17: [collapse, -0.6], 18: [crumble, 0.7], 20: [collapse, -0.4], 21: [crumble, 0.7], 22: [crumble, 0.5], 23: [tumble, -0.1],
}

const score: Score = {
  files: ['anvil', 'birds-field', 'cow-moo', 'crickets', 'crystal', 'dog-bark', 'doom', 'drip', 'fire-roar', 'flies', 'gate-creak', 'glass-sing', 'gurgle', 'hens', 'hoof', 'horse-whinny', 'ice-shatter', 'insects-field', 'leaves', 'paper', 'plunge', 'rain-heavy', 'sea-cave', 'shout-man', 'snow-fall', 'splash', 'steam', 'step-wood', 'stone-break', 'stones-clatter', 'strings-eerie', 'strings-rise', 'thud', 'thunder-crack', 'thunder-roll', 'wind-gust', 'wind-howl', 'wind-ruin', 'wood-crack', 'wood-creak'],
  beds: (scene) => {
    const n = stage(scene)
    // A charneca cinza não tem mais som; os grilos cantam do outro lado do morro.
    if (scene.s === 4) return [{ file: 'crickets', gain: 0.007, muffle: 3500, wet: 0.6 }, { file: 'wind-ruin', gain: 0.02, rate: 0.7, muffle: 900 }]
    if (n === 0) return [{ file: 'birds-field', gain: 0.065, pan: 0.3 }, { file: 'insects-field', gain: 0.026, pan: -0.3 }]
    if (n === 1) return [{ file: 'crickets', gain: 0.03, muffle: 6000 }, { file: 'glass-sing', gain: 0.008, rate: 0.6, pan: 0.35, wet: 0.6, muffle: 2000 }]
    if (n === 2) return [{ file: 'rain-heavy', gain: 0.085 }, { file: 'wind-howl', gain: 0.045, rate: 0.85, muffle: 2500 }, { file: 'glass-sing', gain: 0.012, rate: 0.65, pan: 0.35, wet: 0.6, muffle: 2200 }]
    const [hum, rate] = n >= FADE ? [0.012, 0.95] : n >= FEVER ? [0.022, 0.72] : [0.015, 0.55]
    return [
      { file: 'glass-sing', gain: hum, rate, wet: 0.6, muffle: 2400 },
      { file: 'strings-eerie', gain: hum * 1.2, rate: rate * 0.4, wet: 0.5, muffle: 1200 },
      { file: 'sea-cave', gain: 0.022, rate: 0.5, pan: -0.12, wet: 0.5, muffle: 700 },
      { file: 'flies', gain: 0.03, rate: 0.9, pan: 0.2, muffle: 4000 },
      { file: 'crickets', gain: Math.max(0, 0.016 - n * 0.0013), pan: -0.6, wet: 0.3, muffle: 4500 },
    ]
  },
  smil: dragonCues({
    // Casca oca pisando em capim seco: estala por fora e quase não pesa.
    step: (at, pan, weight) => {
      take('leaves', 4, 1.35, { at: at - 0.03, rate: vary(0.8), dur: 0.35, gain: 0.09 * weight, pan, wet: 0.15, fade: 0.2 })
      thump(at, 1.2, 0.12 * weight, pan, 0.2)
      wood(at + 0.02, pan, 0.035 * weight, 1)
    },
    // Ela não sopra, suga: o ar entra na boca, crescendo até cortar.
    breath: (at, pan, scene) => {
      take('strings-rise', 2, 3.9, { at: at - 0.2, rate: 2, gain: 0.16, pan, wet: 0.5, fade: 0.05, muffle: 5000 })
      noise({ at, color: 'pink', filter: 'bandpass', from: 500, to: 2600, q: 0.8, dur: 1.5, attack: 1, gain: 0.1, pan, wet: 0.35 })
      cry(at + 0.1, pan, stage(scene), 0.2, 1.4)
      duck(0.3, 1.2, at)
    },
    // Película de bolha de sabão sobre galhos.
    beat: (at, pan) => {
      take('wind-gust', 4, 2.5, { at: at - 0.3, rate: 1.7, dur: 0.9, gain: 0.13, pan, wet: 0.4, fade: 0.4 })
      sample('glass-sing', { at, offset: Math.random() * 8, rate: 1.2, rateTo: 0.8, dur: 0.6, gain: 0.05, pan, wet: 0.6, attack: 0.08, fade: 0.4 })
      wood(at, pan, 0.07, 1.1)
    },
    fold: (at, pan) => creak(at, pan, 0.04, 1.3),
  }),
  css: [
    // ——— O quintal, em junho ———
    ['meteor-tap', 0.6, (at, pan, scene) => stage(scene) === 0 && take('anvil', 4, 0.85, { at, rate: vary(1.25, 0.04), gain: 0.05, pan, wet: 0.2, dur: 0.4, muffle: 3500 })],
    ['meteor-bark', 0.45, (at, pan, scene) => stage(scene) < 2 && take('dog-bark', 3, 0.8, { at, rate: vary(1), gain: stage(scene) ? 0.1 : 0.055, pan, wet: 0.25 }), 2],
    ['meteor-peck', 0.62, (at, pan, scene) => stage(scene) === 0 && sample('hens', { at, offset: Math.random() * 3, dur: 0.6, rate: vary(1), gain: 0.03, pan, wet: 0.15, attack: 0.05, fade: 0.2 }), 2.5],
    ['meteor-write', 0, (at, pan, scene) => stage(scene) === 0 && take('paper', 4, 0.75, { at, rate: 1.4, dur: 0.2, gain: 0.012, pan, wet: 0.1 }), 1.4],
    ['meteor-steam', 0.05, (at, pan, scene) => stage(scene) < LURE && sample('steam', { at, offset: 1 + Math.random(), dur: 1, rate: 0.9, gain: 0.016, pan, wet: 0.2, attack: 0.3, fade: 0.6 }), 2.4],
    ['gardner-graze', 0.7, (at, pan, scene) => stage(scene) < 16 && take('cow-moo', 3, 2, { at, rate: vary(awake(scene) ? 0.75 : 0.95), gain: 0.028, pan, wet: 0.6, muffle: 1800 }), 13],
    // A tempestade: os raios procuram a pedra, um atrás do outro; o cavalo empina e as folhas dele voam.
    ['meteor-bolt', 0, (at, pan, scene) => stage(scene) === 2 && lightning(at, 0.4, pan), 3],
    ['meteor-rear', 0.15, (at, pan, scene) => stage(scene) === 2 && sample('horse-whinny', { at, rate: vary(1), gain: 0.09, pan, wet: 0.35 }), 5],
    ['meteor-rear', 0.58, (at, pan, scene) => stage(scene) === 2 && [0, 0.1].forEach((dt) => take('hoof', 8, 0.32, { at: at + dt, rate: 0.7, gain: 0.08, pan, wet: 0.2, muffle: 2500 }))],
    ['bio-fling', 0.05, (at, pan, scene) => stage(scene) === 2 && take('paper', 4, 0.75, { at, rate: vary(1.1), gain: 0.03, pan, wet: 0.2 }), 1.6],

    // ——— O último raio; a pedra estoura, a Cor corre até o poço e o poço explode (5,2 s) ———
    ['meteor-final', 0, (at, pan) => lightning(at, 0, pan)],
    ['cosmic-shock', 0, (at, pan, scene) => {
      if (scene.s === 4) return
      take('stone-break', 3, 1.3, { at, rate: 0.6, gain: 0.45, pan, wet: 0.4 })
      take('ice-shatter', 3, 0.95, { at: at + 0.02, rate: 0.7, gain: 0.25, pan, wet: 0.45 })
      cry(at, pan, FEVER, 0.35, 1)
    }],
    ['meteor-flow', 0, (at, pan) => {
      sample('strings-eerie', { at, rate: 0.6, rateTo: 1.3, dur: 0.8, gain: 0.16, pan, wet: 0.5, attack: 0.05, fade: 0.2 })
      sample('steam', { at, offset: 0.8, dur: 0.8, rate: 1.6, gain: 0.1, pan, wet: 0.3, attack: 0.1, fade: 0.3 })
    }, 0.5],
    ['meteor-geyser', 0, (at, pan) => {
      sample('plunge', { at: at - 0.1, rate: 0.7, gain: 0.35, pan, wet: 0.45 })
      sample('splash', { at: at + 0.05, rate: 0.75, gain: 0.3, pan, wet: 0.45 })
      sample('doom', { at, rate: 0.6, gain: 0.35, pan, wet: 0.45 })
      duck(0.5, 2, at)
    }, 0.5],
    ['meteor-flee', 0.1, (at, pan) => take('shout-man', 2, 1.1, { at, rate: vary(1), gain: 0.05, pan, wet: 0.6, dur: 0.8, fade: 0.4, muffle: 2500 }), 0.4],
    ['cosmic-ooze', 0.12, (at, pan) => [0, 0.4, 0.8, 1.3, 1.8].forEach((dt, k) => {
      creak(at + dt, pan, 0.14, 0.75 - k * 0.07)
      wood(at + dt + 0.15, pan, 0.12, 0.8 - k * 0.06)
    }), 1],
    ['bio-roar', 0.1, (at, pan) => {
      cry(at, pan, LURE, 0.75, 3.4)
      cry(at + 0.1, pan, FEVER, 0.3, 2.6)
      collapse(at - 0.2, pan)
      duck(0.5, 3, at)
    }],
    ['bio-spread', 0.2, (at, pan) => take('wind-gust', 4, 2.5, { at, rate: 1, gain: 0.16, pan, wet: 0.5, dur: 1.6, fade: 0.8 }), 0.5],

    // ——— O golpe: a casca parte, a cinza cai e a Cor grita por dentro ———
    ['dragon-hit', 0, (at, pan, scene) => {
      const n = stage(scene)
      if (n === LURE || scene.s === 4) return
      if (n < LURE) {
        take('stone-break', 3, 1.3, { at, rate: 0.85, gain: 0.24, pan: 0.35, wet: 0.35 })
        cry(at + 0.1, 0.35, n, 0.16 + n * 0.06, 1.8)
        return
      }
      smack(at, 0.7, pan)
      wood(at + 0.01, pan, 0.4, 0.62)
      wood(at + 0.09, pan, 0.2, 1)
      ash(at + 0.12, pan, 0.18)
      cry(at + 0.04, pan, n, 0.3, 0.9)
      duck(0.35, 0.8, at)
    }],
    ['colour-shed', 0.78, (at, pan) => wood(at, pan, 0.06, 1.3), 0.12],
    ['colour-open', 0.1, (at, pan) => take('crystal', 3, 1.45, { at, rate: vary(0.8), gain: 0.05, pan, wet: 0.6 }), 0.15],
    // O coração, o glóbulo grande da pedra, e os outros, que boiam para fora e estouram.
    ['colour-beat', 0.12, (at, pan, scene) => stage(scene) >= HEART && [0, 0.13].forEach((dt, k) => thump(at + dt, 1.1, 0.1 - k * 0.035, pan, 0.2)), 0.5],
    ['colour-pop', 0.75, (at, pan) => {
      take('drip', 4, 0.3, { at, rate: vary(1.3), gain: 0.05, pan, wet: 0.4 })
      take('crystal', 3, 1.45, { at, rate: vary(1.5), gain: 0.018, pan, wet: 0.7 })
    }],
    ['colour-sift', 0.05, (at, pan, scene) => awake(scene) && take('leaves', 4, 1.35, { at, rate: vary(1.3), dur: 0.6, gain: 0.014, pan, wet: 0.2, attack: 0.1, fade: 0.4 }), 2.2],

    // ——— A fazenda ———
    ['gardner-gate', 0.1, (at, pan, scene) => awake(scene) && creak(at, pan, 0.028, 1), 2.5],
    ['gardner-gate', 0.99, (at, pan, scene) => awake(scene) && take('step-wood', 6, 0.5, { at, rate: 0.7, gain: 0.035, pan, wet: 0.35 })],
    ['gardner-vane', 0.3, (at, pan, scene) => awake(scene) && sample('gate-creak', { at, offset: Math.random() * 4, rate: 1.7, dur: 0.8, gain: 0.014, pan, wet: 0.5, attack: 0.15, fade: 0.4, muffle: 3500 }), 3],
    ['gardner-ripple', 0.05, (at) => take('strings-rise', 2, 3.9, { at, rate: 0.7, gain: 0.018, wet: 0.8, fade: 0.8, muffle: 1500 }), 5.5],
    ['meteor-rear', 0.12, (at, pan, scene) => awake(scene) && sample('horse-whinny', { at, rate: vary(0.95), gain: 0.05, pan, wet: 0.5, muffle: 3500 }), 6],
    ['gardner-bolt', 0, (at, pan) => {
      sample('horse-whinny', { at, rate: 1.05, gain: 0.1, pan, wet: 0.4 })
      for (let k = 0; k < 12; k++) take('hoof', 8, 0.32, { at: at + 0.2 + k * 0.11 + (k % 3) * 0.03, rate: vary(0.75), gain: 0.09 - k * 0.006, pan: pan - k * 0.05, wet: 0.3, muffle: 2500 })
      wood(at + 0.5, pan, 0.2, 0.7)
      take('thud', 3, 0.85, { at: at + 0.6, rate: 0.8, gain: 0.16, pan, wet: 0.3 })
    }, 1],
    ['gardner-flee', 0.05, (at, pan) => take('shout-man', 2, 1.1, { at, rate: vary(1), gain: 0.04, pan, wet: 0.7, dur: 0.7, fade: 0.4, muffle: 2000 }), 1.5],

    // ——— Ataques: suga o verde do chão, ou olha ———
    ['dragon-attack', 0, (at, pan, scene) => {
      if (!awake(scene)) return
      cry(at, pan - 0.2, stage(scene), 0.6, 2)
      creak(at, pan, 0.15, 0.6)
      duck(0.4, 1.6, at)
    }],
    ['colour-reach', 0.1, (at, pan) => {
      noise({ at, color: 'pink', filter: 'bandpass', from: 400, to: 3200, q: 0.8, dur: 1.2, attack: 0.95, gain: 0.26, pan, wet: 0.35 })
      take('gurgle', 4, 2.2, { at: at + 0.1, rate: 0.8, rateTo: 1.4, dur: 1.2, gain: 0.16, pan, wet: 0.4, attack: 0.3, fade: 0.1 })
    }, 1],
    ['colour-drain', 0.1, (at, pan) => take('leaves', 4, 1.35, { at, rate: vary(1.1), dur: 0.9, gain: 0.12, pan, wet: 0.2, attack: 0.1, fade: 0.3 }), 0.25],
    ['colour-gaze', 0.05, (at, pan) => sample('strings-eerie', { at, offset: 1, rate: 0.5, rateTo: 1.4, dur: 1.3, gain: 0.24, pan, wet: 0.6, attack: 0.25, fade: 0.5, muffle: 4000 }), 1],
    ['colour-whirl', 0.05, (at, pan) => {
      take('wind-gust', 4, 2.5, { at, rate: 1.5, gain: 0.2, pan, wet: 0.35, dur: 1.2, fade: 0.6 })
      ash(at + 0.3, pan, 0.16)
    }, 1],

    // ——— Derrota: a coluna sobe, fura as nuvens, e a casca desmorona ———
    ['colour-column', 0, (at) => {
      sample('strings-eerie', { at, rate: 0.35, rateTo: 1.5, dur: 4.6, gain: 0.26, wet: 0.7, attack: 0.5, fade: 2.2, muffle: 4500 })
      sample('glass-sing', { at: at + 0.3, rate: 0.5, rateTo: 1.9, dur: 4.2, gain: 0.14, pan: 0.2, wet: 0.7, attack: 0.8, fade: 2 })
      sample('fire-roar', { at, rate: 0.5, dur: 4.5, gain: 0.22, wet: 0.4, attack: 0.4, fade: 3, muffle: 1200 })
      duck(0.5, 4, at)
    }, 3],
    ['colour-crumble', 0.1, (at, pan) => {
      ;[0, 0.3, 0.55, 0.9, 1.3, 1.7].forEach((dt, k) => wood(at + dt, pan, 0.32 - k * 0.04, 0.5 + k * 0.06))
      fall(at + 1.3, 0.8, pan)
      ;[0.4, 1.2, 2].forEach((dt) => ash(at + dt, pan, 0.24))
      sample('stones-clatter', { at: at + 1.4, rate: 0.9, dur: 1.6, gain: 0.08, pan, wet: 0.3, fade: 1.2 })
    }],
    ['gardner-hole', 0.15, (at) => sample('thunder-roll', { at, rate: 0.6, gain: 0.14, wet: 0.6, attack: 0.5, fade: 3, muffle: 900 })],
  ],
  react(scene, was) {
    const [n, before] = [stage(scene), stage(was)]
    if (n <= before || before < LURE || n >= STEPS) return
    const down = FARM[n]
    down?.[0](0.25, down[1])
    // A asa de lá e, na faixa seguinte, a cauda: galho seco e cinza no chão.
    if (scene.s !== was.s && scene.s > 1) {
      wood(0.05, 0.2, 0.3, 0.5)
      fall(0.8, 0.6, 0.2)
      ash(0.85, 0.2, 0.2)
    }
  },
  loose: [
    // As árvores arranham o céu sem vento nenhum, e o poço engole.
    [4.5, (at, _, scene) => awake(scene) && creak(at, Math.random() * 1.6 - 0.8, 0.035, 0.6)],
    [9, (at, _, scene) => awake(scene) && take('gurgle', 4, 2.2, { at, rate: 0.55, gain: 0.05, pan: -0.12, wet: 0.7, attack: 0.1, fade: 1, muffle: 1500 })],
  ],
}
export default score
