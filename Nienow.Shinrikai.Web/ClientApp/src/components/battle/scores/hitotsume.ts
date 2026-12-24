import { crackle, duck, metal, noise, sample, take, thump } from '../../sound'
import { fall, mass, swing, vary } from '../foley'
import type { Bed, Cue, Scene, Score } from '../score'

// O mecha de infantaria numa rua de machiya dentro da colônia, na noite de Kotoyōka: hidráulica e aço pesado, propulsor
// e fuzil; o rádio é só estática. As frações da vida perdida são as de DMG, no Hitotsume: no RIFLE ele troca de arma.
const RIFLE = 0.56
const CHEST = 0.68
const lost = ({ hp, max }: Scene) => 1 - hp / max
const sealed = ({ hp, max }: Scene) => hp >= max
const lured = (scene: Scene) => lost(scene) < 0.125 - 1e-9
const fighting = (scene: Scene) => !lured(scene) && scene.s < 4

/** Junta hidráulica: a torreta girando mais grave, com o ar da válvula e o batente no fim. */
function servo(at: number, dur: number, pan: number, gain = 0.2, rate = 0.6) {
  sample('arm-turret', { at, dur, rate: vary(rate), gain, pan, wet: 0.3, attack: 0.05, fade: 0.15, muffle: 2400 })
  take('steam-puff', 3, 0.95, { at: at + dur * 0.85, dur: 0.4, rate: vary(1.3), gain: gain * 0.35, pan, wet: 0.3 })
  metal({ at: at + dur, f0: 130, decay: 0.16, gain: gain * 0.1, modes: 14, damp: 0.5, hard: 0.006, pan, wet: 0.3 })
}

/** Pé de aço de dezoito metros de altura no asfalto: a prensa, a chapa e o chão que treme. */
function stomp(at: number, pan: number, size: number) {
  sample('jaw-close', { at, offset: 0.28, rate: vary(0.55), gain: 0.26 * size, pan, wet: 0.4, fade: 0.3, muffle: 1800 })
  sample('mech-step-1', { at, rate: vary(0.5), gain: 0.1 * size, pan, wet: 0.35, fade: 0.4, muffle: 2600 })
  thump(at, 2.6, 0.2 * size, pan, 0.4)
  take('metal-drops', 12, 0.7, { at: at + 0.06, rate: vary(0.8), gain: 0.03 * size, pan, wet: 0.4 })
}

/** Explosão com os destroços chovendo depois; far (0 a 1) a afasta. */
function blast(at: number, size: number, pan: number, far = 0) {
  sample(Math.random() < 0.5 ? 'boom-1' : 'boom-2', { at, rate: vary(1.05 - size * 0.15), gain: 0.42 * size * (1 - far * 0.5), pan, wet: 0.3 + far * 0.3, fade: 1, muffle: 9000 * (1.1 - far) })
  if (far < 0.5) sample('boom-rubble', { at: at + 0.5, offset: 3, dur: 2, rate: 0.95, gain: 0.7 * size, pan, wet: 0.3, attack: 0.2, fade: 1 })
  thump(at, 2 * size, 0.5 * size, pan, 0.3)
  duck(0.5 * size, 1.5, at)
}

/**
 * O rádio: a portadora abre com um estalo, a estática pulsa no compasso de quem fala, sem voz nenhuma, a interferência
 * passa por cima e o canal fecha. calm (0 a 1) espaça os pulsos: o piloto gritando não respira.
 */
function radio(at: number, dur: number, calm: number, pan = -0.55) {
  const hiss = (t: number, from: number, len: number, gain: number, q: number) => noise({ at: t, color: 'white', filter: 'bandpass', from, to: from * (0.8 + Math.random() * 0.5), q, dur: len, attack: 0.01, hold: len * 0.5, gain, pan, wet: 0.12, drive: 2 })
  hiss(at, 3000, 0.09, 0.05, 0.8)
  hiss(at, 2400, dur, 0.007, 0.6)
  for (let t = 0.14; t < dur - 0.35; t += 0.09 + Math.random() * (0.08 + calm * 0.16)) hiss(at + t, 800 + Math.random() * 1300, 0.05 + Math.random() * 0.09, 0.022 + Math.random() * 0.028, 3)
  take('radio-buzz', 2, 1.65, { at: at + 0.1, dur: dur - 0.3, rate: vary(1.1), gain: 0.05, pan, wet: 0.12 })
  hiss(at + dur - 0.16, 2800, 0.15, 0.06, 0.7)
}

