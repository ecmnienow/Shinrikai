import { useContext, type CSSProperties } from 'react'
import { add, angleOf, dist, noise, num, polar, pt, samples, type Pt } from '../../../battle/art'
import { TARGET } from '../../../scenes/Hangar'
import { lerp } from '../../parts/Skeleton'
import { NECK_AXES, stretch, TAIL_AXES, WING, type Axis } from './frame'
import type { Piece } from './kit'
import { Shape, Step, STEPS, tiredAt, tiredness } from './Rig'

const css = (v: Record<string, string | number>) => v as CSSProperties
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
/** Chão, na escala da figura. */
export const GROUND = 436

/** Raio de a até b: a linha quebrada em zigue-zague, sempre a mesma para a mesma semente. */
const bolt = (a: Pt, b: Pt, wiggle: (i: number) => number) => {
  const n = Math.max(3, Math.round(dist(a, b) / 9))
  return `M${samples(n).map((t, i) => pt(add(lerp(a, b, t), polar(i === 0 || i === n ? 0 : (wiggle(i) - 0.5) * 11, angleOf(a, b) + 90)))).join('L')}`
}

// ——— Luz ———
export const Halo = ({ c, r, className = 'nigo-hum', red }: { c: Pt; r: number; className?: string; red?: boolean }) => (
  <circle className={className} cx={c[0]} cy={c[1]} r={r} fill={`url(#nigo-${red ? 'red' : 'halo'})`} />
)

/** Energia subindo do reator à boca, uma escama por vez: k é a vez de cada ponto. */
export const Pulse = ({ c, r, k }: { c: Pt; r: number; k: number }) => (
  <g className="nigo-pulse" style={css({ '--k': k })}>
    <circle cx={c[0]} cy={c[1]} r={r} fill="url(#nigo-halo)" /><circle cx={c[0]} cy={c[1]} r={r * 0.62} fill="url(#nigo-halo)" /><circle cx={c[0]} cy={c[1]} r={r * 0.15} fill="#F2FCFF" />
  </g>
)

/** Reator: sede com aletas, dois anéis girando em sentidos opostos, a íris de seis lâminas e o miolo de plasma. */
export function Reactor({ c, r }: { c: Pt; r: number }) {
  const off = useContext(Step) === STEPS
  const o = { transformOrigin: `${c[0]}px ${c[1]}px` }
  const ring = (k: number, a0: number, a1: number) => { const [p, q] = [add(c, polar(r * k, a0)), add(c, polar(r * k, a1))]; return `M${num(p[0])} ${num(p[1])}A${num(r * k)} ${num(r * k)} 0 0 1 ${num(q[0])} ${num(q[1])}` }
  const spokes = (n: number, k0: number, k1: number, skew: number) => range(n).map((i) => { const a = (i * 360) / n; const [p, q] = [add(c, polar(r * k0, a)), add(c, polar(r * k1, a + skew))]; return `M${num(p[0])} ${num(p[1])}L${num(q[0])} ${num(q[1])}` }).join('')
  return (
    <g>
      {!off && <Halo c={c} r={r * 2.3} />}
      <circle cx={c[0]} cy={c[1]} r={r} fill="#0A1C44" stroke="#08090C" strokeWidth={r * 0.08} />
      <path d={spokes(24, 0.88, 0.98, 0)} stroke="#6E7FA8" strokeWidth={r * 0.045} />
      <circle cx={c[0]} cy={c[1]} r={r * 0.86} fill={off ? '#16233A' : 'url(#nigo-core)'} />
      <g className="nigo-spin" style={o} fill="none" strokeLinecap="round">
        <path d={[0, 95, 200, 275].map((a, i) => ring(0.79, a, a + [70, 45, 50, 60][i])).join('')} stroke={off ? '#33455F' : '#A5E0FF'} strokeWidth={r * 0.09} />
        <path d={[20, 140, 260].map((a) => ring(0.7, a, a + 30)).join('')} stroke="#0B3C9A" strokeWidth={r * 0.05} />
      </g>
      <g className="nigo-spin back" style={o} fill="none">
        <path d={spokes(6, 0.32, 0.64, 46)} stroke={off ? '#0E1828' : '#0B3C9A'} strokeWidth={r * 0.07} strokeLinecap="round" />
        <path d={[0, 60, 120, 180, 240, 300].map((a) => ring(0.62, a + 6, a + 48)).join('')} stroke={off ? '#22344F' : '#5CC4FF'} strokeWidth={r * 0.05} />
      </g>
      <circle cx={c[0]} cy={c[1]} r={r * 0.38} fill={off ? '#22344F' : '#3FB4FF'} className={off ? undefined : 'nigo-core'} style={o} />
      <circle cx={c[0] - r * 0.08} cy={c[1] - r * 0.1} r={r * 0.19} fill={off ? '#3C5272' : '#E4F8FF'} className={off ? undefined : 'nigo-core'} style={o} />
      <path d={ring(0.7, -62, -18)} stroke="#FFFFFF" strokeWidth={r * 0.12} fill="none" strokeLinecap="round" opacity={off ? 0.25 : 0.9} />
      {off && <g className="nigo-die"><Halo c={c} r={r * 2.6} className="" /><circle cx={c[0]} cy={c[1]} r={r * 0.6} fill="#BDEBFF" /></g>}
    </g>
  )
}

