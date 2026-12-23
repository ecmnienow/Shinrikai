import { blob, num, pt, type Pt } from '../../battle/art'
import { framesOf, wave } from '../YukiOnna'
import { Crack, Drip } from './Injury'
import { litSide, piece, type Kind, type Spec } from './limb'
import { AMPLITUDE, BLOOD, CYCLE, inkOf, setae, YELLOW } from './look'
import { Joint, Membrane, Part } from './Part'

/**
 * Boca da aranha, sob a barra da saia: duas quelíceras de presa dobrada, com o veneno que se junta na ponta, e os dois
 * palpos, que tateiam o ar o tempo todo.
 */
const VENOM = { base: '#C9D66B', lit: '#F6FBCB' }

// Palpo: quatro peças de pata em miniatura e os ângulos de repouso, no sistema espelhado das patas da esquerda.
const PALP: { kind: Kind; len: number; w: number; turn: number; sway: number; spec: Spec }[] = [
  { kind: 'femur', len: 13, w: 0.54, turn: 164, sway: 5, spec: { rings: [[0.62, 0.86]], spines: [[0.4, -1, 5, 48], [0.7, 1, 4, 40]], hairs: 16, hair: [1.2, 2.4] } },
  { kind: 'patella', len: 5, w: 0.62, turn: 30, sway: 4, spec: { rings: [], spines: [[0.6, -1, 5.4, 54]], hairs: 6, hair: [1.2, 2.2] } },
  { kind: 'tibia', len: 8.4, w: 0.7, turn: 28, sway: 6, spec: { rings: [[0.24, 0.62]], spines: [[0.3, -1, 5, 46], [0.6, 1, 4.4, 38], [0.86, -1, 4, 40]], hairs: 14, hair: [1.2, 2.6] } },
  { kind: 'tarsus', len: 9.6, w: 1.24, turn: 18, sway: 9, spec: { rings: [], spines: [[0.3, 1, 2.6, 34], [0.56, 1, 2.2, 32]], hairs: 26, hair: [1.1, 2.6] } },
]
const PALP_ART = PALP.map(({ kind, len, w, spec }, j) => piece(kind, len, w, litSide(-1, PALP.slice(0, j + 1).reduce((sum, { turn }) => sum + turn, 0)), 9500 + j * 60, spec))
// Morta, o palpo se enrola para dentro como as patas.
const LIMP = [22, 26, 30, 34]

function Palp({ at, s, far }: { at: Pt; s: number; far: boolean }) {
  const [amp, ink] = [AMPLITUDE[s], inkOf(s, far)]
  const part = (j: number) => (
    <Joint x={j === 0 ? 0 : PALP[j - 1].len} deg={framesOf(amp, (i) => PALP[j].turn + (s === 4 ? LIMP[j] : 0) + amp * PALP[j].sway * wave(i, 1, (far ? 0.42 : 0) + j * 0.17))} dur={`${CYCLE[s] * 1.7}s`}>
      <Part art={PALP_ART[j]} ink={ink} band={YELLOW[s]} far={far} />
      {j < 3 && <g transform={`translate(${PALP[j].len} 0.2)`}><Membrane r={[1.7, 1.7, 1.5][j]} ink={ink} lit={PALP_ART[j].lit} /></g>}
      {j < 3 && part(j + 1)}
      {j === 3 && <path d="M9.4 -0.5C10.4 -1 11.4 -0.6 11.5 0.5C11 0 10.2 0 9.4 0.4Z" fill={ink.core} stroke={ink.rim} strokeWidth={0.2} />}
    </Joint>
  )
  return <g transform={`translate(${pt(at)}) scale(${far ? '0.9 -0.9' : '1 -1'})`}>{part(0)}</g>
}

// Quelícera no próprio sistema, y para a ponta: o bulbo roliço, o sulco com dentes onde a presa se dobra e a franja.
const BULB = 'M-4.6 -1C-6 2.6 -6.2 7.4 -4.6 11C-3.6 13.4 -1.4 14.6 0.8 14.4C3.2 14 4.4 12 4.7 9.2C5.1 5.6 4.8 2 3.8 -1C2 -2.8 -2.6 -2.8 -4.6 -1Z'
const BULB_SHADE = 'M-4.6 -1C-6 2.6 -6.2 7.4 -4.6 11C-3.6 13.4 -1.4 14.6 0.8 14.4C-1.6 12.4 -2.8 9 -2.8 5C-2.8 2.4 -2.4 0 -1.8 -2.2C-3 -2 -4 -1.6 -4.6 -1Z'
const BULB_LIGHT = 'M3.6 -0.6C4.6 2.4 4.8 5.8 4.4 9C4.2 10.8 3.6 12.2 2.6 13C3.2 10 3.2 5.6 2.6 1.6C2.4 0.4 2.8 -0.4 3.6 -0.6Z'
const BULB_HAIR = setae(18, 9700, (u) => [-5.4 + Math.sin(u * 3) * -0.6, 0.4 + u * 11], () => 128, 1.2, 2.6) + setae(14, 9720, (u) => [4.4, 0.6 + u * 11], () => 52, 1, 2.2)
// A franja vermelha em volta da boca, que coa o que a presa liquefez.
const FRINGE = setae(16, 9740, (u) => [-3.4 + u * 7, 13.4 - (u - 0.5) ** 2 * 5], (u) => 116 - u * 60, 1.4, 3)
const TEETH = [[-2.6, 13.4], [-1, 14.2], [0.8, 14.2], [2.4, 13.3]].map(([x, y]) => `M${num(x - 0.6)} ${num(y - 0.5)}L${num(x + 0.1)} ${num(y + 1.5)}L${num(x + 0.7)} ${num(y - 0.5)}Z`).join('')
// Presa a partir da junta: sai do lado de fora, curva-se e termina oca, com o canal do veneno.
const FANG = 'M-1.7 -0.6C-2.6 2.6 -2 6.4 0.4 9.2C1.2 10.1 2.1 10.8 3.1 11.2C2.6 9.4 1.9 7.8 1.5 5.8C1.2 3.8 1.3 1.6 1.4 -0.2C0.6 -1.4 -1 -1.5 -1.7 -0.6Z'
const FANG_LIGHT = 'M0.9 0C0.6 2.2 0.7 4.6 1.2 6.6C1.5 7.8 1.9 8.8 2.4 9.8C1 8.2 0.2 6 0 3.8C-0.1 2.4 0.2 1 0.9 0Z'
const FANG_TIP: Pt = [3.1, 11.2]

