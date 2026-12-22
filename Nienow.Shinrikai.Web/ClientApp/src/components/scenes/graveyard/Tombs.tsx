import type { ReactNode } from 'react'
import { noise, num, samples } from '../../battle/art'
import { crack, GLOW, pick, poly, YARD } from './layout'

/*
 * Os túmulos, com a base em (0, 0): cada pedra tem a face, a espessura na sombra à direita, o fio de luar no contorno da
 * esquerda e do alto, o relevo gravado, a rachadura, o musgo que sobe do pé e a sombra que cai para a direita.
 */

type Shape = { face: string; rim: string }
const SHAPES: Record<string, (w: number, h: number) => Shape> = {
  round: (w, h) => ({
    face: `M${-w} 0V${num(w - h)}A${w} ${w} 0 0 1 ${w} ${num(w - h)}V0Z`,
    rim: `M${-w} 0V${num(w - h)}A${w} ${w} 0 0 1 ${num(w * 0.6)} ${num(w * 0.2 - h)}`,
  }),
  gothic: (w, h) => ({
    face: `M${-w} 0V${num(-h * 0.62)}C${-w} ${num(-h * 0.82)} ${num(-w * 0.4)} ${num(-h * 0.92)} 0 ${-h}C${num(w * 0.4)} ${num(-h * 0.92)} ${w} ${num(-h * 0.82)} ${w} ${num(-h * 0.62)}V0Z`,
    rim: `M${-w} 0V${num(-h * 0.62)}C${-w} ${num(-h * 0.82)} ${num(-w * 0.4)} ${num(-h * 0.92)} 0 ${-h}`,
  }),
  // Ombros vazados e o alto em arco, como nas lápides do século XVIII.
  shoulder: (w, h) => ({
    face: `M${-w} 0V${num(-h * 0.72)}Q${num(-w * 0.95)} ${num(-h * 0.84)} ${num(-w * 0.62)} ${num(-h * 0.82)}C${num(-w * 0.6)} ${num(-h * 1.06)} ${num(w * 0.6)} ${num(-h * 1.06)} ${num(w * 0.62)} ${num(-h * 0.82)}Q${num(w * 0.95)} ${num(-h * 0.84)} ${w} ${num(-h * 0.72)}V0Z`,
    rim: `M${-w} 0V${num(-h * 0.72)}Q${num(-w * 0.95)} ${num(-h * 0.84)} ${num(-w * 0.62)} ${num(-h * 0.82)}C${num(-w * 0.6)} ${num(-h * 1.02)} ${num(w * 0.1)} ${num(-h * 1.04)} ${num(w * 0.3)} ${num(-h * 0.97)}`,
  }),
  broken: (w, h) => ({
    face: `M${-w} 0V${num(-h * 0.92)}L${num(-w * 0.62)} ${-h}L${num(-w * 0.3)} ${num(-h * 0.82)}L${num(w * 0.05)} ${num(-h * 0.86)}L${num(w * 0.3)} ${num(-h * 0.6)}L${num(w * 0.62)} ${num(-h * 0.66)}L${w} ${num(-h * 0.46)}V0Z`,
    rim: `M${-w} 0V${num(-h * 0.92)}L${num(-w * 0.62)} ${-h}L${num(-w * 0.3)} ${num(-h * 0.82)}L${num(w * 0.05)} ${num(-h * 0.86)}`,
  }),
  // Cruz latina de pontas em trevo sobre dois degraus.
  cross: (w, h) => {
    const t = w * 0.27
    const y = -h * 0.68
    return {
      face: `M${-w} 0V-3H${num(-w * 0.62)}V-6.4H${num(-t)}V${num(y + t)}H${num(-w * 0.8)}a${num(t)} ${num(t)} 0 1 1 0 ${num(-2 * t)}H${num(-t)}V${num(-h + t)}a${num(t)} ${num(t)} 0 1 1 ${num(2 * t)} 0V${num(y - t)}H${num(w * 0.8)}a${num(t)} ${num(t)} 0 1 1 0 ${num(2 * t)}H${num(t)}V-6.4H${num(w * 0.62)}V-3H${w}V0Z`,
      rim: `M${-w} 0V-3H${num(-w * 0.62)}V-6.4H${num(-t)}V${num(y + t)}H${num(-w * 0.8)}a${num(t)} ${num(t)} 0 1 1 0 ${num(-2 * t)}H${num(-t)}V${num(-h + t)}a${num(t)} ${num(t)} 0 0 1 ${num(t)} ${num(-t)}M${num(t)} ${num(y - t)}H${num(w * 0.8)}`,
    }
  },
  obelisk: (w, h) => ({
    face: `M${-w} 0V-4H${num(-w * 0.8)}V-9H${num(-w * 0.58)}L${num(-w * 0.36)} ${num(-h * 0.88)}L0 ${-h}L${num(w * 0.36)} ${num(-h * 0.88)}L${num(w * 0.58)} -9H${num(w * 0.8)}V-4H${w}V0Z`,
    rim: `M${-w} 0V-4H${num(-w * 0.8)}V-9H${num(-w * 0.58)}L${num(-w * 0.36)} ${num(-h * 0.88)}L0 ${-h}`,
  }),
  // Coluna partida: a vida interrompida.
  column: (w, h) => ({
    face: `M${-w} 0V-4H${num(-w * 0.76)}V-7H${num(-w * 0.56)}V${num(-h * 0.84)}L${num(-w * 0.2)} ${-h}L${num(w * 0.12)} ${num(-h * 0.8)}L${num(w * 0.56)} ${num(-h * 0.9)}V-7H${num(w * 0.76)}V-4H${w}V0Z`,
    rim: `M${-w} 0V-4H${num(-w * 0.76)}V-7H${num(-w * 0.56)}V${num(-h * 0.84)}L${num(-w * 0.2)} ${-h}L${num(w * 0.12)} ${num(-h * 0.8)}`,
  }),
}

