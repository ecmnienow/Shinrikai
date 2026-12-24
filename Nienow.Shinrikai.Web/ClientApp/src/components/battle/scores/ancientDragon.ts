import { duck, noise, sample, take, thump } from '../../sound'
import { dragonCues, stepOf } from '../dragonFoley'
import { fall, lightning, mass, smack, swing, vary } from '../foley'
import type { Scene, Score } from '../score'

// Pedra e ruína nas alturas: o ovo zumbe parado no vento até a tempestade carmesim se armar. Acordado, tudo nele é laje
// que raspa e raio que estala, e duas gargantas ocas respondem uma à outra; derrotado, o trovão se afasta e fica o vento.
const STEPS = 24
const LURE = 3
const stage = (scene: Scene) => stepOf(scene, STEPS)
const awake = (scene: Scene) => stage(scene) >= LURE && scene.s < 4
/** O que resta do raio dele: cheio ao acordar, um quinto no último degrau. */
const charge = (scene: Scene) => (scene.s === 4 ? 0.3 : 1 - Math.max(0, stage(scene) - LURE) * 0.04)

/** As duas cabeças: a de cá, e a de lá, mais velha e grave, que chega atrasada e se cala antes. */
function voice(at: number, pan: number, { s }: Scene, gain = 0.5, dur = 2) {
  take('growl-hollow', 4, 2.65, { at, rate: vary(0.62), gain, pan: pan - 0.1, wet: 0.45, dur, fade: 0.6 })
  if (s < 3) take('growl-hollow', 4, 2.65, { at: at + 0.22, rate: vary(0.45), gain: gain * 0.8, pan: pan + 0.15, wet: 0.5, dur, fade: 0.7, muffle: 2500 })
  sample('stone-grind', { at, offset: 5.2 + Math.random(), rate: 0.6, dur: dur * 0.8, gain: gain * 0.35, pan, wet: 0.35, attack: 0.15, fade: 0.6, muffle: 1800 })
  mass(at, dur, gain, pan)
}
const arc = (at: number, pan: number, gain: number, rate = 0.8) => take('arcs', 7, 0.6, { at, rate: vary(rate, 0.15), gain, pan, wet: 0.35 })
/** Lascas e blocos que rolam depois de a pedra quebrar. */
const rubble = (at: number, pan: number, gain: number, dur = 1.2, rate = 0.6) =>
  sample('stones-clatter', { at, offset: Math.random(), rate: vary(rate), dur, gain, pan, wet: 0.3, attack: 0.05, fade: dur * 0.7, muffle: 3500 })

