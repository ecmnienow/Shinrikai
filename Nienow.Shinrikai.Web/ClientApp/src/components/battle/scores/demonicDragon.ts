import { BOMBS } from '../../scenes/pandemonium/fountain'
import { RAGE } from '../../scenes/pandemonium/layout'
import { crackle, duck, sample, take, thump } from '../../sound'
import { fall, mass, smack, swing, vary } from '../foley'
import type { Beat, Play, Score } from '../score'

// De pé no Pandemônio. O rig dele é função do relógio do svg (monsters/demon/motion.ts), e os tempos daqui são os de lá: a
// rotina de 32 s (virada, batidas de asa, pisada, rugido, garra) e as trilhas de ataque e queda. A cada faixa a lava do corpo esfria
// (LAVA) e o rugido vira tosse, e o calor passa para o lugar (RAGE, de scenes/pandemonium): o lago ferve, o monte jorra e as bombas voam.
const ROUTINE = 32
const BEAT = 2.4
const VIGOR = [1, 0.85, 0.62, 0.4, 0]
const LAVA = [1, 0.75, 0.5, 0.28, 0.08]
/** Instante, dentro do laço de dur segundos que começou em begin, em que passa a fração u dele. */
const within = (dur: number, begin: number, u = 0) => (((begin + dur * u) % dur) + dur) % dur

/** A rotina cede a vez ao golpe, ao ataque e à queda até este instante (s de performance.now). */
let busy = 0
const calm = (play: Play): Play => (at, pan, scene) => scene.s < 4 && performance.now() / 1000 + at > busy && play(at, pan, scene)

/** A voz: urro soprado e fera, sem altura de voz humana, com o fogo no peito; quanto mais fraco, mais ar, até só tossir. */
function roar(at: number, s: number, gain: number, dur: number) {
  const vigor = VIGOR[s]
  sample('roar-airy', { at, rate: vary(0.5), dur, gain: gain * (0.5 + vigor * 0.5), pan: -0.05, wet: 0.45, attack: 0.08, fade: dur * 0.35 })
  take('roar-drake', 3, 3.2, { at: at + 0.06, rate: vary(0.82, 0.05), dur, gain: gain * vigor, pan: 0.05, wet: 0.45, attack: 0.12, fade: dur * 0.35 })
  mass(at, dur, gain * vigor * 1.2)
  if (s >= 2) cough(at + dur * 0.55, gain * (0.4 + s * 0.12))
}
function cough(at: number, gain: number) {
  ;[0, 0.42, 0.7].forEach((dt, k) => {
    take('roar-hiss', 2, 1.1, { at: at + dt, rate: vary(0.55), dur: 0.35, gain: gain * (1 - k * 0.2), wet: 0.3, fade: 0.2, muffle: 2600 })
    thump(at + dt, 0.6, gain * 0.5)
  })
  sample('steam', { at: at + 0.3, offset: 1, rate: 0.6, dur: 1.4, gain: gain * 0.25, wet: 0.35, attack: 0.2, fade: 1 })
}
function jet(at: number, s: number, gain: number, dur: number) {
  sample('fire-ignite', { at: at - 0.45, rate: 0.9, gain: gain * 0.8 * LAVA[s], wet: 0.35, fade: 1.2 })
  sample('fire-roar', { at, rate: 0.6, dur, gain: gain * (0.35 + 0.65 * LAVA[s]), wet: 0.35, attack: 0.08, fade: 0.5 })
  crackle({ at, dur, rate: 24, gain: 0.12 * LAVA[s] })
  duck(0.4, dur, at)
}
/** As duas asas para baixo: a membrana enche, o ar desloca e a fumaça varre. */
function flap(at: number, power: number) {
  ;[-0.55, 0.55].forEach((pan, k) => take('cloth-flap', 5, 0.8, { at: at + k * 0.05, rate: vary(0.3), gain: 0.3 * power, pan, wet: 0.35, muffle: 2200 }))
  take('wind-gust', 4, 2.5, { at: at - 0.3, rate: 1.2, dur: 1.4, gain: 0.26 * power, wet: 0.4, attack: 0.15, fade: 0.8 })
  mass(at, 0.7, power)
}
/** Pé ou joelho no chão de rocha, com a lava respingando. */
function stomp(at: number, pan: number, size: number) {
  fall(at, size, pan)
  take('stone-break', 3, 1.3, { at, rate: 0.5, dur: 1.2, gain: 0.14 * size, pan, wet: 0.35, muffle: 3000 })
  sample('mud-bubbles', { at: at + 0.05, offset: Math.random() * 8, rate: 0.7, dur: 0.7, gain: 0.16 * size, pan, wet: 0.3, fade: 0.5 })
}
/** As garras: o braço corta o ar, e quatro lâminas em brasa rasgam no meio da descida. */
function slash(at: number, pan: number, s: number) {
  swing(at - 0.12, 0.8, pan, 0.36)
  ;[0, 0.03, 0.055, 0.09].forEach((dt, k) => sample('blade-scrape', { at: at + dt, offset: k * 0.15, rate: vary(0.75), dur: 0.35, gain: 0.13, pan: -pan * k * 0.3, wet: 0.35, fade: 0.25 }))
  take('fire-whoosh', 3, 1, { at, rate: 0.6, gain: 0.3 * (0.4 + LAVA[s]), pan, wet: 0.3 })
  duck(0.3, 0.6, at)
}

