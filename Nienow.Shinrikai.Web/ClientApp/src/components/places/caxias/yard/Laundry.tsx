import type { Season } from '../layout'
import { at } from '../draw'
import { housePoint, HOUSES, p3, px } from '../layout'

/** Roupa no varal da varanda, em centímetros, pendurada pelo alto; cada peça balança em volta do prendedor. */
const Pegs = ({ xs }: { xs: number[] }) => <path d={xs.map((x) => `M${x} -4v7`).join('')} stroke="#E8C48A" strokeWidth="2.400" strokeLinecap="round" />
type Cloth = { ink: string; dark: string; trim: string }

const Shirt = ({ ink, dark, trim }: Cloth) => (
  <>
    <path d="M-22 0L-9 -2Q0 5 9 -2L22 0L38 30L27 36L20 23L21 72Q0 77 -21 72L-20 23L-27 36L-38 30Z" fill={ink} />
    <path d="M9 -2L22 0L38 30L27 36L20 23L21 72Q12 75 4 75Q12 40 9 -2Z" fill={dark} opacity="0.55" />
    <path d="M-15 22Q-12 46 -16 72M-4 30Q-2 50 -5 74M14 26Q12 50 15 72M-30 20L-24 30" stroke={dark} strokeWidth="1.600" fill="none" opacity="0.7" />
    <path d="M0 4V75M-9 -2Q0 12 9 -2" stroke={trim} strokeWidth="1.800" fill="none" />
    <path d="M0 16h.1M0 30h.1M0 44h.1M0 58h.1" stroke={trim} strokeWidth="3.400" strokeLinecap="round" />
    <Pegs xs={[-18, 18]} />
  </>
)
/** Toalha de mesa xadrez, dobrada sobre a corda. */
const Tablecloth = ({ ink, dark, trim }: Cloth) => (
  <>
    <path d="M-30 -1Q0 4 30 -1L32 74Q24 80 16 75Q8 71 0 76Q-8 81 -16 75Q-24 71 -32 75Z" fill={ink} />
    <path d="M-24 0V74M-12 1V74M0 2V75M12 1V74M24 0V76" stroke={trim} strokeWidth="5" opacity="0.6" fill="none" />
    <path d="M-30 10Q0 15 30 10M-31 26Q0 31 31 26M-31 42Q0 47 31 42M-32 58Q0 63 32 58" stroke={trim} strokeWidth="5" opacity="0.6" fill="none" />
    <path d="M-20 4Q-15 40 -20 74L-12 74Q-8 40 -11 4ZM6 4Q11 40 5 74L14 74Q17 40 15 3Z" fill={dark} opacity="0.32" />
    <path d="M-30 -1Q0 4 30 -1L30 4Q0 9 -30 4Z" fill="#FFFFFF" opacity="0.45" />
    <Pegs xs={[-26, 0, 26]} />
  </>
)
const Trousers = ({ ink, dark, trim }: Cloth) => (
  <>
    <path d="M-17 0Q0 3 17 0L22 80L6 82L0 26L-6 82L-22 80Z" fill={ink} />
    <path d="M6 1Q12 1 17 0L22 80L6 82L0 26Q5 14 6 1Z" fill={dark} opacity="0.6" />
    <path d="M-17 0Q0 3 17 0L17 6Q0 9 -17 6ZM0 6V26" stroke={trim} strokeWidth="1.500" fill="none" />
    <path d="M-13 14Q-12 46 -15 78M12 14Q12 46 15 78M-10 8L-15 18M10 8L15 18" stroke={dark} strokeWidth="1.500" fill="none" opacity="0.8" />
    <Pegs xs={[-14, 14]} />
  </>
)

const SETS: [Cloth, Cloth, Cloth][] = [
  [{ ink: '#F4F1E8', dark: '#A9B2BE', trim: '#C9C3B4' }, { ink: '#FBF4E8', dark: '#8E7A78', trim: '#D8595A' }, { ink: '#6E86A8', dark: '#3A4A68', trim: '#E0D2A8' }],
  [{ ink: '#F7E3B0', dark: '#B08E58', trim: '#A8784A' }, { ink: '#FBF4E8', dark: '#7E8A78', trim: '#5C9A62' }, { ink: '#8A7452', dark: '#4E3E2C', trim: '#E0D2A8' }],
  [{ ink: '#C9603A', dark: '#7A3222', trim: '#F0D9A8' }, { ink: '#FBF4E8', dark: '#8E7A78', trim: '#C94A3E' }, { ink: '#5A5648', dark: '#302C26', trim: '#D9C48C' }],
  [{ ink: '#8E2F38', dark: '#4E161E', trim: '#F0D9A8' }, { ink: '#EDE3D2', dark: '#7E7A84', trim: '#3E5A8A' }, { ink: '#F0EADC', dark: '#9AA2AE', trim: '#B8AE9C' }],
]
const spotAt = (u: number) => p3(housePoint(HOUSES[2], u, 4.2, 1.94))
export const Laundry = ({ s }: { s: Season }) => {
  const [shirt, cloth, trousers] = SETS[s]
  const k = (px(28) / 100).toFixed(3)
  return (
    <g>
      {[<Shirt key="0" {...shirt} />, <Tablecloth key="1" {...cloth} />, <Trousers key="2" {...trousers} />].map((piece, i) => (
        <g key={i} transform={`translate(${at(spotAt([0.56, 1.14, 1.64][i]))}) scale(${k})`}>
          <g className="cx-yard-hang" style={{ animationDuration: `${3.4 + i * 0.7}s`, animationDelay: `${-i * 1.3}s` }}>{piece}</g>
        </g>
      ))}
    </g>
  )
}
