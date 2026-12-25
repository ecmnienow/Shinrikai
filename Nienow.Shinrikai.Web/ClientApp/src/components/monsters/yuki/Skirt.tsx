import { useDef } from '../../battle/art'
import { EDGE } from './look'
import { SKIRT_SPOTS } from './robe'

const FOLD = '#6E86A3'
/** Pontas das sandálias de palha (waraji), sob a barra e enterradas na neve. */
const SANDALS = 'M315 299.5C316 294.6 322 292 329 292.6C335 293.2 338 296 338.5 299.5Z M343 299.5C344 295 350 292.6 357 293.2C363 293.8 366 296.4 366.5 299.5Z'
const DRIFT = 'M300 304C301 300.6 306 299.4 311 299.8C317 297.2 327 297.4 333 299.2C337 299.8 340 299.6 344 298.8C351 297 360 297.6 365 299.6C370 300.2 374 301.8 376 304Z'

/** Saia da isca, até o chão: o rig preenche as peças skirt.* com o vento (robe.ts). motif é o traçado do estampado. */
export function LureSkirt({ cloth, motif }: { cloth: string; motif: string }) {
  const def = useDef()
  return (
    <g>
      <path data-r="skirt.cast" fill="#4F6A8C" />
      <path data-r="skirt.back" fill="#B4C5D9" />
      <path data-r="skirt.pleats" fill={FOLD} opacity={0.55} />
      <path data-r="skirt.inner" fill="none" stroke="#DCE7F2" strokeWidth={1.1} />
      <path d={SANDALS} fill="#B49A72" stroke="#6E5A3E" strokeWidth={0.5} />
      <path data-r="skirt.cloth" fill={cloth} stroke={EDGE} strokeWidth={0.8} strokeOpacity={0.5} />
      <path data-r="skirt.cloth" fill={def.url('yuki-cloth')} />
      <path data-r="skirt.shade" fill={FOLD} opacity={0.17} />
      <path data-r="skirt.deep" fill="#4F6A8C" opacity={0.18} />
      <path data-r="skirt.light" fill="#FFFFFF" opacity={0.6} />
      <g fill="none" stroke="#8FB4D9" strokeWidth={0.6} opacity={0.5}>
        {Array.from({ length: SKIRT_SPOTS }, (_, k) => <path key={k} data-r={`skirt.spot.${k}`} d={motif} />)}
      </g>
      <path data-r="skirt.hem" fill="none" stroke="#FFFFFF" strokeWidth={1.5} strokeLinecap="round" opacity={0.8} />
      <path d={DRIFT} fill={def.url('yuki-drift')} />
    </g>
  )
}
