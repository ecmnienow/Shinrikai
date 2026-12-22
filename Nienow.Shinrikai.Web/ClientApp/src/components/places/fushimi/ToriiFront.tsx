import { noise, num, pt, shade, blob, useDef, type Pt } from '../../battle/art'
import { lerp, mix, poly, seg } from '../fluelen/draw'
import { on, PALETTE, SNOW, SNOW_SHADE, speck, type Season } from './layout'
import { at, beams, bow, cut, drum, front, GATES, lean, line, paint, samples, sink, skin, snowOn, times, under, type Beam, type Sink } from './Trail'

/**
 * O portal da frente, de perto: dois pilares roliços de cedro pintados de vermelhão, a nuki que os atravessa travada por
 * cunhas (kusabi), o gakuzuka no meio, e a shimaki e o kasagi de pontas levantadas com a capa preta. No pé, a manga
 * preta (nemaki) cintada sobre a pedra em casco de tartaruga (kamebara).
 */
const G = GATES[0]
const SIDES = [-1, 1]
const { nuki, shimaki, kasagi, roof } = beams(G)
const HEAD = shimaki.h0 + 0.03
const NEMAKI = 0.52
const BASE = 0.1

/** Lasca de tinta: contorno anguloso e alongado, de rx por ry px. */
const flake = ([x, y]: Pt, rx: number, ry: number, seed: number) =>
  poly(samples(6, 0, 5.4).map((a, i): Pt => [x + Math.cos(a) * rx * (0.45 + noise(seed + i) * 0.75), y + Math.sin(a) * ry * (0.45 + noise(seed + i + 9) * 0.75)]))

