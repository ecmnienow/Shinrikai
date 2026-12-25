import { shade } from '../../battle/art'

/*
 * Peças vazias dos braços e das mãos: cada data-r é um traço que drawArm e drawHand preenchem a cada quadro. A cor, a
 * largura e a ordem ficam aqui; a forma e o movimento, lá.
 */
export type LimbLook = {
  skin: string
  /** Contorno e sombra dura (tone), a sombra macia (flesh) e a luz que bate daquele lado. */
  tone: string
  flesh: string
  glow: string
  nail: string
  /** Cor da membrana, da nadadeira e das escamas, quando a serpente já tomou o braço; e das veias, na pele fina. */
  scale?: string
  vein?: string
  /** Rosado das pontas dos dedos da moça. */
  blush?: string
}

const SLOTS = [0, 1, 2, 3, 4, 5]
export function HandArt({ id, look: { skin, tone, flesh, glow, nail, scale, blush } }: { id: string; look: LimbLook }) {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path data-r={`${id}.cast`} fill={tone} opacity={0.35} transform="translate(-0.7 1.6)" />
      {scale && <path data-r={`${id}.web`} fill={scale} fillOpacity={0.5} stroke={scale} strokeWidth={0.4} />}
      {SLOTS.map((k) => (
        <g key={k}>
          <path data-r={`${id}.${k}.skin`} fill={skin} stroke={tone} strokeWidth={0.9} style={{ paintOrder: 'stroke' }} />
          <path data-r={`${id}.${k}.patch`} fill={skin} />
          <path data-r={`${id}.${k}.shade`} fill={flesh} opacity={0.32} />
          <path data-r={`${id}.${k}.lit`} fill="none" stroke={glow} strokeWidth={0.5} opacity={0.55} />
          <path data-r={`${id}.${k}.line`} fill="none" stroke={tone} strokeWidth={0.34} />
          <path data-r={`${id}.${k}.nail`} fill={nail} stroke={tone} strokeWidth={0.26} />
        </g>
      ))}
      <path data-r={`${id}.fold`} fill="none" stroke={tone} strokeWidth={0.35} opacity={0.4} />
      {blush && <path data-r={`${id}.tips`} fill={blush} opacity={0.28} />}
    </g>
  )
}

/** Volume e anatomia do antebraço, comuns ao braço inteiro e ao antebraço que passa na frente do tronco. */
function ForeDetail({ id, look: { flesh, glow, scale, vein } }: { id: string; look: LimbLook }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path data-r={`${id}.foreshade`} fill={flesh} opacity={0.17} />
      <path data-r={`${id}.forelit`} stroke={glow} strokeWidth={1.2} opacity={0.5} />
      {vein && <path data-r={`${id}.veins`} stroke={vein} strokeWidth={0.5} opacity={0.4} />}
      {scale && <path data-r={`${id}.scales`} stroke={scale} strokeWidth={0.6} opacity={0.85} />}
    </g>
  )
}

export function ArmArt({ id, look }: { id: string; look: LimbLook }) {
  const { skin, tone, flesh, glow, scale } = look
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {scale && (
        <g>
          <path data-r={`${id}.fin`} fill={shade(scale, 1.9)} fillOpacity={0.6} stroke={scale} strokeWidth={0.45} />
          <path data-r={`${id}.rays`} fill="none" stroke={scale} strokeWidth={0.5} />
        </g>
      )}
      <path data-r={`${id}.skin`} fill={skin} stroke={tone} strokeWidth={1.1} style={{ paintOrder: 'stroke' }} />
      <path data-r={`${id}.core`} fill={flesh} opacity={0.12} />
      <path data-r={`${id}.shade`} fill={flesh} opacity={0.17} />
      <path data-r={`${id}.lit`} fill="none" stroke={glow} strokeWidth={1.3} opacity={0.5} />
      <path data-r={`${id}.lines`} fill="none" stroke={tone} strokeWidth={0.5} opacity={0.34} />
      <path data-r={`${id}.dimple`} fill="none" stroke={tone} strokeWidth={0.5} opacity={0.45} />
      <ForeDetail id={id} look={look} />
      <Beads id={id} />
    </g>
  )
}

/** Antebraço de novo, só com as bordas compridas contornadas: passa na frente do tronco sem riscar o cotovelo. */
export function ForearmArt({ id, look }: { id: string; look: LimbLook }) {
  return (
    <g strokeLinecap="round">
      <path data-r={`${id}.front`} fill={look.skin} />
      <path data-r={`${id}.rims`} fill="none" stroke={look.tone} strokeWidth={0.55} />
      <ForeDetail id={id} look={look} />
      <Beads id={id} />
      <path data-r={`${id}.rolls`} fill="#CFE4EE" opacity={0.7} />
      <path data-r={`${id}.rolls.glints`} fill="#FFFFFF" />
      <path data-r={`${id}.slash`} fill="none" stroke="#E8F4F4" strokeWidth={0.8} />
    </g>
  )
}

function Beads({ id }: { id: string }) {
  return (
    <g>
      <path data-r={`${id}.beads`} fill="#FFFFFF" opacity={0.3} />
      <path data-r={`${id}.glints`} fill="#FFFFFF" opacity={0.85} />
    </g>
  )
}
