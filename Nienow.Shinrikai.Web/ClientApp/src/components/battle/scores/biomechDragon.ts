import { crackle, duck, noise, sample, take, thump } from '../../sound'
import { dragonCues } from '../dragonFoley'
import { fall, mass, smack, swing, vary } from '../foley'
import type { Bed, Cue, Scene, Score } from '../score'

// Carne, osso e máquina numa peça só: tudo soa molhado, respira e ressoa nos tubos de órgão da nave. Os degraus são os
// do BiomechDragon: até o 2 ele é o relevo na parede, no 15 o peito se abre, no 18 a cauda cai e ele se arrasta.
const LURE = 3
const CHEST_OPEN = 15
const stepOf = ({ hp, max }: Scene) => Math.floor((1 - hp / max) * 24 + 1e-9)
const lured = (scene: Scene) => stepOf(scene) < LURE
const alive = (scene: Scene) => !lured(scene) && scene.s < 4
/** Segundos de cada fôlego do relevo, por fase da isca (bio-breathe, no BiomechDragon). */
const BREATH = [5, 3, 1.2]

const wet = (at: number, pan: number, gain: number, rate = 0.8) => take('squelch', 6, 0.8, { at, rate: vary(rate, 0.12), gain, pan, wet: 0.3 })
const clank = (at: number, pan: number, gain: number, rate = 0.6) => take('hit-tank', 3, 0.7, { at, rate: vary(rate, 0.1), gain, pan, wet: 0.45, muffle: 3000 })
/** O coração, a bomba que bate duas vezes; dentro da pedra ou do peito aberto, conforme o abafado. */
function heart(at: number, pan: number, gain: number, muffle = 260) {
  ;[0, 0.36].forEach((dt, k) => take('taiko', 4, 1.7, { at: at + dt, dur: 0.5, rate: vary(k ? 0.95 : 0.8, 0.03), gain: gain * (k ? 0.65 : 1), pan, wet: 0.3, muffle, fade: 0.25 }))
  if (muffle > 400) wet(at + 0.03, pan, gain * 0.35, 0.7)
}

/** A voz: a garganta molhada, o sopro oco e, por baixo, os tubos do pescoço ressoando como um órgão. */
function howl(at: number, pan: number, size: number) {
  sample('growl-wet', { at, offset: 0.2, dur: 1.9, rate: vary(0.62, 0.05), gain: 0.42 * size, pan, wet: 0.45, attack: 0.08, fade: 0.8 })
  sample('roar-airy', { at: at + 0.04, rate: vary(0.55, 0.05), gain: 0.38 * size, pan, wet: 0.5, fade: 1.2 })
  ;[0.25, 0.266].forEach((rate) => sample('organ-pipe', { at, dur: 2.2, rate, rateTo: rate * 0.86, gain: 0.16 * size, pan, wet: 0.5, attack: 0.25, fade: 1.2 }))
  mass(at, 2, size, pan)
  duck(0.35 * size, 1.5, at)
}

/** Pata de osso e carne na grelha de placas: a carne assenta, as garras tinem e, no fim, o peso é arrastado. */
function tread(at: number, pan: number, weight: number, { s }: Scene) {
  const muffle = weight < 1 ? 900 : 2600
  take('thud', 3, 0.85, { at, rate: vary(0.55), gain: 0.1 * weight, pan, wet: 0.35, muffle })
  wet(at + 0.02, pan, 0.055 * weight, 0.6)
  clank(at + 0.05, pan, 0.045 * weight, 0.9)
  thump(at, 1.4, 0.09 * weight, pan, 0.35)
  if (s === 3) take('blade-scrape', 7, 0.5, { at: at + 0.15, rate: vary(0.4), gain: 0.06 * weight, pan, wet: 0.35, muffle: 2200 })
}

