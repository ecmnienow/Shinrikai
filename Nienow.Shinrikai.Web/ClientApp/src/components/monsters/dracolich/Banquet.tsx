import { useContext, type ReactNode } from 'react'
import { blob, Censored, noise, num, pt, STILL, useDef, type Pt } from '../../battle/art'
import { WATERLINE } from '../../scenes/Nastrond'
import { Bough, DeadBust, DeadSkull } from './Dead'
import { BLOOD, BLOOD_LIGHT, CLOT, Flies, Maggots, Tube } from './flesh'
import { Loop, MOVES } from './Loop'

/*
 * O banquete da isca, nas coordenadas do rio: ele espreita comendo. O morto diante do focinho está aberto, com a tripa
 * esticada até os dentes dele; em volta boiam cabeças e um tronco, e os outros condenados se afogam no veneno.
 */

// O que boia: recortado na linha d'água dele, com a borda clara em volta e o reflexo embaixo.
function Afloat({ at, w, delay, children }: { at: Pt; w: number; delay: number; children: ReactNode }) {
  const def = useDef()
  return (
    <g transform={`translate(${pt(at)})`}>
      <ellipse cy={3} rx={w * 1.1} ry={2.6} fill="#060A07" opacity={0.6} />
      <g clipPath={def.url('lich-afloat')}><Loop {...MOVES.float} delay={delay}>{children}</Loop></g>
      <path d={`M${-w} 1.6Q0 4 ${w} 1.6M${-w * 1.5} 3Q0 6.4 ${w * 1.5} 3`} fill="none" stroke="#9AE0A0" strokeWidth={0.7} opacity={0.5} />
    </g>
  )
}

/**
 * Por cima da mortalha (Shroud), nas coordenadas dela: o linho rasgado no peito, as costelas abertas, as vísceras
 * derramadas pela borda e o braço que escorregou para a água.
 */
export function Eviscerated() {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g>
      <path d="M-20 -8C-14 -11 6 -11 14 -8L16 -2C8 2 -10 2.4 -19 -1Z" fill="#5E0E0C" opacity={0.55} />
      <path d="M-15 -7.4L-12.6 -10.8L-9 -9.4L-5 -11.4L-1 -9L3 -9.6L5.4 -6.4L4 -3.4L5 -0.4L0 0.8L-6 -0.2L-11 1L-14 -2.4Z" fill={def.url('lich-raw')} stroke={CLOT} strokeWidth={0.7} strokeLinejoin="round" />
      <path d="M-11.6 -8.6C-10 -5 -10.4 -2 -12 0M-8.4 -9C-7 -5 -7.4 -2 -8.6 0M-5 -9.6C-3.8 -5.6 -4 -2.4 -5 0" fill="none" stroke="#1E0E08" strokeWidth={2} strokeLinecap="round" />
      <path d="M-11.6 -8.6C-10 -5 -10.4 -2 -12 0M-8.4 -9C-7 -5 -7.4 -2 -8.6 0M-5 -9.6C-3.8 -5.6 -4 -2.4 -5 0" fill="none" stroke="#E2D6B2" strokeWidth={1.2} strokeLinecap="round" />
      <path d={blob([0, -5], 4.4, 2.8, 2600, 0.3)} fill={def.url('lich-organ')} stroke="#1E0806" strokeWidth={0.5} />
      <Tube d="M1 -4C5 -6 7 -1 3 0C-1 1 -2 5 3 5C8 5 7 1 11 2C15 3 13 7 9 6" w={2.6} />
      <Bough p={[-14, -5]} a={[128, 8]} b={[96, 8]} w={2.6} />
      <Maggots at={[-3, -8]} n={7} seed={2610} r={4} k={0.55} />
    </g>
  )
}

const ROPE: [Pt, Pt] = [[172, 288], [110, 299]]
/** Tripa do morto presa nos dentes dele, que puxa em trancos: deitada no eixo da boca ao morto, só a barriga da corda se mexe. */
function Rope() {
  const [[x0, y0], [x1, y1]] = ROPE
  const len = Math.hypot(x1 - x0, y1 - y0)
  return (
    <g transform={`translate(${x0} ${y0}) rotate(${num((Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI)}) scale(1 -1)`}>
      <Loop {...MOVES.gnaw}><Tube d={`M0 0C${num(len * 0.24)} 15 ${num(len * 0.66)} 19 ${num(len)} 0`} w={3.4} /></Loop>
      <path d="M-4 -3C-1 -1 -2 2 1 4M-2 3l-3 3M1 -2l-1 -4" fill="none" stroke="#8E1A14" strokeWidth={1.4} strokeLinecap="round" />
    </g>
  )
}

