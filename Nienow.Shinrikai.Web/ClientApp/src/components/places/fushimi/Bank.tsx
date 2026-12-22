import type { ReactElement } from 'react'
import { blob, noise, num, shade, type Pt } from '../../battle/art'
import { lerp, mix, poly, seg } from '../fluelen/draw'
import { StoneLantern } from './Court'
import { p3, PALETTE, px, SNOW, SNOW_SHADE, speck, type P3, type Season } from './layout'
import { Shrub, type Kind, type Plant } from './Plants'
import { GATES, samples, sink, spot, times, TUNNEL } from './Trail'

/**
 * O barranco entre o pátio e o túnel: o meio-fio de granito que o contém, a terra com musgo e a mata baixa plantada nele,
 * da azaleia podada na beira ao carvalho encostado nos portais. A lanterna de pedra fica no meio dela.
 */
export const NEAR_LANTERN: P3 = [0.75, 0, 11]
const LIP = 0.17
// Beira do canteiro no pátio (x, z), da boca do túnel, dobrando a esquina, até o pé do monte.
const KERB: Pt[] = [[1.55, 8.3], [0.9, 8.16], [0.3, 8.2], [0.04, 8.5], [-0.02, 9.2], [0.02, 11], [0.12, 14], [0.34, 18], [0.62, 23], [0.95, 29], [1.25, 37]]
const kerbAt = (z: number) => {
  const k = Math.max(4, KERB.findIndex(([, kz]) => kz >= z))
  const [a, b] = [KERB[k - 1], KERB[k]]
  return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])
}
// Terreno do barranco: t de 0 (o meio-fio) a 1 (rente à fileira da esquerda), subindo com a trilha.
const LAST = GATES.filter((g) => g.c[2] < 38)
const bankAt = (z: number, t: number): P3 => {
  const g = LAST.reduce((a, b) => (Math.abs(b.c[2] - z) < Math.abs(a.c[2] - z) ? b : a))
  const [x1, y1] = spot(g, -1.75, 0)
  const x0 = kerbAt(z) + 0.2
  return [x0 + (x1 - x0) * t, LIP + (Math.max(LIP, y1) - LIP) * t ** 1.3, z]
}

const STONES = (() => {
  const to = sink()
  // Pontos do meio-fio a cada ~0,85 m, para as pedras terem o mesmo comprimento na reta e na curva.
  const pts: Pt[] = [KERB[0]]
  KERB.slice(1).forEach((b, i) => {
    const a = KERB[i]
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.85))
    samples(n).slice(1).forEach((t) => pts.push(lerp(a, b, t)))
  })
  pts.slice(0, -1).forEach((a, k) => {
    const b = pts[k + 1]
    const q = 9100 + k * 23
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n: Pt = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len]
    const sink3 = (noise(q) - 0.5) * 0.03
    const p = (t: number, inn: number, h: number) => p3([a[0] + (b[0] - a[0]) * t + n[0] * inn, h + (h > 0 ? sink3 : 0), a[1] + (b[1] - a[1]) * t + n[1] * inn] as P3)
    const [t0, t1] = [0.012, 0.988]
    to.put(`face${Math.floor(noise(q + 1) * 3)}`, poly([p(t0, 0, 0), p(t1, 0, 0), p(t1, 0.02, LIP), p(t0, 0.02, LIP)]))
    to.put('top', poly([p(t0, 0.02, LIP), p(t1, 0.02, LIP), p(t1, 0.2, LIP), p(t0, 0.2, LIP)]))
    to.put('arris', seg(p(0.03, 0.02, LIP), p(0.97, 0.02, LIP)))
    to.put('joint', seg(p(0, 0, 0), p(0, 0.02, LIP)), seg(p(0, 0.02, LIP), p(0, 0.2, LIP)))
    to.put('ground', poly([p(0, 0.02, 0), p(1, 0.02, 0), p(1, -0.05, 0), p(0, -0.05, 0)]))
    to.put('groundSoft', poly([p(0, 0.02, 0), p(1, 0.02, 0), p(1, -0.13, 0), p(0, -0.13, 0)]))
    times(12, (i) => to.put(i % 2 ? 'pit' : 'pitLit', speck(p(noise(q + 10 + i), 0, noise(q + 30 + i) * LIP))))
    times(4, (i) => to.put('moss', blob(p(noise(q + 50 + i), 0.16 - noise(q + 60 + i) * 0.12, LIP + 0.005), 0.05 * px(a[1]) * (0.5 + noise(q + 70 + i) * 1.4), 0.8 + noise(q + 80 + i) * 1.6, q + i, 0.6)))
    if (noise(q + 90) < 0.6) to.put('moss', blob(p(noise(q + 91), 0, 0.02), 0.08 * px(a[1]), 1.6, q, 0.7))
    to.put('snow', poly([...samples(4).map((t) => p(t, -0.01, LIP - 0.01 - noise(q + 95 + t * 4) * 0.03)), ...samples(4, 1, 0).map((t) => p(t, 0.12, LIP + 0.07 + noise(q + 96 + t * 4) * 0.03))]))
  })
  return to
})()
const SOIL = poly([...KERB.map(([x, z]) => p3([x + 0.1, LIP, z])), ...[...LAST].reverse().map((g) => p3(spot(g, -1.55, 0.02)))])
const LITTER = sink()
times(260, (i) => {
  const c = p3(bankAt(8.5 + noise(i + 9500) ** 1.7 * 26, noise(i + 9501)))
  LITTER.put(['dark', 'moss', 'leaf'][i % 3], blob(c, 2 + noise(i + 9502) * 6, 1 + noise(i + 9503) * 2, i, 0.6))
})

