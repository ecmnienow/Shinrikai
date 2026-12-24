import { crackle, duck, noise, sample, take, thump } from '../../sound'
import { awake, fall, lured, mass, smack, swing, vary } from '../foley'
import type { Cue, Play, Scene, Score } from '../score'

// O Ōeyama na madrugada: o rio com a moça batendo a roupa, as fogueiras da caverna e, atrás dos portões de ferro, Shuten-dōji
// roncando o saquê do banquete. No primeiro ponto perdido os portões se abrem; depois ele desce a crista gargalhando, com o
// kanabō, e o fogo fica para trás.
const FIRE = [0.09, 0.06, 0.035, 0.015, 0]
const sealed = ({ hp, max }: Scene) => hp >= max

/** O urro do oni: berro de homem, muito mais grave, com o peito por baixo. */
function roar(at: number, pan: number, gain: number, dur = 1.6, rate = 0.66) {
  take('roar-man', 2, 3.1, { at, dur, rate: vary(rate, 0.05), gain, pan, wet: 0.35, attack: 0.05, fade: dur * 0.4 })
  mass(at, dur, gain, pan)
}
const laugh = (at: number, pan: number, gain: number) => take('laugh-deep', 2, 3.6, { at, rate: vary(0.76, 0.04), gain, pan, wet: 0.4, fade: 0.5 })

/** Um pé de oni no chão da trilha. */
function stomp(at: number, pan: number, size: number) {
  take('step-dirt', 6, 0.55, { at, rate: vary(0.5), gain: 0.3 * size, pan, wet: 0.2, muffle: 3000 })
  thump(at, 1.1, 0.4 * size, pan)
}

/** A flecha do bando de Raikō: larga lá da trilha e crava dt segundos depois. */
function arrow(at: number, pan: number, dt = 0.3) {
  sample('bow-release', { at, rate: 0.8, gain: 0.12, pan: -0.7, wet: 0.5, muffle: 3500 })
  swing(at + dt - 0.14, 0, pan - 0.2, 0.14)
  sample('arrow-hit', { at: at + dt, rate: vary(0.75), gain: 0.6, pan, wet: 0.2 })
}
const glare: Play = (at, pan, scene) =>
  take('roar-man', 2, 3.1, { at, offset: 0.8, dur: 1.4, rate: 0.42, gain: sealed(scene) ? 0.2 : 0.3, pan, wet: 0.5, attack: 0.2, fade: 0.7, muffle: sealed(scene) ? 500 : 1600 })
const jolt: Play = (at, pan) => {
  sample('gate-slam', { at, dur: 0.9, rate: 0.95, gain: 0.3, pan, wet: 0.4, muffle: 3000 })
  take('chain-rattle', 5, 1.1, { at: at + 0.06, dur: 0.6, rate: 0.7, gain: 0.12, pan, wet: 0.3, fade: 0.3 })
}