const ATTACKS: ((s: number) => void)[] = [
  (s) => {
    roar(0.05, s, 0.42, 1.1)
    slash(0.6, 0.4, s)
    stomp(0.66, -0.2, 0.7)
    slash(1.05, -0.4, s)
    thump(2.3, 1.6, 0.2, -0.2)
  },
  (s) => {
    // Enche o peito 0,8 s, e o jato arde de 1,03 a 2,03 s.
    sample('roar-hiss', { at: 0.1, rate: 0.45, dur: 0.85, gain: 0.16, wet: 0.3, attack: 0.5, fade: 0.1 })
    jet(1.03, s, 0.75, 1.3)
    roar(0.98, s, 0.42, 1.5)
  },
  (s) => {
    roar(0.1, s, 0.3, 0.7)
    // As duas varridas; cada uma empurra tudo para a frente.
    ;[0.68, 1.55].forEach((at) => {
      flap(at, 1.15)
      sample('wind-high', { at: at - 0.1, offset: Math.random() * 3, rate: 0.7, dur: 1, gain: 0.24, wet: 0.4, attack: 0.15, fade: 0.7, muffle: 2600 })
      duck(0.4, 0.8, at)
    })
  },
]

// Batidas: o relógio delas (2,4 s) não divide a rotina, e os dois só se encontram de novo em 96 s. Fora da frase das asas
// (7 a 12 s da rotina) ele só as embala, a um quinto da força.
const BEATS = Array.from({ length: (ROUTINE * 3) / BEAT }, (_, k) => k * BEAT + 0.62)
const inPhrase = (t: number) => t % ROUTINE > 7 && t % ROUTINE < 12.4