// Relevos no alto da pedra, em volta de (0, 0): caveira, ampulheta, ramo de hera, cruz e o olho de dragão.
const EMBLEMS: Record<string, string> = {
  skull: 'M-3 0.4A3 3 0 1 1 3 0.4L2.2 1.6V3H-2.2V1.6ZM-1.9 -0.4a.9 .9 0 1 0 1.8 0a.9 .9 0 1 0 -1.8 0M0.1 -0.4a.9 .9 0 1 0 1.8 0a.9 .9 0 1 0 -1.8 0M-1 3V1.9M0 3V1.9M1 3V1.9',
  glass: 'M-2.4 -3H2.4M-2.4 3H2.4M-2 -3C-2 -1 -0.4 -0.6 -0.4 0C-0.4 0.6 -2 1 -2 3M2 -3C2 -1 0.4 -0.6 0.4 0C0.4 0.6 2 1 2 3M-3.4 0C-6 -2.4 -7 -1.4 -7.4 0C-6 -0.6 -5 0 -3.4 0M3.4 0C6 -2.4 7 -1.4 7.4 0C6 -0.6 5 0 3.4 0',
  ivy: 'M0 3.6C-1 1 1 -1 0 -3.6M0 1.6C-1.6 1.8 -2.8 1 -3 -0.4C-1.6 -0.6 -0.4 0.2 0 1.6M0 0C1.6 0.2 2.8 -0.6 3 -2C1.6 -2.2 0.4 -1.4 0 0M0 -1.6C-1.2 -1.4 -2.2 -2.2 -2.4 -3.4C-1.2 -3.6 -0.2 -2.8 0 -1.6',
  cross: 'M0 -3.4V3.4M-2.2 -1.2H2.2',
  eye: 'M-4 0C-2 -2.6 2 -2.6 4 0C2 2.6 -2 2.6 -4 0ZM0 -1.8C0.9 -0.6 0.9 0.6 0 1.8C-0.9 0.6 -0.9 -0.6 0 -1.8Z',
}
// Linhas do epitáfio: palavras gastas, em traços de comprimento irregular.
const epitaph = (w: number, y0: number, rows: number, seed: number) =>
  Array.from({ length: rows }, (_, r) => {
    const half = w * pick(seed + r, 0.45, 0.7)
    let d = ''
    for (let x = -half, k = 0; x < half; k++) {
      const word = pick(seed + r * 11 + k, 1.2, 3.6)
      if (noise(seed + r * 17 + k) > 0.15) d += `M${num(x)} ${num(y0 + r * 2.7)}h${num(Math.min(word, half - x))}`
      x += word + 1
    }
    return d
  }).join('')
