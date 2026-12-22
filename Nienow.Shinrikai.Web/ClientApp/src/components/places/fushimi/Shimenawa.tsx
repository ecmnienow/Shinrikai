import { add, noise, num, pt, samples, type Pt } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { axis, girth, lerp, line, poly, rand, smooth } from './branching'
import { PALETTE, SNOW, SNOW_SHADE, type Season } from './layout'

/**
 * Shimenawa do cedro: dois cordões grossos de palha de arroz torcidos para a esquerda, as borlas (shimenoko) e o shide de
 * papel dobrado. Medida pelo ângulo em volta do tronco, como a casca.
 */
const TOP = 430
const rad = (deg: number) => (deg * Math.PI) / 180
// Ponto da corda: v de -1 (em cima) a 1 (embaixo); a frente pende mais baixo que os lados.
const rope = (deg: number, v: number): Pt => {
  const y = TOP + 15 * Math.max(0, Math.cos(rad(deg))) ** 1.3
  // De perfil a corda é roliça: o contorno recua em cima e embaixo.
  return [axis(y) + (girth(y) + 2 + 5.5 * Math.sqrt(Math.max(0, 1 - v * v))) * Math.sin(rad(deg)), y + v * (9 + 3 * Math.cos(rad(deg)))]
}
const TWIST = 21
const STEP = 13
// Cada volta do cordão: nasce em cima, cruza a corda em S e some embaixo TWIST graus adiante; w abre o gomo para os lados.
const strand = (deg: number, w: number, v0 = -1, v1 = 1) => {
  const side = (d: number) => samples(8).map((t) => {
    const v = lerp(v0, v1, t)
    const p = rope(deg + TWIST * (v + 1) / 2 + d * w * Math.sin(Math.PI * (0.16 + 0.68 * ((v + 1) / 2))), v)
    return add(p, [0, v * v * v * 0.8])
  })
  return [side(-1), side(1)]
}
const TURNS = Array.from({ length: 14 }, (_, k) => -100 + k * STEP)
const lobe = (deg: number, w: number, v0?: number, v1?: number) => {
  const [a, b] = strand(deg, w, v0, v1)
  return poly([...a, ...b.reverse()])
}
const ROPE = {
  core: poly([...samples(20).map((t) => rope(-90 + t * 180, -1)), ...samples(20).map((t) => rope(90 - t * 180, 1))]),
  shadow: poly([...samples(20).map((t) => add(rope(-90 + t * 180, 0.4), [2, 0])), ...samples(20).map((t) => add(rope(90 - t * 180, 1), [3, 8]))]),
  lobes: TURNS.map((d) => lobe(d, 6.5)).join(''),
  lit: TURNS.map((d) => lobe(d, 4.6, -0.9, -0.1)).join(''),
  dim: TURNS.map((d) => lobe(d, 5.7, 0.34, 1)).join(''),
  straw: TURNS.flatMap((d) => [-0.66, -0.3, 0.08, 0.44, 0.76].map((o, j) => smooth(strand(d + o * 4.6, 0, rand(-0.98, -0.6, d + j), rand(0.4, 0.96, d + j + 9))[0]))).join(''),
  gleam: TURNS.flatMap((d) => [-0.5, 0.2].map((o) => smooth(strand(d + o * 4.4, 0, -0.84, -0.05)[0]))).join(''),
  // Fiapos: as pontas soltas da palha, mais compridas embaixo.
  wisps: Array.from({ length: 46 }, (_, k) => {
    const v = k % 3 ? 1 : -1
    const p = rope(rand(-86, 86, 8400 + k), v * 0.9)
    const tip = add(p, [rand(-5, 6, 8450 + k), v * rand(2.5, v > 0 ? 9 : 5, 8500 + k)])
    return `M${pt(p)}Q${pt([p[0] + 1.6, (p[1] + tip[1]) / 2])} ${pt(tip)}`
  }).join(''),
}

// Borla: feixe amarrado sob a corda, que abre em saia de pontas desencontradas.
const tassel = (deg: number, len: number, seed: number) => {
  const [x, y] = rope(deg, 0.8)
  const hem = Array.from({ length: 13 }, (_, k): Pt => [x + (k - 6) * 1.55, y + len * (0.9 + 0.1 * Math.cos((k - 6) / 4)) + rand(-2.6, 2.2, seed + k)])
  const straw = (k: number) => smooth([[x + (k - 6) * 0.5, y + 1], [x + (k - 6) * 0.72, y + len * 0.4], hem[k]])
  return {
    body: `M${pt([x - 3.6, y - 1])}Q${pt([x - 5, y + len * 0.4])} ${pt(hem[0])}${line(hem).replace('M', 'L')}Q${pt([x + 5, y + len * 0.4])} ${pt([x + 3.6, y - 1])}Z`,
    dim: `M${pt([x + 0.6, y - 1])}Q${pt([x + 2, y + len * 0.4])} ${pt(hem[7])}${line(hem.slice(8)).replace('M', 'L')}Q${pt([x + 5, y + len * 0.4])} ${pt([x + 3.6, y - 1])}Z`,
    dark: [1, 4, 6, 8, 9, 11].map(straw).join(''),
    light: [2, 3, 5, 7].map(straw).join(''),
    tie: `M${pt([x - 4.2, y + 5])}Q${pt([x, y + 7.4])} ${pt([x + 4.4, y + 5])}M${pt([x - 4.3, y + 7.2])}Q${pt([x, y + 9.6])} ${pt([x + 4.6, y + 7.2])}`,
  }
}
const TASSELS = [[-47, 34, 8610], [-4, 38, 8630], [38, 35, 8650]].map(([deg, len, seed]) => tassel(deg, len, seed))

