import { crackle, duck, noise, sample, take, thump } from '../../sound'
import { fall, lured, mass, smack, swing, vary } from '../foley'
import type { Cue, Scene, Score } from '../score'

// Só osso, terra e noite: ele não tem garganta nem pulmão. A voz são os dentes (gasha-gasha), o vento passando pelas
// costelas, os gemidos dos mortos que o formam e o zumbido que a lenda diz ouvir quem está perto.
// Enquanto sobe da cova (gasha-rise) os laços do corpo já rodam, mas ele ainda está enterrado: calados até ali (ms).
let risen = 0
const alive = (scene: Scene) => !lured(scene) && scene.s < 4 && performance.now() > risen
// O que ele ainda tem de força em cada faixa: o balanço, os fogos-fátuos e as almas minguam com ela.
const FORCE = [1, 0.8, 0.6, 0.4, 0]

/** Dentes enormes batendo: dois tamancos de madeira oca bem graves e o osso estalando. */
function clack(at: number, pan: number, gain: number) {
  sample('wood-block', { at, rate: vary(0.42, 0.06), gain, pan, wet: 0.4 })
  sample('wood-block', { at: at + 0.02, rate: vary(0.58, 0.08), gain: gain * 0.6, pan, wet: 0.4 })
  take('bones-crack', 4, 1.05, { at, dur: 0.18, rate: vary(0.7), gain: gain * 0.5, pan, wet: 0.4, fade: 0.1 })
}

/** Osso do tamanho de uma viga batendo: o estalo, o oco e o peso. */
function bone(at: number, pan: number, gain: number, rate = 0.6) {
  sample('wood-block', { at, rate: vary(rate * 0.8, 0.15), gain: gain * 0.8, pan, wet: 0.35 })
  take('wood-crack', 3, 0.8, { at, dur: 0.4, rate: vary(rate), gain: gain * 0.7, pan, wet: 0.35, fade: 0.2, muffle: 3200 })
}

/** O uivo no ataque: o vento pelo crânio oco, os mortos gemendo juntos e o zumbido que cresce. */
function wail(at: number, pan: number, size: number) {
  take('growl-hollow', 4, 2.65, { at, dur: 2.3, rate: vary(0.5, 0.05), gain: 0.44 * size, pan, wet: 0.5, attack: 0.08, fade: 1.1 })
  ;[0.5, 0.63].forEach((rate, k) => take('moan-dead', 3, 3.2, { at: at + k * 0.12, dur: 2.2, rate: vary(rate, 0.04), gain: 0.22 * size, pan: pan + k * 0.3 - 0.1, wet: 0.6, attack: 0.15, fade: 1.2 }))
  sample('strings-eerie', { at, offset: Math.random() * 3, dur: 2.4, rate: 0.9, gain: 0.07 * size, pan, wet: 0.6, attack: 0.5, fade: 1.2 })
  mass(at, 1.8, size, pan)
}

// Cada mão passa 40% do ciclo no ar e bate no mesmo lugar; a fase de cada uma vem de ARMS, no Gashadokuro.
const CYCLE = '.gasha animateTransform[type=translate][repeatCount=indefinite]'