const EYE: Pt = [371.5, 45.5]
/** Olho: a lente com a íris em anéis, a pupila que passeia pelo hangar e as pálpebras de aço. red: do degrau 15 em diante. */
export function Eye({ red }: { red: boolean }) {
  const off = useContext(Step) === STEPS
  const [x, y] = EYE
  const live = (
    <>
      <Halo c={EYE} r={17} red={red} />
      <g className="nigo-glance">
        <ellipse cx={x} cy={y} rx="5" ry="3.8" fill={red ? '#FF5A3C' : '#45C1FF'} /><ellipse cx={x} cy={y} rx="3.6" ry="2.8" fill="none" stroke={red ? '#7E120C' : '#1467D8'} strokeWidth=".5" strokeDasharray="1.1 .6" />
        <ellipse cx={x + 0.5} cy={y - 0.2} rx="2.2" ry="1.9" fill={red ? '#FFE3C8' : '#E4FAFF'} /><ellipse cx={x + 0.9} cy={y - 0.1} rx=".7" ry="1.6" fill={red ? '#5A0D08' : '#0D3C9C'} /><circle cx={x - 1.7} cy={y - 1.5} r=".6" fill="#FFFFFF" />
      </g>
    </>
  )
  return (
    <g>
      <path d="M363.5 46.5Q367 40.6 374 40.8Q379.6 42 380.6 45Q377 50.4 370.6 50.6Q365.6 49.8 363.5 46.5Z" fill={off ? '#1B2230' : red ? '#7E120C' : '#1348B8'} stroke="#08090C" strokeWidth="1" />
      {off ? <g className="nigo-die">{live}</g> : live}
      {!off && (
        <g fill="#4A4652" stroke="#17171C" strokeWidth=".5">
          <path className="nigo-lid" d="M362.8 46.4Q367 39.8 374 40.2Q380.4 41.4 381.4 45Q372 45.4 362.8 46.4Z" style={{ transformOrigin: '372px 40.4px' }} />
          <path className="nigo-lid" d="M363 46.6Q372 46 381.2 45.2Q377.4 51 370.6 51.2Q365.4 50.4 363 46.6Z" style={{ transformOrigin: '372px 51px' }} />
        </g>
      )}
    </g>
  )
}

/** Língua segmentada, presa à mandíbula: sobe e desce com ela. */
export const Tongue = () => (
  <g className="nigo-tongue" style={{ transformOrigin: '366px 77px' }}>
    <path d="M362 75.6Q372 71.6 381 76.8Q385.4 79.4 387.4 83.4Q381 81.6 376 81.4Q368 80.6 362 80Z" fill="#4B3A48" stroke="#0B0D12" strokeWidth=".9" /><path d="M368 74L367.6 80.2M373 74L372.4 80.8M378 75.6L377 81.2M382.4 78.4L381.2 81.6" stroke="#1B141B" strokeWidth=".6" /><path d="M364 76Q373 72.8 381 77.8" fill="none" stroke="#9A8294" strokeWidth=".5" />
  </g>
)

