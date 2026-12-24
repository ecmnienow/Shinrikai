import type { CSSProperties, ReactNode } from 'react'
import { at, frame, noise, num, pt, samples, useDef, type Pt } from '../../battle/art'
import { INDIGO, MOONLIGHT } from './coat'
import { Morph } from './Morph'

/*
 * Tenugui do patrão amarrado na cabeça (hokkamuri): cobre o cocuruto e a nuca, desce atrás da bochecha e dá o nó debaixo
 * do queixo, com as orelhas furando o pano. Índigo com bolinhas de shibori e a marca da loja (o 水 no círculo). As dobras
 * correm do alto da testa ao nó, acompanhando a cabeça, e o luar pega o cocuruto.
 */
const OUTER: Pt[][] = [[[279, 97], [284, 86], [300, 80], [316, 82]], [[316, 82], [328, 84], [338, 92], [342, 104]], [[342, 104], [345, 116], [342, 128], [334, 138]], [[334, 138], [326, 142], [316, 144], [308, 142]]]
const INNER: Pt[][] = [[[279, 97], [281, 99], [284, 100], [288, 100]], [[288, 100], [300, 98], [312, 104], [316, 114]], [[316, 114], [318, 124], [314, 134], [308, 142]]]
const run = (curves: Pt[][], u: number) => {
  const k = Math.min(curves.length - 1, Math.floor(u * curves.length))
  return at(curves[k], u * curves.length - k)
}
// Ponto do pano: u da testa (0) ao nó (1), v da beira do rosto (0) à nuca (1).
const spread = (u: number, v: number): Pt => {
  const [[ax, ay], [bx, by]] = [run(INNER, u), run(OUTER, u)]
  return [ax + (bx - ax) * v, ay + (by - ay) * v]
}
export const CLOTH = 'M279 97C284 86 300 80 316 82C328 84 338 92 342 104C345 116 342 128 334 138C326 142 316 144 308 142C314 134 318 124 316 114C312 104 300 98 288 100C284 100 281 99 279 97Z'
export const CLOTH_TORN = 'M279 97C284 86 300 80 316 82C328 84 338 92 342 104C341 106 339.6 107.4 338.4 110C340.6 111.4 341.6 113 343.6 116C341 117.6 339.6 119.4 338 122.6C339.6 123.8 340.6 125.4 341 128C338 134 330 140 322 142C320.4 140.6 319.6 138.4 318 136.4C316 138.4 314.4 140.4 312 143L308 142C314 134 318 124 316 114C312 104 300 98 288 100C284 100 281 99 279 97Z'

// Dobra do pano: a cunha entre duas linhas da malha, funda no meio e fechada nas pontas.
const pleat = (v: number, from: number, to: number, width: number, bow: number) => {
  const side = (sign: number) => samples(14).map((q) => {
    const u = from + (to - from) * q
    return pt(spread(u, v + bow * Math.sin(Math.PI * q) + sign * width * Math.sin(Math.PI * q)))
  })
  return `M${side(1).join('L')}L${side(-1).reverse().join('L')}Z`
}
const PLEATS: [number, number, number, number, number][] = [[0.16, 0.05, 0.96, 0.05, 0.02], [0.34, 0.1, 0.6, 0.05, -0.04], [0.42, 0.5, 0.99, 0.07, 0.03], [0.62, 0.04, 0.5, 0.05, 0.05], [0.66, 0.56, 0.98, 0.07, -0.03], [0.84, 0.3, 0.9, 0.045, 0.02]]
const FOLDS = PLEATS.map((p) => pleat(...p)).join('')
const CRESTS = PLEATS.map(([v, from, to, width, bow]) => pleat(v + width * 1.7, from + 0.03, to - 0.04, width * 0.55, bow)).join('')
// Em volta de cada orelha que fura o pano ele repuxa em raios.
const pucker = ([cx, cy]: Pt, r: number, from: number, to: number, count: number) => samples(count).map((u, k) => {
  const a = ((from + (to - from) * u) * Math.PI) / 180
  const [dx, dy] = [Math.cos(a), Math.sin(a)]
  const len = 5 + noise(k + cx) * 5
  return `M${num(cx + dx * r - dy * 0.8)} ${num(cy + dy * r + dx * 0.8)}L${num(cx + dx * (r + len))} ${num(cy + dy * (r + len))}L${num(cx + dx * r + dy * 0.8)} ${num(cy + dy * r - dx * 0.8)}Z`
}).join('')
const PUCKERS = pucker([325, 95], 11, 20, 175, 7) + pucker([289, 93], 8, 10, 70, 3)
// Beira junto do rosto: a ourela, com a espessura do pano virada para a luz da loja.
const HEM = `M${samples(24).map((u) => pt(spread(u, 0))).join('L')}L${samples(24).reverse().map((u) => pt(spread(u, 0.035))).join('L')}Z`
// Shibori: bolinhas em fileiras que acompanham a cabeça, cada uma com o miolo que a linha amarrou.
const DOTS = [0.24, 0.44, 0.64, 0.84].flatMap((v, row) => samples(13).slice(1, -1).map((u, k): [Pt, number] => [spread(u + (row % 2) * 0.038, v + (noise(row * 20 + k) - 0.5) * 0.03), 0.8 + noise(row * 20 + k + 9) * 0.35]))
  .filter(([[x, y]]) => Math.hypot(x - 328, y - 120) > 7.4)