// Superfícies dos dois pilares, em coordenadas de pele (t ao redor, h em metros).
function posts() {
  const to = sink()
  SIDES.forEach((side) => {
    const q = 100 + side * 50
    const f = skin(G, side)
    const drift = (t: number, h0: number, h1: number, seed: number, wild = 0.03) =>
      line(samples(Math.max(3, Math.round((h1 - h0) * 5))).map((u, i) => f(t + (noise(seed + i) - 0.5) * wild, h0 + (h1 - h0) * u)))
    to.put(`body${side}`, drum(f, 0.3, HEAD, 0, 1, 12))
    // Veio do cedro por baixo da tinta: riscos ao comprido, que se apertam nos limbos.
    times(64, (i) => {
      const s = q + i * 5
      const h0 = NEMAKI + noise(s) * (HEAD - NEMAKI - 0.3)
      to.put(i % 5 < 3 ? 'grainDark' : 'grainLight', drift(0.03 + noise(s + 1) * 0.94, h0, Math.min(HEAD, h0 + 0.3 + noise(s + 2) ** 2 * 1.6), s, 0.012))
    })
    // Rachas de secagem: fendas em fuso, com a beira direita acesa.
    times(7, (i) => {
      const s = q + 700 + i * 11
      const [t, h0, len] = [0.2 + noise(s) * 0.62, 0.7 + noise(s + 1) * 2, 0.25 + noise(s + 2) * 0.75]
      const spine = samples(6).map((u, j): Pt => [t + (noise(s + 3 + j) - 0.5) * 0.03, Math.min(HEAD, h0 + len * u)])
      const wide = (j: number) => 0.009 * Math.sin((Math.PI * j) / 6)
      to.put('crack', poly([...spine.map(([u, h], j) => f(u - wide(j), h)), ...spine.map(([u, h], j) => f(u + wide(j), h)).reverse()]))
      to.put('crackLit', line(spine.map(([u, h], j) => f(u + wide(j) + 0.018, h))))
    })
    // Sol e chuva comem a tinta: manchas esmaecidas, alongadas pelo veio.
    times(20, (i) => {
      const s = q + 900 + i * 7
      const [cx, cy] = f(0.08 + noise(s) * 0.7, 0.65 + noise(s + 1) ** 1.4 * 2.7)
      to.put('faded', blob([cx, cy], 1.4 + noise(s + 2) * 3.4, 12 + noise(s + 3) * 34, s, 0.6))
    })
    // Tinta lascada, sobretudo acima da manga, onde a água respinga: a madeira cinzenta e a beira erguida da casca.
    times(30, (i) => {
      const s = q + 1200 + i * 7
      const h = NEMAKI + 0.05 + noise(s) ** 2.6 * 2.6
      const c = f(0.08 + noise(s + 1) * 0.84, h)
      const [rx, ry] = [0.6 + noise(s + 2) * (h < 1 ? 1.5 : 0.7), 2 + noise(s + 3) * (h < 1 ? 6 : 3)]
      to.put('chip', flake(c, rx, ry, s))
      to.put('chipLip', flake([c[0] - 0.5, c[1] - 0.4], rx, ry, s))
      to.put('chipGrain', seg([c[0], c[1] - ry * 0.6], [c[0] + 0.2, c[1] + ry * 0.6]))
    })
    // Demão refeita no terço de baixo do pilar da esquerda e no meio do da direita, com a marca do pincel na borda.
    const [r0, r1] = side < 0 ? [NEMAKI, 1.32] : [1.5, 2.45]
    const brush = (h: number, dir: number) => samples(12).map((t, i) => f(t, h + dir * noise(q + 60 + i + h) * 0.07))
    to.put('redone', poly([...brush(r1, 1), ...brush(r0, -1).reverse()]))
    // Umidade que sobe do chão: escorrido escuro de borda irregular e o limo que se prende nele.
    const wet = (top: number, seed: number) => poly([...samples(10).map((t, i) => f(t, NEMAKI + top * (0.72 + 0.26 * Math.sin(t * 7 + seed) + noise(seed + i) * 0.14))), f(1, NEMAKI), f(0, NEMAKI)])
    to.put('damp', wet(0.52, q + 20))
    to.put('dampDeep', wet(0.2, q + 40))
    times(26, (i) => to.put('algae', speck(f(0.05 + noise(q + 80 + i) * 0.9, NEMAKI + noise(q + 81 + i * 3) ** 2 * 0.5))))
    // Riscos da água que escorre da nuki.
    times(9, (i) => to.put('drip', drift(0.12 + noise(q + 400 + i) * 0.76, nuki.h0 - 0.12 - noise(q + 410 + i) * 0.9, nuki.h0, q + 420 + i, 0.008)))
    // Cera de luz: fita acesa, partida pelo relevo da madeira.
    times(15, (i) => {
      const s = q + 500 + i * 3
      const h = 0.6 + (i / 15) * (HEAD - 0.75)
      to.put('wax', blob(f(0.27 + (noise(s) - 0.5) * 0.03, h + 0.1), 1.1 + noise(s + 1) * 0.9, 9 + noise(s + 2) * 9, s, 0.4))
    })
    // Sombras projetadas: o beiral no alto do pilar e a nuki logo abaixo dela, dobrando pela curva e escapando à direita.
    const cast = (h: number, d0: number, d1: number) => poly([...samples(8).map((t) => f(t, h)), ...samples(8, 1, 0).map((t) => f(t, h - d0 - (d1 - d0) * t - 0.05 * Math.sin(Math.PI * t)))])
    to.put('cast', cast(HEAD, 0.1, 0.25))
    to.put('castSoft', cast(HEAD, 0.16, 0.36))
    // Encaixe da nuki no pilar: o rasgo escuro dos dois lados.
    ;[0, 1].forEach((t) => to.put('socket', poly([f(t, nuki.h1 + 0.03), f(t, nuki.h0 - 0.02), f(t + (t ? -0.07 : 0.07), nuki.h0), f(t + (t ? -0.07 : 0.07), nuki.h1 + 0.02)])))
  })
  return to
}