/** O forro da boca cai com o capuz: sobraria como mancha em volta do crânio. */
const BARE = 11
const CORNER: Pt = [357, 76]
/** Arco do canto da boca, de raio r, fundo no meio: preso às duas mandíbulas e puxado para dentro entre elas. */
const web = (r: number) => `${pt(add(CORNER, polar(r, -36)))}Q${pt(add(CORNER, polar(r * 0.62, 0)))} ${pt(add(CORNER, polar(r, 36)))}`
/** Garganta: o fole que fecha o canto da boca, com o bocal do plasma no fundo, e o papo, do capuz ao tubo da mandíbula. Gira a meio caminho da mandíbula, que o cobre ao fechar. */
export const Maw = () => (
  <g>
    {useContext(Step) < BARE && (
      <>
        <path d="M340 76L360 78L372 84L379.6 91L371 94L359 96L342 92Z" fill="#17161C" stroke="#0B0D12" strokeWidth="2.4" strokeLinejoin="round" /><path d="M346.6 80L346 91.6M353 80.6L353.6 93.4M359.8 81.6L361.6 94M366.6 84.4L369 93" stroke="#3A3742" strokeWidth="1.3" />
        <path d={`M${pt(CORNER)}L${web(29)}Z`} fill="#0B0D12" stroke="#0B0D12" strokeWidth="2.4" strokeLinejoin="round" />
        <path d={[14, 18.5, 23].map((r) => `M${web(r)}`).join('')} fill="none" stroke="#2C2A33" strokeWidth="1.5" /><path d={`M${web(27.6)}`} fill="none" stroke="#6E6975" strokeWidth="1" />
      </>
    )}
    <circle cx="363.6" cy="72" r="4.4" fill="#1A2233" stroke="#6E6975" strokeWidth=".8" /><circle cx="363.6" cy="72" r="2.4" fill="#1F7DFF" className="nigo-hum" /><circle cx="363.6" cy="72" r="1.1" fill="#CFF1FF" />
  </g>
)

/** Vapor das narinas, no gesto de bufar, e das grelhas da nuca, de tempos em tempos. */
export const Steam = ({ c, deg, className }: { c: Pt; deg: number; className: string }) => (
  <g className={className} transform={`translate(${c.join(' ')}) rotate(${deg})`}>
    {range(5).map((i) => <circle key={i} className="nigo-puff" r={2.4 + noise(i + deg) * 2} fill="#E9F2F8" style={css({ '--k': i, '--dy': `${num((noise(i + 40) - 0.5) * 12)}px` })} />)}
  </g>
)

/** Arco que salta entre dois chifres. */
export const Arc = ({ a, b, k }: { a: Pt; b: Pt; k: number }) => (
  <g className="nigo-arc" style={css({ '--k': k })} fill="none" strokeLinecap="round">
    <path d={bolt(a, b, (i) => noise(i + k * 7))} stroke="#1F7DFF" strokeWidth="3" opacity=".4" /><path d={bolt(a, b, (i) => noise(i + k * 7))} stroke="#DDF4FF" strokeWidth="1" />
  </g>
)

// ——— Ataques ———
const MUZZLE: Pt = [388, 71]
/** Plasma: o feixe sai de trás dos dentes, no giro da cabeça. Cansado, atira de mais baixo e a mira sobe o que falta. */
export function Beam() {
  const aim = 8 - 10 * tiredness(useContext(Step))
  return (
    <g transform={`translate(${MUZZLE.join(' ')}) rotate(${num(aim)})`}>
      <g className="nigo-beam">
        <path d="M0 -3Q50 -17 306 -20V20Q50 17 0 3Z" fill="#1E6BFF" opacity=".32" /><path d="M0 -2.4Q50 -10 306 -12V12Q50 10 0 2.4Z" fill="#36B2FF" opacity=".75" /><path d="M0 -1.4Q40 -4.6 306 -5.4V5.4Q40 4.6 0 1.4Z" fill="#F2FCFF" />
        <path className="nigo-ripple" d="M10 0Q30 -16 50 0T90 0T130 0T170 0T210 0T250 0T290 0" fill="none" stroke="#BDEBFF" strokeWidth="1.8" />
        <path className="nigo-ripple back" d="M10 0Q30 16 50 0T90 0T130 0T170 0T210 0T250 0T290 0" fill="none" stroke="#6CC8FF" strokeWidth="1.3" />
        {[60, 130, 200, 262].map((x) => <ellipse key={x} className="nigo-hoop" cx={x} rx="4" ry={8 + x * 0.045} fill="none" stroke="#DDF5FF" strokeWidth="1.4" style={css({ '--k': x / 60 })} />)}
      </g>
    </g>
  )
}