function Chelicera({ at, turn, s, far, delay }: { at: Pt; turn: number; s: number; far: boolean; delay: number }) {
  const [amp, ink, dur] = [AMPLITUDE[s], inkOf(s, far), `${CYCLE[s] * 2}s`]
  // Abre a boca e desdobra a presa juntas; morta, a presa fica escancarada.
  const open = (i: number) => Math.max(0, wave(i, 1, delay))
  const fall = 300 - at[1] - 22
  return (
    <g transform={`translate(${pt(at)})`}>
      <Joint x={0} deg={framesOf(amp, (i) => turn + amp * 7 * open(i))} dur={dur}>
        <Joint x={-1.8} y={12.6} deg={framesOf(amp, (i) => (s === 4 ? 34 : -34 + amp * 30 * open(i)))} dur={dur}>
          <path d={FANG} fill={far ? '#2A1A26' : '#3A1714'} />
          <path d={FANG_LIGHT} fill={far ? '#6E6078' : '#C98A66'} opacity={0.75} />
          <path d="M-1.4 1C-2 3.6 -1.2 6.4 0.6 8.6" fill="none" stroke="#0A0508" strokeWidth={0.4} opacity={0.6} />
          {s < 4 && (
            <g transform={`translate(${pt(FANG_TIP)})`}>
              <path d="M-0.5 -0.9C0 -0.4 0.6 0 0.6 0.6A0.75 0.75 0 0 1 -0.9 0.6C-0.9 0.2 -0.6 -0.4 -0.5 -0.9Z" fill={VENOM.base} opacity={0.9} />
              {!far && <g transform={`rotate(${num(34 - turn)})`}><Drip w={0.8} fall={fall} dur={5.2} tint={VENOM} /></g>}
            </g>
          )}
        </Joint>
        <path d={BULB_HAIR} fill="none" stroke={ink.hair} strokeWidth={0.26} opacity={0.6} />
        <path d={BULB} fill={ink.base} />
        <path d={BULB_SHADE} fill={ink.core} opacity={0.7} />
        <path d="M-1.4 1.6C-0.6 5 -0.6 9 -1.2 12.4M0.8 0.6C1.6 4 1.6 8.4 1 12.6" fill="none" stroke={ink.glow} strokeWidth={0.4} opacity={0.4} />
        <path d={BULB_LIGHT} fill={ink.rim} opacity={far ? 0.45 : 0.8} />
        <ellipse cx={1.6} cy={3.4} rx={0.7} ry={1.9} fill="#EEF4FF" opacity={far ? 0.2 : 0.55} transform="rotate(-6)" />
        <path d={TEETH} fill="#0A0B12" stroke={ink.glow} strokeWidth={0.18} />
        <path d={FRINGE} fill="none" stroke={far ? '#5A3A4E' : '#A8503A'} strokeWidth={0.34} opacity={0.85} />
      </Joint>
    </g>
  )
}

// Rachadura que sobe da base da quelícera de cá a partir da faixa 3, com a casca lascada.
const CHIPS: Pt[][] = [[[326, 256.4], [328, 254.4], [327.6, 252], [329.6, 250.4]], [[326, 256.4], [323.4, 256.6], [322.4, 258.6]], [[326, 256.4], [326.8, 259], [325.4, 261.4]]]

/** Quelíceras e palpos; morta, a boca escorrega para a frente e fica aberta, deitada no chão. */
export const Fangs = ({ s }: { s: number }) => (
  <g transform={s === 4 ? 'translate(2 -9) rotate(38 332 250)' : undefined}>
    <Palp at={[326, 250]} s={s} far />
    <Chelicera at={[334, 250]} turn={10} s={s} far delay={0.06} />
    <Chelicera at={[326, 250.6]} turn={16} s={s} far={false} delay={0} />
    {s > 2 && (
      <g>
        {CHIPS.map((pts) => <Crack key={pts[1][0]} pts={pts} w={0.7} wall="#7C88A2" />)}
        <path d={blob([326, 256.4], 1.5, 1, 9760, 0.6, 40)} fill={BLOOD.deep} />
        <path d="M325.2 256.6Q326 256.2 326.8 256.7Q326 257.4 325.2 256.6Z" fill={BLOOD.base} />
      </g>
    )}
    <Palp at={[331, 252]} s={s} far={false} />
  </g>
)
