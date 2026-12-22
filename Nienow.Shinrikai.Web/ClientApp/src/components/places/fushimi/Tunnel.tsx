import { blob, noise, num, shade, useDef } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { PALETTE, px, SNOW, SNOW_SHADE, type Season } from './layout'
import { at, beams, bow, cut, drum, front, lean, line, paint, samples, skin, snowOn, times, TUNNEL, under, type Beam, type Gate, type Skin } from './Trail'

/**
 * Do segundo portal em diante, até a curva que some. A fileira da esquerda é vista por fora, ao sol; a da direita, por
 * dentro, na penumbra, riscada pelo sol que passa entre os pilares da frente. Cada portal só mostra a beira esquerda, e
 * por isso é nela que ficam o veio, as lascas e a luz.
 */
export const DUSK = '#2B0C16'
/** Quanto a penumbra já fechou neste portal: rápido nos primeiros, devagar até o fundo. */
const dusk = (k: number) => 0.84 * (1 - Math.exp(-k / 9))

const WORN = 13
/*
 * O que só os pilares de perto da direita mostram, para nenhum repetir o vizinho: veio que serpenteia, rachas de secagem,
 * nós de galho e, em alguns, uma demão mais nova que para no meio com a marca do pincel.
 */
const CLOSE = 8
const grainOf = (g: Gate, f: Skin) => {
  const q = 7600 + g.k * 60
  const [dark, light, cracks, coat]: string[][] = [[], [], [], []]
  times(16, (i) => {
    const [t, h, len, sway] = [0.03 + noise(q + i) * 0.62, 0.6 + noise(q + i + 20) * 2.2, 0.3 + noise(q + i + 40) * 1.1, 0.008 + noise(q + i + 60) * 0.02]
    ;(i % 3 ? dark : light).push(line(samples(7).map((v) => f(t + Math.sin(v * 7 + i + g.k) * sway, Math.min(3.7, h + len * v)))))
  })
  times(1 + (g.k % 3), (i) => {
    const [t, h, len] = [0.12 + noise(q + i + 80) * 0.4, 0.75 + noise(q + i + 84) * 1.4, 0.35 + noise(q + i + 88) * 0.8]
    const rift = samples(6).map((v, j): [number, number, number] => [t + (noise(q + 90 + i * 9 + j) - 0.5) * 0.045, h + len * v, 0.014 * Math.sin(Math.PI * v)])
    cracks.push(poly([...rift.map(([u, y, w]) => f(u - w, y)), ...rift.map(([u, y, w]) => f(u + w, y)).reverse()]))
  })
  if (g.k % 2) {
    // Nó: o olho escuro e os veios que o contornam.
    const [t, h] = [0.2 + noise(q + 120) * 0.24, 1.1 + noise(q + 121) * 1.5]
    const ring = (r: number) => `${line(samples(10).map((v) => f(t + Math.cos(v * 2 * Math.PI) * r, h + Math.sin(v * 2 * Math.PI) * r * 0.95)))}Z`
    cracks.push(ring(0.028))
    dark.push(ring(0.06), ring(0.095))
  }
  if (g.k % 3 !== 1) {
    const [h0, h1] = g.k % 3 ? [0.5, 1.15 + noise(q + 130) * 0.5] : [1.5 + noise(q + 131) * 0.4, 2.7]
    const brush = (h: number, n: number) => samples(12).map((t, i) => f(t, h + noise(q + n + i) * 0.09))
    coat.push(poly([...brush(h1, 140), ...brush(h0, 160).reverse()]))
  }
  return { dark: dark.join(''), light: light.join(''), cracks: cracks.join(''), coat: coat.join('') }
}

/*
 * O teto visto de baixo: em cada portal dos primeiros, o gakuzuka com o seu encaixe, as cunhas e o rasgo da nuki, a
 * emenda e o veio das travessas, e os fiapos de sol que descem entre um kasagi e o seguinte.
 */
