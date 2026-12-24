import { duck, metal, sample, take, thump } from '../../sound'
import { dragonCues, stepOf } from '../dragonFoley'
import { fall, mass, smack, swing, vary } from '../foley'
import type { Bed, Scene, Score } from '../score'

// O caminho de Dante no ouvido: o vento das asas sobre o gelo do Cocito, a fornalha e os gafanhotos, a gruta, a praia, a
// pedra das cornijas, o muro de fogo e a floresta do alto. A voz sobe com ele: berro de homem dentro de fera no abismo,
// gemido de penitente no monte e, emplumado, trombeta. Coro, só da glória em diante, e baixo.
const STEPS = 28
const PATH = { wake: 3, burella: 7, shore: 10, gate: 12, terraces: 13, wrath: 15, sloth: 16, greed: 17, gluttony: 18, fire: 19, eden: 20, glory: 24, ascent: 27 }
const stage = (scene: Scene) => stepOf(scene, STEPS)
const between = (scene: Scene, from: number, to: number) => stage(scene) >= from && stage(scene) < to

/** A voz dele no degrau n. As notas dos metais ficam a cada 3,7 s no arquivo: lá, sol, ré e fá grave. */
function voice(at: number, pan: number, n: number, gain = 0.5, dur = 2) {
  if (n < PATH.terraces) {
    take('roar-man', 2, 3.1, { at, rate: vary(0.5), gain, pan, wet: 0.45, dur, fade: 0.6, muffle: 4500 })
    take('growl-lion', 2, 2.2, { at: at + 0.05, rate: vary(0.55), gain: gain * 0.7, pan, wet: 0.35, dur, fade: 0.6 })
    mass(at, dur, gain, pan)
  } else if (n < PATH.eden) {
    take('moan-dead', 3, 3.2, { at, rate: vary(0.62), gain: gain * 0.8, pan, wet: 0.5, dur: dur * 1.3, attack: 0.08, fade: 0.8, muffle: 3500 })
  } else {
    sample('brass-call', { at, offset: 3.7, rate: 0.5, gain: gain * 0.5, pan, wet: 0.6, dur: dur * 1.2, attack: 0.12, fade: 0.9 })
    sample('brass-call', { at: at + 0.08, rate: 0.67, gain: gain * 0.35, pan, wet: 0.6, dur: dur * 1.2, attack: 0.15, fade: 0.9 })
  }
}
const drop = (at: number, pan: number, gain = 0.04) => take('drip', 4, 0.3, { at, rate: vary(0.9, 0.2), gain, pan, wet: 0.5 })
const rubble = (at: number, pan: number, gain: number, dur = 1.2, rate = 0.55) =>
  sample('stones-clatter', { at, offset: Math.random(), rate: vary(rate), dur, gain, pan, wet: 0.35, attack: 0.05, fade: dur * 0.7, muffle: 3500 })
/** O gelo de um lago inteiro partindo: o estalo, o lamento que corre por baixo e o peso. */
function iceBreak(at: number, gain: number) {
  take('ice-lake', 6, 1.5, { at, rate: vary(0.42), gain, wet: 0.5 })
  take('ice-lake', 6, 1.5, { at: at + 0.12, rate: vary(0.7), gain: gain * 0.6, pan: 0.3, wet: 0.45 })
  take('ice-strings', 4, 3.8, { at: at + 0.1, rate: vary(0.36), gain: gain * 0.4, wet: 0.6, dur: 3, attack: 0.1, fade: 1.6, muffle: 1500 })
  thump(at, 2.4, gain * 0.9, 0, 0.4)
}

