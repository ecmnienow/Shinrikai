import { useEffect, useRef, useState } from 'react'
import { add, noise, num, polar, pt, samples, STILL, type Pt } from '../battle/art'
import { Blast, DRONES, Flame, glow, Impacts, LASER_LOOP, loopOf } from './Keihin'

/**
 * Drones da segurança da refinaria (警備), entre nós e o dragão que atira pela boca: cada um entra pela direita, perto da câmera,
 * para diante do flanco dele e o varre com o leitor vermelho. Quando o dragão se vira e carrega, ele recua, leva o tiro
 * (DRONES), perde os rotores e cai em chamas por baixo do quadro, porque está mais perto que o chão que se vê. Sem o laser,
 * filma e vai embora.
 */
/** Do começo do voo ao tiro e, se ele não vem, até sair do quadro. */
export const [HIT, GONE] = [9, 20]
/** O raio leva um instante para furar a carcaça. */
export const DRONE_BOOM = 0.12
/** Do tiro até o destroço bater no chão, abaixo do quadro. */
export const DRONE_CRASH = 1.75
const FLOOR = 352
const SHELL = '#2A313B'
const DARK = '#12161C'
const EDGE = '#05070A'
const LIT = '#56616E'
const AMBER = '#FFB02A'

// ——— Desenho: de trás e um pouco de cima, com a câmera voltada para o dragão ———

/** Rotores: o cubo, os raios da elipse e se o braço é o de cá. */
type Rotor = { c: Pt; rx: number; ry: number; near: boolean }
const ROTORS: Rotor[] = [[-25, -11.5, 12, 3.7, 0], [25, -11.5, 12, 3.7, 0], [-34, 3.4, 15.4, 5.2, 1], [34, 3.4, 15.4, 5.2, 1]].map(([x, y, rx, ry, near]) => ({ c: [x, y], rx, ry, near: !!near }))
const ring = ({ rx, ry }: Rotor, k = 1, dy = 0) => `M${num(-rx * k)} ${dy}A${num(rx * k)} ${num(ry * k)} 0 1 0 ${num(rx * k)} ${dy}A${num(rx * k)} ${num(ry * k)} 0 1 0 ${num(-rx * k)} ${dy}Z`
/** Rotor dentro do anel de proteção: a parede do anel, o disco das pás girando e o motor. */
function Rotor({ rotor, dead = false }: { rotor: Rotor; dead?: boolean }) {
  const { rx, ry, near } = rotor
  const deep = near ? 3.4 : 2.5
  return (
    <g strokeLinejoin="round">
      <path d={`${ring(rotor)}${ring(rotor, 0.9)}`} transform={`translate(0 ${deep})`} fill={DARK} fillRule="evenodd" stroke={EDGE} strokeWidth={0.8} />
      <path d={samples(3).map((u) => `M0 ${deep - 1}L${pt([rx * 0.93 * Math.cos(2 * Math.PI * u * 0.75 + 0.5), deep + ry * 0.93 * Math.sin(2 * Math.PI * u * 0.75 + 0.5)])}`).join('')} stroke={DARK} strokeWidth={1.3} />
      <path d={`M-2.6 ${deep}V-.6H2.6V${deep}Z`} fill={SHELL} stroke={EDGE} strokeWidth={0.6} />
      {!dead && <path d={ring(rotor, 0.86)} fill="#AEB9C6" opacity={0.13} />}
      <g transform={`scale(${rx * 0.86} ${ry * 0.86})`}>
        <g>
          {!dead && <animateTransform attributeName="transform" type="rotate" values={near ? '0;360' : '360;0'} dur="0.17s" repeatCount="indefinite" />}
          <path d="M0 -.05L.5 -.13L.98 -.06V.05L0 .05ZM0 .05L-.5 .13L-.98 .06V-.05L0 -.05Z" fill="#C6D0DB" opacity={dead ? 0.9 : 0.42} />
          {!dead && <path d="M.98 -.06A.98 .98 0 0 0 .69 -.69L0 0ZM-.98 .06A.98 .98 0 0 0 -.69 .69L0 0Z" fill="#DCE5EE" opacity={0.16} />}
        </g>
      </g>
      <ellipse cy={-0.8} rx={2.4} ry={1} fill={LIT} stroke={EDGE} strokeWidth={0.5} />
      {/* A parede de cá do anel passa na frente das pás. */}
      <path d={`M${-rx} 0A${rx} ${ry} 0 0 0 ${rx} 0V${deep}A${rx} ${ry} 0 0 1 ${-rx} ${deep}Z`} fill={SHELL} stroke={EDGE} strokeWidth={0.8} />
      <path d={`M${-rx} 0A${rx} ${ry} 0 0 0 ${rx} 0`} fill="none" stroke="#8D99A7" strokeWidth={0.8} />
      <path d={`M${-rx} 0A${rx} ${ry} 0 0 1 ${rx} 0`} fill="none" stroke={LIT} strokeWidth={0.9} />
      <path d={`M${num(-rx * 0.5)} ${num(ry * 0.87 + deep * 0.5)}A${rx} ${ry} 0 0 0 ${num(rx * 0.5)} ${num(ry * 0.87 + deep * 0.5)}`} fill="none" stroke={AMBER} strokeWidth={0.9} strokeDasharray="2.2 1.6" opacity={near ? 0.9 : 0.5} />
    </g>
  )
}

