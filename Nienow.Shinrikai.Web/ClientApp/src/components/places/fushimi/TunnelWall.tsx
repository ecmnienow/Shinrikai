import { blob, noise, num, shade, type Pt } from '../../battle/art'
import { mix, poly } from '../fluelen/draw'
import { PALETTE, px, speck, type Season } from './layout'
import { line, samples, shown, sink, skin, times, TUNNEL, type Gate } from './Trail'
import { DUSK } from './Tunnel'

/**
 * A fileira da esquerda vista por fora. De cada pilar só aparece uma fresta, e o volume tem de caber nela: a beira que
 * vira para longe, a fita de sol, o vermelho pleno e a sombra funda onde o pilar da frente encosta. A idade de cada um
 * muda a cor inteira: uns ainda vivos, outros caiados pelo sol, outros remendados até a metade.
 */
const HIGH = 3
const WALL = sink()

function plank(g: Gate) {
  const to = WALL
  const q = 40000 + g.k * 130
  const u = px(g.c[2])
  const skinAt = skin(g, -1)
  const edge = shown(g, -1)
  // v de 0 a 1 ao longo da fresta, e não do pilar inteiro.
  const f = (v: number, h: number) => skinAt(edge(h) * v, h)
  const strip = (v0: number, v1: number, h0 = 0.48, h1 = HIGH, wave = 0) => {
    const hs = samples(8, h0, h1)
    return poly([...hs.map((h, i) => f(v0 + wave * (noise(q + i) - 0.5), h)), ...hs.reverse().map((h, i) => f(v1 + wave * (noise(q + 20 + i) - 0.5), h))])
  }
  const tone = Math.floor(noise(q + 1) * 4)
  if (tone < 3) to.put(`age${tone}`, strip(0, 1))
  to.put('rim', strip(0, 0.13))
  to.put('sun', strip(0.2, 0.46, 0.9 + noise(q + 2) * 0.5, 2.7, 0.08))
  to.put('spark', strip(0.27, 0.36, 1.2 + noise(q + 3) * 0.7, 2.3 + noise(q + 4) * 0.3, 0.06))
  to.put('turn', strip(0.66, 1))
  to.put('crease', strip(0.86, 1))
  // Demão nova até a altura do braço, com a borda do pincel.
  if (g.k % 4 === 1) {
    const top = 1.3 + noise(q + 5) * 0.5
    to.put('coat', poly([...samples(6).map((v, i) => f(v, top + noise(q + 6 + i) * 0.12)), f(1, 0.5), f(0, 0.5)]))
  }
  times(5, (i) => {
    const [v, h, len] = [0.1 + noise(q + 30 + i) * 0.75, 0.7 + noise(q + 36 + i) * 1.7, 0.2 + noise(q + 42 + i) * 0.7]
    to.put(i % 3 ? 'grain' : 'grainLit', line(samples(5).map((t, j) => f(v + (noise(q + 48 + i * 6 + j) - 0.5) * 0.06, Math.min(HIGH, h + len * t)))))
  })
  if (noise(q + 80) < 0.5) {
    const [v, h] = [0.3 + noise(q + 81) * 0.35, 0.9 + noise(q + 82) * 1.2]
    to.put('rift', poly([f(v, h), f(v + 0.09, h + 0.2), f(v + 0.05, h + 0.48), f(v + 0.02, h + 0.24)]))
  }
  times(4, (i) => {
    const c = f(0.15 + noise(q + 90 + i) * 0.6, 0.75 + noise(q + 95 + i) ** 2 * 1.9)
    const [rx, ry] = [(0.008 + noise(q + 100 + i) * 0.012) * u, (0.025 + noise(q + 105 + i) * 0.05) * u]
    to.put('chipLip', blob([c[0] - 0.5, c[1] - 0.4], rx * 1.4, ry * 1.15, q + i, 0.8))
    to.put('chip', blob(c, rx, ry, q + i, 0.8))
  })
  // Chuva que escorre da ponta da nuki, e o verde que sobe do canteiro.
  times(3, (i) => to.put('drip', line(samples(3).map((t) => f(0.2 + i * 0.25 + noise(q + 110 + i + t) * 0.05, 3 - t * (0.25 + noise(q + 114 + i) * 0.8))))))
  to.put('damp', poly([...samples(6).map((v, i) => f(v, 0.86 + noise(q + 120 + i) * 0.3)), f(1, 0.4), f(0, 0.4)]))
  times(6, (i) => to.put('algae', speck(f(0.1 + noise(q + 130 + i) * 0.8, 0.5 + noise(q + 136 + i) ** 1.6 * 0.8))))
  // Cavilha da nuki.
  to.put('peg', speck(f(0.55, 2.88)))
}
TUNNEL.slice(1).forEach(plank)

