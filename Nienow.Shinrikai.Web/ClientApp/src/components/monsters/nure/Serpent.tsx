import { shade, useDef } from '../../battle/art'
import { DORSAL, SHEEN, SPOT, VENTRAL } from './look'
import { hipScales, skinScales } from './coils'

/** Uma volta da serpente: as tintas de cada camada; os traços vêm do rig (drawSerpent). */
export function Coil({ id, s }: { id: 'coil.front' | 'coil.back'; s: number }) {
  const def = useDef()
  const base = DORSAL[s]
  const pale = VENTRAL[s]
  const wet = SHEEN[s]
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path data-r={`${id}.crest`} fill={shade(base, 1.5)} fillOpacity={0.55} stroke={shade(base, 0.6)} strokeWidth={0.5} />
      <path data-r={`${id}.rays`} fill="none" stroke={shade(base, 0.6)} strokeWidth={0.55} opacity={0.8} />
      <path data-r={`${id}.body`} fill={base} />
      <path data-r={`${id}.saddles`} fill={SPOT} opacity={0.78} />
      <path data-r={`${id}.rims`} fill="none" stroke={pale} strokeWidth={0.8} opacity={0.34} />
      <path data-r={`${id}.spots`} fill={SPOT} opacity={0.6} />
      <path data-r={`${id}.dark`} fill="none" stroke={shade(base, 0.42)} strokeWidth={0.6} opacity={0.75} />
      <path data-r={`${id}.light`} fill="none" stroke="#A9D2C0" strokeWidth={0.65} opacity={0.2 + wet * 0.7} />
      <path data-r={`${id}.raw`} fill="#74434A" stroke="#3E1C22" strokeWidth={0.7} />
      <path data-r={`${id}.rawLine`} fill="none" stroke="#D8A49C" strokeWidth={0.45} opacity={0.7} />
      <path data-r={`${id}.lifted`} fill={shade(base, 1.35)} stroke={shade(base, 0.4)} strokeWidth={0.45} />
      <path data-r={`${id}.belly`} fill={pale} />
      <path data-r={`${id}.under`} fill={shade(pale, 0.62)} opacity={0.5} />
      <path data-r={`${id}.scutes`} fill="none" stroke={shade(pale, 0.5)} strokeWidth={0.75} opacity={0.75} />
      <path data-r={`${id}.scuteLight`} fill="none" stroke="#FFFBE0" strokeWidth={0.6} opacity={0.35} />
      <path data-r={`${id}.seam`} fill="none" stroke={shade(base, 0.5)} strokeWidth={1.1} opacity={0.7} />
      <path data-r={`${id}.shadow`} fill="#060C0E" opacity={0.26} />
      <path data-r={`${id}.deep`} fill="#060C0E" opacity={0.28} />
      <path data-r={`${id}.spec`} fill="none" stroke="#C8E8DC" strokeWidth={5} opacity={wet * 0.22} />
      <path data-r={`${id}.spec`} fill="none" stroke="#DDF2EA" strokeWidth={1.5} opacity={wet * 0.75} />
      <path data-r={`${id}.glints`} fill="none" stroke="#FFFFFF" strokeWidth={1.3} opacity={wet + 0.2} />
      <path data-r={`${id}.sides`} fill="none" stroke="#0E1614" strokeWidth={0.9} />
      <path data-r={`${id}.body`} fill={def.url('nure-scale-gloss')} />
    </g>
  )
}

// Fundo da emenda, rente ao contorno do quadril: fecha as frestas entre as escamas da borda.
const HIP_BAND = 'M336.7 196C336 200 335.4 203 335 206H390.5C390 203 389 199 388 196C381 202.6 372 206 361 206.4C350 206 343 203 336.7 196Z'

/** Passagem da pele para a serpente, por cima do tronco e por baixo dos seios, e as escamas avulsas da pele. */
export function Hips({ s }: { s: number }) {
  const base = DORSAL[s]
  const { solid, loose, lights, plates } = hipScales(s)
  return (
    <g strokeLinecap="round">
      <path className="nure-scales" d={skinScales(s)} fill={base} fillOpacity={0.16} stroke={base} strokeWidth={0.5} strokeOpacity={0.55} />
      <path d={HIP_BAND} fill={base} />
      {loose.map(({ d, o }) => <path key={d} d={d} fill={base} fillOpacity={o} stroke={shade(base, 0.45)} strokeWidth={0.45} strokeOpacity={o * 0.8} />)}
      <path d={solid} fill={base} stroke={shade(base, 0.45)} strokeWidth={0.55} />
      <path d={lights} fill="none" stroke="#A9D2C0" strokeWidth={0.55} opacity={0.2 + SHEEN[s] * 0.7} />
      {plates.map(({ d, o }) => <path key={d} d={d} fill={VENTRAL[s]} fillOpacity={o} stroke={shade(VENTRAL[s], 0.5)} strokeWidth={0.6} strokeOpacity={o * 0.8} />)}
    </g>
  )
}
