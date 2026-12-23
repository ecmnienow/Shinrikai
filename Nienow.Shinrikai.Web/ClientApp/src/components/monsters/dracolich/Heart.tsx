import { num, STILL, useDef, type Pt } from '../../battle/art'
import { CRAWL_PIVOT, CRAWL_TILT, SLUMP_PIVOT, SLUMP_TILT } from '../Dragon'
import { CLOT } from './flesh'
import { beat, Loop } from './Loop'

/*
 * O coração, a última coisa que ainda funciona nele: bate no peito, atrás das costelas; com a cabeça já no chão e o
 * corpo desabado, escorrega pelo talho da barriga e pende para fora, preso pelos vasos; na derrota cai no rio e para.
 */
const SHAPE = 'M-9.4 -4.6C-10.8 -10 -4.6 -12.4 -0.4 -9.2C3.6 -12.4 10.2 -10.4 10.8 -4.2C11.2 3 5.4 9.4 -1.4 13.4C-6.6 9.6 -9.2 2.4 -9.4 -4.6Z'
const AORTA = 'M-3 -8C-5 -13 -8 -14 -7.4 -18M1 -9C1 -14 3 -16 1.4 -20'
const CAVA = 'M4.6 -7C7 -11 10 -11 11 -15'
// Coronárias: o tronco no sulco entre os ventrículos e os galhos que descem dele.
const CORONARIES = 'M1.2 -5.6C-0.4 -1 1.4 3 -1 11M0.8 -2.2C3.4 -1.2 5.4 1 5.8 4.6M0.6 1.4C2.6 2.6 3.4 4.4 3.2 7M0.4 -3.4C-3 -2.6 -5.2 -0.6 -6 2.4M0.4 2.2C-2 3 -3.4 5 -3.6 7.4M3.8 -5.4C6.6 -4.4 8.4 -2 8.6 1.4'

const SIZE = 1.15
/** O coração em volta de (x, y), com um batimento a cada period segundos (0, parado); bare, sem os tocos dos vasos. */
export function Heart({ at: [x, y], period, bare }: { at: Pt; period: number; bare?: boolean }) {
  const def = useDef()
  return (
    <g transform={`translate(${num(x)} ${num(y)}) scale(${SIZE})`}>
      <Loop {...beat(period)}>
        {!bare && <g fill="none">
          <path d={AORTA + CAVA} stroke="#1E0508" strokeWidth={5.2} />
          <path d={AORTA} stroke="#8E3A2E" strokeWidth={3.8} />
          <path d={AORTA} stroke="#D98A74" strokeWidth={1.1} opacity={0.8} transform="translate(-0.8 0)" />
          <path d={CAVA} stroke="#4A2E50" strokeWidth={3.8} />
          <path d={CAVA} stroke="#8E6E94" strokeWidth={1} opacity={0.7} transform="translate(-0.5 -0.7)" />
        </g>}
        <path d={SHAPE} fill={def.url('lich-heart')} stroke="#160405" strokeWidth={0.8} />
        {/* Aurículas e a gordura do sulco, amarela e irregular. */}
        <path d="M-8.8 -5.4C-10 -9.6 -5.4 -11.4 -2.2 -8.8C-3 -6.4 -6.4 -4.6 -8.8 -5.4ZM3.4 -9C6.4 -11.2 10.6 -9.4 10.6 -5.4C8.2 -4.6 4.6 -6 3.4 -9Z" fill="#5E1614" stroke="#160405" strokeWidth={0.5} />
        <path d="M-8.2 -4.8C-5.4 -7 -1.8 -6 0.4 -8C2.8 -6.6 6.8 -6.8 9.8 -4.2C6.8 -4.6 4.6 -3 1.9 -3.8C1.7 0 2.6 3.4 0 8.6C-0.7 4.4 0.3 1 -0.5 -3.4C-3 -2.8 -5.6 -3.4 -8.2 -4.8Z" fill="#C9AC6E" opacity={0.7} />
        <path d={CORONARIES} fill="none" stroke="#2E0610" strokeWidth={1} strokeLinecap="round" />
        <path d={CORONARIES} fill="none" stroke="#B8303A" strokeWidth={0.4} strokeLinecap="round" transform="translate(-0.2 -0.1)" />
        <path d="M10.4 -3C10.6 3 5.2 9 -1.4 13C3 8.4 7.4 3.4 7.8 -3.4Z" fill="#120304" opacity={0.32} />
        <path d="M-7.6 -2.4C-7.8 2.4 -6 6 -3.6 8.6" fill="none" stroke="#FFD9C8" strokeWidth={1.1} strokeLinecap="round" opacity={0.65} />
        <ellipse cx={-4.4} cy={0.6} rx={3.6} ry={4.6} fill={def.url('lich-wet')} />
      </Loop>
    </g>
  )
}

