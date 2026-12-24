import { noise, num, useDef, type Pt } from '../../battle/art'
import { blade } from '../kitsune/fur'
import { FUR, tabby } from './coat'

/*
 * Olhos de gata velha: o de cá inteiro e o de lá estreito pelo três quartos. De fora para dentro: a pele preta da
 * pálpebra (o "rímel" do tigrado), a íris funda na sombra da pálpebra de cima, as fibras em volta da fenda, o anel escuro
 * da borda e a córnea molhada, que reflete a lua e a janela acesa da loja.
 */
type EyeShape = { at: Pt; r: Pt; lid: string; open: string; top: string; low: string; fold: string; shut: string }
const NEAR: EyeShape = {
  at: [290.8, 106.5], r: [7, 4.8],
  lid: 'M281.6 109.4C284.6 103.8 292 99.8 300 105.2C296.6 111.2 288.4 113 281.6 109.4Z', open: 'M284 107.6Q290 101.6 298 105.4Q292 112 284 107.6Z',
  top: 'M284 107.6Q290 101.6 298 105.4Q290.8 104.4 284 107.6Z', low: 'M284 107.6Q292 112 298 105.4Q291.4 110 284 107.6Z',
  fold: 'M283 105Q289.6 97.8 299.6 102.4', shut: 'M282 106.4Q290.6 111.4 299.4 105.4',
}
const FAR: EyeShape = {
  at: [274.6, 104.2], r: [4, 3.4],
  lid: 'M269.8 106C272.6 100 276.4 99.4 279.4 102.8C277.4 108.4 273 109.4 269.8 106Z', open: 'M271 105Q274 101 278 103.2Q275.6 107.6 271 105Z',
  top: 'M271 105Q274 101 278 103.2Q274.4 102.8 271 105Z', low: 'M271 105Q275.6 107.6 278 103.2Q274.8 106 271 105Z',
  fold: 'M270.4 102.6Q274 98 279 101', shut: 'M269.8 104.2Q274.4 107.4 279 103.4',
}
const EYES = [NEAR, FAR]
// Fibras da íris: umas saem da pupila, claras, e outras param no meio, escuras; na gata velha há sardas entre elas.
const fibers = ({ at: [x, y], r: [rx, ry] }: EyeShape, count: number, from: number, to: number, seed: number) => Array.from({ length: count }, (_, k) => {
  const a = ((k + noise(seed + k)) / count) * 2 * Math.PI
  const [r0, r1] = [from + noise(seed + k + 40) * 0.12, to - noise(seed + k + 80) * 0.3]
  return `M${num(x + Math.cos(a) * rx * r0)} ${num(y + Math.sin(a) * ry * r0)}L${num(x + Math.cos(a) * rx * r1)} ${num(y + Math.sin(a) * ry * r1)}`
}).join('')
const PALE = EYES.map((eye, i) => fibers(eye, 26 - i * 8, 0.2, 0.9, 700 + i * 90)).join('')
const DARK = EYES.map((eye, i) => fibers(eye, 22 - i * 7, 0.45, 1.05, 760 + i * 90)).join('')
const FRECKLES = 'M287.6 105.6h.1M293.8 104.2h.1M295 107.4h.1M289.4 108.6h.1M288.6 107.4h.1'
const LASHES = [285.4, 287.4, 289.6, 291.8, 294, 296].map((x, k) => blade(x, 104.6 - Math.sin(((x - 284) / 14) * Math.PI) * 1.5, -104 + k * 9, 1.8 + noise(k + 30) * 0.8, 0.28)).join('')
// Terceira pálpebra (membrana nictitante): no gato exausto ela cobre o canto de dentro do olho (25%).
const HAWS = 'M284 107.6Q286.6 104.6 290.2 104Q289.4 108 285.6 108.6ZM271 105Q272.6 103 274.8 102.4Q274.4 105 271.8 105.6Z'
const HAW_VEINS = 'M284.8 107.4L288.6 105.6M285.6 108L288.8 107M271.8 104.8L274 103.6'
const TIRED = 'M283.4 107.8Q290 101 298.6 105.2L297.4 106.8Q290 104.6 284.6 108.4ZM270.6 105.2Q274 100.6 278.4 103L277.6 104.4Q274 103.2 271.4 105.6Z'
const DEAD = 'M286 103.6l8 6M294 103.6l-8 6M272 102.4l4.6 4M276.6 102.4l-4.6 4'
const TEARS = 'M284.6 109.2Q283.4 113 280.6 116.4Q283.8 114 285.8 109.8Z'

type Clock = { dur: number; pupils: string[]; shine: string }

