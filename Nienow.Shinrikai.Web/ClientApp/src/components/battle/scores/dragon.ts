import { crackle, duck, metal, noise, sample, take, thump } from '../../sound'
import { dragonCues } from '../dragonFoley'
import { awake, fall, lured, mass, smack, swing, vary } from '../foley'
import type { Scene, Score } from '../score'

// O dragão do Beowulf: dorme roncando sobre o ouro, à beira do mar, com a terra em paz; o roubo da taça o acorda e a
// Gautlândia pega fogo. Dali em diante cada passo tilinta com o tesouro grudado no ventre, cada vez menos, e cada golpe
// traz a arma do poema. Morto, sobram o mar, os corvos, a brasa e o lamento junto à pira do rei.
// O degrau da história (stepOf, em RedDragon.tsx), de 0 a 12: qual arma o fere e quanto ouro ainda resta nele.
const stepOf = ({ hp, max }: Scene) => Math.floor(((max - hp) * 12) / max + 1e-9)
// Com a vida, a fornalha do peito também cede.
const FURNACE = [1, 0.85, 0.65, 0.4, 0]

/**
 * A voz: um réptil enorme, mais garganta úmida que grito, com o ronco do peito e a fornalha por baixo. O trecho sorteado
 * incha e murcha sozinho. rate perto de 1: mais grave que isso, ela desce à altura da voz humana e vira grito de ogro.
 */
function roar(at: number, pan: number, rate = 1, gain = 0.5, dur = 3, muffle?: number) {
  sample('growl-wet', { at, offset: 2.4 + Math.random() * 0.7, rate: vary(0.6 * rate, 0.05), dur, gain: gain * 1.1, pan, wet: 0.35, attack: 0.08, fade: dur * 0.3, muffle })
  take('growl-drake', 3, 2.7, { at, rate: vary(rate, 0.05), dur, gain: gain * 0.8, pan, wet: 0.35, fade: 0.6, muffle })
  sample('fire-roar', { at, offset: 0.25, rate: 0.5, dur, gain: gain * 0.3, pan, wet: 0.3, attack: 0.1, fade: dur * 0.3, muffle })
}
const growl = (at: number, pan: number, gain = 0.12, rate = 1) =>
  take('growl-drake', 3, 2.7, { at, rate: vary(rate), gain, pan, wet: 0.2, attack: 0.15, fade: 0.8 })
const coin = (at: number, pan: number, gain: number, rate = 1) =>
  take('coins', 6, 0.85, { at, rate: vary(rate, 0.15), gain, pan, wet: 0.15, dur: 0.5, fade: 0.3 })

/** O que os gautas cravam nele, degrau a degrau: flechas, lança, a Nægling que parte, a mordida, o Wiglaf e a faca. */
function weapon(n: number, pan: number) {
  if (n === 3 || n === 6) sample('arrow-hit', { at: 0.02, rate: vary(0.9), gain: 0.4, pan, wet: 0.2 })
  if (n === 5 || n === 7) [0.02, 0.11, 0.23].forEach((at, k) => sample('arrow-hit', { at, rate: vary(0.95), gain: 0.35 - k * 0.07, pan: pan + k * 0.15, wet: 0.2 }))
  if (n === 4) {
    sample('arrow-hit', { at: 0.02, rate: 0.6, gain: 0.5, pan, wet: 0.2 })
    take('wood-crack', 3, 0.8, { at: 0.12, rate: 0.9, gain: 0.25, pan, wet: 0.2 })
  }
  if (n === 8) {
    sample('blade-ring', { at: 0.02, rate: 0.8, gain: 0.45, pan: -0.45, wet: 0.35 })
    take('metal-drops', 12, 0.7, { at: 0.35, rate: 1.2, gain: 0.2, pan: -0.5, wet: 0.3 })
  }
  if (n === 9) {
    take('bones-crack', 4, 1.05, { at: 0.12, rate: 0.7, gain: 0.5, pan: -0.5, wet: 0.2 })
    take('snarl-dog', 4, 1.05, { at: 0.02, rate: 0.5, gain: 0.35, pan: -0.5, wet: 0.25 })
  }
  if (n >= 10) {
    take('blade-scrape', 7, 0.5, { at: 0.02, rate: 0.6, gain: 0.3, pan, wet: 0.2 })
    take('squelch', 6, 0.8, { at: 0.08, rate: 0.6, gain: 0.45, pan, wet: 0.15 })
    sample('fire-burst', { at: 0.15, dur: 0.9, rate: 1.1, gain: 0.2, pan, wet: 0.25, fade: 0.7 })
  }
}