const score: Score = {
  files: ['bones-break', 'bones-crack', 'bones-rattle', 'cricket-lone', 'crow', 'doom', 'fire-whoosh', 'frog', 'ghost-flame', 'growl-hollow', 'moan-dead', 'owl-hoot', 'paper', 'silk', 'step-dirt', 'stones-clatter', 'strings-eerie', 'swoosh', 'thud', 'wind-gust', 'wind-ruin', 'wings-takeoff', 'wood-block', 'wood-crack'],
  beds: (scene) => {
    const { s } = scene
    const wind = { file: 'wind-ruin' as const, rate: 0.8, wet: 0.2, muffle: 1600 }
    if (lured(scene)) return [{ ...wind, gain: 0.04 }, { file: 'cricket-lone', gain: 0.035, pan: -0.5, wet: 0.2, muffle: 7000 }]
    if (s === 4) return [{ ...wind, gain: 0.03 }]
    // Com ele de pé os grilos se calam, e fica o zumbido nos ouvidos, agudo e parado.
    return [
      { ...wind, gain: 0.05 + s * 0.012, muffle: 1300 },
      { file: 'strings-eerie', gain: 0.02 * FORCE[s] + 0.006, rate: 1.5, wet: 0.3 },
      ...(s < 3 ? [{ file: 'ghost-flame' as const, gain: 0.035 * FORCE[s], rate: 0.6, wet: 0.4, muffle: 1200 }] : []),
    ]
  },
  smil: [
    // As rajadas de dentes: a mandíbula fecha três vezes, no começo de cada volta.
    ...[0.1, 0.2, 0.3].map((when, k): Cue => ['.gasha-roar animateTransform', when, (at, pan, scene) => alive(scene) && clack(at, pan, (k === 0 ? 0.08 : 0.11) * (0.5 + FORCE[scene.s] / 2))]),
    // As mãos que se cravam no chão, uma de cada vez, e o corpo que range entre elas.
    ...([[0, -0.42, 1], [0.5, -0.31, 0.7]] as const).flatMap(([when, pan, weight]): Cue[] => [
      [CYCLE, when, (at, _, scene) => {
        if (!alive(scene)) return
        const force = weight * FORCE[scene.s]
        sample('doom', { at, dur: 1.2, rate: vary(0.8), gain: 0.07 * force, pan, wet: 0.35, fade: 0.8, muffle: 900 })
        take('step-dirt', 6, 0.55, { at, rate: vary(0.5), gain: 0.12 * force, pan, wet: 0.3 })
        bone(at + 0.02, pan, 0.08 * force, 0.65)
      }, 0.3],
      [CYCLE, (when + 0.68) % 1, (at, _, scene) => alive(scene) && take('bones-crack', 4, 1.05, { at, dur: 0.6, rate: vary(0.5), gain: 0.05 * weight, pan: pan + 0.3, wet: 0.4, fade: 0.3 }), 0.3],
    ]),
    // A derrota: a coluna quebra e o corpo desaba (55% dos 2,2 s); depois só o crânio rola.
    ['.gasha-fall', 0.01, (at) => sample('bones-break', { at: at + 0.02, offset: 1.6, dur: 1.4, rate: 0.6, gain: 0.45, pan: 0.2, wet: 0.45, fade: 0.6 }), 3],
    ['.gasha-fall', 0.53, (at) => {
      fall(at, 1.3, -0.1)
      sample('bones-rattle', { at, offset: 0.5, dur: 1.6, rate: 0.55, gain: 0.34, wet: 0.45, fade: 1.1 })
      sample('stones-clatter', { at: at + 0.05, dur: 1.4, rate: 0.6, gain: 0.16, wet: 0.4, fade: 1 })
      ;[0, 0.08, 0.17, 0.3].forEach((dt, k) => bone(at + dt, k * 0.3 - 0.5, 0.3 - k * 0.05, 0.5 + k * 0.06))
    }, 3],
    ...[0.66, 0.77, 0.87, 0.95].map((when, k): Cue => ['.gasha-fall', when, (at) => bone(at, -0.45 - k * 0.07, 0.2 - k * 0.04, 0.45), 3]),
  ],
  css: [
    // Isca: o mato e as persianas rasgadas no vento, os corvos na árvore morta, o sapo; no rolo, a magia em surdina.
    ['soma-sway', 0.5, (at, pan) => noise({ at, color: 'pink', filter: 'bandpass', from: 2600, to: 3800, q: 0.7, dur: 1.6, attack: 0.6, hold: 0.2, gain: 0.014, pan, wet: 0.2 }), 2.2],
    ['soma-sudare', 0.6, (at, pan) => take('silk', 4, 0.8, { at, rate: vary(0.55), gain: 0.03, pan, wet: 0.4, muffle: 2600 }), 3.2],
    ['soma-crow', 0.5, (at, pan, scene) => Math.random() < 0.18 && scene.s < 4 && take('crow', 3, 1.2, { at, rate: vary(0.9), gain: 0.035, pan, wet: 0.6, muffle: 2600 }), 3],

    // Os ossos do mato voam para a cova, a terra espirra e ele sobe, a mão, o tórax e o crânio.
    ['gasha-gather', 0.2, (at, pan) => bone(at, pan, 0.14, 1.1), 0.09],
    ['gasha-gather', 0.95, (at, pan) => take('bones-crack', 4, 1.05, { at, dur: 0.35, rate: vary(0.9), gain: 0.14, pan, wet: 0.4, fade: 0.15 }), 0.09],
    ['gasha-rise', 0.02, (at) => {
      risen = performance.now() + 2300
      sample('stones-clatter', { at: at + 0.4, dur: 2.2, rate: 0.5, gain: 0.26, pan: 0.35, wet: 0.4, attack: 0.5, fade: 0.8 })
      mass(at + 0.5, 2.3, 1.2, 0.3)
      sample('doom', { at: at + 0.85, rate: 0.6, gain: 0.45, pan: 0.35, wet: 0.45 })
      sample('bones-rattle', { at: at + 0.9, offset: 0.3, dur: 1.9, rate: 0.6, gain: 0.3, pan: 0.2, wet: 0.45, attack: 0.3, fade: 0.8 })
      ;[1.25, 1.56, 1.87, 2.24].forEach((dt, k) => bone(at + dt, 0.3 - k * 0.2, 0.26, 0.5))
      sample('strings-eerie', { at: at + 0.6, dur: 3.4, rate: 0.75, rateTo: 1.5, gain: 0.08, wet: 0.5, attack: 1.4, fade: 1.2 })
      wail(at + 2.3, -0.4, 1.1)
      fall(at + 2.55, 0.9, -0.5)
      duck(0.4, 3, at + 0.8)
    }, 3],
    ['gasha-clod', 0.95, (at, pan) => take('step-dirt', 6, 0.55, { at, dur: 0.3, rate: vary(0.9, 0.2), gain: 0.12, pan, wet: 0.3, fade: 0.15 }), 0.07],
    // Curado até a isca, ele afunda e os ossos se espalham de novo.
    ['gasha-sink', 0.02, (at) => {
      sample('stones-clatter', { at: at + 0.05, dur: 1.7, rate: 0.5, gain: 0.24, pan: 0.35, wet: 0.4, attack: 0.2, fade: 0.8 })
      sample('bones-rattle', { at: at + 0.05, offset: 1, dur: 1.5, rate: 0.6, gain: 0.22, pan: 0.2, wet: 0.45, attack: 0.05, fade: 0.8 })
      mass(at, 1.6, 0.9, 0.3)
    }, 2],
    ['gasha-scatter', 0.8, (at, pan) => bone(at, pan, 0.14, 1.1), 0.09],

    // Golpe: o osso racha e as lascas voam. Ataque: a mandíbula escancara, ele uiva e o miasma sai; o sapo coaxa.
    ['dragon-hit', 0.05, (at, pan, scene) => {
      if (lured(scene)) return
      smack(at, 0.9, pan)
      take('bones-crack', 4, 1.05, { at, rate: vary(0.65), gain: 0.5, pan, wet: 0.4 })
      bone(at, pan, 0.42, 0.55)
      sample('bones-rattle', { at: at + 0.06, offset: Math.random() * 2, dur: 0.8, rate: 0.75, gain: 0.2, pan, wet: 0.4, attack: 0.02, fade: 0.5 })
      duck(0.45, 0.9, at)
    }],
    ['gasha-chip', 0.72, (at, pan) => take('bones-crack', 4, 1.05, { at, dur: 0.2, rate: vary(1.6, 0.2), gain: 0.07, pan, wet: 0.35, fade: 0.1 }), 0.08],
    ['gasha-roar', 0.12, (at, pan, scene) => {
      if (lured(scene)) return
      bone(at, pan, 0.26, 0.5)
      wail(at + 0.03, pan, 0.75 + FORCE[scene.s] * 0.25)
      duck(0.4, 1.6, at)
    }],
    ['gasha-roar', 0.92, (at, pan, scene) => !lured(scene) && clack(at, pan, 0.32)],
    ['gasha-breath', 0.1, (at, pan) => take('wind-gust', 4, 2.5, { at, dur: 1.2, rate: 0.7, gain: 0.12, pan: pan - 0.2, wet: 0.4, attack: 0.15, fade: 0.7, muffle: 1500 }), 0.9],
    ['dragon-attack', 0.4, (at, pan, scene) => !lured(scene) && swing(at, 1.1, pan - 0.2, 0.2)],
    ['soma-croak', 0.25, (at, pan) => take('frog', 5, 0.42, { at, rate: vary(0.6), gain: 0.14, pan, wet: 0.4 })],
    ['soma-croak', 0.55, (at, pan) => take('frog', 5, 0.42, { at, rate: vary(0.55), gain: 0.12, pan, wet: 0.4 })],
    ['soma-read', 0.1, (at, pan) => {
      take('paper', 4, 0.75, { at, dur: 0.5, rate: vary(1), gain: 0.06, pan, wet: 0.35 })
      sample('strings-eerie', { at, offset: 2, dur: 1.2, rate: 2, gain: 0.04, pan, wet: 0.6, attack: 0.15, fade: 0.9 })
    }],
    ['soma-flinch', 0.2, (at, pan) => take('silk', 4, 0.8, { at, rate: vary(0.8), gain: 0.07, pan, wet: 0.35 })],

    // O corpo morto que se desfaz: torrões do tórax, raízes, as almas na fumaça das costas; a cada faixa, os ossos caem.
    ['gasha-crumb', 0.98, (at, pan, scene) => alive(scene) && take('step-dirt', 6, 0.55, { at, dur: 0.18, rate: vary(1.5, 0.2), gain: 0.03, pan, wet: 0.3, fade: 0.1 }), 0.5],
    ['gasha-soul', 0.12, (at, pan, scene) => alive(scene) && take('moan-dead', 3, 3.2, { at, dur: 3, rate: vary(0.8), gain: 0.028, pan, wet: 0.8, attack: 0.9, fade: 1.5, muffle: 1500 }), 3.5],
    ['gasha-onibi', 0.3, (at, pan, scene) => alive(scene) && take('fire-whoosh', 3, 1, { at, rate: vary(0.55), gain: 0.022, pan, wet: 0.5, attack: 0.2, fade: 0.5, muffle: 1800 }), 2.2],
    ['gasha-drop', 0.98, (at, pan, scene) => {
      if (lured(scene)) return
      bone(at, pan, 0.26, vary(0.7, 0.2))
      take('step-dirt', 6, 0.55, { at, rate: vary(0.7), gain: 0.12, pan, wet: 0.3 })
    }, 0.06],

    // Amanhece: o rolo arde no chão e os corvos levantam voo.
    ['soma-ember', 0.5, (at, pan) => crackle({ at, dur: 0.4, rate: 22, gain: 0.05, pan, wet: 0.2, from: 2800 }), 0.7],
    ['soma-crow-away', 0.02, (at, pan) => {
      take('wings-takeoff', 3, 1.7, { at, rate: vary(0.85), gain: 0.12, pan, wet: 0.4 })
      take('crow', 3, 1.2, { at: at + 0.25, rate: vary(0.95), gain: 0.12, pan, wet: 0.5 })
    }, 0.25],
  ],
  react(scene, was) {
    if (scene.s === 4 && was.s < 4) {
      // O encanto se rompe: os mortos que o formavam se calam e o zumbido some descendo.
      ;[0.4, 0.5, 0.63].forEach((rate, k) => take('moan-dead', 3, 3.2, { at: 0.1 + k * 0.25, dur: 4, rate, gain: 0.2, pan: k * 0.4 - 0.4, wet: 0.7, attack: 0.2, fade: 2 }))
      sample('strings-eerie', { at: 0.05, dur: 3.6, rate: 1.5, rateTo: 0.45, gain: 0.09, wet: 0.6, attack: 0.05, fade: 2.6 })
      take('fire-whoosh', 3, 1, { at: 1.4, rate: 0.7, gain: 0.12, pan: 0.6, wet: 0.35 })
      duck(0.5, 3)
      return
    }
    if (scene.s <= was.s || lured(was)) return
    // A cada faixa ele racha por dentro.
    sample('bones-break', { at: 0.05, offset: 1.7, dur: 1.2, rate: 0.65, gain: 0.3, pan: -0.1, wet: 0.45, fade: 0.6 })
    thump(0.08, 1.6, 0.3, -0.1, 0.35)
  },
  loose: [
    [11, (at, _, scene) => scene.s < 4 && take('owl-hoot', 4, 1.6, { at, rate: vary(0.95), gain: 0.035, pan: 0.75, wet: 0.65, muffle: 2200 })],
    [9, (at, _, scene) => lured(scene) && take('frog', 5, 0.42, { at, rate: vary(0.75), gain: 0.03, pan: 0.85, wet: 0.4 })],
    [7, (at, _, { s }) => s < 4 && take('wood-crack', 3, 0.8, { at, rate: vary(0.6), gain: 0.035, pan: 0.2 + Math.random() * 0.6, wet: 0.5, muffle: 1600 })],
    [6, (at, _, { s }) => take('wind-gust', 4, 2.5, { at, rate: 0.7, gain: 0.035 + s * 0.008, pan: Math.random() - 0.5, wet: 0.4, attack: 0.5, fade: 1, muffle: 1500 })],
    // De perto, o zumbido nos ouvidos cresce e some.
    [8, (at, _, scene) => alive(scene) && sample('strings-eerie', { at, offset: Math.random() * 4, dur: 3.5, rate: 2.2, gain: 0.03, pan: Math.random() < 0.5 ? -0.9 : 0.9, wet: 0.2, attack: 1.4, fade: 1.8 })],
  ],
}
export default score
