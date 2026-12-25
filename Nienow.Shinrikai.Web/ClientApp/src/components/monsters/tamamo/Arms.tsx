import { useDef } from '../../battle/art'
import type { Side } from '../body/clips'
import { ArmArt, ForearmArt, HandArt, type LimbLook } from '../body/Limbs'
import { Cords, FanArt, SLATS } from './Fan'
import { PLACE } from './gestures'
import { CRIMSON_DEEP, CRIMSON_EDGE, CRIMSON_LIT, GOLD, KARAGINU, KASANE, MOONLIT, WARM } from './look'
import { Bell, brocade, Damage, GLOSS, SLEEVE_WEAR, Weave } from './Robes'
import { Sleeve, SleeveCast, SleeveTop, type SleeveLook } from '../body/OsodeArt'
import { Flame } from './Spirits'

/*
 * Braços da Tamamo-no-Mae, que o rig (rig.ts) preenche: a pele e a mão comuns (body/), a manga da corte, o leque e o guizo. Cada
 * braço fica num grupo que leva os ombros do rig aos dela.
 */
const at = (side: Side) => `translate(${PLACE[side].join(' ')})`
const BROCADE = brocade(268, 114, 134, 160, 22, 22, 14)
const OSODE: SleeveLook = {
  id: 'tamamo-sleeve', seam: { near: 'M331 116H354V152H331Z' }, cloth: KARAGINU, edge: CRIMSON_EDGE, fold: CRIMSON_DEEP, ridge: CRIMSON_LIT,
  light: { near: WARM, far: MOONLIT }, inside: '#5A1020', lining: '#B8AC9C', lips: KASANE,
}

/** O ombro e o braço despidos do quimono caído, atrás da pele do colo. */
export const BareArm = ({ side, look }: { side: Side; look: LimbLook }) => <g transform={at(side)}><ArmArt id={side} look={look} /></g>

type SleeveProps = { side: Side; s: number; bare: boolean }
/** Brocado da manga, com o desgaste da luta, e a luz que cai por ela. */
function Scene({ side, s, bare }: SleeveProps) {
  const def = useDef()
  return (
    <g transform="translate(-335 -168)">
      <Weave b={BROCADE} dim={GLOSS[s] * (side === 'near' ? 1 : 0.86)} />
      {!bare && <Damage w={SLEEVE_WEAR[side]} s={s} under="#2A1220" />}
      <path d="M260 104H410V290H260Z" fill={def.url('tamamo-sleeve')} />
    </g>
  )
}
/** Bainha oliva; rasgada, mostra as sedas de dentro ao longo dos dentes. */
const Hem = ({ side, s }: Omit<SleeveProps, 'bare'>) => s < 2
  ? <path data-r={`${side}.hem`} stroke={KASANE[1]} strokeWidth={2} />
  : <g>{KASANE.slice(1, 5).map((c, k) => <path key={c} data-r={`${side}.hem`} stroke={c} strokeWidth={1.1} transform={`translate(${k * 0.3} ${-k})`} opacity={0.85} />)}</g>
const Fray = ({ side, s }: Omit<SleeveProps, 'bare'>) => s >= 2 && <path data-r={`${side}.fray`} fill="none" stroke={GOLD} strokeWidth={0.4} strokeLinecap="round" />
/** Borda do quimono caído, em volta do braço. */
const Rim = ({ side }: { side: Side }) => <g fill="none">{KASANE.map((c, k) => <path key={c} data-r={`${side}.rim.${k}`} stroke={c} strokeWidth={2.5} />)}</g>

type ArmProps = { look: LimbLook; s: number; bare: boolean }
/** Braço de cá: a manga com o guizo na barra e o leque entre o polegar (near.grip) e os dedos (near.hand). */
export function NearArm({ look, s, bare }: ArmProps) {
  const def = useDef()
  const sleeve = { side: 'near' as const, s, bare }
  return (
    <g>
      <SleeveCast side="near" clip={def.url('tamamo-robe-clip')} at={at('near')} />
      <g transform={at('near')}>
        <g data-r="near.bell"><g transform="translate(-336 -249)"><Bell /></g></g>
        {/* A borda caída vem antes do antebraço, que se dobra na frente dela quando o leque sobe ao rosto. */}
        {bare && (
          <g>
            <SleeveTop side="near" look={OSODE} scene={<Scene {...sleeve} />} />
            <Rim side="near" />
          </g>
        )}
        <Sleeve side="near" look={OSODE} scene={<Scene {...sleeve} />} hem={<Hem {...sleeve} />} whole={!bare}><ForearmArt id="near" look={look} /></Sleeve>
        <Fray {...sleeve} />
        <g data-r="fan.cords"><Cords /></g>
        <HandArt id="near.hand" look={look} />
        <g data-r="fan">
          <g data-r="fan.open"><FanArt /></g>
          {SLATS.map(({ fold }, k) => <g key={fold} data-r={`fan.slat.${k}`}><g clipPath={def.url(`tamamo-slat-${k}`)}><FanArt /></g></g>)}
        </g>
        <HandArt id="near.grip" look={look} />
      </g>
    </g>
  )
}

/** Ombro e braço de lá na manga, por baixo da cascata do cabelo; do cotovelo em diante quem pinta é FarArm. */
export const FarShoulder = ({ s, bare }: Omit<ArmProps, 'look'>) => (
  <g transform={at('far')}>
    <SleeveTop side="far" look={OSODE} scene={<Scene side="far" s={s} bare={bare} />} />
    {bare && <Rim side="far" />}
  </g>
)
/** Braço de lá: a mão sai das sedas, que lhe cobrem o pulso, e acende o fogo de raposa na palma. */
export function FarArm({ look, s, bare }: ArmProps) {
  const def = useDef()
  const sleeve = { side: 'far' as const, s, bare }
  return (
    <g>
      <SleeveCast side="far" clip={def.url('tamamo-robe-clip')} at={at('far')} whole={false} />
      <g transform={at('far')}>
        <Sleeve side="far" look={OSODE} scene={<Scene {...sleeve} />} hem={<Hem {...sleeve} />} whole={false}>
          <ForearmArt id="far" look={look} />
          <HandArt id="far.hand" look={look} />
        </Sleeve>
        <Fray {...sleeve} />
        <HandArt id="far.grip" look={look} />
        <g data-r="wisp"><g className="tamamo-flicker"><Flame /></g></g>
      </g>
    </g>
  )
}