/** Uma parte do relevo se arrancando da pedra. */
function tear(at: number, pan: number) {
  wet(at, pan, 0.17, 0.6)
  take('stone-break', 3, 1.3, { at, dur: 0.7, rate: vary(0.85), gain: 0.1, pan, wet: 0.45, fade: 0.4 })
  swing(at + 0.2, 0.9, pan, 0.09)
}
/** A parte chegando ao corpo: encaixa, solda num estalo e a nave dá um baque. */
function weld(at: number, pan: number) {
  take('hit-tank', 3, 0.7, { at, rate: vary(0.6), gain: 0.17, pan, wet: 0.45, muffle: 3500 })
  wet(at, pan, 0.12, 0.55)
  take('arcs', 7, 0.6, { at: at + 0.03, rate: vary(0.7), gain: 0.1, pan, wet: 0.4 })
  thump(at, 2.2, 0.2, pan, 0.45)
}
/** Uma mangueira do teto que arrebenta: chicoteia, espirra e solta o vapor. */
function snap(at: number, pan: number) {
  take('cloth-whip', 2, 0.85, { at, rate: vary(0.7), gain: 0.2, pan, wet: 0.4 })
  take('splat', 4, 0.65, { at: at + 0.02, rate: vary(0.75), gain: 0.2, pan, wet: 0.4 })
  take('steam-puff', 3, 0.95, { at, rate: vary(1), gain: 0.13, pan, wet: 0.4 })
}

type Beat = [second: number, play: (at: number) => void]
/**
 * O despertar, em 5,3 s. Os tempos são os do BiomechDragon: SNAP_AT, as partes de MORPH (quando se arranca
 * e quando chega) e ROAR.
 */
const WAKING: Beat[] = [
  // A convulsão: três batidas crescentes, a cabeça se descola da laje, as rachaduras correm e as costelas se escancaram.
  ...[0.13, 0.43, 0.77].map((dt, k): Beat => [dt, (at) => heart(at, 0, 0.28 + k * 0.12, 700)]),
  [0.03, (at) => {
    sample('bones-rattle', { at, offset: Math.random() * 2, dur: 1.1, rate: 0.7, gain: 0.2, wet: 0.45, attack: 0.05, fade: 0.4 })
    sample('stones-clatter', { at, dur: 1.2, rate: 0.6, gain: 0.16, wet: 0.45, attack: 0.05, fade: 0.5 })
  }],
  ...[0.3, 0.46, 0.62].map((dt, k): Beat => [dt, (at) => take('stone-break', 3, 1.3, { at, dur: 0.6, rate: vary(0.8), gain: 0.14, pan: k * 0.5 - 0.5, wet: 0.45, fade: 0.3 })]),
  [0.35, (at) => wet(at, -0.3, 0.32, 0.45)],
  [0.52, (at) => sample('bones-break', { at, offset: 1.75, dur: 1, rate: 0.7, gain: 0.32, wet: 0.45, fade: 0.5 })],
  ...([[0.72, -0.15], [0.76, 0.1], [0.8, -0.4], [0.9, -0.1], [0.98, 0.3], [1.06, 0.55]] as const).map(([dt, pan]): Beat => [dt, (at) => snap(at, pan)]),
  // O peito explode, e o clarão joga a parede em lascas.
  [1, (at) => {
    sample('boom-1', { at, dur: 2, rate: 0.6, gain: 0.42, wet: 0.45, fade: 1.4 })
    sample('splash', { at, rate: 0.6, gain: 0.3, wet: 0.45, fade: 1, muffle: 3000 })
    sample('stones-clatter', { at: at + 0.2, offset: 0.5, dur: 1.4, rate: 0.75, gain: 0.16, wet: 0.45, attack: 0.1, fade: 0.8 })
    duck(0.6, 3, at)
  }],
  ...([[1.32, 2.1, 0.1], [1.42, 2.2, 0.5], [1.87, 2.6, -0.1], [2.02, 2.75, 0.35], [2.22, 3.05, -0.3], [2.57, 3.4, 0.05], [2.67, 3.5, 0.1]] as const)
    .flatMap(([from, to, pan]): Beat[] => [[from, (at) => tear(at, pan)], [to, (at) => weld(at, pan)]]),
  [2.6, (at) => fall(at, 0.55, -0.1)],
  [2.75, (at) => fall(at, 0.6, 0.35)],
  // O urro: o bafo apaga as velas, o que pende do teto despenca e o reservatório roto se esvazia.
  [3.65, (at) => {
    howl(at, -0.45, 1.3)
    sample('gust', { at, rate: 0.8, gain: 0.16, wet: 0.45, muffle: 2500 })
  }],
  [4.2, (at) => sample('splash', { at, rate: 0.8, gain: 0.15, pan: -0.7, wet: 0.45, fade: 0.8, muffle: 2200 })],
  ...[4.4, 4.55, 4.75, 4.9].map((dt, k): Beat => [dt, (at) => {
    clank(at, k % 2 ? 0.7 : -0.7, 0.16, 0.8)
    take('stone-break', 3, 1.3, { at: at + 0.05, rate: vary(0.9), gain: 0.14, pan: k % 2 ? 0.6 : -0.6, wet: 0.45 })
  }]),
]
// É o trecho mais pesado do desenho, e um quadro longo comeria os sons de um em um: o primeiro destes instantes que o
// relógio pega agenda, de uma vez, tudo o que ainda falta. São duas camadas com a mesma animação, e a segunda pode começar
// bem depois: vale a primeira.
let begun = 0
const awaken = [0, 0.4, 0.8, 1.2, 1.6, 2, 2.4, 2.8].map((t): Cue => ['nave-niche', () => t, (at) => {
  const start = performance.now() / 1000 + at - t
  if (start - begun < 5) return
  begun = start
  WAKING.forEach(([dt, play]) => dt >= t && play(at + dt - t))
}])

