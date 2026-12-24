import { duck, noise, sample, take, thump } from '../../sound'
import { fall, lured, mass, smack, swing, vary } from '../foley'
import type { Beat, Cue, Play, Scene, Score } from '../score'

// A noite do Odoriba. Na isca, a gata é uma sombra que ronrona atrás do papel e o shamisen da roda vem de longe, do campo.
// Acordada, a música é dela: cada nota cai num passo do passeio, e a dança perde notas conforme ela perde o fôlego.
const dancing = (scene: Scene) => !lured(scene) && scene.s < 3
/** Só com ela ainda atrás do papel: a sombra segue no ciclo dela enquanto se desfaz. */
const inside = (play: Play): Play => (at, pan, scene) => lured(scene) && play(at, pan, scene)

// Notas do shamisen gravadas (offset de 1,4 s), em semitons a partir do dó.
const STRINGS = [0, 2, 3, 6, 7, 9]
/** Uma nota do shamisen: a corda mais próxima, afinada, com o estalo do bachi na pele por baixo. */
function pluck(at: number, note: number, gain: number, pan: number, far = 0) {
  const k = STRINGS.reduce((best, base, i) => (Math.abs(base - note) < Math.abs(STRINGS[best] - note) ? i : best), 0)
  sample('shamisen', { at, offset: k * 1.4, dur: 0.75, rate: vary(2 ** ((note - STRINGS[k]) / 12), 0.004), gain: vary(gain, 0.15), pan, wet: 0.15 + far * 0.4, fade: 0.35, muffle: far ? 1900 : 9000 })
  if (!far) noise({ at, color: 'pink', filter: 'bandpass', from: 1900, q: 1.1, dur: 0.03, gain: gain * 0.8, pan, wet: 0.1 })
}

// Passeio (HALF em Nekomata.tsx): 3 s de passos, um pé no chão a cada 0,3 s; 3 s parada, batendo os pés três vezes; e a
// meia-volta num pulo. A melodia (miyako-bushi em ré) segue esse relógio: segundo, semitom e fôlego que a nota pede.
const HALF = 6.45
const step = (j: number) => 0.12 + j * 0.3
const knee = (k: number) => 3 + k * 0.375
const TUNE: [t: number, note: number, breath: number][] = [
  [step(0), 14, 0], [step(2), 10, 1], [step(3), 9, 0], [step(4), 7, 1], [step(5), 9, 2], [step(6), 10, 0], [step(7), 9, 1], [step(8), 7, 2], [step(9), 3, 0],
  [knee(1), 2, 0], [knee(2), 9, 0], [knee(3), 10, 1], [knee(4), 9, 0], [knee(5), 7, 1], [knee(6), 2, 0], [6, 7, 1], [6.15, 9, 2], [6.3, 10, 1],
  ...([
    [step(0), 9, 0], [step(2), 14, 1], [step(3), 15, 0], [step(4), 14, 1], [step(5), 10, 2], [step(6), 9, 0], [step(7), 7, 1], [step(8), 9, 2], [step(9), 10, 0],
    [knee(1), 9, 0], [knee(2), 7, 0], [knee(3), 3, 1], [knee(4), 7, 0], [knee(5), 3, 1], [knee(6), 2, 0], [6, 2, 1], [6.15, 7, 2], [6.3, 9, 1],
  ] as [number, number, number][]).map(([t, note, breath]): [number, number, number] => [HALF + t, note, breath]),
]
// A roda ao longe, no compasso dos gatinhos (1,1 s).
const RING = [14, 10, 9, null, 7, 9, 10, 9, 7, 3, 2, null, 7, 3, 2, null]
/** De onde ela está no passeio: do meio do quadro até junto da loja, e de volta. */
const spot = (t: number) => (t < HALF ? -0.3 * Math.min(1, t / 3) : -0.3 + 0.3 * Math.min(1, (t - HALF) / 3))
const walk = (t: number, play: Play): Beat => [HALF * 2, t, (at, _, scene) => dancing(scene) && play(at, spot(t), scene)]