// Shide: a tira dobrada em quatro abas que descem em raio; a aba sim, a aba não, vira para a sombra.
const shide = (deg: number, k: number) => {
  const [x, y] = rope(deg, 0.75)
  const flaps = [0, 1, 2, 3].map((j) => {
    const [x0, y0] = [x + [-4, 2, -3, 3][j] * k, y + (2 + j * 11) * k]
    const [w, h, skew] = [9 * k, 13.4 * k, (j % 2 ? -2.6 : 2.6) * k]
    return [[x0, y0], [x0 + w, y0 + 1.6 * k], [x0 + w + skew, y0 + h + 1.6 * k], [x0 + skew, y0 + h]] as Pt[]
  })
  return {
    sun: [flaps[0], flaps[2]].map(poly).join(''),
    shade: [flaps[1], flaps[3]].map(poly).join(''),
    fold: flaps.slice(1).map(([a, b]) => poly([a, b, add(b, [-0.6, 2.6 * k]), add(a, [0, 1.9 * k])])).join(''),
    edge: flaps.map(([a, , , d]) => line([a, d])).join(''),
    cast: flaps.map((f) => poly(f.map((p) => add(p, [4, 5])))).join(''),
    string: `M${pt([x, y - 3])}L${pt([x + 0.6 * k, y + 4 * k])}`,
  }
}
const SHIDE = [shide(-24, 1.04), shide(16, 1.04), shide(56, 0.86)]

export function Shimenawa({ s }: { s: Season }) {
  const straw = mix('#D0AC64', PALETTE.light[s], 0.12)
  return (
    <g>
      <path d={ROPE.shadow} fill="#140C10" opacity="0.5" />
      <path d={ROPE.wisps} stroke="#B08C4C" strokeWidth="0.8" />
      <path d={ROPE.core} fill="#4E3A20" />
      <path d={ROPE.lobes} fill={straw} />
      <path d={ROPE.dim} fill="#96743C" opacity="0.85" />
      <path d={ROPE.lit} fill={mix(straw, PALETTE.light[s], 0.45)} opacity="0.75" />
      <path d={ROPE.straw} stroke="#7A5C2E" strokeWidth="0.55" />
      <path d={ROPE.gleam} stroke="#FFF0C4" strokeWidth="0.6" />
      {TASSELS.map(({ body, dim, dark, light, tie }, k) => (
        <g key={k}>
          <path d={body} transform="translate(4 4)" fill="#140C10" opacity="0.4" />
          <path d={body} fill={straw} />
          <path d={dim} fill="#96743C" opacity="0.7" />
          <path d={dark} stroke="#7E6030" strokeWidth="0.7" />
          <path d={light} stroke="#F6E0A4" strokeWidth="0.7" />
          <path d={tie} stroke="#6A4C24" strokeWidth="1.5" />
        </g>
      ))}
      {SHIDE.map(({ sun, shade, fold, edge, cast, string }, k) => (
        <g key={k}>
          <path d={cast} fill="#140C10" opacity="0.38" />
          <path d={string} stroke="#E8DCC0" strokeWidth="1.2" />
          <path d={shade} fill={mix('#D3D6E2', PALETTE.light[s], 0.25)} />
          <path d={sun} fill={mix('#FFFFFF', PALETTE.light[s], 0.3)} />
          <path d={fold} fill="#8E90A8" opacity="0.5" />
          <path d={edge} stroke="#FFFFFF" strokeWidth="0.7" />
        </g>
      ))}
      {s === 3 && [SNOW_SHADE, SNOW].map((ink, k) => (
        <path key={ink} d={poly([...samples(16).map((t) => rope(-84 + t * 160, -0.62)), ...samples(16).map((t, j) => add(rope(76 - t * 160, -1), [0, -5.5 * noise(8700 + j) - 1.5]))])} transform={`translate(0 ${num(1.4 - k * 1.4)})`} fill={ink} />
      ))}
    </g>
  )
}