/*
 * Sombra do mato na parte de baixo da fileira: folhas soltas e raminhos inclinados com o sol, mais cerrados perto do
 * canteiro. Cai por cima de todos os pilares, e as juntas entre eles a quebram.
 */
times(150, (i) => {
  const g = TUNNEL[1 + Math.floor(noise(i + 41900) ** 1.3 * 13)]
  const h = 0.7 + noise(i + 42100) ** 1.8 * 1.5
  const [x, y] = skin(g, -1)(shown(g, -1)(h) * noise(i + 42300), h)
  const u = px(g.c[2])
  WALL.put('leafShade', blob([x, y], (0.035 + noise(i + 42500) * 0.03) * u, 0.016 * u, i, 0.4, -50 + noise(i + 42700) * 70))
  if (i % 6 === 0) WALL.put('stemShade', `M${num(x)} ${num(y)}q${num(0.08 * u)} ${num(-0.1 * u)} ${num(0.1 * u)} ${num(-0.3 * u)}`)
})
// Sombra comprida de cada lanterna, deitada nos pilares que vêm atrás do dela.
TUNNEL.filter((g) => g.k % 7 === 3).forEach((g) => {
  const at = (a: number, h: number): Pt => {
    const [x, y] = skin(g, -1)(0.1, h)
    return [x + a * px(g.c[2]), y]
  }
  WALL.put('lampShade', poly([at(0.01, 2.62), at(0.13, 2.44), at(0.13, 2.36), at(0.1, 2.34), at(0.09, 2.08), at(0.03, 2.05), at(-0.02, 2.14), at(-0.02, 2.44), at(-0.06, 2.46)]))
})

export function TunnelWall({ s }: { s: Season }) {
  const [red, lit, deep] = [PALETTE.vermilion[s], PALETTE.vermilionLight[s], PALETTE.vermilionDark[s]]
  const sun = [0.85, 1, 0.95, 0.55][s]
  const wash = ['#C8361A', mix(lit, '#E8B08A', 0.6), shade(red, 0.8)]
  return (
    <g strokeLinecap="round" fill="none">
      {wash.map((c, t) => <path key={c} d={WALL.d(`age${t}`)} fill={c} opacity={[0.5, 0.42, 0.5][t]} />)}
      <path d={WALL.d('coat')} fill={mix(red, '#F0401C', 0.4)} opacity="0.55" />
      <path d={WALL.d('sun')} fill={mix(lit, PALETTE.light[s], 0.18)} opacity={0.5 * sun} />
      <path d={WALL.d('spark')} fill={PALETTE.light[s]} opacity={0.4 * sun} />
      <path d={WALL.d('grain') + WALL.d('drip')} stroke={deep} strokeWidth="0.6" opacity="0.5" />
      <path d={WALL.d('grainLit')} stroke={mix(lit, PALETTE.light[s], 0.4)} strokeWidth="0.6" opacity="0.7" />
      <path d={WALL.d('chipLip')} fill={mix(red, PALETTE.light[s], 0.5)} opacity="0.8" />
      <path d={WALL.d('chip')} fill="#8A7464" />
      <path d={WALL.d('rift')} fill={shade(deep, 0.45)} />
      <path d={WALL.d('damp')} fill={shade(deep, 0.6)} opacity="0.4" />
      <path d={WALL.d('algae')} stroke={shade(PALETTE.moss[s], 0.8)} strokeWidth="1.8" opacity="0.6" />
      <path d={WALL.d('leafShade')} fill={DUSK} opacity={[0.3, 0.36, 0.26, 0.14][s]} />
      <path d={WALL.d('stemShade')} stroke={DUSK} strokeWidth="1" opacity={0.28 * sun} />
      <path d={WALL.d('lampShade')} fill={deep} opacity={0.5 * sun} />
      <path d={WALL.d('rim')} fill={deep} opacity="0.34" />
      <path d={WALL.d('turn')} fill={deep} opacity="0.42" />
      <path d={WALL.d('crease')} fill={DUSK} opacity="0.62" />
      <path d={WALL.d('peg')} stroke={shade(deep, 0.6)} strokeWidth="1.6" />
    </g>
  )
}
