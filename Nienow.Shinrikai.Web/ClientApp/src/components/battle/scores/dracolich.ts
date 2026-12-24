import { crackle, duck, noise, sample, take, thump } from '../../sound'
import { dragonCues } from '../dragonFoley'
import { awake, lured, mass, smack, swing, vary } from '../foley'
import type { Scene, Score } from '../score'

// Níðhöggr em Náströnd: tudo é molhado. Na isca, a gruta alagada, as moscas e ele roendo um morto; ao subir, o rio
// inteiro desaba. A voz é um estertor: ar que passa por carne solta. O coração exposto bate mais devagar a cada faixa, e na
// derrota dá os últimos golpes sozinho, antes de os corvos descerem.
const somewhere = () => Math.random() * 1.6 - 0.8
// As camadas do cenário têm uma cópia fora do quadro, que o motor às vezes escuta primeiro: a ela, um lugar qualquer.
const inside = (pan: number) => (Math.abs(pan) === 1 ? somewhere() : pan)

/** A voz: o ar arranhando a garganta aberta, o ronco molhado do peito e, no fim, o líquido que ele engole. */
function rasp(at: number, pan: number, rate = 0.55, gain = 0.5, dur = 2.6) {
  sample('breath-dying', { at, offset: 1.35, dur, rate: vary(rate, 0.05), gain, pan, wet: 0.35, attack: 0.08, fade: 0.9 })
  sample('growl-wet', { at, offset: Math.random() * 1.5, dur, rate: rate * 0.75, gain: gain * 0.7, pan, wet: 0.3, attack: 0.15, fade: 1 })
  take('gurgle', 4, 2.2, { at: at + dur * 0.5, rate: vary(0.6), gain: gain * 0.35, pan, wet: 0.3, attack: 0.1, fade: 0.5, dur: dur * 0.7 })
  mass(at, dur * 0.6, gain, pan)
}
const squelch = (at: number, pan: number, gain: number, rate = 0.7) =>
  take('squelch', 6, 0.8, { at, rate: vary(rate, 0.12), gain, pan, wet: 0.15 })
const splat = (at: number, pan: number, gain: number, rate = 0.7) =>
  take('splat', 4, 0.65, { at, rate: vary(rate, 0.15), gain, pan, wet: 0.2 })
/** Coisa que cai no rio de veneno: o tapa na superfície, a coluna que sobe e o que ela puxa para o fundo. */
function plunge(at: number, size: number, pan: number) {
  sample('splash', { at, rate: vary(1.15 - size * 0.45), gain: 0.42 * size, pan, wet: 0.35, fade: 0.8 })
  sample('plunge', { at: at + 0.1, rate: vary(0.9 - size * 0.25), gain: 0.3 * size, pan, wet: 0.3, fade: 0.8 })
  thump(at, size * 1.6, 0.35 * size, pan, 0.3)
}
/** Batida do coração, abafada pela carne; beat é o segundo tempo, mais curto e mais claro. */
const pulse = (at: number, pan: number, gain: number, beat = false) => {
  noise({ at, color: 'brown', filter: 'lowpass', from: beat ? 150 : 105, q: 2.5, dur: beat ? 0.14 : 0.2, attack: 0.012, gain, pan, wet: 0.15 })
  squelch(at, pan, gain * 0.12, 1.2)
}
const wings = (at: number, pan: number, gain: number) => take('wings-takeoff', 3, 1.7, { at, rate: vary(0.95), gain, pan, wet: 0.3 })
const caw = (at: number, pan: number, gain: number, muffle = 5000) =>
  take('raven', 2, 0.9, { at, rate: vary(0.88), gain, pan, wet: 0.45, muffle })

// O coração se ouve pouco por trás das costelas; pendurado para fora (até 12,5%), é ele que enche a cena.
const heartGain = ({ hp, max, s }: Scene) => (hp / max <= 0.125 ? 0.5 : 0.09 + s * 0.05)

