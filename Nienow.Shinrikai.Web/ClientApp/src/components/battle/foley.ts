import { crackle, duck, noise, sample, take, thump, tone } from '../sound'
import type { Scene } from './score'

// Gestos que várias partituras (scores/) usam. at: segundos a partir de agora; pan: -1 (esquerda) a 1; size: 0 a 1, ou mais.

/** Ainda é a isca: o primeiro oitavo da vida, antes de a criatura se revelar (LURE, nos desenhos). */
export const lured = ({ hp, max }: Scene) => hp > max * 0.875
export const awake = (scene: Scene) => !lured(scene) && scene.s < 4

/** Uma variação de até k para cada lado de v: nenhum som repetido sai igual. */
export const vary = (v: number, k = 0.08) => v * (1 + (Math.random() * 2 - 1) * k)

/** Massa: o grave abafado de algo de toneladas se mexendo por dur segundos. Vai por baixo das gravações, que são de porte humano. */
export const mass = (at: number, dur: number, size: number, pan = 0) =>
  noise({ at, color: 'brown', filter: 'lowpass', from: 140, q: 1.2, dur, attack: Math.min(0.15, dur / 3), hold: dur / 3, gain: 0.35 * size, pan, wet: 0.35 })

/** Garra, arma ou cauda cortando o ar; quanto maior, mais grave e mais longo. */
export function swing(at: number, size = 0.5, pan = 0, gain = 0.2) {
  take('swoosh', 2, 0.45, { at, rate: vary(1.1 - size * 0.55), gain, pan, wet: 0.2 })
  noise({ at, color: 'pink', filter: 'bandpass', from: 300, to: 900 - size * 300, q: 0.9, dur: 0.25 + size * 0.2, attack: 0.08, gain: gain * 0.9, pan, wet: 0.2 })
}

/** Corpo caindo no chão: o baque, o peso que treme o quadro e o quique. */
export function fall(at: number, size = 1, pan = 0) {
  take('thud', 3, 0.85, { at, rate: vary(1 - size * 0.35), gain: 0.35 * size, pan, wet: 0.25, muffle: 2600 })
  thump(at, size * 1.6, 0.55 * size, pan, 0.3)
  tone({ at, from: 46, to: 32, dur: 0.6, gain: 0.18 * size, pan, filter: ['lowpass', 110] })
  duck(0.35 * size, 0.8, at)
}

/** Golpe que acerta na carne: o tapa seco e o corpo por baixo. */
export function smack(at: number, size = 0.6, pan = 0) {
  take('thud', 3, 0.85, { at, rate: vary(1.7 - size * 0.7), gain: 0.4 * size, pan, wet: 0.15, dur: 0.35 })
  noise({ at, color: 'pink', filter: 'bandpass', from: 1500, to: 500, q: 0.7, dur: 0.09, gain: 0.35 * size, pan, wet: 0.15 })
  thump(at, 0.4, 0.4 * size, pan)
}

/** Raio que cai (far 0, estala na cara; 1, só o rolar ao longe), com o resto da tempestade calando um instante. */
export function lightning(at: number, far = 0, pan = 0) {
  if (far < 0.7) {
    // O ar rasga no instante do clarão, junto com o estrondo.
    crackle({ at, dur: 0.2, rate: 150, gain: 0.6 * (1 - far), pan, wet: 0.2, from: 4500 })
    take('thunder-crack', 2, 6.3, { at, rate: vary(0.95), gain: 0.75 * (1 - far * 0.6), pan, wet: 0.25, muffle: 15000 * (1.05 - far), fade: 2 })
    thump(at, 2.5, 0.6 * (1 - far), pan, 0.3)
    duck(0.6 * (1 - far), 2, at)
  } else sample('thunder-roll', { at, rate: vary(0.85), gain: 0.16, pan, wet: 0.4, attack: 0.4, fade: 3, muffle: 1500 })
}
