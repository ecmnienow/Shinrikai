import { add, blob, noise, num, polar, pt, samples, STILL, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { BARK, join, MOSS, pick, poly, SILK, SOIL, strip, tufts, type Joren } from './layout'
import { light, stone, thread } from './near'

/*
 * O rastro do lenhador da lenda, à beira do poço. Na isca ele acabou de sair: o toco com os fios dourados que ela passou da
 * perna dele para a madeira, o machado cravado, a lenha amarrada, o chapéu, a comida e o cachimbo ainda aceso. Quando ela
 * puxa, o toco vai para a água (.joren-drag) e a voz sai da névoa (.joren-voice); fica o buraco e o que caiu.
 */
const [X, TOP, FOOT] = [228, 263, 289]
const [RX, RY] = [12.4, 3.9]
const BARREL = `M${X - RX} ${TOP}C${X - RX - 0.6} ${TOP + 10} ${X - RX - 0.4} ${FOOT - 9} ${X - 17} ${FOOT - 2}C${X - 12} ${FOOT + 2} ${X - 8} ${FOOT - 1} ${X - 4} ${FOOT + 2}C${X} ${FOOT + 4} ${X + 5} ${FOOT - 0.4} ${X + 9} ${FOOT + 2.4}C${X + 13} ${FOOT + 3} ${X + 16} ${FOOT} ${X + 18} ${FOOT - 2}C${X + 13.4} ${FOOT - 9} ${X + RX + 0.6} ${TOP + 10} ${X + RX} ${TOP}Z`
const STUMP_ROOTS = join([
  strip([[X - 13, FOOT - 5], [X - 20, FOOT - 1], [X - 25, FOOT + 1], [X - 32, FOOT + 3]], 5, 0.8), strip([[X - 6, FOOT - 3], [X - 9, FOOT + 3], [X - 12, FOOT + 6], [X - 19, FOOT + 9]], 4.4, 0.7),
  strip([[X + 7, FOOT - 3], [X + 11, FOOT + 3], [X + 15, FOOT + 6], [X + 18, FOOT + 10]], 4.6, 0.7), strip([[X + 14, FOOT - 5], [X + 21, FOOT - 1], [X + 28, FOOT - 1], [X + 36, FOOT + 2]], 5, 0.8),
])
/** Tiras de casca na volta do toco: estreitas nas beiradas, claras do lado da lua. */
const STRIPS = samples(13).slice(1).map((t, k) => {
  const [a, b] = [Math.PI * (1 - t), Math.PI * (1 - t + 1 / 13)]
  const [xa, xb] = [X + Math.cos(a) * RX, X + Math.cos(b) * RX]
  const [y0, y1] = [TOP + Math.sin((a + b) / 2) * RY + 0.6, FOOT - 4 + noise(k + 20) * 5]
  const flare = (x: number) => X + (x - X) * 1.22
  return {
    lit: t > 0.62,
    d: `M${num(xb + 0.4)} ${num(y0)}L${num(xa - 0.3)} ${num(y0)}C${num(xa - 0.2)} ${num(y0 + 9)} ${num(xa)} ${num(y1 - 7)} ${num(flare(xa) - 0.6)} ${num(y1)}L${num(flare(xb) + 0.8)} ${num(y1 - noise(k + 50) * 3)}C${num(xb + 0.6)} ${num(y1 - 8)} ${num(xb + 0.5)} ${num(y0 + 9)} ${num(xb + 0.4)} ${num(y0)}Z`,
  }
})
// Anéis do corte, com o ruído de cada ano, as rachaduras de secagem e a borda de casca.
const ring = (f: number, k: number) => poly(samples(20).slice(1).map((t, n): Pt => {
  const d = f * (1 + (noise(k * 3 + (n % 5)) - 0.5) * 0.05)
  return [X - 0.8 + Math.cos(t * 2 * Math.PI) * RX * d + (1 - f), TOP + Math.sin(t * 2 * Math.PI) * RY * d]
}))
const RINGS = [0.88, 0.77, 0.67, 0.56, 0.46, 0.35, 0.25, 0.14].map(ring).join('')
const CHECKS = [20, 74, 138, 205, 262, 318].map((a, k) => {
  const p = (f: number, d: number): Pt => [X - 0.8 + Math.cos(((a + d) * Math.PI) / 180) * RX * f, TOP + Math.sin(((a + d) * Math.PI) / 180) * RY * f]
  return `M${pt(p(0.94, -2.4))}L${pt(p(pick(k + 80, 0.24, 0.55), 0))}L${pt(p(0.94, 2.4))}Z`
}).join('')
/** O fio dourado: quatro voltas que mordem a casca, a laçada e a ponta que segue até a água. */
const COILS = [270.6, 273.4, 275.2, 279].map((y, k) => `M${num(X - RX - 0.2 - k * 0.1)} ${num(y - 1.2 + (k % 2))}Q${num(X - 2)} ${num(y + RY + 2.4)} ${num(X + RX + 0.2 + k * 0.1)} ${num(y - 0.6 - (k % 2))}`).join('')
const LEASH = [thread([X - 11.4, 276], [180, 276], 7), thread([X - 11.8, 277.6], [174, 279], 6), thread([X - 6, 281], [186, 279.4], 5)].join('') + `M${X - 9} 276q-5 -4 -7 1q0 4 6 2`

const Stump = ({ dawn, rim }: { dawn: boolean; rim: string }) => (
  <g>
    <path d={STUMP_ROOTS.body} fill={BARK.dark} />
    <path d={STUMP_ROOTS.lit} fill={BARK.lit} />
    <path d={BARREL} fill="#0D0908" />
    <path d={STRIPS.filter((s) => !s.lit).map((s) => s.d).join('')} fill={BARK.base} />
    <path d={STRIPS.filter((s) => s.lit).map((s) => s.d).join('')} fill={BARK.lit} />
    <path d={BARREL} fill="url(#joren-stump-round)" />
    <ellipse cx={X} cy={TOP} rx={RX + 0.5} ry={RY + 0.4} fill={BARK.dark} />
    <ellipse cx={X - 0.2} cy={TOP} rx={RX - 0.6} ry={RY - 0.4} fill="url(#joren-stump-cut)" />
    <path d={RINGS} fill="none" stroke="#7A5334" strokeWidth={0.32} opacity={0.8} />
    <path d={CHECKS} fill="#3A2214" />
    <path d={`M${X - 2} ${TOP - RY - 0.3}A${RX + 0.5} ${RY + 0.4} 0 0 1 ${X + RX + 0.4} ${TOP + 0.8}`} fill="none" stroke={rim} strokeWidth={0.7} />
    {/* A farpa que ficou da queda da árvore. */}
    <path d={`M${X - 9} ${TOP - 1.6}l1 -4.4l1 2.2l1.1 -4l1.2 3.4l1.4 -2.2l0.4 3.4Z`} fill="#B98B5C" stroke="#5A3A22" strokeWidth={0.3} />
    <path d={blob([X - 13, FOOT - 3], 5, 4, 300, 1) + blob([X + 4, FOOT], 6, 2.4, 310, 1) + blob([X - 10.4, FOOT - 12], 1.8, 4, 320, 1)} fill={MOSS.base} opacity={0.85} />
    <path d={Array.from({ length: 22 }, (_, k) => `M${num(X - 17 + noise(k + 330) * 26)} ${num(FOOT - 6 + noise(k + 360) * 7)}l${num(noise(k + 390) - 0.5)} -1.4`).join('')} stroke={dawn ? MOSS.rim : MOSS.lit} strokeWidth={0.45} strokeLinecap="round" />
  </g>
)

/** Machado de derrubar (ono), com o fio no zero e o cabo subindo: madeira gasta na pega, cunha no olho e o gume polido. */
const Axe = ({ rim }: { rim: string }) => (
  <g>
    <path d="M-1.3 1.6C-1.1 -8 -0.6 -20 -1.4 -33C-1.5 -36.6 -0.6 -38 0.6 -37.8C1.8 -37.6 2.1 -36.2 1.8 -33C1.2 -20 1.5 -8 1.5 1.6Z" fill="#6E4C31" />
    <path d="M0.4 1.6C0.6 -8 0.5 -20 0.8 -37.7C1.8 -37.6 2.1 -36.2 1.8 -33C1.2 -20 1.5 -8 1.5 1.6Z" fill="#B58A5C" />
    <path d="M-0.7 -3C-0.3 -12 -0.5 -22 -0.6 -34M0.1 -8V-19M-0.9 -25L-0.4 -30" fill="none" stroke="#3B2517" strokeWidth={0.35} />
    <path d="M-1.5 -28.4L1.6 -27.6M-1.5 -29.6L1.6 -28.8M-1.5 -30.8L1.6 -30" stroke="#2A1C14" strokeWidth={0.6} />
    <path d="M-2.6 -2.6C-3 0 -4 3.4 -8.4 5.4L-9.4 0.8L-9 -4.6C-6 -5.4 -4 -5 -2.6 -4.4L3 -4.2L3.2 -0.6L2 0.2Z" fill="#474D5C" />
    <path d="M-2.6 -4.4L3 -4.2L3.2 -0.6L-2.6 -1.6Z" fill="#2A2E3A" />
    <path d="M-8.4 5.4L-9.4 0.8L-9 -4.6C-7.8 -5 -7.4 -4.8 -7 -4.8C-7.4 -1.4 -7.4 1.8 -6.6 4.4Z" fill="#B9C6DA" />
    <path d="M-8.4 5.4L-9.4 0.8L-9 -4.6" fill="none" stroke="#F6FAFF" strokeWidth={0.6} />
    <path d="M-7 -4.8C-5 -5.2 -3.8 -4.8 -2.6 -4.4L3 -4.2" fill="none" stroke={rim} strokeWidth={0.5} />
    <path d="M-5.4 -2.6L-4 -1.8M-5.6 0.4L-4.6 1.4" stroke="#6B4A3E" strokeWidth={0.7} strokeLinecap="round" />
    <path d="M-0.8 1.4L0.2 -0.4L1.2 1.4Z" fill="#D6B07C" />
  </g>
)

/** Feixe de lenha rachada: as pontas de cá com o cerne e os anéis, as achas correndo para o fundo, dois laços de corda. */
const LOGS: [number, number, number][] = [[-15, -2.6, 3], [-9.6, -3, 2.7], [-4.4, -2.4, 2.8], [-12.4, -7.6, 2.8], [-7, -7.8, 2.6], [-9.8, -12, 2.4]]
const Bundle = ({ rim }: { rim: string }) => (
  <g transform="translate(272 299)">
    <path d="M-22 0.6Q0 3.6 30 -3L24 -5H-14Z" fill="#05070A" opacity={0.5} />
    {[...LOGS].reverse().map(([x, y, r], k) => {
      const far: Pt = [x + 27 + (k % 3) * 1.6, y - 4.4]
      return (
        <g key={k}>
          <path d={`M${num(x)} ${num(y - r)}L${num(far[0])} ${num(far[1] - r * 0.8)}L${num(far[0] + 0.6)} ${num(far[1] + r * 0.7)}L${num(x)} ${num(y + r)}Z`} fill={k % 2 ? '#3E2D23' : '#4A372B'} />
          <path d={`M${num(x)} ${num(y - r)}L${num(far[0])} ${num(far[1] - r * 0.8)}l0.2 1L${num(x + 0.4)} ${num(y - r * 0.4)}Z`} fill="#8D7360" />
          <path d={[0.1, 0.5, 0.76].map((v, n) => `M${num(x + 2.6 + n)} ${num(y + v * r)}L${num(far[0] - 5 - n * 4)} ${num(far[1] + v * r * 0.7 + 1)}`).join('')} stroke="#1D140F" strokeWidth={0.4} />
          <path d={`M${num(x - r)} ${num(y + r * 0.2)}Q${num(x - r * 0.8)} ${num(y - r)} ${num(x + r * 0.1)} ${num(y - r)}L${num(x + r * 0.96)} ${num(y - r * 0.1)}Q${num(x + r * 0.7)} ${num(y + r)} ${num(x - r * 0.2)} ${num(y + r)}Z`} fill="#A87C50" stroke="#2E1F16" strokeWidth={0.45} />
          <path d={`M${num(x - r * 0.6)} ${num(y + r * 0.2)}Q${num(x - r * 0.4)} ${num(y - r * 0.6)} ${num(x + r * 0.2)} ${num(y - r * 0.6)}M${num(x - r * 0.3)} ${num(y + r * 0.6)}Q${num(x + r * 0.5)} ${num(y + r * 0.4)} ${num(x + r * 0.5)} ${num(y - r * 0.2)}M${num(x)} ${num(y)}l${num(r * 0.6)} ${num(-r * 0.5)}`} fill="none" stroke="#6E4828" strokeWidth={0.35} />
        </g>
      )
    })}
    {[-3, 9].map((x) => (
      <g key={x} fill="none" strokeLinecap="round">
        <path d={`M${x - 8} -${x > 0 ? 17 : 14.4}Q${x - 3} -14 ${x + 2.6} -6Q${x + 3.4} -3 ${x + 2} 0.4`} stroke="#2A2014" strokeWidth={2} />
        <path d={`M${x - 8} -${x > 0 ? 17 : 14.4}Q${x - 3} -14 ${x + 2.6} -6Q${x + 3.4} -3 ${x + 2} 0.4`} stroke="#C2A468" strokeWidth={1.3} strokeDasharray="1.1 0.5" />
      </g>
    ))}
    <path d="M-5.6 -11.6q-3 -3 -4 0.6q1 2 4 -0.6q3 -3 4.4 -0.4q-0.6 2.6 -4.4 0.4l-2 4M-5.6 -11.6l3 3.6" fill="none" stroke="#C2A468" strokeWidth={0.9} />
    <path d="M-9.6 -14.4L17 -19" stroke={rim} strokeWidth={0.5} opacity={0.8} />
  </g>
)

/** Chapéu de junco (sugegasa): cone de varetas, com a trama em voltas, a face da lua acesa e o cordão caído. */
const HAT_RIBS = samples(12).map((t) => `M0 -8.4L${num(-13 + t * 26)} ${num(1.2 + Math.sin(Math.PI * t) * 2.4)}`).join('')
const HAT_WEAVE = [0.22, 0.36, 0.5, 0.64, 0.78, 0.91].map((f) => `M${num(-13 * f)} ${num(-8.4 + 9.6 * f)}Q0 ${num(-8.4 + 14.4 * f)} ${num(13 * f)} ${num(-8.4 + 9.6 * f)}`).join('')
const Hat = ({ rim }: { rim: string }) => (
  <g>
    <path d="M-16 2.4Q0 7 13 2.6L6 0H-8Z" fill="#04060A" opacity={0.55} />
    <path d="M0 -8.4L13 1.2Q0 5.6 -13 1.2Z" fill="#8A6E42" />
    <path d="M0 -8.4L13 1.2Q8 2.9 3 3.3Z" fill="#D9BC82" />
    <path d="M0 -8.4L-13 1.2Q-9 2.7 -5 3.2Z" fill="#55432A" />
    <path d={HAT_RIBS} stroke="#4A3820" strokeWidth={0.35} />
    <path d={HAT_WEAVE} fill="none" stroke="#5E4828" strokeWidth={0.35} />
    <path d="M-13 1.2Q0 5.6 13 1.2" fill="none" stroke="#EAD3A0" strokeWidth={0.6} />
    <path d="M0 -8.4L13 1.2" stroke={rim} strokeWidth={0.6} />
    <path d="M-1.4 -7.6Q0 -10 1.6 -7.4Z" fill="#3A2C1A" />
    <path d="M9 2.6Q14 7 19 4.6Q22 3.6 21 6.4" fill="none" stroke="#9A3A34" strokeWidth={0.7} strokeLinecap="round" />
  </g>
)

/** Merenda: a folha de bambu aberta com dois onigiri e o nabo em conserva; ao lado, o kiseru encostado na bolsa de fumo. */
const Lunch = ({ rim }: { rim: string }) => (
  <g transform="translate(168 297)">
    <path d="M-15 2Q0 5.4 14 2.4L10 0H-10Z" fill="#04060A" opacity={0.5} />
    <path d="M-14 0.6Q-8 -3 0 -2.4Q8 -3 13.4 -0.4Q7 3.6 0 3.2Q-9 3.6 -14 0.6Z" fill="#4D6236" />
    <path d="M-14 0.6Q-6 -0.8 0 0.2Q7 -0.6 13.4 -0.4M-10 1.8Q-4 1 2 2M4 1.8Q8 1.4 11 0.6" fill="none" stroke="#93A866" strokeWidth={0.4} />
    {[[-5.4, 0], [1.4, 0.7]].map(([x, y]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <path d="M-3.4 1.2C-3.8 0 -1.6 -5 0 -5C1.6 -5 3.8 0 3.4 1.2C2 2.2 -2 2.2 -3.4 1.2Z" fill="#AEB4C6" />
        <path d="M0 -5C1.6 -5 3.8 0 3.4 1.2C2.6 1.8 1.4 2 0.4 2C1.8 -0.4 1.4 -3 0 -5Z" fill="#F4F4F6" />
        <path d="M-1.7 1.9L-1.5 -0.8H1.6L1.8 1.9Q0 2.3 -1.7 1.9Z" fill="#12201A" />
      </g>
    ))}
    <path d="M6 1.6a1.5 1 0 1 0 3 0a1.5 1 0 1 0 -3 0M7.6 0.4a1.5 1 0 1 0 3 0a1.5 1 0 1 0 -3 0" fill="#E2B93E" stroke="#7A5A1A" strokeWidth={0.3} />
    <g transform="translate(21 0)">
      <path d="M-3.4 2.2C-4.4 -1 -3 -3.4 0 -3.6C3.4 -3.6 4.6 -0.6 3.6 2.2Q0 3.4 -3.4 2.2Z" fill="#5A2C34" />
      <path d="M0.4 -3.6C3.4 -3.6 4.6 -0.6 3.6 2.2Q2.6 2.7 1.6 2.8C2.8 0.4 2.2 -2 0.4 -3.6Z" fill="#9A5A54" />
      <path d="M-3.4 -1.6Q0 0.4 3.9 -1.4" fill="none" stroke="#2A1218" strokeWidth={0.5} />
      <circle cx={0.4} cy={-0.4} r={0.8} fill="#D8B25A" />
      <path d="M-9 1.8L6.4 -5.2" stroke="#3A2618" strokeWidth={1.2} strokeLinecap="round" />
      <path d="M-9 1.8L-6 0.4M3.6 -4L6.6 -5.3L6.8 -7L8.6 -7.6" fill="none" stroke="#D8B25A" strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.9 -7.4L8.8 -8" stroke="#FF8A3C" strokeWidth={0.8} />
      <path d="M-5 -0.6L4 -4.7" stroke={rim} strokeWidth={0.3} />
    </g>
  </g>
)
// O fumo do cachimbo aceso, que sobe e se desfaz (só na isca: ele acabou de sair).
const SMOKE = 'M196.8 288.6C194 283 199.6 278 196.4 271C194.4 266 198.8 261 196.6 254C198.4 260 196.8 265 198.6 270C201 277 196.8 283 197.8 288.6Z'

/** Depois da queda: o buraco com as raízes rompidas, a terra revirada, o sulco até o poço e os fios de seda nele. */
const HOLE = blob([X, FOOT - 0.4], 17, 5.4, 400, 0.5)
const TORN = join([[-15, -10, 198], [-11, -13, 236], [-3, -8, 262], [6, -9, 285], [12, -12, 318], [16, -9, 346], [-14, 4, 160], [13, 5, 22]].map(([dx, len, a], k) => {
  const from: Pt = [X + dx, FOOT - 1 + (k > 5 ? 1.4 : -1)]
  // Sai para cima e dobra com o próprio peso, para o lado de fora.
  const out = Math.sign(dx)
  const tip = add(from, polar(Math.abs(len), a))
  return strip([from, add(from, polar(Math.abs(len) * 0.5, a)), add(tip, [out * 0.6, -1]), add(tip, [out * pick(k + 420, 2, 4.6), pick(k + 430, 2, 5)])], 2.8, 0.4)
}))
// Radicelas que pendem das raízes rompidas, ainda com terra.
const HAIRS = [-15, -11, -3, 6, 12, 16].flatMap((dx, k) => [0.3, 0.5, 0.7, 0.86].map((t, n) => {
  const p = add([X + dx, FOOT - 1], polar([10, 13, 8, 9, 12, 9][k] * t, [198, 236, 262, 285, 318, 346][k]))
  return `M${pt(p)}q${num(pick(k * 5 + n + 460, -1.6, 1.6))} ${num(pick(k * 5 + n + 470, 0.4, 1.6))} ${num(pick(k * 5 + n + 480, -2.4, 2.4))} ${num(pick(k * 5 + n + 490, 1.8, 4.6))}`
})).join('')
const DRAG = 'M214 292C204 296 190 292 178 281L188 275C198 281 206 283 217 284Z'
const DRAG_BANKS = ['M215 293C204 298 188 294 176 281.4', 'M217 283.4C206 282 198 280 189 274.4']
const SCRAPES = [0, 1, 2, 3].map((k) => `M${214 - k} ${num(290 - k * 1.7)}C${204 - k} ${num(293 - k * 2.6)} ${192 + k} ${num(289 - k * 2.4)} ${181 + k * 2} ${num(280.4 - k * 1.3)}`).join('')
const SPOIL = Array.from({ length: 34 }, (_, k) => {
  const [a, r] = [noise(k + 500) * 360, pick(k + 540, 15, 27)]
  const [x, y, w] = [X + Math.cos(a) * r, FOOT + 1 + Math.sin(a) * r * 0.3, pick(k + 580, 0.8, 2.6)]
  return { d: `M${num(x - w)} ${num(y)}L${num(x - w * 0.4)} ${num(y - w * 0.9)}L${num(x + w * 0.5)} ${num(y - w * 0.8)}L${num(x + w)} ${num(y)}Z`, lit: `M${num(x - w * 0.4)} ${num(y - w * 0.9)}L${num(x + w * 0.5)} ${num(y - w * 0.8)}L${num(x + w)} ${num(y)}` }
})
const SPILLED = thread([X - 6, FOOT + 1], [180, 277], 9) + `M${X - 14} 291q-8 6 -14 1q-1 -5 7 -3`
const CHIP = stone([252, 293], 4, 2.4, 610)

const Uprooted = ({ rim, lit }: { rim: string; lit: string }) => (
  <g>
    {/* Rego raso na terra molhada: a margem de lá faz a sombra e só a de cá pega a luz. */}
    <path d={DRAG} fill="#2B2623" opacity={0.75} />
    <path d={DRAG_BANKS[1]} fill="none" stroke="#0B0C10" strokeWidth={2.4} strokeLinecap="round" opacity={0.55} />
    <path d={SCRAPES} fill="none" stroke="#4A423C" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
    <path d={DRAG_BANKS[0]} fill="none" stroke="#38322D" strokeWidth={1.8} strokeLinecap="round" />
    <path d={DRAG_BANKS[0]} transform="translate(0.4 -0.8)" fill="none" stroke={lit} strokeWidth={0.4} opacity={0.5} />
    <path d={HOLE} fill="#2B2521" stroke={lit} strokeWidth={0.6} strokeOpacity={0.5} />
    <path d={blob([X + 0.4, FOOT], 13.6, 3.6, 400, 0.5)} fill="#030405" />
    <path d={TORN.body} fill="#5A402E" />
    <path d={TORN.lit} fill={rim} opacity={0.6} />
    <path d={HAIRS} fill="none" stroke="#8A6A4E" strokeWidth={0.4} strokeLinecap="round" />
    <path d={SPOIL.map((s) => s.d).join('')} fill="#2B2521" />
    <path d={SPOIL.map((s) => s.lit).join('')} fill="none" stroke={lit} strokeWidth={0.4} opacity={0.7} />
    <path d={CHIP.body} fill="#3B2A20" />
    <path d={CHIP.top} fill="#B08458" />
    <path d={SPILLED} fill="none" stroke={SILK} strokeWidth={0.45} opacity={0.75} />
  </g>
)

export function Woodcutter({ lure, dawn }: Joren) {
  const { rim, lit } = light(dawn)
  return (
    <g>
      <Still name={`joren-stump-${lure}-${dawn}`} box={[140, 220, 165, 92]}>
        {!lure && <Uprooted rim={rim} lit={lit} />}
        <Bundle rim={rim} />
        {lure ? (
          <>
            <path d={`M${X - 18} ${FOOT}Q${X - 40} ${FOOT + 5} ${X - 46} ${FOOT + 10}L${X} ${FOOT + 6}Z`} fill="#04060A" opacity={0.45} />
            <Stump dawn={dawn} rim={rim} />
            <path d={COILS} fill="none" stroke="#2A1A0E" strokeWidth={1.3} transform="translate(-0.2 0.7)" opacity={0.7} />
            <g transform={`translate(${X + 3} ${TOP - 0.6}) rotate(38)`}><Axe rim={rim} /></g>
            <path d={`M${X - 6} ${TOP + 1.4}L${X - 3} ${TOP - 0.6}L${X - 0.6} ${TOP + 1.8}Z`} fill="#3A2214" />
            <g transform="translate(206 299) rotate(-5)"><Hat rim={rim} /></g>
            <Lunch rim={rim} />
          </>
        ) : (
          <>
            {/* O que o puxão espalhou: o machado deitado e o chapéu tombado de borda. */}
            <path d="M232 310Q256 313 277 306L272 303H240Z" fill="#04060A" opacity={0.45} />
            <g transform="translate(240 308) rotate(80) scale(1 0.86)"><Axe rim={rim} /></g>
            <g transform="translate(200 304) rotate(-24)"><Hat rim={rim} /></g>
          </>
        )}
        <path d={tufts(150, 300, 304, 9, 6, 640)} fill="none" stroke={SOIL.grass} strokeWidth={0.7} strokeLinecap="round" opacity={0.7} />
      </Still>
      {lure && (
        <>
          <g fill="none" stroke="#F0CB78">
            <path d={COILS} strokeWidth={0.6} />
            <path d={LEASH} stroke="url(#joren-stump-leash)" strokeWidth={0.8} />
            <path d={COILS} stroke="#FFF6D0" strokeWidth={1.6} opacity={0.2}>
              {!STILL && <animate attributeName="opacity" values="0.1;0.55;0.1" dur="3.4s" repeatCount="indefinite" />}
            </path>
          </g>
          <path d={SMOKE} fill="#C9D0E0" opacity={0.2}>
            {!STILL && <animate attributeName="opacity" values="0.06;0.32;0.06" dur="4.8s" repeatCount="indefinite" />}
          </path>
        </>
      )}
      {!lure && (
        // O .joren-drag encolhe em volta da origem: ela vai para o pé do toco, senão ele sairia voando para o canto do quadro.
        <g transform={`translate(${X} ${FOOT})`}>
          <g className="joren-drag">
            <g transform={`translate(${-X} ${-FOOT})`}>
              <Stump dawn={dawn} rim={rim} />
              <path d={COILS} fill="none" stroke="#F5D27A" strokeWidth={0.9} />
            </g>
          </g>
        </g>
      )}
      <g className="joren-voice" fontSize="12" fontFamily="serif" writingMode="vertical-rl">
        <text x="222" y="24" fill="none" stroke="#A9C6E8" strokeWidth={3} strokeLinejoin="round" opacity={0.22}>かしこい、かしこい</text>
        <text x="222" y="24" fill="#F4ECD0">かしこい、かしこい</text>
      </g>
    </g>
  )
}

export const STUMP_DEFS = (
  <>
    <linearGradient id="joren-stump-round">
      <stop offset=".1" stopColor="#04050A" stopOpacity={0.75} />
      <stop offset=".5" stopColor="#04050A" stopOpacity={0.35} />
      <stop offset=".72" stopColor="#04050A" stopOpacity={0} />
      <stop offset=".9" stopColor="#A9B6D8" stopOpacity={0.3} />
    </linearGradient>
    {/* A guia some dentro d'água, onde ela a segura. */}
    <linearGradient id="joren-stump-leash" gradientUnits="userSpaceOnUse" x1="176" y1="0" x2="206" y2="0">
      <stop offset="0" stopColor="#F0CB78" stopOpacity={0} />
      <stop offset="1" stopColor="#FFE6A6" />
    </linearGradient>
    <linearGradient id="joren-stump-cut">
      <stop offset="0" stopColor="#8A6240" />
      <stop offset="1" stopColor="#DDB684" />
    </linearGradient>
  </>
)
