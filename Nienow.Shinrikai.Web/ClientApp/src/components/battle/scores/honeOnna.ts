import { crackle, duck, sample, take, thump } from '../../sound'
import { awake, fall, lightning, lured, mass, smack, swing, vary } from '../foley'
import type { Beat, Cue, Play, Scene, Score } from '../score'

// Noite de Obon em Nezu: o karan-koron dos geta chega pelo jardim, entre os sapos, o tambor da festa e o bambu que bate na
// pedra. Revelada, os bichos calam, Shinzaburō reza atrás do shōji, e debaixo do quimono o que se mexe é osso.

/** Tamanco: o dente de trás e o da frente na pedra, com a madeira oca por cima. */
const geta = (at: number, pan: number, pitch: number, gain: number) => [0, 0.075].forEach((dt, k) => {
  take('geta', 3, 0.42, { at: at + dt, rate: vary(pitch, 0.03), gain: gain * (1 - k * 0.45), pan, wet: 0.25 })
  sample('wood-block', { at: at + dt, rate: vary(pitch * (1 - k * 0.06), 0.02), gain: gain * 0.7 * (1 - k * 0.45), pan, wet: 0.3 })
})
const rustle = (at: number, pan: number, gain = 0.06, rate = 0.82) => take('silk', 4, 0.8, { at, rate: vary(rate), gain, pan, wet: 0.15 })
// A gravação chacoalha uns 12 dB abaixo das outras.
const rattle = (at: number, pan: number, gain: number, dur = 0.4, rate = 1.15) => sample('bones-rattle', { at, offset: Math.random() * 2, dur, rate: vary(rate), gain: gain * 4, pan, wet: 0.2, fade: dur / 2 })
const snap = (at: number, pan: number, gain: number, rate = 1) => take('bones-crack', 4, 1.05, { at, rate: vary(rate), gain, pan, wet: 0.25 })
const foxfire = (at: number, pan: number, gain = 0.2, rate = 0.55) => take('fire-whoosh', 3, 1, { at, rate: vary(rate), gain, pan, wet: 0.4, muffle: 4200 })
/** O lamento dela: a mesma voz que cantarolava, arrastada até virar gemido. */
const wail = (at: number, pan: number, gain: number, rate = 0.55, dur = 3) =>
  sample('hum-woman', { at, offset: 5 + Math.random() * 0.5, dur, rate, rateTo: rate * 0.88, gain, pan, wet: 0.6, attack: 0.5, fade: dur / 2, muffle: 2400 })
const guizo = (at: number, pan: number, gain: number) => take('suzu', 3, 1.3, { at, rate: vary(1.3), gain, pan, wet: 0.35, dur: 0.4, fade: 0.25 })

// Gestos no relógio do svg: a isca de 18 s (LAP) e, por faixa, GROPE, SNATCH, DROOP e a lanterna que procura (hone/gestures.ts).
const coy = (second: number, play: Play): Beat => [18, second, (at, _, scene) => lured(scene) && play(at, 0.05, scene)]
const gesture = (period: number, second: number, stages: number[], play: Play): Beat =>
  [period, second, (at, _, scene) => awake(scene) && stages.includes(scene.s) && play(at, -0.1, scene)]

// Instante do último golpe ou ataque: o tranco do corpo (dragon-hit), encoberto pelo da revelação, só roda quando ela acaba, e aí
// já não é golpe.
let struck = 0

/** Keyframes que várias coisas do jardim dividem: cada som escolhe a sua pelo lugar no quadro e pela hora. */
function shared(name: string, when: number, who: (scene: Scene, pan: number) => boolean, gap: number, play: Play): Cue {
  let last = 0
  return [name, when, (at, pan, scene) => {
    const t = performance.now() / 1000 + at
    if (!who(scene, pan) || t - last < gap) return
    last = t
    play(at, pan, scene)
  }, 0]
}

