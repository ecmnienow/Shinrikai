import { add, num, polar, pt, STILL, useDef, type Pt } from '../../battle/art'
import { poly } from './look'

/*
 * A sombra que a lua joga no chão, para a frente e para a esquerda. É ela que denuncia a isca: de pé está uma mulher, mas
 * no chão há um abdome e oito patas, que não param quietas enquanto ela sorri.
 */
// Aranha vista de cima, achatada no chão: x ao longo do corpo e y para quem olha.
const FLAT = 0.3
const CENTER: Pt = [336, 313.5]
const onGround = ([x, y]: Pt): Pt => [CENTER[0] + x + y * -0.32, CENTER[1] + y * FLAT]
type Limb = { deg: number; knee: number; reach: number; swing: number; dur: number }
const LIMBS: Limb[] = [
  { deg: 156, knee: 34, reach: 92, swing: 5, dur: 2.3 },
  { deg: 124, knee: 30, reach: 70, swing: -4, dur: 3.1 },
  { deg: 68, knee: 28, reach: 64, swing: 4, dur: 2.7 },
  { deg: 34, knee: 34, reach: 96, swing: -5, dur: 3.5 },
  { deg: -150, knee: 32, reach: 88, swing: -5, dur: 2.9 },
  { deg: -118, knee: 28, reach: 60, swing: 4, dur: 2.5 },
  { deg: -64, knee: 28, reach: 58, swing: -4, dur: 3.3 },
  { deg: -30, knee: 34, reach: 90, swing: 5, dur: 2.1 },
]
// O joelho quebra em ângulo, para fora: curva, a pata leria como raiz ou galho.
const ART = LIMBS.map(({ deg, knee, reach, swing, dur }) => {
  const turn = (Math.abs(deg) > 90 ? 1 : -1) * Math.sign(deg)
  const root = polar(9, deg)
  const spine = [root, add(root, polar(knee, deg - turn * 26)), add(root, polar(reach * 0.72, deg + turn * 2)), add(root, polar(reach, deg + turn * 6))].map(onGround)
  const wide = [2.3, 1.9, 1.1, 0.3]
  return { d: poly([...spine.map((p, k) => add(p, [0, -wide[k]])), ...spine.map((p, k) => add(p, [0, wide[k]])).reverse()]), root: onGround(root), swing, dur }
})
const [HEAD, BELLY] = [onGround([-6, 0]), onGround([44, 2])]

const LurkingSpider = () => (
  <g fill="#04050B" opacity={0.86}>
    {ART.map(({ d, root, swing, dur }, k) => (
      <path key={k} d={d}>
        {!STILL && <animateTransform attributeName="transform" type="rotate" values={`0 ${pt(root)};${num(swing * 0.5)} ${pt(root)};0 ${pt(root)};${num(-swing * 0.35)} ${pt(root)};0 ${pt(root)}`} keyTimes="0;.18;.34;.6;1" dur={`${dur}s`} repeatCount="indefinite" />}
      </path>
    ))}
    <ellipse cx={num(HEAD[0])} cy={num(HEAD[1])} rx="15" ry="4.6" />
    <ellipse cx={num(BELLY[0])} cy={num(BELLY[1])} rx="33" ry="8.4">
      {!STILL && <animate attributeName="rx" values="33;35;33" dur="2.6s" repeatCount="indefinite" />}
    </ellipse>
  </g>
)

/** Na isca, a sombra da aranha; depois, a massa do corpo inteiro, que desce com ela na derrota. */
export function Shadow({ lure, down }: { lure: boolean; down: boolean }) {
  const def = useDef()
  return (
    <g>
      <ellipse cx={lure ? 372 : 388} cy={down ? 304 : 307} rx={lure ? 128 : 232} ry={down ? 9 : 15} fill={def.url('joro-shade')} />
      {!lure && <ellipse cx="478" cy={down ? 303 : 306} rx="104" ry="9" fill={def.url('joro-shade')} />}
      {/* A clareira ao luar em que a sombra se recorta: no chão escuro ela sumiria. */}
      {lure && <ellipse cx="330" cy="314" rx="172" ry="17" fill={def.url('joro-clearing')} />}
      {lure && <LurkingSpider />}
    </g>
  )
}