// Manga preta do pé e a pedra que a recebe.
function feet() {
  const to = sink()
  SIDES.forEach((side) => {
    const q = 2300 + side * 40
    const f = skin(G, side, G.r + 0.022)
    const stone = skin(G, side, 0.36)
    const cap = skin(G, side, 0.2)
    // Casco de tartaruga: do pé largo ao topo, em quarto de círculo.
    const dome = (v: number) => (t: number) => skin(G, side, 0.2 + 0.17 * Math.cos((v * Math.PI) / 2))(t, 0.15 * Math.sin((v * Math.PI) / 2))
    to.put('contact', drum(skin(G, side, 0.45), -0.02, 0.02, 0, 1, 12))
    to.put(`stone${side}`, poly([...samples(14).map(dome(0)), ...samples(6).map((v) => dome(v)(1)), ...samples(8, 1, 0).map(dome(1)), ...samples(6, 1, 0).map((v) => dome(v)(0))]))
    to.put('stoneTop', poly([...samples(12, 0, 0.6).map((t) => cap(t, BASE + 0.05)), ...samples(12, 0.6, 0).map(dome(0.45))]))
    times(30, (i) => to.put(i % 3 ? 'pit' : 'pitLit', speck(stone(0.06 + noise(q + i) * 0.88, noise(q + i * 3 + 1) * 0.09))))
    times(7, (i) => to.put('lichen', blob(stone(0.05 + noise(q + 100 + i) * 0.85, noise(q + 110 + i) * 0.07), 1.6 + noise(q + 120 + i) * 3.4, 1 + noise(q + 130 + i), q + i, 0.7)))
    to.put('stoneCrack', line([stone(0.62, 0.09), stone(0.6, 0.05), stone(0.64, 0.02), stone(0.63, 0)]))
    to.put(`sleeve${side}`, drum(f, BASE - 0.02, NEMAKI, 0, 1, 12))
    to.put('sleeveTop', line(samples(12).map((t) => f(t, NEMAKI))))
    // Ripas da manga: juntas a prumo, com a aresta de cada ripa acesa do lado do sol.
    samples(9, 0.06, 0.94).forEach((t, i) => {
      to.put('stave', seg(f(t, BASE + 0.03), f(t, NEMAKI - 0.01)))
      if (i < 6) to.put('staveLit', seg(f(t + 0.02, BASE + 0.04 + noise(q + i) * 0.05), f(t + 0.02, NEMAKI - 0.02 - noise(q + i + 9) * 0.06)))
    })
    // Cintas de cobre, com cravos.
    ;[0.18, 0.43].forEach((h) => {
      to.put('strap', drum(skin(G, side, G.r + 0.03), h, h + 0.05, 0, 1, 12))
      to.put('strapLit', line(samples(8, 0.03, 0.62).map((t) => skin(G, side, G.r + 0.03)(t, h + 0.045))))
      to.put('strapShade', line(samples(8).map((t) => f(t, h - 0.012))))
      samples(5, 0.12, 0.88).forEach((t) => to.put('stud', speck(skin(G, side, G.r + 0.035)(t, h + 0.024))))
    })
    times(22, (i) => to.put('mud', speck(f(0.04 + noise(q + 200 + i) * 0.92, BASE + 0.03 + noise(q + 230 + i) ** 2 * 0.2))))
    times(8, (i) => to.put('scuff', blob(f(0.1 + noise(q + 260 + i) * 0.7, 0.24 + noise(q + 270 + i) * 0.2), 0.5 + noise(q + 280 + i), 1.4 + noise(q + 290 + i) * 3, q + i, 0.8)))
  })
  return to
}

