import type { CSSProperties } from 'react'
import { noise, num, pt, samples, useDef, type Pt } from '../../battle/art'
import { MOON_SHADOW, type Garden } from './layout'

// Ponto da curva quadrática a-b-c no parâmetro t.
const quad = (a: Pt, b: Pt, c: Pt, t: number): Pt => [
  (1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0],
  (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1],
]

// Susuki (x, y, escala): touceiras de eulália com as folhas compridas e as panículas prateadas do outono.
const SUSUKI = [[612, 300, 1], [650, 304, 1.2], [20, 306, 0.9], [580, 306, 0.7]] as const
const BLADE_LEAN = [-38, -26, -16, -6, 4, 14, 24, 34, 44]
// Folha: lâmina estreita que afina até a ponta e verga com o peso; a nervura clara corre pelo meio.
const bladeOf = (x: number, y: number, n: number, k: number) => {
  const a = BLADE_LEAN[n] * k
  const h = (30 + noise(n + x) * 16) * k
  const tip: Pt = [x + a * (1.1 + noise(n + x + 9) * 0.3), y - h + Math.abs(a) * 0.25]
  const mid: Pt = [x + a * 0.3, y - h * 0.75]
  return { tip, mid, w: 1.4 * k }
}
const susukiBlades = (x: number, y: number, k: number) => BLADE_LEAN.map((_, n) => {
  const { tip, mid, w } = bladeOf(x, y, n, k)
  return `M${num(x - w)} ${y}Q${num(mid[0] - w)} ${num(mid[1])} ${pt(tip)}Q${num(mid[0] + w * 0.4)} ${num(mid[1] + 1.5)} ${num(x + w)} ${y}Z`
}).join('')
const susukiRibs = (x: number, y: number, k: number) => BLADE_LEAN.map((_, n) => {
  const { tip, mid } = bladeOf(x, y, n, k)
  return `M${x} ${y}Q${num(mid[0] - 0.3)} ${num(mid[1])} ${pt(tip)}`
}).join('')
// Panícula: o colmo sobe até a base, onde a espiga se abre em fios sedosos que pendem para fora; o luar acende a borda
// de cima e da esquerda.
const PLUME_LEAN = [-14, -2, 10, 20]
const plumeCurve = (x: number, y: number, k: number, n: number): [Pt, Pt, Pt] => {
  const a = PLUME_LEAN[n]
  return [[x + a * 0.5 * k, y - 32 * k], [x + a * k, y - 50 * k], [x + (a + 12) * k, y - (52 + n * 4) * k]]
}
const plumeStems = (x: number, y: number, k: number) => PLUME_LEAN.map((_, n) => `M${x} ${y}L${pt(plumeCurve(x, y, k, n)[0])}`).join('')
const plumeBodies = (x: number, y: number, k: number) => PLUME_LEAN.map((_, n) => {
  const [a, b, c] = plumeCurve(x, y, k, n)
  return `M${pt(a)}Q${pt(b)} ${pt(c)}`
}).join('')
const plumeHairs = (x: number, y: number, k: number) => PLUME_LEAN.flatMap((_, n) => {
  const [a, b, c] = plumeCurve(x, y, k, n)
  return samples(9).slice(2).map((t, i) => {
    const p = quad(a, b, c, t)
    const side = i % 2 ? 1 : -1
    return `M${pt(p)}q${num((2 + side) * k)} ${num(1.5 * k)} ${num((3.5 + t * 2) * k)} ${num((3 + side * 1.5 + t * 2) * k)}`
  })
}).join('')