/** clock é o passeio: a pupila fecha perto da loja acesa e o fundo do olho devolve a luz na meia-volta. */
export function Eyes({ s, lost, clock }: { s: number; lost: number; clock?: Clock }) {
  const def = useDef()
  const fur = tabby(FUR[s])
  if (s === 4) return <path d={DEAD} fill="none" stroke="#1A120C" strokeWidth={1.4} strokeLinecap="round" />
  return (
    <>
      {EYES.map((eye) => <path key={eye.lid} d={eye.lid} fill="#1A100A" />)}
      <g className="neko-open">
        {EYES.map((eye) => <path key={eye.open} d={eye.open} fill={def.url('neko-iris')} />)}
        <g clipPath={def.url('neko-eye-clip')}>
          <path d={DARK} stroke="#7A5614" strokeWidth={0.35} opacity={0.8} />
          <path d={PALE} stroke="#FBF2A4" strokeWidth={0.3} opacity={0.75} />
          <path d={FRECKLES} stroke="#5A3A14" strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />
          {EYES.map((eye) => <path key={eye.open} d={eye.open} fill="none" stroke="#3E2C08" strokeWidth={1.1} opacity={0.7} />)}
          {clock && EYES.map(({ at: [x, y] }, i) => (
            <ellipse key={x} cx={x} cy={y} rx={i ? 1.4 : 2} ry="3.4" fill="#C8F08A" opacity={0}>
              <animate attributeName="opacity" values="0;0;0.8;0;0" keyTimes={clock.shine} dur={`${clock.dur}s`} repeatCount="indefinite" />
            </ellipse>
          ))}
          <g className="neko-pupil">
            {EYES.map(({ at: [x, y] }, i) => (
              <ellipse key={x} cx={x} cy={y} rx={(s === 3 ? 1.9 : 1.1) * (i ? 0.64 : 1)} ry={i ? 2.6 : 3.8} fill="#0D0907">
                {clock && <animate attributeName="rx" values={clock.pupils[i]} dur={`${clock.dur}s`} repeatCount="indefinite" />}
              </ellipse>
            ))}
          </g>
          {/* A lente da gata velha fica azulada e embaçada no meio (esclerose nuclear), mais visível na pupila aberta. */}
          {EYES.map(({ at: [x, y] }, i) => <ellipse key={x} cx={x} cy={y} rx={i ? 1.6 : 2.4} ry={i ? 1.8 : 2.6} fill="#A8C0D8" opacity={0.08 + s * 0.04} />)}
          {EYES.map((eye) => <path key={eye.top} d={eye.top} fill="#140C04" opacity={0.5} />)}
          {EYES.map((eye) => <path key={eye.low} d={eye.low} fill="#FFFBD0" opacity={0.35} />)}
          <path d="M287.2 104.4h1.5v1.3h-1.5ZM289 104.4h1.5v1.3h-1.5ZM272.8 103.2h.8v.8h-.8Z" fill="#FFE8B0" opacity={0.7} />
          <path d="M292 104.2C293.4 103.6 294.4 104.4 294 105.4C293 106.2 291.8 105.4 292 104.2ZM275.4 102.8C276.4 102.4 277 103 276.6 103.6C276 104 275.2 103.6 275.4 102.8Z" fill="#FFFFFF" />
          {/* A pálpebra de cima pesa conforme ela perde vida. */}
          <path d={NEAR.open} fill={fur.skin} transform={`translate(0 101.6) scale(1 ${num(lost * 0.45)}) translate(0 -101.6)`} />
          <path d={FAR.open} fill={fur.skin} transform={`translate(0 101) scale(1 ${num(lost * 0.45)}) translate(0 -101)`} />
          {s === 3 && <path d={HAWS} fill="#D8C4BC" />}
          {s === 3 && <path d={HAW_VEINS} stroke="#B0665E" strokeWidth={0.3} strokeLinecap="round" />}
        </g>
        {s === 3 && <path d={TIRED} fill={fur.dark} />}
        {/* O canto de dentro, rosado, e a linha de água da pálpebra de baixo. */}
        <path d="M282.6 108.6Q284 107.2 285.2 107.8Q284.4 109.2 282.6 108.6Z" fill="#B8706A" />
        <path d="M285.4 108.9Q291.6 111.6 297.4 106.4M271.8 105.9Q275 107.6 277.8 104" fill="none" stroke="#F0E4DC" strokeWidth={0.35} strokeLinecap="round" opacity={0.7} />
        {/* Piscada lenta (o "eu confio" do gato) de tempos em tempos. */}
        {EYES.map((eye) => (
          <g key={eye.open} className="neko-blink">
            <path d={eye.lid} fill={fur.light} />
            <path d={eye.shut} fill="none" stroke="#1A120C" strokeWidth={1.1} strokeLinecap="round" />
          </g>
        ))}
      </g>
      <path d={LASHES} fill="#1A120C" />
      {EYES.map((eye) => <path key={eye.fold} d={eye.fold} fill="none" stroke={fur.deep} strokeWidth={0.8} strokeLinecap="round" opacity={0.7} />)}
      {/* Fechado no susto: a pálpebra inteira, com o vinco apertado e as rugas no canto. */}
      <g className="neko-squint">
        {EYES.map((eye) => <path key={eye.lid} d={eye.lid} fill={fur.light} />)}
        {EYES.map((eye) => <path key={eye.shut} d={eye.shut} fill="none" stroke="#1A120C" strokeWidth={1.4} strokeLinecap="round" />)}
        <path d="M284 103.6Q290 104.4 296 102M299.6 104l3.4 -1.4M300 106l3.6 .4M272 102.4Q275 102.8 277.6 101.4" fill="none" stroke={fur.deep} strokeWidth={0.7} strokeLinecap="round" />
      </g>
      {s >= 2 && <path d={TEARS} fill="#3A2416" opacity={0.45} />}
    </>
  )
}

export const EYE_CLIP = NEAR.open + FAR.open