const GROUND: [until: number, bed: (n: number) => Bed[]][] = [
  [PATH.wake, (n) => [{ file: 'wind-howl', gain: 0.055, rate: 0.6, muffle: 1500 }, { file: 'wind-snow', gain: 0.03, rate: 0.8, muffle: 2200 }, { file: 'boil', gain: 0.006 + n * 0.006, rate: 0.6, pan: 0.6, muffle: 700 }]],
  [PATH.burella, (n) => [{ file: 'wind-howl', gain: 0.045, rate: 0.55, muffle: 1500 }, { file: 'fire-big', gain: 0.05, rate: 0.6, muffle: 900 }, { file: 'bees', gain: 0.045 - n * 0.004, rate: 0.55, muffle: 2600 }]],
  [PATH.shore, (n) => [{ file: 'sea-cave', gain: 0.02, rate: 0.7, wet: 0.4, muffle: 900 }, { file: 'brook', gain: 0.018, pan: -0.4, wet: 0.4, muffle: 2600 }, { file: 'bees', gain: 0.05 - n * 0.005, rate: 0.6, muffle: 1800 }]],
  [PATH.gate, () => [{ file: 'waves-lap', gain: 0.055 }, { file: 'wind-ruin', gain: 0.018, muffle: 2200 }]],
  [PATH.wrath, () => [{ file: 'wind-ruin', gain: 0.045, rate: 0.9, muffle: 2400 }]],
  [PATH.sloth, () => [{ file: 'wind-ruin', gain: 0.05, rate: 0.55, muffle: 700 }, { file: 'fire-big', gain: 0.03, rate: 0.5, muffle: 400 }]],
  [PATH.gluttony, () => [{ file: 'wind-ruin', gain: 0.045, rate: 0.8, muffle: 1800 }]],
  [PATH.fire, () => [{ file: 'wind-ruin', gain: 0.035, muffle: 2400 }, { file: 'waterfall', gain: 0.02, pan: 0.5, muffle: 3000 }]],
  [PATH.eden, () => [{ file: 'fire-big', gain: 0.11, rate: 0.8, muffle: 5000 }, { file: 'fire', gain: 0.05, pan: 0.3 }]],
  [PATH.ascent, (n) => [{ file: 'brook', gain: 0.08, pan: -0.3 }, { file: 'birds-field', gain: 0.036, pan: 0.4, wet: 0.3 }, ...(n >= PATH.glory ? [{ file: 'choir-uh', gain: 0.026, rate: 0.75, wet: 0.6, muffle: 1800 } as Bed] : [])]],
  [STEPS, () => [{ file: 'wind-high', gain: 0.03, rate: 0.6, muffle: 1500 }, { file: 'choir-uh', gain: 0.042, rate: 0.75, wet: 0.6, muffle: 2200 }]],
  [Infinity, () => [{ file: 'choir-uh', gain: 0.055, rate: 0.75, wet: 0.7, muffle: 2600 }]],
]

