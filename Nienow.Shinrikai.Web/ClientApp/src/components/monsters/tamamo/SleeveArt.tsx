import type { ReactNode } from 'react'
import { useDef } from '../../battle/art'
import type { Side } from '../nure/clips'

/*
 * Peças vazias da manga de sleeve.ts, na ordem de pintar, para o quimono de qualquer personagem: a cor e a largura vêm do look, e a
 * estampa, a bainha e o que sai da boca, dos filhos.
 */
export type Part = 'upper' | 'fore' | 'bag' | 'drape'
const FRONT: Part[] = ['drape', 'fore', 'bag']
/** O braço inteiro ou só do cotovelo em diante, quando o ombro foi pintado antes, por baixo do cabelo (SleeveTop). */
const WHOLE: Part[] = ['upper', ...FRONT]
export type SleeveLook = {
  /** Prefixo dos ids e a forma por onde o contorno não passa, na emenda do ombro. */
  id: string
  seam: Partial<Record<Side, string>>
  cloth: string
  edge: string
  /** Dobra na sombra, crista acesa e a luz que corre pelo alto do braço de cada lado. */
  fold: string
  ridge: string
  light: Record<Side, string>
  inside: string
  /** Avesso na borda de lá e as sedas da boca, da de fora para a de dentro. */
  lining: string
  lips: string[]
}
type SilkProps = { side: Side; look: SleeveLook; /** Estampa, em volta do ponto 0 0 no meio da manga. */ scene: ReactNode; /** Bordado preso ao ombro, que não anda com a estampa. */ crest?: ReactNode; hem?: ReactNode }

/** Contorno, que as peças de pano cobrem para dentro da silhueta. */
const Edge = ({ side, look, parts, seam }: { side: Side; look: SleeveLook; parts: Part[]; seam?: string }) => (
  <g clipPath={seam}>{parts.map((part) => <path key={part} data-r={`${side}.${part}`} stroke={look.edge} strokeWidth={1.3} />)}</g>
)

function Silk({ side, look: { id, cloth, fold, ridge, light }, parts, scene, crest, hem }: SilkProps & { parts: Part[] }) {
  const def = useDef()
  const clip = `${id}-${side}-${parts[0]}`
  return (
    <g>
      <clipPath id={def.id(clip)} clipPath={def.url(`${id}-${side}-gap`)}>{parts.map((part) => <path key={part} data-r={`${side}.${part}`} />)}</clipPath>
      <g clipPath={def.url(clip)}>
        {parts.map((part) => <path key={part} data-r={`${side}.${part}`} fill={cloth} />)}
        <g data-r={`${side}.motif`}>{scene}</g>
        {crest}
        {parts.includes('upper') && (
          <g>
            <path data-r={`${side}.pull`} stroke={fold} strokeWidth={2.6} opacity={0.42} />
            <path data-r={`${side}.lit.upper`} stroke={light[side]} strokeWidth={5} opacity={0.1} />
          </g>
        )}
        {parts.includes('bag') && (
          <g>
            <path data-r={`${side}.shade`} fill={fold} opacity={0.26} />
            <path data-r={`${side}.valleys`} stroke={fold} strokeWidth={2.6} opacity={0.42} />
            <path data-r={`${side}.ridges`} stroke={ridge} strokeWidth={1.1} opacity={0.42} />
            <path data-r={`${side}.lit`} stroke={light[side]} strokeWidth={5} opacity={0.1} />
            <path data-r={`${side}.hem`} stroke={fold} strokeWidth={5} opacity={0.4} />
            {hem}
          </g>
        )}
      </g>
    </g>
  )
}

/** Ombro e braço da manga, para pintar por baixo do cabelo; do cotovelo em diante quem pinta é Sleeve, sem whole. */
export const SleeveTop = (props: Omit<SilkProps, 'hem'>) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <Edge {...props} parts={['upper']} />
    <Silk {...props} parts={['upper']} />
  </g>
)

/**
 * Manga com o forro e as sedas de baixo na boca; children é o que sai dela, entre a borda de trás e a da frente, e passa por cima
 * do ombro quando o braço se dobra.
 */
export function Sleeve({ children, whole = true, ...props }: SilkProps & { whole?: boolean; children: ReactNode }) {
  const { side, look: { id, seam, inside, lining, lips } } = props
  const def = useDef()
  const [gap, joint, mouth] = ['gap', 'seam', 'mouth'].map((name) => `${id}-${side}-${name}`)
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <radialGradient id={def.id(`${id}-${side}-depth`)} cy=".42">
        <stop offset="0" stopColor="#14040A" stopOpacity={0.9} />
        <stop offset="1" stopColor="#14040A" stopOpacity={0.25} />
      </radialGradient>
      <clipPath id={def.id(mouth)}><path data-r={`${side}.inside`} /></clipPath>
      <clipPath id={def.id(gap)}><path data-r={`${side}.gap`} clipRule="evenodd" /></clipPath>
      {/* O contorno para onde a manga se emenda: no pano do tronco ou no próprio braço, que já veio por baixo do cabelo. */}
      <clipPath id={def.id(joint)} clipPath={def.url(gap)}>
        {whole ? <path clipRule="evenodd" d={`M-300 -300H980V630H-300Z${seam[side] ?? ''}`} /> : <path data-r={`${side}.within`} clipRule="evenodd" />}
      </clipPath>
      <Edge {...props} parts={whole ? WHOLE : FRONT} seam={def.url(joint)} />
      {whole && <Silk {...props} parts={['upper']} />}
      <path data-r={`${side}.inside`} fill={inside} />
      <path data-r={`${side}.inside`} fill={def.url(`${id}-${side}-depth`)} />
      <path data-r={`${side}.back`} stroke={lining} strokeWidth={1.3} />
      {children}
      <g clipPath={def.url(mouth)} fill="#260812"><path data-r={`${side}.deep.0`} opacity={0.4} /><path data-r={`${side}.deep.1`} /></g>
      {lips.map((c, k) => k > 0 && <path key={c} data-r={`${side}.lip.${k}`} stroke={c} strokeWidth={2.5} />).reverse()}
      <Silk {...props} parts={FRONT} />
      <path data-r={`${side}.lip.0`} stroke={lips[0]} strokeWidth={2.5} />
      <path data-r={`${side}.lip.dark`} stroke="#2A121A" strokeWidth={0.5} opacity={0.5} />
      <path data-r={`${side}.lip.lit`} stroke="#FFFFFF" strokeWidth={0.4} opacity={0.4} />
    </g>
  )
}

/** Sombra que a manga deita no corpo, recortada nele (clip); at leva o braço ao lugar, como no grupo dele. */
export const SleeveCast = ({ side, clip, at = '', whole = true }: { side: Side; clip: string; at?: string; whole?: boolean }) => (
  <g clipPath={clip}>
    <g transform={`${at} translate(${side === 'near' ? 3 : -2} 3)`} fill="#14060C" stroke="#14060C" strokeWidth={4} strokeOpacity={0.35} strokeLinejoin="round" opacity={0.3}>
      {(whole ? WHOLE : FRONT).map((part) => <path key={part} data-r={`${side}.${part}`} />)}
    </g>
  </g>
)
