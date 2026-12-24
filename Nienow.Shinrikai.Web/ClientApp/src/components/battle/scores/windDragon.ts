import { duck, noise, sample, take, thump } from '../../sound'
import { dragonCues } from '../dragonFoley'
import { awake, fall, lured, mass, smack, swing, vary } from '../foley'
import type { Score } from '../score'

// Ehécatl, o vento que varre o caminho da chuva: na isca, o fim de tarde parado de Teotihuacan, com o beija-flor zumbindo
// no focinho da estátua; o golpe estoura a pedra, a concha-trompete chama e o vento não para mais de crescer, até os trovões
// de Tláloc. Morto, o vento acaba de uma vez e fica só a chuva mansa.
const somewhere = () => Math.random() * 1.6 - 0.8

/** Apito de vento, o silbato de Ehécatl: a ocarina deslizando de from a to, com o ar soprado por cima da nota. */
function whistle(at: number, pan: number, from: number, to: number, gain: number, dur = 1.1) {
  sample('ocarina', { at, rate: from, rateTo: to, gain, pan, wet: 0.7, dur, attack: 0.12, fade: dur * 0.5 })
  noise({ at, color: 'pink', filter: 'bandpass', from: 1050 * from, to: 1050 * to, q: 7, dur, attack: 0.1, hold: dur * 0.3, gain: gain * 2.2, pan, wet: 0.5 })
}
/** A voz: ave de rapina do tamanho de um templo, com mais sopro que garganta, e o apito por cima. */
function cry(at: number, pan: number, rate = 0.42, gain = 0.5) {
  take('hawk-cry', 4, 0.7, { at, rate: vary(rate, 0.05), gain, pan, wet: 0.45, fade: 0.5 })
  sample('roar-airy', { at: at + 0.05, rate: vary(rate * 1.9, 0.05), gain: gain * 0.75, pan, wet: 0.4, attack: 0.1, fade: 1 })
  whistle(at + 0.1, pan, 0.9, 1.45, gain * 0.16, 1.3)
}
/** A concha-trompete (atecocolli): a nota sobe um pouco até firmar. */
const shell = (at: number, pan: number, gain: number, rate = 1, dur = 3.4) =>
  sample('conch', { at, rate: rate * 0.94, rateTo: rate, dur, gain, pan, wet: 0.65, attack: 0.18, fade: 1.2 })
const gale = (at: number, pan: number, gain: number, rate = 0.8, dur = 2) =>
  take('wind-gust', 4, 2.5, { at, rate: vary(rate), gain, pan, wet: 0.35, dur, attack: 0.15, fade: dur * 0.5 })
const feathers = (at: number, pan: number, gain: number, rate = 1.2) =>
  take('silk', 4, 0.8, { at, rate: vary(rate, 0.15), gain, pan, wet: 0.15, fade: 0.25 })
const stone = (at: number, pan: number, gain: number, rate = 0.6) =>
  take('stone-break', 3, 1.3, { at, rate: vary(rate, 0.15), gain, pan, wet: 0.25, fade: 0.5 })