// Hagi (x, y, lado): o trevo-de-arbusto vergando dos cantos da frente (à esquerda, por cima do regato), de folhas em
// trio e cachos de florzinhas magenta.
const HAGI: [number, number, number][] = [[6, 332, 1], [672, 332, -1]]
const hagiStem = (x: number, y: number, side: number, n: number): [Pt, Pt, Pt] => {
  const h = 34 + noise(n + x) * 22
  const reach = (14 + n * 7) * side
  return [[x, y], [x + reach * 0.2, y - h * 1.3], [x + reach, y - h + n * 3]]
}
const HAGI_STEMS = HAGI.map(([x, y, side]) => samples(5).map((_, n) => {
  const [a, b, c] = hagiStem(x, y, side, n)
  return `M${pt(a)}Q${pt(b)} ${pt(c)}`
}).join(''))
const hagiAlong = (x: number, y: number, side: number, from: number, to: number, count: number) => samples(5).flatMap((_, n) => {
  const [a, b, c] = hagiStem(x, y, side, n)
  return samples(count).map((t) => ({ p: quad(a, b, c, from + t * (to - from)), n, t }))
})
// Folíolo: elipse miúda girada; três por nó.
const leaflet = ([cx, cy]: Pt, deg: number, r: number) => {
  const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]
  const tip: Pt = [cx + c * r * 2, cy + s * r * 2]
  return `M${pt([cx, cy])}Q${num(cx + c * r - s * r * 0.7)} ${num(cy + s * r + c * r * 0.7)} ${pt(tip)}Q${num(cx + c * r + s * r * 0.7)} ${num(cy + s * r - c * r * 0.7)} ${pt([cx, cy])}Z`
}
const HAGI_LEAVES = HAGI.map(([x, y, side]) => hagiAlong(x, y, side, 0.25, 0.85, 5).map(({ p, n, t }) => {
  const base = (side > 0 ? -60 : -120) + noise(n * 9 + t * 7 + x) * 60
  return [base - 50, base, base + 50].map((d) => leaflet(p, d, 1.5)).join('')
}).join(''))
const HAGI_FLOWERS = HAGI.map(([x, y, side]) => hagiAlong(x, y, side, 0.7, 1, 4).map(({ p, n, t }) => {
  const [cx, cy] = [p[0] + (noise(n + t * 13 + x) - 0.5) * 3, p[1] + 1.5]
  return `M${num(cx - 1.4)} ${num(cy)}a1.4 1.1 0 1 0 2.8 0a1.4 1.1 0 1 0 -2.8 0Z`
}).join(''))

// Kikyō, na margem do regato: três hastes com a estrela violeta de cinco pétalas aberta e o botão inchado como um balão.
const KIKYO: [number, number, number][] = [[198, 313, 26], [206, 314, 20], [190, 315, 16]]
const star = ([cx, cy]: Pt, r: number, tilt: number) => Array.from({ length: 10 }, (_, i) => {
  const a = ((i * 36 - 90 + tilt) * Math.PI) / 180
  const k = i % 2 ? r * 0.45 : r
  return `${i ? 'L' : 'M'}${num(cx + Math.cos(a) * k)} ${num(cy + Math.sin(a) * k * 0.8)}`
}).join('') + 'Z'

// Ominaeshi: hastes altas e finas com a umbela chata de flores amarelas miúdas, à frente do assoalho.
const OMINAESHI: [number, number, number][] = [[548, 318, 52], [556, 320, 44], [540, 322, 38], [664, 300, 40]]
const umbel = (x: number, top: number) => samples(10).map((u, i) => {
  const cx = x - 6 + u * 12
  const cy = top + Math.abs(u - 0.5) * 3 + (noise(i + x) - 0.5) * 1.6
  return `M${num(cx - 0.9)} ${num(cy)}a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0 -1.8 0Z`
}).join('')

// Folha de bordo (iroha-momiji) de sete lóbulos, a do meio mais longa; caída, achata na perspectiva do chão.
const LOBES = [-225, -180, -135, -90, -45, 0, 45]
const LOBE_LEN = [0.55, 0.8, 0.95, 1, 0.95, 0.8, 0.55]
const momiji = ([cx, cy]: Pt, r: number, rot: number, squash: number) => {
  const at = (deg: number, len: number) => {
    const a = ((deg + rot) * Math.PI) / 180
    return `${num(cx + Math.cos(a) * len)} ${num(cy + Math.sin(a) * len * squash)}`
  }
  return LOBES.map((d, i) => `${i ? 'L' : 'M'}${at(d - 18, r * 0.32)}L${at(d, r * LOBE_LEN[i])}`).join('') + `L${at(63, r * 0.32)}L${at(90, r * 0.2)}Z`
}
const MOMIJI = momiji([0, 0], 5.5, 0, 1)
const LEAVES = samples(8).map((u, k) => [num(400 + u * 300), num(30 + noise(k + 500) * 160), num(-noise(k + 510) * 7)])
// Folhas caídas na areia, fora da área da Tamamo, mais na frente e nos cantos; três tons, do carmim ao seco.
const FALLEN = Array.from({ length: 26 }, (_, k): [Pt, number, number] => {
  const x = noise(k + 700) * 680
  const near = x > 236 && x < 504
  return [[x, near ? 304 + noise(k + 710) * 22 : 270 + noise(k + 710) * 56], 3 + noise(k + 720) * 2.5, noise(k + 730) * 360]
})
const FALLEN_TONES = ['#A8321F', '#C8602A', '#7A3A24']
const fallenOf = (tone: number) => FALLEN.filter((_, k) => k % 3 === tone).map(([p, r, rot]) => momiji(p, r, rot, 0.45)).join('')
const FALLEN_SHADOW = FALLEN.map(([[x, y], r, rot]) => momiji([x + 0.8, y + 0.6], r, rot, 0.45)).join('')

