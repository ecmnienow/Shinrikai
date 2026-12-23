import { useDef } from '../../battle/art'
import { EAR, FRONT_LEG, HEAD, HEAD_OFFSET, HIND_LEG, NECK_PATH, TORSO_PATH } from './coat'
import { TailShapes } from './Tails'

/** Silhueta inteira da raposa, com as caudas da faixa s: serve de sombra para ela e, na isca, denuncia a moça. */
export const FoxShape = ({ s }: { s: number }) => (
  <>
    <TailShapes s={s} />
    <path d={TORSO_PATH} />
    <path d={NECK_PATH} />
    <g transform={HEAD_OFFSET}>
      <path d={HEAD} />
      <path d={EAR} />
      <path d={EAR} transform="translate(-14 4)" />
    </g>
    <path d={FRONT_LEG.d} />
    <path d={HIND_LEG.d} />
    <path d={FRONT_LEG.d} transform="translate(22 -3)" />
    <path d={HIND_LEG.d} transform="translate(-22 -3)" />
  </>
)

/**
 * Sombra no chão. De pé, a lua está atrás dela, à direita: a silhueta cai para a frente e para a esquerda (cada ponto anda
 * meia altura para o lado), mais a mancha em volta de cada pata. Derrotada, o corpo inteiro encosta na estrada.
 */
export function GroundShadow({ s }: { s: number }) {
  const def = useDef()
  const spots = s === 4
    ? [[400, 304, 150, 9], [330, 306, 60, 6], [560, 302, 70, 6]]
    : [[418, 302, 150, 8], [320, 301.6, 18, 3], [344, 298.6, 16, 2.6], [502, 301.6, 18, 3], [480, 298.6, 16, 2.6]]
  return (
    <g>
      {s < 4 && <g transform="matrix(1 0 .5 -.1 -150 331)" fill="#07060C" opacity={0.3}><FoxShape s={s} /></g>}
      {spots.map(([cx, cy, rx, ry]) => <ellipse key={cx} cx={cx} cy={cy} rx={rx} ry={ry} fill={def.url('kitsune-contact')} />)}
    </g>
  )
}
