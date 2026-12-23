import { useContext } from 'react'
import { blob, Censored, noise, num, samples, useDef, type Pt } from '../../battle/art'
import { Bubbles, CLOT, Tube } from './flesh'
import { beat, Loop, MOVES } from './Loop'
import { Serpent } from './Serpent'
import { Wounded } from './wounded'

/*
 * O que há dentro do flanco aberto, atrás das costelas de cá: o pulmão furado que ainda chia, o coração batendo (cada
 * vez mais depressa), o fígado, o estômago e as tripas que se mexem, e a mão de um morto engolido agarrada na costela.
 */
const LUNG: Pt = [424, 187]
const HEART: Pt = [408, 206]
const COIL = 'M436 218C436 208 448 204 453 210C458 216 448 221 443 215C438 208 452 200 462 204C470 208 469 218 461 219C453 220 454 209 464 208'
const COILS = ['-24 14', '12 15', '0 0']
// Duração de um batimento por faixa: o medo da carcaça acelera com os golpes e, aberta, enfraquece.
const BEAT = [1.5, 1.2, 1, 0.8, 0]

export const Liver = ({ c, rx, ry }: { c: Pt; rx: number; ry: number }) => (
  <g>
    <path d={blob(c, rx, ry, 970, 0.25, -8)} fill={useDef().url('lich-organ')} stroke="#1E0806" strokeWidth={0.8} />
    <path d={blob([c[0] + rx * 0.45, c[1] + ry * 0.3], rx * 0.3, ry * 0.4, 974, 0.5)} fill="#8E8A3A" opacity={0.6} />
    <ellipse cx={c[0] - rx * 0.3} cy={c[1] - ry * 0.45} rx={rx * 0.42} ry={ry * 0.18} fill="#F2B8A8" opacity={0.6} />
  </g>
)

/** Coração: os dois ventrículos, a gordura, as coronárias e os tocos dos vasos, batendo em dois tempos. */
export function Heart({ at: [x, y], k = 1, period }: { at: Pt; k?: number; period: number }) {
  const def = useDef()
  return (
    <g transform={`translate(${num(x)} ${num(y)}) scale(${k})`}>
      <Loop {...beat(period)}>
        <path d="M-3 -8C-5 -13 -8 -14 -7.4 -18M1 -9C1 -14 3 -16 1.4 -20M4.6 -7C7 -11 10 -11 11 -15" fill="none" stroke="#2A0608" strokeWidth={5} />
        <path d="M-3 -8C-5 -13 -8 -14 -7.4 -18M1 -9C1 -14 3 -16 1.4 -20" fill="none" stroke="#B0473A" strokeWidth={3.4} />
        <path d="M4.6 -7C7 -11 10 -11 11 -15" fill="none" stroke="#4A2A4E" strokeWidth={3.4} />
        <path d="M-9 -5C-10 -10 -4 -12 0 -9C4 -12 10 -10 10.4 -4C10.6 3 5 9 -1 12.6C-6 9 -9.4 2 -9 -5Z" fill={def.url('lich-organ')} stroke="#1E0506" strokeWidth={0.9} />
        <path d="M-8 -5C-4 -7.6 1 -5.6 3 -7.4C6 -8.8 9 -7 9.6 -4C6 -5.2 4 -2.6 0 -3.4C-3 -4 -5 -2.4 -8 -5Z" fill="#D9BE7E" opacity={0.75} />
        <path d="M1.4 -4C0 1 1.6 5 -0.6 11M1 0C4 1 5 3.4 5.4 5.4M0.8 3C-2 4 -3.6 3 -5 5.4M2.6 -4.4C6 -2 7.6 0 7.4 3" fill="none" stroke="#3A0610" strokeWidth={0.8} strokeLinecap="round" />
        <path d="M-6.4 -2C-6.6 2 -5 5.6 -2.6 8" fill="none" stroke="#FFC9B4" strokeWidth={1} strokeLinecap="round" opacity={0.65} />
      </Loop>
    </g>
  )
}

function Lung() {
  const def = useDef()
  return (
    <g>
      <g transform={`translate(${LUNG[0]} ${LUNG[1] - 12})`}>
        <Loop {...MOVES.breathe}>
          <g transform={`translate(${-LUNG[0]} ${12 - LUNG[1]})`}>
            <path d={blob(LUNG, 33, 12, 960, 0.25, -6)} fill={def.url('lich-lung')} stroke="#2A1814" strokeWidth={0.9} />
            <path d="M404 180C410 184 416 182 420 188M432 178C430 184 436 188 434 194M446 180C444 184 448 188 446 191" fill="none" stroke="#5E2A2A" strokeWidth={0.8} opacity={0.8} />
            {[0, 1].map((dark) => <path key={dark} d={samples(26).filter((_, k) => Number(k % 4 === 0) === dark).map((u, k) => `M${num(LUNG[0] - 28 + u * 56)} ${num(LUNG[1] - 6 + noise(k + dark * 30 + 965) * 12)}h0`).join('')} stroke={dark ? '#1A1214' : '#4A201E'} strokeWidth={1.6 + dark} strokeLinecap="round" opacity={0.6} />)}
            <path d="M396 184Q422 174 450 180" fill="none" stroke="#FBE0D4" strokeWidth={1.1} opacity={0.6} />
            <path d={blob([428, 191], 5, 3, 996, 0.6)} fill="#0C0304" stroke="#7E2018" strokeWidth={0.8} />
          </g>
        </Loop>
      </g>
      <Bubbles list={[[[427, 191], 2], [[430, 192], 1.5]]} />
    </g>
  )
}

