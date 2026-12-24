import { duck, noise, pick, sample, take } from '../../sound'
import { awake, fall, lightning, lured, mass, smack, vary } from '../foley'
import type { Cue, Score } from '../score'

// O mar de Itsukushima. Na isca, a maré cheia bate de leve e a flauta do gozabune vem de longe, com o dragão roncando no
// fundo; ele sobe na tromba-d'água e traz a tempestade, que enfraquece a cada faixa junto com a maré, até a praia calma.
const RAIN = [0.11, 0.09, 0.06, 0.03, 0]
const WIND = [0.05, 0.04, 0.03, 0.018, 0]
const SURF = [0.07, 0.055, 0.04, 0.025, 0]

/** A voz do Ryū: bramido de bugio muito mais lento, oco e molhado, com a massa do corpo por baixo. */
function bellow(at: number, pan: number, rate: number, gain: number, dur: number, muffle = 4500) {
  sample('monkey-howl', { at, offset: Math.random() * 1.2, dur, rate: vary(rate), rateTo: rate * 0.86, gain, pan, wet: 0.4, attack: 0.06, fade: dur * 0.45, muffle })
  mass(at, dur * 0.8, gain, pan)
}

const score: Score = {
  files: ['arcs', 'beads', 'breath-dying', 'bubbles', 'crystal', 'doom', 'drip', 'fire-whoosh', 'flute-bamboo', 'growl-hollow', 'gust', 'monkey-howl', 'paper', 'plunge', 'rain-heavy', 'splash', 'steam', 'step-dirt', 'step-wet', 'stream', 'taiko', 'thud', 'thunder-crack', 'thunder-hit', 'thunder-roll', 'waves-lap', 'waves-surf', 'wind-howl', 'wood-crack'],
  beds: (scene) => {
    const { s } = scene
    if (lured(scene) || s === 4) return [{ file: 'waves-lap', gain: 0.24 }]
    return [
      { file: 'rain-heavy', gain: RAIN[s] },
      { file: 'wind-howl', gain: WIND[s], rate: 0.8, muffle: 3000 },
      { file: 'waves-surf', gain: SURF[s], rate: 0.75 },
    ]
  },
  css: [
    // Isca: a joia sobe e desce na marola, as bolhas saem das narinas dele e o barco passa tocando para a deusa.
    ['ryu-bob', 0.96, (at, pan, scene) => lured(scene) && take('drip', 4, 0.3, { at, rate: vary(0.6), gain: 0.07, pan, wet: 0.3 })],
    ['ryu-bubble', 0.15, (at, pan, scene) => lured(scene) && sample('bubbles', { at, offset: Math.random() * 9, dur: 0.6, rate: 0.8, gain: 0.05, pan, attack: 0.1, fade: 0.3, muffle: 900 }), 1.5],
    ['itsu-boat', 0.14, (at, pan, scene) => {
      if (!lured(scene)) return
      sample('flute-bamboo', { at, rate: 0.9, gain: 0.05, pan, wet: 0.6, attack: 0.5, fade: 1.5, muffle: 1800 })
      ;[0.4, 4.9].forEach((dt) => take('taiko', 4, 1.7, { at: at + dt, gain: 0.05, pan, wet: 0.6, muffle: 700 }))
    }],

    // A tromba-d'água: o mar abre, gira e despeja, e ele berra lá de dentro; ao dormir de novo, só a água o engole.
    ['itsu-spout', 0, (at, pan, scene) => {
      sample('plunge', { at, rate: 0.7, gain: 0.45, pan, wet: 0.35 })
      sample('waves-surf', { at, offset: Math.random() * 6, dur: 2.4, rate: 0.9, rateTo: 1.3, gain: 0.35, pan, wet: 0.3, attack: 0.5, fade: 1 })
      sample('gust', { at: at + 0.2, rate: 0.75, gain: 0.25, pan, wet: 0.3, attack: 0.3, fade: 1.2 })
      duck(0.5, 2, at)
      if (lured(scene)) return
      bellow(at + 0.75, pan, 0.5, 0.55, 2)
      sample('stream', { at: at + 1.3, dur: 2.2, rate: 0.75, gain: 0.5, pan, wet: 0.2, attack: 0.3, fade: 1.6 })
    }],

    // Tempestade: cada clarão tem o seu trovão, uns perto e a maioria longe; a espuma bate nos pilares do torii.
    ['itsu-bolt', 0.91, (at, pan, { s }) => lightning(at + s * 0.2, Math.random() < 0.4 ? 0.4 + s * 0.12 : 1, pan), 2],
    ['itsu-spray-up', 0.05, (at, _, scene) => awake(scene) && scene.s < 3 && sample('splash', { at, rate: vary(1.1), dur: 1, gain: 0.05 - scene.s * 0.012, pan: Math.random() * 1.4 - 0.7, wet: 0.2, fade: 0.6, muffle: 3500 }), 1.1],
    ['ryu-arc', 0, (at, pan) => sample('arcs', { at, offset: pick('arcs', 7) * 0.6, dur: 0.14, rate: vary(1.3), gain: 0.05, pan, wet: 0.2, fade: 0.06 }), 1.6],

    // O corpo ondulando no ar, o bafo e a boca que se abre num ronco oco.
    ...[0.2, 0.7].map((p): Cue => ['ryu-head', p, (at, pan, scene) => awake(scene) && noise({ at, color: 'pink', from: 260, to: 620, q: 0.8, dur: 1.3, attack: 0.5, gain: 0.07, pan: pan + 0.3, wet: 0.3 })]),
    ['ryu-snort', 0.33, (at, pan, scene) => awake(scene) && sample('steam', { at, offset: 1, dur: 0.6, rate: 0.7, gain: 0.05, pan, wet: 0.2, attack: 0.12, fade: 0.4 }), 1],
    ['ryu-jaw', 0.4, (at, pan, scene) => awake(scene) && take('growl-hollow', 4, 2.65, { at, dur: 1.6, rate: vary(0.5), gain: 0.12, pan, wet: 0.3, attack: 0.2, fade: 0.8, muffle: 1600 }), 5],

    // Golpe: a pancada no flanco molhado, as escamas, a descarga da tempestade e o grito; a gekirin acende e ele rosna.
    ['ryu-impact', 0, (at, pan, { s }) => {
      smack(at, 0.9, pan)
      sample('splash', { at, rate: 1.35, dur: 0.7, gain: 0.16, pan, wet: 0.2, fade: 0.4 })
      take('beads', 3, 0.8, { at: at + 0.03, rate: vary(0.75), gain: 0.16, pan, wet: 0.2 })
      if (s < 3) sample('arcs', { at, offset: pick('arcs', 7) * 0.6, dur: 0.4, rate: 0.9, gain: 0.14, pan, wet: 0.2 })
      if (s < 4) bellow(at + 0.06, pan - 0.2, 0.92, 0.34, 0.9)
      duck(0.4, 0.8, at)
    }, 0.3],
    ['ryu-rage', 0.1, (at, pan, { s }) => s < 4 && take('growl-hollow', 4, 2.65, { at: at + 0.3, dur: 1.4, rate: vary(0.7), gain: 0.2, pan, wet: 0.3, attack: 0.1, fade: 0.7 }), 0.5],

    // Ataque: o raio cai do lado do aluno, ele berra e, com a boca escancarada, sopra a tempestade: vento, água e faísca.
    ['itsu-strike', 0, (at) => {
      take('thunder-hit', 2, 3.2, { at, rate: vary(0.95, 0.04), gain: 0.4, pan: -0.6, wet: 0.35, fade: 1.8 })
      sample('doom', { at: at + 0.02, rate: 0.7, gain: 0.25, pan: -0.5, wet: 0.4 })
      duck(0.6, 1.6, at)
    }],
    ['ryu-snarl', 0, (at, pan) => bellow(at + 0.05, pan, 0.6, 0.5, 1.5)],
    ['ryu-breath', 0, (at, pan) => {
      sample('gust', { at, dur: 1.4, rate: 1.1, gain: 0.35, pan, wet: 0.3, attack: 0.08, fade: 0.9 })
      sample('waves-surf', { at, offset: Math.random() * 8, dur: 1.2, rate: 1.5, gain: 0.35, pan, wet: 0.25, attack: 0.08, fade: 0.7 })
      sample('arcs', { at: at + 0.05, offset: pick('arcs', 7) * 0.6, dur: 0.5, rate: 0.8, gain: 0.16, pan, wet: 0.3 })
    }],

    // As escamas arrancadas caem no mar; na derrota, o corpo bate na areia molhada e o vapor sobe dele.
    ['ryu-shed', 0.93, (at, pan, { s }) => s < 4 && take('drip', 4, 0.3, { at, rate: vary(0.7, 0.25), gain: 0.1, pan, wet: 0.3 }), 0.1],
    ['ryu-dust', 0.02, (at) => {
      fall(at, 1.3)
      sample('splash', { at, rate: 0.6, gain: 0.3, wet: 0.3 })
      ;[0, 0.09, 0.2].forEach((dt) => take('step-wet', 6, 0.45, { at: at + dt, rate: vary(0.5), gain: 0.3, pan: dt * 3, wet: 0.2 }))
    }, 2],
    ['ryu-steam', 0.02, (at, pan) => sample('steam', { at, offset: 0.8, dur: 4, rate: 0.7, gain: 0.05, pan, wet: 0.4, attack: 0.8, fade: 2.5 }), 60],
    // Na praia ao amanhecer, o sacerdote sacode o ōnusa de papel.
    ['itsu-onusa', 0.5, (at, pan) => take('paper', 4, 0.75, { at, rate: vary(1.3), gain: 0.03, pan, wet: 0.2 }), 1.4],
  ],
  react(scene, was, event) {
    // Dormindo, o rugido do ataque sobe do fundo do mar.
    if (lured(scene) && lured(was) && event?.kind === 'attack') bellow(0.03, -0.1, 0.38, 0.6, 2.6, 380)
    if (scene.s <= was.s) return
    if (scene.s === 4) {
      bellow(0.03, -0.2, 0.44, 0.5, 2.4)
      sample('crystal', { at: 0.92, rate: 0.7, gain: 0.08, pan: -0.45, wet: 0.4, dur: 1.2 })
      sample('breath-dying', { at: 2.2, offset: 1.1, dur: 3.4, rate: 0.75, gain: 0.11, pan: -0.3, wet: 0.35, attack: 0.3, fade: 2, muffle: 2500 })
      return
    }
    // A cada faixa a maré recua, uma ryūtō se apaga e um cervo foge pela praia; a 25%, o shakuboku racha na testa.
    sample('waves-surf', { at: 0.3, offset: Math.random() * 6, dur: 3.6, rate: 0.8, rateTo: 0.5, gain: 0.16, wet: 0.3, attack: 0.8, fade: 2.2, muffle: 1800 })
    take('fire-whoosh', 3, 1, { at: 0.5, rate: 1.5, gain: 0.07, pan: 0.4, wet: 0.5, muffle: 3000 })
    ;[0.6, 0.72, 0.95, 1.07, 1.3].forEach((dt, k) => take('step-dirt', 6, 0.55, { at: dt, rate: vary(1.5), gain: 0.07 - k * 0.01, pan: -0.8 - k * 0.04, wet: 0.2 }))
    if (scene.s === 3) take('wood-crack', 3, 0.8, { at: 0.1, rate: 1.2, gain: 0.3, pan: -0.3, wet: 0.3 })
  },
}
export default score
