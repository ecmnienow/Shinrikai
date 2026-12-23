import type { CSSProperties } from 'react'
import { at } from '../draw'
import { g3, px } from '../layout'

/** Galinhas do terreiro, em centímetros, em volta dos pés e viradas para a direita. */
type Plumage = { body: string; dark: string; light: string; hackle: string; tail: string; bars?: string }
const RED: Plumage = { body: '#B5622F', dark: '#733620', light: '#DE9454', hackle: '#D08A44', tail: '#3A2826' }
const WHITE: Plumage = { body: '#EFE8DC', dark: '#B4A89C', light: '#FFFFFF', hackle: '#F6E6C8', tail: '#D8CDBE' }
const BLACK: Plumage = { body: '#332E33', dark: '#17151A', light: '#6A6474', hackle: '#B8863C', tail: '#1F1D24' }

const Legs = ({ x, y }: { x: number; y: number }) => (
  <>
    <path d={`M${x} ${y}L${x + 1} -1M${x + 7} ${y}L${x + 5} 0`} stroke="#B8842E" strokeWidth="2" fill="none" />
    <path d={`M${x - 3} 0L${x + 1} -2L${x + 6} 0.500M${x + 1} -2L${x + 3} 1.500M${x + 2} 1L${x + 5} -1L${x + 11} 1.500`} stroke="#D9A648" strokeWidth="1.500" fill="none" strokeLinecap="round" />
  </>
)
const Head = ({ p, comb }: { p: Plumage; comb: number }) => (
  <>
    <path d="M-1 -30C5 -34 9 -40 11 -47Q17 -52 22 -47C23 -38 21 -26 15 -17Q5 -16 -1 -30Z" fill={p.hackle} />
    <path d="M9 -20C15 -26 19 -36 19 -46L22 -47C23 -38 21 -26 15 -17Z" fill={p.dark} opacity="0.5" />
    <path d="M4 -31L8 -23M8 -35L12 -25M11 -40L15 -30M3 -26L7 -20" stroke={p.bars ?? p.light} strokeWidth="1.100" strokeLinecap="round" opacity="0.8" />
    <circle cx="17" cy="-47" r="5" fill={p.hackle} />
    <path d={`M12 -50Q12 ${-54 - comb} 14.500 ${-53 - comb * 0.6}Q16 ${-56 - comb} 17.500 ${-53.500 - comb * 0.6}Q20 ${-55 - comb} 20.500 -50Q16 -52 12 -50Z`} fill="#D22F2A" />
    <path d={`M19 -45Q22.500 -44 21.500 ${-40 + comb * 0.6}Q18.500 ${-40 + comb * 0.5} 18.500 -44Z`} fill="#C4262A" />
    <path d="M21.500 -49L27.500 -46L21.500 -45Z" fill="#E2B152" />
    <circle cx="18.500" cy="-48" r="1.200" fill="#241712" />
    <circle cx="18.900" cy="-48.400" r="0.450" fill="#FFFFFF" />
  </>
)

const Hen = ({ p, lag }: { p: Plumage; lag: number }) => {
  const beat = { animationDelay: `${lag}s` } as CSSProperties
  return (
    <>
      <path d="M-20 0Q6 -5 34 -1Q20 4 -6 4Z" fill="#14281A" opacity="0.42" />
      <Legs x={-4} y={-12} />
      <g className="cx-yard-tilt" style={beat}>
        <path d="M-16 -26C-24 -32 -29 -40 -29 -46C-23 -47 -15 -43 -9 -33Z" fill={p.tail} />
        <path d="M-27 -44C-22 -40 -17 -34 -14 -28M-23 -45C-18 -41 -14 -36 -11 -31" stroke={p.light} strokeWidth="1" fill="none" opacity="0.5" />
        <path d="M-19 -31C-9 -35 6 -36 14 -29C21 -22 17 -12 6 -9C-6 -6 -18 -13 -21 -24Z" fill={p.body} />
        <path d="M-20 -22C-16 -13 -5 -9 5 -11C12 -13 17 -17 17 -23C20 -15 14 -8 4 -7C-8 -6 -18 -13 -20 -22Z" fill={p.dark} opacity="0.75" />
        <path d="M-17 -30C-9 -34 3 -34 10 -30C4 -30 -6 -29 -15 -26Z" fill={p.light} opacity="0.75" />
        <path d="M-15 -26C-6 -30 5 -29 9 -24C6 -17 -4 -14 -14 -19Z" fill={p.body} stroke={p.dark} strokeWidth="0.900" />
        <path d="M-12 -25C-5 -28 3 -27 6 -24M-11 -22C-5 -24 1 -23 4 -21M-9 -19Q-4 -21 0 -19" stroke={p.light} strokeWidth="1.200" fill="none" strokeLinecap="round" opacity="0.8" />
        {p.bars && <path d="M-16 -29l3 6M-11 -31l4 7M-5 -32l3 7M1 -32l2 7M7 -30l1 7M-13 -20l3 5M-6 -16l3 5M2 -17l2 5M9 -21l1 6" stroke={p.bars} strokeWidth="1.300" strokeLinecap="round" opacity="0.75" />}
        <g className="cx-yard-peck" style={beat}><Head p={p} comb={0} /></g>
      </g>
    </>
  )
}