export function Viscera({ s, gutted }: { s: number; gutted: boolean }) {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g>
      {!gutted && <path d={blob([436, 200], 46, 32, 955, 0.2)} fill="#4A0F0D" />}
      <path d="M392 176C410 168 440 168 472 182" fill="none" stroke="#7E1712" strokeWidth={3} opacity={0.7} />
      <Lung />
      {gutted ? (
        // Vazio, sobram os vasos cortados e o coágulo no fundo.
        <g fill="none" strokeLinecap="round">
          <path d="M402 194C404 202 400 208 404 216M410 196C413 203 409 209 412 214" stroke="#2A0608" strokeWidth={4.4} />
          <path d="M402 194C404 202 400 208 404 216M410 196C413 203 409 209 412 214" stroke="#A03A30" strokeWidth={2.8} />
          <path d={blob([436, 220], 34, 7, 957, 0.4)} fill={CLOT} opacity={0.9} />
        </g>
      ) : (
        <g>
          <Loop {...MOVES.writhe}>
            <path d={blob([455, 198], 12, 9, 980, 0.2, 20)} fill={def.url('lich-lung')} stroke="#3A1E1A" strokeWidth={0.8} />
            <path d="M447 195Q455 191 463 196M446 200Q455 197 464 202" fill="none" stroke="#7E3E38" strokeWidth={0.6} />
            {COILS.map((at, k) => <g key={k} transform={`translate(${at})`}><Tube d={COIL} w={4.6} /></g>)}
          </Loop>
          <Liver c={[428, 214]} rx={16} ry={7} />
          <Heart at={HEART} k={0.95} period={BEAT[s]} />
        </g>
      )}
    </g>
  )
}

// Mão do morto engolido agarrada por dentro numa costela, com os dedos por fora dela.
function Clutch({ at: [x, y] }: { at: Pt }) {
  const fingers = ['M8 -4C3 -7 -2 -6 -5 -3', 'M8 -1.4C2 -4 -3 -2.6 -6 0.6', 'M8 1.4C3 -0.4 -2 1 -4.8 4', 'M8 4C4 3.4 0 4.6 -2.4 7']
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M8 -5C14 -6 20 -3 26 2L24 8C18 4 13 5 8 5.4Z" fill="#6A6C50" stroke="#14120C" strokeWidth={0.7} />
      <path d="M12 -2C16 -1 20 1 24 4" fill="none" stroke="#E4D8B4" strokeWidth={1.4} strokeLinecap="round" />
      <g transform="translate(8 0)">
        <Loop {...MOVES.grasp} delay={0.8}>
          <g transform="translate(-8 0)" fill="none" strokeLinecap="round">
            {fingers.map((d) => <path key={d} d={d} stroke="#14120C" strokeWidth={3} />)}
            {fingers.map((d) => <path key={d} d={d} stroke="#9A9C78" strokeWidth={2} />)}
            {fingers.map((d) => <path key={d} d={d} stroke="#D6D8AE" strokeWidth={0.5} transform="translate(0 -0.6)" opacity={0.7} />)}
            <path d="M-5.6 -3.2l-1 1M-6.6 0.4l-1 1.2M-5.4 3.8l-0.9 1.2M-3 6.8l-0.8 1.2" stroke="#1E1610" strokeWidth={1.3} />
          </g>
        </Loop>
      </g>
    </g>
  )
}

/** Por cima das costelas: a mão do engolido até a barriga se abrir e, depois, as serpentes que fizeram ninho no peito vazio. */
export function RibGuests({ gutted }: { gutted: boolean }) {
  const { n, s } = useContext(Wounded)
  if (useContext(Censored)) return null
  return (
    <g>
      {!gutted && n >= 1 && <Clutch at={[446, 204]} />}
      {n >= 7 && s < 4 && <Serpent body="M470 214C462 220 452 212 449 202C446 190 436 188 432 198C429 208 434 220 424 222" root={[424, 222]} neck="M0 0C-8 2 -12 -6 -10 -14C-9 -20 -15 -24 -21 -20" tip={[-21, -20]} deg={160} w={5.2} delay={0} />}
    </g>
  )
}