const CEILING = 9
const ceilingOf = (g: Gate, { nuki, shimaki, kasagi }: ReturnType<typeof beams>) => {
  const q = 8200 + g.k * 70
  const face = (b: Beam) => (a: number, v: number) => at(g, a, b.h0 + (b.h1 - b.h0) * v + bow(a) * b.curve, -b.d)
  const [n, sh, ka] = [face(nuki), face(shimaki), face(kasagi)]
  const strut = (a0: number, a1: number, h0 = nuki.h1, h1 = shimaki.h0) => poly([at(g, a0, h0, -0.07), at(g, a1, h0, -0.07), at(g, a1, h1, -0.07), at(g, a0, h1, -0.07)])
  const grain = [n, sh, ka].flatMap((p, b) => samples(9).map((_, i) => {
    const [a, v] = [-1.5 + noise(q + b * 12 + i) * 2.6, 0.12 + noise(q + b * 13 + i + 30) * 0.7]
    return line(samples(4).map((t) => p(a + t * (0.2 + noise(q + i) * 0.7), v + Math.sin(t * 5 + i) * 0.03)))
  }))
  const joint = -0.9 + noise(q + 1) * 1.8
  const wedges = [-1, 1].flatMap((side) => [-1, 1].map((dir) => {
    const a = lean(g, side, nuki.h1) + dir * (g.r - 0.01)
    return poly([at(g, a, nuki.h1, -0.08), at(g, a + dir * 0.16, nuki.h1, -0.08), at(g, a + dir * 0.16, nuki.h1 + 0.03, -0.08), at(g, a, nuki.h1 + 0.075, -0.08)])
  }))
  // Fiapo: entra enviesado pela esquerda e afina; o portal da frente corta um pedaço diferente de cada travessa.
  const sliver = (p: typeof n, a0: number, len: number, v: number, w: number) => poly([p(a0, v), p(a0 + len * 0.4, v - 0.04), p(a0 + len, v + w * 0.2), p(a0 + len * 0.92, v + w * 0.36), p(a0 + len * 0.3, v + w * 0.6)])
  const slivers = [
    sliver(sh, -1.3 + noise(q + 3) * 0.8, 0.5 + noise(q + 4) * 0.9, 0.06, 0.34), sliver(sh, 0.2 + noise(q + 5) * 0.5, 0.3 + noise(q + 6) * 0.5, 0.08, 0.26),
    sliver(n, -1.1 + noise(q + 7) * 1.2, 0.4 + noise(q + 8) * 0.8, 0.4, 0.5), sliver(ka, -0.9 + noise(q + 9), 0.6 + noise(q + 10) * 0.6, 0.1, 0.5),
  ]
  return {
    strut: strut(-0.08, 0.08),
    strutLit: strut(-0.08, -0.045) + wedges.join(''),
    // Sombras: a da shimaki no gakuzuka, a face direita dele, e o que a nuki recebe das cunhas e dos pilares.
    shade: strut(0.03, 0.08) + strut(-0.08, 0.08, shimaki.h0 - 0.12) + [-1, 1].map((side) => {
      const a = lean(g, side, nuki.h0) + g.r * 0.9
      return poly([n(a, 1), n(a + 0.22, 1), n(a + 0.3, 0), n(a, 0)])
    }).join(''),
    seams: grain.join('') + line([sh(joint, 0), sh(joint, 0.5), sh(joint + 0.2, 0.5), sh(joint + 0.2, 1)]) + seg(at(g, -0.1, nuki.h1, -0.075), at(g, 0.1, nuki.h1, -0.075)) + seg(ka(-joint, 0), ka(-joint, 1)),
    slivers: slivers.join(''),
  }
}