/*
 * Plantio. Em cada fileira, da beira para o túnel: rasteiras e azaleias podadas, folhosas de meia altura, e o carvalho e
 * o aoki encostados nos pilares, sem passar da metade deles. Perto da lanterna, só samambaia e sasa baixa.
 */
const ROWS: [Kind, number, number][][] = [
  [['fern', 0.4, 0.4], ['azalea', 0.52, 0.5], ['aoki', 0.44, 0.9]],
  [['azalea', 0.56, 0.5], ['ajisai', 0.5, 0.7], ['kashi', 0.52, 1]],
  [['azalea', 0.6, 0.55], ['ajisai', 0.52, 0.8], ['azalea', 0.54, 0.75]],
  [['sasa', 0.46, 0.46], ['fern', 0.5, 0.5], ['ajisai', 0.6, 1.1]],
  [['azalea', 0.6, 0.55], ['azalea', 0.6, 0.7], ['aoki', 0.5, 1]],
  [['ajisai', 0.52, 0.66], ['kashi', 0.56, 1], ['sasa', 0.5, 0.9]],
]
type Item = { z: number; node: (s: Season) => ReactElement }
const plantItem = (z: number, plant: Plant): Item => ({ z, node: (s) => <Shrub key={plant.seed} s={s} plant={plant} /> })
const PLANTED: Item[] = samples(14).flatMap((_, row) => {
  const z = 8.85 * 1.1 ** row
  return ROWS[row % ROWS.length].map(([kind, w, h], i) => {
    const seed = 20000 + row * 3000 + i * 900
    const [x, y, pz] = bankAt(z + (noise(seed) - 0.5) * 0.3, [0.12, 0.5, 0.9][i])
    // Ao longe as plantas crescem, para a mata fechar com menos moitas.
    const k = 1 + row * 0.055
    const low = pz < NEAR_LANTERN[2] && Math.abs(x - NEAR_LANTERN[0]) < 0.55
    return plantItem(pz, { kind: low ? 'fern' : kind, base: p3([x, y, pz]), u: px(pz), w: low ? 0.36 : w * k, h: low ? 0.34 : h * k, seed, far: row * 0.007 })
  })
})
// Árvores novas no pé do monte, onde a trilha começa a subir: fecham o vão entre o corredor e os portais.
const GROVE: Item[] = ([['kashi', 36, 0.1, 1.9, 4.4], ['momiji', 34, 0.62, 1.8, 4.6], ['kashi', 31, 0.2, 1.5, 3.4], ['azalea', 28, 0.55, 1.2, 1.7], ['azalea', 26, 0.2, 1.1, 1.6], ['momiji', 23.5, 0.62, 1.1, 2.5]] as [Kind, number, number, number, number][])
  .map(([kind, z, t, w, h], i) => plantItem(z, { kind, base: p3(bankAt(z, t)), u: px(z), w, h, seed: 80000 + i * 3000, far: 0.1 }))
