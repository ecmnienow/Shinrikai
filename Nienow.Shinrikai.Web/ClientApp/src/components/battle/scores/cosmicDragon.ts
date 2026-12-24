import { duck, noise, sample, take, thump } from '../../sound'
import { dragonCues, stepOf } from '../dragonFoley'
import { fall, mass, smack, swing, vary } from '../foley'
import type { Scene, Score } from '../score'

// O culto no pântano: sapos, fogueiras, o tambor e a reza na garganta, até a polícia atirar e o ídolo estourar. Depois,
// R'lyeh: mar de pedra, ronco de fundo de oceano e lama que respira. A voz dele não é de bicho de terra: é um chamado de
// nevoeiro lento demais, com água na garganta. No fim o mar cobre tudo, e o que fica é o fundo.
const STEPS = 24
const LURE = 3
const stage = (scene: Scene) => stepOf(scene, STEPS)
const awake = (scene: Scene) => stage(scene) >= LURE && scene.s < 4

/** O chamado: a buzina de nevoeiro três vezes mais lenta, que afunda no fim, e a garganta alagada por baixo. */
function call(at: number, pan: number, gain = 0.5, dur = 3, rate = 0.42) {
  sample('foghorn', { at, offset: 0.1, rate: vary(rate, 0.05), rateTo: rate * 0.8, dur, gain, pan, wet: 0.6, attack: 0.25, fade: dur * 0.5, muffle: 1600 })
  sample('growl-wet', { at: at + 0.1, offset: Math.random() * 2, rate: vary(0.42), dur, gain: gain * 0.7, pan, wet: 0.4, attack: 0.2, fade: dur * 0.4, muffle: 3500 })
  take('gurgle', 4, 2.2, { at: at + 0.15, rate: 0.5, gain: gain * 0.25, pan, wet: 0.35, dur, attack: 0.2, fade: 0.8 })
  mass(at, dur, gain, pan)
}
const slime = (at: number, pan: number, gain: number, rate = 0.6) => take('squelch', 6, 0.8, { at, rate: vary(rate, 0.12), gain, pan, wet: 0.25 })
/** Bloco ciclópico que tomba: raspa na base e bate na lama e na água. */
function block(at: number, pan: number, size = 1) {
  take('stone-break', 3, 1.3, { at, rate: vary(0.42), gain: 0.3 * size, pan, wet: 0.45, muffle: 4000 })
  thump(at, 2.6, 0.35 * size, pan, 0.4)
  sample('plunge', { at: at + 0.05, rate: 0.6, gain: 0.18 * size, pan, wet: 0.4 })
  sample('stones-clatter', { at: at + 0.25, offset: Math.random(), rate: 0.45, dur: 1.6, gain: 0.08 * size, pan, wet: 0.4, attack: 0.1, fade: 1.2, muffle: 2500 })
}

