import { noise, num, STILL, type Pt } from '../../battle/art'
import { BLOOD, CRUST, line, pick, WALL } from './look'

// O que as feridas do abdome, da carapaça e das patas têm em comum.

/** Rachadura que afina até sumir, com a beirada de baixo acesa. */
export const Crack = ({ pts, w, wall = WALL }: { pts: Pt[]; w: number; wall?: string }) => {
  const last = pts.length - 1
  const side = (k: number) => pts.map(([x, y], i): Pt => [x, y + k * w * (1 - i / last) * pick(i * 7 + Math.round(x), 0.6, 1.2)])
  return (
    <g>
      <path d={line([...side(1), ...side(-1).reverse()].map(([x, y]): Pt => [x - 0.3, y + 0.35])) + 'Z'} fill={wall} />
      <path d={line([...side(0.8), ...side(-0.8).reverse()]) + 'Z'} fill={CRUST} />
    </g>
  )
}

const EASE = '0 0 1 1;0.6 0 1 0.7;0 0 1 1'
/** Gota que se junta na origem, pesa e cai fall unidades (na escala w) a cada dur segundos. */
export function Drip({ w, fall, dur, tint = BLOOD, delay = 0 }: { w: number; fall: number; dur: number; tint?: { base: string; lit: string }; delay?: number }) {
  if (STILL || fall <= 0) return null
  const timing = { dur: `${dur}s`, begin: `${-delay}s`, repeatCount: 'indefinite' }
  const floor = `0 ${num(fall / w)}`
  return (
    <g transform={`scale(${w})`}>
      <g opacity={0}>
        <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.3;0.62;0.66;1" {...timing} />
        <g>
          <animateTransform attributeName="transform" type="translate" values={`0 -0.6;0 1;${floor};${floor}`} keyTimes="0;0.4;0.64;1" calcMode="spline" keySplines={EASE} {...timing} />
          <path d="M0 -1.7C0.5 -0.5 1.1 0 1.1 0.7A1.1 1.1 0 0 1 -1.1 0.7C-1.1 0 -0.5 -0.5 0 -1.7Z" fill={tint.base} />
          <circle cx={0.35} cy={0.3} r={0.32} fill={tint.lit} />
        </g>
      </g>
    </g>
  )
}

/**
 * Fio de hemolinfa que escorre len unidades da origem para o chão: nasce na largura w da ferida, afina, serpenteia e
 * junta uma gota na ponta. Um brilho corre por ele de tempos em tempos.
 */
export function Rill({ len, w, seed, wet = true }: { len: number; w: number; seed: number; wet?: boolean }) {
  const sway = [0, 1, 2, 3].map((i) => (noise(seed + i) - 0.5) * Math.min(4, len * 0.14))
  const x = (t: number) => sway[Math.min(3, Math.floor(t * 4))] * Math.min(1, t * 4)
  const [a, b, c] = [x(0.3), x(0.6), x(0.95)]
  const [r, end] = [w * 0.62, len - w * 0.6]
  const side = (k: number) => [`${num(a + k * 0.42 * w)} ${num(len * 0.3)}`, `${num(b + k * 0.3 * w)} ${num(len * 0.62)}`, `${num(c + k * 0.34 * w)} ${num(end)}`]
  const [left, right] = [side(-1), side(1)]
  const spine = `M0 0C${num(a)} ${num(len * 0.3)} ${num(b)} ${num(len * 0.62)} ${num(c)} ${num(end)}`
  const dur = `${num(3.4 + noise(seed + 9) * 3)}s`
  return (
    <g>
      <path d={`M${num(-w * 0.5)} ${num(-w * 0.3)}C${left.join(' ')}A${num(r)} ${num(r)} 0 1 0 ${right[2]}C${right[1]} ${right[0]} ${num(w * 0.5)} ${num(-w * 0.3)}Z`} fill={BLOOD.base} />
      <path d={spine} fill="none" stroke={BLOOD.deep} strokeWidth={num(w * 0.24)} opacity={0.55} transform={`translate(${num(-w * 0.2)} 0)`} />
      <path d={spine} fill="none" stroke={BLOOD.lit} strokeWidth={num(w * 0.16)} opacity={0.75} strokeDasharray={`${num(len * 0.22)} ${num(len * 0.1)}`} transform={`translate(${num(w * 0.16)} 0)`} />
      <circle cx={num(c + r * 0.3)} cy={num(end + r * 0.2)} r={num(r * 0.32)} fill={BLOOD.lit} />
      {wet && !STILL && len > 9 && (
        <ellipse rx={num(w * 0.3)} ry={num(w * 0.75)} fill={BLOOD.lit} opacity={0}>
          <animateTransform attributeName="transform" type="translate" values={`0 0;${num(a)} ${num(len * 0.34)};${num(b)} ${num(len * 0.66)};${num(c)} ${num(end)}`} dur={dur} repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;0.8;0.7;0" dur={dur} repeatCount="indefinite" />
        </ellipse>
      )}
    </g>
  )
}
