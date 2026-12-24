import type { CSSProperties } from 'react'
import { at, frame, noise, num, pt, samples, type Pt } from '../../battle/art'
import { blade } from '../kitsune/fur'
import { INDIGO } from './coat'

/*
 * O rastro do que ela faz: os riscos da patada no ar, o chiado que sai da boca, os sulcos do bote na terra e o estalo do
 * tenugui. São formas cheias que afinam nas pontas, e não traços: a largura mostra onde o golpe foi mais rápido.
 */
// Meia-lua entre dois arcos: fina na entrada, cheia no terço final e rasgada na saída.
const crescent = (curve: Pt[], width: number, peak = 0.62) => {
  const rim = samples(18).map((t): [Pt, Pt] => {
    const [x, y] = at(curve, t)
    const { nx, ny } = frame(curve, t)
    const w = width * (t < peak ? (t / peak) ** 1.5 : ((1 - t) / (1 - peak)) ** 0.7)
    return [[x + nx * w, y + ny * w], [x - nx * w * 0.35, y - ny * w * 0.35]]
  })
  return `M${rim.map(([a]) => pt(a)).join('L')}L${[...rim].reverse().map(([, b]) => pt(b)).join('L')}Z`
}
// Quatro garras, a de fora mais curta, no arco que a pata descreve.
const SWEEPS = [0, 1, 2, 3].map((k): Pt[] => {
  const short = k === 3 ? 12 : k === 0 ? 5 : 0
  return [[236 + k * 7.4, 124 + k * 3 + short], [214 + k * 7, 150 + k * 2], [214 + k * 7, 186 + k * 2], [238 + k * 7, 212 + k * 2 - short]]
})
const HALO = SWEEPS.map((c) => crescent(c, 5.6)).join('')
const EDGES = SWEEPS.map((c) => crescent(c, 2.4)).join('')
const CORES = SWEEPS.map((c) => crescent(c, 0.9, 0.7)).join('')
// Fiapos de ar rasgado que ficam para trás, do lado de dentro do arco.
const SHREDS = SWEEPS.flatMap((c, k) => Array.from({ length: 6 }, (_, i) => {
  const [x, y] = at(c, 0.35 + i * 0.1)
  return blade(x + 2, y, 10 + noise(k * 9 + i) * 40, 5 + noise(k * 9 + i + 40) * 8, 0.5, 0.2)
})).join('')
// O chiado (shaa) em ondas curtas à frente da boca.
const HISS = [0, 1, 2, 3].map((k) => crescent([[258 - k * 7, 114 - k * 3], [253 - k * 8, 119 - k * 1.4], [253 - k * 8, 126 + k * 1.4], [258 - k * 7, 131 + k * 3]], 1 + k * 0.16, 0.5)).join('')

export const Slash = ({ head }: { head: string }) => (
  <g className="neko-slash">
    <path d={HALO} fill="#C8B8F0" opacity={0.3} />
    <path d={SHREDS} fill="#E8E0FF" opacity={0.5} />
    <path d={EDGES} fill="#EDE8FF" opacity={0.85} />
    <path d={CORES} fill="#FFFFFF" />
    <g transform={head}><path d={HISS} fill="#F4EEE2" opacity={0.7} /></g>
  </g>
)

// Sulcos das garras na terra: a vala escura, a beira levantada que pega a lua e os torrões atirados para trás.
const FURROWS = [0, 1, 2, 3].map((k): Pt[] => [[210 + k * 7.6, 299.6 - k * 1.5], [219 + k * 7.6, 296 - k * 1.7], [230 + k * 7.6, 295.2 - k * 1.7], [241 + k * 7.6, 297.6 - k * 1.5]])
const TRENCH = FURROWS.map((c) => crescent(c, 1.7, 0.4)).join('')
const BANK = FURROWS.map((c) => crescent(c.map(([x, y]): Pt => [x + 0.6, y - 1.2]), 0.8, 0.45)).join('')
const CLODS = Array.from({ length: 16 }, (_, k): [number, number, number] => [206 + noise(k + 40) * 60, 294 + noise(k + 70) * 7, 0.6 + noise(k + 90) * 1.3])
const clods = (dx: number, dy: number, scale: number) => CLODS.map(([x, y, r], k) => {
  const [a, b] = [r * scale, r * scale * (0.6 + noise(k + 110) * 0.3)]
  return `M${num(x + dx - a)} ${num(y + dy)}L${num(x + dx - a * 0.4)} ${num(y + dy - b)}L${num(x + dx + a * 0.6)} ${num(y + dy - b * 0.8)}L${num(x + dx + a)} ${num(y + dy + b * 0.2)}L${num(x + dx)} ${num(y + dy + b * 0.7)}Z`
}).join('')

export const Furrows = () => (
  <>
    <path d={TRENCH} fill="#17110A" opacity={0.75} />
    <path d={BANK} fill="#8E8468" opacity={0.7} />
    <path d={clods(0, 0, 1)} fill="#33291A" />
    <path d={clods(0.2, -0.3, 0.55)} fill="#7E7256" />
  </>
)