// Onde ele pende, na tela: os vasos saem do escuro do talho da barriga (com o corpo desabado, logo acima da água) e a ponta
// toca o veneno.
const HANGS: Pt = [371, 262]
const DROP = 43
// Recuo do corpo no desenho (como o dos Organs).
const SET_BACK = 24
// Batimento: a cada um, a ponta abre uma onda no rio.
const PACE = 0.85
// Vasos esticados pelo peso, de dentro do corpo até a carne: x em cima, x embaixo, quanto arqueiam, a cor e o brilho. Todos à
// esquerda da ponta da costela partida, para nenhum passar por cima dela.
const VESSELS: [number, number, number, string, string][] = [[1.4, 2.8, 0.8, 'cava', '#A886B0'], [-10, -6.4, -2.6, 'aorta', '#D98A74'], [-4, -1.8, -0.8, 'aorta', '#E8A48E']]
// Largo nas pontas (w) e fino no meio.
const stretched = (x0: number, x1: number, bow: number, w: number) =>
  `M${x0 - w} -8C${x0 + bow - w * 0.6} 8 ${x1 + bow - w * 0.5} 20 ${x1 - w} ${DROP - 6}L${x1 + w} ${DROP - 6}C${x1 + bow + w * 0.5} 20 ${x0 + bow + w * 0.6} 8 ${x0 + w} -8Z`
// side: '' o trecho que se vê do escuro do corpo; '-out' o que já saiu à luz, abaixo das costelas.
function Vessels({ side }: { side: '' | '-out' }) {
  const def = useDef()
  return VESSELS.map(([x0, x1, bow, tone, light]) => (
    <g key={x0}>
      <path d={stretched(x0, x1, bow, 2.7)} fill={def.url(`lich-${tone}${side}`)} stroke={def.url(`lich-vessel${side}`)} strokeWidth={0.8} />
      {side && <path d={`M${x0 - 1} 8C${x0 + bow - 1} 14 ${x1 + bow - 1} 22 ${x1 - 1} ${DROP - 6}`} transform="translate(0 2)" fill="none" stroke={light} strokeWidth={0.7} strokeDasharray="0 15 40" opacity={0.7} />}
    </g>
  ))
}

/**
 * Os vasos dentro do talho, entre as costelas do fundo e as da frente: só aparecem nos vãos, e a borda do couro os cobre em
 * cima. O corpo desabado está inclinado; o transform desfaz isso, para eles penderem até o coração.
 */
export const HeartVessels = () => (
  <g transform={`rotate(${-CRAWL_TILT} ${CRAWL_PIVOT.join(' ')}) rotate(${-SLUMP_TILT} ${SLUMP_PIVOT.join(' ')}) translate(${HANGS[0] + SET_BACK} ${HANGS[1]})`}>
    <g className="lich-arrive"><Vessels side="" /></g>
  </g>
)
/** Com a cabeça no chão: caído para fora pela barriga, preso só pelos vasos, ainda batendo. Fica diante das tripas e do rio. */
export function HangingHeart() {
  const def = useDef()
  return (
    <g transform={`translate(${HANGS.join(' ')})`}>
      <ellipse cx={0} cy={DROP + 13} rx={30} ry={5} fill={def.url('lich-pool')} />
      {!STILL && [0, 1].map((k) => (
        <ellipse key={k} cx={0} cy={DROP + 13} fill="none" stroke="#D8604A" strokeWidth={0.8} opacity={0}>
          {[['rx', '6;30'], ['ry', '1;5'], ['opacity', '0.8;0']].map(([name, values]) => <animate key={name} attributeName={name} values={values} dur={`${PACE * 2}s`} begin={`${-k * PACE}s`} repeatCount="indefinite" />)}
        </ellipse>
      ))}
      <g className="lich-arrive"><Vessels side="-out" /></g>
      <g className="lich-heart-slip"><Heart at={[0, DROP]} period={PACE} bare /></g>
    </g>
  )
}

/** Na derrota: os vasos arrebentam e ele tomba no rio; bate mais duas vezes, cada vez mais fraco, e para. */
export function FallenHeart({ at: [x, y] }: { at: Pt }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={1} cy={10} rx={23} ry={3.4} fill="#050807" opacity={0.7} />
      <g className="lich-heart-drop">
        <g transform="rotate(-74)">
          <g className="lich-last-beat"><Heart at={[0, 0]} period={0} /></g>
          <path className="lich-dull" d={SHAPE} transform={`scale(${SIZE})`} fill={CLOT} opacity={0.5} />
        </g>
      </g>
      {!STILL && [0, 1].map((k) => <ellipse key={k} className="lich-ripple" cy={9} rx={18} ry={2.8} fill="none" stroke="#D8604A" strokeWidth={1} style={{ animationDelay: `${0.42 + k * 0.18}s` }} />)}
      <path d="M-20 9Q0 15 21 9M-29 11.4Q0 19 30 11.4" fill="none" stroke="#9AE0A0" strokeWidth={0.7} opacity={0.4} />
    </g>
  )
}
