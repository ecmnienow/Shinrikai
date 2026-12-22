import { noise, num, shade, type Pt } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { PALETTE, px, SNOW, SNOW_SHADE, speck, type Season } from './layout'
import { at, CLIMB, GATES, line, samples, sink, type Gate, type Sink } from './Trail'

/**
 * As lanternas elétricas da trilha: uma cúpula de vidro com grade de ferro sob um chapéu de chapa esmaltada, pendurada
 * num braço curvo aparafusado por fora do pilar da esquerda, com o eletroduto que desce da nuki. LAMPS são os centros
 * do vidro, onde a noite põe o brilho.
 */
const centre = (g: Gate) => at(g, -1.74, 2.62)
// Na subida, o portal da frente encobre muito pilar: só leva lanterna o que mostra a dele.
const seen = (g: Gate) => {
  const [x, y] = centre(g)
  return CLIMB.every((o) => {
    const [[x0, y0], [x1, y1]] = [at(o, -2.2, o.tall + 0.3), at(o, 2.2, o.tall + 0.3)]
    return o.k >= g.k || x < x0 - 2 || x > x1 + 2 || y < Math.min(y0, y1) - 3
  })
}
const LIT_GATES = GATES.filter((g) => (g.k < CLIMB[0].k ? g.k % 7 === 3 : g.k % 2 === 0 && seen(g)))
export const LAMPS: Pt[] = LIT_GATES.map(centre)

const WIDE = 0.17
function near(to: Sink, g: Gate) {
  const [x, y] = centre(g)
  const k = px(g.c[2])
  // Em metros, a partir do centro do vidro: u para a direita (o pilar fica a 0,2), v para cima.
  const q = (u: number, v: number): Pt => [x + u * k, y - v * k]
  const arc = (r: number, v: number, dip: number, u0 = -1, u1 = 1) => samples(10, u0, u1).map((t) => q(r * t, v - dip * Math.sqrt(1 - t * t)))
  const band = (r0: number, v0: number, r1: number, v1: number, dip: number, u0 = -1, u1 = 1) => poly([...arc(r0, v0, dip, u0, u1), ...arc(r1, v1, dip, u0, u1).reverse()])

  // Base aparafusada, com a caixa de ligação e o eletroduto preso por braçadeiras.
  to.put('shadow', poly([q(0.2, 0.42), q(0.29, 0.36), q(0.29, 0.02), q(0.2, 0.08)]), poly([q(0.14, 0.1), q(0.24, 0.02), q(0.24, -0.3), q(0.16, -0.16)]))
  to.put('iron', poly([q(0.17, 0.46), q(0.25, 0.46), q(0.25, 0.12), q(0.17, 0.12)]))
  to.put('ironLit', poly([q(0.17, 0.46), q(0.188, 0.46), q(0.188, 0.12), q(0.17, 0.12)]))
  to.put('bolt', speck(q(0.215, 0.43)), speck(q(0.215, 0.155)))
  to.put('pipe', line([q(0.225, 0.46), q(0.225, 0.62), q(0.27, 0.68), q(0.27, 0.74)]))
  to.put('clip', seg(q(0.195, 0.55), q(0.255, 0.55)))
  // Braço em pescoço de cisne e a mão-francesa em voluta.
  to.put('arm', `M${num(q(0.18, 0.4)[0])} ${num(q(0.18, 0.4)[1])}C${q(0.1, 0.52).map(num).join(' ')} ${q(0, 0.5).map(num).join(' ')} ${q(0, 0.32).map(num).join(' ')}`)
  to.put('brace', `M${q(0.18, 0.2).map(num).join(' ')}Q${q(0.13, 0.34).map(num).join(' ')} ${q(0.06, 0.435).map(num).join(' ')}M${q(0.18, 0.27).map(num).join(' ')}q${num(-0.05 * k)} 0 ${num(-0.045 * k)} ${num(-0.04 * k)}`)
  // Chapéu: a coroa, a aba larga e a borda virada, com a barriga da chapa acesa à esquerda.
  to.put('hat', band(0.035, 0.34, 0.05, 0.3, 0.008), band(0.05, 0.3, WIDE, 0.17, 0.03))
  to.put('hatLit', band(0.05, 0.3, WIDE, 0.17, 0.03, -0.86, -0.36))
  to.put('hatShade', band(0.05, 0.3, WIDE, 0.17, 0.03, 0.34, 1))
  to.put('rim', line(arc(WIDE, 0.168, 0.032)))
  to.put('rust', ...samples(5, -0.8, 0.8).map((t, i) => seg(q(WIDE * t, 0.15), q(WIDE * t * 0.9, 0.16 + noise(g.k + i) * 0.05))))
  // Por baixo da aba, esmalte branco que devolve a luz.
  to.put('enamel', poly([...arc(WIDE * 0.94, 0.16, 0.03), ...arc(WIDE * 0.94, 0.155, 0.002).reverse()]))
  // Vidro em barril, com a lâmpada dentro, a grade e o reflexo do céu.
  to.put('glass', poly([...arc(0.085, 0.13, 0.012), ...samples(6).map((t) => q(0.085 + 0.022 * Math.sin(Math.PI * t) - 0.025 * t, 0.13 - 0.27 * t)), ...arc(0.06, -0.14, 0.012).reverse(), ...samples(6, 1, 0).map((t) => q(-0.085 - 0.022 * Math.sin(Math.PI * t) + 0.025 * t, 0.13 - 0.27 * t))]))
  to.put('bulb', poly([q(-0.018, 0.12), q(0.018, 0.12), q(0.022, 0.05), q(0.04, 0), q(0.028, -0.045), q(0, -0.06), q(-0.028, -0.045), q(-0.04, 0), q(-0.022, 0.05)]))
  to.put('glint', poly([q(-0.082, 0.1), q(-0.055, 0.1), q(-0.062, -0.09), q(-0.08, -0.05)]))
  to.put('cage', ...[-0.96, -0.42, 0.18, 0.72].map((t) => line(samples(6).map((v) => q((0.09 + 0.022 * Math.sin(Math.PI * v) - 0.025 * v) * t, 0.13 - 0.27 * v)))))
  to.put('cage', line(arc(0.108, 0.035, 0.014)), line(arc(0.098, -0.06, 0.014)))
  to.put('hat', band(0.075, -0.13, 0.06, -0.17, 0.012), poly([q(-0.02, -0.18), q(0.02, -0.18), q(0.012, -0.21), q(0, -0.225), q(-0.012, -0.21)]))
  to.put('ironLit', band(0.075, -0.13, 0.06, -0.17, 0.012, -0.8, -0.3))
  to.put('snowShade', poly([...arc(WIDE * 1.02, 0.17, 0.03), ...arc(WIDE * 0.86, 0.27, -0.03).reverse()]))
  to.put('snow', poly([...arc(WIDE * 0.98, 0.195, 0.02), ...arc(WIDE * 0.8, 0.285, -0.03).reverse()]))
}

