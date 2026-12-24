import { duck, noise, pick, sample, take } from '../../sound'
import { awake, fall, lightning, lured, mass, smack, vary } from '../foley'
import type { Cue, Score } from '../score'

// Asuka num fim de tarde de verão. Na isca, cigarras, o rio e o deus preso trovejando dentro do palanquim; os relâmpagos da
// bigorna são mudos de propósito. O primeiro golpe estoura as tábuas, e daí em diante os raios são dele.
const RAIN = [0.11, 0.09, 0.06, 0.03]
const RIVER = [0.17, 0.2, 0.21, 0.18]

/** A voz do trovão: o rugido de dragão grave, com o trovão rolando dentro dele. */
function roar(at: number, pan: number, rate: number, gain: number) {
  sample('roar-dragon', { at, rate: vary(rate, 0.05), gain, pan, wet: 0.35, fade: 0.6 })
  sample('thunder-roll', { at, offset: 0.5 + Math.random(), dur: 2 / rate, rate: 1.1, gain: gain * 0.7, pan, wet: 0.3, attack: 0.05, fade: 1.2, muffle: 900 })
  mass(at, 1, gain, pan)
}
/** O trovão que só rola ao longe, por uns quatro segundos. */
const rumble = (at: number, pan: number) => sample('thunder-roll', { at, dur: 4, rate: vary(0.88), gain: 0.1, pan, wet: 0.4, attack: 0.25, fade: 2.6, muffle: 1500 })
const zap = (at: number, pan: number, gain: number, dur: number, rate = 1) => sample('arcs', { at, offset: pick('arcs', 7) * 0.6, dur, rate: vary(rate), gain, pan, wet: 0.2, fade: 0.06 })