const wear = (f: Skin, seed: number, detail: number) => {
  const [grain, chips, stains]: string[][] = [[], [], []]
  times(Math.round(11 * detail), (i) => {
    const [t, h] = [0.04 + noise(seed + i * 3) * 0.6, 0.55 + noise(seed + i * 3 + 1) * 2.1]
    grain.push(seg(f(t, h), f(t + (noise(seed + i) - 0.5) * 0.03, Math.min(3, h + 0.2 + noise(seed + i * 3 + 2) * 0.9))))
  })
  times(Math.round(8 * detail), (i) => {
    const h = 0.55 + noise(seed + 50 + i) ** 2.2 * 2
    chips.push(blob(f(0.08 + noise(seed + 60 + i) * 0.5, h), 0.4 + noise(seed + 70 + i) * 0.8 * detail, 1.2 + noise(seed + 80 + i) * 3.6 * detail, seed + i, 0.9))
  })
  // Umidade: duas faixas que somem para cima.
  ;[0.62, 0.78, 0.98].forEach((h, i) => stains.push(drum((t, y) => f(t, y > 0.5 ? h + 0.07 * Math.sin(seed + i + t * 5) : y), 0.5, h, 0, 1, 5)))
  return { grain: grain.join(''), chips: chips.join(''), stains: stains.join('') }
}

/*
 * Réstias: o sol alto da esquerda passa entre dois pilares e bate no da direita, em faixa de pontas inclinadas. A faixa
 * sobe e desce de portal em portal, porque a sombra do kasagi da frente corta o alto dela, e falha onde a mata tapa.
 */
const shafts = (g: Gate) => {
  const f = skin(g, 1)
  if (noise(g.k + 400) < 0.26) return ['', '']
  const low = 0.66 + 0.26 * Math.sin(g.k * 1.1) + noise(g.k + 410) * 0.2
  const high = 1.75 + 0.5 * Math.sin(g.k * 0.8 + 1) + noise(g.k + 420) * 0.3
  // O pilar é roliço: as duas pontas da réstia viram curva.
  const patch = (grow: number, b: number) => {
    const ts = samples(6, 0.03, b)
    const slant = (t: number) => 0.62 * t + 0.1 * Math.sin(Math.PI * t)
    return poly([...ts.map((t) => f(t, low - grow + slant(t))), ...ts.reverse().map((t) => f(t, high + grow + slant(t)))])
  }
  return [patch(0.12, 0.56), patch(0, 0.44)]
}

// Galho de fora que faz sombra sobre a réstia: o raminho e as folhas, pousados na curva do pilar.
const twigShade = (g: Gate) => {
  const f = skin(g, 1)
  const u = px(g.c[2])
  return samples(13).map((v, i) => blob(f(0.06 + 0.4 * v + (noise(g.k * 9 + i) - 0.5) * 0.12, 1.1 + v * 0.9 + (noise(g.k * 11 + i) - 0.5) * 0.4), 0.045 * u, 0.02 * u, g.k + i, 0.4, -60 + noise(g.k * 13 + i) * 90)).join('') +
    drum((t, h) => f(t, h + t * 1.9), 1.04, 1.06, 0.04, 0.5, 5)
}

