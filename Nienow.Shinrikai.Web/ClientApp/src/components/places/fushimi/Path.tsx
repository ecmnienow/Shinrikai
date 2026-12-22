import { blob, noise, shade, useDef } from '../../battle/art'
import { lerp, mix, poly, seg } from '../fluelen/draw'
import { p3, PALETTE, px, SNOW, SNOW_SHADE, speck, type P3, type Season } from './layout'
import { at, GATES, line, samples, sink, STEPS, times, TUNNEL, type Frame } from './Trail'
import { EDGE, lay, WEAR } from './PathWear'
import { DUSK } from './Tunnel'

/**
 * O piso do túnel: lajes de granito diante da boca, depois degraus baixos de beira gasta no meio, onde todo mundo pisa,
 * com sarjeta dos dois lados. O sol entra pela esquerda e deita entre as sombras dos pilares.
 */
// Beira de um degrau: some até 3 cm no meio, comida pelos passos.
const nose = (f: Frame, seed: number, a: number, h = 0) => at(f, a, h - 0.032 * Math.exp(-(((a - 0.05) / 0.5) ** 2)) - noise(seed + Math.round(a * 7)) * 0.008)

const FLOOR = (() => {
  const to = sink()
  STEPS.slice(0, -1).forEach((f, k) => {
    const next = STEPS[k + 1]
    const q = 8000 + k * 60
    const y = f.c[1]
    const rise = next.c[1] - y
    // O tampo é plano: do degrau à face do próximo, na altura deste.
    const flat: Frame = { ...next, c: [next.c[0], y, next.c[2]] }
    const cuts = [-EDGE, ...samples(2 + Math.floor(noise(q) * 2), -0.62, 0.62).map((a, i) => a + (noise(q + i) - 0.5) * 0.24), EDGE]
    cuts.slice(0, -1).forEach((a, i) => {
      const b = cuts[i + 1]
      const [x0, x1] = [a + 0.012, b - 0.012]
      to.put(`slab${Math.floor(noise(q + 20 + i) * 3)}`, poly([...samples(4, x0, x1).map((x) => nose(f, q, x)), at(flat, x1, 0), at(flat, x0, 0)]))
      times(Math.max(2, Math.round(7 - k / 6)), (n) => to.put(n % 2 ? 'pit' : 'pitLit', speck(lerp(at(f, a + (b - a) * noise(q + n * 5 + i), 0), at(flat, a + (b - a) * noise(q + n * 5 + i), 0), 0.1 + noise(q + n * 7 + i) * 0.8))))
      if (noise(q + 30 + i) < 0.7) to.put('moss', blob(at(f, b, 0, 0.1 + noise(q + 34 + i) * 0.4), 0.05 * px(f.c[2]) * (0.5 + noise(q + 36 + i)), 0.7 + noise(q + 38 + i), q + i, 0.6))
    })
    to.put('worn', poly([...samples(6, -0.5, 0.6).map((a) => nose(f, q, a)), ...samples(6, 0.6, -0.5).map((a) => at(f, a, 0, 0.1 + 0.16 * Math.sin((Math.PI * (a + 0.5)) / 1.1)))]))
    to.put('nose', line(samples(10, -EDGE, EDGE).map((a) => nose(f, q, a))))
    if (rise > 0.02) {
      to.put('riser', poly([...samples(8, -EDGE, EDGE).map((a) => nose(next, q + 60, a)), at(flat, EDGE, 0), at(flat, -EDGE, 0)]))
      to.put('foot', seg(at(flat, -EDGE, 0.004), at(flat, EDGE, 0.004)))
      times(5, (i) => to.put('riserMoss', blob(at(flat, (noise(q + 70 + i) * 2 - 1) * EDGE, rise * noise(q + 75 + i) * 0.5), 1 + noise(q + 80 + i) * 0.03 * px(f.c[2]), 0.8, q + i, 0.6)))
    }
    if (noise(q + 90) < 0.22) to.put('crack', line(samples(4).map((t) => lerp(at(f, -0.3 + noise(q + 91) * 0.8 + t * 0.1, 0), at(flat, -0.2 + noise(q + 92) * 0.7, 0), t))))
    // O que o vento junta nos cantos: mais nas sarjetas e no pé dos degraus que no meio, varrido pelos passos.
    times(k < 24 ? 9 : 5, (i) => {
      const side = noise(q + 100 + i) < 0.5 ? -1 : 1
      const a = side * (1 - noise(q + 110 + i) ** 1.6 * 0.95) * 1.25
      const u = 0.045 * px(f.c[2]) * (0.6 + noise(q + 120 + i) * 0.7)
      const c = lerp(at(f, a, 0.01), at(flat, a, 0.01), noise(q + 130 + i))
      lay(c, u * 1.05, noise(q + 140 + i) * 6, i % 3)
      to.put('petal', blob(c, u * 0.55, u * 0.26, q + i, 0.3, noise(q + 150 + i) * 90))
      to.put('needle', seg([c[0] - u, c[1]], [c[0] + u, c[1] + u * 0.3]))
    })
    ;[-1, 1].forEach((side) => {
      const rim = (a: number, g: Frame) => at(g, side * a, 0)
      to.put('gutter', poly([rim(EDGE, f), rim(1.28, f), rim(1.28, next), rim(EDGE, next)]))
      to.put('rim', poly([rim(1.28, f), rim(1.36, f), rim(1.36, next), rim(1.28, next)]))
      to.put('rimJoint', seg(rim(1.28, f), rim(1.36, f)))
    })
  })
  return to
})()