/** A carga juntando na ponta da boca, com os fios de energia sugados para o miolo. */
export const Charge = () => (
  <g transform="translate(402 74)">
    <g className="nigo-charge">
      <circle r="28" fill="url(#nigo-halo)" /><circle r="13" fill="#1E6BFF" opacity=".45" /><circle r="8.5" fill="#54C4FF" /><circle r="4.8" fill="#FFFFFF" />
      {[20, 95, 150, 230, 310].map((a) => <path key={a} d={bolt(polar(6, a), polar(24, a + 14), (i) => noise(a + i))} fill="none" stroke="#2B9CFF" strokeWidth="1.6" />)}
      {range(9).map((i) => <circle key={i} className="nigo-suck" r="1.5" fill="#CFF1FF" style={css({ '--dx': `${num(polar(38, i * 40)[0])}px`, '--dy': `${num(polar(38, i * 40)[1])}px`, '--k': i })} />)}
    </g>
  </g>
)

const chips = (n: number, seed: number, r: [number, number], a: [number, number], tone: (i: number) => string) => range(n).map((i) => {
  const [x, y] = polar(r[0] + noise(seed + i) * r[1], a[0] + noise(seed + i + 30) * a[1])
  return <circle key={i} className="nigo-chip" r={1 + noise(seed + i + 60) * 1.6} fill={tone(i)} style={css({ '--dx': `${num(x)}px`, '--dy': `${num(y)}px` })} />
})

/** O feixe batendo no alvo de ensaio, em coordenadas do hangar. */
export const Impact = () => (
  <g transform={`translate(${TARGET.join(' ')})`}>
    <g className="nigo-impact">
      <circle r="46" fill="url(#nigo-halo)" /><path d="M0 -24L5 -7L20 -14L9 -1L26 5L8 7L10 24L0 11L-13 22L-7 6L-28 6L-9 -1L-20 -16L-5 -7Z" fill="#E9FAFF" />
      {chips(18, 0, [34, 44], [100, 175], (i) => (i % 3 ? '#8FD8FF' : '#FFD08A'))}
    </g>
    <g className="nigo-scorch"><ellipse rx="9" ry="16" fill="#FF8A2A" opacity=".7" /><ellipse rx="5" ry="10" fill="#FFE0A0" /></g>
  </g>
)

// Onde as patas da frente batem no golpe de chão, na escala do hangar.
const SLAM: Pt = [350, 312]
/** Golpe de chão: os anéis correndo pela plataforma, as rachaduras acesas, os estilhaços e a poeira. */
export const Shockwave = () => (
  <g transform={`translate(${SLAM.join(' ')})`}>
    {[0, 1, 2].map((k) => <ellipse key={k} className="nigo-ring" rx="60" ry="8" fill="none" stroke={k ? '#5CC4FF' : '#F2FCFF'} strokeWidth={4 - k} style={css({ '--k': k })} />)}
    <g className="nigo-crack" fill="none" strokeLinejoin="round">
      {['M-6 2L-40 6L-58 3L-96 9L-130 5', 'M4 3L36 8L62 4L104 10L148 6', 'M-2 4L-20 12L-46 14L-70 18', 'M6 5L24 13L58 15L82 18', 'M0 -2L-30 -6L-62 -5L-90 -9', 'M4 -2L34 -7L70 -5L104 -9'].map((d) => <g key={d}><path d={d} stroke="#1F7DFF" strokeWidth="5" opacity=".45" /><path d={d} stroke="#D6F3FF" strokeWidth="1.6" /></g>)}
    </g>
    <g className="nigo-debris">{chips(22, 200, [40, 90], [190, 160], (i) => (i % 4 ? '#4A5866' : '#8FD8FF'))}</g>
    {range(9).map((i) => <circle key={i} className="nigo-dust" cx={(i - 4) * 24} cy={-2} r={10 + noise(i + 9) * 9} fill="url(#nigo-dustfill)" style={css({ '--dx': `${(i - 4) * 14}px` })} />)}
  </g>
)