const cry = (at: number, pan: number, rate = 0.95, gain = 0.36, dur = 0.9) => take('cat-yowl', 3, 2.5, { at, rate: vary(rate), gain, pan, wet: 0.25, dur, fade: 0.35 })
const wisp = (at: number, pan: number, gain = 0.16) => take('fire-whoosh', 3, 1, { at, rate: vary(0.45), gain, pan, wet: 0.5, attack: 0.15, muffle: 2400 })

/** odo-call é o chamado de todos (grilo, cachorro, sino da torre e galo): cada um sai pelo lugar e pela faixa dele. */
function call(who: (scene: Scene, pan: number) => boolean, gap: number, play: Play): Cue {
  let last = 0
  return ['odo-call', 0.65, (at, pan, scene) => {
    const t = performance.now() / 1000 + at
    if (!who(scene, pan) || t - last < gap) return
    last = t
    play(at, pan, scene)
  }, 0]
}

const score: Score = {
  files: ['beads', 'bell-iron', 'cat-growl', 'cat-hiss', 'cat-meow', 'cat-purr', 'cat-yowl', 'cloth-flap', 'cloth-whip', 'cricket-lone', 'crickets', 'crow', 'crystal', 'dog-bark', 'drip', 'fire-whoosh', 'geta', 'gulp', 'gust', 'owl-hoot', 'paper', 'paper-tear', 'rooster', 'shamisen', 'silk', 'sparrow', 'splash-small', 'steam', 'step-wet', 'step-wood', 'swoosh', 'thud', 'wind-ruin', 'wood-block', 'wood-crack'],
  beds: (scene) => {
    const { s } = scene
    if (s === 4) return [{ file: 'wind-ruin', gain: 0.045, muffle: 1600 }]
    return [
      { file: 'crickets', gain: 0.035 - s * 0.007, pan: 0.35, muffle: 6500 },
      { file: 'wind-ruin', gain: 0.012 + s * 0.007, muffle: 1500 },
      ...(lured(scene) ? [{ file: 'cat-purr' as const, gain: 0.03, pan: -0.6, rate: 0.9, wet: 0.2, muffle: 1500 }] : []),
    ]
  },
  clock: [
    ...RING.flatMap((note, k): Beat[] => (note === null ? [] : [[8.8, k * 0.55, (at, _, scene) => lured(scene) && pluck(at, note, 0.06, 0.45, 1)]])),
    ...TUNE.map(([t, note, breath]) => walk(t, (at, pan, { s }) => breath <= 2 - s && pluck(at, note, 0.12 - s * 0.02, pan))),
    ...[0, HALF].flatMap((from) => [
      ...Array.from({ length: 9 }, (_, j) => walk(from + step(j + 1), (at, pan) => take('step-wet', 6, 0.45, { at, rate: vary(1.25), gain: 0.06, pan, wet: 0.1 }))),
      // A batida dos pés no compasso: a terra e a madeira que marca o tempo da dança.
      ...[2, 4, 6].map((k) => walk(from + knee(k), (at, pan, { s }) => {
        take('step-wet', 6, 0.45, { at, rate: vary(0.95), gain: 0.09, pan, wet: 0.1 })
        sample('wood-block', { at, rate: vary(k === 6 ? 0.9 : 1.2, 0.03), gain: 0.07 - s * 0.015, pan, wet: 0.25 })
      })),
      walk(from + 6.42, (at, pan) => take('step-wet', 6, 0.45, { at, rate: 0.85, gain: 0.1, pan, wet: 0.1 })),
    ]),
  ],
  css: [
    // Isca: a sombra conta a lenda em 14 s. Lambe o óleo, afia as unhas no poste, lava a cara, ouve a amiga lá fora, puxa
    // o tenugui do cabide, dança no assoalho e sai nas quatro patas.
    ...[0.05, 0.99].map((p): Cue => ['neko-pose-a', p, inside((at, pan) => take('gulp', 6, 0.46, { at, rate: vary(1.9), gain: 0.05, pan, wet: 0.1, dur: 0.12, muffle: 3500 }))]),
    ...[0.107, 0.125, 0.143, 0.161, 0.176].map((p): Cue => ['neko-pose-g', p, inside((at, pan) => take('paper-tear', 3, 0.8, { at, rate: vary(0.75), gain: 0.05, pan, wet: 0.15, dur: 0.17, fade: 0.08, muffle: 3000 }))]),
    ...[0.23, 0.28].map((p): Cue => ['neko-pose-e', p, inside((at, pan) => take('gulp', 6, 0.46, { at, rate: vary(2.1), gain: 0.03, pan, dur: 0.1, muffle: 3000 }))]),
    ['neko-pose-b', 0.35, inside((at, pan) => take('cat-meow', 4, 1.18, { at, rate: vary(1.05), gain: 0.07, pan: pan + 0.2, wet: 0.3 })), 1],
    ['neko-rack', 0.625, inside((at, pan) => take('silk', 4, 0.8, { at, rate: 1.1, gain: 0.08, pan, wet: 0.15, muffle: 4000 }))],
    ...[0.67, 0.713, 0.756, 0.799, 0.835].map((p, k): Cue => ['neko-pose-d', p, inside((at, pan) => {
      take('step-wood', 6, 0.5, { at, rate: vary(1.2), gain: 0.07, pan, wet: 0.15, dur: 0.3, muffle: 1800 })
      sample('wood-block', { at, rate: k % 2 ? 0.9 : 1.15, gain: 0.03, pan, wet: 0.2, muffle: 2500 })
    })]),
    ...[0.87, 0.895, 0.91, 0.925].map((p): Cue => ['neko-leave-paper', p, inside((at, pan) => take('step-wood', 6, 0.5, { at, rate: vary(1.5), gain: 0.045, pan, dur: 0.2, muffle: 1500 }))]),
    ['neko-gutter', 0.1, (at, pan) => sample('gust', { at, dur: 0.6, rate: 1.3, gain: 0.07, pan, wet: 0.15, fade: 0.4, muffle: 2500 })],
    ['neko-cower', 0.1, (at, pan) => take('cat-meow', 4, 1.18, { at, rate: 1.25, gain: 0.16, pan, wet: 0.2, dur: 0.5, muffle: 3000 })],
    ['neko-loom', 0.1, (at, pan) => {
      sample('cat-growl', { at, offset: Math.random() * 2, dur: 1.4, rate: 0.55, gain: 0.32, pan, wet: 0.35, attack: 0.15, fade: 0.6 })
      mass(at, 1, 0.35, pan)
    }],

    // Acorda: a sombra incha, o papel rasga com a ripa, ela voa por cima do quintal e pousa no campo; o pano vem atrás.
    ['neko-lunge-shadow', 0, (at, pan) => sample('cat-growl', { at, offset: 1, dur: 0.6, rate: 0.7, rateTo: 1.1, gain: 0.3, pan, wet: 0.25, attack: 0.1 })],
    ['neko-scrap', 0, (at, pan) => {
      take('paper-tear', 3, 0.8, { at, rate: 0.85, gain: 0.45, pan, wet: 0.25 })
      take('wood-crack', 3, 0.8, { at, rate: 1.25, gain: 0.25, pan, wet: 0.25 })
      duck(0.4, 1, at)
    }, 2],
    ['neko-arrive', 0.12, (at, pan) => cry(at, pan, 0.85, 0.42, 1)],
    ['neko-arrive', 0.8, (at) => {
      take('step-wet', 6, 0.45, { at, rate: 0.7, gain: 0.3, wet: 0.2 })
      thump(at, 0.7, 0.3)
    }],
    ...[0.1, 0.4, 0.7].map((p): Cue => ['neko-cloth-fly', p, (at, pan) => take('cloth-flap', 5, 0.8, { at, rate: vary(1.2), gain: 0.1, pan, wet: 0.2, dur: 0.35 })]),
    ['neko-cloth-fly', 0.8, (at, pan) => take('cloth-whip', 2, 0.85, { at, rate: 1.2, gain: 0.16, pan, wet: 0.15 })],
    ['neko-split', 0.05, (at) => {
      wisp(at, 0.05, 0.3)
      ;[2, 3, 9, 14].forEach((note, k) => pluck(at + 0.3 + k * 0.07, note, 0.2, 0))
    }],

    // Golpes: a água da concha (e ela se sacode), a vassoura, o tamanco na testa e o ōnusa. O grito é um só, no susto.
    ['neko-flinch', 0.12, (at, pan, scene) => (lured(scene) ? undefined : Math.random() < 0.6 ? cry(at, pan, 1.05) : take('cat-meow', 4, 1.18, { at, rate: vary(1.2), gain: 0.36, pan, wet: 0.2, dur: 0.7, fade: 0.3 }))],
    ['odo-throw', 0.2, (at, pan) => swing(at, 0.1, pan, 0.06), 1],
    ['neko-splash', 0.1, (at, pan) => {
      take('splash-small', 6, 0.8, { at, rate: 0.85, gain: 0.42, pan, wet: 0.15 })
      noise({ at, color: 'white', filter: 'bandpass', from: 2600, to: 1500, q: 0.6, dur: 0.22, gain: 0.12, pan, wet: 0.15 })
    }],
    ...[0.15, 0.32, 0.5, 0.68, 0.85].map((p): Cue => ['neko-shake', p, (at, pan) => {
      take('cloth-flap', 5, 0.8, { at, rate: vary(1.9), gain: 0.13, pan, wet: 0.1, dur: 0.12, fade: 0.05 })
      take('drip', 4, 0.3, { at: at + 0.05, rate: vary(1.3), gain: 0.05, pan: pan + 0.2 })
    }]),
    ['neko-broom', 0.12, (at, pan) => swing(at, 0.4, pan, 0.2)],
    ['neko-broom', 0.34, (at, pan) => {
      take('silk', 4, 0.8, { at, rate: 1.5, gain: 0.4, pan, wet: 0.15 })
      smack(at, 0.45, pan)
    }],
    ['neko-geta', 0.02, (at, pan) => [0, 0.13].forEach((dt) => swing(at + dt, 0, pan, 0.08))],
    ['neko-geta', 0.35, (at, pan) => {
      sample('wood-block', { at, rate: 1.05, gain: 0.6, pan, wet: 0.2 })
      smack(at, 0.5, pan)
    }],
    // O tamanco quica e fica no chão (neko-stay é de tudo o que o golpe deixa; só o do tamanco dura isso depois dele).
    ['neko-geta', 0.98, (at, pan) => [0, 0.14, 0.22].forEach((dt, k) => take('geta', 3, 0.42, { at: at + dt, rate: vary(1.15), gain: 0.2 / (k + 1), pan: pan - 0.1, wet: 0.2 }))],
    ...[0.15, 0.42, 0.67].map((p): Cue => ['neko-onusa', p, (at, pan) => {
      take('paper', 4, 0.75, { at, rate: vary(0.9), gain: 0.34, pan, wet: 0.25 })
      swing(at, 0.2, pan, 0.08)
    }]),
    ['neko-salt', 0.1, (at, pan) => take('beads', 3, 0.8, { at, rate: 1.9, gain: 0.12, pan, wet: 0.15 }), 1],
    ['neko-purge', 0.05, (at, pan) => {
      sample('steam', { at, offset: 0.8, dur: 1.2, rate: 0.8, gain: 0.12, pan, wet: 0.4, attack: 0.15, fade: 0.9 })
      wisp(at, pan, 0.2)
    }, 1],
    ['odo-startle', 0.2, (at) => Math.random() < 0.5 && take('cat-meow', 4, 1.18, { at: at + 0.3, rate: vary(1.35), gain: 0.03, pan: 0.6, wet: 0.45, muffle: 2200 }), 1],

    // Ataques: a patada com chiado, o bote com miado de briga, o espectro do bakeneko e o chicote do tenugui.
    ['neko-hiss-breath', 0, (at, pan, { s }) => s < 4 && take('cat-hiss', 2, 1.5, { at: at - 0.1, rate: vary(0.9), gain: 0.5, pan, wet: 0.2, dur: 0.8, fade: 0.3 }), 1],
    ['neko-slash', 0.48, (at, pan) => {
      swing(at - 0.12, 0.3, pan, 0.3)
      noise({ at, color: 'white', filter: 'bandpass', from: 5200, to: 2000, q: 1.3, dur: 0.14, gain: 0.16, pan, wet: 0.2 })
      duck(0.3, 0.6, at)
    }],
    ['neko-pounce', 0.05, (at, pan) => cry(at, pan, 0.8, 0.5, 1.2)],
    ['neko-pounce', 0.3, (at, pan) => swing(at, 0.6, pan, 0.25)],
    ['neko-pounce', 0.76, (at, pan) => {
      fall(at, 0.45, pan)
      take('step-wet', 6, 0.45, { at, rate: 0.7, gain: 0.25, pan, wet: 0.15 })
    }],
    ['neko-rake', 0.72, (at, pan) => noise({ at, color: 'pink', filter: 'bandpass', from: 900, to: 380, q: 1.5, dur: 0.3, attack: 0.03, gain: 0.2, pan, wet: 0.15 })],
    ['neko-specter', 0.02, (at, pan) => {
      sample('cat-growl', { at, offset: 0.5, dur: 1.5, rate: 0.36, gain: 0.55, pan, wet: 0.5, attack: 0.2, fade: 0.6 })
      take('cat-yowl', 3, 2.5, { at: at + 0.25, rate: 0.45, gain: 0.4, pan, wet: 0.5, dur: 1.3, attack: 0.15, fade: 0.6 })
      mass(at + 0.2, 1.1, 0.7, pan)
      ;[0.1, 0.35, 0.6].forEach((dt, k) => wisp(at + dt, pan + (k - 1) * 0.35, 0.25))
      duck(0.4, 1.2, at)
    }],
    ['neko-whip', 0.12, (at, pan) => swing(at, 0.3, pan, 0.2)],
    ['neko-whip', 0.52, (at, pan, { s }) => {
      take('cloth-whip', 2, 0.85, { at, rate: 1.35, gain: 0.5, pan, wet: 0.2 })
      noise({ at, color: 'white', filter: 'highpass', from: 2400, dur: 0.05, gain: 0.25, pan, wet: 0.3 })
      if (s === 1 || s === 2) take('splash-small', 6, 0.8, { at, rate: 1.6, gain: 0.12, pan, wet: 0.1, dur: 0.3 })
    }],

    // Cada faixa tira um pouco: ela se sacode molhada, perde o retalho do pano, e as caudas despencam no chão.
    ['neko-shake-drop', 0.05, (at, pan) => [0, 0.09, 0.18, 0.28].forEach((dt) => take('cloth-flap', 5, 0.8, { at: at + dt, rate: vary(1.7), gain: 0.16, pan, wet: 0.1, dur: 0.12, fade: 0.05 })), 2],
    ['neko-shake-drop', 0.3, (at, pan) => take('splash-small', 6, 0.8, { at, rate: 1.5, gain: 0.08, pan, dur: 0.4 }), 2],
    ['neko-rag', 0, (at, pan) => take('paper-tear', 3, 0.8, { at, rate: 0.55, gain: 0.3, pan, wet: 0.2, muffle: 4500 })],
    ['neko-tail-dust', 0.02, (at, pan) => {
      take('thud', 3, 0.85, { at, rate: 1.2, gain: 0.3, pan, wet: 0.2 })
      thump(at, 0.8, 0.3, pan)
    }, 2],
    ['odo-flee', 0.18, (at, pan) => {
      take('cat-meow', 4, 1.18, { at, rate: vary(1.3), gain: 0.09, pan, wet: 0.35, dur: 0.6, muffle: 3500 })
      ;[0.1, 0.2, 0.31, 0.43, 0.56, 0.7].forEach((dt, k) => take('step-wet', 6, 0.45, { at: at + dt, rate: vary(1.5), gain: 0.07 - k * 0.008, pan: pan + k * 0.05, wet: 0.2 }))
    }, 0.25],
    ['bake-drip', 0.9, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(1.1), gain: 0.03, pan, wet: 0.1 }), 0.9],
    ['neko-pant', 0.15, (at, pan) => sample('cat-growl', { at, offset: 1.5 + Math.random() * 2, dur: 0.5, rate: 0.95, gain: 0.06, pan, wet: 0.1, attack: 0.15, fade: 0.25, muffle: 2600 })],
    ['odo-broom', 0.5, (at, pan) => take('silk', 4, 0.8, { at, rate: 1.4, gain: 0.035, pan, wet: 0.2, dur: 0.35, muffle: 3000 }), 3],
    ['neko-flap', 0.5, (at, pan) => take('cloth-flap', 5, 0.8, { at, rate: 1.4, gain: 0.02, pan, dur: 0.3 }), 5],
    ['odo-flutter', 0.5, (at, pan) => take('cloth-flap', 5, 0.8, { at, rate: vary(1.1), gain: 0.02, pan, wet: 0.2, muffle: 2500 }), 6],

    // Quem chama na noite: os grilos do capim, o cachorro da estação, o vigia no sino da torre e, no fim, o galo no telhado.
    call(({ s }, pan) => s < 3 && pan > 0.3, 0.9, (at, pan) => sample('cricket-lone', { at, offset: 0.6, dur: 0.4, rate: vary(1.05, 0.04), gain: 0.02, pan, wet: 0.2 })),
    call(({ s }, pan) => (s === 2 || s === 3) && pan > 0 && pan < 0.25, 7, (at, pan) => [0, 0.34].forEach((dt) => take('dog-bark', 3, 0.8, { at: at + dt, rate: vary(0.95), gain: 0.05, pan, wet: 0.5, dur: 0.45, muffle: 1900 }))),
    call(({ s }, pan) => s === 3 && pan < -0.2, 4.5, (at, pan) => sample('bell-iron', { at, rate: vary(1, 0.01), gain: 0.05, pan, wet: 0.5, fade: 1.5, muffle: 2600 })),
    call(({ s }, pan) => s === 4 && pan < -0.3, 7, (at, pan) => take('rooster', 2, 2, { at, rate: vary(0.97, 0.03), gain: 0.17, pan, wet: 0.35, muffle: 5000 })),
    ['odo-crows', 0.4, (at, pan) => take('crow', 3, 1.2, { at, rate: vary(1), gain: 0.05, pan, wet: 0.5, muffle: 3000 }), 6],

    // Derrota: o último miado, o tombo de costas, o tenugui que pousa na pedra, a alma saindo e a nota que fecha a dança.
    ['neko-topple', 0, (at, pan) => cry(at, pan, 0.72, 0.42, 1.5)],
    ['neko-topple', 0.78, (at, pan) => {
      fall(at, 0.7, pan)
      take('step-wet', 6, 0.45, { at, rate: 0.6, gain: 0.2, pan, wet: 0.2 })
    }],
    ['neko-hiss-breath', 0.05, (at, pan, { s }) => s === 4 && sample('cat-growl', { at, offset: 2, dur: 1.4, rate: 0.6, gain: 0.14, pan, wet: 0.3, attack: 0.3, fade: 0.9, muffle: 1800 }), 1],
    ['odo-land', 0.9, (at, pan) => take('cloth-whip', 2, 0.85, { at, rate: 0.8, gain: 0.09, pan, wet: 0.25, muffle: 3500 })],
    ['neko-soul', 0.08, (at, pan) => {
      wisp(at, pan, 0.28)
      wisp(at + 1.1, pan, 0.14)
      ;[14, 10, 9, 3, 2].forEach((note, k) => pluck(at + 0.5 + k * 0.42 + k * k * 0.05, note, 0.16, 0.1, 1))
    }],
  ],
  loose: [
    [9, (at, _, scene) => scene.s < 3 && take('owl-hoot', 4, 1.6, { at, rate: 0.95, gain: 0.035, pan: 0.2, wet: 0.6, muffle: 1500 })],
    [7, (at, _, scene) => dancing(scene) && take('cat-meow', 4, 1.18, { at, rate: vary(0.95), gain: 0.12, pan: -0.1, wet: 0.2 })],
    [5, (at, _, { s }) => s === 4 && take('sparrow', 2, 1.25, { at, rate: vary(1), gain: 0.025, pan: 0.5, wet: 0.4, muffle: 6000 })],
    // O vendedor de soba da noite pendurava um fūrin na barraca.
    [2.5, (at, _, { s }) => s === 2 && take('crystal', 3, 1.45, { at, rate: vary(1.5, 0.03), gain: 0.03, pan: 0.05, wet: 0.5 })],
  ],
}
export default score