// O tenugui é da loja de shoyu: a mancha velha do molho, com a borda mais escura que o meio, não saiu na lavagem.
const SOY = 'M306 100.6C308.6 97.6 313.4 99 312.6 102.8C312.4 106.4 307 107 305.4 104.4C304.8 103 305 101.6 306 100.6Z'
// Onde o tigrado do dorso molhado encosta, o algodão gruda e escurece em manchas.
const SOAK = 'M286 97C296 91 306 96 314 104C320 112 330 110 338 118C338 128 330 138 318 142C316 134 320 124 316 114C310 104 298 98 286 97Z'

const KNOT = 'M299.6 140.4C303 136.6 310.4 137 311.6 141.6C312.8 147 306.4 150.8 301 148.6C296.8 146.6 296.4 142.8 299.6 140.4Z'
const KNOT_WRAP = 'M303.4 138.2C307 140 307.8 145.6 304.8 149.4C302.4 149.4 301 148.8 300.2 148C303.2 145.4 303.6 141.4 301.6 139.2Z'
const KNOT_DARK = 'M307.4 139.4Q310 143 307.6 148.6Q311.4 146.6 311.4 142.4Q310.6 139.8 307.4 139.4ZM299.4 141Q300.4 144 299.2 147.2Q297.2 145 297.8 142.6Z'

const END_BASES: Pt[][] = [[[302, 146], [298, 154], [293, 160], [287, 166]], [[308, 147], [310, 155], [312, 163], [315, 170]]]
const END_FRAMES = 8
// A ponta abre em leque e ondula; a prega do nó corre pelo meio dela e a barra cortada sem bainha (kirippanashi) desfia.
function ribbon(base: Pt[], phase: number) {
  const p = (t: number, side: number): Pt => {
    const [x, y] = at(base, t)
    const { nx, ny } = frame(base, t)
    const d = 3 * t * t * Math.sin(2 * Math.PI * (0.8 * t - phase)) + side * (1.8 + 1.4 * t)
    return [x + nx * d, y + ny * d]
  }
  const ts = samples(10)
  const edge = (list: number[], side: number, move: string) => list.map((t, i) => `${i ? 'L' : move}${pt(p(t, side))}`).join('')
  return {
    body: `${edge(ts, -1, 'M')}${edge([...ts].reverse(), 1, 'L')}Z`,
    fold: `${edge(ts, 0.1, 'M')}${edge([...ts].reverse(), 0.8, 'L')}Z`,
    fray: samples(6).map((u) => `M${pt(p(1, u * 2 - 1))}L${pt(p(1.07 + noise(u * 9) * 0.04, (u * 2 - 1) * 1.15))}`).join(''),
  }
}
const ENDS = END_BASES.map((base, i) => Array.from({ length: END_FRAMES + 1 }, (_, k) => ribbon(base, k / END_FRAMES + i * 0.3)))