const arm = (r: Rotor) => {
  const [side, [x, y]] = [Math.sign(r.c[0]), r.c]
  const root: Pt = r.near ? [side * 11, 1.4] : [side * 9, -6]
  const w = r.near ? 2.3 : 1.7
  return { root, d: `M${pt(add(root, [0, -w]))}L${pt([x - side * 2, y + 1.4 - w * 0.6])}V${num(y + 1.4 + w * 0.6)}L${pt(add(root, [0, w]))}Z`, light: `M${pt(add(root, [0, -w * 0.5]))}L${pt([x - side * 3, y + 1.6 - w * 0.4])}` }
}
const Arm = ({ rotor }: { rotor: Rotor }) => {
  const { d, light } = arm(rotor)
  return (
    <>
      <path d={d} fill={rotor.near ? SHELL : DARK} stroke={EDGE} strokeWidth={0.8} strokeLinejoin="round" />
      <path d={light} stroke="#8D99A7" strokeWidth={0.6} opacity={rotor.near ? 0.8 : 0.4} />
    </>
  )
}

const JP = "'Noto Sans JP', 'Yu Gothic', 'Meiryo', sans-serif"
/** Fuselagem: o ventre com o trem de pouso e a câmera, a carapaça com a tampa da bateria e a faixa de risco. */
function Fuselage({ dead = false }: { dead?: boolean }) {
  return (
    <g strokeLinejoin="round">
      <g fill="none" stroke={DARK} strokeWidth={1.7} strokeLinecap="round">
        <path d="M-7 4L-12 17M7 4L12 17M-18 17.4H-7.4M7.4 17.4H18" /><path d="M-17.4 17H-8M8 17H17.4" stroke={LIT} strokeWidth={0.5} />
      </g>
      {/* A câmera no berço, de costas para nós: só a borda da lente vermelha. */}
      <path d="M-4.6 4H4.6L3.6 8.4H-3.6Z" fill={DARK} stroke={EDGE} strokeWidth={0.7} />
      <circle cx={-0.8} cy={11.4} r={5} fill={SHELL} stroke={EDGE} strokeWidth={0.8} />
      <path d="M-4.8 8.6A5 5 0 0 0 -5.2 13.8Q-7 11.2 -4.8 8.6Z" fill={dead ? '#3A1414' : '#FF3B30'} stroke={EDGE} strokeWidth={0.5} />
      <path d="M-2.2 7.4A4.4 4.4 0 0 1 3 9.4M.4 6.6V16.2" fill="none" stroke={LIT} strokeWidth={0.6} />
      <path d="M-13.6 -1.4L-15 1.8L-10.6 5.4H10.6L15 1.8L13.6 -1.4Z" fill={DARK} stroke={EDGE} strokeWidth={0.9} />
      <path d="M-15.6 -.6L-12 -6.6L-7 -10.4H7L12 -6.6L15.6 -.6L10.4 2.4H-10.4Z" fill="url(#drone-shell)" stroke={EDGE} strokeWidth={1} />
      <path d="M-12 -6.6L-8.6 -4.8H8.6L12 -6.6M-8.6 -4.8L-10.4 2.4M8.6 -4.8L10.4 2.4" fill="none" stroke={EDGE} strokeWidth={0.6} />
      <path d="M-11.8 -6.8L-7 -10H7L11.8 -6.8" fill="none" stroke="#B9C4D0" strokeWidth={0.7} />
      <path d="M-8.6 -4.4H8.6" stroke="#7E8A97" strokeWidth={0.5} />
      {/* Faixa zebrada, a palavra e as grelhas do arrefecimento */}
      <path d="M-9.2 -2.4H9.2L9.9 .6H-9.9Z" fill={AMBER} /><path d={samples(6).slice(0, -1).map((u) => `M${num(-8.8 + u * 18)} .6L${num(-7.4 + u * 18)} -2.4H${num(-5.8 + u * 18)}L${num(-7.2 + u * 18)} .6Z`).join('')} fill="#14171A" />
      <text y={-5.7} textAnchor="middle" fontSize={3.6} fontWeight={700} letterSpacing={0.4} fill="#E6ECF2" fontFamily={JP}>警備</text>
      <path d="M-13.2 -2.2L-11 -5.6M-14 -.8L-11.4 -4.6M13.2 -2.2L11 -5.6M14 -.8L11.4 -4.6" stroke={EDGE} strokeWidth={0.6} />
      <path d="M3.4 -10.2L4.6 -16.4M-3.4 -10.2L-4.4 -14.4" stroke={DARK} strokeWidth={0.8} strokeLinecap="round" /><circle cx={4.6} cy={-16.6} r={0.8} fill={LIT} />
    </g>
  )
}