/** Vendaval das três batidas de asa: riscos de ar e lascas varrendo o hangar para a direita. */
export const Gale = () => (
  <g fill="none" strokeLinecap="round">
    {range(16).map((i) => {
      const y = 40 + noise(i + 3) * 250
      const bend = (noise(i + 23) - 0.5) * 60
      return <path key={i} className="nigo-gust" d={`M${num(150 + noise(i + 13) * 120)} ${num(y)}q150 ${num(bend)} 300 ${num(bend * 0.4)}t240 ${num(bend * 0.5)}`} pathLength="100" stroke="#F1F8FD" strokeWidth={num(0.8 + noise(i + 33) * 1.8)} style={css({ '--k': i % 5 })} />
    })}
    {range(20).map((i) => <path key={`c${i}`} className="nigo-scrap" d="M0 0l5 -2l3 3l-4 3Z" fill={i % 3 ? '#4A5866' : '#8C97A3'} stroke="none" style={css({ '--x': `${num(180 + noise(i + 50) * 160)}px`, '--y': `${num(120 + noise(i + 70) * 185)}px`, '--dy': `${num(-20 - noise(i + 90) * 80)}px`, '--k': i % 7 })} />)}
  </g>
)

/** Rasgo de faíscas no concreto quando as garras tamborilam e no fim da chicotada da cauda. */
export const Scrape = ({ c, className }: { c: Pt; className: string }) => (
  <g className={className} transform={`translate(${c.join(' ')})`}><path d="M0 0l-7 -5M0 0l-2 -8M0 0l5 -7M0 0l9 -3M0 0l-10 -1" stroke="#FFE0A0" strokeWidth="1.1" strokeLinecap="round" /><circle r="3" fill="#FFF6DC" /></g>
)

// ——— Queda das placas ———
/** Onde a peça repousa: deitada pelo eixo maior, espalhada em volta das patas. */
export const restOf = ({ id, c: [, y], axis, w }: Piece) => {
  const tilt = (noise(id + 31) - 0.5) * 16
  return {
    dx: (noise(id + 11) - 0.5) * 230,
    dy: GROUND + (id % 5) * 2.2 - w * 0.8 - y,
    // Volta inteira sorteada para um lado ou outro, sempre acabando deitada.
    turn: tilt - axis + (noise(id + 51) < 0.5 ? 180 : -180),
    dur: 0.45 + Math.sqrt(Math.max(1, GROUND - y)) * 0.028,
  }
}

