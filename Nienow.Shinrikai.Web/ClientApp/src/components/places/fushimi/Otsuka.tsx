import { blob, noise, num, shade, type Pt } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { PALETTE, px, SNOW, SNOW_SHADE, type Season } from './layout'
import { crust, stoneTones } from './stone'
import { Shrub, type Kind, type Plant } from './Plants'
import { line, samples, sink, times, type Sink } from './Trail'

/**
 * Os otsuka do monte Inari: altares de pedra que as confrarias ergueram na mata, cada um com a pedra do seu deus cingida
 * por shimenawa, torii em miniatura encostados nela, um par de raposas de babador e lanterninhas. Em centímetros, com a
 * origem no pé; o musgo e o mato já tomaram os cantos.
 */
type Site = { at: Pt; z: number; seed: number; flip: 1 | -1; name: string; tall: number; gates: [number, number, number, number][]; plants: [Kind, number, number, number, number][] }
const SITES: Site[] = [
  { at: [889, 259], z: 36, seed: 400, flip: 1, name: '末廣大神', tall: 128, gates: [[-44, -62, 48, -0.08], [-29, -62, 34, 0.13], [41, -62, 38, 0.17], [66, -39, 30, 0.1], [0, -9, 92, 0.012]], plants: [['fern', -1.5, 0.05, 0.5, 0.5], ['azalea', 1.7, 0.1, 0.55, 0.6], ['sasa', 0.95, 0.16, 0.36, 0.34]] },
  { at: [722, 208], z: 50, seed: 900, flip: -1, name: '白菊大神', tall: 96, gates: [[42, -62, 46, -0.1], [58, -62, 34, 0.12], [-34, -9, 62, -0.03], [-58, -4, 50, 0.08]], plants: [['sasa', -1.4, 0.1, 0.5, 0.5], ['azalea', 1.5, 0.1, 0.5, 0.5]] },
]

// Fiada de pedras brutas entre x0 e x1: cada uma com a cara clara em cima e a sombra na junta de baixo.
function course(to: Sink, x0: number, x1: number, y0: number, y1: number, seed: number) {
  to.put('joint', poly([[x0, y0], [x1, y0], [x1 - 2, y1], [x0 + 2, y1]]))
  for (let x = x0, i = 0; x < x1 - 4; i++) {
    const w = Math.min(x1 - x, 17 + noise(seed + i) * 20)
    const j = (n: number) => (noise(seed + i * 9 + n) - 0.5) * 3.4
    const [a, b] = [x + 1.2, x + w - 1.2]
    to.put(`rock${Math.floor(noise(seed + i * 3) * 3)}`, poly([[a + j(1), y0 - 1], [b + j(2), y0 - 1], [b, y0 + (y1 - y0) * 0.5 + j(3)], [b - 2 + j(4), y1 + 1], [a + 2, y1 + 1 + j(5) * 0.3], [a, y0 + (y1 - y0) * 0.55]]))
    to.put('rockLit', line([[a + 2, y1 + 2], [b - 4, y1 + 2]]))
    x += w
  }
}

// Pedra em pé, de contorno bruto: corpo, o lado da sombra e as cristas do lascado.
function monolith(to: Sink, cx: number, foot: number, w: number, h: number, seed: number) {
  const edge = (side: number) => samples(6).map((t, i): Pt => [cx + side * w * (0.94 - 0.34 * t ** 2.4 + (noise(seed + i + side) - 0.5) * 0.12), foot - h * t])
  const [left, right] = [edge(-1), edge(1)]
  const top: Pt = [cx - w * 0.12, foot - h * 1.06]
  to.put('stone', poly([...left, top, ...[...right].reverse()]))
  to.put('stoneShade', poly([[cx + w * 0.42, foot], ...samples(5).map((t, i): Pt => [cx + w * (0.44 - 0.2 * t + (noise(seed + 20 + i) - 0.5) * 0.14), foot - h * t]), ...[...right].reverse()]))
  to.put('stoneLit', poly([...left, ...[...left].reverse().map(([x, y], i): Pt => [x + w * (0.16 + noise(seed + 30 + i) * 0.1), y])]))
  times(5, (i) => {
    const [x, y] = [cx + (noise(seed + 40 + i) - 0.5) * w * 1.2, foot - h * (0.12 + noise(seed + 50 + i) * 0.8)]
    to.put('score', line([[x, y], [x + 3 + noise(seed + i) * 5, y + 4], [x + 2, y + 10 + noise(seed + i + 3) * 8]]))
  })
  to.put('moss', crust([cx - w * 0.2, foot - h * 1.0], w * 0.7, h * 0.05, seed + 60, 7), crust([cx + w * 0.5, foot - 3], w * 0.7, 5, seed + 70, 6))
}

