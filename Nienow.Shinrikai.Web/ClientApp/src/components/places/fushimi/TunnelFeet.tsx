import { blob, noise, num, shade, type Pt } from '../../battle/art'
import { lerp, mix, poly, seg } from '../fluelen/draw'
import { PALETTE, px, SNOW, SNOW_SHADE, speck, type Season } from './layout'
import { line, samples, shown, sink, skin, times, TUNNEL } from './Trail'
import { DUSK } from './Tunnel'

/**
 * Os pés da fileira da direita, de perto: mangas de ripas arqueadas com cintas de cobre cravejadas, sobre sapatas de pedra
 * com musgo, e o que o vento juntou no pé. Tudo sai num desenho só, depois dos portais: de cada pé só se desenha a parte
 * que o portal da frente deixa ver, e assim uma camada nunca passa por cima do vizinho.
 */
const TOP = 0.5
const NEAR = 20
// De perto e de longe em dois grupos: o fundo do túnel leva os mesmos traços mais apagados.
const FEET = [sink(), sink()]
const maple = ([x, y]: Pt, r: number, rot: number) => poly(samples(9, 0, 1.8 * Math.PI).map((a, i): Pt => {
  const k = i % 2 ? 0.42 : 1
  return [x + Math.cos(a + rot) * r * k, y + Math.sin(a + rot) * r * k * 0.5]
}))

TUNNEL.slice(1, NEAR + 1).forEach((g) => {
  const to = FEET[g.k > 5 ? 1 : 0]
  const q = 30000 + g.k * 90
  const u = px(g.c[2])
  // Corpo em barril: a manga alarga um dedo no meio.
  const f = (t: number, h: number) => skin(g, 1, g.r + 0.02 + 0.012 * Math.sin((Math.PI * h) / TOP))(t, h)
  const edge = shown(g, 1, g.r + 0.02)
  const end = (h: number) => Math.max(0.06, edge(h) - 0.015)
  // Faixa da pele entre dois t, aparada onde o vizinho começa.
  const strip = (t0: number, t1: number, h0: number, h1: number) => {
    const hs = samples(5, h0, h1)
    return poly([...hs.map((h) => f(Math.min(t0, end(h)), h)), ...hs.reverse().map((h) => f(Math.min(t1, end(h)), h))])
  }
  to.put('lit', strip(0.08, 0.3, 0.07, TOP - 0.01))
  to.put('glow', strip(0.14, 0.22, 0.09, TOP - 0.03))
  to.put('shade', strip(0.44, 1, 0.05, TOP))
  to.put('deep', strip(0.62, 1, 0.05, TOP))
  to.put('occlude', poly([...samples(5, 0.05, TOP).map((h) => f(end(h) * 0.72, h)), ...samples(5, TOP, 0.05).map((h) => f(end(h), h))]))
  samples(g.k > 12 ? 5 : 9, 0.05, 0.95).forEach((t, i) => {
    if (t > end(0.3)) return
    to.put('stave', seg(f(t, 0.06), f(t, TOP - 0.008 - noise(q + i) * 0.012)))
    to.put('staveLit', seg(f(t + 0.022, 0.08 + noise(q + i + 9) * 0.04), f(t + 0.022, TOP - 0.03)))
    // Ripa lascada no pé, onde a umidade come a madeira.
    if (noise(q + i + 20) < 0.45) to.put('rot', poly([f(t + 0.01, 0.05), f(t + 0.075, 0.05), f(t + 0.06, 0.1 + noise(q + i + 30) * 0.06), f(t + 0.035, 0.08), f(t + 0.02, 0.13 + noise(q + i + 40) * 0.05)]))
  })
  to.put('mouth', line(samples(8, 0, end(TOP)).map((t) => f(t, TOP))))
  ;[0.16, 0.4].forEach((h, n) => {
    const ring = skin(g, 1, g.r + 0.038)
    const last = end(h)
    const ts = samples(8, 0, last)
    to.put('strap', poly([...ts.map((t) => ring(t, h)), ...[...ts].reverse().map((t) => ring(t, h + 0.052))]))
    to.put('strapLit', line(samples(5, 0.03, Math.min(0.42, last)).map((t) => ring(t, h + 0.046))))
    to.put('strapShade', line(ts.map((t) => ring(t, h - 0.008))))
    samples(5, 0.09, 0.86).filter((t) => t < last - 0.03 && g.k < 13).forEach((t) => {
      to.put('stud', speck(ring(t, h + 0.026)))
      to.put('studLit', speck(ring(t - 0.012, h + 0.032)))
    })
    // Verdete que escorre dos cravos.
    times(3, (i) => {
      const t = 0.08 + noise(q + 50 + n * 4 + i) * 0.5
      if (t < last) to.put('verdigris', seg(ring(t, h), f(t, h - 0.03 - noise(q + 60 + i) * 0.07)))
    })
  })
  // Sapata: casco baixo, claro no ombro esquerdo, com furos de ponteiro, trinca e a beira gasta.
  const dome = (t: number, v: number) => skin(g, 1, 0.21 + 0.1 * Math.cos((v * Math.PI) / 2))(t, 0.1 * Math.sin((v * Math.PI) / 2))
  const rest = Math.min(0.74, end(0.1) + 0.12)
  const arc = (v: number, t1 = rest) => samples(8, 0, t1).map((t) => dome(t, v))
  to.put('stoneLit', poly([...arc(0.9, 0.42), ...arc(0.42, 0.36).reverse()]))
  to.put('stoneShade', poly([...arc(0.3), ...arc(0).reverse()]))
  to.put('contact', line(arc(0)))
  to.put('collar', line(arc(1)))
  times(14, (i) => to.put(i % 3 ? 'pit' : 'pitLit', speck(dome(0.03 + noise(q + 100 + i) * rest * 0.94, 0.1 + noise(q + 120 + i) * 0.7))))
  if (noise(q + 140) < 0.6) to.put('crack', line([dome(0.22, 0.95), dome(0.25, 0.6), dome(0.21, 0.35), dome(0.24, 0)]))
  times(5, (i) => {
    const c = dome(0.04 + noise(q + 150 + i) * rest * 0.9, noise(q + 160 + i) * 0.5)
    to.put('moss', blob(c, (0.018 + noise(q + 170 + i) * 0.03) * u, 0.013 * u, q + i, 0.7))
    to.put('mossLit', blob([c[0] - 0.007 * u, c[1] - 0.005 * u], 0.012 * u, 0.006 * u, q + i, 0.7))
  })
  // Folhas presas entre a sapata e a sarjeta, umas sobre as outras, cada uma com a sua sombra.
  times(g.k > 12 ? 4 : 9, (i) => {
    const [x, y] = dome(0.02 + noise(q + 200 + i) * rest * 0.55, -0.12)
    const c: Pt = [x - (noise(q + 210 + i) - 0.3) * 0.09 * u, y + noise(q + 220 + i) * 0.03 * u]
    const r = (0.034 + noise(q + 230 + i) * 0.022) * u
    to.put('drop', blob([c[0] + 0.012 * u, c[1] + 0.012 * u], r * 0.9, r * 0.4, q + i, 0.4))
    to.put(`leaf${i % 3}`, maple(c, r, noise(q + 240 + i) * 6))
    to.put('petal', blob(c, r * 0.6, r * 0.28, q + i, 0.3, noise(q + 250 + i) * 80))
  })
  // A neve abraça o ombro da sapata: lombo claro em cima, a barriga azulada na beira rota.
  const hem = Math.min(rest, end(0.1) * 0.8)
  const drape = (low: number) => poly([...samples(8, 0.06, hem).map((t) => lerp(dome(t, 1), dome(t, 0), -0.4)), ...samples(12, hem, 0).map((t, i) => dome(t, low + noise(q + i + 280) * 0.3))])
  to.put('snowShade', drape(0.12))
  to.put('snow', drape(0.36))
})