const score: Score = {
  files: ['beads', 'bell-rin', 'bell-temple', 'bones-break', 'bones-crack', 'bones-rattle', 'card-fan', 'cat-hiss', 'chant-monk', 'cicada-dusk', 'cloth-whip', 'coins', 'crickets', 'crow', 'crystal', 'doom', 'drip', 'fire', 'fire-burst', 'fire-whoosh', 'flies', 'frog', 'geta', 'ghost-flame', 'giggle-woman', 'grunt-man', 'howl-wolf', 'hum-woman', 'ice-crack', 'leaves', 'owl-hoot', 'paper', 'paper-tear', 'rain-heavy', 'scream-woman', 'sigh-woman', 'silk', 'sparrow', 'splash-small', 'steam', 'step-dirt', 'stream', 'suzu', 'swoosh', 'taiko', 'thud', 'thunder-crack', 'thunder-roll', 'wet-cloth', 'wind-gust', 'wind-howl', 'wings-takeoff', 'wood-block'],
  beds: (scene) => {
    const { s } = scene
    const water = { file: 'stream' as const, gain: 0.01, pan: -0.35, muffle: 3000 }
    if (s === 4) return [{ ...water, gain: 0.022 }, { file: 'cicada-dusk', gain: 0.035, pan: -0.3, wet: 0.3, muffle: 5000 }]
    if (lured(scene)) return [water, { file: 'crickets', gain: 0.03, pan: 0.3, muffle: 6000 }, { file: 'fire', gain: 0.012, pan: 0.6, muffle: 3500 }]
    return [
      water,
      { file: 'crickets', gain: 0.016 - s * 0.005, pan: 0.4, muffle: 5000 },
      { file: 'wind-howl', gain: 0.018 + s * 0.012, rate: 0.75, muffle: 1900 },
      { file: 'ghost-flame', gain: 0.04 - s * 0.007, rate: 0.6, pan: 0.2, muffle: 1700 },
      // O nenbutsu do Shinzaburō atrás do shōji, mais fraco a cada faixa.
      { file: 'chant-monk', gain: 0.05 - s * 0.01, pan: -0.65, wet: 0.2, muffle: 1300 },
      ...(s === 3 ? [{ file: 'rain-heavy' as const, gain: 0.02, muffle: 3800 }] : []),
    ]
  },
  clock: [
    // Isca: a gola puxada e devolvida, os dedos nos lábios, o chamado de mão duas vezes; a lanterna sobe e desce com eles.
    ...[3.1, 6.9, 10.1, 14.3, 16.7].map((t) => coy(t, (at, pan) => rustle(at, pan))),
    coy(4.25, (at, pan) => rustle(at, pan, 0.09, 0.66)),
    coy(15.3, (at, pan) => rustle(at, pan, 0.07, 0.7)),
    ...[11.35, 12.85].map((t) => coy(t, (at, pan) => rustle(at, pan - 0.15, 0.05, 0.95))),
    ...[1.2, 4.1, 7.4, 10.6, 11.6, 12.5, 13.4].map((t) => coy(t, (at, pan) => guizo(at, pan + 0.2, 0.022))),
    coy(8.4, (at, pan) => take('giggle-woman', 4, 0.85, { at, rate: vary(0.98, 0.03), gain: 0.06, pan, wet: 0.35, muffle: 5000 })),

    // A mão de osso tateia, agarra o ar e o puxa para o peito.
    ...[1.2, 2.5, 3.7].map((t) => gesture(13, t, [0, 1], (at, pan) => rattle(at, pan, 0.07, 0.3, 1.4))),
    ...[5.3, 6.3].map((t) => gesture(13, t, [0, 1], (at, pan) => snap(at, pan, 0.06, 1.7))),
    gesture(13, 8.65, [0, 1], (at, pan) => {
      swing(at - 0.1, 0.2, pan, 0.08)
      snap(at, pan, 0.14, 1.35)
    }),
    // Três botes curtos, cada um mais longe, e a garra afiada junto do rosto.
    ...[1.1, 2.3, 3.5].map((t, k) => gesture(10, t, [2], (at, pan) => {
      swing(at - 0.1, 0.25, pan, 0.1 + k * 0.03)
      snap(at + 0.05, pan, 0.13 + k * 0.03, 1.3)
    })),
    gesture(10, 7.9, [2], (at, pan) => [0, 0.16, 0.31, 0.45].forEach((dt) => rattle(at + dt, pan + 0.1, 0.07, 0.1, 1.6))),
    // No fim o braço cai e chacoalha pendurado.
    gesture(12, 4, [3], (at, pan) => rattle(at, pan, 0.06, 0.6, 1)),
    gesture(12, 8.1, [3], (at, pan) => {
      rustle(at, pan, 0.08, 0.7)
      ;[0.05, 0.35, 0.7].forEach((dt, k) => rattle(at + dt, pan, 0.12 - k * 0.03, 0.3, 1.1))
    }),
    ...[1.8, 3.5, 5.3, 6.9].map((t) => gesture(11, t, [0, 1, 2], (at, pan) => guizo(at, pan + 0.3, 0.025))),
  ],
  css: [
    // Karan, koron: o primeiro mais agudo, o segundo mais grave, alternados.
    ['hone-step', 0.02, (at, pan) => geta(at, pan, pan < 0.1 ? 1.22 : 0.95, 0.15)],
    ['hone-whisper', 0.47, (at, pan) => take('sigh-woman', 4, 1.15, { at, rate: 0.97, gain: 0.09, pan, wet: 0.45 })],
    ['hone-suzu', 0.5, (at, pan) => guizo(at, pan, 0.007), 5],

    // O jardim: os sapos que se respondem, o tambor e os fogos da festa, o bambu que enche, despeja e bate na pedra, o fūrin.
    shared('nezu-chant', 0.06, (scene) => lured(scene), 0.9, (at, pan) => [0, 0.21, 0.42, 0.6].forEach((dt) => take('frog', 5, 0.42, { at: at + dt, rate: vary(1.05), gain: 0.028, pan, wet: 0.25, dur: 0.2 }))),
    ['nezu-taiko', 0.03, (at, pan) => take('taiko', 4, 1.7, { at, rate: vary(1.05, 0.03), gain: 0.05, pan, wet: 0.6, dur: 0.9, fade: 0.5, muffle: 500 })],
    ['nezu-hanabi', 0.05, (at, pan) => {
      sample('doom', { at: at + 0.35, rate: 1.4, gain: 0.05, pan, wet: 0.7, dur: 1.2, fade: 0.8, muffle: 420 })
      crackle({ at: at + 0.6, dur: 0.7, rate: 26, gain: 0.012, pan, wet: 0.6, from: 1800 })
    }, 1.2],
    ['nezu-shishi', 0.87, (at, pan) => take('splash-small', 6, 0.8, { at, rate: 1.7, gain: 0.03, pan, wet: 0.2, dur: 0.35 })],
    ['nezu-shishi', 0.94, (at, pan) => {
      sample('wood-block', { at, rate: 0.72, gain: 0.13, pan, wet: 0.45 })
      take('geta', 3, 0.42, { at, rate: 0.9, gain: 0.05, pan, wet: 0.4 })
    }],
    shared('nezu-swing', 0.5, (_, pan) => pan > -0.6 && pan < -0.5, 1.4, (at, pan, { s }) => Math.random() < 0.4 + s * 0.15 && take('crystal', 3, 1.45, { at, rate: vary(1.7, 0.02), gain: 0.022 + s * 0.007, pan, wet: 0.45 })),
    ['yuki-drop', 0.95, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(1.15), gain: 0.02, pan, wet: 0.25 }), 0.9],
    ['nezu-kaza', 0.5, (at, pan, { s }) => take('card-fan', 2, 1.5, { at, rate: vary(1.8), gain: 0.007 + s * 0.003, pan, dur: 0.3, fade: 0.2 }), 1.8],
    ['nezu-gust', 0.3, (at, pan, { s }) => take('leaves', 4, 1.35, { at, rate: vary(1.3), gain: 0.02 + s * 0.012, pan, wet: 0.25, dur: 0.5 }), 2.4],
    ['nezu-ofuda-fly', 0.3, (at, pan) => take('paper', 4, 0.75, { at, rate: vary(1.1), gain: 0.03, pan, wet: 0.3 }), 2],
    ['nezu-lightning', 0.91, (at) => lightning(at + 0.7, 0.9, 0.5)],

    // Revelação: a chama azula, a mão arrasta a pele do rosto e o crânio aparece; o jardim inteiro foge.
    ['hone-peel', 0.02, (at, pan) => {
      sample('fire-burst', { at, dur: 1.6, rate: 0.6, gain: 0.32, pan: pan + 0.2, wet: 0.4, attack: 0.1, fade: 1, muffle: 3200 })
      foxfire(at + 0.3, pan + 0.2, 0.22, 0.45)
      guizo(at + 0.1, pan + 0.2, 0.12)
      duck(0.4, 2, at)
    }],
    ['hone-peel', 0.3, (at, pan) => {
      take('wet-cloth', 4, 1.75, { at, rate: 0.75, gain: 0.3, pan, wet: 0.25, dur: 1.2, fade: 0.5 })
      take('paper-tear', 3, 0.8, { at: at + 0.05, rate: 0.5, gain: 0.16, pan, wet: 0.25, muffle: 2600 })
      ;[0.1, 0.34, 0.62].forEach((dt, k) => snap(at + dt, pan, 0.2 + k * 0.08, 1.1 - k * 0.12))
      take('scream-woman', 3, 1.55, { at: at + 0.55, rate: 0.7, gain: 0.32, pan, wet: 0.6, attack: 0.15, fade: 1 })
      mass(at, 1.5, 0.6, pan)
    }],
    ['nezu-chill', 0.05, (at) => take('wind-gust', 4, 2.5, { at, rate: 0.8, gain: 0.22, wet: 0.35, attack: 0.3, fade: 1.2 })],
    ['nezu-paste', 0.4, (at, pan) => take('paper', 4, 0.75, { at, rate: vary(1.4), gain: 0.16, pan, wet: 0.3, dur: 0.25 }), 0.09],
    ['nezu-koi-flee', 0.1, (at, pan) => take('splash-small', 6, 0.8, { at, rate: 1.2, gain: 0.09, pan, wet: 0.25 }), 0.3],
    ['nezu-jump', 0.9, (at, pan) => take('splash-small', 6, 0.8, { at, rate: 1.5, gain: 0.07, pan, wet: 0.25, dur: 0.4 })],
    ['nezu-hiss', 0, (at, pan) => take('cat-hiss', 2, 1.5, { at, rate: 1.1, gain: 0.13, pan, wet: 0.25, dur: 0.7 }), 3],
    ['nezu-heron-flee', 0.05, (at, pan) => take('wings-takeoff', 3, 1.7, { at, rate: 0.8, gain: 0.12, pan, wet: 0.3, dur: 1.2 })],
    ['nezu-tomozo', 0.5, (at, pan) => take('grunt-man', 5, 0.65, { at, rate: 1.05, gain: 0.14, pan, wet: 0.35 })],
    ['nezu-tomozo', 0.85, (at, pan) => take('thud', 3, 0.85, { at, rate: 1.2, gain: 0.14, pan, wet: 0.3 })],
    ['nezu-flee', 0.4, (at, pan) => [0, 0.17, 0.33, 0.5].forEach((dt, k) => take('step-dirt', 6, 0.55, { at: at + dt, rate: vary(1.2), gain: 0.07 - k * 0.013, pan, wet: 0.3 }))],

    // O lamento em sílabas (urameshiya), as moscas, as contas e as moedas do rio dos mortos que caem dela.
    ['hone-moan', 0.04, (at, pan, { s }) => wail(at, pan, 0.075 + s * 0.02, 0.6 - s * 0.04), 9],
    ['hone-bead-fall', 0.97, (at, pan) => take('beads', 3, 0.8, { at, rate: 1.9, gain: 0.03, pan, dur: 0.1, wet: 0.2 }), 1],
    ['hone-mon-fall', 0.92, (at, pan) => take('coins', 6, 0.85, { at, rate: vary(1.05), gain: 0.05, pan, wet: 0.2 }), 1],
    ['hone-frog-jump', 0.1, (at, pan) => take('frog', 5, 0.42, { at, rate: 1.3, gain: 0.05, pan, dur: 0.2 })],

    // Golpe: o osso lasca e o dente cai. O sutra vem em letras que chiam ao queimar nela, ou a luz do Kaion Nyorai com o sino.
    ['dragon-hit', 0.04, (at, pan, scene) => {
      const { s, event } = scene
      if (event?.kind !== 'hit' || performance.now() - struck > 1200) return
      smack(at, 0.45, pan)
      if (lured(scene)) {
        take('sigh-woman', 4, 1.15, { at: at + 0.05, rate: 1.1, gain: 0.26, pan, wet: 0.3 })
        rustle(at, pan, 0.14)
        return
      }
      snap(at, pan, 0.42, 1.05)
      rattle(at + 0.1, pan, 0.16, 0.6)
      take('scream-woman', 3, 1.55, { at: at + 0.08, rate: vary(0.82 - s * 0.03), gain: 0.24, pan, wet: 0.5, dur: 0.8, fade: 0.45 })
      duck(0.3, 0.8, at)
    }, 0.5],
    ['hone-tooth', 0.97, (at, pan) => take('beads', 3, 0.8, { at, rate: 1.6, gain: 0.06, pan, dur: 0.12, wet: 0.2 })],
    ['hone-sutra', 0, (at, pan) => sample('chant-monk', { at, offset: Math.random() * 6, dur: 1.3, rate: 0.98, gain: 0.3, pan: pan - 0.4, wet: 0.4, attack: 0.06, fade: 0.5 }), 1],
    ['hone-sutra', 0.85, (at, pan) => {
      sample('steam', { at, offset: 1 + Math.random(), dur: 0.35, rate: 1.6, gain: 0.1, pan, wet: 0.2, attack: 0.01, fade: 0.28 })
      crackle({ at, dur: 0.12, rate: 40, gain: 0.05, pan, from: 3000 })
    }, 0.09],
    ['hone-kaion', 0.06, (at, pan) => {
      sample('bell-rin', { at, rate: 1.05, gain: 0.5, pan, wet: 0.5, fade: 2.5 })
      take('suzu', 3, 1.3, { at: at + 0.05, rate: 0.95, gain: 0.12, pan, wet: 0.5 })
    }],
    ['hone-scorch', 0.05, (at, pan) => sample('steam', { at, offset: 0.8, dur: 1, rate: 1.1, gain: 0.12, pan, wet: 0.3, attack: 0.05, fade: 0.8 }), 1],

    // O abraço: ela se inclina, os ossos rangem, mãos saem da cova e o frio sobe com ela.
    ['hone-lunge', 0.08, (at, pan) => {
      swing(at, 0.7, pan, 0.26)
      rustle(at, pan, 0.2, 0.7)
      wail(at, pan, 0.42, 0.72, 1.6)
      duck(0.35, 1.1, at)
    }],
    ['hone-lunge', 0.35, (at, pan) => {
      snap(at, pan, 0.4, 0.85)
      rattle(at + 0.08, pan, 0.22, 0.6, 0.95)
      mass(at, 0.7, 0.6, pan)
    }],
    ['hone-grave-hand', 0.18, (at, pan) => {
      take('step-dirt', 6, 0.55, { at, rate: 0.65, gain: 0.2, pan, wet: 0.2 })
      snap(at + 0.06, pan, 0.14, 1.4)
    }, 0.1],
    ['hone-cold-breath', 0.1, (at, pan) => take('sigh-woman', 4, 1.15, { at, rate: 0.6, gain: 0.24, pan, wet: 0.35, attack: 0.1 }), 0.8],
    ['hone-frost-crawl', 0.15, (at, pan) => take('ice-crack', 5, 1.1, { at, rate: vary(1.4), gain: 0.07, pan, wet: 0.3 }), 0.15],
    ['hone-lash', 0.15, (at, pan) => swing(at, 0.1, pan, 0.07), 0.15],
    // O clarão: a lanterna vai para trás, volta e solta a onda de fogo-fátuo.
    ['hone-lantern-trail', 0, (at, pan) => {
      guizo(at, pan, 0.14)
      swing(at + 0.18, 0.5, pan + 0.1, 0.3)
      snap(at + 0.32, pan, 0.2, 1.1)
    }, 1],
    ['hone-wave', 0.12, (at, pan) => {
      sample('fire-burst', { at, dur: 1.6, rate: 0.72, gain: 0.5, pan, wet: 0.4, fade: 1 })
      ;[0.05, 0.28, 0.5].forEach((dt) => foxfire(at + dt, pan - dt * 0.6, 0.28, 0.5 + dt * 0.3))
      thump(at, 1.3, 0.35, pan)
      duck(0.45, 1.2, at)
    }],
    ['hone-ember-fall', 0.85, (at, pan) => sample('steam', { at, offset: 1.2, dur: 0.3, rate: 1.7, gain: 0.05, pan, wet: 0.2, attack: 0.01, fade: 0.25 }), 0.2],

    // A cada faixa, a ofuda do monge gruda, queima e solta a carne; curada, as almas giram em volta dela.
    ['hone-ofuda', 0.13, (at, pan) => {
      take('paper', 4, 0.75, { at, rate: 1.1, gain: 0.35, pan, wet: 0.25, dur: 0.35 })
      smack(at, 0.35, pan)
    }],
    ['hone-burn', 0.38, (at, pan, { s }) => {
      sample('steam', { at, offset: 0.7, dur: 1.2, rate: 0.95, gain: 0.2, pan, wet: 0.3, attack: 0.05, fade: 0.9 })
      crackle({ at, dur: 0.8, rate: 45, gain: 0.08, pan, from: 2600 })
      take('wet-cloth', 4, 1.75, { at: at + 0.2, rate: 0.85, gain: 0.14, pan, wet: 0.2, dur: 0.8, fade: 0.4 })
      if (s > 1) take('cloth-whip', 2, 0.85, { at: at + 0.35, rate: 0.9, gain: 0.12, pan, wet: 0.25 })
    }],
    ['hone-orbit', 0.1, (at, pan) => [0, 0.35, 0.7].forEach((dt, k) => foxfire(at + dt, pan + [0.3, 0, -0.3][k], 0.14, 0.7))],

    // Derrota: estremece, desaba dentro da seda, cada osso no seu tempo, e a lanterna; a alma sai moça outra vez, e o sino.
    ['hone-crumble', 0.02, (at, pan) => {
      rattle(at, pan, 0.4, 0.8, 0.95)
      take('scream-woman', 3, 1.55, { at, rate: 0.66, gain: 0.36, pan, wet: 0.6, fade: 1.1 })
    }],
    ['hone-crumble', 0.36, (at, pan) => {
      sample('bones-break', { at, offset: 1.6, dur: 1.4, rate: 0.95, gain: 0.45, pan, wet: 0.35, fade: 0.5 })
      rustle(at, pan, 0.3, 0.62)
      rustle(at + 0.5, pan, 0.2, 0.7)
      fall(at + 0.55, 0.4, pan)
    }],
    ['hone-death-flare', 0.05, (at, pan) => {
      sample('fire-burst', { at, dur: 1.4, rate: 0.8, gain: 0.3, pan, wet: 0.45, fade: 1.1, muffle: 5000 })
      sample('steam', { at: at + 0.6, offset: 1, dur: 1.6, rate: 0.8, gain: 0.12, pan, wet: 0.35, attack: 0.1, fade: 1.3 })
    }],
    ['hone-fall-piece', 0.97, (at, pan) => {
      take('geta', 3, 0.42, { at, rate: vary(1.5, 0.15), gain: 0.16, pan, wet: 0.3 })
      snap(at, pan, 0.08, 1.7)
    }, 0.06],
    ['hone-fall-loose', 0.97, (at, pan) => {
      rattle(at, pan, 0.2, 0.5, 1.2)
      take('paper', 4, 0.75, { at, rate: 0.8, gain: 0.16, pan: pan + 0.1, wet: 0.25 })
      guizo(at, pan + 0.1, 0.1)
    }, 0.3],
    ['hone-soul', 0.12, (at, pan) => sample('hum-woman', { at, dur: 4.9, rate: 0.97, gain: 0.09, pan, wet: 0.65, attack: 0.6, fade: 1.8, muffle: 3600 }), 3],
    // O sino de Yanaka só depois que o último osso para; as ondas dele no desenho são muitas, os toques, espaçados.
    shared('nezu-toll', 0.01, () => performance.now() - struck > 3500, 8, (at, pan) => sample('bell-temple', { at, gain: 0.17, pan, wet: 0.6, fade: 3, muffle: 3000 })),
    ['nezu-peck', 0.75, (at, pan) => Math.random() < 0.5 && take('sparrow', 2, 1.25, { at, rate: vary(1), gain: 0.03, pan, wet: 0.3 }), 1.2],
  ],
  react(scene, was, event) {
    if (event) struck = performance.now()
    // Isca, o aluno erra: ela esconde a boca na manga e ri baixinho.
    if (event?.kind === 'attack' && lured(scene) && lured(was)) {
      rustle(0.15, 0.05, 0.12)
      take('giggle-woman', 4, 0.85, { at: 0.45, rate: 0.95, gain: 0.2, pan: 0.05, wet: 0.4 })
    }
  },
  loose: [
    [11, (at, _, scene) => scene.s < 4 && take('owl-hoot', 4, 1.6, { at, gain: 0.025, pan: 0.2, wet: 0.65, muffle: 1400 })],
    // O cachorro que uiva para ela e, sem censura, as moscas.
    [14, (at, _, scene) => awake(scene) && take('howl-wolf', 4, 2.7, { at, rate: vary(1.05, 0.04), gain: 0.045, pan: 0.85, wet: 0.55, fade: 0.6, muffle: 2000 })],
    [5, (at, _, scene) => awake(scene) && !scene.censored && sample('flies', { at, offset: Math.random() * 2, dur: 1.4, gain: 0.02 + scene.s * 0.006, pan: Math.random() * 0.4 - 0.2, attack: 0.3, fade: 0.6 })],
    [9, (at, _, { s }) => s === 4 && take('crow', 3, 1.2, { at, rate: 1, gain: 0.035, pan: 0, wet: 0.6, muffle: 2200 })],
  ],
}
export default score