const PIECES = TUNNEL.slice(1).map((g) => {
  const { nuki, shimaki, kasagi, roof } = beams(g)
  const [l, r] = [skin(g, -1), skin(g, 1)]
  const detail = Math.max(0.35, 1 - g.k / 20)
  const sleeve = (side: number) => drum(skin(g, side, g.r + 0.02), 0.04, 0.5, 0, 1, 5)
  const dome = (side: number, v: number) => (t: number) => skin(g, side, 0.21 + 0.1 * Math.cos((v * Math.PI) / 2))(t, 0.1 * Math.sin((v * Math.PI) / 2))
  const stone = (side: number) => poly([...samples(8).map(dome(side, 0)), ...samples(4).map((v) => dome(side, v)(1)), ...samples(8, 1, 0).map(dome(side, 1)), ...samples(4, 1, 0).map((v) => dome(side, v)(0))])
  return {
    g,
    soffit: under(g, nuki) + under(g, shimaki) + under(g, kasagi),
    beam: front(g, nuki) + front(g, shimaki) + front(g, kasagi),
    crest: front(g, nuki, -nuki.half, nuki.half, 0.72, 1) + front(g, kasagi, -kasagi.half, kasagi.half, 0.7, 1),
    // As pontas das travessas passam dos pilares e ficam ao sol, do lado de fora.
    tips: front(g, nuki, -nuki.half, -1.38 - g.r) + front(g, shimaki, -shimaki.half, -1.2) + front(g, kasagi, -kasagi.half, -1.2),
    tipLit: front(g, nuki, -nuki.half, -1.38 - g.r, 0.7, 1) + front(g, kasagi, -kasagi.half, -1.2, 0.5, 0.86),
    // A capa sombreia o alto do kasagi, e ele a shimaki.
    tipShade: front(g, shimaki, -shimaki.half, -1.2, 0.4, 1) + front(g, kasagi, -kasagi.half, -1.2, 0.86, 1) + front(g, nuki, -nuki.half, -1.38 - g.r, 0, 0.16),
    ends: cut(g, nuki) + cut(g, shimaki) + cut(g, kasagi),
    roof: front(g, roof) + cut(g, roof),
    roofLit: line(samples(8, -roof.half, roof.half).map((a) => at(g, a * 1.02, roof.h1 + bow(a) - 0.01, -roof.d))),
    left: drum(l, 0.07, shimaki.h0, 0, 1, 5),
    right: drum(r, 0.07, shimaki.h0, 0, 1, 5),
    sleeves: sleeve(-1) + sleeve(1),
    stones: stone(-1) + stone(1),
    // Sombra da nuki nos dois pilares, e o vão escuro que separa um portal do seguinte.
    cast: [l, r].map((f) => poly([f(0, nuki.h0), f(1, nuki.h0), f(1, nuki.h0 - 0.3), f(0.5, nuki.h0 - 0.2), f(0, nuki.h0 - 0.1)])).join('') + [l, r].map((f) => drum(f, shimaki.h0 - 0.16, shimaki.h0, 0, 1, 3)).join('') + drum(l, 0.5, nuki.h0, 0.8, 1, 2) + front(g, shimaki, -1.2, shimaki.half, 0.45, 1) + (g.k % 4 === 2 && g.k < WORN ? twigShade(g) : ''),
    shaft: g.k > WORN ? shafts(g).slice(1) : shafts(g),
    close: g.k <= CLOSE ? grainOf(g, r) : null,
    ceiling: g.k <= CEILING ? ceilingOf(g, beams(g)) : null,
    rightWear: g.k <= WORN ? wear(r, 7050 + g.k * 100, detail) : null,
    snow: snowOn(g, roof, g.c[2] > 17 ? 0.07 : 0.15, 5400 + g.k * 20) + snowOn(g, nuki, 0.06, 5600 + g.k * 20, -nuki.half, -1.55),
  }
})

/** Volume cilíndrico dos pilares pequenos, como véu sobre a cor de cada um. */
export function TunnelDefs({ s }: { s: Season }) {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('fi-torii-inside')}>
        <stop offset="0" stopColor={DUSK} stopOpacity="0.16" />
        <stop offset="0.24" stopColor={PALETTE.vermilionLight[s]} stopOpacity="0.34" />
        <stop offset="0.46" stopColor={DUSK} stopOpacity="0.04" />
        <stop offset="1" stopColor={DUSK} stopOpacity="0.82" />
      </linearGradient>
    </defs>
  )
}