const ITEMS = [...PLANTED, ...GROVE, { z: NEAR_LANTERN[2], node: (s: Season) => <Pad key="lantern" s={s} /> }].sort((a, b) => b.z - a.z)

// Chão em volta da lanterna: terra batida em torrões, pedriscos com luz e sombra, e o musgo que os prende.
const GRIT = sink()
times(150, (i) => {
  const [a, d] = [i * 2.4, 0.5 + noise(i + 9900) * 0.42]
  const c = p3([NEAR_LANTERN[0] + Math.cos(a) * d, 0.02, NEAR_LANTERN[2] + Math.sin(a) * d])
  const r = 1.3 + noise(i + 9910) ** 2 * 3.4
  if (i % 3 === 0) {
    GRIT.put(i % 2 ? 'clod' : 'clodLit', blob(c, r * 2.2, r * 0.8, i, 0.8))
    return
  }
  GRIT.put('drop', blob([c[0] + r * 0.35, c[1] + r * 0.3], r * 1.1, r * 0.55, i, 0.3))
  GRIT.put(`pebble${i % 2}`, blob(c, r, r * 0.62, i, 0.5))
  GRIT.put('shine', blob([c[0] - r * 0.24, c[1] - r * 0.22], r * 0.5, r * 0.2, i, 0.4))
  if (i % 5 === 0) GRIT.put('tuftMoss', blob([c[0] + r, c[1] + 0.6], r * 1.8, r * 0.7, i, 0.9))
})
times(26, (i) => GRIT.put('slabPit', speck(p3([NEAR_LANTERN[0] - 0.46 + noise(i + 9930) * 0.92, 0.07, NEAR_LANTERN[2] - 0.46 + noise(i + 9960) * 0.92]))))

// A lanterna assenta numa laje própria, com musgo em volta.
function Pad({ s }: { s: Season }) {
  const [x, y, z] = NEAR_LANTERN
  const slab = (h: number, r: number) => poly([[-r, z - r], [r, z - r], [r, z + r], [-r, z + r]].map(([a, b]) => p3([x + a, h, b])))
  const earth = mix(PALETTE.bark[s], '#6A5240', 0.5)
  return (
    <g strokeLinecap="round" fill="none">
      <ellipse cx={num(p3([x, 0, z])[0])} cy={num(p3([x, 0, z])[1])} rx={num(px(z) * 0.98)} ry={num(px(z) * 0.24)} fill={shade(earth, 0.62)} />
      <path d={GRIT.d('clod')} fill={shade(earth, 0.44)} />
      <path d={GRIT.d('clodLit')} fill={shade(earth, 0.88)} />
      <path d={GRIT.d('drop')} fill="#141018" opacity="0.5" />
      <path d={GRIT.d('pebble0')} fill={PALETTE.stoneDark[s]} />
      <path d={GRIT.d('pebble1')} fill={mix(PALETTE.stone[s], '#A08468', 0.3)} />
      <path d={GRIT.d('shine')} fill={PALETTE.stoneLight[s]} opacity="0.8" />
      <path d={GRIT.d('tuftMoss')} fill={PALETTE.moss[s]} />
      <path d={slab(0.02, 0.62)} fill="#141018" opacity="0.4" />
      <path d={slab(0.02, 0.52)} fill={PALETTE.stoneDark[s]} />
      <path d={slab(0.07, 0.5)} fill={PALETTE.stone[s]} />
      <path d={seg(p3([x - 0.5, 0.07, z - 0.5]), p3([x + 0.5, 0.07, z - 0.5]))} stroke={PALETTE.stoneLight[s]} strokeWidth="1.4" />
      <path d={GRIT.d('slabPit')} stroke={PALETTE.stoneDark[s]} strokeWidth="1.3" opacity="0.6" />
      <path d={samples(7).map((t, i) => blob(p3([x - 0.5 + t, 0.06, z - 0.5]), 5 + noise(i + 9800) * 5, 2, i, 0.6)).join('')} fill={PALETTE.moss[s]} />
      <StoneLantern s={s} base={p3([x, y + 0.07, z])} u={px(z) * 1.05} />
    </g>
  )
}