const Knot = ({ fill }: { fill: string }) => (
  <>
    <path d={KNOT} fill={fill} stroke="#14203A" strokeWidth={0.5} />
    <path d={KNOT_DARK} fill="#0E1830" opacity={0.6} />
    <path d={KNOT_WRAP} fill={fill} stroke="#14203A" strokeWidth={0.4} />
    <path d="M304.6 139.6Q306.6 143 305 147" fill="none" stroke="#9AB2DC" strokeWidth={0.6} strokeLinecap="round" opacity={0.6} />
  </>
)

/** As duas pontas do nó, que balançam sempre e estalam no ataque do tenugui. */
export const Ends = ({ s }: { s: number }) => (
  <>
    {ENDS.map((film, i) => {
      const origin = i ? '308px 147px' : '302px 146px'
      return (
        <g key={i} className="neko-cloth-end" style={{ '--i': i, transformOrigin: origin } as CSSProperties}>
          <g className="neko-whip" style={{ transformOrigin: origin }}>
            <Morph frames={film.map((f) => f.fray)} dur={1.4} fill="none" stroke={INDIGO[s]} strokeWidth={0.45} strokeLinecap="round" />
            <Morph frames={film.map((f) => f.body)} dur={1.4} fill={INDIGO[s]} />
            <Morph frames={film.map((f) => f.fold)} dur={1.4} fill="#0E1830" opacity={0.4} />
          </g>
        </g>
      )
    })}
    <Knot fill={INDIGO[s]} />
  </>
)

/** O pano na cabeça, rasgado a partir de 50%; upright desvira a marca da loja quando ela anda para o outro lado. */
export function Hood({ s, upright }: { s: number; upright: (mark: ReactNode) => ReactNode }) {
  const def = useDef()
  const shape = s >= 2 ? CLOTH_TORN : CLOTH
  return (
    <>
      <linearGradient id={def.id('neko-indigo')} gradientUnits="userSpaceOnUse" x1="332" y1="84" x2="300" y2="146">
        <stop offset="0" stopColor="#8EA8D8" stopOpacity={0.5} />
        <stop offset=".4" stopColor="#4A68A0" stopOpacity={0.1} />
        <stop offset="1" stopColor="#060C1C" stopOpacity={0.55} />
      </linearGradient>
      <path d={shape} fill={INDIGO[s]} stroke="#14203A" strokeWidth={0.6} />
      <g clipPath={def.url('neko-cloth-clip')}>
        <path d={DOTS.map(([[x, y], r]) => `M${num(x - r)} ${num(y)}a${num(r)} ${num(r)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-r * 2)} 0Z`).join('')} fill="#E4E2DA" opacity={0.8} />
        <path d={DOTS.map(([p]) => `M${pt(p)}h.1`).join('')} stroke={INDIGO[s]} strokeWidth={0.7} strokeLinecap="round" />
        <path d={SOY} fill="#4A2A14" opacity={0.4} stroke="#2E1808" strokeWidth={0.5} strokeOpacity={0.6} />
        <circle cx="328" cy="120" r="5.6" fill="none" stroke="#E8E4D8" strokeWidth={0.9} />
        <g transform="translate(328 122.6)">{upright(<text fontSize="7" textAnchor="middle" fill="#E8E4D8" fontFamily="serif">水</text>)}</g>
        <path d={FOLDS} fill="#0C1630" opacity={0.42} />
        <path d={PUCKERS} fill="#0C1630" opacity={0.5} />
        <path d={CRESTS} fill="#A4BCE6" opacity={0.24} />
        <path d={shape} fill={def.url('neko-indigo')} />
        {/* Molhado pela água da concha, o algodão escurece e gruda. */}
        {s >= 1 && <path d={SOAK} fill="#081020" opacity={0.34} />}
        <path d={HEM} fill={INDIGO[s]} />
        <path d={HEM} fill="#C4D2EE" opacity={0.35} />
      </g>
      {s < 2 && <path d="M318 82.4C329 84.6 338.4 92.6 342 104C344.6 114.6 342.6 125.6 336 135.6" fill="none" stroke={MOONLIGHT} strokeWidth={0.8} strokeLinecap="round" opacity={0.55} />}
    </>
  )
}