const score: Score = {
  files: ['blade-scrape', 'boom-far', 'boom-rubble', 'breath-dying', 'cloth-flap', 'drone-low', 'fire-big', 'fire-ignite', 'fire-roar', 'fire-whoosh', 'gate-creak', 'growl-drake', 'ice-lake', 'mud-bubbles', 'roar-airy', 'roar-drake', 'roar-hiss', 'scales', 'steam', 'stone-break', 'stone-grind', 'stream', 'swoosh', 'thud', 'thunder-roll', 'wind-gust', 'wind-high'],
  beds: ({ s }) => [
    { file: 'mud-bubbles', gain: 0.02 + 0.035 * RAGE[s], rate: 0.5, muffle: 1800 },
    // A lava que escorre da boca do inferno: água não, uma massa lenta e surda.
    { file: 'stream', gain: s === 4 ? 0 : 0.02 + 0.02 * RAGE[s], rate: 0.35, muffle: 700, pan: 0.7 },
    // O jorro do monte; antes dele, só o fogo dos braseiros.
    { file: 'fire-big', gain: s === 4 ? 0.004 : s < 2 ? 0.02 : 0.03 + 0.025 * RAGE[s], rate: 0.5, muffle: 1500, pan: s < 2 ? 0 : -0.65 },
    { file: 'wind-high', gain: 0.016 + s * 0.003, rate: 0.55, muffle: 900 },
    { file: 'drone-low', gain: 0.008 + 0.018 * RAGE[s], rate: 0.6, muffle: 400 },
  ],
  clock: [
    ...BEATS.map((t): Beat => [ROUTINE * 3, t, calm((at, _, { s }) => flap(at, (inPhrase(t) ? 0.8 : 0.1) * VIGOR[s]))]),
    // Respira: enche em 2,1 s e solta em 2,1 s; cansado, o ar raspa.
    [4.2, 1.2, calm((at, _, { s }) => take('roar-hiss', 2, 1.1, { at, rate: vary(0.42), gain: 0.05 + s * 0.02, wet: 0.3, attack: 0.5, fade: 0.9, muffle: 1300 + s * 500 }))],
    // A cauda varre atrás dele, para lá e para cá.
    [5.2, 0.4, calm((at, _, { s }) => swing(at, 0.9, 0.45, 0.05 * VIGOR[s]))],
    [5.2, 3, calm((at, _, { s }) => swing(at, 1, 0.2, 0.05 * VIGOR[s]))],
    // Ergue o pé e pisa; o quadro inteiro sente.
    [ROUTINE, 14.14, calm((at, _, { s }) => stomp(at, -0.2, 0.9 - s * 0.12))],
    // Puxa o ar e ruge para o céu, com o fogo saindo e a cauda chicoteando junto; quase apagado, só tosse fumaça.
    [ROUTINE, 15, calm((at, _, { s }) => sample('roar-hiss', { at, rate: 0.4, dur: 1.25, gain: 0.12 + s * 0.02, wet: 0.35, attack: 0.9, fade: 0.1, muffle: 2400 }))],
    [ROUTINE, 16.3, calm((at, _, { s }) => {
      if (s === 3) {
        cough(at + 0.2, 0.34)
        cough(at + 1.7, 0.22)
        return
      }
      roar(at, s, 0.7, 3.2 - s * 0.5)
      jet(at + 0.15, s, 0.5 - s * 0.1, 2.2)
      ;[0.5, 1.25, 2].forEach((dt) => swing(at + dt, 1, 0.4, 0.12 * VIGOR[s]))
    })],
    // Experimenta a garra, dedo por dedo: o couro e o tendão rangem e cada nó é um baque surdo (estalo de osso, aqui, soava a
    // gatilho de arma).
    [ROUTINE, 21, calm((at) => sample('scales', { at, offset: 5.3, rate: vary(0.45), dur: 1.6, gain: 0.12, pan: 0.35, wet: 0.3, attack: 0.2, fade: 0.6, muffle: 1500 }))],
    ...[21.1, 21.3, 21.5, 21.7, 22.25].map((t): Beat => [ROUTINE, t, calm((at) => thump(at, 0.3, 0.12, 0.35, 0.3))]),
    // As bombas que o monte lança, no tempo de voo de cada uma.
    ...BOMBS.map(({ time, begin }): Beat => [time, within(time, begin), (at, _, { s }) => {
      if (s !== 3) return
      take('fire-whoosh', 3, 1, { at, rate: vary(0.45), gain: 0.07, pan: -0.7, wet: 0.4, muffle: 2200 })
      thump(at, 0.8, 0.08, -0.7, 0.4)
    }]),
    // Vira-se de lado e, lá adiante, volta: o couro range, e cada pé pousa por sua vez, primeiro o que abre o giro.
    ...[3.1, 23.4].map((t): Beat => [ROUTINE, t, calm((at) => take('growl-drake', 3, 2.7, { at, rate: 0.8, dur: 2.2, gain: 0.09, pan: -0.15, wet: 0.35, attack: 0.4, fade: 1, muffle: 1300 }))]),
    ...[[3.94, -0.2], [4.52, 0.2], [24.39, 0.2], [25.06, -0.2]].map(([t, pan]): Beat => [ROUTINE, t, calm((at, _, { s }) => stomp(at, pan, 0.4 - s * 0.06))]),
    // A asa de lá se fecha para passar por trás dele e se abre do outro lado.
    ...[3.3, 4.85, 23.5, 25.15].map((t): Beat => [ROUTINE, t, calm((at) => take('cloth-flap', 5, 0.8, { at, rate: 0.35, gain: 0.07, pan: 0.1, wet: 0.35, muffle: 1500 }))]),
    // De frente de novo, ainda se vira um pouco para o outro lado, e o peso troca de pé.
    [ROUTINE, 28.6, calm((at) => thump(at, 1.8, 0.16, 0.2, 0.3))],
  ],
  smil: [
    // As bolhas do lago: incham até a metade do laço e estouram.
    ['[data-sound=pand-bubble]', 0.5, (at, pan, { s }) => s < 4 && sample('mud-bubbles', { at, offset: Math.random() * 8, rate: vary(0.7), dur: 0.5, gain: 0.03 + 0.05 * RAGE[s], pan, wet: 0.25, fade: 0.35, muffle: 2600 })],
    // O raio na pluma, e o trovão que chega depois.
    ['[data-sound=pand-bolt]', 18 / 23, (at, pan, { s }) => s === 3 && sample('thunder-roll', { at: at + 0.35, rate: vary(0.75), dur: 4, gain: 0.12, pan, wet: 0.5, fade: 2.5, muffle: 2200 })],
  ],
  css: [
    // As brasas estalam quando se soltam da lava.
    ['dd-rise', 0.03, (at, pan, { s }) => s < 4 && crackle({ at, dur: 0.4, rate: 35, gain: 0.03 * LAVA[s], pan, wet: 0.2, from: 1800 }), 0.4],
  ],
  loose: [
    // O bando ronda sob a abóbada: asas longe, mais delas quanto mais agitado.
    [5, (at, _, { s }) => Math.random() < RAGE[s] && take('cloth-flap', 5, 0.8, { at, rate: vary(0.75), gain: 0.03 + 0.03 * RAGE[s], pan: Math.random() * 1.6 - 0.8, wet: 0.6, muffle: 1700 })],
    // O monte e o penhasco se acomodam.
    [16, (at, _, { s }) => s > 0 && s < 4 && sample('boom-rubble', { at, offset: 3.2, rate: 0.6, dur: 2.6, gain: 0.05 + 0.05 * RAGE[s], pan: -0.6, wet: 0.5, attack: 0.2, fade: 1.6, muffle: 1500 })],
  ],
  react(scene, was, event) {
    const { s } = scene
    const now = performance.now() / 1000
    if (event?.kind === 'attack') {
      busy = now + 2.6
      // Garras, fogo e vendaval se revezam, na ordem do relógio dele (demon/clock.ts).
      ATTACKS[(scene.strikes - 1) % ATTACKS.length](s)
    }
    if (event?.kind === 'hit' && s < 4) {
      // Salta para trás com as asas abertas e as garras armadas.
      busy = Math.max(busy, now + 1)
      smack(0.03, 1)
      take('stone-break', 3, 1.3, { at: 0.03, rate: 0.8, dur: 0.6, gain: 0.14, wet: 0.3 })
      roar(0.06, s, 0.45, 1)
      ;[-0.5, 0.5].forEach((pan) => take('cloth-flap', 5, 0.8, { at: 0.12, rate: vary(0.42), gain: 0.18, pan, wet: 0.35, muffle: 2500 }))
      crackle({ dur: 0.5, rate: 50, gain: 0.2 * LAVA[s] })
      duck(0.4, 0.8)
    }
    if (s <= was.s) return
    if (s < 4) {
      // O monte abre em erupção, e as portas do Pandemônio com ele.
      if (s >= 2) sample('boom-far', { at: 0.5, rate: 0.7, dur: 4, gain: 0.2 + 0.06 * s, pan: -0.6, wet: 0.45, attack: 0.05, fade: 2.6, muffle: 2400 })
      if (s === 2) sample('gate-creak', { at: 0.6, rate: 0.5, dur: 3, gain: 0.07, pan: 0.7, wet: 0.6, attack: 0.3, fade: 1.2, muffle: 1800 })
      // A lava esfria e racha.
      sample('steam', { at: 0.5, offset: 0.3, rate: 0.5, dur: 3, gain: 0.12, wet: 0.35, attack: 0.3, fade: 2.2, muffle: 3500 })
      ;[0.7, 1.2, 1.9].forEach((at) => take('ice-lake', 6, 1.5, { at, rate: vary(0.5), dur: 1, gain: 0.08, pan: Math.random() - 0.5, wet: 0.4, muffle: 2500 }))
      return
    }
    // A crosta fecha o lago e a cascata endurece: pedra contra pedra, até calar.
    ;[1.2, 2.6].forEach((at, k) => take('stone-grind', 2, 5.2, { at, rate: 0.4, dur: 3.6, gain: 0.08, pan: 0.6 - k, wet: 0.5, attack: 0.6, fade: 2, muffle: 1300 }))
    // Queda: o urro que se quebra, os joelhos em 0,95 s, o corpo em 1,65 s, uma asa em 1,55 s e a outra em 1,8 s; depois a
    // cauda se estende e a última fumaça sai.
    roar(0.03, 0, 0.6, 1.3)
    stomp(0.95, 0, 1)
    stomp(1.65, -0.15, 1.35)
    ;[[1.55, -0.6], [1.85, 0.6]].forEach(([at, pan]) => take('cloth-flap', 5, 0.8, { at, rate: 0.26, gain: 0.3, pan, wet: 0.4, muffle: 1800 }))
    take('thud', 3, 0.85, { at: 2, rate: 0.6, gain: 0.2, pan: 0.5, wet: 0.35, muffle: 1800 })
    sample('breath-dying', { at: 2.4, offset: 1.1, rate: 0.6, dur: 3.6, gain: 0.16, wet: 0.45, attack: 0.3, fade: 2, muffle: 2400 })
    sample('steam', { at: 2.2, rate: 0.5, dur: 5.5, gain: 0.16, wet: 0.4, attack: 0.6, fade: 4, muffle: 3000 })
  },
}
export default score
