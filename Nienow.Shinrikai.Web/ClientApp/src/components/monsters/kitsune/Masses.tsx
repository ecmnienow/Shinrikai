import type { Mass } from './fur'

/** Luz ou sombra das massas do corpo sob o pelo (fill é o degradê); grow as alarga em relação às que acendem os fios. */
export const Masses = ({ list, fill, grow = 1 }: { list: Mass[]; fill: string; grow?: number }) => (
  <>
    {list.map(([cx, cy, rx, ry, turn, opacity]) => (
      <ellipse
        key={`${cx} ${cy}`}
        cx={cx}
        cy={cy}
        rx={rx * grow}
        ry={ry * grow}
        fill={fill}
        opacity={opacity}
        transform={`rotate(${turn} ${cx} ${cy})`}
      />
    ))}
  </>
)
