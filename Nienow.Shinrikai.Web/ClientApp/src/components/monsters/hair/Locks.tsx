import type { Hair } from './brushes'

/** Lugar de um cabelo na figura, no espaço do rosto; quem o pinta é brushesOf (brushes.ts). A key dá um canvas em branco a cada cabelo: o parado só se pinta uma vez. */
export const Locks = ({ id, hair: { box: [x, y, width, height] } }: { id: string; hair: Hair }) => (
  <foreignObject key={id} x={x} y={y} width={width} height={height}><canvas data-locks={id} style={{ display: 'block', width, height }} /></foreignObject>
)
