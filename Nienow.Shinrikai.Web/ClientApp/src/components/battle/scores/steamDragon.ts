import { crackle, duck, noise, sample, take, thump } from '../../sound'
import { dragonCues } from '../dragonFoley'
import { fall, mass, swing, vary } from '../foley'
import type { Scene, Score } from '../score'

// Uma karakuri de latão a vapor na Ginza de 1875: relógio, catraca, engrenagem, válvula, apito e fogo; nada elétrico.
// Os degraus são os do SteamDragon: até o 2 ele é o relógio, anda até o 17, perde a válvula no 15 e o fogo no 19.
const LURE = 3
const VALVE_OFF = 15
const MOVING = 17
const FLAMEOUT = 19
const stepOf = ({ hp, max }: Scene) => Math.floor((1 - hp / max) * 24 + 1e-9)
const lured = (scene: Scene) => stepOf(scene) < LURE
const alive = (scene: Scene) => !lured(scene) && scene.s < 4
/** Pressão da caldeira (0 a 1): dá força à baforada, ao apito e ao giro das engrenagens. */
const pressureOf = (n: number) => (n >= FLAMEOUT ? 0.25 : 1 - Math.max(0, n - LURE) * 0.025 - Math.max(0, n - VALVE_OFF + 1) * 0.04)

const puff = (at: number, pan: number, gain: number, rate = 0.85) => take('steam-puff', 3, 0.95, { at, rate: vary(rate, 0.12), gain, pan, wet: 0.25 })
const drop = (at: number, pan: number, gain: number, rate = 0.8) => take('metal-drops', 12, 0.7, { at, rate: vary(rate, 0.2), gain, pan, wet: 0.3 })

/** A voz dele: três apitos de locomotiva bem graves, em acorde, com a caldeira roncando por baixo. */
function howl(at: number, pan: number, size: number) {
  ;[0.42, 0.53, 0.66].forEach((rate, k) => sample('steam-whistle', { at: at + k * 0.05, rate: vary(rate, 0.02), rateTo: rate * 0.88, gain: 0.3 * size, pan, wet: 0.45, dur: 1.9, attack: 0.1, fade: 0.9, muffle: 3500 }))
  mass(at, 1.8, size, pan)
}

/** Pata de latão maciço: o ferro batendo, o peso no calçamento e o cilindro soltando o vapor da passada. */
function tread(at: number, pan: number, weight: number, pressure: number) {
  const muffle = weight < 1 ? 1100 : 2400
  take('anvil', 4, 0.85, { at, rate: vary(0.42), gain: 0.09 * weight, pan, wet: 0.35, muffle })
  sample('hit-thud', { at, rate: vary(0.62), gain: 0.1 * weight, pan, wet: 0.3, muffle })
  thump(at, 1.6, 0.13 * weight, pan, 0.3)
  puff(at + 0.16, pan, 0.06 * weight * pressure, 0.7)
}