/** Peça solta: cai girando, quica e fica no chão. late: acabou de cair no golpe que levou ao degrau n, com esse atraso. */
export function Fallen({ piece, late, n = 0 }: { piece: Piece; late?: number; n?: number }) {
  const { c: [x, y], from, w } = piece
  const start = tiredAt(piece, n)
  const { dx, dy, turn, dur } = restOf(piece)
  const o = { transformOrigin: `${num(x)}px ${num(y)}px` }
  return (
    <g className={late == null ? 'nigo-drop' : 'nigo-drop fresh'} data-x={x + dx} data-w={w} style={{ ...o, ...css({ '--sx': `${num(start.at[0] - x)}px`, '--sy': `${num(start.at[1] - y)}px`, '--sr': `${num(start.turn)}deg`, '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, '--dur': `${num(dur)}s`, '--delay': `${late ?? 0}s` }) }}>
      <g className="nigo-hop" style={o}><Shape piece={piece} n={from} /></g>
    </g>
  )
}

/** Membrana ou subarmadura queimando: some em brasas azuis, sem deixar peça no chão. */
export function Burning({ piece }: { piece: Piece }) {
  const { c: [x, y], w } = piece
  return (
    <g>
      <g className="nigo-burn" style={{ transformOrigin: `${x}px ${y}px` }}><Shape piece={piece} /></g>
      {range(8).map((i) => {
        const [dx, dy] = polar(w * 1.6 * noise(i + x), i * 46)
        return <circle key={i} className="nigo-cinder" cx={x + dx} cy={y + dy} r={1.2 + noise(i + y) * 2} fill={i % 2 ? '#5CC6FF' : '#FFB35C'} style={css({ '--delay': `${num(noise(i + 5) * 0.6)}s` })} />
      })}
    </g>
  )
}

/** Estouro no lugar da peça que se soltou. */
export function Burst({ piece, late, n }: { piece: Piece; late: number; n: number }) {
  const [x, y] = tiredAt(piece, n).at
  return (
    <g className="nigo-burst" style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${late}s` }}>
      <circle cx={x} cy={y} r="24" fill="url(#nigo-halo)" />
      <path d={range(9).map((i) => { const a = i * 40 + noise(i + x) * 26; return bolt(add([x, y], polar(6, a)), add([x, y], polar(17 + noise(i + y) * 13, a)), (k) => noise(k + i)) }).join('')} fill="none" stroke="#E4F7FF" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  )
}

/** O osso de cada vértebra: o espinho e o músculo que ela perde têm o centro no ar, ao lado dela. */
const SPINE = Object.fromEntries([...NECK_AXES.map((on, i) => [`neck${i}`, on]), ...TAIL_AXES.map((on, i) => [`tail${i}`, on])]) as Record<string, Axis | undefined>
/** O osso do braço da asa: o que cai dele leva junto a lona, e o centro também fica no ar. */
const ARM = stretch([WING.shoulder, WING.elbow, WING.wrist], 0, 1, 24)
const seatOf = ({ id, slot, c }: Piece) => (slot === 'arm' ? ARM.reduce((best, p) => (dist(p, c) < dist(best, c) ? p : best)) : SPINE[slot]?.(noise(id), 0) ?? c)
/** Falha que continua no lugar de uma das últimas peças que caíram: curto, fumaça e o fluido azul pingando. i: a vez dela. */
export function Leak({ piece, i, n }: { piece: Piece; i: number; n: number }) {
  const [x, y] = seatOf(piece)
  const t = 1.6 + noise(i + x) * 2.2
  return (
    <g>
      <g className="nigo-spark" data-x={x} style={{ animationDuration: `${num(t)}s`, animationDelay: `${num(-noise(i + y) * t)}s` }}>
        <Halo c={[x, y]} r={13} className="" />
        <path d={[20, 140, 255].map((a) => bolt([x, y], add([x, y], polar(15, a + i * 37)), (k) => noise(k + a + i))).join('')} fill="none" stroke="#C9F0FF" strokeWidth="1.5" strokeLinecap="round" />
      </g>
      {i % 2 === 0 && <ellipse className="nigo-drip" cx={x + 3} cy={y + 6} rx="1.2" ry="2" fill="#5CC4FF" style={css({ '--h': `${num(GROUND - y - 10)}px`, '--delay': `${num(-i * 0.8)}s` })} />}
      {n >= 8 && i < Math.ceil((n - 6) / 3) && <circle className="nigo-smoke" cx={x} cy={y - 4} r="9" fill="url(#nigo-soot)" style={css({ '--delay': `${num(-i * 0.9)}s` })} />}
    </g>
  )
}

/** Sobrecarga da derrota: descargas por todo o corpo antes de os joelhos cederem. */
export const Overload = () => (
  <g>
    {([[283, 212], [182, 281], [366, 200], [312, 130], [372, 48], [221, 176], [120, 95], [80, 395], [300, 330]] as Pt[]).map((c, i) => (
      <g key={i} className="nigo-over" style={css({ '--k': i })}>
        <Halo c={c} r={30} className="" />
        <path d={range(5).map((k) => bolt(c, add(c, polar(24 + noise(i + k) * 26, k * 72 + i * 31)), (j) => noise(j + k + i * 5))).join('')} fill="none" stroke="#E9FAFF" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    ))}
  </g>
)

/** Poeira de cada parte que bate no chão na derrota: o peito, a asa e a cabeça, com o atraso de cada batida. */
export const Collapse = () => (
  <g>
    {([[330, 1.25, 1.3], [250, 1.7, 1], [470, 1.95, 1.1]] as const).map(([x, wait, size]) => (
      <g key={x} transform={`translate(${x} 314) scale(${size})`}>
        {range(8).map((i) => <circle key={i} className="nigo-fall-dust" cx={(i - 3.5) * 15} r={9 + noise(i + x) * 9} fill="url(#nigo-dustfill)" style={css({ '--dx': `${(i - 3.5) * 13}px`, '--delay': `${wait}s` })} />)}
      </g>
    ))}
  </g>
)
