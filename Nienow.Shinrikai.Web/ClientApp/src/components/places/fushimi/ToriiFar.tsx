import { noise, num, shade } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { airy, PALETTE, px, SNOW, SNOW_SHADE, type Season } from './layout'
import { at, beams, bow, CLIMB, cut, drum, FAR_STEPS, front, HALF, line, paint, samples, skin, snowOn, under, type Frame, type Gate } from './Trail'

/**
 * A subida em S pelo monte: portais inteiros, um a um, com a luz que muda conforme a trilha gira para o sol ou para longe
 * dele, e os degraus de pedra à vista nas clareiras. O da frente encobre o pé do que vem atrás, que por isso escurece
 * para baixo.
 */
export const haze = (z: number) => Math.min(0.42, Math.max(0, (z - 26) / 190))
// Trilha que vira para a direita mostra a frente dos portais ao sol da esquerda.
const facing = (g: Frame) => Math.max(-1, Math.min(1, g.fwd[0] * 1.6))

const FAR = CLIMB.map((g) => {
  const { nuki, shimaki, kasagi, roof } = beams(g)
  const pair = [skin(g, -1), skin(g, 1)]
  const next = CLIMB[g.k - CLIMB[0].k + 1]
  const dense = next !== undefined && g.gap < 3.2
  const wall = (a: number, h0: number, h1: number, to: Gate) => poly([at(g, a, h0), at(to, a, h0), at(to, a, h1), at(g, a, h1)])
  const cap = { ...roof, h1: roof.h1 + (g.c[2] > 48 ? 0.08 : 0.02) }
  // Sombra que se acumula entre a capa deste portal e a face do que vem atrás.
  const ridgeOf = (up: number) => samples(8, -1.35, 1.35).map((a) => at(g, a, cap.h1 + bow(a) + up, -cap.d))
  return {
    g,
    between: poly([...ridgeOf(0), ...samples(4, 1.35, -1.35).map((a) => at(g, a, cap.h1 + bow(a) + 0.055 * (a + 1.35), -cap.d))]),
    capFace: front(g, cap, -cap.half, cap.half, 0.45, 1),
    posts: pair.map((f) => drum(f, 0, shimaki.h0, 0, 1, 3)).join(''),
    lit: pair.map((f) => drum(f, 0.5, shimaki.h0, 0.08, 0.4, 1)).join(''),
    dark: pair.map((f) => drum(f, 0, shimaki.h0, 0.64, 1, 1)).join(''),
    foot: pair.map((_, i) => drum(skin(g, i * 2 - 1, g.r + 0.02), -0.05, 0.5, 0, 1, 3)).join(''),
    beam: front(g, nuki) + front(g, kasagi) + poly([at(g, -0.09, nuki.h1), at(g, 0.09, nuki.h1), at(g, 0.09, shimaki.h0), at(g, -0.09, shimaki.h0)]),
    shimaki: front(g, shimaki),
    crest: front(g, nuki, -nuki.half, nuki.half, 0.66, 1) + front(g, kasagi, -kasagi.half, kasagi.half, 0.6, 1),
    under: under(g, nuki) + under(g, shimaki) + under(g, roof),
    cast: pair.map((f) => poly([f(0, nuki.h0), f(1, nuki.h0), f(1, nuki.h0 - 0.36), f(0, nuki.h0 - 0.16)]) + poly([f(0, shimaki.h0), f(1, shimaki.h0), f(1, shimaki.h0 - 0.2), f(0, shimaki.h0 - 0.12)])).join(''),
    ends: cut(g, nuki) + cut(g, shimaki) + cut(g, kasagi),
    roof: front(g, cap) + cut(g, cap),
    roofLit: line(samples(8, -cap.half, cap.half).map((a) => at(g, a * 1.02, cap.h1 + bow(a), -cap.d))),
    snow: snowOn(g, cap, g.c[2] < 50 ? 0.085 : 0.16, 5900 + g.k * 20),
    snowNuki: snowOn(g, nuki, 0.09, 6100 + g.k * 20),
    // Penumbra entre dois portais vizinhos: as duas paredes e o teto, que fecham o túnel visto de fora.
    gloom: dense ? wall(-HALF, 0.1, 3.4, next) + wall(HALF, 0.1, 3.4, next) + poly([at(g, -HALF, 3.5), at(g, HALF, 3.5), at(next, HALF, 3.5), at(next, -HALF, 3.5)]) : '',
    path: FAR_STEPS.filter((f) => f.u >= g.u && next && f.u < next.u),
  }
})