// A 25% o pano escorrega da cabeça e fica em volta dos ombros, preso só pelo nó: passa por cima do braço e cai pelas costas.
const SHAWL = 'M297.6 147C301.6 139.6 312 135.4 323 135.6C338 135.8 350 141.6 356.4 152.6C362 163 363.6 175.6 361 189.4C358.6 187 356.6 187.4 354.4 190C352.6 186.8 350 186.8 347.4 189.2C345.8 186.4 343.6 186.4 341 188C341.6 177 338.6 168 331.4 161.6C322.6 154.6 311 152.4 300.6 153.4C297.4 152.2 296.2 149.8 297.6 147Z'
const SHAWL_FOLDS = 'M301 148C313 143 330 144.6 341.6 154.4C349.4 161.4 353 173 352.4 186.6C349.6 174 345.6 164.6 338 158C327.6 149.4 314 147.4 301 148ZM312 139.6C328 137.4 344 143.6 351.4 156C356.6 165.4 358.6 176 358 186.6C354.6 172.6 350.4 161.6 342.4 153.4C334 145 324 141 312 139.6Z'
const SHAWL_DOTS = 'M309 142.6h.1M320 140h.1M331 141.4h.1M341 146.4h.1M349 154.6h.1M354.4 165h.1M357 176h.1M317 149.4h.1M329 152.6h.1M339 160.6h.1M345.4 170h.1M347.6 180h.1'
export const Slipped = ({ s }: { s: number }) => (
  <g>
    <path d={SHAWL} fill="#080604" opacity={0.4} transform="translate(-1.4 2.6)" />
    <path d={SHAWL} fill={INDIGO[s]} stroke="#14203A" strokeWidth={0.6} />
    <path d={SHAWL_DOTS} stroke="#E4E2DA" strokeWidth={2} strokeLinecap="round" opacity={0.8} />
    <path d={SHAWL_FOLDS} fill="#0C1630" opacity={0.5} />
    <path d="M299.4 145C304 139.4 313 136.6 323 136.6C337.4 137 349 142.4 355.4 153C360.4 162.4 362.4 174 360.8 186" fill="none" stroke="#B8C8EC" strokeWidth={1} strokeLinecap="round" opacity={0.7} />
    <path d="M360.6 189l.6 2.6M357 188.4l-.2 2.8M354.2 189.6l-.2 2.6M350.6 187.8l-.6 2.6M347.2 189l-.4 2.4M343.6 187l-.8 2.4" fill="none" stroke={INDIGO[s]} strokeWidth={0.5} strokeLinecap="round" />
    <Ends s={s} />
  </g>
)

// O pano franzido em volta da orelha de cá, por onde ela o fura: sobe um pouco pela concha, em pregas.
const GATHER = 'M310.8 93C310.6 89.6 312.4 87.8 315.4 88.8C320 90.6 323.6 93.8 329 95.2C332.4 96 336 95.4 338.6 97C340.4 98.6 339.8 101.4 337.6 102.6C330 103.4 318 99.4 310.8 93Z'
const GATHER_SHADE = 'M311 93C318 98.4 329 102.4 337.4 102.4C331 104.6 318 101.6 311 93ZM321 92.4C322.6 94.6 323.4 97 323 99.4C321.6 97.6 320.8 95 321 92.4ZM333.6 95.6C334 97.6 333.6 99.8 332.4 101.6C331.8 99.6 332.2 97.4 333.6 95.6Z'
export const Gather = ({ s }: { s: number }) => (
  <>
    <path d={GATHER} fill={INDIGO[s]} />
    <path d={GATHER_SHADE} fill="#0C1630" opacity={0.6} />
    <path d="M311.6 90C313 88 314.6 88.4 316 89" fill="none" stroke="#A4BCE6" strokeWidth={0.6} strokeLinecap="round" opacity={0.5} />
  </>
)