const score: Score = {
  files: ['arcs', 'blade-scrape', 'boil', 'bones-break', 'bones-crack', 'bones-rattle', 'boom-1', 'breath-dying', 'breath-mask', 'chain-rattle', 'cloth-flap', 'cloth-whip', 'drone-low', 'groan', 'growl-wet', 'gurgle', 'gust', 'hit-tank', 'metal-drops', 'mud-bubbles', 'organ-pipe', 'roar-airy', 'roar-hiss', 'splash', 'splat', 'squelch', 'steam-leak', 'steam-puff', 'stone-break', 'stones-clatter', 'swoosh', 'taiko', 'thud', 'wind-ruin'],
  beds: (scene) => {
    const n = stepOf(scene)
    const hall: Bed = { file: 'wind-ruin', gain: 0.035, rate: 0.5, wet: 0.4, muffle: 700 }
    if (scene.s === 4) return [hall]
    return [
      hall,
      { file: 'drone-low', gain: lured(scene) ? 0.026 + n * 0.008 : 0.03, rate: 0.5, wet: 0.5, muffle: 420 },
      { file: 'mud-bubbles', gain: lured(scene) ? 0.02 + n * 0.012 : 0.035, rate: 0.55, pan: 0.2, wet: 0.3, muffle: 1500 },
      ...(n >= LURE ? [{ file: 'steam-leak' as const, gain: 0.002 + n * 0.0011, rate: 0.7, pan: -0.3, wet: 0.4, muffle: 3500 }] : []),
      // Azedo, o fluido ferve.
      ...(n >= 12 ? [{ file: 'boil' as const, gain: 0.03, rate: 0.7, pan: 0.1, muffle: 1100 }] : []),
    ]
  },
  smil: [
    ...dragonCues({
      step: tread,
      breath: (at, pan) => {
        take('roar-hiss', 2, 1.1, { at, rate: vary(0.55), gain: 0.26, pan, wet: 0.45, attack: 0.05, fade: 0.6 })
        sample('steam-leak', { at, offset: Math.random() * 2, dur: 1.4, rate: 0.6, gain: 0.1, pan, wet: 0.4, attack: 0.1, fade: 0.7, muffle: 3000 })
        wet(at + 0.1, pan, 0.14, 0.55)
        sample('organ-pipe', { at, dur: 1.5, rate: 0.25, gain: 0.09, pan, wet: 0.5, attack: 0.2, fade: 0.8 })
      },
      beat: (at, pan) => {
        take('cloth-flap', 5, 0.8, { at, rate: vary(0.33), gain: 0.2, pan, wet: 0.4, muffle: 2000 })
        noise({ at, color: 'pink', filter: 'bandpass', from: 150, to: 460, q: 0.8, dur: 0.55, attack: 0.16, gain: 0.1, pan, wet: 0.4 })
      },
      fold: (at, pan) => {
        wet(at, pan, 0.06, 0.45)
        take('bones-crack', 4, 1.05, { at: at + 0.12, dur: 0.5, rate: vary(0.7), gain: 0.05, pan, wet: 0.4 })
      },
    }),
    // O que se solta dele (a asa de lá no 12, a cauda no 18) bate no chão ao fim da queda.
    ['.drop-fall[type=translate]', 0.98, (at, pan) => {
      fall(at, 0.7, pan)
      wet(at, pan, 0.3, 0.5)
      clank(at + 0.04, pan, 0.2, 0.5)
    }, 0.5],
  ],
  css: [
    // Isca: a gaiola das costelas respira na parede, cada fase mais depressa; dedos que estremecem, garras que raspam,
    // veias que repuxam, pistões e o coração por trás das costelas.
    ['bio-breathe', 0, (at, pan, scene) => {
      const phase = Math.min(2, stepOf(scene))
      take('breath-mask', 5, 2.5, { at, rate: 2.5 / BREATH[phase], gain: 0.05 + phase * 0.02, pan, wet: 0.5, attack: 0.15, fade: 0.3, muffle: 1100 + phase * 900 })
    }, 1],
    ['bio-beat', 0, (at, pan, scene) => (lured(scene) ? heart(at, 0, 0.09) : scene.s < 4 && stepOf(scene) >= CHEST_OPEN && heart(at, pan, 0.07, 900)), 1],
    ['bio-stutter', 0, (at, pan, { s }) => s < 4 && heart(at, pan, 0.08, 900)],
    ['bio-stutter', 0.52, (at, pan, { s }) => s < 4 && wet(at, pan, 0.06, 0.5)],
    ['bio-twitch', 0.76, (at, pan) => take('bones-crack', 4, 1.05, { at, dur: 0.35, rate: vary(1.1, 0.2), gain: 0.05, pan, wet: 0.5 }), 1.3],
    ['bio-clench', 0.7, (at, pan) => take('blade-scrape', 7, 0.5, { at, rate: vary(0.5), gain: 0.05, pan, wet: 0.45, muffle: 2500 }), 1.5],
    ['bio-pump', 0.5, (at, pan) => {
      take('steam-puff', 3, 0.95, { at, dur: 0.5, rate: vary(0.8), gain: 0.04, pan, wet: 0.4, muffle: 2500 })
      wet(at, pan, 0.03, 0.7)
    }, 0.85],
    ['bio-strain', 0.5, (at, pan, scene) => lured(scene) && take('chain-rattle', 5, 1.1, { at, dur: 0.5, rate: vary(0.6), gain: 0.03, pan, wet: 0.5, muffle: 1600 }), 2.6],
    ['bio-dust', 0.35, (at, pan) => crackle({ at, dur: 0.3, rate: 24, gain: 0.05, pan, wet: 0.4, from: 2600 }), 2.4],

    ...awaken,
    ['bio-rupture', 0.35, (at, pan, scene) => lured(scene) && take('stone-break', 3, 1.3, { at, dur: 0.6, rate: vary(0.8), gain: 0.14, pan, wet: 0.45, fade: 0.3 }), 0.22],

    // Golpe: a lâmina entra na carne, bate no metal e o fluido espirra. Ataque: o urro e o vapor saindo da grelha.
    ['dragon-hit', 0.05, (at, pan, scene) => {
      if (lured(scene)) return
      smack(at, 0.9, pan)
      wet(at, pan, 0.42, 0.75)
      take('hit-tank', 3, 0.7, { at: at + 0.01, rate: vary(0.75), gain: 0.24, pan, wet: 0.35, muffle: 3500 })
      take('splat', 4, 0.65, { at: at + 0.12, rate: vary(0.85), gain: 0.2, pan, wet: 0.35 })
      sample('growl-wet', { at: at + 0.08, offset: 2.4, dur: 1, rate: vary(0.8), gain: 0.28, pan: -0.4, wet: 0.45, attack: 0.03, fade: 0.5 })
      duck(0.45, 0.9, at)
    }],
    ['dragon-attack', 0.1, (at, _, scene) => !lured(scene) && howl(at, -0.45, 1)],
    ['bio-vent', 0, (at, pan) => take('steam-puff', 3, 0.95, { at, rate: vary(0.7), gain: 0.13, pan, wet: 0.45 }), 0.1],
    ['bio-fling', 0.8, (at, pan) => take('metal-drops', 12, 0.7, { at, rate: vary(1, 0.2), gain: 0.05, pan, wet: 0.45 }), 0.18],

    // O corpo em marcha: o fôlego da caveira, o pescoço que avança, a chaminé da garupa, o jorro das mangueiras, as faíscas.
    ['dragon-smoke', 0, (at, _, scene) => alive(scene) && take('breath-mask', 5, 2.5, { at, rate: vary(0.62, 0.04), gain: 0.05 + scene.s * 0.012, pan: -0.5, wet: 0.45, muffle: 1500 }), 4.6],
    ['dragon-lunge', 0.18, (at, _, scene) => {
      if (!alive(scene)) return
      wet(at, -0.4, 0.07, 0.5)
      take('bones-crack', 4, 1.05, { at: at + 0.1, dur: 0.5, rate: vary(0.6), gain: 0.05, pan: -0.4, wet: 0.4 })
    }],
    ['bio-steam', 0.05, (at, pan, scene) => alive(scene) && take('steam-puff', 3, 0.95, { at, rate: vary(0.5), gain: 0.025, pan, wet: 0.45, muffle: 2000 }), 2.5],
    ['bio-jet', 0.85, (at, pan, scene) => alive(scene) && take('splat', 4, 0.65, { at, dur: 0.4, rate: vary(1.1, 0.2), gain: 0.03, pan, wet: 0.4 }), 1],
    ['bio-jet', 0.1, (at, pan, scene) => alive(scene) && take('gurgle', 4, 2.2, { at, dur: 0.8, rate: vary(0.8), gain: 0.03, pan, wet: 0.35, fade: 0.3 }), 3.2],
    ['bio-zap', 0, (at, pan, { s }) => s < 4 && take('arcs', 7, 0.6, { at, rate: vary(0.95, 0.2), gain: 0.05, pan, wet: 0.35 }), 1.1],

    // A nave: o fole bombeando ar nos tubos, gotas de óleo do teto, alças rompidas e o que se parte e despenca.
    ['nave-pump', 0.1, (at, pan, { s }) => s < 4 && noise({ at, color: 'pink', filter: 'bandpass', from: 320, to: 700, q: 1, dur: 0.75, attack: 0.3, gain: 0.05, pan, wet: 0.5 }), 1.7],
    ['nave-pump', 0.55, (at, pan, { s }) => {
      if (s === 4) return
      noise({ at, color: 'pink', filter: 'bandpass', from: 600, to: 240, q: 1, dur: 0.8, attack: 0.2, gain: 0.05, pan, wet: 0.5 })
      take('chain-rattle', 5, 1.1, { at, dur: 0.3, rate: 0.7, gain: 0.018, pan, wet: 0.5, muffle: 1800 })
    }, 1.7],
    ['bio-drip', 0.97, (at, pan) => {
      crackle({ at, dur: 0.012, rate: 170, gain: 0.09, pan, wet: 0.7, from: 1500 })
      take('splat', 4, 0.65, { at, dur: 0.12, rate: vary(1.8, 0.2), gain: 0.02, pan, wet: 0.7, fade: 0.08 })
    }, 0.9],
    ['nave-swing', 0.5, (at, pan) => take('chain-rattle', 5, 1.1, { at, dur: 0.7, rate: vary(0.55), gain: 0.018, pan, wet: 0.6, muffle: 1500 }), 6],
    ['nave-fall-in', 0.95, (at, pan) => clank(at, pan, 0.12, 0.7), 0.14],
    ['nave-plunge', 0.98, (at, pan, scene) => {
      if (lured(scene)) return
      take('hit-tank', 3, 0.7, { at, rate: vary(0.55), gain: 0.3, pan, wet: 0.5, muffle: 3000 })
      sample('stones-clatter', { at: at + 0.05, dur: 1, rate: 0.7, gain: 0.12, pan, wet: 0.45, fade: 0.6 })
      thump(at, 1.8, 0.35, pan, 0.45)
    }, 0.25],

    ['dragon-fall', 0.95, (at) => {
      fall(at, 1.2, 0.05)
      wet(at, 0, 0.35, 0.4)
      sample('bones-break', { at, offset: 1.8, dur: 1.4, rate: 0.55, gain: 0.26, wet: 0.45, fade: 0.8 })
    }, 1],
  ],
  react(scene, was) {
    const [n, before] = [stepOf(scene), stepOf(was)]
    if (n < before) {
      // Curado de volta, a parede o engole.
      if (lured(scene) && !lured(was)) {
        wet(0.1, 0, 0.3, 0.4)
        sample('stones-clatter', { at: 0.2, dur: 1.6, rate: 0.5, gain: 0.14, wet: 0.45, attack: 0.3, fade: 0.8 })
      }
      return
    }
    if (n === before) return
    if (n === 24) {
      // Para de vez: o último fôlego sai pela garganta, os tubos perdem o ar e a nave se apaga com ele.
      sample('breath-dying', { at: 0.1, dur: 6.5, rate: 0.62, gain: 0.26, pan: -0.35, wet: 0.5 })
      ;[0.25, 0.375, 0.5].forEach((rate) => sample('organ-pipe', { at: 0.2, dur: 4, rate, rateTo: rate * 0.55, gain: 0.03, wet: 0.6, attack: 0.3, fade: 3 }))
      take('gurgle', 4, 2.2, { at: 1.6, rate: 0.6, gain: 0.16, wet: 0.4 })
      sample('groan', { at: 2.6, dur: 3, rate: 0.5, gain: 0.14, wet: 0.6, attack: 0.6, fade: 1.8, muffle: 1200 })
      duck(0.5, 3)
      return
    }
    if (n < LURE) {
      // A órbita e as veias se acendem, a parede racha; na segunda, as costelas se abrem e a garganta acorda na pedra.
      take('hit-tank', 3, 0.7, { rate: 0.8, gain: 0.3, wet: 0.45, muffle: 3000 })
      take('stone-break', 3, 1.3, { rate: 0.75, gain: 0.22, wet: 0.5 })
      wet(0.05, 0, 0.2, 0.55)
      sample('growl-wet', { at: 0.35, offset: 0.3, dur: 1.6, rate: 0.5, gain: 0.1 + n * 0.07, pan: -0.45, wet: 0.6, attack: 0.3, fade: 0.9, muffle: 700 + n * 500 })
      if (n === 2) sample('bones-break', { at: 0.25, offset: 1.75, dur: 1, rate: 0.75, gain: 0.2, wet: 0.5, fade: 0.5 })
      return
    }
    // Os estragos grandes: a asa e a cauda arrancadas, o peito e o crânio abertos.
    if ([12, CHEST_OPEN, 18, 19].some((k) => before < k && n >= k)) {
      take('cloth-whip', 2, 0.85, { at: 0.05, rate: 0.5, gain: 0.25, wet: 0.4 })
      wet(0.08, 0.1, 0.34, 0.42)
      sample('bones-break', { at: 0.05, offset: 1.75, dur: 1.1, rate: 0.7, gain: 0.26, wet: 0.45, fade: 0.6 })
    }
  },
  loose: [
    // A nave viva: um tubo de órgão que geme sozinho e o casco que assenta.
    [9, (at, _, { s }) => {
      if (s === 4) return
      const rate = [0.25, 0.28, 0.334][Math.floor(Math.random() * 3)]
      sample('organ-pipe', { at, dur: 4, rate, gain: 0.035, pan: Math.random() * 1.4 - 0.7, wet: 0.8, attack: 1.4, fade: 2, muffle: 900 })
    }],
    [12, (at) => sample('groan', { at, dur: 2.4, rate: vary(0.42), gain: 0.05, pan: Math.random() * 1.6 - 0.8, wet: 0.7, attack: 0.5, fade: 1.2, muffle: 900 })],
    [5, (at, _, scene) => alive(scene) && sample('growl-wet', { at, offset: Math.random() * 3, dur: 1.5, rate: 0.5, gain: 0.08, pan: -0.45, wet: 0.45, attack: 0.4, fade: 0.8, muffle: 1300 })],
  ],
}
export default score