const score: Score = {
  files: ['arrow-hit', 'blade-scrape', 'bow-release', 'breath-dying', 'chain-drop', 'chain-rattle', 'cloth-flap', 'club-slam', 'crickets', 'doom', 'fire-big', 'gate-creak', 'gate-slam', 'growl-lion', 'grunt-man', 'hit-thud', 'laugh-deep', 'roar-hiss', 'roar-man', 'snore', 'step-dirt', 'stones-clatter', 'stream', 'swoosh', 'thud', 'waves-lap', 'wind-howl', 'wood-clap', 'wood-crack'],
  beds: (scene) => [
    { file: 'stream', gain: 0.14, pan: -0.4, wet: 0.2, muffle: 4000 },
    { file: 'wind-howl', gain: 0.022, rate: 0.7, muffle: 900 },
    { file: 'fire-big', gain: lured(scene) ? 0.07 : FIRE[scene.s], pan: 0.75, wet: 0.15 },
    { file: 'crickets', gain: 0.008, pan: -0.5 },
  ],
  smil: [
    // Cada calcanhar que pousa levanta poeira; os três círculos dela marcam o mesmo passo.
    ['circle[fill="url(#oni-dust)"] > animate[attributeName="r"]', 0.02, (at, pan, { s }) => stomp(at, pan, 0.42 - s * 0.05), 0.3],
    // Curvado, ele arrasta o kanabō, que risca a terra.
    ['path[stroke="#120E0A"] > animateTransform', 0.05, (at, pan) => {
      sample('stones-clatter', { at, offset: Math.random() * 1.4, dur: 1.9, rate: 0.75, gain: 0.09, pan: pan + 0.2, wet: 0.15, attack: 0.4, fade: 0.7, muffle: 2600 })
      take('blade-scrape', 7, 0.5, { at: at + 0.3, rate: 0.4, gain: 0.05, pan: pan + 0.2, wet: 0.2, attack: 0.15, fade: 0.4, muffle: 2000 })
    }],
  ],
  css: [
    // Isca: o ronco sacode o ferro. Desperto, de portões abertos, ele bufa pelo nariz e encara.
    ['oeyama-snore', 0.27, (at, pan, scene) =>
      sealed(scene)
        ? take('snore', 4, 1.8, { at, rate: vary(0.62), gain: 0.36, pan, wet: 0.5, attack: 0.1, fade: 0.6, muffle: 1300 })
        : lured(scene) && take('roar-hiss', 2, 1.1, { at, rate: vary(0.6), gain: 0.12, pan, wet: 0.4, attack: 0.1, fade: 0.6, muffle: 1800 }), 1],
    ['oeyama-snore-shake', 0.4, (at, pan, scene) => sealed(scene) && take('chain-rattle', 5, 1.1, { at, dur: 0.5, rate: 0.6, gain: 0.05, pan, wet: 0.3, attack: 0.05, fade: 0.3, muffle: 1500 })],
    ['oeyama-jolt0', 0.06, jolt],
    ['oeyama-jolt1', 0.06, jolt],
    ['oeyama-glare', 0.1, glare],
    // A moça bate a roupa na água do rio; o bando marcha na trilha, com as tochas.
    ['oeyama-wash', 0.45, (at, pan) => {
      // Conforme o oni desce a trilha, ela fica para trás, fora do quadro.
      if (Math.abs(pan) > 0.95) return
      sample('waves-lap', { at, offset: Math.random() * 10, dur: 0.6, rate: 1.4, gain: 0.3, pan, wet: 0.3, attack: 0.05, fade: 0.35, muffle: 4000 })
      take('cloth-flap', 5, 0.8, { at, dur: 0.2, rate: vary(0.8), gain: 0.05, pan, wet: 0.3, fade: 0.1, muffle: 2200 })
    }],
    ['oeyama-march', 0.95, (at, pan) => take('step-dirt', 6, 0.55, { at, rate: vary(1.05, 0.15), gain: 0.035, pan, wet: 0.35, muffle: 2200 }), 0.2],
    ['oeyama-flicker', 0.2, (at, pan) => crackle({ at, dur: 0.15, rate: 40, gain: 0.04, pan, from: 2200 }), 0.9],

    // Ele sai da caverna andando (os passos são os da poeira) e ri do bando.
    ['oni-arrive', 0.3, (at, pan, scene) => !lured(scene) && laugh(at, pan, 0.5), 3],
    // O bafo da noite fria; de quatro, o peito geme junto.
    ['oni-breath', 0.4, (at, pan, scene) => awake(scene) && take('roar-hiss', 2, 1.1, { at, dur: 0.9, rate: vary(0.7), gain: 0.06 + scene.s * 0.012, pan, wet: 0.2, attack: 0.15, fade: 0.5, muffle: 2200 }), 0.8],
    ['oni-pant', 0.55, (at, pan) => sample('growl-lion', { at, offset: 0.9, dur: 0.75, rate: vary(0.42), gain: 0.14, pan, wet: 0.2, attack: 0.15, fade: 0.35, muffle: 1300 }), 0.9],

    // A pancada do kanabō: o esforço, o ferro cortando o ar e, a 48%, a clava na pedra, com lascas e fagulhas.
    ['oni-roar-jaw', 0.06, (at, pan, { s }) => s < 4 && roar(at, pan, 0.2, 0.7, 0.72), 0.8],
    ['oni-slam', 0.36, (at, pan) => swing(at, 1.2, pan, 0.32)],
    ['oni-slam', 0.48, (at, pan) => {
      take('club-slam', 3, 2, { at, rate: vary(0.95), gain: 0.7, pan, wet: 0.25, fade: 0.5 })
      sample('hit-thud', { at, rate: 0.6, gain: 0.35, pan, wet: 0.2 })
      thump(at, 1.8, 0.6, pan, 0.3)
      sample('stones-clatter', { at: at + 0.06, offset: 0.4, dur: 1, rate: 0.95, gain: 0.16, pan, wet: 0.25, fade: 0.8 })
      crackle({ at, dur: 0.2, rate: 90, gain: 0.1, pan, from: 4200 })
      duck(0.45, 0.9, at)
    }],
    // No ataque ele urra de verdade, o chão treme mais (a mesma pancada, a 0,62 s) e, de pé, ainda ri.
    ['oni-roar', 0, (at, pan) => {
      roar(at, pan, 0.55)
      duck(0.4, 1.4, at)
    }],
    ['oni-roar', 0.69, (at, pan, { s }) => {
      if (s > 2) return
      fall(at, 1.3, pan)
      take('club-slam', 3, 2, { at, rate: 0.78, gain: 0.75, pan, wet: 0.35, fade: 0.6 })
      if (s < 2) laugh(at + 1, pan, 0.34)
    }],
    // De quatro, só se lança num tranco, arranhando o chão.
    ['oni-lurch', 0.45, (at, pan) => {
      fall(at, 0.6, pan)
      noise({ at: at + 0.05, color: 'pink', filter: 'bandpass', from: 700, to: 280, q: 1.5, dur: 0.5, attack: 0.05, gain: 0.2, pan, wet: 0.15 })
    }],

    // Golpe: a flecha crava, ele geme e as que já estavam no corpo chacoalham.
    ['oni-flinch', 0, (at, pan, { s }) => {
      arrow(at, pan, 0.08)
      smack(at + 0.06, 0.9, pan)
      if (s < 4) take('grunt-man', 5, 0.65, { at: at + 0.1, rate: vary(0.62), gain: 0.42, pan, wet: 0.25 })
      duck(0.4, 0.8, at)
    }],
    ['oni-quiver', 0.12, (at, pan) => [0, 0.09, 0.19].forEach((dt, k) => take('wood-clap', 4, 0.35, { at: at + dt, dur: 0.1, rate: vary(1.5), gain: 0.07 - k * 0.018, pan, wet: 0.1 })), 0.3],

    // A 50%, a ponta do chifre se parte, cai e quica; a 25%, o kanabō lhe escapa da mão.
    ['oni-horn-fall', 0.01, (at, pan) => take('wood-crack', 3, 0.8, { at, rate: 0.75, gain: 0.4, pan, wet: 0.3 })],
    ...[[0.2, 0.3], [0.28, 0.16]].map(([p, gain]): Cue => ['oni-horn-fall', p, (at, pan) => take('wood-clap', 4, 0.35, { at, rate: vary(0.6), gain, pan, wet: 0.2 })]),
    ['oni-drop', 0.97, (at, pan) => {
      take('club-slam', 3, 2, { at, rate: 1.1, gain: 0.45, pan, wet: 0.3, fade: 0.5 })
      sample('hit-thud', { at, rate: 0.75, gain: 0.35, pan, wet: 0.3 })
      fall(at, 0.8, pan)
      sample('stones-clatter', { at: at + 0.05, dur: 1, rate: 0.9, gain: 0.12, pan, wet: 0.2, fade: 0.8 })
    }],

    // Derrota: ergue-se de joelhos no último urro, cambaleia, tomba de costas partindo as flechas, quica e assenta.
    ['oni-die-jaw', 0.08, (at, pan) => {
      roar(at, pan, 0.65, 1.5, 0.56)
      duck(0.5, 2, at)
    }],
    ['oni-die', 0.44, (at, pan) => stomp(at, pan, 1)],
    ['oni-die', 0.62, (at, pan) => swing(at, 1.4, pan, 0.25)],
    ['oni-die-arrows', 0.76, (at, pan) => [0, 0.05, 0.12].forEach((dt) => take('wood-crack', 3, 0.8, { at: at + dt, rate: vary(1.5), gain: 0.2, pan, wet: 0.2 }))],
    ['oni-die', 0.775, (at, pan) => {
      fall(at, 1.7, pan)
      sample('doom', { at, rate: 0.6, gain: 0.5, pan, wet: 0.45 })
      sample('stones-clatter', { at: at + 0.1, dur: 2, rate: 0.7, gain: 0.2, pan, wet: 0.3, fade: 1.5 })
    }],
    ['oni-die', 0.985, (at, pan) => fall(at, 0.65, pan)],
    ['oni-last-breath', 0.2, (at, pan) => sample('breath-dying', { at: at + 2.2, offset: 1.1, dur: 3.2, rate: 0.58, gain: 0.13, pan, wet: 0.35, attack: 0.3, fade: 2, muffle: 2200 }), 3],
  ],
  react(scene, was) {
    // Os portões giram por uma transição de 1,5 s, a folha de lá um instante depois, e batem na rocha.
    if (sealed(was) !== sealed(scene)) {
      if (sealed(was)) sample('chain-drop', { at: 0.03, rate: 0.7, dur: 1, gain: 0.3, pan: 0.75, wet: 0.4 })
      sample('gate-creak', { at: 0.1, offset: 0.6, dur: 1.65, rate: 1.2, gain: 0.26, pan: 0.75, wet: 0.45, attack: 0.1, fade: 0.2 })
      ;[1.48, 1.74].forEach((at, k) => sample('gate-slam', { at, rate: 0.8 - k * 0.08, gain: 0.34, pan: 0.75, wet: 0.5 }))
    }
    // A cada faixa, mais duas flechas do bando.
    if (scene.s > was.s && scene.s < 4) [0.55, 0.85].forEach((at) => arrow(at, 0.05))
  },
  loose: [
    [15, (at, _, scene) => awake(scene) && scene.s < 2 && laugh(at, -0.05, 0.22)],
    [7, (at, _, scene) => awake(scene) && scene.s > 0 && take('growl-lion', 2, 2.2, { at, dur: 1.8, rate: vary(0.45), gain: 0.12, pan: -0.05, wet: 0.25, attack: 0.2, fade: 0.8, muffle: 1500 })],
  ],
}
export default score