export function TunnelGate({ s, i }: { s: Season; i: number }) {
  const def = useDef()
  const p = PIECES[i]
  const red = paint(p.g, s)
  const dim = dusk(p.g.k)
  const dark = (color: string, k = 1) => mix(color, DUSK, dim * k)
  const lit = PALETTE.vermilionLight[s]
  const far = Math.max(0, p.g.k - 10) * 0.004
  const out = (color: string) => mix(color, PALETTE.air[s], far)
  const sun = [0.7, 0.8, 0.8, 0.42][s]
  return (
    <g strokeLinecap="round" fill="none">
      <path d={p.stones} fill={dark(PALETTE.stone[s], 0.8)} />
      {p.rightWear && <path d={p.soffit} fill={dark(shade(PALETTE.vermilionDark[s], 0.62))} />}
      <path d={p.beam} fill={dark(shade(red, 0.92))} />
      {p.rightWear && <path d={p.crest} fill={dark(mix(red, lit, 0.5))} opacity="0.8" />}
      {p.ceiling && (
        <>
          <path d={p.ceiling.strut} fill={dark(shade(red, 0.9))} />
          <path d={p.ceiling.slivers} fill={mix(lit, PALETTE.light[s], 0.4)} opacity={num(sun * (0.66 - dim * 0.4))} />
          <path d={p.ceiling.shade} fill={DUSK} opacity="0.45" />
          <path d={p.ceiling.strutLit} fill={dark(mix(red, lit, 0.45))} />
          <path d={p.ceiling.seams} stroke={dark(shade(PALETTE.vermilionDark[s], 0.8))} strokeWidth="0.7" opacity="0.7" />
        </>
      )}
      <path d={p.right} fill={dark(red, 0.86)} />
      <path d={p.right} fill={def.url('fi-torii-inside')} />
      {p.close?.coat && <path d={p.close.coat} fill={dark(PALETTE.vermilion[s])} opacity="0.36" />}
      {p.rightWear && (
        <>
          <path d={p.rightWear.stains} fill={DUSK} opacity="0.24" />
          <path d={p.rightWear.grain} stroke={dark(PALETTE.vermilionDark[s])} strokeWidth="0.7" opacity="0.5" />
          <path d={p.rightWear.chips} fill={dark('#7E6456')} />
        </>
      )}
      {p.shaft.map((d, k) => d && <path key={k} d={d} fill={mix(lit, PALETTE.light[s], k * 0.2)} opacity={num(sun * (1 - dim * 0.95) * (k ? 0.8 : 0.5))} />)}
      {p.close && (
        <>
          <path d={p.close.light} stroke={dark(lit)} strokeWidth="0.7" opacity="0.55" />
          <path d={p.close.dark} stroke={dark(PALETTE.vermilionDark[s])} strokeWidth="0.8" opacity="0.5" />
          <path d={p.close.cracks} fill={dark(shade(PALETTE.vermilionDark[s], 0.45))} />
        </>
      )}
      <path d={p.left} fill={out(red)} />
      <path d={p.cast} fill={mix(PALETTE.vermilionDark[s], DUSK, 0.3)} opacity="0.6" />
      <path d={p.tips} fill={out(red)} />
      <path d={p.tipShade} fill={mix(PALETTE.vermilionDark[s], DUSK, 0.3)} opacity="0.6" />
      <path d={p.tipLit} fill={out(mix(lit, PALETTE.light[s], 0.16))} opacity="0.85" />
      <path d={p.ends} fill={out(mix(red, lit, 0.4))} />
      <path d={p.sleeves} fill={dark(PALETTE.black[s], 0.4)} />
      <path d={p.roof} fill={out(PALETTE.black[s])} />
      <path d={p.roofLit} stroke={mix(PALETTE.black[s], PALETTE.air[s], 0.7)} strokeWidth="0.9" opacity="0.85" />
      {s === 3 && <path d={p.snow} fill={SNOW} stroke={mix(SNOW_SHADE, DUSK, 0.3)} strokeWidth="0.7" />}
    </g>
  )
}
export const TUNNEL_COUNT = PIECES.length