// Quem se afoga em volta dele (x, inclinação do braço, tamanho e atraso): só o braço rompe a água.
const DROWNING: [number, number, number, number][] = [[352, -84, 1, 0], [388, -100, 0.85, 2.3], [486, -78, 1.1, 4.1], [42, -96, 0.9, 5.4], [540, -92, 0.8, 1.2], [596, -80, 0.95, 3.3]]
// Pingos da boca (x, y) e o anel que cada um abre na água.
const DRIPS: Pt[] = [[166, 287], [186, 291], [212, 293]]

/** No rio em volta da boca; ao sair da isca, some com o morto (lich-larder, no Dracolich.css). */
export function Banquet() {
  const def = useDef()
  if (useContext(Censored)) return null
  return (
    <g className="lich-larder">
      <clipPath id={def.id('lich-above')}><rect y={WATERLINE - 90} width={680} height={90} /></clipPath>
      <clipPath id={def.id('lich-afloat')}><rect x={-60} y={-60} width={120} height={63} /></clipPath>
      <path d={blob([164, 304], 122, 6, 2620, 0.35)} fill={def.url('lich-pool')} />
      <path d={blob([176, 303], 70, 3.4, 2630, 0.4)} fill={def.url('lich-pool')} />
      <path d="M88 303h18M124 306h26M196 305h30M236 302.6h16M150 302.4h12" stroke="#D8604A" strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
      <path d={blob([210, 305], 22, 2.2, 2640, 0.4)} fill={def.url('lich-pool-ichor')} />
      <ellipse cx={206} cy={304.6} rx={6} ry={0.6} fill={BLOOD_LIGHT} opacity={0.6} />
      <Rope />
      <g clipPath={def.url('lich-above')}>
        {DROWNING.map(([x, deg, k, delay]) => (
          <g key={x} transform={`translate(${x} ${WATERLINE + 3}) scale(${k})`}>
            {!STILL && <Loop {...MOVES.drown} delay={-delay}><Bough p={[0, 6]} a={[deg, 15]} b={[deg + 12, 14]} w={4} /></Loop>}
          </g>
        ))}
      </g>
      {DROWNING.map(([x, , k]) => <ellipse key={x} cx={x} cy={WATERLINE + 1} rx={num(8 * k)} ry={1.3} fill="none" stroke="#9AE0A0" strokeWidth={0.7} opacity={0.45} />)}
      <Afloat at={[52, 306]} w={9} delay={0.4}><g transform="rotate(-22) translate(0 32)"><DeadSkull /></g></Afloat>
      <Afloat at={[332, 305]} w={9} delay={1.7}><g transform="rotate(38) scale(1.05) translate(0 33)"><DeadSkull /></g></Afloat>
      <Afloat at={[272, 311]} w={8} delay={2.6}><g transform="rotate(176) scale(0.9) translate(0 34)"><DeadSkull /></g></Afloat>
      <Afloat at={[420, 306]} w={28} delay={1}><g transform="translate(14 -1) rotate(-86) scale(0.95)"><DeadBust arms={[[-160, -140], [30, 60]]} /></g></Afloat>
      {!STILL && DRIPS.map(([x, y], k) => (
        <g key={k}>
          <g transform={`translate(${x} ${y})`}><Loop {...MOVES.drip} delay={k * 0.66}><path d="M0 -3C1.4 -1 1.9 0.2 1.9 1A1.9 1.9 0 0 1 -1.9 1C-1.9 0.2 -1.4 -1 0 -3Z" fill={k % 2 ? BLOOD : '#8E1A14'} /></Loop></g>
          <g transform={`translate(${x} ${WATERLINE + 4})`}><Loop {...MOVES.ring} delay={k * 0.66}><ellipse rx={10} ry={1.8} fill="none" stroke="#D8604A" strokeWidth={0.8} /></Loop></g>
        </g>
      ))}
      <Flies at={[170, 270]} n={3} seed={2650} r={20} />
      {[[128, 307], [250, 306], [82, 309]].map(([x, y], k) => <path key={k} d={blob([x, y], 4 + noise(k + 2660) * 3, 2, 2670 + k * 7, 0.6)} fill={k === 1 ? '#8A8C6C' : '#7E2018'} stroke={CLOT} strokeWidth={0.5} />)}
    </g>
  )
}