const score: Score = {
  files: ['arcs', 'beads', 'breath-dying', 'cicada-dusk', 'cloth-flap', 'doom', 'drip', 'frog', 'gust', 'hiss-snake', 'rain-heavy', 'roar-dragon', 'splash', 'steam', 'step-wet', 'stone-break', 'stream', 'taiko', 'thud', 'thunder-crack', 'thunder-hit', 'thunder-roll', 'wind-howl', 'wood-clap', 'wood-crack'],
  beds: (scene) => {
    const { s } = scene
    if (lured(scene)) return [{ file: 'cicada-dusk', gain: 0.17 }, { file: 'stream', gain: 0.075, pan: 0.2 }]
    if (s === 4) return [{ file: 'cicada-dusk', gain: 0.2 }, { file: 'stream', gain: 0.16, pan: 0.2 }]
    return [
      { file: 'rain-heavy', gain: RAIN[s] },
      { file: 'wind-howl', gain: 0.05 - s * 0.012, rate: 0.75, muffle: 2200 },
      { file: 'stream', gain: RIVER[s], rate: 0.75, pan: 0.2 },
    ]
  },
  css: [
    // Isca: o palanquim estremece com o trovão abafado lá dentro, a madeira batendo nas quatro sacudidas.
    ['asuka-rumble', 0.7, (at, pan, scene) => {
      if (!lured(scene)) return
      sample('thunder-roll', { at: at - 0.1, offset: 0.4, dur: 1.8, rate: 0.8, gain: 0.16, pan, wet: 0.2, attack: 0.15, fade: 1.1, muffle: 420 })
      ;[0.07, 0.14, 0.2, 0.27].forEach((dt, k) => take('wood-clap', 4, 0.35, { at: at + dt, rate: vary(0.55), gain: 0.1 - k * 0.018, pan, wet: 0.15, muffle: 2500 }))
      zap(at + 0.08, pan, 0.03, 0.2, 1.2)
    }],
    ['asuka-flag', 0.5, (at, pan, { s, hp, max }) => take('cloth-flap', 5, 0.8, { at, rate: vary(0.95), gain: s === 4 || hp > max * 0.875 ? 0.012 : 0.06 - s * 0.012, pan, wet: 0.3, muffle: 2600 }), 0.6],
    ['asuka-peck', 0.77, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(1.1), gain: 0.05, pan, wet: 0.2 }), 0.5],

    // Despertar: as tábuas estouram com o raio, ele sai rugindo e os pedaços caem no dique e no arrozal.
    ['asuka-piece', 0, (at, pan) => {
      take('thunder-hit', 2, 3.2, { at, rate: 0.9, gain: 0.5, pan, wet: 0.35, fade: 1.8 })
      sample('doom', { at, rate: 0.6, gain: 0.35, pan, wet: 0.4 })
      ;[0, 0.05, 0.13].forEach((dt, k) => take('wood-crack', 3, 0.8, { at: at + dt, rate: 0.95 - k * 0.15, gain: 0.35, pan: pan + k * 0.2 - 0.2, wet: 0.25 }))
      duck(0.7, 2.5, at)
    }, 1],
    ['asuka-piece', 0.78, (at) => {
      ;[0, 0.06, 0.15, 0.21, 0.33].forEach((dt) => take('wood-clap', 4, 0.35, { at: at + dt, rate: vary(0.6, 0.2), gain: 0.16, pan: Math.random() * 1.2 - 0.6, wet: 0.2 }))
      sample('splash', { at: at + 0.1, rate: 1.4, dur: 0.6, gain: 0.08, pan: 0.3, wet: 0.2, fade: 0.4 })
    }, 1],
    ['thunder-emerge', 0.12, (at, pan, scene) => !lured(scene) && roar(at, pan, 0.6, 0.6)],

    // Tempestade: os raios caem na colina, no Miwa e no arrozal, cada vez mais longe um do outro.
    ['itsu-bolt', 0.91, (at, pan, { s }) => (Math.random() < 0.35 ? lightning(at, 0.3 + s * 0.15, pan) : rumble(at + 0.2, pan)), 1.6],
    ['ryu-arc', 0, (at, pan) => zap(at, pan, 0.07, 0.16, 1.2), 1.1],

    // Rente ao chão: a crista estala, a barriga roça o arroz, a língua de víbora prova o ar e o peito troveja baixo.
    ['ryu-head', 0.3, (at, pan, scene) => awake(scene) && noise({ at, color: 'pink', from: 1400, to: 2600, q: 0.7, dur: 1.1, attack: 0.4, gain: 0.03, pan: pan + 0.4, wet: 0.15 })],
    ...[0.79, 0.87].map((p): Cue => ['thunder-flick', p, (at, pan, scene) => awake(scene) && take('hiss-snake', 4, 1.4, { at, dur: 0.22, rate: 1.4, gain: 0.05, pan, wet: 0.15, fade: 0.12 })]),
    ['ryu-snort', 0.33, (at, pan, scene) => awake(scene) && sample('steam', { at, offset: 1, dur: 0.5, rate: 0.8, gain: 0.04, pan, wet: 0.2, attack: 0.1, fade: 0.35 }), 1],
    ['ryu-jaw', 0.4, (at, pan, scene) => awake(scene) && sample('roar-dragon', { at, offset: 0.5, dur: 1.6, rate: vary(0.38), gain: 0.14, pan, wet: 0.3, attack: 0.3, fade: 0.8, muffle: 900 }), 5],

    // Golpe: a pancada solta a carga do couro em faíscas, as escamas voam e ele urra.
    ['ryu-impact', 0, (at, pan, { s }) => {
      smack(at, 0.9, pan)
      take('beads', 3, 0.8, { at: at + 0.03, rate: vary(0.75), gain: 0.16, pan, wet: 0.2 })
      if (s < 3) zap(at, pan, 0.26, 0.5, 0.85)
      if (s < 4) roar(at + 0.06, pan - 0.2, 0.95, 0.3)
      duck(0.4, 0.8, at)
    }, 0.6],
    ['ryu-rage', 0.1, (at, pan, { s }) => s < 4 && sample('roar-dragon', { at: at + 0.35, offset: 0.4, dur: 1.4, rate: vary(0.5), gain: 0.2, pan, wet: 0.3, attack: 0.1, fade: 0.7, muffle: 2000 }), 0.5],

    // Ataque: os oito tambores do raiko batem três vezes cada um, em roda, e o raio lhe sai da boca.
    ['thunder-beat', 0.45, (at, pan) => take('taiko', 4, 1.7, { at, dur: 0.7, rate: vary(1.15, 0.2), gain: 0.26, pan, wet: 0.3, fade: 0.4 }), 0.06],
    ['ryu-snarl', 0, (at, pan) => roar(at + 0.05, pan, 0.66, 0.45)],
    ['itsu-strike', 0, (at) => {
      take('thunder-hit', 2, 3.2, { at, rate: vary(1, 0.04), gain: 0.3, pan: -0.8, wet: 0.35, fade: 1.8 })
      duck(0.6, 1.6, at)
    }],
    ['ryu-breath', 0, (at, pan) => {
      take('thunder-crack', 2, 6.3, { at, dur: 2.6, rate: 1.1, gain: 0.45, pan, wet: 0.3, fade: 1.6 })
      zap(at, pan, 0.3, 0.55, 0.8)
      zap(at + 0.3, pan - 0.2, 0.2, 0.5, 1.1)
    }],

    // As escamas caem no arrozal; na derrota ele tomba na lama sobre a lápide, que racha, e as últimas faíscas fogem dele.
    ['ryu-shed', 0.93, (at, pan, { s }) => s < 4 && take('drip', 4, 0.3, { at, rate: vary(0.75, 0.25), gain: 0.1, pan, wet: 0.2 }), 0.1],
    ['ryu-dust', 0.02, (at) => {
      fall(at, 1.3)
      sample('splash', { at, rate: 0.65, gain: 0.22, wet: 0.25 })
      ;[0, 0.09, 0.2].forEach((dt) => take('step-wet', 6, 0.45, { at: at + dt, rate: vary(0.45), gain: 0.3, pan: dt * 3, wet: 0.2 }))
    }, 2],
    ['barrow-in', 0.05, (at, pan, { s }) => s === 4 && take('stone-break', 3, 1.3, { at, rate: 0.65, gain: 0.3, pan, wet: 0.3 }), 3],
    ['thunder-fizzle', 0, (at, pan) => zap(at, pan, 0.05, 0.12, 1.4), 0.9],
    ['ryu-steam', 0.02, (at, pan, { s }) => s === 4 && sample('steam', { at, offset: 0.8, dur: 4, rate: 0.75, gain: 0.05, pan, wet: 0.3, attack: 0.8, fade: 2.5 }), 60],
  ],
  react(scene, was) {
    if (scene.s <= was.s) return
    if (scene.s === 4) {
      roar(0.03, -0.2, 0.46, 0.45)
      sample('breath-dying', { at: 2.4, offset: 1.1, dur: 3.6, rate: 0.7, gain: 0.11, pan: -0.4, wet: 0.3, attack: 0.3, fade: 2, muffle: 2500 })
      return
    }
    // A cada faixa a tempestade perde força: uma rajada passa por ele e o trovão se afasta.
    if (lured(was)) return
    sample('gust', { at: 0.2, rate: 0.75, gain: 0.14, wet: 0.35, attack: 0.4, fade: 1.8, muffle: 3000 })
    rumble(0.9, 0.6)
  },
  loose: [
    // Sapos do arrozal, calados enquanto chove.
    [2.2, (at, _, scene) => (lured(scene) || scene.s === 4) && take('frog', 5, 0.42, { at, rate: vary(1, 0.15), gain: 0.04, pan: Math.random() * 1.6 - 0.8, wet: 0.3 })],
  ],
}
export default score