/** Tiro do fuzil dele: canhão automático bem grave, com o coice na carcaça. */
function shot(at: number, pan: number) {
  take('gun-cannon', 5, 0.32, { at, rate: vary(0.7, 0.05), gain: 0.4, pan: pan - 0.2, wet: 0.3 })
  thump(at, 0.7, 0.3, pan, 0.3)
}

const score: Score = {
  files: ['alarm-klaxon', 'arcs', 'arm-motor', 'arm-turret', 'bell-iron', 'bell-rin', 'bike-bell', 'blade-ring', 'boom-1', 'boom-2', 'boom-far', 'boom-rubble', 'cat-yowl', 'chain-rattle', 'cloth-whip', 'conch', 'crow', 'drip', 'engine-idle', 'fire', 'fire-big', 'fire-whoosh', 'flamethrower', 'geta', 'groan', 'gun-cannon', 'gun-far', 'hit-crash', 'hit-tank', 'hit-thud', 'iron-lid', 'jaw-close', 'mech-step-1', 'metal-drops', 'power-down', 'radio-buzz', 'ratchet', 'shells', 'shout-man', 'siren', 'sparrow', 'steam', 'steam-leak', 'steam-puff', 'step-stone', 'stone-break', 'street-crowd', 'swoosh', 'thruster', 'thud', 'train-pass', 'truck-brake', 'wings-takeoff', 'wood-clap', 'wood-crack', 'wreck'],
  beds: (scene) => {
    const { s } = scene
    const w = lost(scene)
    if (sealed(scene)) return [{ file: 'engine-idle', gain: 0.03, rate: 1.35, pan: 0.45, wet: 0.2, muffle: 1600 }, { file: 'street-crowd', gain: 0.03, pan: -0.4, wet: 0.3, muffle: 1100 }]
    if (s === 4) return [{ file: 'fire-big', gain: 0.045, rate: 0.9, pan: 0.2, wet: 0.2, muffle: 2500 }, { file: 'street-crowd', gain: 0.035, pan: -0.3, wet: 0.3, muffle: 1300 }]
    // A turbina e o propulsor em marcha baixa; a sirene da torre; o casario que queima casa a casa, até a loja de saquê.
    const machine: Bed = { file: 'thruster', gain: 0.03, rate: s === 3 ? 0.4 : 0.5, pan: 0.15, wet: 0.2, muffle: 700 }
    if (lured(scene)) return [machine, { file: 'engine-idle', gain: 0.02, rate: 1.35, pan: 0.45, wet: 0.2, muffle: 1600 }]
    return [
      machine,
      { file: 'siren', gain: 0.035 - s * 0.006, rate: 0.75, pan: 0.6, wet: 0.7, muffle: 1300 },
      ...(w >= 0.25 ? [{ file: 'fire-big' as const, gain: 0.03 + s * 0.018, rate: 0.85, pan: 0.45, wet: 0.2, muffle: 2200 }] : []),
      ...(w >= 0.37 ? [{ file: 'steam-leak' as const, gain: 0.012, rate: 1.1, pan: 0.05, wet: 0.2, muffle: 6000 }] : []),
      ...(w >= CHEST ? [{ file: 'fire' as const, gain: 0.05, pan: 0.1, muffle: 4500 }] : []),
    ]
  },
  css: [
    // A noite de bairro: o maçarico no andaime, a grua de corrente, a chaleira, o sininho de vento, as gotas da chuva que
    // passou, o monotrilho, o entregador de bicicleta e a ronda com o hyōshigi.
    ['hm-weld', 0, (at, pan) => take('arcs', 7, 0.6, { at, rate: vary(1.25), gain: 0.035, pan, wet: 0.25 }), 0.45],
    ['hm-cord', 0.5, (at, pan, scene) => sealed(scene) && take('chain-rattle', 5, 1.1, { at, dur: 0.6, rate: vary(1.1), gain: 0.018, pan, wet: 0.3 }), 4],
    ['hm-furin', 0.6, (at, pan, { s }) => s < 4 && sample('bell-rin', { at, dur: 1.4, rate: vary(2.6, 0.05), gain: 0.012, pan, wet: 0.45, fade: 1 }), 3.4],
    ['colony-furin', 0.6, (at, pan, { s }) => s < 3 && sample('bell-rin', { at, dur: 1.4, rate: vary(3.1, 0.05), gain: 0.012, pan, wet: 0.45, fade: 1 }), 4.8],
    ['colony-drip', 0.98, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(1.1, 0.2), gain: 0.02, pan, wet: 0.4 }), 0.55],
    ['colony-train', 0.12, (at) => sample('train-pass', { at, offset: 1, rate: 0.85, gain: 0.07, pan: 0.3, wet: 0.45, attack: 1.2, muffle: 1500 }), 8],
    ['colony-demae', 0.3, (at, pan) => sample('bike-bell', { at, gain: 0.03, pan, wet: 0.4 }), 8],
    ...[0.08, 0.3, 0.52, 0.74].map((when): Cue => ['colony-watch', when, (at, pan) => [0, 0.55].forEach((dt) => take('wood-clap', 4, 0.35, { at: at + dt, rate: vary(1.3, 0.03), gain: 0.05, pan, wet: 0.6 })), 4]),
    ['colony-legs', 0, (at, pan, scene) => take(sealed(scene) ? 'geta' : 'step-stone', sealed(scene) ? 3 : 5, sealed(scene) ? 0.42 : 0.36, { at, rate: vary(1.1), gain: sealed(scene) ? 0.025 : 0.035, pan, wet: 0.35, muffle: 5000 }), 0.27],

    // Ele liga: o tranco derruba o andaime de bambu, a veneziana recolhe, as lâmpadas acendem uma a uma e o búzio toca;
    // os pombos revoam, o gato pula e a guarnição larga tudo.
    ['hm-topple', 0.02, (at, pan) => {
      sample('hit-thud', { at, rate: 0.8, gain: 0.3, wet: 0.3 })
      sample('arm-motor', { at: at + 0.1, dur: 2.2, rate: 0.3, rateTo: 0.95, gain: 0.26, wet: 0.35, fade: 0.8, muffle: 2000 })
      mass(at + 0.1, 2.4, 0.8)
      take('wood-crack', 3, 0.8, { at: at + 0.3, rate: 0.9, gain: 0.12, pan, wet: 0.3 })
      ;[0, 0.07, 0.16, 0.24, 0.4].forEach((dt) => take('wood-clap', 4, 0.35, { at: at + 1.55 + dt, rate: vary(0.7, 0.2), gain: 0.24, pan, wet: 0.35 }))
      sample('hit-thud', { at: at + 1.56, rate: 1.3, gain: 0.16, pan, wet: 0.3 })
    }, 2],
    ['hm-shutter', 0.9, (at, pan) => take('iron-lid', 4, 1.1, { at, dur: 0.25, rate: vary(1.3), gain: 0.12, pan, wet: 0.3 }), 0.1],
    ['hm-lamp-on', 0.02, (at, pan) => take('ratchet', 8, 0.5, { at, dur: 0.12, rate: 1.5, gain: 0.1, pan, wet: 0.2 })],
    ['hm-pigeon-fly', 0, (at, pan) => take('wings-takeoff', 3, 1.7, { at: at + 0.03, rate: vary(1.1), gain: 0.09, pan, wet: 0.3 }), 0.35],
    ['hm-cat-leap', 0.03, (at, pan) => take('cat-yowl', 3, 2.5, { at, dur: 0.6, rate: 1.25, gain: 0.08, pan, wet: 0.35, fade: 0.3 })],
    // A chaleira chutada, quando o chá começa a escorrer: dos três que usam a animação, só ele leva 3 s.
    ['hm-seep', (dur) => (dur === 3 ? 0.06 : Infinity), (at, pan) => take('iron-lid', 4, 1.1, { at, rate: 1.7, gain: 0.08, pan, wet: 0.3 }), 1],
    ['hm-call', 0, (at, pan, scene) => lured(scene) && sample('conch', { at: at + 0.03, dur: 2.6, rate: 0.72, gain: 0.16, pan, wet: 0.6, attack: 0.15, fade: 0.9, muffle: 2200 }), 5],
    ['hm-run', 0, (at, pan) => take('step-stone', 5, 0.36, { at, rate: vary(1.15), gain: 0.06, pan, wet: 0.3 }), 0.17],
    ['hm-dust-fall', 0.3, (at, pan) => crackle({ at, dur: 0.6, rate: 30, gain: 0.05, pan, wet: 0.2, from: 3000 }), 0.9],

    // Em patrulha: o motor puxa a perna um segundo antes e o pé assenta quando o pó sobe; o olho corre no trilho, a
    // cabeça e a mira varrem a rua.
    ['hm-plant', 0.88, (at, pan, scene) => fighting(scene) && servo(at, 0.95, pan, 0.13, 0.5), 0.6],
    ['hm-plant', 0, (at, pan, scene) => fighting(scene) && stomp(at, pan, scene.s === 2 ? 0.75 : 0.95), 0.3],
    ['hm-scan', 0.3, (at, pan, scene) => scene.s < 4 && sample('arm-motor', { at, offset: 0.4 + Math.random() * 3, dur: 0.55, rate: 1.9, gain: 0.02, pan, wet: 0.2, attack: 0.08, fade: 0.2 }), 2],
    ['hm-look', 0.18, (at, pan, scene) => !sealed(scene) && scene.s < 4 && servo(at, 0.6, pan, 0.07, 0.85)],
    ['hm-look', 0.5, (at, pan, scene) => !sealed(scene) && scene.s < 4 && servo(at, 0.7, pan, 0.07, 0.75)],
    ['hm-hiss', 0.87, (at, pan, { s }) => s < 4 && take('steam-puff', 3, 0.95, { at, rate: vary(1.2), gain: 0.05, pan, wet: 0.3 }), 1.2],

    // Rádio e alvo travado (o bipe da cabine é o alarme do painel, curto e mais agudo).
    ['hm-cutin', 0.03, (at, _, scene) => {
      const calm = lured(scene) ? 1 : scene.event?.kind === 'attack' ? 0 : 0.5
      radio(at + 0.02, 1.8, scene.s === 4 ? 0 : calm)
    }, 1],
    ['hm-lock', 0.02, (at, pan) => [0, 0.15].forEach((dt) => sample('alarm-klaxon', { at: at + dt, offset: 0.12, dur: 0.09, rate: 1.7, gain: 0.05, pan, wet: 0.2, fade: 0.03 })), 1],

    // Golpe: as balas da guarnição chegam de longe, batem no peito uma atrás da outra e ricocheteiam; as que erram abrem
    // o asfalto. A peça arrancada cai na rua.
    ['hm-flinch', 0.05, (at, _, scene) => {
      if (lured(scene)) return
      sample('gun-far', { at: at + 0.02, dur: 1.1, rate: 1.05, gain: 0.12, pan: -0.8, wet: 0.5, fade: 0.4, muffle: 3000 })
      take('hit-tank', 3, 0.7, { at, rate: vary(0.7), gain: 0.42, pan: 0.05, wet: 0.35, muffle: 5000 })
      sample('hit-crash', { at: at + 0.02, rate: vary(0.85), gain: 0.28, pan: 0.05, wet: 0.35, muffle: 5000 })
      thump(at, 1.2, 0.4, 0.05)
      duck(0.45, 1, at)
    }, 0.3],
    ['hm-incoming', 0.85, (at, pan) => {
      take('metal-drops', 12, 0.7, { at, dur: 0.2, rate: vary(1.8, 0.2), gain: 0.16, pan, wet: 0.3, fade: 0.1 })
      sample('hit-thud', { at, dur: 0.25, rate: vary(1.7, 0.15), gain: 0.16, pan, wet: 0.25, fade: 0.1 })
    }, 0.07],
    ['hm-ricochet', 0.05, (at, pan) => sample('blade-ring', { at, dur: 0.5, rate: 2.1, rateTo: 1.5, gain: 0.1, pan, wet: 0.45, fade: 0.35 }), 0.15],
    ['hm-miss', 0.02, (at, pan) => take('stone-break', 3, 1.3, { at, dur: 0.35, rate: vary(1.5, 0.15), gain: 0.07, pan, wet: 0.3, fade: 0.2 }), 0.09],
    ['hm-drop', 0.98, (at, pan, scene) => {
      if (lured(scene)) return
      take('metal-drops', 12, 0.7, { at, rate: vary(0.65), gain: 0.22, pan, wet: 0.3 })
      sample('hit-thud', { at, rate: vary(0.9), gain: 0.18, pan, wet: 0.3 })
      take('metal-drops', 12, 0.7, { at: at + 0.18, rate: vary(0.8), gain: 0.07, pan, wet: 0.3 })
    }, 0.2],

    // Ataque com o fuzil: oito tiros, o tambor, os cartuchos no asfalto, o propulsor firmando o corpo e os foguetes.
    ['hm-recoil', 0.02, shot, 0.05],
    ['hm-casing', 0.97, (at, pan) => take('shells', 5, 1.7, { at, dur: 1, rate: vary(0.5), gain: 0.12, pan, wet: 0.3, fade: 0.4 }), 0.12],
    ['hm-thrust', 0.02, (at, pan) => {
      sample('thruster', { at, offset: Math.random() * 3, dur: 1.2, rate: 0.62, gain: 0.26, pan, wet: 0.3, attack: 0.06, fade: 0.7, muffle: 2600 })
      mass(at, 1.1, 0.7, pan)
      duck(0.35, 1.2, at)
    }, 0.5],
    ['hm-rocket', 0, (at, pan) => {
      sample('flamethrower', { at: at + 0.02, dur: 1.1, rate: 1.15, gain: 0.26, pan, wet: 0.35, fade: 0.7 })
      sample('boom-far', { at: at + 1, dur: 3, rate: 1.1, gain: 0.3, pan: -0.85, wet: 0.5, fade: 2, muffle: 2200 })
    }, 0.5],
    ['hm-heat', 0.12, (at, pan) => sample('steam', { at, offset: 1, dur: 1.8, rate: 1.25, gain: 0.05, pan, wet: 0.25, attack: 0.2, fade: 1.4 })],
    // Com o machado de fio em brasa: arma o braço, corta de cima para baixo e o fio chia no metal.
    ['hm-swing', 0.03, (at, pan) => servo(at, 0.32, pan, 0.22, 0.95)],
    ['hm-swing', 0.42, (at, pan) => swing(at, 1.1, pan, 0.34)],
    ['hm-strike', 0.02, (at, pan) => {
      sample('blade-ring', { at, rate: 0.55, gain: 0.34, pan, wet: 0.4 })
      take('hit-tank', 3, 0.7, { at, rate: vary(0.6), gain: 0.42, pan, wet: 0.35, muffle: 4500 })
      take('stone-break', 3, 1.3, { at: at + 0.03, rate: 0.7, gain: 0.24, pan, wet: 0.35 })
      sample('steam', { at: at + 0.05, offset: 0.9, dur: 1.2, rate: 1.4, gain: 0.12, pan, wet: 0.25, attack: 0.02, fade: 0.9 })
      thump(at, 1.8, 0.5, pan, 0.35)
      duck(0.5, 1.2, at)
    }, 0.5],
    ['hm-slag', 0.95, (at, pan, scene) => fighting(scene) && crackle({ at, dur: 0.08, rate: 70, gain: 0.06, pan, wet: 0.2, from: 3200 }), 0.55],

    // Avariado: fio partido, óleo, propulsor que engasga; de joelho, a granada de fumaça e o sinalizador de socorro.
    ['hm-zap', 0, (at, pan, { s }) => s < 4 && take('arcs', 7, 0.6, { at, rate: vary(0.9, 0.2), gain: 0.07, pan, wet: 0.3 }), 0.95],
    ['colony-leak', 0.95, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(0.7), gain: 0.025, pan, wet: 0.35 }), 0.7],
    ['hm-oil', 0.97, (at, pan) => take('drip', 4, 0.3, { at, rate: vary(0.55), gain: 0.05, pan, wet: 0.35 }), 0.85],
    ['hm-sputter', 0.02, (at, pan, { s }) => s < 4 && sample('thruster', { at, offset: Math.random() * 4, dur: 0.38, rate: 0.55, gain: 0.12, pan, wet: 0.3, attack: 0.02, fade: 0.2, muffle: 1800 }), 0.6],
    ['hm-sputter', 0.45, (at, pan, { s }) => s < 4 && take('steam-puff', 3, 0.95, { at, rate: 0.7, gain: 0.09, pan, wet: 0.3 }), 0.6],
    ['hm-periscope', 0.02, (at, pan) => servo(at, 0.6, pan, 0.14, 1.1), 0.4],
    ['hm-grenade', 0, (at, pan) => {
      take('steam-puff', 3, 0.95, { at: at + 0.02, rate: 0.8, gain: 0.26, pan, wet: 0.3 })
      take('metal-drops', 12, 0.7, { at: at + 0.9, rate: 1.3, gain: 0.12, pan: pan - 0.2, wet: 0.3 })
    }],
    ['hm-screen', 0, (at, pan) => sample('steam-leak', { at, dur: 4, rate: 0.8, gain: 0.1, pan, wet: 0.35, attack: 0.1, fade: 3 }), 3],
    ['hm-flare-trail', 0.02, (at, pan, { s }) => {
      take('gun-cannon', 5, 0.32, { at, rate: 1.3, gain: 0.14, pan, wet: 0.4 })
      take('fire-whoosh', 3, 1, { at, rate: 1.7, gain: 0.14, pan, wet: 0.45 })
      if (s < 4) sample('steam-leak', { at: at + 0.3, dur: 4, rate: 1.7, gain: 0.02, pan, wet: 0.5, attack: 0.3, fade: 2.5 })
    }],

    // A rua em alarme: o sino da torre, os bombeiros chegando, o fogo; e o drone que passa.
    ['colony-strike', 1, (at, pan, { s }) => s < 4 && sample('bell-iron', { at, rate: vary(1.05, 0.02), gain: 0.04, pan, wet: 0.65, muffle: 2400 }), 0.45],
    ['colony-water', 0, (at, pan) => noise({ at, color: 'white', filter: 'bandpass', from: 3200, to: 2400, q: 0.6, dur: 1, attack: 0.25, hold: 0.4, gain: 0.014, pan, wet: 0.25 }), 0.65],
    ['colony-arrive', 0.05, (at, pan) => {
      sample('engine-idle', { at, dur: 3.4, rate: 1.5, rateTo: 0.8, gain: 0.12, pan, wet: 0.3, attack: 0.3, fade: 0.8, muffle: 2500 })
      sample('truck-brake', { at: at + 0.4, rate: 1.1, gain: 0.06, pan, wet: 0.35, attack: 0.3 })
    }, 2],

    // A derrota, do olho que se apaga à explosão, num fôlego só: os tempos são os atrasos do Hitotsume.css (.hm.s4).
    ['hm-die-eye', 0, (at) => {
      sample('power-down', { at: at + 0.03, dur: 2.6, rate: 1.15, rateTo: 0.5, gain: 0.3, wet: 0.35, fade: 1 })
      sample('groan', { at: at + 0.2, dur: 1.6, rate: 0.6, gain: 0.26, wet: 0.4, attack: 0.1, fade: 0.6, muffle: 2200 })
      // A escotilha salta, o assento sobe no foguete e os paraquedas se abrem.
      sample('hit-crash', { at: at + 0.6, rate: 1.15, gain: 0.3, pan: -0.1, wet: 0.35 })
      sample('boom-2', { at: at + 0.6, dur: 0.7, rate: 1.5, gain: 0.22, pan: -0.1, wet: 0.3, fade: 0.5 })
      sample('flamethrower', { at: at + 0.72, dur: 1.4, rate: 0.95, gain: 0.34, pan: -0.2, wet: 0.35, fade: 0.8 })
      take('cloth-whip', 2, 0.85, { at: at + 1.85, rate: 0.6, gain: 0.3, pan: -0.35, wet: 0.4 })
      // O tanque explode, o chapéu voa e os estouros correm pelo corpo.
      blast(at + 1.42, 1.25, 0.15)
      sample('wreck', { at: at + 1.6, dur: 3.2, rate: 0.75, gain: 0.42, pan: 0.15, wet: 0.35, fade: 2.2 })
      ;[1.72, 2.4, 3].forEach((dt, k) => blast(at + dt, 0.6 - k * 0.08, 0.3 - k * 0.25))
      fall(at + 1.65, 1.2, 0.15)
      ;[4.15, 4.25, 4.4].forEach((dt, k) => take('metal-drops', 12, 0.7, { at: at + dt, rate: vary(0.7), gain: 0.2 - k * 0.04, pan: k * 0.4 - 0.2, wet: 0.35 }))
    }, 3],
    ['hm-seat', 0.55, (at, pan) => sample('hit-thud', { at, rate: 1, gain: 0.2, pan, wet: 0.35 })],
    ['hm-hat', 1, (at, pan) => {
      thump(at, 1, 0.25, pan, 0.4)
      take('hit-tank', 3, 0.7, { at, rate: 1.2, gain: 0.26, pan, wet: 0.4 })
    }],
    ...([[0.2, 0.09], [0.45, 0.06], [0.7, 0.035]] as const).map(([when, gain]): Cue => ['hm-hat-wobble', when, (at, pan) => take('iron-lid', 4, 1.1, { at, rate: 0.75, gain, pan, wet: 0.4 })]),
    ['hm-pilot', 0.98, (at, pan) => take('step-stone', 5, 0.36, { at, rate: 0.75, gain: 0.12, pan, wet: 0.35 })],
    ['hm-twitch', 0.9, (at, pan) => {
      sample('arm-turret', { at, dur: 0.2, rate: 1, gain: 0.05, pan, wet: 0.3, fade: 0.08 })
      take('arcs', 7, 0.6, { at: at + 0.1, rate: 1, gain: 0.05, pan, wet: 0.3 })
    }, 3],
    ['hm-crow', 0.3, (at, pan) => take('wings-takeoff', 3, 1.7, { at, dur: 0.8, rate: 0.8, gain: 0.08, pan, wet: 0.35, fade: 0.4 })],
    ['hm-caw', 0, (at, pan) => take('crow', 3, 1.2, { at: at + 0.02, rate: vary(0.95), gain: 0.07, pan, wet: 0.4 }), 8],
    ['hm-rise', 0.05, (at, pan) => crackle({ at, dur: 0.25, rate: 30, gain: 0.07, pan, wet: 0.2, from: 2200 }), 0.6],
    ['colony-broom', 0.1, (at, pan) => noise({ at, color: 'pink', filter: 'bandpass', from: 2600, to: 3600, q: 0.8, dur: 0.5, attack: 0.15, gain: 0.018, pan, wet: 0.25 }), 0.8],
  ],
  react(scene, was) {
    const [w, before] = [lost(scene), lost(was)]
    if (w < before) {
      // Curado de volta à isca, ele se ajoelha outra vez.
      if (lured(scene) && !lured(was)) {
        servo(0.05, 1.3, 0.1, 0.24, 0.45)
        stomp(1.5, 0.1, 0.9)
      }
      return
    }
    if (w === before || scene.s === 4) return
    if (!lured(scene) && lured(was)) {
      // Ele se levanta, a vara com o mekago tomba na rua e o bairro foge.
      servo(0.05, 1.4, 0.1, 0.34, 0.42)
      mass(0.05, 1.6, 1.1, 0.1)
      sample('steam', { at: 0.1, dur: 2.2, rate: 0.85, gain: 0.2, wet: 0.35, attack: 0.05, fade: 1.6 })
      stomp(1.55, 0.05, 1.1)
      take('wood-crack', 3, 0.8, { at: 0.7, rate: 1.1, gain: 0.12, pan: -0.45, wet: 0.35 })
      ;[1.95, 2.05, 2.2].forEach((at) => take('wood-clap', 4, 0.35, { at, rate: vary(0.65), gain: 0.18, pan: -0.55, wet: 0.35 }))
      sample('shout-man', { at: 0.6, dur: 0.5, rate: 1.05, gain: 0.07, pan: 0.6, wet: 0.6, muffle: 2500 })
      return
    }
    const reached = (k: number) => before < k && w >= k
    if (reached(0.5)) {
      // A placa da coxa cai e o vão do monotrilho despenca.
      sample('groan', { at: 0.3, dur: 2, rate: 0.7, gain: 0.22, pan: 0.5, wet: 0.5, attack: 0.1, fade: 0.8, muffle: 2200 })
      sample('wreck', { at: 1, dur: 2.6, rate: 0.8, gain: 0.26, pan: 0.5, wet: 0.5, fade: 1.8, muffle: 3000 })
      thump(1, 3, 0.4, 0.5, 0.5)
    }
    if (reached(RIFLE)) {
      // O tambor do fuzil estoura; ele larga a arma e saca o machado.
      blast(0.15, 0.55, -0.1)
      sample('blade-ring', { at: 1, rate: 0.7, gain: 0.16, pan: 0.05, wet: 0.4 })
    }
    if (reached(CHEST)) sample('flamethrower', { at: 0.2, dur: 1.6, rate: 0.7, gain: 0.24, pan: 0.1, wet: 0.35, fade: 1 })
    if (scene.s === 3 && was.s < 3) {
      // Cai de joelho e abre uma cratera no asfalto.
      servo(0.05, 1.1, 0.1, 0.24, 0.45)
      stomp(1.35, 0.15, 1.3)
      take('stone-break', 3, 1.3, { at: 1.38, rate: 0.55, gain: 0.32, pan: 0.15, wet: 0.4 })
    }
    if (reached(0.93)) sample('flamethrower', { at: 0.3, dur: 1.6, rate: 0.75, gain: 0.26, pan: 0.2, wet: 0.35, fade: 1 })
  },
  loose: [
    // De longe: o companheiro na terra de cima, o tiroteio nos outros bairros e as casas ruindo no fogo.
    [9, (at, _, scene) => fighting(scene) && sample('gun-far', { at, dur: 1.4, rate: vary(0.8), gain: 0.045, pan: Math.random() * 1.6 - 0.8, wet: 0.8, fade: 0.6, muffle: 1200 })],
    [13, (at, _, scene) => fighting(scene) && sample('boom-far', { at, dur: 4, rate: vary(0.9), gain: 0.07, pan: Math.random() * 1.6 - 0.8, wet: 0.7, fade: 3, muffle: 900 })],
    [4, (at, _, scene) => scene.s >= 1 && scene.s < 4 && take('wood-crack', 3, 0.8, { at, rate: vary(0.75, 0.2), gain: 0.045, pan: 0.3 + Math.random() * 0.5, wet: 0.4, muffle: 2600 })],
    // De dia, os pardais.
    [2.4, (at, _, { s }) => s === 4 && take('sparrow', 2, 1.25, { at, rate: vary(1.05), gain: 0.03, pan: Math.random() * 1.4 - 0.7, wet: 0.35 })],
  ],
}
export default score
