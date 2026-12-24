import { CRUST, CX, CY, down, MARGIN, MOUTH, profile, RIVERS } from './cone'
import { craggy, HORIZON, LAVA, LEFT, poly, type Pt } from './layout'
import { clamp, contours, fbm, field, gridOf, light, planes, ramp, ridges, type Grid } from './planes'

/*
 * Encosta em volta do eixo do cone: o rumo de cada ponto sai da largura naquela altura, e por isso as ravinas, que correm ao
 * longo dele, convergem sozinhas para a boca.
 */
function carve(grid: Grid) {
  const { around, inside } = profile(grid)
  const height = field(grid, (_, y, i) => {
    if (inside[i] < -16) return 0
    const [a, t] = [Math.asin(clamp(around[i], -1, 1)), down(y)]
    const bend = fbm(a * 1.6, t * 3, 31, 3) * 0.5
    return Math.cos(a) * 34 * (0.6 + t) + ridges(a * 2.3 + bend, t * 0.9 + bend * 0.4, 17, 3) * 20 * ramp(t, -0.1, 0.45) + ridges(a * 7 + bend * 3, t * 4, 53, 2) * 3.4
  })
  const lit = (shade: (nx: number, ny: number, nz: number, t: number) => number) => light(grid, height, (nx, ny, nz, _, y, i) => (inside[i] < -9 ? -1 : shade(nx, ny, nz, down(y))))
  const cold = lit((nx, ny, nz, t) => clamp(0.05 + (1 - 0.35 * clamp(t)) * clamp(nx * 0.66 - ny * 0.5 + nz * 0.3) + 0.08 * ramp(t, 0.5, 1), 0, 0.999))
  const warm = lit((nx, ny, nz, t) => clamp(ny * 0.8 - nx * 0.6 + nz * 0.05) * ramp(t, 0.3, 1.1))
  const gloss = lit((nx, ny, nz, t) => clamp(nx * 0.55 - ny * 0.5 + nz * 0.67) ** 14 * (1 - ramp(t, 0.3, 0.7)))
  return {
    outline: contours(grid, inside, [0], { hard: true })[0],
    rock: planes(grid, cold, ['#140e10', '#241b1d', '#3b3235', '#51474a', '#6a6063'], 9, { hard: true }),
    embers: contours(grid, warm, [0.2, 0.36, 0.5], { hard: true }),
    gloss: contours(grid, gloss, [0.84], { hard: true, min: 5 })[0],
  }
}
const GRID = gridOf(LEFT - 9, CY - 24, 400, HORIZON - CY + 36, 3)
const CONE = carve(GRID)
// O mesmo passo e a mesma origem da grade grande, com folga em volta do LIP_BOX: os planos caem uns sobre os outros.
const LIP = carve(gridOf(GRID.x + 27, GRID.y + 6, 144, 126, 3))

// Parede de trás da boca: pedra partida, o "topo medonho".
const RIM: Pt[] = [[-1.03, 14], [-1.05, 2], [-1, -6], [-0.9, -9], [-0.82, -16], [-0.68, -17], [-0.6, -12], [-0.5, -14], [-0.38, -11], [-0.3, -15], [-0.17, -12], [-0.06, -14], [0.06, -9], [0.16, -12], [0.3, -10], [0.38, -15], [0.5, -11], [0.62, -13], [0.72, -17], [0.84, -14], [0.9, -7], [1, -4], [1.05, 5], [1.03, 14]]
const BACK = craggy(RIM.map(([u, v]): Pt => [CX + u * MOUTH, CY + v]), 2.2, 7, 4)

const Rock = ({ of: { outline, rock, embers, gloss }, id }: { of: typeof CONE; id: string }) => (
  <>
    <clipPath id={id}><path d={outline} /></clipPath>
    <g clipPath={`url(#${id})`}>
      {rock.map(({ d, fill }, i) => <path key={i} d={d} fill={fill} />)}
      {embers.map((d, i) => <path key={i} d={d} fill="#a8441d" opacity={0.16} />)}
      <path d={gloss} fill="#a9a4ac" opacity={0.5} />
      <path d={MARGIN} fill="#150d0e" />
      <path d={CRUST} fill="#331510" />
      <path d={RIVERS[1]} fill={LAVA.dull} opacity={0.7} />
    </g>
  </>
)

/** Só o alto da encosta da frente. */
export const Lip = () => <Rock of={LIP} id="pand-cone-lip" />

/** O monte que vomita fumaça, de crosta lustrosa ("Paradise Lost", I, 670). */
export function Volcano() {
  return (
    <g>
      <defs>
        <linearGradient id="pand-pit" x1="0" y1={CY - 20} x2="0" y2={CY + 16} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#32282b" />
          <stop offset=".4" stopColor="#1f1517" />
          <stop offset=".75" stopColor="#4a1a10" />
          <stop offset="1" stopColor={LAVA.dull} />
        </linearGradient>
        <linearGradient id="pand-foot" x1="0" y1={HORIZON - 100} x2="0" y2={HORIZON} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#8d6a5e" stopOpacity={0} />
          <stop offset="1" stopColor="#93664f" stopOpacity={0.6} />
        </linearGradient>
      </defs>
      <path d={poly([...BACK, [CX + MOUTH, CY + 26], [CX - MOUTH, CY + 26]])} fill="url(#pand-pit)" />
      <Rock of={CONE} id="pand-cone" />
      <path d={CONE.outline} fill="url(#pand-foot)" />
    </g>
  )
}