const score: Score = {
  files: ['boil', 'boom-2', 'bubbles', 'cloth-flap', 'deep-water', 'doom', 'drip', 'fire', 'foghorn', 'growl-wet', 'gull', 'gun-revolver', 'gurgle', 'ice-strings', 'mud-bubbles', 'plunge', 'sea-rocks', 'shout-man', 'splash-small', 'splat', 'squelch', 'steam', 'steam-puff', 'step-stone', 'step-wet', 'stone-break', 'stone-grind', 'stones-clatter', 'strings-eerie', 'strings-rise', 'swamp-night', 'swoosh', 'taiko', 'throat-song', 'thud', 'wade', 'wave-break', 'wet-cloth', 'wings-takeoff'],
  beds: (scene) => {
    const n = stage(scene)
    if (scene.s === 4) return [{ file: 'deep-water', gain: 0.045, rate: 0.55, muffle: 700 }, { file: 'sea-rocks', gain: 0.018, rate: 0.7, muffle: 900 }]
    if (n < LURE) return [
      { file: 'swamp-night', gain: [0.04, 0.025, 0.012][n], muffle: 5000 },
      { file: 'fire', gain: 0.035, rate: 0.9, muffle: 4000 },
      { file: 'throat-song', gain: 0.03 + n * 0.012, rate: 0.9 - n * 0.05, wet: 0.5, muffle: 1500 },
      { file: 'deep-water', gain: n * 0.03, rate: 0.5, muffle: 400 },
    ]
    return [
      { file: 'sea-rocks', gain: 0.032 + scene.s * 0.008, rate: 0.75, pan: -0.3, muffle: 3000 },
      { file: 'deep-water', gain: 0.03, rate: 0.5, muffle: 600 },
      { file: 'mud-bubbles', gain: 0.016, rate: 0.7, pan: 0.3, muffle: 3500 },
      // Com as estrelas sangrando por dentro dele, um zumbido que não vem de lugar nenhum; mais alto quando o corpo vira céu.
      ...(n >= 12 ? [{ file: 'strings-eerie' as const, gain: n >= 19 ? 0.03 : 0.014, rate: n >= 19 ? 0.42 : 0.3, wet: 0.7, muffle: 1400 }] : []),
    ]
  },
  smil: dragonCues({
    // Pisa mole, como ventosa: a lama cede, gruda e solta.
    step: (at, pan, weight) => {
      slime(at, pan, 0.1 * weight, 0.5)
      thump(at, 1.8, 0.15 * weight, pan, 0.2)
      take('step-wet', 6, 0.45, { at: at + 0.22, rate: vary(0.5), gain: 0.05 * weight, pan, wet: 0.2 })
    },
    // Não é fogo: vômito de luz e água funda.
    breath: (at, pan) => {
      sample('boil', { at, offset: Math.random() * 4, rate: 0.7, rateTo: 0.5, dur: 1.5, gain: 0.22, pan, wet: 0.4, attack: 0.08, fade: 0.8 })
      take('gurgle', 4, 2.2, { at: at - 0.2, rate: 0.6, gain: 0.2, pan, wet: 0.35, dur: 2, fade: 0.7 })
      sample('growl-wet', { at: at - 0.3, offset: 1, rate: 0.5, dur: 2, gain: 0.2, pan, wet: 0.4, attack: 0.15, fade: 0.8, muffle: 3000 })
      duck(0.3, 1.2, at)
    },
    // Membrana encharcada, estreita: bate pesada e pinga.
    beat: (at, pan) => {
      take('wet-cloth', 4, 1.75, { at: at - 0.1, rate: vary(0.55), dur: 0.9, gain: 0.16, pan, wet: 0.4, fade: 0.5 })
      take('cloth-flap', 5, 0.8, { at, rate: vary(0.3), gain: 0.16, pan, wet: 0.4, muffle: 1600 })
      mass(at, 0.6, 0.5, pan)
    },
    fold: (at, pan) => slime(at, pan, 0.045, 0.5),
  }),
  css: [
    // ——— O pântano ———
    // O tambor, e os pés do culto caindo junto com ele.
    ['bayou-drum', 0.1, (at, pan) => take('taiko', 4, 1.7, { at, rate: vary(1.15, 0.03), dur: 0.55, gain: 0.075, pan, wet: 0.35, fade: 0.4, muffle: 1800 }), 0.3],
    ['bayou-dance', 0.98, (at, pan) => take('step-wet', 6, 0.45, { at, rate: vary(0.9), gain: 0.028, pan, wet: 0.3, muffle: 2500 }), 0.4],
    ['bayou-gas', 0.5, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(0.5), gain: 0.022, pan, wet: 0.4 }), 2.5],
    ['bayou-fly', 0.02, (at, pan) => take('wings-takeoff', 3, 1.7, { at, rate: 0.7, gain: 0.06, pan, wet: 0.4, muffle: 3000 })],
    ['bayou-shot', 0.01, (at, pan) => take('gun-revolver', 4, 1, { at, rate: vary(0.9), gain: 0.085, pan, wet: 0.55, muffle: 3200 }), 1.2],
    ['bayou-swell', 0.9, (at, pan) => take('wade', 3, 1.1, { at, rate: 0.5, gain: 0.06, pan, wet: 0.35, muffle: 1800 }), 2],
    ['bayou-rise', 0, (at, pan) => {
      slime(at, pan, 0.14, 0.5)
      take('splash-small', 6, 0.8, { at: at + 0.1, rate: 0.6, gain: 0.1, pan, wet: 0.35 })
    }, 0.2],
    // As estrelas entram na fila: a pedra do céu também range.
    ['bayou-gather', 0, (at) => take('ice-strings', 4, 3.8, { at, rate: 0.35, gain: 0.07, wet: 0.8, attack: 0.6, fade: 2, muffle: 1300 }), 3],

    // ——— O ídolo estoura (5,2 s) ———
    ['bayou-flare', 0.1, (at) => take('strings-rise', 2, 3.9, { at: at - 0.3, rate: 1.6, gain: 0.2, wet: 0.5, dur: 1.2, fade: 0.1, muffle: 5000 })],
    ['bayou-flash', 0, (at) => {
      take('stone-break', 3, 1.3, { at, rate: 0.5, gain: 0.5, wet: 0.45 })
      sample('doom', { at, rate: 0.6, gain: 0.45, wet: 0.45 })
      sample('stones-clatter', { at: at + 0.3, rate: 0.6, dur: 1.6, gain: 0.14, wet: 0.4, fade: 1.2 })
      duck(0.7, 3, at)
    }],
    ['bayou-tear', 0.3, (at, pan) => {
      take('ice-strings', 4, 3.8, { at, rate: vary(0.6), gain: 0.14, pan, wet: 0.7, dur: 1.3, fade: 0.9 })
      take('wet-cloth', 4, 1.75, { at, rate: 0.9, dur: 0.5, gain: 0.12, pan, wet: 0.4 })
    }, 0.05],
    ['bayou-splat', 0, (at, pan) => take('splat', 4, 0.65, { at, rate: vary(0.7), gain: 0.13, pan, wet: 0.3 }), 0.1],
    ['bayou-tether', 0.85, (at, pan) => slime(at, pan, 0.12, 0.8), 0.08],
    ['bayou-flee', 0.15, (at, pan) => take('shout-man', 2, 1.1, { at, rate: vary(1), gain: 0.035, pan, wet: 0.7, dur: 0.8, fade: 0.4, muffle: 2000 }), 0.5],
    // O corpo escorre do lugar do ídolo e incha; e o urro, quando o crânio se ergue.
    ['cosmic-ooze', 0.1, (at, pan) => {
      sample('mud-bubbles', { at, offset: 2, rate: 0.5, dur: 2.2, gain: 0.22, pan, wet: 0.35, attack: 0.3, fade: 0.8 })
      ;[0, 0.35, 0.75, 1.2, 1.7].forEach((dt, k) => slime(at + dt, pan, 0.16 + k * 0.02, 0.6 - k * 0.05))
    }, 1],
    ['bio-roar', 0.12, (at, pan) => {
      call(at, pan, 0.8, 4, 0.36)
      duck(0.5, 3.5, at)
    }],
    ['bio-spread', 0.2, (at, pan) => take('cloth-flap', 5, 0.8, { at, rate: 0.28, gain: 0.2, pan, wet: 0.45 }), 0.5],
    // A porta da tumba escancara em diagonal e cospe o que estava dentro.
    ['rlyeh-swing', 0.25, (at, pan) => sample('stone-grind', { at, offset: 5.2, rate: 0.45, dur: 2.4, gain: 0.26, pan, wet: 0.6, attack: 0.1, fade: 1.2, muffle: 2200 }), 1],
    ['rlyeh-spew', 0, (at, pan) => take('splat', 4, 0.65, { at, rate: vary(0.6), gain: 0.1, pan, wet: 0.4 }), 0.2],

    // ——— O golpe ———
    ['dragon-hit', 0, (at, pan, scene) => {
      const n = stage(scene)
      if (n === LURE || scene.s === 4) return
      if (n < LURE) {
        take('stone-break', 3, 1.3, { at, rate: vary(0.65), gain: 0.26, wet: 0.5 })
        call(at + 0.2, 0, 0.14 + n * 0.05, 3, 0.33)
        duck(0.3, 1.5, at)
        return
      }
      // Couro de polvo: o tapa afunda, o icor espirra e a dor vem de baixo d'água.
      smack(at, 0.9, pan)
      take('splat', 4, 0.65, { at: at + 0.01, rate: vary(0.62), gain: 0.34, pan, wet: 0.3 })
      slime(at + 0.12, pan, 0.18, 0.7)
      call(at + 0.08, pan - 0.2, 0.32, 1.3, 0.6)
      duck(0.4, 0.8, at)
      // Já é céu por dentro: o golpe racha o ar como vidro.
      if (n >= 19) take('ice-strings', 4, 3.8, { at, rate: vary(0.8), gain: 0.12, pan, wet: 0.7, dur: 1.1, fade: 0.8 })
    }],
    // A tinta que o sifão solta, e o olho que se abre.
    ['cosmic-ink', 0.02, (at, pan, scene) => awake(scene) && sample('steam', { at, offset: 1, rate: 0.6, dur: 0.8, gain: 0.05, pan, wet: 0.3, attack: 0.05, fade: 0.6, muffle: 2200 }), 1],
    ['cosmic-open', 0.1, (at, pan, scene) => awake(scene) && slime(at, pan, 0.1, 1.1), 0.12],
    // Tentáculos, guelras, icor: de vez em quando.
    ['cosmic-writhe', 0, (at, pan) => slime(at, pan, 0.03, 0.8), 1.7],
    ['cosmic-gill', 0.5, (at, pan, scene) => awake(scene) && sample('growl-wet', { at, offset: Math.random() * 4, rate: 0.6, dur: 0.8, gain: 0.028, pan, wet: 0.2, attack: 0.25, fade: 0.4, muffle: 1500 }), 4],
    ['bio-drip', 0.95, (at, pan, scene) => awake(scene) && take('drip', 4, 0.3, { at, rate: vary(0.6), gain: 0.028, pan, wet: 0.35 }), 0.7],
    ['bio-jet', 0.75, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(0.8), gain: 0.022, pan, wet: 0.35 }), 0.5],

    // ——— A cidade cai ———
    ['rlyeh-drop', 0.98, (at, pan) => {
      take('step-stone', 5, 0.36, { at, rate: vary(0.5), gain: 0.18, pan, wet: 0.45 })
      slime(at + 0.02, pan, 0.05, 0.5)
    }, 0.1],
    ['rlyeh-topple', 0, (at, pan) => sample('stone-grind', { at, offset: 5.3, rate: 0.6, dur: 1.2, gain: 0.14, pan, wet: 0.5, attack: 0.2, fade: 0.2, muffle: 2000 }), 0.3],
    ['rlyeh-topple', 0.98, (at, pan) => block(at, pan), 0.3],
    ['rlyeh-collapse', 0.95, (at, pan) => block(at, pan, 0.8), 0.3],
    // O ângulo que se torce: nem pedra nem metal.
    ['rlyeh-twist', 0.1, (at, pan) => take('ice-strings', 4, 3.8, { at, rate: 0.3, gain: 0.2, pan, wet: 0.75, attack: 0.1, fade: 2, muffle: 2400 }), 1],
    ['rlyeh-rise', 0, (at, pan) => {
      take('wave-break', 3, 3, { at, rate: 0.6, gain: 0.16, pan, wet: 0.5, muffle: 2200 })
      call(at + 0.5, pan, 0.12, 3, 0.5)
    }, 1],
    ['rlyeh-scatter', 0.05, (at, pan) => [0, 0.5, 1.1].forEach((dt) => take('gull', 3, 1.3, { at: at + dt, rate: vary(0.95), gain: 0.05, pan: pan - dt * 0.3, wet: 0.5 })), 2],
    // Respiro de lama, ondas nas pedras, o vapor do Alert ao longe.
    ['rlyeh-gas', 0.05, (at, pan, scene) => awake(scene) && take('gurgle', 4, 2.2, { at, rate: vary(0.7), dur: 0.8, gain: 0.03, pan, wet: 0.35, attack: 0.05, fade: 0.5 }), 3],
    ['rlyeh-break', 0.3, (at, pan, scene) => awake(scene) && take('wave-break', 3, 3, { at, rate: vary(0.8), gain: 0.035, pan, wet: 0.35, attack: 0.3, fade: 1, muffle: 2500 }), 5],
    ['rlyeh-smoke', 0, (at, pan, scene) => stage(scene) >= LURE && take('steam-puff', 3, 0.95, { at, rate: 0.9, gain: 0.02, pan, wet: 0.6, muffle: 1500 }), 1],
    ['rlyeh-wheel', 0.3, (at, pan, scene) => awake(scene) && stage(scene) < 6 && take('gull', 3, 1.3, { at, rate: vary(0.9), gain: 0.02, pan, wet: 0.6 }), 4],

    // ——— Ataque: o chamado, os tentáculos que rompem o chão e o miasma ———
    ['dragon-attack', 0, (at, pan, scene) => {
      if (!awake(scene)) return
      call(at, pan - 0.2, 0.62, 2.6, 0.45)
      swing(at + 0.15, 1, pan - 0.3, 0.14)
      duck(0.5, 2, at)
    }],
    ['cosmic-erupt', 0.02, (at, pan) => {
      take('stone-break', 3, 1.3, { at, rate: vary(0.75), gain: 0.14, pan, wet: 0.3, dur: 0.6 })
      slime(at + 0.03, pan, 0.26, 0.45)
      thump(at, 1.4, 0.2, pan)
    }, 0.06],
    ['cosmic-erupt', 0.7, (at, pan) => slime(at, pan, 0.14, 0.6), 0.1],

    // ——— Derrota: estoura como uma bexiga, a cidade afunda em 7 s e o Alert foge ———
    ['cosmic-pop', 0, (at) => {
      take('splat', 4, 0.65, { at, rate: 0.4, gain: 0.6, wet: 0.4 })
      sample('boom-2', { at, rate: 0.6, gain: 0.35, wet: 0.45, dur: 3, fade: 2, muffle: 1500 })
      sample('steam', { at: at + 0.1, rate: 0.55, gain: 0.25, wet: 0.45, dur: 4, fade: 3 })
      ;[0.25, 0.4, 0.6, 0.85, 1.2].forEach((dt, k) => take('splat', 4, 0.65, { at: at + dt, rate: vary(0.7), gain: 0.2 - k * 0.03, pan: k % 2 ? 0.5 : -0.5, wet: 0.35 }))
      duck(0.7, 3, at)
    }],
    ['rlyeh-sink-deep', 0.05, (at) => {
      sample('stone-grind', { at, offset: 5.2, rate: 0.35, dur: 5.5, gain: 0.2, wet: 0.6, attack: 1, fade: 3, muffle: 900 })
      sample('boil', { at: at + 1, rate: 0.55, dur: 5, gain: 0.12, wet: 0.4, attack: 1.5, fade: 3, muffle: 1500 })
    }, 5],
    ['cosmic-flood', 0.05, (at) => [0, 1.6, 3.4].forEach((dt, k) => take('wave-break', 3, 3, { at: at + dt, rate: 0.6, gain: 0.26 - k * 0.05, pan: k * 0.4 - 0.4, wet: 0.35 }))],
    ['cosmic-bubble', 0.6, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(0.45), gain: 0.03, pan, wet: 0.5 }), 0.8],
    ['rlyeh-flee', 0.1, (at, pan) => [0, 0.9, 1.7, 2.4, 3, 3.6].forEach((dt, k) => take('steam-puff', 3, 0.95, { at: at + dt, rate: 1, gain: 0.045 - k * 0.005, pan: pan + k * 0.12, wet: 0.6, muffle: 1800 }))],
  ],
  react(scene, was) {
    const [n, before] = [stage(scene), stage(was)]
    if (n <= before || before < LURE) return
    // Perde a asa de lá e depois a cauda: o rasgo e o peso mole no chão.
    if (n < STEPS && scene.s !== was.s) {
      take('wet-cloth', 4, 1.75, { at: 0.1, rate: 0.5, gain: 0.25, pan: 0.2, wet: 0.35 })
      take('splat', 4, 0.65, { at: 0.8, rate: 0.45, gain: 0.35, pan: 0.2, wet: 0.35 })
      fall(0.8, 0.9, 0.2)
    }
    // Com o icor violeta, e depois branco, o vazio respira pela primeira vez.
    if (n === 12 || n === 19) take('strings-rise', 2, 3.9, { at: 0.2, rate: 0.5, gain: 0.12, wet: 0.8, fade: 0.8, muffle: 1800 })
    if (n < STEPS) return
    call(0.03, -0.2, 0.5, 1.2, 0.6)
    noise({ at: 0.2, color: 'brown', filter: 'lowpass', from: 90, to: 40, dur: 6, attack: 1.5, hold: 2, gain: 0.3, wet: 0.3 })
  },
  loose: [
    // Longe, na água, alguma coisa responde.
    [14, (at, _, scene) => awake(scene) && call(at, Math.random() * 1.4 - 0.7, 0.07, 3.5, 0.3)],
    [6, (at, _, scene) => scene.s === 4 && sample('bubbles', { at, offset: Math.random() * 8, rate: 0.6, dur: 1.6, gain: 0.03, pan: Math.random() - 0.5, wet: 0.4, attack: 0.3, fade: 0.8, muffle: 1800 })],
  ],
}
export default score