// Neve que o vento sopra para dentro: um cordão de cada lado, que afina túnel adentro, e o miolo limpo pelos passos.
const DRIFT = [-1, 1].map((side) => {
  const reach = (k: number) => side * (EDGE - (0.52 * Math.exp(-k / 9) + 0.12) * (0.75 + 0.3 * Math.sin(k * 1.3 + side) + noise(k + side * 50) * 0.2))
  return poly([...STEPS.map((f, k) => at(f, reach(k), 0.03)), ...[...STEPS].reverse().map((f) => at(f, side * 1.34, 0.08))])
}).join('')

// Lajes do adro da boca, do quadro até o primeiro portal.
const APRON = sink()
times(4, (j) => {
  const [z0, z1] = [7.05 + j * 0.42, 7.05 + (j + 1) * 0.42]
  const [x0, x1] = [1.62, 5.4]
  const cuts = [x0, ...samples(3, x0 + 0.7, x1 - 0.7).map((x, i) => x + (noise(j * 9 + i + 8900) - 0.5) * 0.5), x1]
  cuts.slice(0, -1).forEach((x, i) => {
    const p = (a: number, z: number) => p3([a, 0, z] as P3)
    APRON.put(`slab${Math.floor(noise(j * 5 + i + 8940) * 3)}`, poly([p(x + 0.012, z0 + 0.01), p(cuts[i + 1] - 0.012, z0 + 0.01), p(cuts[i + 1] - 0.012, z1), p(x + 0.012, z1)]))
    times(9, (n) => APRON.put(n % 2 ? 'pit' : 'pitLit', speck(p(x + (cuts[i + 1] - x) * noise(j * 40 + i * 11 + n + 8960), z0 + 0.42 * noise(j * 41 + i * 13 + n + 8970)))))
  })
})