/** Luzes de navegação nas pontas: verde à direita, vermelha à esquerda, e o estrobo na traseira. */
function Lamps() {
  return (
    <>
      {([[-49, 4.6, '#FF3B30'], [49, 4.6, '#3AFF8A']] as const).map(([x, y, fill]) => <g key={x}><circle cx={x} cy={y} r={4.4} fill={fill} opacity={0.22} /><circle cx={x} cy={y} r={1.3} fill={fill} /></g>)}
      <g opacity={0}><animate attributeName="opacity" values="0;1;0;1;0;0" keyTimes="0;0.03;0.08;0.13;0.2;1" dur="1.2s" repeatCount="indefinite" /><circle cy={3.4} r={8} fill="url(#keihin-glint)" /><circle cy={3.4} r={1.1} fill="#FFFFFF" /></g>
    </>
  )
}

const SCRAPS = Array.from({ length: 12 }, (_, k) => ({ deg: k * 30 + noise(k + 5100) * 24, far: 50 + noise(k + 5110) * 70, size: 1 + noise(k + 5120) * 1.8, hot: k % 3 > 0 }))
const TRAIL = samples(9).slice(1)
function Drone({ at, to, armed }: { at: number; to: Pt; armed: boolean }) {
  const loop = loopOf(LASER_LOOP, at - HIT)
  const [x, y] = to
  const last = LASER_LOOP - 0.01
  const boom = HIT + DRONE_BOOM
  const crash = HIT + DRONE_CRASH
  const spot = (dx: number, dy: number) => pt([x + dx, y + dy])
  const away: Pt = [790, -40]
  // Entra perto da câmera e se afasta dela; com a carga na boca do dragão, recua.
  const flight: [number, string][] = [[2, spot(70, 14)], [4, spot(-16, 8)], [5.6, spot(-22, 2)], [7.7, spot(-15, 11)], ...(armed ? [[8.5, spot(-4, -3)], [HIT, spot(0, 0)], [last, spot(0, 0)]] : [[12, spot(-20, 3)], [16, spot(-14, 10)], [GONE, pt(away)], [last, pt(away)]]) as [number, string][]]
  const bank: [number, string][] = [[0.4, '-15'], [3.2, '-9'], [4.4, '8'], [5.4, '0'], [6.6, '-3'], [7.8, '0'], ...(armed ? [[8.4, '17'], [HIT, '11'], [last, '11']] : [[12, '-3'], [16, '0'], [17.4, '15'], [GONE, '15']]) as [number, string][]]
  const seen = armed ? boom : GONE
  return (
    <g>
      <g opacity={0}>
        <animate attributeName="opacity" {...loop('0', [[0.01, '1'], [seen, '1'], [seen + 0.02, '0']])} />
        <g>
          <animateTransform attributeName="transform" type="translate" {...loop(pt([800, y + 96]), flight, true)} />
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0;1.6 -2.4;-1 1.4;0 0" dur="2.6s" repeatCount="indefinite" />
            <g>
              <animateTransform attributeName="transform" type="scale" {...loop('2.3', [[4, '1.35'], [last, '1.35']], true)} />
              <g>
                <animateTransform attributeName="transform" type="rotate" {...loop('0', bank, true)} />
                {/* Leitor vermelho varrendo o flanco do dragão */}
                <g opacity={0}>
                  <animate attributeName="opacity" {...loop('0', [[4.4, '0'], [4.7, '1'], [armed ? 7.6 : 16, '1'], [armed ? 7.8 : 16.3, '0']])} />
                  <g><animateTransform attributeName="transform" type="rotate" values="-9 -5 11;11 -5 11;-9 -5 11" dur="2.3s" repeatCount="indefinite" /><path d="M-5 11L-190 -30V26Z" fill="url(#drone-scan)" /><path d="M-5 11L-190 -30M-5 11L-190 26" stroke="#FF5A4A" strokeWidth={0.5} opacity={0.45} /></g>
                </g>
                {ROTORS.filter(({ near }) => !near).map((rotor, k) => <g key={k}><Arm rotor={rotor} /><g transform={`translate(${pt(rotor.c)})`}><Rotor rotor={rotor} /></g></g>)}
                <Fuselage />
                {ROTORS.filter(({ near }) => near).map((rotor, k) => <g key={k}><Arm rotor={rotor} /><g transform={`translate(${pt(rotor.c)})`}><Rotor rotor={rotor} /></g></g>)}
                <Lamps />
                {/* A luz da carga na boca do dragão batendo nele */}
                {armed && <g fill="none" stroke="#7FD6FF" strokeWidth={1.3} strokeLinecap="round" opacity={0}><animate attributeName="opacity" {...loop('0', [[7.8, '0'], [8.9, '1'], [HIT, '1']])} /><path d="M-15.6 -.6L-12 -6.6L-7 -10.4M-37 -11.5A12 3.7 0 0 1 -28 -15M-49.4 3.4A15.4 5.2 0 0 1 -38 -1.6" /></g>}
              </g>
            </g>
          </g>
        </g>
      </g>
      {armed && (
        <>
          {/* O fogo da queda, tufo a tufo por onde o destroço já passou */}
          {TRAIL.map((u, k) => {
            const born = boom + u * (DRONE_CRASH - DRONE_BOOM)
            const p: Pt = [x + 26 * u, y + (FLOOR - y) * u * u]
            return (
              <g key={k} transform={`translate(${pt(p)})`} opacity={0}>
                <animate attributeName="opacity" {...loop('0', [[born - 0.01, '0'], [born + 0.08, '0.85'], [born + 1, '0.5'], [born + 3.4, '0']])} />
                <g><animateTransform attributeName="transform" type="translate" {...loop('0 0', [[born, '0 0'], [born + 3.4, `${num(14 + noise(k + 5140) * 12)} -34`]])} /><g transform="scale(.3)"><animateTransform attributeName="transform" type="scale" {...loop('.3', [[born, '.3'], [born + 3.4, `${num(1.4 + noise(k + 5150) * 0.7)}`]])} /><circle r={17} fill="url(#drone-smoke)" /></g></g>
              </g>
            )
          })}
          <g opacity={0}>
            <animate attributeName="opacity" {...loop('0', [[boom - 0.01, '0'], [boom, '1'], [crash + 0.1, '1'], [crash + 0.12, '0']])} />
            <animateMotion path={`M${pt(to)}Q${pt([x + 13, y])} ${pt([x + 26, FLOOR])}`} keyPoints="0;0;1;1" keyTimes={`0;${(boom / LASER_LOOP).toFixed(5)};${(crash / LASER_LOOP).toFixed(5)};1`} calcMode="linear" dur={`${LASER_LOOP}s`} begin={`${at - HIT}s`} repeatCount="indefinite" />
            <g>
              <animateTransform attributeName="transform" type="rotate" {...loop('11', [[boom, '11'], [crash, '-250']])} />
              <Fuselage dead />
              <Arm rotor={ROTORS[3]} />
              <Flame x={-4} y={-8} size={1.7} seed={5160} /><Flame x={6} y={-6} size={1.2} seed={5161} /><Flame x={0} y={-3} size={1} seed={5162} fill="#FF6A1A" />
            </g>
          </g>
          {/* Os rotores que se soltam, ainda girando */}
          {ROTORS.map((rotor, k) => {
            const [side, end] = [Math.sign(rotor.c[0]), 1.3 + k * 0.22]
            const reach: Pt = [side * (60 + noise(k + 5170) * 60), FLOOR - y - rotor.c[1]]
            return (
              <g key={k} opacity={0}>
                <animate attributeName="opacity" {...loop('0', [[boom - 0.01, '0'], [boom, '1'], [boom + end, '1'], [boom + end + 0.02, '0']])} />
                <animateMotion path={`M${pt(add(to, rotor.c))}q${pt([reach[0] * 0.5, -50 - noise(k + 5180) * 50])} ${pt(reach)}`} keyPoints="0;0;1;1" keyTimes={`0;${(boom / LASER_LOOP).toFixed(5)};${((boom + end) / LASER_LOOP).toFixed(5)};1`} calcMode="linear" dur={`${LASER_LOOP}s`} begin={`${at - HIT}s`} repeatCount="indefinite" />
                <g><animateTransform attributeName="transform" type="rotate" {...loop('0', [[boom, '0'], [boom + end, `${side * (280 + k * 90)}`]])} /><Rotor rotor={rotor} dead /><Flame x={-side * 4} y={1} size={0.6} seed={5190 + k} /></g>
              </g>
            )
          })}
          <Blast loop={loop} at={boom} p={to} size={2.7} seed={5200} hold={0.9} />
          <g transform={`translate(${pt(to)})`}>
            {SCRAPS.map(({ deg, far, size, hot }, k) => (
              <path key={k} d={`M${num(-size * 1.6)} ${num(-size)}L${num(size * 1.8)} ${num(-size * 0.5)}L${num(size)} ${num(size)}Z`} fill={hot ? '#FFC060' : '#2A313B'} opacity={0}>
                <animate attributeName="opacity" {...loop('0', glow(boom, 1, 0.7, 0.7))} />
                <animateTransform attributeName="transform" type="translate" {...loop('0 0', [[boom, '0 0'], [boom + 0.35, pt(polar(far * 0.6, deg))], [boom + 1.4, pt(add(polar(far, deg), [0, 74]))]])} />
              </path>
            ))}
          </g>
          {/* O tombo, fora do quadro: só o clarão que sobe dele */}
          <ellipse cx={x + 26} cy={334} rx={90} ry={40} fill="url(#keihin-fireball)" opacity={0}><animate attributeName="opacity" {...loop('0', glow(crash, 0.8, 0.12, 1.4))} /></ellipse>
        </>
      )}
    </g>
  )
}