const treads = (list: Frame[], from: number, to: number, h: number) => list.map((f) => poly([at(f, from, h), at(f, to, h), at(f, to, h + 0.2), at(f, from, h + 0.2)])).join('')

export function FarGate({ s, i }: { s: Season; i: number }) {
  const p = FAR[i]
  const z = p.g.c[2]
  // No trecho cerrado do pé, o portal da frente esconde a base do seguinte.
  const open = z > 44
  const far = haze(z)
  const turn = facing(p.g)
  const tone = (color: string, k = 1) => airy(shade(color, k * (0.97 + turn * 0.13)), s, far)
  const red = paint(p.g, s)
  const lit = mix(PALETTE.vermilionLight[s], PALETTE.light[s], 0.14)
  return (
    <g>
      {z < 50 && <path d={p.between} fill="#2B0C16" opacity="0.42" />}
      {p.path.length > 0 && z > 48 && (
        <>
          <path d={poly([...p.path.map((f) => at(f, -1.3, 0)), ...[...p.path].reverse().map((f) => at(f, 1.3, 0))])} fill={tone(PALETTE.stoneDark[s], 0.8)} />
          <path d={treads(p.path, -1.2, 1.2, -0.02)} fill={tone(s === 3 ? SNOW_SHADE : PALETTE.stone[s], s === 3 ? 1 : 0.86)} />
          <path d={p.path.map((f) => seg(at(f, -1.2, 0.19), at(f, 0.7, 0.19))).join('')} stroke={tone(s === 3 ? SNOW : PALETTE.stoneLight[s])} strokeWidth={num(px(z) * 0.05)} />
        </>
      )}
      {p.gloom && <path d={p.gloom} fill={airy(mix(PALETTE.vermilionDark[s], '#2B0C16', 0.5), s, far)} opacity="0.85" />}
      {z < 74 && <path d={p.under} fill={tone(PALETTE.vermilionDark[s], 0.6)} />}
      <path d={p.posts} fill={tone(red, 0.95)} />
      <path d={p.dark} fill={tone(mix(red, PALETTE.vermilionDark[s], 0.7), 0.9)} />
      <path d={p.lit} fill={tone(lit)} opacity={num(0.55 + turn * 0.3)} />
      {open && z < 74 && <path d={p.cast} fill={tone(PALETTE.vermilionDark[s], 0.7)} opacity="0.7" />}
      {open && <path d={p.foot} fill={tone(PALETTE.black[s], 1.1)} />}
      <path d={p.beam} fill={tone(red)} />
      <path d={p.shimaki} fill={tone(mix(red, PALETTE.vermilionDark[s], 0.45))} />
      <path d={p.crest} fill={tone(lit)} opacity={num(0.6 + turn * 0.25)} />
      {z < 60 && <path d={p.ends} fill={tone(mix(red, lit, 0.4))} />}
      <path d={p.roof} fill={tone(PALETTE.black[s], 1.15)} />
      {z < 50 && <path d={p.capFace} fill={airy(mix(PALETTE.black[s], PALETTE.air[s], 0.24), s, far)} />}
      {z < 74 && <path d={p.roofLit} fill="none" stroke={airy(mix(PALETTE.black[s], PALETTE.air[s], 0.5), s, far)} strokeWidth={num(px(z) * 0.03)} />}
      {s === 3 && <path d={p.snow + p.snowNuki} fill={airy(SNOW, s, far * 0.5)} stroke={tone(SNOW_SHADE, 0.8)} strokeWidth="0.6" />}
    </g>
  )
}
export const FAR_COUNT = FAR.length

// Altura com que a mata encobre a base dos portais: cada trecho tem o seu, para a trilha sumir e reaparecer.
export const veiled = (g: Gate) => noise(Math.floor(g.k / 3) + 700)