export function TunnelFeet({ s }: { s: Season }) {
  const black = PALETTE.black[s]
  return (
    <g strokeLinecap="round" fill="none">
      {[1, 0].map((n) => {
        const art = FEET[n]
        const dark = (color: string) => mix(color, DUSK, n ? 0.46 : 0.2)
        const w = (k: number) => num(k * (n ? 0.66 : 1))
        return (
          <g key={n}>
            <path d={art.d('stoneShade')} fill={DUSK} opacity="0.42" />
            <path d={art.d('stoneLit')} fill={dark(PALETTE.stoneLight[s])} opacity="0.8" />
            <path d={art.d('contact') + art.d('collar')} stroke="#120C12" strokeWidth={w(1.6)} opacity="0.55" />
            <path d={art.d('pit') + art.d('crack')} stroke={dark(PALETTE.stoneDark[s])} strokeWidth={w(1.1)} />
            <path d={art.d('moss')} fill={dark(shade(PALETTE.moss[s], 0.75))} />
            <path d={art.d('mossLit') + art.d('pitLit')} fill={dark(PALETTE.moss[s])} />
            <path d={art.d('lit')} fill={mix(black, PALETTE.light[s], 0.24)} opacity={n ? 0.5 : 0.85} />
            <path d={art.d('glow')} fill={mix(black, PALETTE.light[s], 0.46)} opacity={n ? 0.35 : 0.6} />
            <path d={art.d('shade') + art.d('deep')} fill="#0E0A10" opacity="0.42" />
            <path d={art.d('stave')} stroke="#0C080C" strokeWidth={w(1)} opacity="0.85" />
            <path d={art.d('staveLit')} stroke={mix(black, PALETTE.air[s], 0.4)} strokeWidth={w(0.6)} opacity="0.6" />
            <path d={art.d('rot')} fill={dark('#7C6A58')} />
            <path d={art.d('strapShade')} stroke="#0C080C" strokeWidth={w(1.8)} opacity="0.6" />
            <path d={art.d('strap')} fill={dark('#7A4E34')} />
            <path d={art.d('verdigris')} stroke={dark('#5E8A78')} strokeWidth={w(1)} opacity="0.6" />
            <path d={art.d('strapLit') + art.d('mouth')} stroke={dark('#D8A074')} strokeWidth={w(0.9)} opacity="0.8" />
            <path d={art.d('stud')} stroke={dark('#A8744C')} strokeWidth={w(2.4)} />
            <path d={art.d('studLit')} stroke={dark('#F2C89C')} strokeWidth={w(0.9)} />
            <path d={art.d('occlude')} fill={DUSK} opacity="0.4" />
            {(s === 0 || s === 2) && <path d={art.d('drop')} fill="#120C12" opacity="0.4" />}
            {s === 0 && <path d={art.d('petal')} fill={dark('#FADCE4')} />}
            {s === 2 && ['#B02414', '#E05A1C', '#EAA62C'].map((c, t) => <path key={c} d={art.d(`leaf${t}`)} fill={dark(c)} />)}
            {s === 3 && <path d={art.d('snowShade')} fill={mix(SNOW_SHADE, DUSK, n ? 0.42 : 0.26)} />}
            {s === 3 && <path d={art.d('snow')} fill={mix(SNOW, DUSK, n ? 0.34 : 0.18)} />}
          </g>
        )
      })}
    </g>
  )
}