export function Path({ s }: { s: Season }) {
  const def = useDef()
  const stone = mix(PALETTE.stone[s], DUSK, 0.18)
  const tones = [0.84, 0.94, 1.05]
  const [mouth, end] = [at(GATES[0], 0, 0)[1], at(TUNNEL[TUNNEL.length - 1], 0, 0)[1]]
  const fallen = ['#B02414', '#E05A1C', '#EAA62C']
  return (
    <g strokeLinecap="round" fill="none">
      <defs>
        <linearGradient id={def.id('fi-torii-depth')} gradientUnits="userSpaceOnUse" x1="0" y1={mouth} x2="0" y2={end}>
          <stop offset="0" stopColor={DUSK} stopOpacity="0" />
          <stop offset="0.35" stopColor={DUSK} stopOpacity="0.26" />
          <stop offset="1" stopColor={DUSK} stopOpacity="0.72" />
        </linearGradient>
      </defs>
      <path d={poly([p3([1.5, -0.01, 7]), p3([5.5, -0.01, 7]), p3([5.5, -0.01, 8.8]), p3([1.5, -0.01, 8.8])])} fill={shade(PALETTE.stoneDark[s], 0.8)} />
      {tones.map((k, t) => <path key={k} d={APRON.d(`slab${t}`)} fill={shade(PALETTE.stone[s], k)} />)}
      <path d={APRON.d('pit')} stroke={PALETTE.stoneDark[s]} strokeWidth="1.5" opacity="0.5" />
      <path d={APRON.d('pitLit')} stroke={PALETTE.stoneLight[s]} strokeWidth="1.4" opacity="0.7" />

      <path d={poly([...STEPS.map((f) => at(f, -1.6, -0.02)), ...[...STEPS].reverse().map((f) => at(f, 1.6, -0.02))])} fill={shade(PALETTE.stoneDark[s], 0.45)} />
      {tones.map((k, t) => <path key={k} d={FLOOR.d(`slab${t}`)} fill={shade(stone, k)} />)}
      <path d={FLOOR.d('worn')} fill={PALETTE.stoneLight[s]} opacity="0.26" />
      <path d={FLOOR.d('pit')} stroke={shade(stone, 0.6)} strokeWidth="1.2" opacity="0.5" />
      <path d={FLOOR.d('pitLit')} stroke={PALETTE.stoneLight[s]} strokeWidth="1" opacity="0.4" />
      <path d={WEAR.d('stain')} fill={shade(stone, 0.7)} opacity="0.32" />
      <path d={WEAR.d('chisel')} stroke={shade(stone, 0.62)} strokeWidth="0.8" opacity="0.5" />
      <path d={WEAR.d('chiselLit') + WEAR.d('sand')} stroke={PALETTE.stoneLight[s]} strokeWidth="0.8" opacity="0.5" />
      <path d={WEAR.d('lichen')} fill={mix(PALETTE.moss[s], PALETTE.stoneLight[s], 0.6)} opacity="0.7" />
      <path d={WEAR.d('footSoft')} fill={DUSK} opacity="0.16" />
      <path d={WEAR.d('foot')} fill={DUSK} opacity="0.3" />
      {['raySoft', 'rayHalf', 'ray'].map((key, k) => <path key={key} d={WEAR.d(key)} fill={mix(PALETTE.light[s], PALETTE.stoneLight[s], 0.3)} opacity={[0.18, 0.26, 0.5][k] * [0.95, 1.05, 1.1, 0.55][s]} />)}
      <path d={WEAR.d('dapple')} fill={stone} opacity="0.55" />
      <path d={FLOOR.d('riser')} fill={shade(stone, 0.55)} />
      <path d={FLOOR.d('foot')} stroke="#1A1218" strokeWidth="1.4" opacity="0.5" />
      <path d={FLOOR.d('crack')} stroke={shade(stone, 0.45)} strokeWidth="0.8" />
      <path d={WEAR.d('round')} stroke={shade(stone, 0.6)} strokeWidth="0.8" opacity="0.5" />
      <path d={FLOOR.d('nose')} stroke={PALETTE.stoneLight[s]} strokeWidth="1.5" opacity="0.75" />
      <path d={WEAR.d('nick')} fill={shade(stone, 0.46)} />
      <path d={WEAR.d('nickLit')} fill={shade(stone, 0.92)} />
      <path d={FLOOR.d('gutter')} fill={shade(stone, 0.34)} />
      <path d={FLOOR.d('rim')} fill={shade(stone, 0.86)} />
      <path d={FLOOR.d('rimJoint')} stroke={shade(stone, 0.45)} strokeWidth="0.9" />
      <path d={FLOOR.d('moss') + FLOOR.d('riserMoss')} fill={shade(PALETTE.moss[s], 0.7)} opacity={[0.8, 0.95, 0.7, 0.4][s]} />
      {s === 0 && <path d={FLOOR.d('petal')} fill="#FADCE4" opacity="0.9" />}
      {s === 1 && <path d={FLOOR.d('needle')} stroke="#7A5A34" strokeWidth="0.9" opacity="0.7" />}
      {s === 2 && <path d={WEAR.d('leafShade')} fill="#120C12" opacity="0.42" />}
      {s === 2 && fallen.map((ink, t) => <path key={ink} d={WEAR.d(`leaf${t}`)} fill={ink} />)}
      {s === 2 && <path d={WEAR.d('leafRib')} stroke="#6E1C10" strokeWidth="0.5" opacity="0.7" />}
      {s === 3 && (
        <>
          <path d={DRIFT} fill={mix(SNOW, SNOW_SHADE, 0.45)} />
          <path d={FLOOR.d('needle')} stroke="#6E5A48" strokeWidth="0.8" opacity="0.4" />
        </>
      )}
      <path d={poly([...STEPS.map((f) => at(f, -1.4, 0.02)), ...[...STEPS].reverse().map((f) => at(f, 1.4, 0.02))])} fill={def.url('fi-torii-depth')} />
    </g>
  )
}