// Musgo: manchas que sobem do pé pelo lado da sombra úmida.
const moss = (w: number, h: number, seed: number) =>
  Array.from({ length: 26 }, (_, k) => `M${num((noise(seed + k) * 2 - 1) * w * 0.9)} ${num(-(noise(seed + k + 40) ** 3) * h * 0.42 - 0.6)}h.01`).join('')

/** x e y da base, altura, forma, inclinação e relevo de uma pedra. */
export type Stone = { x: number; y: number; h: number; kind: string; lean?: number; emblem?: string; w?: number }
export function Tomb({ x, y, h, kind, lean = 0, emblem, w = h * 0.34 }: Stone) {
  const { face, rim } = SHAPES[kind](w, h)
  const seed = x * 3 + h
  const slab = kind === 'round' || kind === 'gothic' || kind === 'shoulder' || kind === 'broken'
  const depth = h * 0.09
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M${num(-w)} 0L${num(w * 1.1)} -1L${num(w + h * 0.95)} ${num(h * 0.16)}L${num(w * 0.4 + h * 0.3)} ${num(h * 0.17)}Z`} fill="#050907" opacity={0.42} />
      <g transform={`rotate(${lean})`}>
        {[1, 0.66, 0.33].map((k) => <path key={k} d={face} transform={`translate(${num(depth * k)} ${num(-depth * 0.34 * k)})`} fill={YARD.side} />)}
        <path d={face} fill="url(#graveyard-stone)" />
        {slab && (
          <g fill="none" stroke="#101A14" strokeLinecap="round">
            <path d={face} transform={`translate(0 ${num(-h * 0.05)}) scale(.8 .86)`} strokeWidth={0.6} opacity={0.6} />
            <path d={epitaph(w, -h * (kind === 'broken' ? 0.4 : 0.48), kind === 'broken' ? 3 : 4, seed)} strokeWidth={0.8} opacity={0.75} />
            <path d={epitaph(w, -h * (kind === 'broken' ? 0.4 : 0.48) + 0.7, kind === 'broken' ? 3 : 4, seed)} stroke={YARD.lit} strokeWidth={0.35} opacity={0.5} />
          </g>
        )}
        {emblem && (
          <g transform={`translate(0 ${num(-h * (slab ? 0.7 : 0.36))}) scale(${num(h / 34)})`} fill="none" strokeLinejoin="round">
            <path d={EMBLEMS[emblem]} transform="translate(.4 .5)" stroke={YARD.lit} strokeWidth={0.5} opacity={0.55} />
            <path d={EMBLEMS[emblem]} stroke="#0D1611" strokeWidth={0.8} />
          </g>
        )}
        {kind === 'obelisk' && <path d={`M0 ${-h}L${num(-w * 0.1)} ${num(-h * 0.86)}L${num(w * 0.12)} -9H${num(w * 0.58)}L${num(w * 0.36)} ${num(-h * 0.88)}Z`} fill="#0D1611" opacity={0.28} />}
        {kind === 'column' && <path d={[-0.34, -0.1, 0.14, 0.36].map((k) => `M${num(w * k)} -8V${num(-h * 0.76)}`).join('')} stroke="#101A14" strokeWidth={0.9} opacity={0.6} />}
        <path d={crack([w * 0.2, -h * 0.94], 100, h * 0.42, seed)} fill="none" stroke="#0A120E" strokeWidth={0.8} />
        <path d={moss(slab ? w : w * 0.55, slab ? h : h * 0.6, seed)} stroke={YARD.moss} strokeWidth={h * 0.05} strokeLinecap="round" />
        <path d={moss(slab ? w : w * 0.55, slab ? h : h * 0.6, seed)} transform="translate(-.4 -.5)" stroke="#7C9A66" strokeWidth={h * 0.018} strokeLinecap="round" opacity={0.7} />
        <path d={rim} fill="none" stroke={YARD.lit} strokeWidth={0.9} strokeLinejoin="round" opacity={0.85} />
      </g>
      <path d={samples(7).map((u, k) => `M${num(-w * 1.2 + u * w * 2.6)} 1.6q${num((noise(seed + k) - 0.5) * 3)} -3 ${num((noise(seed + k + 9) - 0.5) * 6)} ${num(-pick(seed + k + 18, 3, 7))}`).join('')} fill="none" stroke="#2B3D2C" strokeWidth={0.8} strokeLinecap="round" />
    </g>
  )
}

/** Cruz celta: o anel vazado, o entrelaçado no fuste e a base em degraus. */
export const CelticCross = ({ x, y, k = 1, lean = 0 }: { x: number; y: number; k?: number; lean?: number }) => {
  const body = 'M-11 0V-4H-8V-8H-4L-3 -29H-13V-37H-3.4L-2.8 -49H2.8L3.4 -37H13V-29H3L4 -8H8V-4H11V0Z'
  const ring = 'M-10 -33a10 10 0 1 0 20 0a10 10 0 1 0 -20 0ZM-7 -33a7 7 0 1 1 14 0a7 7 0 1 1 -14 0Z'
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M-11 0L12 -1L52 8L30 9Z" fill="#050907" opacity={0.42} />
      <g transform={`rotate(${lean})`}>
        <g fill={YARD.side} transform="translate(3 -1)"><path d={ring} fillRule="evenodd" /><path d={body} /></g>
        <path d={ring} fillRule="evenodd" fill="url(#graveyard-stone)" />
        <path d={body} fill="url(#graveyard-stone)" />
        {/* Trança: duas fitas que se cruzam fuste acima, e os nós dos braços. */}
        <g fill="none" stroke="#0F1913" strokeWidth={0.8}>
          <path d="M-2 -9C3 -12 3 -14 -1.6 -17C-2.8 -20 2.4 -20 1.8 -24C1 -27 -2 -27 -1.4 -30M2 -9C-3 -12 -3 -14 1.6 -17C2.8 -20 -2.4 -20 -1.8 -24C-1 -27 2 -27 1.4 -30" />
          <path d="M-11 -33C-9 -36 -7 -30 -5 -33M11 -33C9 -36 7 -30 5 -33M0 -46C-2 -44 2 -42 0 -40" />
          <circle cy={-33} r={2.6} />
          <circle cy={-33} r={0.8} />
        </g>
        <path d="M-11 0V-4H-8V-8H-4L-3 -29H-13V-37H-3.4L-2.8 -49H2.8M3.4 -37H13M-9.6 -36A10 10 0 0 1 -3.4 -42.4M-6.6 -31A7 7 0 0 0 -3.2 -27" fill="none" stroke={YARD.lit} strokeWidth={0.8} opacity={0.85} />
        <path d={moss(4, 40, x) + moss(9, 8, x + 3)} stroke={YARD.moss} strokeWidth={1.8} strokeLinecap="round" />
      </g>
    </g>
  )
}

/** Anjo que chora: curvado sobre o pedestal, o rosto nas mãos, as asas caídas, uma delas com a ponta quebrada. */
export const Angel = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-17 0L18 -1L80 12L46 13Z" fill="#050907" opacity={0.42} />
    <path d="M-17 0V-5H-14V-17H-16V-20H16V-17H14V-5H17V0Z" transform="translate(3 -1)" fill={YARD.side} />
    <path d="M-17 0V-5H-14V-17H-16V-20H16V-17H14V-5H17V0Z" fill="url(#graveyard-stone)" />
    <path d="M-11 -14.6H11V-7.4H-11Z" fill="none" stroke="#0F1913" strokeWidth={0.6} />
    <path d={epitaph(10, -12.4, 2, 31)} stroke="#0F1913" strokeWidth={0.8} />
    {/* Asa de lá, na sombra. */}
    <path d="M5 -58C15 -68 23 -58 22 -44C21.4 -34 17 -28 13 -22C12 -30 8 -44 5 -58Z" fill="#1A2720" />
    <path d="M9 -54C15 -50 18 -40 15 -28M13 -58C18 -52 20 -44 18 -34" fill="none" stroke="#0C1510" strokeWidth={0.7} />
    {/* Manto: a barra aberta, as dobras que caem do ombro. */}
    <path d="M-6 -56C-10 -46 -9 -34 -13 -20H12C9 -32 9.6 -46 6 -56C3 -60 -3 -60 -6 -56Z" fill="url(#graveyard-stone)" />
    <path d="M-5 -46C-7 -38 -7 -28 -9.6 -20.4M-1 -42C-2.4 -34 -2 -28 -3.6 -20.4M3 -44C3.4 -36 3.4 -28 3 -20.4M6 -48C7.4 -38 7 -28 8.4 -20.4" fill="none" stroke="#0F1913" strokeWidth={0.8} opacity={0.75} />
    <path d="M-7.6 -40C-9 -32 -9 -26 -11.6 -20.4M-2.6 -40C-4 -32 -4 -26 -5.6 -20.4M4.6 -42C5 -34 5 -28 5 -20.4" fill="none" stroke={YARD.lit} strokeWidth={0.5} opacity={0.5} />
    {/* Asa de cá, com as três fileiras de penas. */}
    <path d="M-4 -58C-14 -70 -24 -60 -23.4 -45C-23 -35 -19.4 -29 -17 -23L-14.6 -27L-13.4 -22L-11.6 -29C-10 -38 -6 -48 -4 -58Z" fill="url(#graveyard-stone)" />
    <path d="M-20 -58C-22 -50 -21 -40 -17.4 -30M-16 -61C-18.6 -52 -17.6 -42 -14 -31M-12 -61C-14 -54 -13.4 -44 -11.4 -34M-8.4 -59.6C-10 -52 -9.6 -46 -8.6 -42" fill="none" stroke="#0F1913" strokeWidth={0.7} opacity={0.8} />
    <path d="M-22.4 -52C-18 -48 -12 -48 -7 -50M-22 -43C-18 -39.6 -13 -40 -9 -42" fill="none" stroke="#0F1913" strokeWidth={0.6} opacity={0.6} />
    <path d="M-17 -23C-19.4 -29 -23 -35 -23.4 -45C-24 -60 -14 -70 -4 -58" fill="none" stroke={YARD.lit} strokeWidth={0.9} opacity={0.9} />
    {/* Cabeça baixa: o véu, o cabelo e as mãos que cobrem o rosto. */}
    <path d="M-6.4 -56C-9.6 -62 -7.6 -70 -1.4 -71C4.4 -71.6 7 -66 5.6 -59C5 -56 2 -54 -1 -54Z" fill="url(#graveyard-stone)" />
    <path d="M-7 -58C-8.4 -64 -6 -69 -1.4 -71M-4 -58C-5 -63 -3 -66 0 -68M3 -57C4.6 -61 4 -65 2.6 -67.6" fill="none" stroke="#0F1913" strokeWidth={0.7} opacity={0.6} />
    <path d="M-7.6 -58C-8.8 -65 -6 -70 -1.4 -71.2" fill="none" stroke={YARD.lit} strokeWidth={0.9} />
    <path d="M-6 -54C-10 -50 -11.4 -46 -9.4 -44.6C-7.4 -43.6 -5 -50 -3.4 -55L-2.2 -62.4L-3.4 -65L-5.4 -61.6ZM5 -53C6.6 -48 5.6 -44.6 3.6 -45C1.4 -46 0 -51 -0.8 -55L-1.4 -62.4L0.4 -64.6L2 -60.6Z" fill="#3E5145" stroke="#0F1913" strokeWidth={0.5} />
    <path d="M-5.2 -61.4L-3.4 -64.8M-9.6 -45.6C-11 -48 -9 -51.4 -6.4 -54" fill="none" stroke={YARD.lit} strokeWidth={0.7} />
    {/* Lágrimas de limo que escorreram pela pedra. */}
    <path d="M-2 -55V-44M0.6 -54V-47M-13 -17V-8M8 -17V-10" stroke="#0C1510" strokeWidth={0.9} opacity={0.5} strokeLinecap="round" />
    <path d={moss(15, 40, 77)} stroke={YARD.moss} strokeWidth={2} strokeLinecap="round" />
    <path d="M-17 0V-5H-14V-17H-16V-20H-12" fill="none" stroke={YARD.lit} strokeWidth={0.9} opacity={0.85} />
  </g>
)

// Fiadas de cantaria do mausoléu.
const ASHLAR = [-10, -18, -26, -34, -42].map((y, r) => `M-38 ${y}H38${samples(6).slice(1, -1).map((u) => `M${num(-38 + u * 76 + (r % 2) * 6)} ${y}v8`).join('')}`).join('')

/** Mausoléu da família: frontão, colunas, a porta de ferro entreaberta e, por dentro, a luz da alma quando ele se fere. */
export const Mausoleum = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-46 0L50 -2L150 18L70 20Z" fill="#050907" opacity={0.42} />
    {/* Lateral na sombra e a água do telhado, fugindo para a direita. */}
    <path d="M40 0V-50L78 -46V-3Z" fill="#111A15" />
    <path d="M52 -14V-34C52 -40 58 -40 58 -33.4V-13.4Z" fill="#070C0A" />
    <path d="M0 -76L40 -52L82 -47L46 -70Z" fill="#1A2720" />
    <path d="M12 -69.4L54 -65M24 -62L64 -58M34 -55.6L74 -51.6" stroke="#0C1510" strokeWidth={0.7} />
    <path d="M-40 0V-50H40V0Z" fill="url(#graveyard-stone)" />
    <path d={ASHLAR} fill="none" stroke="#111B15" strokeWidth={0.6} opacity={0.7} />
    {/* Frontão com o crânio de dragão em relevo e o friso com o nome do jazigo. */}
    <path d="M-44 -50L0 -78L44 -50Z" fill="url(#graveyard-stone)" />
    <path d="M-34 -52.4L0 -73.6L34 -52.4Z" fill="#17221B" />
    <path d="M-15 -54C-15 -57 -11 -59 -7 -59.6C-4 -64 4 -66 9 -63C12.6 -60 12 -56 9 -54ZM9 -63L18 -67L13 -60ZM5 -65L12 -71L9 -64Z" fill="#43574A" stroke="#8BA68D" strokeWidth={0.4} />
    <path d="M1.6 -60.4a2 1.8 0 1 0 4 0a2 1.8 0 1 0 -4 0M-6 -57.4a1.4 1.1 0 1 0 2.8 0a1.4 1.1 0 1 0 -2.8 0" fill="#0B120E" />
    <path d="M-44 -50H44V-43H-44Z" fill="#33443A" />
    <text y={-44.4} textAnchor="middle" fontSize={5.4} letterSpacing={1.5} fontFamily="Georgia, serif" fill="#0D1611">OSSA DRACONVM</text>
    <path d="M-44 -50L0 -78L8 -73M-44 -50H44M-44 -43V-50" fill="none" stroke={YARD.lit} strokeWidth={0.9} opacity={0.85} />
    {/* Vão da porta: a folha de lá fechada, a de cá aberta para dentro. */}
    <path d="M-12 0V-30C-12 -38 12 -38 12 -30V0Z" fill="#060A08" />
    {s > 0 && (
      <g>
        <path d="M-12 0V-30C-12 -38 12 -38 12 -30V0Z" fill="url(#graveyard-crypt)" opacity={0.35 + s * 0.15} />
        <path d="M-12 0L-40 12H26L12 0Z" fill={GLOW} opacity={0.05 + s * 0.03} />
      </g>
    )}
    <path d="M0 0V-35.6C6 -35.6 12 -34 12 -30V0Z" fill="#121C16" stroke="#3E5145" strokeWidth={0.6} />
    <path d="M3 0V-34.8M6 0V-34.4M9 0V-33M0 -11H12M0 -23H12" stroke="#2C3B32" strokeWidth={0.8} />
    <circle cx={6} cy={-17} r={3} fill="none" stroke="#5E7864" strokeWidth={0.8} />
    <path d="M-12 1.4V-30C-12 -32.6 -10 -34 -8 -34.8L-6.4 -31V3.4Z" fill="#1C2821" stroke="#5E7864" strokeWidth={0.5} />
    {/* Colunas dos lados, com o capitel e a base. */}
    {[-30, 24].map((cx) => (
      <g key={cx}>
        <path d={`M${cx - 1} -1V-4H${cx + 1}V-39H${cx - 1}V-43H${cx + 9}V-39H${cx + 7}V-4H${cx + 9}V-1Z`} fill="url(#graveyard-column)" />
        <path d={`M${cx + 3} -5V-38M${cx + 5} -5V-38`} stroke="#101A14" strokeWidth={0.6} opacity={0.7} />
        <path d={`M${cx + 1.4} -4V-39M${cx - 1} -43H${cx + 8}`} stroke={YARD.lit} strokeWidth={0.7} opacity={0.8} />
      </g>
    ))}
    {/* Degraus, urnas nas pontas do frontão e a hera que toma o canto. */}
    <path d="M-42 0H42V3.4H-42ZM-46 3.4H46V7H-46Z" fill="#2B3A32" stroke="#0F1913" strokeWidth={0.5} />
    <path d="M-42 0H42M-46 3.4H46" stroke={YARD.lit} strokeWidth={0.6} opacity={0.6} />
    {[-42, 42].map((cx) => <path key={cx} d={`M${cx - 2} -50V-52H${cx - 1}C${cx - 4} -54 ${cx - 4} -57 ${cx - 2.4} -58.6H${cx + 2.4}C${cx + 4} -57 ${cx + 4} -54 ${cx + 1} -52H${cx + 2}V-50ZM${cx - 1.4} -59.4L${cx} -62L${cx + 1.4} -59.4Z`} fill="#3C5043" stroke={YARD.lit} strokeWidth={0.4} />)}
    <path d={Array.from({ length: 54 }, (_, k) => `M${num(-41 + noise(k + 900) ** 2 * 22)} ${num(-noise(k + 960) * 56 * (1 - noise(k + 900) * 0.6))}h.01`).join('')} stroke="#1B2C1D" strokeWidth={3.6} strokeLinecap="round" />
    <path d={Array.from({ length: 26 }, (_, k) => `M${num(-42 + noise(k + 900) ** 2 * 21)} ${num(-0.8 - noise(k + 960) * 56 * (1 - noise(k + 900) * 0.6))}h.01`).join('')} stroke="#5B7A50" strokeWidth={1.6} strokeLinecap="round" />
    <path d={crack([-18, -50], 95, 28, 7) + crack([30, -46], 80, 22, 19)} fill="none" stroke="#0A120E" strokeWidth={0.8} />
  </g>
)

/** Túmulo de mesa: a laje rachada, deslocada, e a fresta por onde sai a luz da alma. */
export const TableTomb = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-30 0L34 0L84 11L20 12Z" fill="#050907" opacity={0.42} />
    <path d="M30 0V-15L40 -19V-4Z" fill="#101813" />
    <path d="M-30 0V-15H30V0Z" fill="url(#graveyard-stone)" />
    {[-22, -7.4, 7.4, 22].map((cx) => <path key={cx} d={`M${cx - 5} -2V-9Q${cx} -15 ${cx + 5} -9V-2Z`} fill="#17221B" stroke="#4A6150" strokeWidth={0.4} />)}
    <path d="M-30 -15L-20 -20H42L31 -15Z" fill={s > 0 ? '#1D5A2C' : '#070C0A'} />
    {s > 0 && <path d="M-24 -16L-14 -36L30 -34L34 -17Z" fill="url(#graveyard-leak)" opacity={0.25 + s * 0.15} />}
    {/* A laje em dois pedaços, o da direita escorregado. */}
    <path d="M-34 -15.4L-23 -21.4H2L-1 -19L2 -17.6L-2 -15.4Z" fill="#40544A" />
    <path d="M-34 -15.4H-2L-2.6 -12.4H-34Z" fill="#2B3A32" />
    <path d="M7 -13.6L11 -16L8.4 -17.4L13 -20H46L38 -11Z" fill="#374A40" />
    <path d="M7 -13.6L38 -11V-8L7 -10.6Z" fill="#1F2C25" />
    <path d="M-34 -15.4L-23 -21.4H2M13 -20H46M-34 -15.4V-12.4" fill="none" stroke={YARD.lit} strokeWidth={0.8} opacity={0.85} />
    <path d="M-20 -18.6H-9M-14.6 -20.4L-15.6 -16.6M18 -17.4H30" stroke="#17221B" strokeWidth={0.8} />
    <path d={moss(30, 26, 51) + moss(29, 20, 57)} stroke={YARD.moss} strokeWidth={1.8} strokeLinecap="round" />
  </g>
)

// Tábua da cruz de madeira, com os veios.
const PLANK = 'M-1.8 0L-1.6 -26L-0.4 -28L1.7 -26.6L1.6 0Z'
/** Cova rasa: a cruz de duas tábuas amarrada com corda e o monte de terra com pedras em volta. */
export const WoodenGrave = ({ x, y, lean }: { x: number; y: number; lean: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-6 1C2 -5 24 -5 32 1C36 4 -10 4 -6 1Z" fill="#1A241C" />
    <path d="M-4 0C4 -4.4 22 -4.4 30 0" fill="none" stroke="#50694F" strokeWidth={0.7} opacity={0.7} />
    {samples(6).map((u, k) => <path key={k} d={poly([[-5 + u * 36, 3], [-4.4 + u * 36, 0.8 - noise(k + x)], [-2 + u * 36, 0.6], [-1 + u * 36, 3]])} fill="#33443A" stroke="#6C8870" strokeWidth={0.3} />)}
    <g transform={`rotate(${lean})`}>
      <path d={PLANK} fill="#28271D" />
      <path d="M-8.6 -18.8L8.4 -21L8.8 -18L-8.2 -15.8Z" fill="#322F22" />
      <path d="M-0.8 -2V-25M0.7 -4V-22M-7 -17.6L7 -19.6" stroke="#12120C" strokeWidth={0.4} />
      <path d="M-1.8 0L-1.6 -26L-0.4 -28M-8.6 -18.8L8.4 -21" fill="none" stroke="#8C9A78" strokeWidth={0.6} />
      <path d="M-2.4 -21L2.6 -16M2.4 -21.4L-2.2 -15.6M-2.2 -18.6H2.4" stroke="#8D8462" strokeWidth={0.7} />
    </g>
  </g>
)

export const TOMB_DEFS: ReactNode = (
  <>
    <linearGradient id="graveyard-stone" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#5B7462" />
      <stop offset=".4" stopColor="#36483D" />
      <stop offset="1" stopColor="#1A2720" />
    </linearGradient>
    <linearGradient id="graveyard-column">
      <stop offset="0" stopColor="#6D8872" />
      <stop offset=".45" stopColor="#3C5043" />
      <stop offset="1" stopColor="#141E18" />
    </linearGradient>
    <linearGradient id="graveyard-crypt" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#B8FFB4" />
      <stop offset=".5" stopColor="#3DC862" />
      <stop offset="1" stopColor="#0E3A1C" />
    </linearGradient>
    <linearGradient id="graveyard-leak" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stopColor="#8CF59A" stopOpacity={0.8} />
      <stop offset="1" stopColor="#8CF59A" stopOpacity={0} />
    </linearGradient>
  </>
)