// Torii em miniatura, de tábua pintada, com o tombo que o tempo lhe deu.
function mini(to: Sink, cx: number, foot: number, h: number, tilt: number) {
  const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)]
  const q = (u: number, v: number): Pt => [cx + (u * cos + v * sin) * h, foot - (v * cos - u * sin) * h]
  const bar = (a: number, v0: number, v1: number, sag = 0) => poly([...samples(6, -a, a).map((u) => q(u, v0 + sag * (u / a) ** 2)), ...samples(6, a, -a).map((u) => q(u * 1.03, v1 + sag * (u / a) ** 2))])
  to.put('miniCast', poly([q(-0.3, 0), q(0.42, 0), q(0.62, 0.1), q(-0.1, 0.1)]))
  ;[-0.36, 0.36].forEach((u) => {
    to.put('mini', poly([q(u - 0.05, 0), q(u + 0.05, 0), q(u * 0.94 + 0.045, 0.86), q(u * 0.94 - 0.045, 0.86)]))
    to.put('miniShade', poly([q(u + 0.012, 0), q(u + 0.05, 0), q(u * 0.94 + 0.045, 0.86), q(u * 0.94 + 0.01, 0.86)]))
    to.put('miniInk', poly([q(u - 0.058, 0), q(u + 0.058, 0), q(u + 0.055, 0.14), q(u - 0.055, 0.14)]))
  })
  to.put('mini', bar(0.5, 0.62, 0.69), bar(0.58, 0.84, 0.95, 0.05), poly([q(-0.035, 0.69), q(0.035, 0.69), q(0.035, 0.84), q(-0.035, 0.84)]))
  to.put('miniShade', bar(0.57, 0.84, 0.875, 0.05))
  to.put('miniInk', bar(0.63, 0.94, 1.01, 0.055))
  to.put('miniSnow', bar(0.62, 1, 1.09, 0.055))
}

// Raposinha sentada, de barro caiado, virada para dir: cauda erguida, orelhas em pé e o babador vermelho.
function fox(to: Sink, cx: number, foot: number, h: number, dir: number) {
  const q = (u: number, v: number) => `${num(cx + u * dir * h)} ${num(foot - v * h)}`
  to.put('fox', `M${q(-0.24, 0)}C${q(-0.34, 0.24)} ${q(-0.16, 0.42)} ${q(-0.02, 0.56)}L${q(0.02, 0.76)}L${q(-0.01, 1)}L${q(0.09, 0.86)}L${q(0.16, 0.99)}L${q(0.18, 0.8)}L${q(0.38, 0.66)}L${q(0.36, 0.61)}L${q(0.2, 0.6)}C${q(0.2, 0.42)} ${q(0.17, 0.2)} ${q(0.2, 0.05)}L${q(0.26, 0)}Z`)
  to.put('fox', `M${q(-0.18, 0.04)}C${q(-0.56, 0.12)} ${q(-0.5, 0.56)} ${q(-0.34, 0.92)}C${q(-0.24, 0.66)} ${q(-0.12, 0.44)} ${q(-0.14, 0.1)}Z`)
  to.put('foxShade', `M${q(0.2, 0.6)}C${q(0.2, 0.42)} ${q(0.17, 0.2)} ${q(0.2, 0.05)}L${q(0.26, 0)}H${num(cx + 0.06 * dir * h)}C${q(0.1, 0.24)} ${q(0.08, 0.44)} ${q(0.1, 0.58)}Z`)
  to.put('foxLine', `M${q(-0.2, 0.02)}C${q(-0.24, 0.24)} ${q(-0.02, 0.28)} ${q(0, 0.02)}M${q(0.1, 0.02)}V${num(foot - 0.3 * h)}`)
  to.put('foxEye', `M${q(0.17, 0.76)}L${q(0.23, 0.74)}`)
  to.put('bib', `M${q(-0.04, 0.55)}L${q(0.21, 0.6)}L${q(0.24, 0.36)}Q${q(0.12, 0.28)} ${q(0.01, 0.38)}Z`)
}

