import { samples, shade, useDef, type Pt } from '../../battle/art'
import { poly, seg } from '../fluelen/draw'
import { box, many, R } from './romonDraw'
import { PALETTE, type Season } from './layout'
import { oval } from './Trees'

/**
 * Lanternas de papel do Motomiya-sai (fim de julho), em duas fileiras na frente do corredor da esquerda: o papel esticado
 * sobre aros de bambu, com a joia e o nome de quem doou a pincel, e a vela que clareia o meio.
 */
const [RX, RY] = [5.7, 7]
const ribs = [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75]
// O papel afunda entre um aro e outro: o contorno sai em gomos.
const side = (d: number) => samples(16).map((t): Pt => {
  const k = (t * 2 - 1) * 0.94
  return [d * RX * Math.sqrt(1 - k * k * 0.8) * (1 + 0.025 * Math.cos(t * 16 * Math.PI)), k * RY]
})
const OUTLINE = [...side(-1), ...side(1).reverse()]
const at = ([x, y]: Pt, pts: Pt[]) => pts.map(([a, b]): Pt => [x + a, y + b])
const rib = ([x, y]: Pt, k: number, bow: number) => {
  const w = RX * Math.sqrt(1 - k * k * 0.8)
  return `M${(x - w).toFixed(1)} ${(y + k * RY).toFixed(1)}q${w.toFixed(1)} ${bow} ${(2 * w).toFixed(1)} 0`
}

const Frame = ({ s }: { s: Season }) => {
  const post = (x: number) => poly([R(x - 0.05, 0, 43), R(x + 0.05, 0, 43), R(x + 0.05, 3.5, 43), R(x - 0.05, 3.5, 43)])
  const bar = (y: number, h: number) => poly([R(-13.3, y, 43), R(-5.6, y, 43), R(-5.6, y + h, 43), R(-13.3, y + h, 43)])
  const posts = [-13.1, -5.8]
  return (
    <g>
      <path d={many(posts, post) + many([2.2, 3.22], (y) => bar(y, 0.08))} fill="#6E8A4A" />
      <path d={many(posts, (x) => seg(R(x - 0.02, 0, 43), R(x - 0.02, 3.5, 43))) + many([2.27, 3.29], (y) => seg(R(-13.3, y, 43), R(-5.6, y, 43)))} fill="none" stroke="#C2D088" strokeWidth="0.6" />
      <path d={many(posts, (x) => many([0.6, 1.2, 1.8, 2.5, 3], (y) => seg(R(x - 0.06, y, 43), R(x + 0.06, y, 43))))} fill="none" stroke="#3E5228" strokeWidth="0.7" />
      <path d={many(posts, (x) => many([2.24, 3.26], (y) => seg(R(x - 0.09, y + 0.07, 43), R(x + 0.09, y - 0.05, 43)) + seg(R(x - 0.09, y - 0.05, 43), R(x + 0.09, y + 0.07, 43))))} fill="none" stroke={PALETTE.vermilionDark[s]} strokeWidth="0.8" />
    </g>
  )
}

export function Festival({ s, spots }: { s: Season; spots: Pt[] }) {
  const def = useDef()
  const red = PALETTE.vermilion[s]
  return (
    <g>
      <defs>
        <radialGradient id={def.id('fi-gate-paper')} cx="0.42" cy="0.52" r="0.62">
          <stop offset="0" stopColor="#FFFBEA" />
          <stop offset="0.45" stopColor="#FFF0CE" />
          <stop offset="0.8" stopColor="#F6D6A2" />
          <stop offset="1" stopColor="#D89C64" />
        </radialGradient>
      </defs>
      {/* Sombra das fileiras no corredor de trás. */}
      <path d={many(spots, ([x, y]) => oval([x + 4, y + 4], RX * 0.9, RY * 0.9))} fill="#2A1420" opacity="0.2" />
      <Frame s={s} />
      <path d={many(spots, ([x, y]) => seg([x, y - RY - 1], [x, y - RY - 3.4]))} fill="none" stroke="#2A2022" strokeWidth="0.7" />
      {spots.map((p, k) => <path key={k} d={poly(at(p, OUTLINE))} fill={def.url('fi-gate-paper')} />)}
      <g fill="none">
        <path d={many(spots, (p) => many(ribs, (k) => rib(p, k, 1.5)))} stroke="#B07C48" strokeWidth="0.4" opacity="0.75" />
        <path d={many(spots, ([x, y]) => many(ribs, (k) => rib([x, y - 0.6], k, 1.5)))} stroke="#FFFFFF" strokeWidth="0.35" opacity="0.7" />
      </g>
      {/* Joia flamejante em vermelho e o nome do doador em três borrões de pincel. */}
      <path d={many(spots, ([x, y]) => `M${(x - 0.2).toFixed(1)} ${(y - 5.4).toFixed(1)}c.5 1 1.7 1.6 1.7 2.7c0 2 -3.4 2 -3.4 0c0 -1.1 1.2 -1.7 1.7 -2.7Z`)} fill={red} />
      <path
        d={many(spots, ([x, y], k) => many([0, 1, 2], (i) => {
          const [a, b] = [x - 1.5, y + 0.2 + i * 1.9]
          const mark = [`h3m-1.5 -.6v1.5`, `h2.8m-2.4 .8h2`, `l2.8 .2m-2 -.8l-.4 1.6m1.6 -1.4l.3 1.4`][(k + i) % 3]
          return `M${a.toFixed(1)} ${b.toFixed(1)}${mark}`
        }))}
        fill="none" stroke="#1E1618" strokeWidth="0.6"
      />
      {/* Aros pretos da boca e do fundo. */}
      <path d={many(spots, ([x, y]) => poly([[x - 3, y - RY - 1.2], [x + 3, y - RY - 1.2], [x + 3.3, y - RY + 0.5], [x - 3.3, y - RY + 0.5]]) + poly([[x - 3.3, y + RY - 0.6], [x + 3.3, y + RY - 0.6], [x + 2.8, y + RY + 1], [x - 2.8, y + RY + 1]]))} fill="#1E1618" />
      <path d={many(spots, ([x, y]) => seg([x - 2.6, y - RY - 0.7], [x - 0.4, y - RY - 0.7]))} fill="none" stroke="#8A7A74" strokeWidth="0.5" />
      <path d={box(-13.1, -5.8, 0.02, 0.08)} fill={shade(red, 0.4)} opacity="0.2" />
    </g>
  )
}