// Veio, emendas, lascas e escorridos ao longo de uma travessa.
function plank(to: Sink, b: Beam, seed: number, lines: number) {
  const p = (a: number, v: number) => at(G, a, b.h0 + (b.h1 - b.h0) * v + bow(a) * b.curve, -b.d)
  times(lines, (i) => {
    const s = seed + i * 5
    const [a0, v, len] = [(noise(s) * 2 - 1) * b.half * 0.98, 0.08 + noise(s + 1) * 0.84, 0.2 + noise(s + 2) ** 2 * 1.5]
    to.put(i % 5 < 3 ? 'grainDark' : 'grainLight', line(samples(5).map((u, j) => p(Math.min(b.half * 0.99, a0 + len * u), v + (noise(s + 3 + j) - 0.5) * 0.05))))
  })
  times(Math.round(lines / 4), (i) => {
    const s = seed + 600 + i * 7
    const c = p((noise(s) * 2 - 1) * b.half * 0.97, noise(s + 1) < 0.6 ? 0.06 : 0.9)
    const [rx, ry] = [2 + noise(s + 2) * 6, 0.5 + noise(s + 3) * 0.8]
    to.put('chip', flake(c, rx, ry, s))
    to.put('chipLip', flake([c[0] - 0.3, c[1] - 0.5], rx, ry, s))
  })
  times(Math.round(lines / 6), (i) => {
    const s = seed + 800 + i * 7
    to.put('faded', blob(p((noise(s) * 2 - 1) * b.half * 0.9, 0.3 + noise(s + 1) * 0.5), 12 + noise(s + 2) * 34, 1.6 + noise(s + 3) * 3, s, 0.6))
  })
  return p
}
function lintels() {
  const to = sink()
  const n = plank(to, nuki, 3000, 46)
  const sh = plank(to, shimaki, 3600, 40)
  const ka = plank(to, kasagi, 4200, 40)
  // Emenda em degrau (kanawa) do kasagi e a da shimaki, desencontradas.
  to.put('joint', line([ka(-0.52, 0), ka(-0.52, 0.5), ka(-0.3, 0.5), ka(-0.3, 1)]), line([sh(0.62, 0), sh(0.62, 0.5), sh(0.84, 0.5), sh(0.84, 1)]))
  to.put('peg', speck(ka(-0.41, 0.5)), speck(sh(0.73, 0.5)), ...[-1.18, -1.72, 1.18].map((a) => speck(n(a, 0.5))))
  // Sombra do kasagi na shimaki e a que o beiral deita na nuki, com a dos pilares à direita de cada um.
  to.put('cast', front(G, shimaki, undefined, undefined, 0.52, 1))
  to.put('castSoft', front(G, shimaki, undefined, undefined, 0.3, 1), front(G, kasagi, undefined, undefined, 0.78, 1))
  SIDES.forEach((side) => {
    const a = side * 1.38 + G.r
    to.put('cast', poly([n(a - 0.04, 1), n(a + 0.1, 1), n(a + 0.16, 0), n(a - 0.04, 0)]))
    to.put('castSoft', poly([n(a - 0.04, 1), n(a + 0.16, 1), n(a + 0.24, 0), n(a - 0.04, 0)]))
  })
  // Água que escorre da capa preta.
  times(34, (i) => {
    const s = 4700 + i * 3
    const a = (noise(s) * 2 - 1) * 2
    to.put('drip', seg(ka(a, 0.98), ka(a, 0.98 - noise(s + 1) * 0.8)))
    if (i % 2) to.put('drip', seg(sh(a * 0.96, 0.5), sh(a * 0.96, noise(s + 2) * 0.4)))
  })
  // Capa: chapas pretas emendadas, com o pingadeiro e os pregos.
  const cap = (a: number, v: number) => at(G, a * (1 + 0.02 * v), roof.h0 + (roof.h1 - roof.h0) * v + bow(a), -roof.d)
  samples(9, -1.86, 1.86).forEach((a, i) => {
    to.put('seam', seg(cap(a, 0.02), cap(a, 1)))
    to.put('seamLit', seg(cap(a + 0.012, 0.05), cap(a + 0.012, 0.98)))
    ;[0.05, 0.16, 0.27, 0.37].forEach((da) => to.put('nail', speck(cap(a + da, 0.22 + noise(i) * 0.04))))
    to.put('sheen', poly([cap(a + 0.04, 0.6), cap(a + 0.2 + noise(i + 7) * 0.16, 0.62), cap(a + 0.18 + noise(i + 8) * 0.14, 0.82), cap(a + 0.05, 0.84)]))
  })
  to.put('capLit', line(samples(16, -roof.half, roof.half).map((a) => cap(a, 0.97))))
  to.put('capDrip', line(samples(16, -roof.half, roof.half).map((a) => cap(a, 0.04))))
  return to
}