// Lanterninha de pedra: base, haste, casa da luz e chapéu de quatro águas.
function toro(to: Sink, cx: number, foot: number, h: number) {
  const block = (a0: number, v0: number, a1: number, v1: number) => {
    to.put('stone', poly([[cx - a0 * h, foot - v0 * h], [cx + a0 * h, foot - v0 * h], [cx + a1 * h, foot - v1 * h], [cx - a1 * h, foot - v1 * h]]))
    to.put('stoneShade', poly([[cx + a0 * h * 0.3, foot - v0 * h], [cx + a0 * h, foot - v0 * h], [cx + a1 * h, foot - v1 * h], [cx + a1 * h * 0.3, foot - v1 * h]]))
  }
  block(0.24, 0, 0.18, 0.12)
  block(0.09, 0.12, 0.08, 0.5)
  block(0.12, 0.5, 0.2, 0.58)
  block(0.14, 0.58, 0.14, 0.76)
  block(0.3, 0.76, 0.06, 0.93)
  block(0.05, 0.93, 0.02, 1.02)
  to.put('pane', poly([[cx - 0.07 * h, foot - 0.62 * h], [cx + 0.07 * h, foot - 0.62 * h], [cx + 0.07 * h, foot - 0.73 * h], [cx - 0.07 * h, foot - 0.73 * h]]))
  to.put('snow', blob([cx, foot - 0.86 * h], 0.27 * h, 0.07 * h, cx + 9, 0.4))
  to.put('moss', crust([cx - 0.12 * h, foot - 0.8 * h], 0.12 * h, 2, cx + 40, 4))
}

function altar({ seed, flip, tall, gates }: Site) {
  const to = sink()
  course(to, -116, 116, 0, -17, seed)
  course(to, -112, 112, -17, -33, seed + 60)
  course(to, -70, 70, -37, -58, seed + 120)
  // Tampos de laje, e os degraus do meio por onde se chega para acender a vela.
  ;[[118, -33], [73, -58]].forEach(([a, y]) => {
    to.put('slab', poly([[-a, y], [a, y], [a - 3, y - 5], [-a + 3, y - 5]]))
    to.put('slabLit', poly([[-a + 3, y - 5], [a - 3, y - 5], [a - 9, y - 9], [-a + 9, y - 9]]))
    to.put('snow', poly([...samples(12, -a, a).map((x, i): Pt => [x, y - 2 + noise(seed + i + a) * 3]), ...samples(12, a - 6, -a + 6).map((x, i): Pt => [x, y - 11 - noise(seed + i * 3 + a) * 4])]))
  })
  ;[[24, 0, 11], [22, -11, 11], [20, -22, 11]].forEach(([a, y, h]) => {
    to.put('slab', poly([[-a, y], [a, y], [a, y - h], [-a, y - h]]))
    to.put('slabLit', poly([[-a, y - h + 3], [a, y - h + 3], [a - 1, y - h], [-a + 1, y - h]]))
  })
  monolith(to, -47 * flip, -64, 15, 62, seed + 200)
  monolith(to, 50 * flip, -64, 13, 48, seed + 260)
  monolith(to, 0, -64, 29, tall, seed + 300)
  // Shimenawa na cintura da pedra, com as tiras de papel.
  const rope = (x: number, dy = 0): Pt => [x, -112 + 7 * (1 - (x / 29) ** 2) + dy]
  to.put('rope', line(samples(10, -29, 29).map((x) => rope(x))))
  to.put('ropeTwist', samples(11, -27, 26).map((x) => seg(rope(x, -3), rope(x + 3, 3))).join(''))
  ;[-15, 1, 17].forEach((x) => to.put('paper', `M${num(x)} ${num(rope(x)[1])}l5 5l-5 4l6 5l-5 5`))
  ;[-27, 27].forEach((x) => to.put('tassel', ...samples(3).map((t) => seg(rope(x), [x + (t - 0.5) * 7, -93]))))
  gates.forEach(([x, y, h, tilt]) => mini(to, x, y, h, tilt))
  fox(to, -88, -42, 40, 1)
  fox(to, 90, -42, 40, -1)
  toro(to, -134, 4, 78)
  toro(to, 136, 4, 72)
  // Oferendas no degrau de cima: dois copos de saquê, a botija e a vela.
  ;[-16, 15].forEach((x) => to.put('cup', poly([[x - 3.4, -70], [x + 3.4, -70], [x + 2.4, -63], [x - 2.4, -63]])))
  to.put('cup', poly([[22, -63], [29, -63], [30, -72], [27, -77], [27, -82], [24, -82], [24, -77], [21, -72]]))
  to.put('flame', blob([-24, -76], 1.4, 3, seed, 0.2))
  // Musgo que escorre das juntas e capim no pé.
  times(13, (i) => to.put('moss', crust([(noise(seed + 400 + i) * 2 - 1) * 112, -(noise(seed + 420 + i) ** 1.6) * 58], 7 + noise(seed + 440 + i) * 10, 3 + noise(seed + 460 + i) * 3, seed + i * 20, 6)))
  times(5, (i) => to.put('hang', line(samples(4).map((t): Pt => [-60 + i * 31 + Math.sin(t * 5 + i) * 3, -40 + t * (16 + noise(seed + 480 + i) * 18)]))))
  times(46, (i) => {
    const x = (noise(seed + 500 + i) * 2 - 1) * 146
    to.put('grass', `M${num(x)} 6q${num((noise(seed + 550 + i) - 0.5) * 5)} -9 ${num((noise(seed + 600 + i) - 0.5) * 14)} ${num(-12 - noise(seed + 650 + i) * 12)}`)
  })
  times(16, (i) => to.put('litter', blob([(noise(seed + 700 + i) * 2 - 1) * 108, noise(seed + 720 + i) < 0.5 ? -39 : -2], 3, 1.5, seed + i, 0.5)))
  return to
}
const ALTARS = SITES.map((site, i) => {
  const u = px(site.z)
  const plants = site.plants.map(([kind, x, y, w, h], n): Plant => ({ kind, base: [site.at[0] + x * u, site.at[1] + y * u], u, w, h, seed: 300000 + i * 9000 + n * 2500, far: 0.1 + i * 0.05 }))
  return { ...site, u, plants, art: altar(site), veil: 0.08 + i * 0.07 }
})