const score: Score = {
  files: ['blade-scrape', 'bones-break', 'bones-crack', 'boom-rubble', 'breath-dying', 'chew-wet', 'choir-uh', 'cloth-flap', 'fire-whoosh', 'flies', 'growl-wet', 'gurgle', 'gust', 'howl-wolf', 'moan-dead', 'mud-bubbles', 'plunge', 'raven', 'ravens-many', 'sea-cave', 'snarl-dog', 'splash', 'splat', 'squelch', 'steam', 'step-wet', 'stones-clatter', 'stream', 'swoosh', 'thud', 'wind-ruin', 'wings-takeoff', 'wood-crack'],
  beds: (scene) => {
    const { s, censored } = scene
    return [
      { file: 'sea-cave', gain: s === 4 ? 0.024 : 0.026, rate: 0.75, muffle: 3000 },
      { file: 'stream', gain: 0.05, rate: 0.6, muffle: 1100, pan: -0.2 },
      { file: 'mud-bubbles', gain: 0.012, rate: 0.6, muffle: 1500, pan: 0.5 },
      { file: 'wind-ruin', gain: 0.012 + s * 0.003, rate: 0.7, muffle: 900 },
      ...(s > 0 ? [{ file: 'ravens-many' as const, gain: s === 4 ? 0.035 : 0.004 + s * 0.005, rate: 0.9, muffle: 3500, wet: 0.4 }] : []),
      ...(censored ? [] : [{ file: 'flies' as const, gain: lured(scene) ? 0.014 : 0.007 + s * 0.003, muffle: 6000, pan: lured(scene) ? -0.7 : 0.1 }]),
      // As almas dos que ele devorou sobem pela luz.
      ...(s === 4 ? [{ file: 'choir-uh' as const, gain: 0.016, rate: 0.75, muffle: 1200, wet: 0.8 }] : []),
    ]
  },
  smil: [
    ...dragonCues({
      // Passo: a pata mole entra no lodo, o rio se abre em volta dela e um osso solto range.
      step: (at, pan, weight, { s }) => {
        squelch(at, pan, 0.14 * weight, 0.5)
        take('step-wet', 6, 0.45, { at, rate: vary(0.5), gain: 0.12 * weight, pan, wet: 0.2 })
        sample('splash', { at, offset: 0.15, dur: 0.7, rate: vary(0.9), gain: 0.035 * weight, pan, wet: 0.25, attack: 0.05, fade: 0.5, muffle: 2500 })
        thump(at, 1.4, 0.07 * weight, pan)
        if (Math.random() < 0.25 + s * 0.1) take('bones-crack', 4, 1.05, { at: at + 0.12, rate: vary(0.55), gain: 0.07 * weight, pan, wet: 0.2, dur: 0.6 })
      },
      // Baforada: vômito de veneno em gás, que ferve e chia, sem estouro de fogo.
      breath: (at, pan) => {
        sample('steam', { at, offset: 0.5, dur: 1.6, rate: 0.55, gain: 0.2, pan, wet: 0.35, attack: 0.12, fade: 0.8 })
        take('gurgle', 4, 2.2, { at, rate: 0.85, gain: 0.3, pan, wet: 0.25, dur: 1.5, fade: 0.5 })
        take('fire-whoosh', 3, 1, { at, rate: 0.4, gain: 0.14, pan, wet: 0.35, attack: 0.1, muffle: 1500 })
        duck(0.3, 1.4, at)
      },
      // A asa é couro podre: bate frouxa, estala e respinga.
      beat: (at, pan) => {
        take('cloth-flap', 5, 0.8, { at, rate: vary(0.3), gain: 0.16, pan, wet: 0.35, muffle: 1800 })
        sample('gust', { at: at - 0.1, dur: 1.1, rate: 0.55, gain: 0.05, pan, wet: 0.4, attack: 0.15, fade: 0.6, muffle: 1000 })
        squelch(at + 0.05, pan, 0.08, 0.55)
      },
      fold: (at, pan) => take('bones-crack', 4, 1.05, { at, rate: vary(0.45), gain: 0.05, pan, wet: 0.3, muffle: 2500 }),
    }),
    ['[data-sound=breath]', () => 0.05, (at) => sample('breath-dying', { at, dur: 1.15, rate: 0.9, gain: 0.12, pan: -0.5, wet: 0.3, attack: 0.3, fade: 0.15 })],
    // Isca: ele puxa a tripa do morto e mastiga; as mãos dos afogados rompem a água e somem.
    ['[data-sound=gnaw]', 0.5, (at, pan) => squelch(at, pan, 0.12, 0.8)],
    ['[data-sound=gnaw]', 0.66, (at, pan) => {
      sample('chew-wet', { at, offset: Math.random() * 3, dur: 1.1, rate: vary(0.62), gain: 0.16, pan, wet: 0.25, fade: 0.4 })
      if (Math.random() < 0.4) take('bones-crack', 4, 1.05, { at: at + 0.3, rate: 0.7, gain: 0.12, pan, wet: 0.25 })
    }],
    ['[data-sound=drown]', 0.3, (at, pan) => {
      sample('splash', { at, offset: 0.1, dur: 0.8, rate: 1.25, gain: 0.06, pan, wet: 0.35, fade: 0.6 })
      take('moan-dead', 3, 3.2, { at: at + 0.1, rate: vary(1.1), dur: 1.6, gain: 0.05, pan, wet: 0.5, muffle: 1800, fade: 0.5 })
    }, 1.2],
    ['[data-sound=drown]', 0.7, (at, pan) => take('gurgle', 4, 2.2, { at, rate: vary(0.95), gain: 0.07, pan, wet: 0.3, dur: 1.2, fade: 0.5 }), 1.2],
    // O corpo aberto: coração, pulmão furado, pústulas, e o que pinga e se arrasta.
    ['[data-sound=heart]', 0.09, (at, pan, scene) => pulse(at, pan, heartGain(scene)), 0.25],
    ['[data-sound=heart]', 0.3, (at, pan, scene) => pulse(at, pan, heartGain(scene) * 0.7, true), 0.2],
    ['[data-sound=lung]', 0.02, (at, pan) => sample('breath-dying', { at, offset: 0.1, dur: 1.2, rate: 0.7, gain: 0.05, pan, wet: 0.2, attack: 0.4, fade: 0.3, muffle: 2800 }), 2],
    ['[data-sound=lung]', 0.54, (at, pan) => noise({ at, color: 'pink', filter: 'bandpass', from: 2400, to: 900, q: 3, dur: 1.5, attack: 0.2, gain: 0.03, pan, wet: 0.2 }), 2],
    ['[data-sound=pustule]', 0.72, (at, pan) => splat(at, pan, 0.06, 1.5), 1],
    ['[data-sound=drip]', 0.7, (at, pan) => splat(at, pan, 0.02, 2), 0.7],
    ['[data-sound=crawl]', 0.35, (at, pan) => squelch(at, pan, 0.08, 0.6), 2],
    // Os corvos arrancam tiras da asa caída e, no fim, a tripa da carcaça.
    ['[data-sound=tug]', 0.7, (at, pan) => {
      squelch(at, pan, 0.07, 1.1)
      noise({ at, color: 'pink', filter: 'bandpass', from: 900, to: 2200, q: 1.5, dur: 0.18, gain: 0.04, pan, wet: 0.15 })
    }, 0.9],
    // Asa, cauda e pata que se soltam batem no rio; os órgãos despencam um a um do talho.
    ['.drop-fall[type="translate"]', 0.96, (at, pan) => {
      plunge(at, 1, pan)
      splat(at, pan, 0.4, 0.5)
      duck(0.4, 1, at)
    }, 0.4],
    ['[data-sound=spill]', 0.7, (at, pan) => {
      splat(at, pan, 0.3, 0.55)
      sample('splash', { at, rate: 1.2, gain: 0.1, pan, wet: 0.3, dur: 0.9, fade: 0.6 })
    }, 0.1],
  ],
  css: [
    // Ele sobe do rio: os corvos fogem, o morto é puxado, a água incha, estoura em colunas e escorre das costas.
    ['nastrond-flight', 0, (at, pan, scene) => {
      if (lured(scene)) return
      wings(at, pan, 0.2)
      caw(at + 0.15, pan, 0.14)
    }, 0.1],
    ['nastrond-drag', 0.35, (at, pan, scene) => !lured(scene) && take('gurgle', 4, 2.2, { at, rate: 0.6, gain: 0.3, pan, wet: 0.3, fade: 0.6 })],
    ['nastrond-swell', 0, (at, pan) => {
      sample('plunge', { at, rate: 0.5, gain: 0.35, pan, wet: 0.35, attack: 0.2 })
      mass(at, 1.6, 1.3, pan)
      duck(0.5, 2.5, at)
    }],
    ['nastrond-jet', 0.12, (at, pan) => sample('splash', { at, rate: vary(0.7), gain: 0.2, pan, wet: 0.35, fade: 0.8 }), 0.12],
    ['nastrond-rise', 0.3, (at, pan) => {
      rasp(at, pan - 0.2, 0.52, 0.75, 3.6)
      sample('boom-rubble', { at, offset: 3, dur: 3, rate: 0.5, gain: 0.2, pan, wet: 0.4, attack: 0.3, fade: 1.5, muffle: 1600 })
    }],
    ['nastrond-roll', 0.75, (at, pan) => sample('splash', { at, rate: 0.6, gain: 0.12, pan, wet: 0.4, muffle: 2200 }), 0.3],
    ['nastrond-pour', 0.25, (at, pan) => noise({ at, color: 'white', filter: 'bandpass', from: 2600, to: 1300, q: 0.7, dur: 0.8, attack: 0.1, gain: 0.035, pan, wet: 0.3 }), 0.1],
    ['nastrond-sink', 0.35, (at, pan) => {
      plunge(at, 1.2, pan)
      take('gurgle', 4, 2.2, { at: at + 0.6, rate: 0.5, gain: 0.3, pan, wet: 0.4 })
    }],
    ['nastrond-burst', 0.7, (at, pan) => take('gurgle', 4, 2.2, { at, rate: 1.5, gain: 0.05, pan, wet: 0.2, dur: 0.35, fade: 0.2 }), 0.15],

    // Golpe: o corte entra na carne podre, ela rasga, respinga, e os pedaços chovem no rio com o que o teto solta.
    ['dragon-hit', 0.2, (at, pan, scene) => {
      smack(at, 0.9, pan)
      splat(at, pan, 0.45, 0.55)
      if (lured(scene)) take('gurgle', 4, 2.2, { at: at + 0.2, rate: 0.5, gain: 0.35, pan: -0.4, wet: 0.35 })
      else rasp(at + 0.1, pan - 0.3, vary(0.72), 0.42, 1.4)
      duck(0.4, 1, at)
    }, 0.5],
    ['lich-rip', 0.35, (at, pan) => {
      squelch(at, pan, 0.3, 0.6)
      noise({ at, color: 'pink', filter: 'bandpass', from: 600, to: 2600, q: 1.2, dur: 0.3, attack: 0.02, gain: 0.12, pan, wet: 0.2 })
      take('bones-crack', 4, 1.05, { at: at + 0.05, rate: 0.75, gain: 0.25, pan, wet: 0.2 })
    }, 0.6],
    ['lich-gout', 0.4, (at, pan) => take('gurgle', 4, 2.2, { at, rate: 1.1, gain: 0.12, pan, wet: 0.15, dur: 0.9, fade: 0.5 }), 0.6],
    ['lich-fling', 0.92, (at, pan) => splat(at, pan, 0.09, 1.1), 0.13],
    ['lich-plunge', 0.66, (at, pan) => {
      plunge(at, 0.6, pan)
      splat(at, pan, 0.2, 0.8)
    }, 0.2],
    ['nastrond-rubble', 0.92, (at, pan) => (Math.random() < 0.5
      ? sample('splash', { at, offset: 0.1, rate: vary(1.5), gain: 0.05, pan, wet: 0.35, dur: 0.6, fade: 0.4 })
      : take('wood-crack', 3, 0.8, { at, rate: vary(0.8, 0.2), gain: 0.06, pan, wet: 0.4, muffle: 3000 })), 0.17],
    ['nastrond-thump', 0, (at, pan) => sample('stones-clatter', { at, dur: 1.1, rate: 0.4, gain: 0.1, pan, wet: 0.5, attack: 0.05, fade: 0.8, muffle: 1300 }), 1],
    ['nastrond-startle', 0.05, (at, pan) => {
      wings(at, pan, 0.09)
      if (Math.random() < 0.5) caw(at + 0.2, pan, 0.07)
    }, 0.25],
    ['lich-startle', 0.05, (at, pan) => caw(at, pan, 0.18, 9000)],

    // Ataque: a boca escancara e ele vomita o fogo verde de perto.
    ['lich-gape', 0, (at, pan) => rasp(at, pan, 0.6, 0.7, 2.2), 1],
    ['lich-blast', 0.03, (at, pan) => {
      sample('steam', { at, offset: 0.2, dur: 1.7, rate: 0.6, gain: 0.4, pan, wet: 0.35, attack: 0.06, fade: 0.8 })
      take('fire-whoosh', 3, 1, { at, rate: 0.35, gain: 0.35, pan, wet: 0.35 })
      take('gurgle', 4, 2.2, { at, rate: 0.7, gain: 0.45, pan, wet: 0.3 })
      duck(0.5, 1.8, at)
    }, 1],
    ['lich-cinder', 0.4, (at, pan) => crackle({ at, dur: 0.3, rate: 20, gain: 0.05, pan, from: 1500 }), 0.2],
    ['dragon-attack', 0.25, (at, pan, scene) => {
      if (lured(scene)) return
      swing(at, 1, pan - 0.4, 0.2)
      plunge(at + 0.25, 0.8, pan - 0.2)
    }, 1],

    // As cordas arrebentam e os enforcados caem; o lobo chega aos saltos; os corvos pousam.
    ['nastrond-snap', 0, (at, pan) => take('wood-crack', 3, 0.8, { at, rate: vary(1.3), gain: 0.12, pan: inside(pan), wet: 0.45, muffle: 4000 }), 0.2],
    ['nastrond-snap', 0.92, (at, pan) => take('thud', 3, 0.85, { at, rate: vary(0.85), gain: 0.16, pan: inside(pan), wet: 0.5, muffle: 1500 }), 0.2],
    ['nastrond-come', 0.02, (at) => take('howl-wolf', 4, 2.7, { at, rate: vary(0.85), gain: 0.1, pan: somewhere(), wet: 0.6, muffle: 2500, fade: 0.8 }), 2],
    ...[0.24, 0.48, 0.72].map((p): [string, number, (at: number, pan: number) => void, number] => ['nastrond-come', p, (at, pan) => take('step-wet', 6, 0.45, { at, rate: vary(1), gain: 0.07, pan, wet: 0.3 }), 0.1]),
    ['nastrond-land', 0.75, (at, pan) => {
      wings(at, inside(pan), 0.06)
      if (Math.random() < 0.4) caw(at + 0.3, somewhere(), 0.08)
    }, 0.35],

    // Os tendões esticam e rompem, a cabeça despenca; o coração escorrega para fora.
    ['lich-snap', 0.64, (at, pan) => {
      take('bones-crack', 4, 1.05, { at, rate: 0.9, gain: 0.4, pan, wet: 0.2 })
      squelch(at, pan, 0.35, 1)
    }, 0.06],
    ['lich-heart-slip', 0.55, (at, pan) => {
      squelch(at, pan, 0.5, 0.5)
      splat(at + 0.05, pan, 0.35, 0.6)
    }],
    // Derrota: ele cai de uma vez, o gás estoura a barriga, o coração tomba no rio e bate sozinho até parar.
    ['dragon-fall', 0.97, (at) => {
      plunge(at, 1.6, 0.1)
      splat(at, 0.1, 0.6, 0.4)
      sample('bones-break', { at, rate: 0.6, gain: 0.3, wet: 0.3, fade: 1.5, muffle: 4000 })
      mass(at, 1.6, 1.4)
      take('gurgle', 4, 2.2, { at: at + 1, rate: 0.45, gain: 0.3, pan: 0.1, wet: 0.35, fade: 1 })
      duck(0.6, 3, at)
    }, 3],
    ['lich-heart-drop', 0.52, (at, pan) => plunge(at, 0.5, pan)],
    ...([[0.05, 0.55], [0.17, 0.4], [0.41, 0.3], [0.8, 0.16]] as const).map(([p, gain]): [string, number, (at: number, pan: number) => void] => ['lich-last-beat', p, (at, pan) => pulse(at, pan, gain)]),
  ],
  react(scene, was) {
    if (scene.s === 4 && was.s < 4) {
      rasp(0.03, -0.2, 0.42, 0.6, 3)
      sample('breath-dying', { at: 3.2, offset: 3.2, rate: 0.5, gain: 0.16, pan: -0.4, wet: 0.5, attack: 0.5, fade: 3, muffle: 2200 })
    }
    // A 62,5% a barriga se rasga de vez.
    if (scene.hp / scene.max <= 0.625 && was.hp / was.max > 0.625 && !scene.censored) {
      squelch(0.1, 0.05, 0.6, 0.4)
      noise({ at: 0.1, color: 'pink', filter: 'bandpass', from: 300, to: 1500, q: 1, dur: 0.8, attack: 0.05, gain: 0.25, pan: 0.05, wet: 0.25 })
    }
  },
  loose: [
    // Ele mesmo: na isca, bufa pela água; de pé, arfa entre os passos.
    [6, (at, _, scene) => (lured(scene) ? take('gurgle', 4, 2.2, { at, rate: vary(0.42), gain: 0.09, pan: -0.35, wet: 0.35, attack: 0.3, fade: 0.8 }) : awake(scene) && sample('growl-wet', { at, offset: Math.random() * 3, dur: 2, rate: 0.5, gain: 0.09, pan: -0.4, wet: 0.3, attack: 0.5, fade: 0.9 }))],
    // Longe: os condenados do Slíðr, as lâminas que o rio arrasta, os lobos na carniça e os corvos.
    [7, (at) => take('moan-dead', 3, 3.2, { at, rate: vary(0.85), gain: 0.03, pan: somewhere(), wet: 0.8, muffle: 1100, attack: 0.3, fade: 0.9 })],
    [9, (at) => take('blade-scrape', 7, 0.5, { at, rate: vary(0.7), gain: 0.02, pan: somewhere(), wet: 0.7, muffle: 3000 })],
    [7, (at) => take('snarl-dog', 4, 1.05, { at, rate: vary(0.75), gain: 0.03, pan: somewhere(), wet: 0.5, muffle: 1600 })],
    [6, (at) => caw(at, somewhere(), 0.04, 2800)],
  ],
}
export default score
