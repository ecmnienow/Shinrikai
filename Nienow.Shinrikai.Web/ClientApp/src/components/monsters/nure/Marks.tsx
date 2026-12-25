import { noise, shade } from '../../battle/art'
import { BARNACLES } from './life'
import { fix } from '../body/kin'
import { DORSAL } from './look'

/** Cracas cravadas nas escamas: o cone de placas calcárias, a boca escura e os cirros que o rig abre e recolhe. */
export function Barnacles() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {BARNACLES.map(([x, y, r], i) => {
        const at = (k: number, reach: number) => {
          const a = ((k * 60 + 20 * noise(i + k)) * Math.PI) / 180
          return `${fix(x + Math.cos(a) * r * reach)} ${fix(y + Math.sin(a) * r * reach * 0.82)}`
        }
        const rim = [0, 1, 2, 3, 4, 5]
        return (
          <g key={x}>
            <ellipse cx={x + r * 0.2} cy={y + r * 0.5} rx={r * 1.25} ry={r * 0.8} fill="#060C0E" opacity={0.4} />
            <path d={`M${rim.map((k) => at(k, 1.08)).join('L')}Z`} fill="#B4AB92" stroke="#4A463A" strokeWidth={0.4} />
            <path d={rim.map((k) => `M${at(k, 1.05)}L${at(k + 0.12, 0.45)}`).join('')} fill="none" stroke="#6E6754" strokeWidth={0.4} />
            <path d={`M${at(3, 0.98)}L${at(4, 0.98)}L${at(4, 0.5)}L${at(3, 0.5)}Z`} fill="#E4DDC6" opacity={0.7} />
            <ellipse cx={x} cy={y - r * 0.12} rx={r * 0.46} ry={r * 0.36} fill="#1E1B16" />
          </g>
        )
      })}
      <path data-r="barnacle.cirri" fill="none" stroke="#D8C8B4" strokeWidth={0.42} opacity={0.85} />
    </g>
  )
}

/**
 * Escamas que afloram no rosto (espaço da cabeça) da metade da luta em diante: na têmpora de cá e depois na
 * maçã de lá, miúdas e quase da cor da pele nas bordas.
 */
const FACE_PATCHES: { at: [number, number]; r: [number, number]; from: number }[] = [
  { at: [367.6, 82.6], r: [2.6, 6.4], from: 2 },
  { at: [344.6, 84.6], r: [1.6, 5], from: 3 },
]
export function FaceScales({ s }: { s: number }) {
  const scales = FACE_PATCHES.filter(({ from }) => s >= from).flatMap(({ at: [cx, cy], r: [rx, ry] }) =>
    Array.from({ length: 9 }, (_, r) => Array.from({ length: 7 }, (_, c) => [cx - rx + (c + (r % 2) * 0.5) * 1.8, cy - ry + r * 1.7]))
      .flat()
      .map(([x, y]) => ({ x, y, d: ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 }))
      .filter(({ x, y, d }) => d < 0.6 + 0.5 * noise(x * 5 + y)))
  return (
    <g className="nure-scales" strokeLinecap="round">
      {scales.map(({ x, y, d }) => (
        <path key={`${x} ${y}`} d={`M${fix(x - 0.85)} ${fix(y - 0.3)}Q${fix(x)} ${fix(y + 1.4)} ${fix(x + 0.85)} ${fix(y - 0.3)}Q${fix(x)} ${fix(y - 0.8)} ${fix(x - 0.85)} ${fix(y - 0.3)}Z`} fill={DORSAL[s]} fillOpacity={fix(0.42 * (1.15 - d))} stroke={shade(DORSAL[s], 0.7)} strokeWidth={0.25} strokeOpacity={fix(0.8 * (1.2 - d))} />
      ))}
    </g>
  )
}