/** O galo: rabo em foice, esporas e a crista alta; de tempos em tempos estica o pescoço e canta. */
const Rooster = () => (
  <>
    <path d="M-30 0Q6 -6 44 -1Q24 5 -8 5Z" fill="#14281A" opacity="0.42" />
    <Legs x={-4} y={-16} />
    <path d="M-5 -7L-9 -8" stroke="#D9A648" strokeWidth="1.500" strokeLinecap="round" />
    <path d="M-12 -30C-20 -46 -34 -54 -44 -46C-50 -40 -51 -30 -48 -20C-45 -31 -39 -38 -32 -36C-40 -33 -43 -24 -41 -15C-37 -25 -30 -31 -22 -28C-28 -24 -30 -18 -28 -12C-24 -20 -17 -23 -11 -21Z" fill="#17231F" />
    <path d="M-14 -31C-22 -44 -34 -50 -43 -44M-15 -28C-22 -36 -32 -40 -40 -33M-15 -25C-21 -30 -28 -31 -34 -25" stroke="#3F8A78" strokeWidth="1.600" fill="none" strokeLinecap="round" />
    <path d="M-17 -34C-6 -39 10 -40 18 -32C25 -24 20 -14 8 -11C-6 -8 -18 -15 -20 -26Z" fill="#7E2F1E" />
    <path d="M-18 -24C-13 -15 -3 -11 8 -13C17 -16 21 -22 20 -28C24 -18 17 -10 6 -9C-7 -8 -16 -15 -18 -24Z" fill="#1E1B20" />
    <path d="M-19 -33C-10 -40 2 -40 8 -36C0 -34 -8 -30 -14 -22C-17 -25 -19 -29 -19 -33Z" fill="#C8602C" />
    <path d="M-16 -31C-10 -36 -3 -37 3 -36M-15 -28C-10 -32 -5 -34 0 -34M-14 -25L-8 -30" stroke="#F0A650" strokeWidth="1.300" fill="none" strokeLinecap="round" />
    <path d="M-10 -26C-2 -30 8 -29 12 -24C8 -17 -2 -15 -10 -19Z" fill="#2A4A44" />
    <path d="M-8 -24Q0 -28 8 -25" stroke="#7FC2AC" strokeWidth="1.400" fill="none" strokeLinecap="round" />
    <g className="cx-yard-crow"><g transform="translate(3 -7) scale(1.120)"><Head p={{ ...RED, hackle: '#E08F32', light: '#FFD27A' }} comb={3.4} /></g></g>
  </>
)

// Onde cada uma cisca: x, z, lado para onde olha e o passeio; o resto do bando fica perto da carreta.
const FLOCK: [Plumage, number, number, number, number][] = [[WHITE, 0.78, 26.4, 1, -2.4], [RED, 1.35, 19.5, -1, -4.1], [BLACK, 2.15, 27.4, -1, -5.6]]
const place = (x: number, z: number, dir: number) => `translate(${at(g3(x, z))}) scale(${(px(z) * 0.0084 * dir).toFixed(3)} ${(px(z) * 0.0084).toFixed(3)})`
export const Hens = () => (
  <g>
    {FLOCK.map(([p, x, z, dir, lag], i) => (
      <g key={i} transform={place(x, z, dir)}>
        <g className="cx-yard-roam" style={{ animationDuration: `${21 + i * 4}s`, animationDelay: `${lag * 3}s` }}><Hen p={p} lag={lag} /></g>
      </g>
    ))}
    <g transform={place(0.62, 20, 1)}><Rooster /></g>
  </g>
)