// Quarto ataque: o golpe de tenugui do odori. O pano chicoteado deixa no ar a fita índigo, com as bolinhas borradas pela
// velocidade, e estala na ponta.
const TRAIL: Pt[][] = [[[300, 148], [284, 146], [266, 138], [246, 122]], [[302, 154], [280, 160], [262, 156], [236, 146]], [[304, 160], [286, 172], [264, 174], [240, 170]]]
const RIBBONS = TRAIL.map((c, i) => crescent(c, 5 - i * 0.6, 0.7)).join('')
const SMEARS = TRAIL.flatMap((c, i) => [0.3, 0.46, 0.6, 0.74].map((t, k) => {
  const [x, y] = at(c, t)
  const { tx, ty } = frame(c, t)
  return blade(x, y + (k % 2) * 1.8, (Math.atan2(ty, tx) * 180) / Math.PI, 7 + i, 0.8)
})).join('')
const CRACK = [96, 128, 158, 186, 214, 250].map((deg, k) => blade(232, 137, deg, 5 + noise(k + 130) * 5, 1)).join('')
// O pano inteiro esticado no estalo: sai do nó, faz a onda do pulso e termina na barra desfiada.
const LASH = 'M305 145.4C294 139.6 283 150.6 268 145.4C255 141 249 131.4 233 134.6L231.6 143.6C245.4 141.4 251 150 264 154.2C281 159.4 292 148.6 304.6 152.6Z'
const LASH_FOLD = 'M304 149C292 144 282 155 266 149.8C254 146 248 136.4 233 139L232.4 143.4C245.4 141.4 251 150 264 154.2C281 159.4 292 148.6 304.6 152.6Z'
const LASH_DOTS = 'M296 146.6h.1M286 149h.1M276 151h.1M267 147.6h.1M258 146.4h.1M250.6 141h.1M242 137.6h.1M262 151.6h.1M280 154h.1'

export const WhipTrail = ({ s }: { s: number }) => (
  <g className="neko-whip-trail">
    <path d={RIBBONS} fill="#6A88C0" opacity={0.4} />
    <path d={TRAIL.map((c) => crescent(c, 1.4, 0.7)).join('')} fill="#A8BEE8" />
    <path d={SMEARS} fill="#E8E4D8" opacity={0.4} />
    <path d={LASH} fill={INDIGO[s]} stroke="#14203A" strokeWidth={0.5} />
    <path d={LASH_FOLD} fill="#0C1630" opacity={0.45} />
    <path d={LASH_DOTS} stroke="#E8E4D8" strokeWidth={1.7} strokeLinecap="round" opacity={0.85} />
    <path d="M233 135.4l-3.4 -.6M232.6 138l-3.6 .2M232.2 140.6l-3.4 .8M231.8 143l-3 1.6" fill="none" stroke={INDIGO[s]} strokeWidth={0.6} strokeLinecap="round" />
    <path d={CRACK} fill="#FFFFFF" opacity={0.9} />
  </g>
)

/** O grilo que salta do capim quando ela bate o pé: asas dobradas, a coxa grossa de salto e as antenas compridas. */
export const Cricket = () => (
  <g>
    <path d="M5.4 -0.8C9 -3.4 12 -3.8 15 -3M5.2 -0.6C9 -1.8 12 -1.4 14.6 0" fill="none" stroke="#2A2014" strokeWidth={0.25} strokeLinecap="round" />
    <path d="M0 0.1C0.4 -1.6 2.6 -2 4.6 -1.6C6 -1.3 6.4 0 5.4 0.5C3.6 1.1 1.2 1 0 0.1Z" fill="#1A140C" />
    <path d="M-1 -0.4C0.6 -1.8 2.6 -2 4 -1.4C2.8 -0.6 1 -0.2 -1 -0.4Z" fill="#4A3A22" />
    <path d="M2 -0.4C0.4 -2.4 -1.8 -3.6 -3.6 -3.2C-2.4 -2 -0.4 -0.6 1.4 0.4Z" fill="#241A10" />
    <path d="M-3.6 -3.2L-6 0.9M4.2 0.5L5 1.6M3 0.7L2.8 1.8" stroke="#241A10" strokeWidth={0.4} strokeLinecap="round" fill="none" />
    <circle cx="5.2" cy="-0.7" r="0.35" fill="#C8B070" />
  </g>
)

/** O capim amassado onde ela para e marca o compasso: as folhas se deitam para fora, em roda. */
const PRESSED = Array.from({ length: 22 }, (_, k) => {
  const a = (k / 22) * 2 * Math.PI
  return blade(Math.cos(a) * 8, 300.2 + Math.sin(a) * 1.4, (Math.atan2(Math.sin(a) * 0.3, Math.cos(a)) * 180) / Math.PI, 5 + noise(k + 150) * 6, 0.6, 0.1)
}).join('')
export const Pressed = ({ x, faint }: { x: number; faint: boolean }) => (
  <g transform={`translate(${x} 0)`}>
    <ellipse cy="300.4" rx="15" ry="2.4" fill="#141E18" opacity={faint ? 0.2 : 0.4} />
    <path d={PRESSED} fill="#5A6E58" opacity={0.6} />
  </g>
)

// Muda de outono: tufos que se soltam do dorso da gata velha e vão com o vento.
const TUFT = Array.from({ length: 7 }, (_, k) => blade(0, 0, -30 + k * 10, 5 + noise(k + 170) * 3, 0.45, 0.2)).join('')
const SHED = [[372, 170, 60, -30], [366, 196, 80, -10], [378, 214, 50, -40]]
export const Shed = ({ color }: { color: string }) => (
  <>{SHED.map(([x, y, dx, dy], i) => <g key={i} transform={`translate(${x} ${y})`}><path className="neko-shed" d={TUFT} fill={color} style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, '--i': i } as CSSProperties} /></g>)}</>
)
