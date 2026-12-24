import type { CSSProperties } from 'react'
import { at, noise, type Pt } from '../../battle/art'
import { blade } from '../kitsune/fur'
import { CREAM, FUR, tabby, white } from './coat'
import { torso } from './Torso'

/*
 * O vento do campo no pelo: mechas compridas que nascem no contorno e balançam presas à raiz, uma depois da outra, como a
 * onda que corre no capim. São poucas e grandes, porque cada uma é uma animação.
 */
type Lock = { root: Pt; d: string; glint: string; pale: boolean }
const lock = (root: Pt, deg: number, len: number, seed: number, pale = false): Lock => {
  const strands = (count: number, width: number, shift: number) => Array.from({ length: count }, (_, k) => {
    const [a, b] = [noise(seed + k + shift), noise(seed + k + shift + 30)]
    return blade(root[0] + (a - 0.5) * 7, root[1] + (b - 0.5) * 5, deg + (a - 0.5) * 34, len * (0.6 + b * 0.55), width * (0.7 + a * 0.6), 0.12)
  }).join('')
  return { root, d: strands(9, 1.5, 0), glint: strands(4, 0.5, 60), pale }
}
const BACK = [0.16, 0.4, 0.64, 0.88].map((t, k) => lock(at(torso(4), 1 - t), 58 + k * 8, 10, 900 + k * 7))
const RUMP = [0.12, 0.42, 0.72].map((t, k) => lock(at(torso(3), 1 - t), 84 + k * 14, 11, 940 + k * 7))
const FRONT = [[299, 158, 104, 12], [295, 178, 98, 13], [297, 200, 88, 12], [304, 222, 74, 13]].map(([x, y, deg, len], k) => lock([x, y], deg, len, 970 + k * 7, true))
const LOCKS = [...BACK, ...RUMP, ...FRONT]

export function Wind({ s }: { s: number }) {
  const [fur, cream] = [tabby(FUR[s]), white(CREAM[s])]
  return (
    <>
      {LOCKS.map(({ root, d, glint, pale }, i) => (
        <g key={i} className="neko-gust" style={{ '--i': i, transformOrigin: `${root[0]}px ${root[1]}px` } as CSSProperties}>
          <path d={d} fill={pale ? cream.light : fur.dark} />
          <path d={glint} fill={pale ? cream.bright : fur.light} opacity={0.8} />
        </g>
      ))}
    </>
  )
}