const score: Score = {
  files: ['arrow-hit', 'blade-ring', 'blade-scrape', 'bones-crack', 'boom-rubble', 'cloth-flap', 'coins', 'conch', 'fire', 'fire-big', 'fire-burst', 'fire-ignite', 'fire-roar', 'fire-whoosh', 'flamethrower', 'growl-drake', 'growl-wet', 'gust', 'hawk-cry', 'howl-wolf', 'hum-woman', 'metal-drops', 'owl-hoot', 'raven', 'sea-waves', 'shout-man', 'snarl-dog', 'snore', 'squelch', 'steam', 'step-dirt', 'stones-clatter', 'swoosh', 'thud', 'wind-ruin', 'wings-takeoff', 'wood-crack'],
  beds: (scene) => {
    const { s } = scene
    if (lured(scene)) return [{ file: 'sea-waves', gain: 0.065, rate: 0.85, muffle: 2200, pan: -0.35 }, { file: 'fire', gain: 0.02, rate: 1.1, muffle: 3500, pan: -0.6 }]
    if (s === 4) return [{ file: 'sea-waves', gain: 0.04, rate: 0.8, muffle: 1800, pan: -0.35 }, { file: 'wind-ruin', gain: 0.02, muffle: 1500 }, { file: 'fire', gain: 0.018, rate: 0.8, muffle: 2500 }]
    return [
      { file: 'sea-waves', gain: 0.02, rate: 0.85, muffle: 1500, pan: -0.35 },
      { file: 'fire-big', gain: 0.025 + s * 0.012, rate: 0.85, muffle: 1600 + s * 700, pan: 0.2 },
      { file: 'wind-ruin', gain: 0.018 + s * 0.006, muffle: 1400 },
    ]
  },
  smil: [
    ...dragonCues({
      // Passo: a terra batida, o peso que a faz tremer, as garras arrastando de leve e o ouro que ainda está nele.
      step: (at, pan, weight, { s }) => {
        take('step-dirt', 6, 0.55, { at, rate: vary(0.5), gain: 0.1 * weight, pan, wet: 0.12, muffle: 3500 })
        thump(at, 1.8 - s * 0.2, 0.075 * weight, pan, 0.25)
        mass(at - 0.05, 0.35, 0.05 * weight, pan)
        if (Math.random() < 0.85 - s * 0.2) coin(at + 0.04, pan, 0.012 * weight, 1.25)
      },
      // Baforada: a labareda sai com um estouro, ruge enquanto arde e morre num sopro.
      breath: (at, pan, { s }) => {
        sample('flamethrower', { at: at - 0.05, rate: 0.75, gain: 0.26 * FURNACE[s], pan, wet: 0.3, fade: 0.8 })
        sample('fire-roar', { at, offset: 0.25, dur: 1.5, rate: 0.7, gain: 0.32 * FURNACE[s], pan, wet: 0.3, attack: 0.08, fade: 0.7 })
        mass(at, 1.3, 0.6 * FURNACE[s], pan)
        crackle({ at: at + 0.6, dur: 1.6, rate: 22, gain: 0.05, pan: pan - 0.2 })
        duck(0.4, 1.6, at)
      },
      beat: (at, pan, { s }) => {
        take('cloth-flap', 5, 0.8, { at: at - 0.05, rate: vary(0.36), gain: 0.13 - s * 0.02, pan, wet: 0.3, muffle: 3200 })
        sample('gust', { at: at - 0.1, dur: 1, rate: 0.7, gain: 0.04, pan, wet: 0.3, attack: 0.12, fade: 0.6, muffle: 1500 })
        mass(at, 0.45, 0.12, pan)
      },
      fold: (at, pan) => take('cloth-flap', 5, 0.8, { at, rate: vary(0.5), gain: 0.025, pan, wet: 0.2, attack: 0.05, muffle: 1800 }),
    }),
    // Antes do fogo, a boca abre e o peito puxa o ar.
    ['[data-sound=breath]', () => 0.1, (at, _, { s }) => {
      take('growl-drake', 3, 2.7, { at, rate: 0.95, gain: 0.13 * FURNACE[s], pan: -0.45, wet: 0.25, attack: 0.3, fade: 0.4, dur: 1.15 })
      noise({ at: at + 0.2, color: 'pink', filter: 'bandpass', from: 400, to: 1600, q: 0.8, dur: 0.9, attack: 0.75, gain: 0.05, pan: -0.45, wet: 0.2 })
    }],
    // O sono: puxa o ar, solta pela narina e as moedas diante dela tremem. Ferido, respira mais depressa.
    ['[data-sound=snore]', 0.02, (at, pan) => take('snore', 4, 1.8, { at, rate: vary(0.5, 0.04), gain: 0.11, pan, wet: 0.3, attack: 0.2, fade: 0.8, muffle: 2200 })],
    ['[data-sound=snore]', 0.47, (at, pan, { hp, max }) => {
      noise({ at, color: 'pink', filter: 'bandpass', from: 700, to: 260, q: 0.7, dur: 1.5, attack: 0.25, gain: 0.03, pan, wet: 0.25 })
      if (hp < max) growl(at + 0.1, pan, 0.14, 0.9)
    }],
    ['[data-sound=jingle]', 0.55, (at, pan) => coin(at, pan, 0.02, 1.4), 0.3],
  ],
  css: [
    // O roubo: a taça raspa no ouro, o chão treme, as moedas pulam, o bufo foge e o fogo estoura da porta.
    ['barrow-cup', 0, (at, pan) => {
      metal({ at, f0: 940, decay: 1.4, gain: 0.012, modes: 12, damp: 0.3, hard: 0.002, pan, wet: 0.4 })
      coin(at + 0.05, pan, 0.25, 0.9)
    }],
    ['barrow-shake', 0, (at) => {
      sample('stones-clatter', { at, dur: 1.4, rate: 0.45, gain: 0.3, wet: 0.35, attack: 0.1, fade: 0.8, muffle: 2500 })
      mass(at, 1.2, 1.2)
      duck(0.3, 1.2, at)
    }, 2],
    ['barrow-hop', 0.9, (at, pan) => coin(at, pan, 0.16, 1.1), 0.06],
    ['barrow-owl', 0.05, (at, pan) => take('wings-takeoff', 3, 1.7, { at, rate: 0.75, gain: 0.12, pan, wet: 0.3, muffle: 3500 })],
    ['barrow-head', 0.1, (at, pan, scene) => (lured(scene) ? growl(at, pan, 0.15, 0.9) : growl(at, pan, 0.45)), 1],
    ['barrow-burst', 0, (at, pan) => {
      sample('fire-ignite', { at: at - 0.45, rate: 0.8, gain: 0.5, pan, wet: 0.35, fade: 1 })
      sample('boom-rubble', { at, offset: 0, dur: 4, rate: 0.7, gain: 0.35, pan, wet: 0.4, fade: 2, muffle: 5000 })
      roar(at + 0.35, pan - 0.2, 0.95, 0.75, 4)
      duck(0.6, 2.5, at)
      // Da aldeia respondem com a trompa.
      sample('conch', { at: at + 3.2, rate: 0.75, rateTo: 0.78, dur: 3.4, gain: 0.07, pan: 0.5, wet: 0.7, attack: 0.25, fade: 1.2, muffle: 900 })
    }],
    // Curado, o monte se fecha de novo sobre ele.
    ['barrow-in', 0.2, (at) => sample('stones-clatter', { at, dur: 1.2, rate: 0.4, gain: 0.14, wet: 0.4, attack: 0.1, fade: 0.8, muffle: 1500 }), 2],
    ['red-shed', 0.88, (at, pan) => coin(at, pan, 0.17, 1.05), 0.07],

    // As casas pegam fogo uma a uma, ao longe, com gente gritando, e o colmo desaba.
    ['geat-ignite', 0.25, (at, _, scene) => {
      const pan = Math.random() * 1.4 - 0.7
      take('fire-whoosh', 3, 1, { at, rate: vary(0.55), gain: 0.12, pan, wet: 0.4, muffle: 2400 })
      if (scene.s > 0 && Math.random() < 0.5) take('shout-man', 2, 1.1, { at: at + 0.6, rate: vary(1), gain: 0.05, pan, wet: 0.6, muffle: 1500 })
    }, 0.6],
    ['geat-collapse', 0.5, (at) => {
      const pan = Math.random() * 1.4 - 0.7
      take('wood-crack', 3, 0.8, { at, rate: 0.5, gain: 0.2, pan, wet: 0.4, muffle: 2200 })
      sample('boom-rubble', { at: at + 0.2, offset: 3, dur: 2.5, rate: 0.6, gain: 0.16, pan, wet: 0.5, fade: 1.5, muffle: 1800 })
      sample('fire-burst', { at: at + 0.3, dur: 2, rate: 0.6, gain: 0.12, pan, wet: 0.4, fade: 1.2, muffle: 2000 })
    }, 0.8],

    ['dragon-hit', 0.2, (at, pan, scene) => {
      smack(at, 1, pan)
      if (lured(scene)) roar(at + 0.08, pan - 0.3, 1.1, 0.25, 1.7, 1500)
      else roar(at + 0.08, pan - 0.3, 1.1, 0.5, 1.7)
      duck(0.4, 0.9, at)
    }, 0.5],
    // Bote: avança com a boca aberta, morde o ar e lambe a urze de fogo.
    ['dragon-attack', 0, (at, pan, scene) => {
      if (lured(scene)) return
      roar(at, pan - 0.3, 1, 0.7, 3.4)
      swing(at + 0.12, 1, pan - 0.4, 0.28)
      sample('fire-burst', { at: at + 0.25, dur: 1.6, rate: 0.75, gain: 0.35 * FURNACE[scene.s] + 0.1, pan: -0.5, wet: 0.3, fade: 1 })
      fall(at + 0.45, 0.7, pan - 0.2)
      duck(0.5, 1.6, at)
    }, 1],
    ['red-cinder', 0.12, (at, pan) => crackle({ at, dur: 0.7, rate: 14, gain: 0.09, pan, from: 3000 }), 0.12],

    // O veneno que chia na terra, o fogo que pinga da ferida do Wiglaf e as brasas do ventre aberto.
    ['red-drip', 0.98, (at, pan, scene) => awake(scene) && sample('steam', { at, offset: 1 + Math.random(), dur: 0.4, rate: 1.8, gain: 0.014, pan, wet: 0.1, attack: 0.03, fade: 0.3 }), 1.6],
    ['red-fall', 0.25, (at, pan) => crackle({ at, dur: 0.25, rate: 40, gain: 0.07, pan, from: 2600 }), 0.5],
    ['dragon-lunge', 0.3, (at, pan, scene) => awake(scene) && growl(at, pan, 0.045 + scene.s * 0.01, 1 - scene.s * 0.06)],

    // Derrota: o corpo desce em 0,8 s, o ouro que restava se espalha e o fogo de dentro chia e apaga.
    ['dragon-fall', 0.97, (at) => {
      fall(at, 1.5, 0.1)
      sample('stones-clatter', { at: at + 0.02, dur: 1.2, rate: 0.5, gain: 0.2, wet: 0.3, fade: 0.9, muffle: 2500 })
      ;[0.05, 0.16, 0.3, 0.5, 0.75, 1.1].forEach((dt, k) => coin(at + dt, 0.6 - k * 0.22, 0.2 - k * 0.025, 1))
      sample('steam', { at: at + 0.4, dur: 4, rate: 0.6, gain: 0.13, pan: 0.1, wet: 0.35, attack: 0.3, fade: 3.2, muffle: 5000 })
    }, 3],
    ['red-wisp', 0.1, (at, pan, { s }) => s === 4 && crackle({ at, dur: 0.5, rate: 9, gain: 0.03, pan }), 1.4],
  ],
  react(scene, was, event) {
    if (event?.kind === 'hit' && scene.s < 4) weapon(stepOf(scene), 0.05)
    if (scene.s === 4 && was.s < 4) {
      roar(0.03, -0.2, 0.9, 0.7, 4)
      take('growl-drake', 3, 2.7, { at: 2.4, rate: 0.75, gain: 0.2, pan: -0.3, wet: 0.4, attack: 0.3, fade: 2.5, muffle: 1500 })
    }
  },
  loose: [
    // As feras da batalha chegam com o fogo: os corvos, a águia-rabalva e o lobo.
    [5, (at, _, scene) => !lured(scene) && Math.random() < 0.3 + scene.s * 0.18 && take('raven', 2, 0.9, { at, rate: vary(0.95), gain: 0.05, pan: Math.random() * 1.6 - 0.8, wet: 0.5, muffle: 3500 })],
    [17, (at, _, scene) => scene.s < 3 && !lured(scene) && take('hawk-cry', 4, 0.7, { at, rate: vary(0.75), gain: 0.035, pan: 0.6, wet: 0.7, muffle: 2800 })],
    [16, (at, _, scene) => scene.s >= 2 && take('howl-wolf', 4, 2.7, { at, rate: vary(0.8), gain: 0.05, pan: -0.7, wet: 0.7, muffle: 1500, fade: 0.8 })],
    [9, (at, _, scene) => lured(scene) && take('owl-hoot', 4, 1.6, { at, rate: vary(0.62), gain: 0.06, pan: 0.45, wet: 0.5, muffle: 2000 })],
    // Na pira de Hronesness a mulher de cabelo preso canta o lamento do rei.
    [11, (at, _, scene) => scene.s === 4 && sample('hum-woman', { at: at + 4, rate: 0.85, dur: 5, gain: 0.035, pan: 0.5, wet: 0.8, attack: 0.6, fade: 1.8, muffle: 1400 })],
  ],
}
export default score