// Do lado direito, por trás da fileira: mata à sombra, entrevista entre o último pilar e o cedro.
const SHADE: Plant[] = ([['kashi', 8.4, 15.5, 1.7, 4.6], ['kashi', 6.7, 13, 1.1, 3.2], ['kashi', 6.1, 11.4, 0.9, 2.4], ['aoki', 5.85, 10.2, 0.6, 1.5], ['sasa', 5.6, 9.4, 0.5, 0.9], ['fern', 5.35, 8.5, 0.42, 0.4]] as [Kind, number, number, number, number][])
  .map(([kind, x, z, w, h], i) => ({ kind, base: p3([x, 0.05, z]), u: px(z), w, h, seed: 95000 + i * 3000, dim: 0.62 }))
export const ShadeSide = ({ s }: { s: Season }) => (
  <g>
    <path d={poly([...TUNNEL.map((g) => p3(spot(g, 1.5, 0))), [1290, 500], [1290, 712]])} fill={shade(PALETTE.moss[s], 0.3)} />
    {SHADE.map((plant) => <Shrub key={plant.seed} s={s} plant={plant} />)}
  </g>
)

export function BankSoil({ s }: { s: Season }) {
  const earth = mix(shade(PALETTE.moss[s], 0.5), '#3A2C22', 0.4)
  return (
    <g strokeLinecap="round" fill="none">
      <path d={STONES.d('groundSoft')} fill="#1E1A28" opacity="0.14" />
      <path d={STONES.d('ground')} fill="#1E1A28" opacity="0.3" />
      <path d={SOIL} fill={earth} />
      <path d={LITTER.d('dark')} fill={shade(earth, 0.6)} />
      <path d={LITTER.d('moss')} fill={shade(PALETTE.moss[s], 0.8)} />
      <path d={LITTER.d('leaf')} fill={['#B89A86', '#7A6A3C', '#C05A22', SNOW][s]} opacity="0.8" />
      {[0.86, 0.96, 1.06].map((k, t) => <path key={k} d={STONES.d(`face${t}`)} fill={shade(PALETTE.stone[s], k)} />)}
      <path d={STONES.d('top')} fill={PALETTE.stoneLight[s]} />
      <path d={STONES.d('pit')} stroke={PALETTE.stoneDark[s]} strokeWidth="1.2" opacity="0.6" />
      <path d={STONES.d('pitLit')} stroke={PALETTE.stoneLight[s]} strokeWidth="1.1" />
      <path d={STONES.d('moss')} fill={shade(PALETTE.moss[s], 0.85)} opacity="0.9" />
      <path d={STONES.d('joint')} stroke={shade(PALETTE.stoneDark[s], 0.55)} strokeWidth="1.3" />
      <path d={STONES.d('arris')} stroke={mix(PALETTE.stoneLight[s], PALETTE.light[s], 0.6)} strokeWidth="1.3" opacity="0.9" />
      {s === 3 && <path d={STONES.d('snow')} fill={SNOW} stroke={SNOW_SHADE} strokeWidth={num(0.6)} />}
    </g>
  )
}
export const BankPlants = ({ s }: { s: Season }) => <g>{ITEMS.map((item) => item.node(s))}</g>