// Gakuzuka (o montante do meio, onde iria a tabuleta) e as cunhas batidas por cima da nuki, rentes aos pilares.
const box = (a0: number, a1: number, h0: number, h1: number, d: number) => poly([at(G, a0, h0, d), at(G, a1, h0, d), at(G, a1, h1, d), at(G, a0, h1, d)])
const WEDGES = SIDES.flatMap((side) => [-1, 1].map((dir) => {
  const a = lean(G, side, nuki.h1) + dir * (G.r - 0.01)
  return { a, tip: a + dir * 0.17, dir }
}))
const wedge = (part: 'front' | 'top' | 'shade') => WEDGES.map(({ a, tip }) => {
  const p = (x: number, h: number, d: number) => at(G, x, nuki.h1 + h, d)
  if (part === 'front') return poly([p(a, -0.01, -0.09), p(tip, -0.01, -0.09), p(tip, 0.035, -0.09), p(a, 0.075, -0.09)])
  if (part === 'top') return line([p(a, 0.075, -0.09), p(tip, 0.035, -0.09)])
  return poly([p(a, -0.01, -0.07), p(tip + 0.05, -0.01, -0.07), p(tip + 0.06, -0.05, -0.07), p(a, -0.06, -0.07)])
}).join('')

const POSTS = posts()
const FEET = feet()
const LINTELS = lintels()

/** Gradiente atravessado no pilar e perpendicular ao eixo dele, para o volume acompanhar a inclinação. */
const across = (side: number) => {
  const f = skin(G, side)
  const [p0, p1, foot, head] = [f(0, 2), f(1, 2), f(0.5, 0.2), f(0.5, 3.4)]
  const [vx, vy] = [head[0] - foot[0], head[1] - foot[1]]
  const w = ((p1[0] - p0[0]) * -vy) / (vx * vx + vy * vy)
  return { x1: num(p0[0]), y1: num(p0[1]), x2: num(p0[0] - vy * w), y2: num(p0[1] + vx * w) }
}
const vertical = (b: Beam) => ({ x1: 0, y1: num(at(G, 0, b.h1 + 0.02, -b.d)[1]), x2: 0, y2: num(at(G, 0, b.h0, -b.d)[1]) })

