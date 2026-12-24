import { noise } from '../../../battle/art'
import type { Pen } from '../brush'
import { HOLES, overhead } from '../breach'
import { glow, sheet } from '../sheet'
import type { Air } from '.'
import { ease, frac, hush, SPAN, TAU, wherever } from './drift'

/*
 * O que a luz mostra: poeira que só se vê dentro do facho da brecha, o cintilar dos cristais, a névoa rasteira; e a areia que o
 * abalo solta do teto.
 */
const SPECK = glow(32, [[0, 'rgba(240,248,232,.95)'], [0.3, 'rgba(206,226,206,.5)'], [1, 'rgba(180,206,190,0)']])
/** Largura do facho: abre para baixo e com a brecha. */
const halfAt = (y: number, wide: number) => (64 + y * 0.06) * wide

/** Cada grão desce devagar, volta ao teto e brilha quando vira a face para a luz. */
export function motes(pen: Pen, air: Air, near: boolean) {
  const { t, dist, open } = air
  if (open < 0.04) return
  const wide = Math.sqrt(open)
  const count = near ? 4 : 10
  pen.globalCompositeOperation = 'lighter'
  HOLES.forEach((beam, b) => {
    const x = overhead(beam, dist)
    if (x < -120 || x > 1320) return
    for (let i = 0; i < count; i++) {
      const seed = i * 3.7 + b * 41 + (near ? 200 : 0)
      const y = 40 + 620 * frac(noise(seed) + t * (0.008 + 0.01 * noise(seed + 1)))
      const side = 2 * noise(seed + 2) - 1
      const turning = 0.5 + 0.5 * Math.sin(t * (0.7 + 1.5 * noise(seed + 3)) + seed)
      const alpha = open * (0.15 + 0.85 * turning ** 3) * (1 - side * side * 0.8) * ease(30, 110, y) * (1 - ease(520, 660, y))
      if (alpha < 0.03) continue
      const size = (near ? 9 : 4.6) * (0.7 + 0.9 * noise(seed + 4))
      pen.globalAlpha = alpha * (near ? 0.5 : 0.9)
      pen.drawImage(SPECK, x + side * halfAt(y, wide) + 9 * Math.sin(t * 0.34 + seed) - size / 2, y - size / 2, size, size)
    }
  })
  pen.globalAlpha = 1
  pen.globalCompositeOperation = 'source-over'
}

const STAR = glow(48, [[0, 'rgba(236,255,250,1)'], [0.16, 'rgba(176,242,232,.55)'], [1, 'rgba(90,190,190,0)']])
/** Quinas que faíscam, na camada dos cristais: onde, o tamanho, o ritmo e a fase. */
const SPARKS: [x: number, y: number, size: number, pace: number, phase: number][] = [
  [1080.3, 449.6, 19, 0.83, 0], [1056.6, 528, 13, 0.61, 2.1], [1144, 498.4, 16, 0.71, 4], [1167.6, 557.6, 11, 0.93, 1.2], [1029.6, 566, 11, 0.67, 5.2], [1125, 577.6, 10, 1.07, 3.1], [1073, 484.8, 10, 0.53, 0.8], [1069, 603, 8, 1.21, 2.7],
]
export function sparks(pen: Pen, air: Air) {
  const { t, dist } = air
  const awake = 1 - 0.6 * hush(air)
  pen.globalCompositeOperation = 'lighter'
  // Como em drawBack: um grupo por trecho de chão, só à frente de onde ele partiu.
  for (let k = Math.max(0, Math.floor(dist / SPAN) - 1); 990 + k * SPAN - dist < 1200; k++) {
    for (const [x, y, size, pace, phase] of SPARKS) {
      const flash = Math.max(0, Math.sin(t * pace * 1.7 + phase)) ** 26 * awake
      if (flash < 0.03) continue
      const at = x + k * SPAN - dist
      const long = size * (0.7 + 0.5 * flash)
      pen.globalAlpha = flash
      pen.drawImage(STAR, at - size * 0.3, y - size * 0.3, size * 0.6, size * 0.6)
      pen.drawImage(STAR, at - long, y - 0.7, long * 2, 1.4)
      pen.drawImage(STAR, at - 0.6, y - long * 0.8, 1.2, long * 1.6)
    }
  }
  pen.globalAlpha = 1
  pen.globalCompositeOperation = 'source-over'
}

