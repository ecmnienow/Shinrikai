import type { CSSProperties } from 'react'
import { pt, samples, useDef, type Pt } from '../../battle/art'
import { MOTH, MOTH_BODY } from './Lure'
import { Morph } from './Morph'

/*
 * Hitodama: a alma que sai do corpo na derrota. É uma chama azulada e fria que ainda guarda a gata: as duas orelhas no
 * alto, os olhos fechados em paz e, em vez de uma cauda de fogo, duas, que ficam para trás na subida.
 */
const FRAMES = 8
const TIME = 1.8
const wave = (u: number, k: number) => Math.sin(2 * Math.PI * (u + k))
// As caudas pendem da chama e ondulam em contratempo; a ponta anda mais que a raiz.
const flameTail = (side: number, u: number, width: number) => {
  const p = (t: number, off: number): Pt => {
    const x = side * (3.4 + 9 * t - 5 * t * t) + 6 * t * t * wave(u, side * 0.2 - t * 0.7)
    return [x + off * width * (1 - t) ** 0.7, 3 + 34 * t]
  }
  const ts = samples(8)
  return `M${ts.map((t) => pt(p(t, -1))).join('L')}L${[...ts].reverse().map((t) => pt(p(t, 1))).join('L')}Z`
}
const head = (u: number, k: number) => {
  const [a, b] = [wave(u, 0) * 0.7, wave(u, 0.35) * 0.7]
  const q = (x: number, y: number) => pt([x * k, (y + 4) * k - 4])
  return `M${q(0, 10)}C${q(-8 - a, 10)} ${q(-12, 4)} ${q(-11.4, -3)}C${q(-11.2, -8)} ${q(-11 + a, -13)} ${q(-9.6 + a, -18 - b)}C${q(-7 + a, -15.4)} ${q(-5, -13)} ${q(-3.4, -11.4)}Q${q(0, -12.4)} ${q(3.4, -11.4)}C${q(5, -13)} ${q(7 + b, -15.4)} ${q(9.6 + b, -18 + a)}C${q(11 + b, -13)} ${q(11.2, -8)} ${q(11.4, -3)}C${q(12, 4)} ${q(8 + b, 10)} ${q(0, 10)}Z`
}
const film = (draw: (u: number) => string) => samples(FRAMES).map(draw)
const TAILS = [-1, 1].map((side) => film((u) => flameTail(side, u, 4.6)))
const CORES = [-1, 1].map((side) => film((u) => flameTail(side, u + 0.04, 1.9)))
const [OUTER, INNER, CORE] = [1, 0.76, 0.48].map((k) => film((u) => head(u, k)))
const SPARKS = [[-6, 6], [5, 10], [-2, 16], [7, 3], [-9, 1], [1, 20]]

/** drift é quanto a alma nasce deslocada, para sair de onde o corpo caiu. */
export function Soul({ drift }: { drift: string }) {
  const def = useDef()
  const from = { '--x': drift } as CSSProperties
  return (
    <>
      <radialGradient id={def.id('soul-halo')}>
        <stop offset="0" stopColor="#D8F6FF" stopOpacity={0.6} />
        <stop offset=".4" stopColor="#7AC4F0" stopOpacity={0.26} />
        <stop offset="1" stopColor="#4A8AC8" stopOpacity={0} />
      </radialGradient>
      <ellipse className="neko-soul-light" cx="340" cy="270" rx="70" ry="26" fill={def.url('soul-halo')} style={from} />
      <g className="neko-soul" style={from}>
        <g transform="translate(340 250)">
          <circle cy="-6" r="36" fill={def.url('soul-halo')} />
          <g className="neko-soul-tongue">
            {TAILS.map((frames, i) => <Morph key={i} frames={frames} dur={TIME} fill="#5AAEE4" opacity={0.6} />)}
            {CORES.map((frames, i) => <Morph key={i} frames={frames} dur={TIME} fill="#E4F8FF" opacity={0.8} />)}
          </g>
          <Morph frames={OUTER} dur={TIME} fill="#4E9EDC" opacity={0.65} />
          <Morph frames={INNER} dur={TIME} fill="#A4DCF8" opacity={0.8} />
          <Morph frames={CORE} dur={TIME} fill="#FFFFFF" opacity={0.85} />
          <path d="M-7 -2.6Q-4.6 -.4 -2.4 -2.6M2.4 -2.6Q4.6 -.4 7 -2.6M-1.6 1.6Q-.8 2.6 0 1.6Q.8 2.6 1.6 1.6" fill="none" stroke="#2A6AA0" strokeWidth={0.9} strokeLinecap="round" />
          {/* A mariposa do andon vem atrás da luz da alma e gira em volta dela. */}
          <g>
            <animateTransform attributeName="transform" type="rotate" values="0 0 -8;-360 0 -8" dur="2.8s" repeatCount="indefinite" />
            <g transform="translate(20 -8) scale(.55)">
              <path d={MOTH} fill="#D8C8A8" opacity={0.9} />
              <path d={MOTH_BODY} fill="none" stroke="#8A7A5A" strokeWidth={0.7} strokeLinecap="round" />
            </g>
          </g>
          {SPARKS.map(([x, y], i) => <circle key={i} className="neko-spark" cx={x} cy={y} r={1.1 - i * 0.1} fill="#DDF6FF" style={{ '--i': i } as CSSProperties} />)}
        </g>
      </g>
    </>
  )
}