export function FrontGate({ s }: { s: Season }) {
  const def = useDef()
  const red = paint(G, s)
  const lit = PALETTE.vermilionLight[s]
  const deep = PALETTE.vermilionDark[s]
  const black = PALETTE.black[s]
  const wood = ['#8E7866', '#84705C', '#94785C', '#7E7470'][s]
  const sun = [0.85, 1, 0.95, 0.6][s]
  const cylinder: [number, string][] = [
    [0, shade(red, 0.74)], [0.07, shade(red, 0.92)], [0.2, mix(red, lit, 0.62 * sun)], [0.29, mix(red, lit, 0.85 * sun)], [0.42, mix(red, lit, 0.25)],
    [0.58, shade(red, 0.9)], [0.74, shade(red, 0.68)], [0.88, mix(shade(red, 0.5), deep, 0.4)], [0.96, mix(shade(red, 0.52), deep, 0.3)], [1, shade(red, 0.66)],
  ]
  const ink: [number, string][] = [[0, shade(black, 0.8)], [0.24, shade(black, 2.1)], [0.34, shade(black, 1.7)], [0.62, black], [0.9, shade(black, 0.55)], [1, shade(black, 0.95)]]
  const rock: [number, string][] = [[0, PALETTE.stone[s]], [0.3, PALETTE.stoneLight[s]], [0.62, PALETTE.stone[s]], [1, PALETTE.stoneDark[s]]]
  const stops = (list: [number, string][]) => list.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)
  return (
    <g strokeLinecap="round" fill="none">
      <defs>
        {SIDES.map((side) => (
          <g key={side}>
            <linearGradient id={def.id(`fi-torii-post${side}`)} gradientUnits="userSpaceOnUse" {...across(side)}>{stops(cylinder)}</linearGradient>
            <linearGradient id={def.id(`fi-torii-ink${side}`)} gradientUnits="userSpaceOnUse" {...across(side)}>{stops(ink)}</linearGradient>
          </g>
        ))}
        <linearGradient id={def.id('fi-torii-rock')}>{stops(rock)}</linearGradient>
        {([['nuki', nuki], ['shimaki', shimaki], ['kasagi', kasagi]] as [string, Beam][]).map(([name, b]) => (
          <linearGradient key={name} id={def.id(`fi-torii-${name}`)} gradientUnits="userSpaceOnUse" {...vertical(b)}>
            {stops([[0, mix(red, lit, 0.62 * sun)], [0.16, mix(red, lit, 0.3)], [0.55, shade(red, 0.96)], [1, shade(red, 0.76)]])}
          </linearGradient>
        ))}
        {/* O sol entra pela esquerda: a ponta direita das travessas esfria. */}
        <linearGradient id={def.id('fi-torii-side')}>
          <stop offset="0" stopColor={PALETTE.light[s]} stopOpacity={0.2 * sun} />
          <stop offset="0.4" stopColor={PALETTE.light[s]} stopOpacity="0" />
          <stop offset="0.6" stopColor={deep} stopOpacity="0" />
          <stop offset="1" stopColor={deep} stopOpacity="0.4" />
        </linearGradient>
      </defs>

      {/* Travessas: as faces de baixo e as pontas cortadas primeiro, depois as frentes. */}
      <path d={under(G, nuki)} fill={shade(deep, 0.62)} />
      <path d={front(G, nuki)} fill={def.url('fi-torii-nuki')} />
      <path d={cut(G, nuki)} fill={shade(red, 0.84)} />
      <path d={under(G, shimaki)} fill={shade(deep, 0.6)} />
      <path d={under(G, kasagi)} fill={shade(deep, 0.5)} />
      <path d={box(-0.085, 0.085, nuki.h1, HEAD + 0.02, -0.08)} fill={shade(red, 0.9)} />
      <path d={box(-0.085, -0.05, nuki.h1, HEAD + 0.02, -0.08)} fill={mix(red, lit, 0.5 * sun)} />
      <path d={box(0.045, 0.085, nuki.h1, HEAD + 0.02, -0.08)} fill={mix(red, deep, 0.6)} />
      <path d={box(-0.085, 0.085, HEAD - 0.13, HEAD + 0.02, -0.08) + box(0.085, 0.2, nuki.h1 - 0.05, nuki.h1 + 0.004, -0.07)} fill={deep} opacity="0.6" />
      <path d={samples(5, -0.06, 0.06).map((a, i) => seg(at(G, a, nuki.h1 + 0.02 + noise(i) * 0.1, -0.08), at(G, a, HEAD - noise(i + 4) * 0.1, -0.08))).join('')} stroke={deep} strokeWidth="0.6" opacity="0.5" />
      <path d={seg(at(G, -0.085, nuki.h1, -0.085), at(G, 0.085, nuki.h1, -0.085))} stroke={shade(deep, 0.6)} strokeWidth="1.4" />
      <path d={front(G, shimaki)} fill={def.url('fi-torii-shimaki')} />
      <path d={front(G, kasagi)} fill={def.url('fi-torii-kasagi')} />
      <path d={cut(G, shimaki) + cut(G, kasagi)} fill={shade(red, 0.8)} />

      <path d={LINTELS.d('faded')} fill={mix(red, '#F2A880', 0.6)} opacity="0.22" />
      <path d={LINTELS.d('grainDark')} stroke={deep} strokeWidth="0.6" opacity="0.4" />
      <path d={LINTELS.d('grainLight')} stroke={lit} strokeWidth="0.6" opacity="0.5" />
      <path d={LINTELS.d('drip')} stroke={shade(deep, 0.6)} strokeWidth="1" opacity="0.28" />
      <path d={LINTELS.d('chipLip')} fill={mix(red, PALETTE.light[s], 0.4)} opacity="0.7" />
      <path d={LINTELS.d('chip')} fill={shade(wood, 0.8)} />
      <path d={LINTELS.d('castSoft')} fill={deep} opacity="0.34" />
      <path d={LINTELS.d('cast')} fill={deep} opacity="0.5" />
      <path d={LINTELS.d('joint')} stroke={shade(deep, 0.6)} strokeWidth="1" strokeLinecap="butt" />
      <path d={LINTELS.d('peg')} stroke={shade(deep, 0.6)} strokeWidth="3" />
      <path d={front(G, nuki) + front(G, shimaki) + front(G, kasagi)} fill={def.url('fi-torii-side')} />
      <path d={[nuki, kasagi].map((b) => line(samples(12, -b.half, b.half).map((a) => at(G, a, b.h1 + bow(a) * b.curve - 0.008, -b.d)))).join('')} stroke={mix(lit, PALETTE.light[s], 0.4)} strokeWidth="1" opacity={0.55 * sun} />

      <path d={under(G, roof)} fill={shade(black, 0.5)} />
      <path d={front(G, roof)} fill={black} />
      <path d={cut(G, roof)} fill={shade(black, 1.5)} />
      <path d={LINTELS.d('sheen')} fill={mix(black, PALETTE.air[s], 0.3)} opacity="0.55" />
      <path d={LINTELS.d('seam')} stroke={shade(black, 0.4)} strokeWidth="1.1" />
      <path d={LINTELS.d('seamLit')} stroke={mix(black, PALETTE.air[s], 0.45)} strokeWidth="0.6" />
      <path d={LINTELS.d('nail')} stroke={mix(black, PALETTE.air[s], 0.5)} strokeWidth="1.3" />
      <path d={LINTELS.d('capDrip')} stroke={shade(black, 0.4)} strokeWidth="1.2" />
      <path d={LINTELS.d('capLit')} stroke={mix(black, PALETTE.air[s], 0.6)} strokeWidth="1.3" opacity="0.8" />

      {/* Pilares, por cima da nuki que os atravessa. */}
      <path d={FEET.d('contact')} fill="#140E16" opacity="0.5" />
      {SIDES.map((side) => <path key={side} d={FEET.d(`stone${side}`)} fill={def.url('fi-torii-rock')} />)}
      <path d={FEET.d('stoneTop')} fill={PALETTE.stoneLight[s]} opacity="0.5" />
      <path d={FEET.d('pit')} stroke={PALETTE.stoneDark[s]} strokeWidth="1.3" opacity="0.6" />
      <path d={FEET.d('pitLit')} stroke={PALETTE.stoneLight[s]} strokeWidth="1.2" />
      <path d={FEET.d('lichen')} fill={PALETTE.moss[s]} opacity="0.75" />
      <path d={FEET.d('stoneCrack')} stroke={shade(PALETTE.stoneDark[s], 0.7)} strokeWidth="0.8" />
      {SIDES.map((side) => <path key={side} d={POSTS.d(`body${side}`)} fill={def.url(`fi-torii-post${side}`)} />)}
      <path d={POSTS.d('redone')} fill={PALETTE.vermilion[s]} opacity="0.32" />
      <path d={POSTS.d('faded')} fill={mix(red, '#F2A880', 0.6)} opacity="0.3" />
      <path d={POSTS.d('grainDark')} stroke={deep} strokeWidth="0.7" opacity="0.42" />
      <path d={POSTS.d('grainLight')} stroke={lit} strokeWidth="0.6" opacity="0.6" />
      <path d={POSTS.d('wax')} fill={PALETTE.light[s]} opacity={0.24 * sun} />
      <path d={POSTS.d('drip')} stroke={shade(deep, 0.7)} strokeWidth="1.1" opacity="0.3" />
      <path d={POSTS.d('damp')} fill={shade(deep, 0.6)} opacity="0.3" />
      <path d={POSTS.d('dampDeep')} fill="#2A1A18" opacity="0.4" />
      <path d={POSTS.d('algae')} stroke={shade(PALETTE.moss[s], 0.8)} strokeWidth="2" opacity="0.4" />
      <path d={POSTS.d('chipLip')} fill={mix(red, PALETTE.light[s], 0.45)} opacity="0.7" />
      <path d={POSTS.d('chip')} fill={wood} />
      <path d={POSTS.d('chipGrain')} stroke={shade(wood, 0.6)} strokeWidth="0.5" />
      <path d={POSTS.d('crackLit')} stroke={lit} strokeWidth="0.6" opacity="0.7" />
      <path d={POSTS.d('crack')} fill={shade(deep, 0.45)} />
      <path d={POSTS.d('socket')} fill={shade(deep, 0.45)} opacity="0.7" />
      <path d={POSTS.d('castSoft')} fill={deep} opacity="0.35" />
      <path d={POSTS.d('cast')} fill={shade(deep, 0.8)} opacity="0.5" />

      <path d={wedge('shade')} fill={deep} opacity="0.55" />
      <path d={wedge('front')} fill={shade(red, 0.82)} />
      <path d={wedge('top')} stroke={lit} strokeWidth="1.2" />

      {SIDES.map((side) => <path key={side} d={FEET.d(`sleeve${side}`)} fill={def.url(`fi-torii-ink${side}`)} />)}
      <path d={FEET.d('stave')} stroke={shade(black, 0.4)} strokeWidth="0.9" />
      <path d={FEET.d('staveLit')} stroke={mix(black, PALETTE.air[s], 0.35)} strokeWidth="0.6" opacity="0.6" />
      <path d={FEET.d('scuff')} fill={mix(black, wood, 0.6)} opacity="0.7" />
      <path d={FEET.d('strapShade')} stroke="#0E0A10" strokeWidth="1.6" opacity="0.6" />
      <path d={FEET.d('strap')} fill={mix(black, '#8A5A3A', 0.42)} />
      <path d={FEET.d('strapLit')} stroke="#D89A68" strokeWidth="0.9" opacity="0.8" />
      <path d={FEET.d('stud')} stroke="#C08A5C" strokeWidth="1.8" />
      <path d={FEET.d('mud')} stroke={PALETTE.stone[s]} strokeWidth="1.3" opacity="0.4" />
      <path d={FEET.d('sleeveTop')} stroke={mix(black, PALETTE.air[s], 0.4)} strokeWidth="1.1" />
      {on(s, 3) > 0 && <FrontSnow />}
    </g>
  )
}