const score: Score = {
  files: ['bees', 'birds-field', 'blade-scrape', 'boil', 'bones-break', 'bones-crack', 'bones-rattle', 'boom-2', 'boom-far', 'brass-call', 'brook', 'chain-drop', 'chain-rattle', 'chew-wet', 'choir-ah', 'choir-chord', 'choir-uh', 'cloth-flap', 'crystal', 'drip', 'fire', 'fire-big', 'fire-burst', 'fire-ignite', 'fire-roar', 'fire-whoosh', 'gate-iron', 'glass-sing', 'groan-man', 'growl-lion', 'growl-voice', 'hiss-snake', 'ice-lake', 'ice-shatter', 'ice-strings', 'moan-dead', 'organ-pipe', 'organ-play', 'plunge', 'roar-hiss', 'roar-man', 'sea-cave', 'silk', 'snow-fall', 'splash', 'splash-small', 'squelch', 'steam', 'step-dirt', 'step-snow', 'step-stone', 'step-wet', 'stone-break', 'stone-grind', 'stones-clatter', 'swoosh', 'thud', 'waterfall', 'wave-break', 'waves-lap', 'wind-gust', 'wind-high', 'wind-howl', 'wind-ruin', 'wind-snow', 'wings-takeoff'],
  beds: (scene) => GROUND.find(([until]) => stage(scene) < until)![1](stage(scene)),
  smil: dragonCues({
    // O chão muda com o caminho: gelo, rocha molhada, areia, laje e relva; na subida ele flutua.
    step: (at, pan, weight, scene) => {
      const n = stage(scene)
      if (n < PATH.wake || n >= PATH.ascent) return
      thump(at, n < PATH.eden ? 1.6 : 1, (n < PATH.eden ? 0.1 : 0.06) * weight, pan, 0.25)
      if (n < PATH.burella) take('ice-lake', 6, 1.5, { at, rate: vary(0.8), gain: 0.07 * weight, pan, wet: 0.3, dur: 0.4 })
      else if (n >= PATH.shore && n < PATH.gate) take('step-dirt', 6, 0.55, { at, rate: vary(0.5), gain: 0.1 * weight, pan, wet: 0.1, muffle: 2500 })
      else if (n < PATH.eden) take('step-stone', 5, 0.36, { at, rate: vary(0.5), gain: 0.1 * weight, pan, wet: 0.35 })
      else take('step-wet', 6, 0.45, { at, rate: vary(0.6), gain: 0.06 * weight, pan, wet: 0.1 })
    },
    // Fogo de fornalha enquanto há abismo nele; depois do muro de fogo, um sopro de luz, que é ar e uma quinta de órgão.
    breath: (at, pan, scene) => {
      const n = stage(scene)
      if (n < PATH.eden) {
        sample('fire-roar', { at, rate: 0.62, dur: 1.5, gain: 0.32, pan, wet: 0.3, fade: 0.7 })
        voice(at - 0.35, pan, n, 0.26, 1.7)
        duck(0.3, 1.2, at)
        return
      }
      take('wind-gust', 4, 2.5, { at: at - 0.3, rate: 1.1, dur: 1.8, gain: 0.12, pan, wet: 0.5, fade: 0.9 })
      ;[0.5, 0.75].forEach((rate) => sample('organ-pipe', { at, rate, dur: 1.6, gain: 0.05, pan, wet: 0.7, attack: 0.4, fade: 0.9, muffle: 1800 }))
    },
    // Couro de morcego; emplumado, penas.
    beat: (at, pan, scene) => {
      if (stage(scene) < PATH.eden) take('cloth-flap', 5, 0.8, { at, rate: vary(0.36), gain: 0.24, pan, wet: 0.35, muffle: 2600 })
      else take('wings-takeoff', 3, 1.7, { at, rate: vary(0.55), dur: 0.7, gain: 0.16, pan, wet: 0.4, fade: 0.4 })
      mass(at, 0.6, 0.45, pan)
    },
    fold: (at, pan) => take('silk', 4, 0.8, { at, rate: vary(0.5), gain: 0.05, pan, wet: 0.2 }),
  }),
  css: [
    // ——— Cocito ———
    // As pernas do traidor na boca, os irmãos que batem as testas e os dentes dos da Caína.
    ['abaddon-kick', 0.5, (at, pan) => take('cloth-flap', 5, 0.8, { at, rate: vary(1.2), gain: 0.03, pan, wet: 0.3 }), 1.1],
    ['purg-butt', 0.8, (at, pan, scene) => between(scene, 0, PATH.burella) && take('bones-crack', 4, 1.05, { at, rate: vary(0.8), gain: 0.028, pan, wet: 0.5, dur: 0.4, muffle: 2500 }), 2.4],
    ['coc-chatter', 0, (at, pan) => sample('bones-rattle', { at, offset: Math.random() * 2, rate: 1.7, dur: 0.7, gain: 0.018, pan, wet: 0.45, attack: 0.05, fade: 0.3 }), 3.2],
    ['abaddon-gust', 0, (at, pan) => take('wind-gust', 4, 2.5, { at, rate: vary(0.7), gain: 0.06, pan, wet: 0.5, attack: 0.3, fade: 1, muffle: 1800 }), 5],
    ['abaddon-exhale', 0.05, (at, pan) => take('roar-hiss', 2, 1.1, { at, rate: vary(0.5), gain: 0.05, pan, wet: 0.4, attack: 0.2, fade: 0.6, muffle: 1800 }), 2.2],
    ['abaddon-heave', 0, (at, pan) => take('ice-lake', 6, 1.5, { at, rate: vary(0.8), gain: 0.03, pan, wet: 0.5, dur: 0.5 }), 1.5],

    // Acorda: o lago estoura, o vapor sobe, o traidor cai e ele urra; os poetas descem pela pata.
    ['abaddon-shard', 0, (at) => {
      iceBreak(at, 0.6)
      ;[0, 0.12, 0.3].forEach((dt, k) => take('ice-shatter', 3, 0.95, { at: at + dt, rate: 0.5 + k * 0.12, gain: 0.35 - k * 0.07, pan: k * 0.4 - 0.4, wet: 0.45 }))
      sample('boom-2', { at, rate: 0.7, gain: 0.3, wet: 0.4, dur: 2.5, fade: 1.8, muffle: 2500 })
      duck(0.6, 2, at)
    }, 3],
    ['abaddon-flare', 0.2, (at, pan) => sample('fire-burst', { at, rate: 0.6, dur: 2.4, gain: 0.28, pan, wet: 0.35, fade: 1.6 })],
    ['abaddon-traitor', 0.9, (at, pan) => take('thud', 3, 0.85, { at, rate: 0.9, gain: 0.16, pan, wet: 0.35 })],
    ['abaddon-flare', 0.95, (at) => {
      voice(at, -0.3, PATH.wake, 0.7, 3)
      duck(0.4, 2.5, at)
    }],
    ['abaddon-stride', 0.5, (at, pan) => take('step-snow', 6, 0.48, { at, rate: 1.2, gain: 0.03, pan, wet: 0.3 }), 0.2],

    // ——— O golpe, o degrau e o que cai ———
    ['dragon-hit', 0, (at, pan, scene) => {
      const n = stage(scene)
      if (n === PATH.wake || n >= STEPS) return
      if (n < PATH.wake) {
        iceBreak(at, 0.35 + n * 0.08)
        sample('steam', { at: at + 0.25, offset: 0.8, dur: 1.4, rate: 0.8, gain: 0.06, wet: 0.4, attack: 0.2, fade: 1 })
        return
      }
      duck(0.35, 0.8, at)
      if (n > PATH.fire) {
        // Já não fere: a mão que toca as penas, e a luz.
        take('silk', 4, 0.8, { at, rate: vary(0.7), gain: 0.3, pan, wet: 0.3 })
        take('wings-takeoff', 3, 1.7, { at: at + 0.05, rate: 0.9, dur: 0.6, gain: 0.2, pan, wet: 0.35, fade: 0.4 })
        voice(at + 0.1, pan, n, 0.34, 1.2)
        return
      }
      smack(at, n < PATH.terraces ? 0.95 : 0.7, pan)
      if (n < PATH.terraces) take('bones-crack', 4, 1.05, { at: at + 0.01, rate: vary(0.55), gain: 0.22, pan, wet: 0.25 })
      else take('snow-fall', 2, 1.6, { at: at + 0.05, rate: 0.8, gain: 0.12, pan, wet: 0.2 })
      voice(at + 0.08, pan - 0.3, n, 0.34, 1.2)
    }],
    // Chifre da coroa, espinho ou ferrão que quebra; o pedaço (ou a corrente com o crânio) bate no chão 1,2 s depois.
    ['abaddon-snap', 0.15, (at, pan) => sample('bones-break', { at, offset: 1.8, rate: 0.7, dur: 0.6, gain: 0.16, pan, wet: 0.3, fade: 0.3 }), 0.4],
    ['abaddon-drop', 0.45, (at, pan, scene) => {
      if (!scene.censored && [4, 6, 8].includes(stage(scene))) take('chain-drop', 2, 1.2, { at, rate: 0.7, gain: 0.2, pan, wet: 0.35 })
      take('step-stone', 5, 0.36, { at, rate: vary(0.9), gain: 0.2, pan, wet: 0.35 })
    }, 0.1],
    ['abaddon-drop', 0.65, (at, pan) => take('step-stone', 5, 0.36, { at, rate: vary(1.2), gain: 0.08, pan, wet: 0.35 }), 0.1],
    // As lanças da hoste de Miguel, puxadas para fora.
    ['abaddon-pull', 0.4, (at, pan) => {
      sample('blade-scrape', { at, rate: 0.6, dur: 0.8, gain: 0.14, pan, wet: 0.35, attack: 0.05, fade: 0.4 })
      take('squelch', 6, 0.8, { at, rate: 0.7, gain: 0.12, pan, wet: 0.2 })
    }],
    ['abaddon-sting', 0.84, (at, pan, scene) => between(scene, PATH.wake, PATH.shore) && swing(at, 0.6, pan, 0.07), 4],
    ['dragon-lunge', 0.2, (at, pan, scene) => between(scene, PATH.wake, PATH.terraces) && take('growl-lion', 2, 2.2, { at, rate: vary(0.42), gain: 0.07, pan, wet: 0.35, dur: 1.6, attack: 0.2, fade: 0.7, muffle: 1500 }), 6],
    ['abaddon-fall', 0.7, (at, pan) => drop(at, pan, 0.03), 0.7],
    ['abaddon-steam', 0, (at, pan) => sample('steam', { at, offset: 1 + Math.random(), dur: 0.9, rate: 1.1, gain: 0.018, pan, wet: 0.3, attack: 0.2, fade: 0.6 }), 1.9],

    // ——— Burella e praia ———
    ['purg-drip', 0.9, (at, pan, scene) => between(scene, PATH.burella, PATH.shore) && drop(at, pan, 0.05), 0.8],
    ['purg-bat', 0.1, (at, pan) => [0, 0.09, 0.18, 0.27].forEach((dt) => take('cloth-flap', 5, 0.8, { at: at + dt, rate: vary(2.4), gain: 0.022, pan, wet: 0.5, dur: 0.12 })), 1.6],
    // A estrela que ele era volta a subir antes da porta.
    ['abaddon-climb', 0.1, (at, pan) => sample('glass-sing', { at, offset: 2, dur: 2.6, rate: 0.8, gain: 0.045, pan, wet: 0.7, attack: 0.8, fade: 1.4 })],
    ['purg-wash', 0.1, (at, pan) => take('splash-small', 6, 0.8, { at, rate: vary(0.6), gain: 0.025, pan, wet: 0.2, muffle: 2500 }), 3.5],
    ['purg-serpent', 0.1, (at, pan) => sample('hiss-snake', { at, dur: 1.4, rate: 0.9, gain: 0.02, pan, wet: 0.3, attack: 0.2, fade: 0.6 }), 8],

    // ——— Porta ———
    // A espada risca os sete P; as chaves giram e a porta ruge nos gonzos; por dentro cantam com órgão (Purg. IX, 144).
    ['abaddon-sword', 0.1, (at, pan) => [0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.84].forEach((dt) => sample('blade-scrape', { at: at + dt, offset: Math.random() * 0.4, rate: vary(1.5), dur: 0.12, gain: 0.07, pan, wet: 0.35, fade: 0.06 }))],
    ['abaddon-keys', 0.74, (at, pan) => {
      metal({ at, f0: 900, decay: 0.35, gain: 0.03, pan, wet: 0.3 })
      metal({ at: at + 0.3, f0: 640, decay: 0.4, gain: 0.04, pan, wet: 0.35 })
      sample('gate-iron', { at: at + 0.5, offset: 0.1, rate: 0.7, dur: 3.4, gain: 0.2, pan: 0.4, wet: 0.5, attack: 0.3, fade: 1.6, muffle: 3000 })
    }],
    ['purg-sound', 0, (at, pan, scene) => scene.s < 4 && sample('organ-play', { at, offset: Math.random() * 2, dur: 3.6, rate: 0.75, gain: 0.03, pan, wet: 0.6, attack: 1, fade: 1.4, muffle: 1300 }), 5.5],

    // ——— Cornijas ———
    ['abaddon-sin', 0, (at, pan) => {
      take('crystal', 3, 1.45, { at, rate: 0.6, gain: 0.07, pan, wet: 0.7 })
      take('silk', 4, 0.8, { at, rate: 0.9, gain: 0.08, pan, wet: 0.4 })
    }, 1],
    ['abaddon-roll', 0.3, (at, pan) => rubble(at, pan, 0.16, 1.3, 0.45)],
    ['abaddon-roll', 0.8, (at, pan) => fall(at, 0.8, pan)],
    ['purg-voice', 0.1, (at, pan) => sample('choir-uh', { at, offset: Math.random() * 3, dur: 3, rate: 0.9, gain: 0.022, pan, wet: 0.7, attack: 1.2, fade: 1.6, muffle: 1600 }), 7],
    ['abaddon-exorcise', 0, (at, pan) => sample('growl-voice', { at, offset: 0.2 + Math.random() * 0.4, rate: vary(1.1), gain: 0.09, pan, wet: 0.7, attack: 0.2, fade: 0.8, muffle: 2500 }), 0.15],
    // Na preguiça a multidão corre; na avareza, os de bruços soluçam.
    ['purg-run', 0.5, (at, pan) => take('step-dirt', 6, 0.55, { at, rate: vary(1.1), gain: 0.05, pan, wet: 0.25 }), 0.16],
    ['purg-sob', 0, (at, pan) => take('groan-man', 2, 1.8, { at, rate: vary(1.1), gain: 0.022, pan, wet: 0.5, attack: 0.1, fade: 0.7, muffle: 1600 }), 2.6],
    ['abaddon-fruit', 0.6, (at, pan) => take('thud', 3, 0.85, { at, rate: 1.9, gain: 0.08, pan, wet: 0.2, dur: 0.3 })],

    // ——— Fogo: a brasa toca os lábios, a casca negra voa em pedaços e as penas se abrem ———
    ['abaddon-touch', 0, (at, pan) => sample('steam', { at, offset: 0.6, dur: 1.1, rate: 1.5, gain: 0.14, pan, wet: 0.35, fade: 0.8 })],
    ['abaddon-cinder', 0, (at) => {
      sample('fire-ignite', { at: at - 0.4, rate: 0.8, gain: 0.45, wet: 0.35, fade: 1 })
      take('stone-break', 3, 1.3, { at: at + 0.1, rate: 0.7, gain: 0.25, wet: 0.35 })
      voice(at + 0.3, -0.2, PATH.wake, 0.4, 2.4)
      duck(0.5, 2, at)
    }, 3],
    ['abaddon-sprout', 0.25, (at, pan) => take('wings-takeoff', 3, 1.7, { at, rate: vary(0.65), gain: 0.16, pan, wet: 0.4 }), 1.2],

    // ——— Éden e glória ———
    ['abaddon-splash', 0, (at, pan) => {
      sample('plunge', { at, rate: 0.8, gain: 0.35, pan, wet: 0.3 })
      sample('splash', { at: at + 0.05, rate: 0.9, gain: 0.25, pan, wet: 0.35, dur: 2, fade: 1.2 })
    }],
    ['abaddon-memory', 0.2, (at, pan) => sample('growl-voice', { at, offset: 0.2, rate: 0.7, gain: 0.05, pan, wet: 0.9, attack: 0.4, fade: 1, muffle: 900 }), 3],
    ['abaddon-descend', 0.2, (at, pan) => sample('glass-sing', { at, dur: 2.2, rate: 0.67, rateTo: 0.75, gain: 0.06, pan, wet: 0.7, attack: 1, fade: 0.8 })],
    ['abaddon-descend', 0.9, (at, pan) => take('crystal', 3, 1.45, { at, rate: 0.5, gain: 0.12, pan, wet: 0.7 })],

    // ——— Ataques ———
    ['dragon-attack', 0, (at, pan, scene) => {
      const n = stage(scene)
      if (n < PATH.wake || n >= PATH.eden) return
      voice(at, pan - 0.2, n, 0.55, 2)
      swing(at + 0.15, 1, pan - 0.3, 0.18)
      if (n < PATH.burella) {
        // O poço se abre sob ele e cospe fogo, fumaça e gafanhotos.
        sample('boom-far', { at, rate: 0.8, gain: 0.35, wet: 0.35, dur: 2.5, fade: 1.6 })
        sample('fire-burst', { at: at + 0.05, rate: 0.55, dur: 2.2, gain: 0.32, wet: 0.35, fade: 1.5 })
        sample('bees', { at: at + 0.1, offset: Math.random() * 6, rate: 0.75, rateTo: 1.1, dur: 1.7, gain: 0.2, wet: 0.3, attack: 0.3, fade: 0.9 })
      } else if (n >= PATH.gate) take('wind-gust', 4, 2.5, { at, rate: 0.6, gain: 0.25, wet: 0.5, attack: 0.1, fade: 1.2, muffle: 1500 })
      duck(0.4, 1.4, at)
    }],
    ['abaddon-rock', 0.85, (at, pan) => {
      take('step-stone', 5, 0.36, { at, rate: vary(0.55), gain: 0.22, pan, wet: 0.4 })
      thump(at, 1, 0.18, pan)
    }, 0.05],
    ['abaddon-wave', 0.15, (at, pan) => take('wave-break', 3, 3, { at: at - 0.2, rate: 1.1, gain: 0.35, pan, wet: 0.25 })],
    ['abaddon-flare-up', 0, (at, pan) => take('fire-whoosh', 3, 1, { at, rate: vary(0.6), gain: 0.26, pan, wet: 0.3 }), 0.12],
    // As sete trombetas, uma sobre a outra, sem estridência.
    ['abaddon-trumpets', 0, (at) => {
      ;[[3.7, 0.5], [0, 0.67], [7.4, 0.5], [3.7, 1], [0, 1.335], [7.4, 1], [3.7, 1.5]].forEach(([offset, rate], k) =>
        sample('brass-call', { at: at + k * 0.07, offset, rate, dur: 1.9 - k * 0.05, gain: 0.17 - k * 0.012, pan: (k - 3) * 0.2, wet: 0.6, attack: 0.05, fade: 0.8 }))
      thump(at, 2.5, 0.25, 0, 0.5)
      duck(0.4, 2, at)
    }],

    // Empíreo: o Sanctus, a cada duas voltas das letras.
    ['abaddon-sanctus', 0, (at) => {
      sample('choir-chord', { at, rate: 0.75, gain: 0.09, wet: 0.7, attack: 0.8, fade: 2 })
      sample('organ-pipe', { at, rate: 0.375, dur: 5, gain: 0.03, wet: 0.7, attack: 1.2, fade: 2.5, muffle: 1200 })
    }, 7],
  ],
  react(scene, was) {
    const [n, before] = [stage(scene), stage(was)]
    if (n <= before) return
    // O monte treme quando Estácio se levanta, e o covil quando a glória entra.
    if (n === PATH.greed || n === PATH.glory) {
      sample('boom-far', { at: 0.03, rate: 0.6, gain: 0.3, wet: 0.4, dur: 3, attack: 0.1, fade: 2, muffle: 900 })
      rubble(0.2, 0.3, 0.12, 2)
      duck(0.3, 2)
    }
    if (n === PATH.glory) sample('choir-ah', { at: 0.4, rate: 0.67, gain: 0.08, wet: 0.7, attack: 1, fade: 2, muffle: 3000 })
    if (n < STEPS) return
    // Prostra-se em 1,8 s: as seis asas pousam, a coroa, a chave e a corrente caem diante do trono e o poço se fecha.
    ;[0.1, 0.7, 1.3].forEach((at, k) => take('wings-takeoff', 3, 1.7, { at, rate: 0.5 + k * 0.05, gain: 0.16 - k * 0.03, pan: k * 0.3 - 0.3, wet: 0.45 }))
    voice(0.3, -0.2, n, 0.35, 2.4)
    take('chain-rattle', 5, 1.1, { at: 1.5, rate: 0.7, gain: 0.14, pan: -0.4, wet: 0.5 })
    take('chain-drop', 2, 1.2, { at: 2, rate: 0.65, gain: 0.2, pan: -0.35, wet: 0.5 })
    sample('stone-grind', { at: 2.4, offset: 5.2, rate: 0.5, dur: 1.9, gain: 0.16, pan: -0.2, wet: 0.5, attack: 0.3, fade: 0.3, muffle: 1600 })
    fall(4.2, 0.9, -0.2)
  },
  loose: [
    // Roendo o traidor, enquanto o gelo está inteiro; e o lago que canta sob o próprio peso.
    [4, (at, _, scene) => stage(scene) === 0 && sample('chew-wet', { at, offset: Math.random() * 3, rate: 0.6, dur: 0.9, gain: 0.05, pan: -0.35, wet: 0.3, attack: 0.05, fade: 0.3, muffle: 2500 })],
    [9, (at, _, scene) => between(scene, 0, PATH.burella) && take('ice-strings', 4, 3.8, { at, rate: vary(0.3), gain: 0.05, pan: Math.random() * 1.6 - 0.8, wet: 0.8, attack: 0.3, fade: 2, muffle: 1200 })],
    [8, (at, _, scene) => between(scene, 0, PATH.burella) && take('moan-dead', 3, 3.2, { at, rate: vary(0.8), gain: 0.025, pan: Math.random() * 1.6 - 0.8, wet: 0.9, attack: 0.3, fade: 1.2, muffle: 1100 })],
  ],
}
export default score