/** Tudo o que se passa na frente do dragão. Um drone só existe enquanto voa: parado, as animações dele custariam quadros à toa. */
export function Drones({ armed }: { armed: boolean }) {
  const root = useRef<SVGSVGElement>(null)
  const [flying, setFlying] = useState<number>()
  useEffect(() => {
    const id = setInterval(() => {
      const now = (root.current?.getCurrentTime() ?? 0) % LASER_LOOP
      setFlying(DRONES.find(([at]) => now > at - HIT - 1 && now < at - HIT + GONE)?.[0])
    }, 300)
    return () => clearInterval(id)
  }, [])
  return (
    <svg ref={root} overflow="hidden">
      <defs>
        <linearGradient id="drone-shell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5E6977" /><stop offset=".45" stopColor="#3A434F" /><stop offset="1" stopColor="#1C2129" /></linearGradient>
        <linearGradient id="drone-scan" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#FF4A3A" stopOpacity={0.5} /><stop offset="1" stopColor="#FF2A20" stopOpacity={0.05} /></linearGradient>
        <radialGradient id="drone-smoke"><stop offset="0" stopColor="#1C191C" stopOpacity={0.85} /><stop offset=".55" stopColor="#2C2628" stopOpacity={0.5} /><stop offset="1" stopColor="#3A3234" stopOpacity={0} /></radialGradient>
      </defs>
      <g clipPath="url(#keihin-frame)">
        {!STILL && DRONES.filter(([at]) => at === flying).map(([at, to]) => <Drone key={at} at={at} to={to} armed={armed} />)}
        {armed && !STILL && <Impacts near />}
      </g>
    </svg>
  )
}