// De longe sobram o chapéu, o vidro claro, a haste e a sombra no pilar.
function far(to: Sink, g: Gate) {
  const [x, y] = centre(g)
  const k = px(g.c[2]) * 1.15
  const q = (u: number, v: number): Pt => [x + u * k, y - v * k]
  to.put('farIron', poly([q(-0.17, 0.15), q(0.17, 0.15), q(0.05, 0.3), q(-0.05, 0.3)]), poly([q(-0.07, -0.13), q(0.07, -0.13), q(0.04, -0.19), q(-0.04, -0.19)]))
  to.put('farGlass', poly([q(-0.09, 0.15), q(0.09, 0.15), q(0.065, -0.13), q(-0.065, -0.13)]))
  to.put('farArm', line([q(0, 0.3), q(0.03, 0.42), q(0.2, 0.42)]))
  to.put('farSnow', poly([q(-0.18, 0.16), q(0.18, 0.16), q(0.08, 0.33), q(-0.08, 0.33)]))
}

const ART = sink()
LIT_GATES.forEach((g) => (g.k < CLIMB[0].k ? near : far)(ART, g))

export function TrailLamps({ s }: { s: Season }) {
  const iron = ['#3C4644', '#344240', '#443E38', '#3E444A'][s]
  const glass = mix('#F6EED2', PALETTE.air[s], 0.25)
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={ART.d('farArm')} stroke={iron} strokeWidth="0.9" />
      <path d={ART.d('farGlass')} fill={glass} />
      <path d={ART.d('farIron')} fill={iron} />
      <path d={ART.d('shadow')} fill={PALETTE.vermilionDark[s]} opacity="0.5" />
      <path d={ART.d('pipe')} stroke={shade(iron, 0.8)} strokeWidth="2" />
      <path d={ART.d('clip')} stroke={shade(iron, 1.7)} strokeWidth="1" />
      <path d={ART.d('arm')} stroke={iron} strokeWidth="2.4" />
      <path d={ART.d('brace')} stroke={shade(iron, 1.25)} strokeWidth="1.1" />
      <path d={ART.d('glass')} fill={glass} stroke={shade(iron, 0.7)} strokeWidth="0.5" />
      <path d={ART.d('bulb')} fill="#FFD98A" stroke="#C89A50" strokeWidth="0.4" />
      <path d={ART.d('cage')} stroke={shade(iron, 0.8)} strokeWidth="0.8" />
      <path d={ART.d('glint')} fill="#FFFFFF" opacity="0.7" />
      <path d={ART.d('enamel')} fill="#E8E4D4" />
      <path d={ART.d('iron') + ART.d('hat')} fill={iron} />
      <path d={ART.d('hatShade')} fill={shade(iron, 0.6)} />
      <path d={ART.d('hatLit') + ART.d('ironLit')} fill={mix(iron, PALETTE.light[s], 0.42)} />
      <path d={ART.d('rust')} stroke="#96603C" strokeWidth="0.7" opacity="0.8" />
      <path d={ART.d('rim')} stroke={mix(iron, PALETTE.light[s], 0.25)} strokeWidth="0.9" />
      <path d={ART.d('bolt')} stroke={mix(iron, PALETTE.light[s], 0.6)} strokeWidth="1.6" />
      {s === 3 && <path d={ART.d('snowShade')} fill={SNOW_SHADE} />}
      {s === 3 && <path d={ART.d('snow') + ART.d('farSnow')} fill={SNOW} />}
    </g>
  )
}
