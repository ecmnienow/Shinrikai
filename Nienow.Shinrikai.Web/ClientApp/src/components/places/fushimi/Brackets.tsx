import { shade } from '../../battle/art'
import { mix, poly } from '../fluelen/draw'
import { box, draw, line, many, R, SHADOW } from './romonDraw'
import { PALETTE, type Season } from './layout'

/**
 * Mísulas (tokyō): sobre cada pilar o bloco grande (daito), e dali dois andares de braços em barco (hijiki), cada um
 * mais largo e mais saliente que o de baixo, com os blocos pequenos (makito) nas pontas, até a terça do beiral.
 */
const arm = (x: number, w: number, y0: number, y1: number) => {
  const m = y0 + (y1 - y0) * 0.55
  return draw(R, 'M', [x - w, y1], 'L', [x + w, y1], 'L', [x + w, m], 'Q', [x + w * 0.88, y0], [x + w * 0.6, y0], 'L', [x - w * 0.6, y0], 'Q', [x - w * 0.88, y0], [x - w, m], 'Z')
}
const belly = (x: number, w: number, y0: number, y1: number) => {
  const m = y0 + (y1 - y0) * 0.55
  return draw(R, 'M', [x + w, m], 'Q', [x + w * 0.88, y0], [x + w * 0.6, y0], 'L', [x - w * 0.6, y0], 'Q', [x - w * 0.88, y0], [x - w, m])
}
// Bloco masu: a metade de cima reta, a de baixo chanfrada para dentro (kuri).
const masu = (x: number, a: number, y0: number, y1: number) => box(x - a, x + a, (y0 + y1) / 2, y1)
const chamfer = (x: number, a: number, y0: number, y1: number) => poly([R(x - a, (y0 + y1) / 2), R(x + a, (y0 + y1) / 2), R(x + a * 0.68, y0), R(x - a * 0.68, y0)])

type Set = { xs: number[]; y: number; h: number; w: number; reach: number }
export function brackets({ xs, y, h, w, reach }: Set) {
  const at = (k: number) => y + h * k
  const tiers = [{ w: w * 0.3, lo: 0.24, hi: 0.42, top: 0.55 }, { w: w * 0.47, lo: 0.55, hi: 0.73, top: 0.86 }]
  const blocks = (draw: (x: number, a: number, y0: number, y1: number) => string) =>
    many(xs, (x) => draw(x, 0.23, at(0), at(0.24)) + many(tiers, (t) => many([-1, 0, 1], (e) => draw(x + e * (t.w - 0.09), 0.1, at(t.hi), at(t.top)))))
  const arms = (draw: typeof arm) => many(xs, (x) => many(tiers, (t) => draw(x, t.w, at(t.lo), at(t.hi))))
  return {
    arms: arms(arm),
    bellies: arms(belly),
    ridges: many(xs, (x) => many(tiers, (t) => line(x - t.w, at(t.hi) - 0.02, x + t.w, at(t.hi) - 0.02))),
    blocks: blocks(masu),
    chamfers: blocks(chamfer),
    // Topos dos braços que vêm na direção de quem olha, pintados de ocre claro.
    ends: many(xs, (x) => box(x - 0.07, x + 0.07, at(0.27), at(0.42)) + box(x - 0.08, x + 0.08, at(0.57), at(0.73))),
    noses: many(xs, (x) => box(x - 0.1, x + 0.1, at(0.24), at(0.42)) + box(x - 0.11, x + 0.11, at(0.54), at(0.74))),
    purlin: box(-reach, reach, at(0.86), at(1.02)),
    purlinLight: line(-reach, at(1), reach, at(1)),
    purlinShade: line(-reach, at(0.87), reach, at(0.87)),
  }
}

/** dim é quanto a sombra do beiral (ou da varanda) escurece o conjunto. */
export function Brackets({ s, b, dim }: { s: Season; b: ReturnType<typeof brackets>; dim: number }) {
  const [red, light, dark] = [PALETTE.vermilion[s], PALETTE.vermilionLight[s], PALETTE.vermilionDark[s]]
  return (
    <g>
      <path d={b.arms + b.blocks + b.purlin} fill={SHADOW} opacity="0.34" transform="translate(1.6 2)" />
      <path d={b.arms} fill={red} />
      <path d={b.bellies} fill="none" stroke={dark} strokeWidth="1.1" />
      <path d={b.ridges} fill="none" stroke={light} strokeWidth="0.7" opacity="0.8" />
      <path d={b.chamfers} fill={shade(dark, 0.9)} />
      <path d={b.blocks} fill={mix(red, light, 0.55)} />
      <path d={b.noses} fill={dark} />
      <path d={b.ends} fill={mix(PALETTE.gold[s], PALETTE.plaster[s], 0.6)} />
      <path d={b.purlin} fill={red} />
      <g fill="none">
        <path d={b.purlinLight} stroke={light} strokeWidth="0.8" />
        <path d={b.purlinShade} stroke={dark} strokeWidth="1" />
      </g>
      <path d={b.arms + b.blocks + b.chamfers + b.purlin} fill={SHADOW} opacity={dim} />
    </g>
  )
}