/** Névoa em farrapos, numa folha que emenda com ela mesma; miúda, ampliada sai difusa. */
const [BANK, TALL] = [SPAN, 150]
const vapour = (() => {
  const { image, pen } = sheet(BANK / 6, TALL / 6)
  const puff = glow(64, [[0, 'rgba(128,158,156,.34)'], [0.5, 'rgba(112,142,142,.13)'], [1, 'rgba(100,130,132,0)']])
  pen.scale(1 / 6, 1 / 6)
  for (let i = 0; i < 30; i++) {
    const [x, y, r] = [BANK * noise(i * 3 + 2), TALL * (0.3 + 0.44 * noise(i * 5)), 34 + 110 * noise(i * 7) ** 1.6]
    pen.globalAlpha = 0.35 + 0.65 * noise(i * 11)
    for (const at of [x - BANK, x, x + BANK]) pen.drawImage(puff, at - r, y - r * 0.3, r * 2, r * 0.6)
  }
  return image
})()
/** Bancos: altura, espessura, força e quanto o ar os leva além do chão que passa. */
const BANKS: { near: boolean; y: number; tall: number; alpha: number; wind: number }[] = [
  { near: false, y: 470, tall: 130, alpha: 0.42, wind: 5 }, { near: false, y: 548, tall: 120, alpha: 0.34, wind: -7 }, { near: true, y: 640, tall: 120, alpha: 0.34, wind: 9 },
]
export function mist(pen: Pen, air: Air, near: boolean) {
  for (const { y, tall, alpha, wind, ...bank } of BANKS) {
    if (bank.near !== near) continue
    // Assenta quando ele cai; o abalo a espalha.
    const low = 10 * hush(air)
    pen.globalAlpha = alpha * (0.84 + 0.16 * Math.sin(air.t * 0.23 + y)) * (1 - 0.35 * air.rumble)
    const x = -((((air.dist + air.t * wind) % BANK) + BANK) % BANK)
    for (let at = x; at < 1200; at += BANK) pen.drawImage(vapour, at, y + low, BANK, tall)
  }
  pen.globalAlpha = 1
}

/** Fio de areia: grãos numa tira que se repete de cima a baixo; quem corre é a janela por onde se vê. */
const [THREAD, LOOP] = [20, 256]
const sand = (() => {
  const { image, pen } = sheet(THREAD, LOOP * 2)
  for (let i = 0; i < 260; i++) {
    const [y, side] = [LOOP * noise(i * 3 + 1), noise(i * 5 + 2) + noise(i * 7 + 3) - 1]
    // O fio vem em golfadas, não por igual.
    const gust = 0.3 + 0.7 * Math.max(0, Math.sin((y / LOOP) * TAU * 2 + 0.8)) ** 0.7
    pen.fillStyle = `rgba(${i % 3 ? '150,144,118' : '104,102,86'},${(0.2 + 0.62 * noise(i * 11)) * gust * (1 - side * side)})`
    for (const at of [y, y + LOOP]) pen.fillRect(THREAD / 2 + side * THREAD * 0.48, at, 0.8 + 0.8 * noise(i), 1.5 + 5 * noise(i * 13))
  }
  return image
})()
/** Fendas do teto por onde ela escorre: onde, até que altura e a largura. */
const LEAKS: [x: number, reach: number, wide: number, near: boolean][] = [[262, 430, 7, false], [846, 470, 8, false], [566, 560, 10, true]]
export function trickles(pen: Pen, air: Air, near: boolean) {
  const loose = ease(0.12, 0.6, air.rumble)
  if (loose === 0) return
  for (const [x, reach, wide, front] of LEAKS) {
    if (front !== near) continue
    wherever(x, air, 1, 20, (at) => {
      // Três trechos, cada vez mais abertos e ralos: a areia se espalha na queda.
      for (let i = 0; i < 3; i++) {
        const [top, tall, open] = [(reach * i) / 3 - 4, reach / 3, wide * (0.6 + 0.9 * i)]
        pen.globalAlpha = loose * (0.9 - 0.28 * i)
        pen.drawImage(sand, 0, LOOP - ((air.t * 620 + x * 7 - i * tall) % LOOP), THREAD, Math.min(LOOP, tall), at - open / 2 + 1.4 * i * Math.sin(air.t * 5 + x), top, open, tall)
      }
    })
  }
  pen.globalAlpha = 1
}