export function Otsuka({ s }: { s: Season }) {
  return (
    <g>
      {ALTARS.map(({ at: [x, y], u, plants, art, veil, seed, name, tall }) => {
        const far = (color: string) => mix(color, PALETTE.air[s], veil)
        const t = stoneTones(s)
        const red = far(PALETTE.vermilion[s])
        const moss = far(shade(PALETTE.moss[s], 0.78))
        return (
          <g key={seed}>
            <g transform={`translate(${x} ${y}) scale(${(u / 100).toFixed(3)})`} fill="none" strokeLinecap="round">
              <ellipse cx="16" cy="2" rx="164" ry="12" fill="#1A1A22" opacity="0.4" />
              <path d={art.d('joint')} fill={far(t.pit)} />
              {[t.shade, t.half, t.base].map((c, k) => <path key={c} d={art.d(`rock${k}`)} fill={far(shade(c, 0.86))} />)}
              <path d={art.d('rockLit')} stroke={far(t.lit)} strokeWidth="1.6" opacity="0.7" />
              <path d={art.d('stone') + art.d('slab')} fill={far(t.half)} />
              <path d={art.d('stoneShade')} fill={far(t.deep)} opacity="0.75" />
              <path d={art.d('stoneLit') + art.d('slabLit')} fill={far(t.lit)} opacity="0.85" />
              <path d={art.d('score')} stroke={far(t.pit)} strokeWidth="1.7" opacity="0.75" />
              {/* O nome do deus, gravado de alto a baixo. */}
              <text textAnchor="middle" fontSize={tall * 0.145} fontFamily="serif" fontWeight="700" fill={far(t.pit)}>
                {[...name].map((c, k) => <tspan key={k} x="-1" y={-64 - tall * (0.84 - k * 0.15)}>{c}</tspan>)}
              </text>
              <path d={art.d('moss')} fill={moss} opacity={s === 3 ? 0.6 : 0.95} />
              <path d={art.d('hang')} stroke={moss} strokeWidth="3" />
              <path d={art.d('rope')} stroke={far('#C4A462')} strokeWidth="6.5" />
              <path d={art.d('ropeTwist') + art.d('tassel')} stroke={far('#8A6C3C')} strokeWidth="1.3" />
              <path d={art.d('paper')} stroke="#FDFCF6" strokeWidth="3.6" strokeLinecap="butt" />
              <path d={art.d('pane')} fill="#3A3230" />
              <path d={art.d('miniCast')} fill="#1A1A22" opacity="0.4" />
              <path d={art.d('mini')} fill={red} />
              <path d={art.d('miniShade')} fill={far(PALETTE.vermilionDark[s])} opacity="0.75" />
              <path d={art.d('miniInk')} fill={far(PALETTE.black[s])} />
              <path d={art.d('fox')} fill={far('#F4F0E6')} stroke={far(t.deep)} strokeWidth="1" />
              <path d={art.d('foxShade')} fill={far(t.shade)} opacity="0.7" />
              <path d={art.d('foxLine')} stroke={far(t.deep)} strokeWidth="1.2" />
              <path d={art.d('foxEye')} stroke="#3A2020" strokeWidth="1.8" />
              <path d={art.d('bib')} fill={shade(red, 0.92)} />
              <path d={art.d('cup')} fill="#FBFAF4" />
              <path d={art.d('flame')} fill="#FFC45A" />
              <path d={art.d('grass')} stroke={moss} strokeWidth="1.8" />
              {s !== 1 && s !== 3 && <path d={art.d('litter')} fill={s ? '#C8421E' : '#F8D4DE'} />}
              {s === 3 && <path d={art.d('snow') + art.d('miniSnow')} fill={SNOW} stroke={SNOW_SHADE} strokeWidth="0.8" />}
            </g>
            {plants.map((plant) => <Shrub key={plant.seed} s={s} plant={plant} />)}
          </g>
        )
      })}
    </g>
  )
}