const score: Score = {
  files: ['anvil', 'arrow-hit', 'bell-hand', 'bell-iron', 'boom-1', 'bow-release', 'chain-rattle', 'clock-strike', 'clock-tick', 'cloth-flap', 'cricket-lone', 'crow', 'fire', 'fire-burst', 'gasp-woman', 'gate-creak', 'gear-whirr', 'gears', 'geta', 'ghost-flame', 'groan', 'hit-crash', 'hit-tank', 'hit-thud', 'hoof', 'horse-whinny', 'key-wind', 'metal-drops', 'ratchet', 'roof-smash', 'shout-man', 'steam', 'steam-engine', 'steam-leak', 'steam-puff', 'steam-whistle', 'street-crowd', 'street-vendor', 'swoosh', 'thud', 'wood-crack', 'wreck'],
  beds: (scene) => {
    const { s } = scene
    const n = stepOf(scene)
    if (s === 4) return [{ file: 'cricket-lone', gain: 0.02, pan: 0.5, wet: 0.3, muffle: 5000 }, { file: 'fire', gain: 0.03, rate: 0.7, muffle: 1800 }]
    if (n < LURE) {
      return [
        { file: 'street-crowd', gain: 0.05 + n * 0.015, muffle: 1500, wet: 0.2 },
        { file: 'gear-whirr', gain: 0.012, rate: 0.5, pan: -0.8, wet: 0.4, muffle: 900 },
        ...(n > 0 ? [{ file: 'gears' as const, gain: 0.035 + n * 0.015, rate: 1.1, pan: 0.15, muffle: 4500 }, { file: 'steam-leak' as const, gain: 0.012 * n, muffle: 6000 }] : []),
        ...(n > 1 ? [{ file: 'fire' as const, gain: 0.05, rate: 0.75, pan: 0.2, muffle: 3000 }] : []),
      ]
    }
    const pressure = pressureOf(n)
    return [
      { file: 'gear-whirr', gain: n >= FLAMEOUT ? 0.012 : 0.05 * pressure, rate: 0.3 + 0.25 * pressure, muffle: 1800 },
      { file: 'gears', gain: n >= FLAMEOUT ? 0 : 0.035 * pressure, rate: 0.45 + 0.15 * pressure, muffle: 1500 },
      { file: 'steam-leak', gain: n >= VALVE_OFF ? 0.03 * pressure : 0.004 + n * 0.001, pan: 0.2, rate: 0.85, muffle: 5000 },
      { file: 'fire', gain: n >= FLAMEOUT ? 0.03 : 0.06, rate: 0.7, muffle: 1800 },
      { file: 'ghost-flame', gain: 0.02 * s, rate: 0.75, wet: 0.2, muffle: 2500 },
    ]
  },
  smil: dragonCues({
    step: (at, pan, weight, { s }) => tread(at, pan, weight, 1 - s * 0.2),
    breath: (at, pan, scene) => {
      const pressure = pressureOf(stepOf(scene))
      sample('steam', { at, dur: 1.6, rate: 0.8, gain: 0.2 * pressure, pan, wet: 0.3, attack: 0.05, fade: 0.8 })
      sample('fire-burst', { at, dur: 1.4, rate: 0.75, gain: 0.1, pan, wet: 0.3, fade: 0.8, muffle: 3000 })
      ;[0.72, 0.9].forEach((rate) => sample('steam-whistle', { at: at - 0.05, offset: 0.4, dur: 1.2, rate, gain: 0.05 * pressure, pan, wet: 0.45, attack: 0.15, fade: 0.5 }))
    },
    // A lona queima e cai em farrapos até o degrau 12: dali em diante batem só as varetas.
    beat: (at, pan, scene) => {
      if (stepOf(scene) < 12) take('cloth-flap', 5, 0.8, { at, rate: vary(0.38), gain: 0.2, pan, wet: 0.3, muffle: 3000 })
      else take('hit-tank', 3, 0.7, { at, rate: vary(0.9), gain: 0.06, pan, wet: 0.3, muffle: 2500 })
      noise({ at, color: 'pink', filter: 'bandpass', from: 170, to: 520, q: 0.8, dur: 0.5, attack: 0.15, gain: 0.14, pan, wet: 0.3 })
      puff(at + 0.1, pan, 0.05)
    },
    fold: (at, pan) => [0, 0.45].forEach((dt) => take('ratchet', 8, 0.5, { at: at + dt, rate: vary(0.55), gain: 0.05, pan, wet: 0.3 })),
  }),
  css: [
    // O relógio: o escapamento a cada meio balanço (em paz, meio segundo; disparado, oito por segundo), o sino da quina e
    // a chave de corda; o menino arqueiro solta a corda do arco e a flecha crava no alvo.
    ['steam-balance', 0.5, (at, pan, scene) => take('clock-tick', 8, 0.35, { at, rate: vary(0.8, 0.04), gain: stepOf(scene) > 0 ? 0.05 : 0.09, pan, wet: 0.2 })],
    ['steam-strike', 0, (at, pan) => take('clock-strike', 5, 0.9, { at, rate: vary(1.25, 0.02), gain: 0.07, pan, wet: 0.35 }), 0.4],
    ['steam-key-turn', 0.5, (at, pan) => take('ratchet', 8, 0.5, { at, rate: vary(0.8), gain: 0.06, pan, wet: 0.2 }), 0.9],
    ['steam-twitch', 0, (at, pan) => take('hit-tank', 3, 0.7, { at, rate: vary(1.3), gain: 0.05, pan, wet: 0.3, dur: 0.4 }), 0.9],
    ['steam-arrow', 0.7, (at, pan) => sample('bow-release', { at, rate: vary(1.3), gain: 0.07, pan, wet: 0.2 })],
    ['steam-arrow', 0.82, (at, pan) => sample('arrow-hit', { at, rate: vary(1.4), gain: 0.08, pan: pan - 0.1, wet: 0.2 })],
    ['bio-tremor', 0.84, (at, pan) => take('hit-tank', 3, 0.7, { at, rate: 1.7, gain: 0.05, pan, wet: 0.3, dur: 0.3, muffle: 3500 }), 1],

    // Ele acorda: as asas se destravam, a caldeira estoura o latão e as placas, engrenagens e vidros voam.
    ['steam-unfold', 0.02, (at, pan) => {
      sample('gears', { at, dur: 1, rate: 0.6, rateTo: 1.3, gain: 0.22, pan, wet: 0.3, attack: 0.05, fade: 0.3 })
      sample('gate-creak', { at, offset: 0.4, dur: 0.9, rate: 0.6, gain: 0.2, pan, wet: 0.35, attack: 0.05, fade: 0.3 })
    }, 1],
    ['steam-cloud', 0, (at) => {
      sample('boom-1', { at, dur: 1.6, rate: 0.75, gain: 0.35, wet: 0.35, fade: 1 })
      sample('steam', { at, dur: 3.2, rate: 0.7, gain: 0.32, wet: 0.35, attack: 0.02, fade: 2.4 })
      sample('hit-crash', { at, rate: 0.7, gain: 0.3, wet: 0.35, muffle: 5000 })
      howl(at + 0.7, 0, 1.1)
      duck(0.6, 2, at)
    }, 3],
    ['ancient-shard', 0, (at, pan) => sample('roof-smash', { at, rate: vary(1.3, 0.2), gain: 0.07, pan, wet: 0.35 }), 0.16],
    ['ancient-shard', 0.8, (at, pan) => drop(at, pan, 0.13, 1.1), 0.09],

    // Golpe: o casco de latão amassa, rebites e porcas saltam. Ataque: o acorde dos apitos e o vapor varrendo o chão.
    ['dragon-hit', 0.05, (at, pan, scene) => {
      if (lured(scene)) return
      take('hit-tank', 3, 0.7, { at, rate: vary(0.8), gain: 0.42, pan, wet: 0.3, muffle: 5500 })
      sample('hit-crash', { at, rate: vary(0.9), gain: 0.24, pan, wet: 0.3 })
      thump(at, 1, 0.4, pan)
      puff(at + 0.05, pan, 0.22, 0.95)
      ;[0.32, 0.45, 0.62].forEach((dt) => drop(at + dt, pan, 0.07, 1.6))
      duck(0.45, 0.9, at)
    }],
    ['dragon-attack', 0.1, (at, pan, scene) => {
      const pressure = pressureOf(stepOf(scene))
      howl(at, pan - 0.3, 0.5 + 0.5 * pressure)
      swing(at + 0.1, 0.9, pan - 0.3, 0.16)
      sample('steam', { at: at + 0.12, dur: 2, rate: 0.75, gain: 0.34 * pressure, pan: pan - 0.2, wet: 0.35, attack: 0.03, fade: 1.4 })
      duck(0.4, 1.4, at)
    }],

    // As placas saltam num rolo de vapor e batem no calçamento; no desmonte são mais de cem, em cascata.
    ['steam-blast', 0, (at, pan) => puff(at, pan, 0.12, 1), 0.17],
    ['bone-fall', 0.75, (at, pan, { s }) => drop(at, pan, s === 4 ? 0.2 : 0.17, 0.72), 0.12],
    ['bone-fall', 1, (at, pan) => drop(at, pan, 0.06, 1), 0.2],

    // O corpo em marcha: o pescoço que avança nas engrenagens, a íris da lente, a válvula que salta, a chaminé e as brasas.
    ['dragon-lunge', 0.18, (at, _, scene) => alive(scene) && sample('gears', { at, offset: Math.random() * 6, dur: 0.6, rate: 0.75, rateTo: 0.5, gain: 0.07, pan: -0.4, wet: 0.3, attack: 0.08, fade: 0.25, muffle: 2500 })],
    ['steam-shutter', 0.95, (at, pan, scene) => alive(scene) && take('clock-tick', 8, 0.35, { at, rate: 1.4, gain: 0.05, pan, wet: 0.2 }), 1],
    ['steam-pop', 0.5, (at, pan, scene) => {
      if (!alive(scene)) return
      take('clock-tick', 8, 0.35, { at, rate: 0.6, gain: 0.07, pan })
      puff(at + 0.02, pan, 0.035, 1.5)
    }, 1.7],
    ['steam-smoke', 0.02, (at, pan, scene) => alive(scene) && puff(at, pan, 0.03, 0.5), 1.1],
    ['steam-puff', 0.05, (at, pan, { s }) => s < 4 && puff(at, pan, 0.018, 1.4), 1.3],
    ['steam-dangle', 0.5, (at, pan, scene) => alive(scene) && take('chain-rattle', 5, 1.1, { at, rate: 1.3, gain: 0.015, pan, dur: 0.5 }), 3.5],
    ['bio-drip', 0.95, (at, pan, scene) => alive(scene) && crackle({ at, dur: 0.05, rate: 60, gain: 0.05, pan, from: 3000 }), 0.8],

    // Ginza: o ônibus a cavalo parado, que empina de susto; o jornaleiro e a sineta; na luta, o sino da torre de
    // vigia, a bomba de balancim e o matoi dos bombeiros; os corvos.
    ['ginza-trot', 0, (at, pan) => take('hoof', 8, 0.32, { at, rate: vary(0.9), gain: 0.05, pan, wet: 0.3 }), 1.4],
    ['ginza-rear', 0.35, (at, pan) => sample('horse-whinny', { at, rate: vary(0.95), gain: 0.1, pan, wet: 0.4 }), 4.5],
    ['ginza-hop', 0, (at, pan) => take('geta', 3, 0.42, { at, rate: vary(1.1), gain: 0.05, pan, wet: 0.3 }), 0.3],
    ['ginza-bell', 0, (at, pan, scene) => (lured(scene)
      ? sample('bell-hand', { at, offset: Math.random() * 2, dur: 0.8, rate: 1.15, gain: 0.035, pan, wet: 0.3, attack: 0.02, fade: 0.3 })
      : sample('bell-iron', { at, rate: vary(0.8, 0.02), gain: 0.045, pan, wet: 0.6, muffle: 1800 })), 0.7],
    ['ginza-pump', 0, (at, pan) => {
      take('thud', 3, 0.85, { at, rate: 1.3, gain: 0.05, pan, wet: 0.3, dur: 0.3, muffle: 1800 })
      noise({ at, color: 'white', filter: 'bandpass', from: 2600, to: 1800, q: 0.8, dur: 0.6, attack: 0.15, gain: 0.02, pan, wet: 0.3 })
    }, 1],
    ['ginza-matoi', 0.5, (at, pan) => take('cloth-flap', 5, 0.8, { at, rate: vary(1.5), gain: 0.025, pan, wet: 0.3 }), 0.6],
    ['ginza-crow', 0.4, (at, pan) => take('crow', 3, 1.2, { at, rate: vary(0.95), gain: 0.035, pan, wet: 0.6, muffle: 2800 }), 6],
  ],
  react(scene, was) {
    const [n, before] = [stepOf(scene), stepOf(was)]
    if (n < before) {
      // Curado de volta à isca, ele se dobra: o trem de engrenagens perde o giro e a caldeira alivia.
      if (lured(scene) && !lured(was)) {
        sample('gears', { dur: 1.6, rate: 1.1, rateTo: 0.4, gain: 0.16, wet: 0.3, fade: 0.5 })
        sample('steam', { at: 0.3, offset: 1, dur: 1.6, rate: 0.9, gain: 0.1, wet: 0.3, attack: 0.1, fade: 1.2 })
      }
      return
    }
    // A corda dispara; depois o mostrador se abre sobre a fornalha, a cúpula racha e o arqueiro tomba. O povo se assusta.
    if (n === 1) {
      sample('key-wind', { rate: 1.5, gain: 0.3, pan: 0.2, wet: 0.3 })
      sample('gears', { at: 0.1, dur: 2, rate: 0.6, rateTo: 1.6, gain: 0.2, pan: 0.2, wet: 0.3, attack: 0.2, fade: 0.6 })
      take('hit-tank', 3, 0.7, { rate: 1.2, gain: 0.3, wet: 0.3 })
      take('gasp-woman', 4, 0.7, { at: 0.5, gain: 0.08, pan: -0.5, wet: 0.4 })
      return
    }
    if (n === 2) {
      take('hit-tank', 3, 0.7, { rate: 1, gain: 0.35, wet: 0.3 })
      sample('gate-creak', { at: 0.05, offset: 0.4, dur: 1, rate: 0.9, gain: 0.16, pan: 0.2, wet: 0.3, attack: 0.03, fade: 0.3 })
      sample('fire-burst', { at: 0.3, dur: 2, rate: 0.7, gain: 0.26, pan: 0.2, wet: 0.3, fade: 1.2 })
      sample('roof-smash', { at: 0.15, rate: 1.5, gain: 0.1, pan: 0.2, wet: 0.35 })
      take('wood-crack', 3, 0.8, { at: 0.55, rate: 1.2, gain: 0.12, pan: -0.5, wet: 0.3 })
      sample('shout-man', { at: 0.7, dur: 0.5, rate: 1.05, gain: 0.07, pan: 0.6, wet: 0.5, muffle: 3000 })
      return
    }
    const reached = (k: number) => before < k && n >= k
    if (n === 24) {
      // Desmonta de vez: a caldeira se rompe, a ferragem desaba e o último vapor vai embora.
      sample('boom-1', { dur: 1.8, rate: 0.6, gain: 0.42, wet: 0.4, fade: 1.2 })
      sample('wreck', { at: 0.35, dur: 3.6, rate: 0.75, gain: 0.45, wet: 0.35, fade: 2.6 })
      sample('steam', { at: 0.1, dur: 5, rate: 0.6, gain: 0.3, wet: 0.4, attack: 0.05, fade: 4.4 })
      ;[0.36, 0.46].forEach((rate) => sample('steam-whistle', { at: 0.5, rate, rateTo: rate * 0.45, gain: 0.16, pan: -0.3, wet: 0.5, attack: 0.2, fade: 2, muffle: 2000 }))
      sample('groan', { at: 2.6, dur: 3, rate: 0.6, gain: 0.14, wet: 0.5, attack: 0.5, fade: 1.6, muffle: 1500 })
      sample('gears', { at: 0.2, dur: 3.6, rate: 0.8, rateTo: 0.12, gain: 0.14, pan: 0.2, wet: 0.3, fade: 1 })
      duck(0.6, 3)
      return
    }
    // As falhas em cadeia: a válvula e os canos de vapor estouram, a fornalha cai com as brasas, as patas e o pescoço cedem.
    if (reached(VALVE_OFF) || reached(MOVING + 1) || reached(21)) {
      sample('hit-crash', { at: 0.1, rate: 0.85, gain: 0.3, pan: 0.1, wet: 0.35 })
      sample('steam', { at: 0.12, dur: 4, rate: 0.9, gain: 0.26, pan: 0.1, wet: 0.35, attack: 0.02, fade: 3 })
    }
    if (reached(FLAMEOUT)) {
      sample('fire-burst', { at: 0.4, dur: 2.2, rate: 0.6, gain: 0.3, wet: 0.35, fade: 1.6 })
      crackle({ at: 0.6, dur: 2.5, rate: 24, gain: 0.12, wet: 0.2, from: 2200 })
      sample('gears', { dur: 3, rate: 0.6, rateTo: 0.15, gain: 0.14, wet: 0.3, fade: 1 })
    }
    if (reached(21) || reached(22) || reached(23)) {
      sample('groan', { at: 0.1, dur: 2, rate: 0.7, gain: 0.24, pan: -0.2, wet: 0.4, attack: 0.1, fade: 0.8, muffle: 2500 })
      fall(0.7, 0.9, n === 21 ? 0.4 : -0.4)
      take('hit-tank', 3, 0.7, { at: 0.7, rate: 0.6, gain: 0.25, pan: n === 21 ? 0.4 : -0.4, wet: 0.35 })
    }
  },
  loose: [
    // Em paz: a forja de Tanaka, um pregão e, na estação de Shinbashi, o trem partindo.
    [5, (at, _, scene) => lured(scene) && [0, 0.42, 0.8].forEach((dt) => take('anvil', 4, 0.85, { at: at + dt, rate: vary(1.1, 0.03), gain: 0.03, pan: -0.85, wet: 0.6, muffle: 2200 }))],
    [13, (at, _, scene) => stepOf(scene) === 0 && take('street-vendor', 2, 2.5, { at, rate: 0.95, gain: 0.03, pan: 0.7, wet: 0.5, muffle: 1800 })],
    [16, (at, _, scene) => {
      if (stepOf(scene) > 0) return
      sample('steam-whistle', { at, rate: 0.9, gain: 0.035, pan: -0.2, wet: 0.7, muffle: 1500 })
      sample('steam-engine', { at: at + 2, dur: 6, rate: 0.75, gain: 0.03, pan: -0.2, wet: 0.5, attack: 2, fade: 3, muffle: 900 })
    }],
    [6, (at, _, scene) => alive(scene) && sample('groan', { at, offset: Math.random(), dur: 1.4, rate: 0.55, gain: 0.04 + scene.s * 0.01, wet: 0.4, attack: 0.3, fade: 0.7, muffle: 1500 })],
    // Na noite da derrota: as brasas estalando, o latão esfriando e os passos da ronda.
    [1.2, (at, _, { s }) => s === 4 && crackle({ at, dur: 0.4, rate: 12, gain: 0.05, pan: Math.random() * 0.6 - 0.3, from: 2600 })],
    [7, (at, _, { s }) => s === 4 && take('metal-drops', 12, 0.7, { at, rate: 1.7, gain: 0.025, pan: Math.random() - 0.5, wet: 0.4 })],
    [11, (at, _, { s }) => s === 4 && [0, 0.55, 1.1, 1.65].forEach((dt) => take('geta', 3, 0.42, { at: at + dt, rate: vary(0.95, 0.04), gain: 0.025, pan: -0.65, wet: 0.5, muffle: 2500 }))],
  ],
}
export default score