// Neve: manta grossa no kasagi, com o lado de baixo azulado, um fio na nuki e nas cunhas e o monte que ficou nas pedras.
const FrontSnow = () => (
  <>
    <path d={snowOn(G, roof, 0.2, 5000)} fill={SNOW_SHADE} />
    <path d={snowOn(G, { ...roof, h1: roof.h1 + 0.045 }, 0.155, 5000)} fill={SNOW} />
    <path d={samples(9, -1.8, 1.8).map((a, i) => blob(at(G, a, roof.h1 + bow(a) + 0.05 + noise(i + 70) * 0.03, -roof.d), 9 + noise(i + 60) * 14, 1.6, i, 0.5)).join('')} fill={SNOW_SHADE} opacity="0.6" />
    {[[-1.74, -1.55], [-1.18, -0.1], [0.1, 1.2], [1.55, 1.74]].map(([a0, a1], k) => <path key={k} d={snowOn(G, nuki, 0.075, 5100 + k * 20, a0, a1)} fill={k === 1 || k === 2 ? mix(SNOW, SNOW_SHADE, 0.35) : SNOW} />)}
    <path d={SIDES.flatMap((side) => samples(5, 0.02, 0.62).map((t, i) => blob(lerp(skin(G, side, 0.34)(t, 0.07), skin(G, side, 0.24)(t, 0.16), 0.4), 7 + noise(i + 20) * 4, 3.2, i + side, 0.4))).join('')} fill={SNOW} />
    <path d={SIDES.map((side) => `M${samples(8, 0.02, 0.5).map((t) => pt(skin(G, side, G.r + 0.035)(t, NEMAKI + 0.01))).join('L')}`).join('')} stroke={SNOW} strokeWidth="2.6" />
  </>
)