// Gohei: o papel dobrado em zigue-zague do altar.
const GOHEI = 'M0 0L-7 5L0 9L-7 14L0 18L-7 23M0 0L7 5L0 9L7 14L0 18L7 23'
// Sakaki: ramo de folhas lustrosas e ovais nos vasos dos dois lados do altar.
const sakaki = (x: number, y: number, side: number) => [[-2, 0], [2, -4], [-3, -8], [3, -12], [-1, -16], [1, -19]].map(([dx, dy], i) => {
  const deg = (i % 2 ? -40 : -140) + side * 10
  return leaflet([x + dx * 0.4, y + dy], deg, 2.6)
}).join('')
// Imidake: os quatro bambus verdes da área purificada, com a shimenawa e os shide em volta do altar.
const IMIDAKE = [[100, 302, 54], [160, 302, 54], [108, 284, 40], [152, 284, 40]] as const
const SHIDE = [114, 130, 146].map((x) => `M${x} 262l-2.4 3l2.4 2.6l-2.4 3l2.4 2.6`)

// Flechas dos caçadores de Nasu: haste de bambu com os nós, penas brancas com as faixas pretas do gavião (takanoha)
// presas por amarras, o entalhe preto na ponta de trás e a ponta enterrada.
const ARROWS: [number, number, number][] = [[226, 300, -62], [512, 298, -118], [592, 168, -150], [148, 302, -70], [470, 196, -135], [610, 300, -100]]
const ARROW_LEN = 36
const FEATHER = 'M23 -0.6L26 -4.4Q30 -5 34 -4.6L32.6 -0.6Z'
const FEATHER_BARS = 'M26.6 -4.6L26.2 -0.6M29 -4.9L28.6 -0.6M31.4 -4.8L31 -0.6'
// Sombra no chão de uma flecha cravada em (x, y) com o ângulo a: o rabo, à altura h, cai para o lado do luar.
const arrowShadow = (x: number, y: number, a: number) => {
  const [dx, dy] = [Math.cos((a * Math.PI) / 180) * ARROW_LEN, Math.sin((a * Math.PI) / 180) * ARROW_LEN]
  return `M${x} ${y}L${num(x + dx - dy * MOON_SHADOW[0])} ${num(y - dy * MOON_SHADOW[1])}`
}