const score: Score = {
  files: ['arcs', 'cloth-flap', 'drone-low', 'fire-roar', 'growl-hollow', 'step-stone', 'stone-break', 'stone-grind', 'stones-clatter', 'swoosh', 'thud', 'thunder-crack', 'thunder-roll', 'wind-gust', 'wind-high', 'wind-howl', 'wind-ruin'],
  beds: (scene) => {
    const n = stage(scene)
    if (scene.s === 4) return [{ file: 'wind-ruin', gain: 0.05, muffle: 2200 }]
    if (n < LURE) return [{ file: 'wind-ruin', gain: 0.075, muffle: 2400 }, { file: 'wind-high', gain: 0.012 + n * 0.012, rate: 0.8, muffle: 1800 }, { file: 'drone-low', gain: 0.02 + n * 0.02, rate: 0.75, muffle: 500 }]
    return [
      { file: 'wind-ruin', gain: 0.05, rate: 0.9, muffle: 3000 },
      { file: 'wind-high', gain: 0.03 + scene.s * 0.01, rate: 0.75, muffle: 2600 },
      { file: 'wind-howl', gain: 0.012 + scene.s * 0.008, rate: 0.75, pan: 0.5, muffle: 1800 },
    ]
  },
  smil: dragonCues({
    // Laje sobre laje: a pedra do pé bate, o peso afunda a calçada e a areia escorre.
    step: (at, pan, weight, { s }) => {
      take('step-stone', 5, 0.36, { at, rate: vary(0.5), gain: 0.11 * weight, pan, wet: 0.3 })
      thump(at, 1.7, 0.14 * weight, pan, 0.3)
      rubble(at + 0.04, pan, (0.015 + s * 0.006) * weight, 0.4, 0.8)
    },
    // O fogo é o raio preso na garganta: ruge e estala. As duas cabeças têm a sua marca, uma 0,7 s depois da outra.
    breath: (at, pan, scene) => {
      sample('fire-roar', { at, rate: 0.75, dur: 1.4, gain: 0.22, pan, wet: 0.35, fade: 0.6, muffle: 3000 })
      ;[0.05, 0.4, 0.75, 1].forEach((dt) => arc(at + dt, pan, 0.09 * charge(scene), 0.6))
      take('growl-hollow', 4, 2.65, { at: at - 0.3, rate: vary(0.55, 0.2), gain: 0.22, pan, wet: 0.45, dur: 1.9, fade: 0.7 })
      duck(0.3, 1.2, at)
    },
    beat: (at, pan) => {
      take('cloth-flap', 5, 0.8, { at, rate: vary(0.34), gain: 0.2, pan, wet: 0.35, muffle: 2200 })
      take('wind-gust', 4, 2.5, { at: at - 0.25, rate: 1.5, dur: 1, gain: 0.12, pan, wet: 0.4, fade: 0.5 })
      mass(at, 0.6, 0.5, pan)
    },
    fold: (at, pan) => sample('stone-grind', { at, offset: 6, rate: 0.9, dur: 0.7, gain: 0.05, pan, wet: 0.3, attack: 0.15, fade: 0.4, muffle: 2400 }),
  }),
  css: [
    // Isca: cada golpe racha a casca; no segundo, as asas de pedra se afastam na emenda.
    ['dragon-hit', 0, (at, pan, scene) => {
      const n = stage(scene)
      if (n === LURE || scene.s === 4) return
      if (n < LURE) {
        take('stone-break', 3, 1.3, { at, rate: vary(0.55), gain: 0.35, pan: 0, wet: 0.45 })
        arc(at + 0.05, 0, 0.12, 0.6)
        if (n === 2) sample('stone-grind', { at: at + 0.15, offset: 5.3, rate: 0.55, dur: 2.2, gain: 0.2, pan: 0, wet: 0.45, attack: 0.3, fade: 1 })
        rubble(at + 0.3, 0, 0.09, 1.6, 0.8)
        return
      }
      // Cai a crosta: a pancada, a placa que parte, o raio que vaza pelo rasgo e as lascas no chão.
      smack(at, 0.9, pan)
      take('stone-break', 3, 1.3, { at: at + 0.02, rate: vary(0.7), gain: 0.3, pan, wet: 0.3 })
      arc(at + 0.03, pan, 0.16 * charge(scene), 0.7)
      rubble(at + 0.4, pan, 0.11)
      voice(at + 0.1, pan - 0.3, scene, 0.3, 1.1)
      duck(0.4, 0.8, at)
    }],
    // A pedrinha que se solta do ovo e o raio que corre em volta dele.
    ['ancient-grit', 0, (at, pan) => rubble(at, pan, 0.03, 0.35, 1.3), 1.7],
    ['ancient-arc-ring', 0, (at) => arc(at, 0, 0.055)],
    ['ancient-arc-ring', 0.45, (at) => arc(at, 0.05, 0.035, 1)],

    // O ovo estoura: o raio, a casca em lascas pelo ar, o anel de choque; o corpo aparece e as duas cabeças urram.
    ['ancient-flash', 0, (at) => {
      lightning(at, 0, 0)
      take('stone-break', 3, 1.3, { at: at + 0.03, rate: 0.42, gain: 0.55, wet: 0.45 })
      take('stone-break', 3, 1.3, { at: at + 0.18, rate: 0.6, gain: 0.35, pan: -0.4, wet: 0.45 })
      rubble(at + 0.5, 0.3, 0.2, 2.4)
    }],
    ['ancient-shock', 0.1, (at) => take('wind-gust', 4, 2.5, { at, rate: 1.2, gain: 0.25, wet: 0.5, dur: 1.5, fade: 0.8 })],
    ['ancient-shock', 1, (at, _, scene) => {
      voice(at, -0.2, scene, 0.6, 3)
      duck(0.4, 2.5, at)
    }],

    // O toco da cabeça perdida cospe raios, cada vez mais fracos; morto, só os últimos correm no chão.
    ['ancient-arc', 0, (at, pan, scene) => stage(scene) >= LURE && arc(at, pan, 0.028 * charge(scene), 0.9), 1.6],
    ['ruins-flash', 0, (at, pan) => lightning(at + 1 + Math.random() * 1.5, 1, pan), 5],
    // Entre um passo e outro, a cabeça que se ergue ronca baixo.
    ['dragon-lunge', 0.2, (at, pan, scene) => awake(scene) && take('growl-hollow', 4, 2.65, { at, rate: vary(0.42), gain: 0.055, pan, wet: 0.35, dur: 1.4, attack: 0.2, fade: 0.7, muffle: 1500 }), 6],

    // Ataque: o raio desce do céu diante das cabeças e racha a calçada.
    ['dragon-attack', 0, (at, pan, scene) => {
      if (!awake(scene)) return
      voice(at, pan - 0.2, scene, 0.5, 1.7)
      swing(at + 0.15, 1, pan - 0.3, 0.15)
    }],
    ['ancient-strike', 0, (at, _, scene) => {
      if (scene.event?.kind !== 'attack') return
      lightning(at, 0.1, -0.65)
      take('stone-break', 3, 1.3, { at: at + 0.05, rate: 0.6, gain: 0.35, pan: -0.65, wet: 0.35 })
      rubble(at + 0.35, -0.6, 0.16, 1.6)
    }],
  ],
  react(scene, was) {
    if (scene.s === was.s || scene.s < was.s) return
    if (scene.s < 4) {
      // A faixa nova: a tempestade cresce e um pedaço da ruína escorrega para as nuvens.
      lightning(0.5, 0.5, 0.5)
      sample('stone-grind', { at: 0.9, offset: 5.2, rate: 0.5, dur: 2.4, gain: 0.12, pan: 0.6, wet: 0.5, attack: 0.3, fade: 1.2, muffle: 1600 })
      return
    }
    // Apaga: o último ronco das duas gargantas, a estátua que desaba em 0,8 s e o trovão que vai embora.
    voice(0.03, -0.2, { ...scene, s: 0 }, 0.45, 2.4)
    fall(0.75, 1.5)
    take('stone-break', 3, 1.3, { at: 0.78, rate: 0.4, gain: 0.5, wet: 0.45 })
    rubble(1.1, 0.2, 0.2, 2.8, 0.5)
    noise({ at: 1.3, color: 'pink', filter: 'bandpass', from: 1400, to: 500, q: 0.5, dur: 3, attack: 0.4, gain: 0.03, wet: 0.3 })
    lightning(3.2, 1, 0.6)
  },
}
export default score