const score: Score = {
  files: ['bees', 'boom-rubble', 'conch', 'fire', 'gust', 'hawk-cry', 'insects-field', 'leaves', 'ocarina', 'rain-heavy', 'roar-airy', 'roof-smash', 'silk', 'splash-small', 'steam', 'step-dirt', 'step-stone-dry', 'stone-break', 'stones-clatter', 'swoosh', 'thud', 'thunder-roll', 'whistle-thrush', 'wind-gust', 'wind-high', 'wind-howl', 'wind-ruin', 'wings-takeoff'],
  beds: (scene) => {
    const { s } = scene
    if (lured(scene)) return [
      { file: 'insects-field', gain: 0.04, rate: 0.9, muffle: 6000 },
      { file: 'wind-ruin', gain: 0.06, muffle: 1200 },
      { file: 'fire', gain: 0.006, rate: 1.3, pan: -0.4 },
    ]
    if (s === 4) return [{ file: 'rain-heavy', gain: 0.03, rate: 0.9, muffle: 3500 }]
    return [
      { file: 'wind-howl', gain: 0.018 + s * 0.009, rate: 0.8 + s * 0.07, muffle: 1600 + s * 900 },
      ...(s > 1 ? [{ file: 'wind-high' as const, gain: 0.006 + (s - 1) * 0.012, rate: 0.8, muffle: 2200 }] : []),
      ...(s === 3 ? [{ file: 'rain-heavy' as const, gain: 0.035, rate: 1.05 }] : []),
    ]
  },
  smil: dragonCues({
    // Passo: leve para o tamanho, com as garras raspando a calçada, a poeira e as penas que roçam.
    step: (at, pan, weight) => {
      take('step-dirt', 6, 0.55, { at, rate: vary(0.62), gain: 0.1 * weight, pan, wet: 0.15 })
      take('step-stone-dry', 4, 0.25, { at: at + 0.02, rate: vary(0.75), gain: 0.12 * weight, pan, wet: 0.2 })
      thump(at, 0.9, 0.05 * weight, pan)
      feathers(at - 0.06, pan, 0.035 * weight, 1.3)
    },
    // Baforada: não há fogo; é uma ventania que apita ao sair.
    breath: (at, pan, { s }) => {
      sample('gust', { at: at - 0.15, dur: 2, rate: 0.85, gain: 0.35 - s * 0.05, pan, wet: 0.35, attack: 0.15, fade: 1 })
      gale(at, pan, 0.25, 1, 1.8)
      whistle(at, pan, 1.1, 0.7, 0.035, 1.4)
      duck(0.3, 1.5, at)
    },
    // A asa de penas de voo desloca o ar inteiro do quadro.
    beat: (at, pan) => {
      take('wings-takeoff', 3, 1.7, { at: at - 0.1, rate: vary(0.42), gain: 0.16, pan, wet: 0.3, dur: 0.9, fade: 0.5 })
      gale(at - 0.1, pan, 0.16, 0.7, 1.3)
    },
    fold: (at, pan) => feathers(at, pan, 0.08, 0.7),
  }),
  css: [
    // A estátua estoura: a pedra trinca, as lascas chovem, o beija-flor foge, o incenso apaga e a voz acorda com a concha.
    ['wind-crack', 0.05, (at, pan) => {
      stone(at, pan, 0.6, 0.45)
      sample('boom-rubble', { at: at + 0.1, dur: 3.5, rate: 0.75, gain: 0.35, pan, wet: 0.35, fade: 1.8 })
      mass(at, 1.4, 1.2, pan)
      duck(0.6, 2.5, at)
    }, 1],
    ['wind-shard', 0.93, (at, pan) => (Math.random() < 0.35
      ? stone(at, pan, 0.12, 0.9)
      : take('step-stone-dry', 4, 0.25, { at, rate: vary(0.7, 0.25), gain: 0.2, pan, wet: 0.3 })), 0.06],
    ['wind-flee', 0.02, (at, pan) => {
      sample('bees', { at, dur: 0.9, rate: 0.9, rateTo: 1.5, gain: 0.13, pan, wet: 0.2, fade: 0.6 })
      take('whistle-thrush', 2, 1.8, { at, rate: 2.2, gain: 0.04, pan, wet: 0.3, dur: 0.12 })
    }],
    ['wind-blow', 0, (at, pan) => {
      gale(at, pan, 0.3, 1.1, 1.4)
      sample('steam', { at: at + 0.1, offset: 1, dur: 0.6, rate: 1.4, gain: 0.03, pan, wet: 0.2, fade: 0.4 })
    }],
    ['wind-dust', 0.05, (at, pan) => {
      cry(at + 0.6, pan - 0.3, 0.38, 0.75)
      shell(at + 1.5, 0.3, 0.2, 1)
      gale(at + 0.4, pan, 0.4, 0.65, 3)
    }],
    ['teo-crumble', 0.35, (at, pan) => {
      sample('stones-clatter', { at, dur: 1.4, rate: 0.45, gain: 0.35, pan, wet: 0.3, fade: 0.8, muffle: 3500 })
      thump(at, 2.2, 0.3, pan, 0.3)
    }],
    // Curado, a pedra sobe de volta por ele.
    ['wind-creep', 0.05, (at, pan) => sample('stones-clatter', { at, dur: 1.7, rate: 0.35, gain: 0.14, pan, wet: 0.4, attack: 0.5, fade: 0.8, muffle: 1500 })],

    // Golpe: a macuahuitl acerta, uma lâmina de obsidiana parte e as penas voam. Na estátua, só pedra lascando.
    ['dragon-hit', 0.2, (at, pan, scene) => {
      if (lured(scene)) {
        stone(at, pan, 0.5, 0.75)
        take('thud', 3, 0.85, { at, rate: 0.9, gain: 0.25, pan, wet: 0.2 })
        return
      }
      smack(at, 0.8, pan)
      sample('roof-smash', { at, rate: vary(1.5), gain: 0.14, pan, wet: 0.3, fade: 0.3 })
      feathers(at + 0.02, pan, 0.35, 0.9)
      cry(at + 0.08, pan - 0.35, vary(0.55), 0.38)
      duck(0.4, 1, at)
    }, 0.5],
    ['wind-pluck', 0.03, (at, pan) => feathers(at, pan, 0.07, 1.4), 0.12],

    // Ataque: a cabeça avança e sopra espirais de vento com folhas, terra e pedrinhas.
    ['dragon-attack', 0, (at, pan, scene) => {
      if (lured(scene)) return
      cry(at, pan - 0.35, 0.46, 0.65)
      swing(at + 0.1, 1, pan - 0.4, 0.25)
      sample('gust', { at: at + 0.1, rate: 0.75, gain: 0.6, pan: pan - 0.4, wet: 0.35, dur: 2.6, attack: 0.08, fade: 1.4 })
      shell(at + 0.2, pan, 0.12, 0.75, 2.4)
      mass(at + 0.1, 1.3, 1, pan)
      duck(0.5, 1.8, at)
    }, 1],
    ['wind-gust', 0.12, (at, pan) => gale(at, pan, 0.16, vary(1.25, 0.2), 0.9), 0.1],
    ['wind-debris', 0.3, (at, pan) => take('step-stone-dry', 4, 0.25, { at, rate: vary(1.1, 0.3), gain: 0.07, pan, wet: 0.2 }), 0.07],

    // O beija-flor no ninho; os quetzais que cruzam o céu; a chuva que escorre das penas e pinga nas poças.
    ['wind-hover', 0, (at, pan, scene) => lured(scene) && sample('bees', { at, offset: Math.random() * 3, dur: 1.1, rate: vary(0.62, 0.04), gain: 0.035, pan, wet: 0.1, attack: 0.25, fade: 0.4, muffle: 1600 }), 1],
    ['wind-fly', 0.4, (at, pan, scene) => scene.s < 3 && take('whistle-thrush', 2, 1.8, { at, rate: vary(0.62), gain: 0.03, pan, wet: 0.6, dur: 0.5, attack: 0.08, fade: 0.3 }), 3],
    ['wind-drip', 0.9, (at, pan) => take('splash-small', 6, 0.8, { at, rate: 2.2, gain: 0.012, pan, wet: 0.1, dur: 0.15 }), 0.7],
    ['wind-ripple', 0, (at, pan) => take('splash-small', 6, 0.8, { at, rate: vary(1.9), gain: 0.02, pan, wet: 0.2, dur: 0.25, fade: 0.15 }), 0.35],
    ['dragon-lunge', 0.3, (at, pan, scene) => awake(scene) && feathers(at, pan - 0.3, 0.05, 0.8)],

    // Derrota: cai pesado, mas em penas, e o último sopro sai num apito que desce.
    ['dragon-fall', 0.97, (at) => {
      fall(at, 1.2, 0.1)
      feathers(at, 0.1, 0.4, 0.6)
      take('wings-takeoff', 3, 1.7, { at: at - 0.05, rate: 0.5, gain: 0.25, pan: 0.2, wet: 0.35, fade: 0.8 })
      gale(at + 0.05, 0, 0.3, 0.6, 3.2)
      whistle(at + 0.9, -0.3, 0.75, 0.38, 0.05, 2.6)
    }, 3],
  ],
  react(scene, was) {
    if (scene.s === was.s || scene.s < was.s || lured(scene)) return
    if (scene.s === 4) {
      cry(0.03, -0.3, 0.32, 0.6)
      // Tláloc responde de longe, e a concha encerra.
      sample('thunder-roll', { at: 2.6, rate: 0.75, gain: 0.12, wet: 0.6, attack: 0.6, fade: 4, muffle: 900 })
      shell(5.2, 0.5, 0.05, 0.75, 3.8)
      return
    }
    // A cada faixa o vento dá um salto, e as nuvens fecham.
    sample('gust', { at: 0.3, rate: 0.6, gain: 0.3, pan: -0.3, wet: 0.4, attack: 0.5, fade: 2 })
    if (scene.s > 1) sample('thunder-roll', { at: 1, rate: vary(0.85), gain: 0.12 + scene.s * 0.04, pan: somewhere(), wet: 0.5, attack: 0.3, fade: 3, muffle: 1000 + scene.s * 500 })
  },
  loose: [
    // Os pirules e o capim se deitam, mais vezes e com mais força a cada faixa.
    [1.6, (at, _, scene) => awake(scene) && take('leaves', 2, 1.35, { at, rate: vary(0.95), gain: 0.03 + scene.s * 0.02, pan: somewhere(), wet: 0.25, attack: 0.15, fade: 0.6 })],
    // Na calma, a brisa passa pela boca da concha das oferendas.
    [8, (at, _, scene) => lured(scene) && shell(at, -0.3, 0.018, 0.55, 2.6)],
    [4, (at, _, scene) => awake(scene) && gale(at, somewhere(), 0.05 + scene.s * 0.035, 0.75, 3)],
    [8, (at, _, scene) => awake(scene) && whistle(at, somewhere(), 0.55 + Math.random() * 0.3, 0.8 + Math.random() * 0.4, 0.006 + scene.s * 0.003, 1.5)],
    [10, (at, _, scene) => (scene.s === 2 || scene.s === 3) && sample('thunder-roll', { at, rate: vary(0.85), gain: 0.06 * scene.s, pan: somewhere(), wet: 0.6, attack: 0.5, fade: 3, muffle: 1300 })],
  ],
}
export default score