/** Primeiro plano: as ervas de outono, as folhas caídas e ao vento, o altar de Abe no Yasunari (≤50%) e as flechas (≤25%). */
export function Front({ g }: { g: Garden }) {
  const def = useDef()
  const { s, f, wind, exposed } = g
  const sway = (deg: number) => ({ '--sway': wind ? `${deg * 3}deg` : `${deg}deg` }) as CSSProperties
  return (
    <g>
      <defs>
        <linearGradient id={def.id('front-plume')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FAF4E6" />
          <stop offset=".6" stopColor="#D8CCB2" />
          <stop offset="1" stopColor="#A89A86" />
        </linearGradient>
        <linearGradient id={def.id('front-blade')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#3E4A34" />
          <stop offset=".6" stopColor="#6E7A58" />
          <stop offset="1" stopColor="#A49A6C" />
        </linearGradient>
        <radialGradient id={def.id('front-kikyo')} cy=".4">
          <stop offset="0" stopColor="#E6E0F6" />
          <stop offset=".35" stopColor="#8E7ED2" />
          <stop offset="1" stopColor="#4E3E94" />
        </radialGradient>
        <linearGradient id={def.id('front-heishi')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".5" stopColor="#E4E2DA" />
          <stop offset="1" stopColor="#9C9A94" />
        </linearGradient>
      </defs>

      {/* Folhas de bordo caídas, com a sombra miúda que as descola da areia. */}
      <path d={FALLEN_SHADOW} fill="#2A2C3C" opacity={0.25} />
      {FALLEN_TONES.map((c, k) => <path key={c} d={fallenOf(k)} fill={c} opacity={0.9} />)}

      {SUSUKI.map(([x, y, k]) => (
        <g key={x} className="garden-susuki" style={{ transformOrigin: `${x}px ${y}px`, ...sway(2) }}>
          <ellipse cx={x + 5 * k} cy={y + 1} rx={16 * k} ry={2.4 * k} fill="#2A2C3C" opacity={0.3} />
          <path d={susukiBlades(x, y, k)} fill={def.url('front-blade')} />
          <path d={susukiRibs(x, y, k)} fill="none" stroke="#C8CCA4" strokeWidth={0.35} opacity={0.6} />
          <path d={plumeStems(x, y, k)} fill="none" stroke="#7A7A5E" strokeWidth={0.7} />
          <path d={plumeBodies(x, y, k)} fill="none" stroke="#9C8E78" strokeWidth={3.6 * k} strokeLinecap="round" opacity={0.45} />
          <path d={plumeBodies(x, y, k)} fill="none" stroke={def.url('front-plume')} strokeWidth={2.2 * k} strokeLinecap="round" />
          <path d={plumeHairs(x, y, k)} fill="none" stroke="#EFE6D2" strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
          <path d={plumeBodies(x, y, k)} fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" opacity={0.55} transform="translate(-0.7 -0.7)" />
        </g>
      ))}

      {HAGI.map(([x, y], k) => (
        <g key={x} className="garden-susuki" style={{ transformOrigin: `${x}px ${y}px`, ...sway(1.5) }}>
          <path d={HAGI_STEMS[k]} fill="none" stroke="#4A3A2C" strokeWidth={0.8} />
          <path d={HAGI_LEAVES[k]} fill="#34482E" />
          <path d={HAGI_LEAVES[k]} fill="#7E9A6A" opacity={0.35} transform="translate(-0.4 -0.5)" />
          <path d={HAGI_FLOWERS[k]} fill="#A63C74" />
          <path d={HAGI_FLOWERS[k]} fill="#E8A2C8" opacity={0.6} transform="translate(-0.4 -0.4) scale(1)" />
        </g>
      ))}

      {KIKYO.map(([x, y, h], k) => (
        <g key={x} className="garden-susuki" style={{ transformOrigin: `${x}px ${y}px`, ...sway(1.2) }}>
          <path d={`M${x} ${y}Q${x - 2} ${y - h * 0.5} ${x + k - 1} ${y - h}`} fill="none" stroke="#3E5034" strokeWidth={0.8} />
          <path d={[0.3, 0.55, 0.75].map((t, i) => leaflet([x - 1, y - h * t], i % 2 ? -30 : -150, 2.2)).join('')} fill="#3A4E32" />
          {k < 2 ? (
            <g>
              <path d={star([x + k - 1, y - h - 3], 5 - k, k * 20)} fill={def.url('front-kikyo')} stroke="#3A2E70" strokeWidth={0.3} />
              <path d={samples(4).map((u) => `M${num(x + k - 1)} ${y - h - 3}l${num(Math.cos((u * 288 - 90 + k * 20) * Math.PI / 180) * 3)} ${num(Math.sin((u * 288 - 90 + k * 20) * Math.PI / 180) * 2.4)}`).join('')} stroke="#2E2464" strokeWidth={0.25} opacity={0.6} />
              <circle cx={x + k - 1} cy={y - h - 3} r="0.8" fill="#F4F0E0" />
            </g>
          ) : (
            <path d={`M${x + 1} ${y - h}C${x - 3} ${y - h - 2} ${x - 2} ${y - h - 7} ${x + 1} ${y - h - 8}C${x + 4} ${y - h - 7} ${x + 5} ${y - h - 2} ${x + 1} ${y - h}Z`} fill={def.url('front-kikyo')} />
          )}
        </g>
      ))}

      {OMINAESHI.map(([x, y, h]) => (
        <g key={x} className="garden-susuki" style={{ transformOrigin: `${x}px ${y}px`, ...sway(2.4) }}>
          <path d={`M${x} ${y}Q${x + 2} ${y - h * 0.6} ${x} ${y - h}M${x} ${y - h}l-5 2M${x} ${y - h}l5 2M${x} ${y - h}l-2 2.6M${x} ${y - h}l2 2.6`} fill="none" stroke="#5A6A3C" strokeWidth={0.6} />
          <path d={[0.2, 0.4].map((t, i) => leaflet([x, y - h * t], i ? -25 : -155, 3)).join('')} fill="#3E5232" />
          <path d={umbel(x, y - h + 1.5)} fill="#C8A62A" />
          <path d={umbel(x, y - h + 1)} fill="#F2D864" opacity={0.75} />
        </g>
      ))}

      {wind && LEAVES.map(([x, y, delay], k) => (
        <g key={k} transform={`translate(${x} ${y})`}>
          <path className="garden-leaf" d={MOMIJI} fill={k % 3 ? '#C8402A' : '#E28A2A'} style={{ animationDelay: `${delay}s` }} />
        </g>
      ))}

      {exposed && (
        <g>
          {/* Altar do ritual de Abe no Yasunari, dentro da área purificada pelos imidake e pela shimenawa. */}
          <ellipse cx="134" cy="294" rx="34" ry="4" fill="#2A2C3C" opacity={0.3} />
          {IMIDAKE.map(([x, y, h], k) => (
            <g key={k} opacity={k > 1 ? 0.8 : 1}>
              <path d={`M${x} ${y}V${y - h}`} stroke="#4E6A3A" strokeWidth={k > 1 ? 1.6 : 2} />
              <path d={`M${x - 0.5} ${y}V${y - h}`} stroke="#9AB878" strokeWidth={0.5} opacity={0.6} />
              <path d={samples(3).slice(1).map((u) => `M${x - 1} ${num(y - h * u)}h2`).join('')} stroke="#2E4224" strokeWidth={0.6} />
              <path d={[-150, -110, -60, -20].map((d, i) => leaflet([x, y - h + i], d, 2.6)).join('')} fill="#3E5A34" />
            </g>
          ))}
          {/* Hassokuan: a mesa de oito pés de madeira crua. */}
          <rect x="110" y="270" width="40" height="4" fill="#C9B28A" />
          <path d="M110 270.4H150" stroke="#F0E2C2" strokeWidth={0.6} />
          <path d="M110 274H150" stroke="#8A7454" strokeWidth={0.8} />
          <path d="M113 274V292M116 274V291M144 274V291M147 274V292" stroke="#A8916A" strokeWidth={1.4} />
          <path d="M113 286H147" stroke="#8A7454" strokeWidth={1} />
          {/* Sanbō com o arroz e o sal, os dois heishi de saquê e os ramos de sakaki nos vasos. */}
          <path d="M117 270L118 266H126L127 270Z" fill="#B89C70" stroke="#8A7454" strokeWidth={0.3} />
          <path d="M116 266H128V264.6H116Z" fill="#D6C29A" />
          <path d="M118.5 264.6Q119 261.6 120.5 261.6Q122 261.6 122.4 264.6Z" fill="#F4F2EA" />
          <path d="M122.6 264.6Q123 262.4 124.2 262.4Q125.4 262.4 125.8 264.6Z" fill="#FFFFFF" />
          <path d="M119.2 263.4Q120 262 121.2 262.2" fill="none" stroke="#FFFFFF" strokeWidth={0.4} />
          {[135, 141].map((x) => (
            <g key={x}>
              <path d={`M${x - 2} 270C${x - 3.4} 267 ${x - 1.6} 265 ${x - 1} 262.6V261H${x + 1}V262.6C${x + 1.6} 265 ${x + 3.4} 267 ${x + 2} 270Z`} fill={def.url('front-heishi')} />
              <path d={`M${x - 1.3} 261.2H${x + 1.3}V260H${x - 1.3}Z`} fill="#C8243A" />
            </g>
          ))}
          {[[112, 1], [148, -1]].map(([x, side]) => (
            <g key={x}>
              <path d={`M${x - 2} 270L${x - 1.4} 265H${x + 1.4}L${x + 2} 270Z`} fill="#E9E2D0" stroke="#A89A80" strokeWidth={0.3} />
              <path d={`M${x} 265V250`} stroke="#4A3A2C" strokeWidth={0.5} />
              <path d={sakaki(x, 264, side)} fill="#2E4A2C" />
              <path d={sakaki(x, 264, side)} fill="#7E9E6E" opacity={0.35} transform="translate(-0.3 -0.4)" />
            </g>
          ))}
          {/* O gohei de pé sobre o bloco de madeira, com o papel dobrado. */}
          <path d="M127 270V267.6H133V270Z" fill="#B89C70" />
          <path d="M130 267.6V244" stroke="#C9B28A" strokeWidth={1.4} />
          <path d="M129.5 267.6V244" stroke="#F0E2C2" strokeWidth={0.4} />
          <path d={GOHEI} transform="translate(130 246)" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinejoin="bevel" />
          <path d={GOHEI} transform="translate(130.6 246.6)" fill="none" stroke="#9A9CB0" strokeWidth={0.6} strokeLinejoin="bevel" opacity={0.6} />
          {/* Os castiçais com as velas apagadas pelo vento, ainda fumegando. */}
          {[106, 154].map((x) => (
            <g key={x}>
              <path d={`M${x} 300V276M${x - 3} 300H${x + 3}M${x - 2.4} 276H${x + 2.4}`} stroke="#2A2422" strokeWidth={1} />
              <rect x={x - 1} y="268" width="2" height="8" fill="#ECE6D6" />
              <path d={`M${x} 268V266.6`} stroke="#1A1414" strokeWidth={0.5} />
              <circle className="garden-smoke" cx={x} cy="262" r="4" fill={def.url('garden-smoke')} style={{ animationDelay: `${x * -0.02}s` }} />
            </g>
          ))}
          {/* A shimenawa entre os imidake da frente, com os shide balançando. */}
          <path d="M100 258Q130 266 160 258" fill="none" stroke="#C9B27A" strokeWidth={1.8} />
          <path d="M100 258Q130 266 160 258" fill="none" stroke="#7A6A44" strokeWidth={0.5} strokeDasharray="1.4 1.4" />
          {SHIDE.map((d, k) => <path key={d} className="garden-shide" d={d} fill="none" stroke="#F4F1EA" strokeWidth={1.2} strokeLinejoin="bevel" style={{ animationDelay: `${-k * 0.7}s` }} />)}
        </g>
      )}

      {s === 3 && ARROWS.slice(0, Math.ceil(ARROWS.length * (1 - f * 4))).map(([x, y, a]) => (
        <g key={x}>
          {y > 280 && <path d={arrowShadow(x, y, a)} stroke="#2A2C3C" strokeWidth={1.4} strokeLinecap="round" opacity={0.28} />}
          {/* A areia levantada (ou as farpas da madeira) em volta da ponta cravada. */}
          {y > 280 ? <ellipse cx={x} cy={y + 0.6} rx="3.4" ry="1.2" fill="#C8CADA" opacity={0.7} /> : <path d={`M${x - 2} ${y}l-1.4 -1.6M${x + 2} ${y}l1.6 -1.2M${x} ${y + 1.6}l0.4 1.8`} stroke="#C8A878" strokeWidth={0.6} />}
          <g transform={`translate(${x} ${y}) rotate(${a})`}>
            <path d={`M0 0H${ARROW_LEN}`} stroke="#8C6C4C" strokeWidth={1.3} />
            <path d={`M0 -0.4H${ARROW_LEN}`} stroke="#C4A27A" strokeWidth={0.4} />
            <path d="M8 -0.8V0.8M16 -0.8V0.8" stroke="#5A4430" strokeWidth={0.6} />
            <path d="M22 -0.8V0.8M34.2 -0.8V0.8" stroke="#2A1A14" strokeWidth={1} />
            <path d={FEATHER} fill="#F4F1EA" stroke="#9A9488" strokeWidth={0.3} />
            <path d={FEATHER} fill="#DCD8CE" stroke="#9A9488" strokeWidth={0.3} transform="scale(1 -1)" />
            <path d={FEATHER_BARS} stroke="#1A1414" strokeWidth={0.9} />
            <path d={FEATHER_BARS} stroke="#1A1414" strokeWidth={0.9} transform="scale(1 -1)" />
            <path d={`M${ARROW_LEN} -1L${ARROW_LEN + 1.6} -1V1H${ARROW_LEN}`} fill="#1A1414" />
          </g>
        </g>
      ))}
    </g>
  )
}
