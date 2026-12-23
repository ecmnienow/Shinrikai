import { add, at, num, pt, STILL, useDef, type Pt } from '../../battle/art'
import { ribbon } from './cloth'
import { CHITIN, line, pick } from './look'

/*
 * O que a aranha faz com o rosto de mulher, no espaço da cabeça: os seis olhos a mais, que nascem na testa e vão se abrindo com o
 * dano, e as veias de quitina que descem da têmpora e sobem do queixo como
 * rachaduras de porcelana. A pele de baixo aparece escura nas lascas.
 */
type Eye = { at: Pt; r: number; tilt: number; from: number }
// from: faixa em que o olho começa a abrir. Os dois do meio são os maiores, como os medianos da aranha.
const EYES: Eye[] = [
  { at: [349.6, 69.6], r: 1.75, tilt: -8, from: 1 },
  { at: [356, 68.6], r: 1.9, tilt: 8, from: 1 },
  { at: [345, 73.4], r: 1.2, tilt: -30, from: 2 },
  { at: [361.4, 71.2], r: 1.35, tilt: 28, from: 2 },
  { at: [343, 78.4], r: 0.9, tilt: -58, from: 3 },
  { at: [366, 75.8], r: 1.05, tilt: 52, from: 3 },
]
const OPENING = [0, 0.38, 0.72, 1, 0.55]

function ExtraEye({ eye: { at: [x, y], r, tilt, from }, s, k }: { eye: Eye; s: number; k: number }) {
  const def = useDef()
  const open = OPENING[Math.min(4, s - from + (from > 1 ? 2 : 1))]
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <ellipse rx={num(r * 1.8)} ry={num(r * 1.5)} fill={def.url('joro-eye-glow')} opacity={s === 4 ? 0 : 0.75} />
      <g>
        {!STILL && s < 4 && <animateTransform attributeName="transform" type="scale" values="1 1;1 1;1 .08;1 1;1 1" keyTimes="0;.46;.48;.5;1" dur={`${5.2 + k * 0.9}s`} begin={`${-k * 1.3}s`} repeatCount="indefinite" />}
        <path d={`M${num(-r * 1.5)} 0Q0 ${num(-r * 2.1 * open)} ${num(r * 1.5)} 0Q0 ${num(r * 1.9 * open)} ${num(-r * 1.5)} 0Z`} fill="#2A0308" stroke="#6E2A34" strokeWidth={0.35} />
        <ellipse rx={num(r * 0.82)} ry={num(r * 0.86 * open)} fill={def.url(s === 4 ? 'joro-eye-dead' : 'joro-eye')} />
        <ellipse cx={num(r * 0.3)} cy={num(-r * 0.34 * open)} rx={num(r * 0.24)} ry={num(r * 0.2 * open)} fill="#FFFFFF" opacity={s === 4 ? 0.25 : 0.95} />
        <path d={`M${num(-r * 0.5)} ${num(r * 0.42 * open)}Q0 ${num(r * 0.72 * open)} ${num(r * 0.5)} ${num(r * 0.4 * open)}`} fill="none" stroke="#FF8A5A" strokeWidth={num(r * 0.12)} opacity={s === 4 ? 0 : 0.8} />
      </g>
    </g>
  )
}

// Veia que nasce em a, anda na direção de b e solta um ramo no meio; nasce com o ponto de vida hits.
const crackle = (a: Pt, b: Pt, w: number, seed: number) => {
  const bend = (t: number, d: number): Pt => [a[0] + (b[0] - a[0]) * t + d * pick(seed, 0.5, 1), a[1] + (b[1] - a[1]) * t - d * pick(seed + 1, 0.4, 1)]
  const c: Pt[] = [a, bend(0.35, 1.8), bend(0.68, -1.4), b]
  const fork = at(c, 0.48)
  const twig: Pt[] = [fork, add(fork, [pick(seed + 2, -1.4, 1.4), 1.2]), add(fork, [pick(seed + 3, -2.4, 2.4), 2.2]), add(fork, [pick(seed + 4, -3, 3), 3.6])]
  return { body: ribbon(c, (t) => w * (1 - 0.85 * t)) + ribbon(twig, (t) => w * 0.55 * (1 - 0.9 * t), undefined, 6), lit: line([0.05, 0.25, 0.45, 0.65].map((t) => add(at(c, t), [w * 0.7, 0]))) }
}
const VEINS: { hits: number; art: ReturnType<typeof crackle> }[] = [
  { hits: 3, art: crackle([370.4, 82], [364, 86.6], 0.42, 3) },
  { hits: 5, art: crackle([339.4, 88.6], [344.8, 91.6], 0.42, 7) },
  { hits: 6, art: crackle([369.6, 88], [361.6, 94.4], 0.52, 11) },
  { hits: 8, art: crackle([347, 104.2], [348.4, 95.6], 0.5, 13) },
  { hits: 9, art: crackle([364.4, 66.4], [357.4, 73.4], 0.5, 17) },
  { hits: 10, art: crackle([341.6, 95.6], [346.6, 88.4], 0.55, 23) },
  { hits: 11, art: crackle([358.4, 101.6], [357, 91.6], 0.6, 29) },
]
// Lascas da pele de porcelana que caíram, com a quitina por baixo.
const CHIPS: { hits: number; d: string; lit: string }[] = [
  { hits: 7, d: 'M368.8 84.4L370.6 81.4L370.8 87.4L368.6 90.8L366.6 88.6Z', lit: 'M366.6 88.6L368.8 84.4L370.6 81.4' },
  { hits: 10, d: 'M341.4 94.4L343.8 95.6L344.6 99.4L343.2 100.2Z', lit: 'M341.4 94.4L343.8 95.6L344.6 99.4' },
]
// Corte no lábio e o fio de sangue até o queixo: é a metade humana que sangra vermelho.
const SPLIT_LIP = 'M350.5 99.3C351.1 100.4 350.8 101.6 351.1 103.4'

export function Mask({ s, hits }: { s: number; hits: number }) {
  return (
    <g>
      {CHIPS.filter((c) => c.hits <= hits).map(({ hits: h, d, lit }) => (
        <g key={h}>
          <path d={d} fill={CHITIN.base} />
          <path d={lit} fill="none" stroke="#FFFFFF" strokeWidth={0.4} strokeLinejoin="round" opacity={0.85} />
        </g>
      ))}
      {VEINS.filter((v) => v.hits <= hits).map(({ hits: h, art }) => (
        <g key={h}>
          <path d={art.body} fill={CHITIN.face} />
          <path d={art.lit} fill="none" stroke="#FFFFFF" strokeWidth={0.25} opacity={0.6} />
        </g>
      ))}
      {hits >= 8 && <path d={SPLIT_LIP} fill="none" stroke="#9A0E1E" strokeWidth={0.55} strokeLinecap="round" />}
      {EYES.map((eye, k) => s >= eye.from && <ExtraEye key={pt(eye.at)} eye={eye} s={s} k={k} />)}
    </g>
  )
}
