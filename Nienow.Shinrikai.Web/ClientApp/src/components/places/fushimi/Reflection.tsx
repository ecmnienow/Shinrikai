import { blob, noise, num, useDef } from '../../battle/art'
import { mix } from '../fluelen/draw'
import { p3, PALETTE, px, type P3, type Season } from './layout'

/**
 * Poças da chuva de primavera: um espelho raso que devolve o céu, mais claro ao longe e azul perto do olho, com as nuvens
 * esgarçadas pela ondulação e a pedra encharcada em volta.
 */
const PUDDLES: [P3, number, number][] = [[[-5.6, 0, 20.5], 1.6, 0.95], [[-3.4, 0, 12.4], 0.95, 0.62], [[-9.4, 0, 25.5], 1.9, 1], [[-1.9, 0, 16.6], 0.7, 0.55], [[-2.7, 0, 9.2], 0.6, 0.44]]
const pools = (k: number, dy = 0) => PUDDLES.map(([p, rx, rz], i) => {
  const [[x, y], u] = [p3(p), px(p[2])]
  return blob([x, y + dy], rx * u * k, ((rz * u * 2.6) / p[2]) * k, 7800 + i * 13, 0.55)
}).join('')

// Nuvem do reflexo: lâminas deitadas, de comprimento desigual, que se afastam para as bordas.
const cloud = (cx: number, cy: number, rx: number, ry: number, seed: number) => Array.from({ length: 6 }, (_, k) => {
  const t = (k + 0.5) / 3 - 1
  const [a, x, y] = [rx * Math.sqrt(1 - t * t) * (0.7 + noise(seed + k) * 0.5), cx + (noise(seed + k + 0.5) - 0.5) * rx * 0.5, cy + t * ry]
  const h = (ry / 6) * 0.95
  return `M${num(x - a)} ${num(y)}Q${num(x - a * 0.4)} ${num(y - h * 1.6)} ${num(x + a * 0.2)} ${num(y - h)}T${num(x + a)} ${num(y)}Q${num(x + a * 0.3)} ${num(y + h * 1.7)} ${num(x - a * 0.3)} ${num(y + h)}T${num(x - a)} ${num(y)}Z`
}).join('')
const CLOUDS = PUDDLES.map(([p, rx, rz], i) => {
  const [[x, y], u] = [p3(p), px(p[2])]
  const h = (rz * u * 2.6) / p[2]
  return cloud(x - rx * u * 0.36, y + h * 0.05, rx * u * 0.34, h * 0.5, i * 20 + 7950) + cloud(x + rx * u * 0.42, y - h * 0.25, rx * u * 0.24, h * 0.3, i * 20 + 7960)
}).join('')
const RIPPLES = PUDDLES.map(([p, rx, rz], i) => {
  const [[x, y], u] = [p3(p), px(p[2])]
  const h = (rz * u * 2.6) / p[2]
  return Array.from({ length: 7 }, (_, k) => {
    const [cx, cy] = [x + (noise(i * 9 + k + 60) - 0.5) * rx * u * 1.3, y + (noise(i * 9 + k + 61) - 0.5) * h * 1.3]
    const w = rx * u * (0.12 + noise(i * 9 + k + 62) * 0.2)
    return `M${num(cx - w)} ${num(cy)}Q${num(cx)} ${num(cy - 1.4)} ${num(cx + w)} ${num(cy)}Q${num(cx)} ${num(cy - 0.4)} ${num(cx - w)} ${num(cy)}Z`
  }).join('')
}).join('')

export function Puddles({ s }: { s: Season }) {
  const def = useDef()
  const wet = mix(PALETTE.stoneDark[s], '#2A2C3A', 0.45)
  return (
    <g>
      <defs>
        <clipPath id={def.id('fi-court-pools')}><path d={pools(1)} /></clipPath>
        <linearGradient id={def.id('fi-court-water')} gradientUnits="userSpaceOnUse" x1="0" y1="505" x2="0" y2="700">
          <stop offset="0" stopColor="#C6DBEA" />
          <stop offset="0.5" stopColor="#8FB2D2" />
          <stop offset="1" stopColor="#5E86B2" />
        </linearGradient>
      </defs>
      {/* A pedra encharcada em volta, que seca em duas orlas. */}
      <path d={pools(1.34)} fill={wet} opacity="0.14" />
      <path d={pools(1.17)} fill={wet} opacity="0.3" />
      <path d={pools(1.04)} fill={wet} opacity="0.75" />
      <path d={pools(1)} fill={def.url('fi-court-water')} />
      <g clipPath={def.url('fi-court-pools')}>
        <path d={CLOUDS} transform="translate(2 1.4)" fill="#A8BDD2" opacity="0.8" />
        <path d={CLOUDS} fill="#F2F6F8" opacity="0.85" />
        <path d={RIPPLES} fill="#FFFFFF" opacity="0.55" />
        {/* A borda de lá faz sombra na lâmina; a de cá se apaga no fundo de pedra. */}
        <path d={`${pools(1.3)}${pools(0.97, 1.5)}`} fillRule="evenodd" fill={wet} opacity="0.4" />
      </g>
    </g>
  )
}
