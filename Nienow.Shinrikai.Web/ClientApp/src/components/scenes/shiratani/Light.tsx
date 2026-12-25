import { num, samples, STILL, useDef, type Pt } from '../../battle/art'
import { DUSK, fade, H, MIST, pick, SEAT, SEAT_PLANE, SEAT_TOP, smooth, tint, W } from './layout'

/*
 * A luz do vale em cada degrau (step): o chão na sombra da copa, os fachos do poente que entram pela fresta da esquerda e
 * acendem poças no musgo, o pó que brilha dentro deles, a névoa que sobe da direita e o véu do degrau por cima de tudo.
 * Na isca é o fim de tarde morno; no combate o sol vai embora, a luz esfria, a névoa avança sobre o vale e o escuro fecha;
 * calada, a névoa desce e assenta no riacho, e fica só o azul quieto do crepúsculo.
 */

// Fachos paralelos, do alto da fresta ao chão: x do meio no alto, largura e onde morrem.
const SLANT = 0.48
const BEAMS: [x: number, w: number, end: number][] = [[60, 30, 246], [118, 20, 258], [180, 32, 206]]
const beam = ([x, w, end]: (typeof BEAMS)[number], k: number) => {
  const [top, foot] = [w * k * 0.5, w * k * 0.85]
  return `M${num(x - top)} -6L${num(x + top)} -6L${num(x + end * SLANT + foot)} ${end}L${num(x + end * SLANT - foot)} ${end}Z`
}
// Poças de luz onde os fachos tocam o musgo.
const POOLS: [number, number, number, number][] = [[182, 246, 38, 8], [242, 258, 24, 5], [146, 176, 16, 4]]
// Pó e esporos que boiam dentro dos fachos.
const MOTES = samples(17).map((_, k) => {
  const [x, , end] = BEAMS[k % 2]
  const y = pick(k + 30, 30, end - 20)
  return `M${num(x + y * SLANT + pick(k + 60, -9, 9))} ${num(y)}h.01`
}).join('')

// Véus de névoa: centro, raios e degrau a partir do qual ela avança.
const VEILS: [Pt, number, number][] = [[[600, 196], 190, 54], [[660, 120], 150, 90], [[500, 236], 150, 26], [[420, 170], 120, 40], [[300, 214], 140, 30]]
const RISE = [0.5, 0.65, 0.82, 1, 0.22]
// Até onde a névoa entra no vale em cada degrau (o véu k aparece quando o degrau passa dele).
const REACH = [2, 3, 4, 5, 5]

/** Sombra da copa no chão: parada e igual em todo degrau, vai dentro da imagem rasterizada do primeiro plano (Still). */
export function Shade() {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('shiratani-shade')} x1="0" y1="180" x2="0" y2={H} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#0C140E" stopOpacity={0} />
        <stop offset=".3" stopColor="#0C140E" stopOpacity={0.3} />
        <stop offset="1" stopColor="#0A100C" stopOpacity={0.55} />
      </linearGradient>
      <rect y={180} width={W} height={H - 180} fill={def.url('shiratani-shade')} />
    </>
  )
}

/** Fachos, poças e pó. */
export function Beams({ step }: { step: number }) {
  const def = useDef()
  const sun = [DUSK, '#FFB27A', '#EE8C64', '#B8707A', '#9AA6C0'][step]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('shiratani-beam')} x1="0" y1="-6" x2=".5" y2="250" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={tint(sun)} stopOpacity={0.5} />
          <stop offset=".55" style={tint(sun)} stopOpacity={0.22} />
          <stop offset="1" style={tint(sun)} stopOpacity={0} />
        </linearGradient>
        <radialGradient id={def.id('shiratani-pool')}>
          <stop offset="0" style={tint(sun)} stopOpacity={0.75} />
          <stop offset=".5" style={tint(sun)} stopOpacity={0.3} />
          <stop offset="1" style={tint(sun)} stopOpacity={0} />
        </radialGradient>
      </defs>
      <g style={fade([1, 0.75, 0.4, 0.12, 0][step], 3)}>
        <g>
          {!STILL && <animate attributeName="opacity" values="1;.82;.95;.78;1" dur="9s" repeatCount="indefinite" />}
          {BEAMS.map((b, k) => [1, 0.62, 0.3].map((w) => <path key={`${k}${w}`} d={beam(b, w)} fill={def.url('shiratani-beam')} opacity={0.55} />))}
        </g>
        {POOLS.map(([x, y, rx, ry]) => <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('shiratani-pool')} />)}
        <path d={MOTES} stroke="#FFF2D6" strokeWidth={1.3} strokeLinecap="round" opacity={0.8}>
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;5 9;-2 16;0 0" dur="14s" repeatCount="indefinite" />}
        </path>
      </g>
    </g>
  )
}

/** Névoa do vale: os véus da direita, que avançam no combate, e o banco baixo que assenta na derrota. */
export function Mist({ step }: { step: number }) {
  const def = useDef()
  const settled = step === 4
  return (
    <g>
      <defs>
        <radialGradient id={def.id('shiratani-veil')}>
          <stop offset="0" stopColor={MIST} stopOpacity={0.62} />
          <stop offset=".55" stopColor={MIST} stopOpacity={0.3} />
          <stop offset="1" stopColor={MIST} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('shiratani-bank')} x1="0" y1="232" x2="0" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={MIST} stopOpacity={0} />
          <stop offset=".5" stopColor={MIST} stopOpacity={0.55} />
          <stop offset="1" stopColor={MIST} stopOpacity={0.75} />
        </linearGradient>
        {/* O banco poupa a face da pedra dela até perto da água: clareando a face mais que o alto, o lábio sumia e ela voltava
            a ler em pé diante de um paredão. */}
        <linearGradient id={def.id('shiratani-bank-seat')} x1="0" y1="244" x2="0" y2="296" gradientUnits="userSpaceOnUse">
          <stop offset=".25" stopColor="#000000" />
          <stop offset="1" stopColor="#FFFFFF" />
        </linearGradient>
        <mask id={def.id('shiratani-bank-mask')} maskUnits="userSpaceOnUse" x="0" y="232" width={W} height="70">
          <rect y={232} width={W} height={70} fill="#FFFFFF" />
          <path d={SEAT} fill={def.url('shiratani-bank-seat')} />
        </mask>
      </defs>
      <g style={{ ...fade(RISE[step], 3.5), translate: settled ? '0 44px' : '0 0', transition: 'opacity 3.5s ease, visibility 3.5s, translate 4s ease' }}>
        <g>
          {!STILL && <animateTransform attributeName="transform" type="translate" values="0 0;-14 2;0 0" dur="32s" repeatCount="indefinite" />}
          {VEILS.map(([[x, y], rx, ry], k) => <ellipse key={k} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('shiratani-veil')} style={fade(k < REACH[step] ? 1 : 0, 3)} />)}
        </g>
      </g>
      <rect y={232} width={W} height={70} fill={def.url('shiratani-bank')} mask={def.url('shiratani-bank-mask')} style={fade([0.25, 0.3, 0.4, 0.5, 0.95][step], 4)} />
    </g>
  )
}

/**
 * O assento no combate: sem o sol, o que ainda pega luz é o que olha para o céu. O alto da pedra ganha o frio da névoa e o lábio
 * um fio claro, dos dois lados dela. Por cima do véu, porque ele apagava o alto da pedra e ela lia em pé diante de um paredão.
 */
export function Lip({ step }: { step: number }) {
  const def = useDef()
  return (
    <g style={fade([0, 0.7, 0.85, 1, 0.55][step], 3)}>
      <linearGradient id={def.id('shiratani-seat-sky')} x1="0" y1="232" x2="0" y2="247" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={MIST} stopOpacity={0} />
        <stop offset="1" stopColor={MIST} stopOpacity={0.5} />
      </linearGradient>
      {/* O fio nasce e morre aos poucos: com a mesma força de ponta a ponta, lia como contorno desenhado. */}
      <linearGradient id={def.id('shiratani-lip-sky')} x1="294" y1="0" x2="460" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor={MIST} stopOpacity={0} />
        <stop offset=".12" stopColor={MIST} stopOpacity={0.85} />
        <stop offset=".88" stopColor={MIST} stopOpacity={0.85} />
        <stop offset="1" stopColor={MIST} stopOpacity={0} />
      </linearGradient>
      <path d={SEAT_PLANE} fill={def.url('shiratani-seat-sky')} />
      {/* Das pontas da pedra para dentro: lá o lábio vira para trás, e o fio corria colado ao brilho do musgo. */}
      <path d={smooth(SEAT_TOP.slice(2, -1))} fill="none" stroke={def.url('shiratani-lip-sky')} strokeWidth={1.6} />
    </g>
  )
}

/** Véu do degrau por cima do cenário: morno e ausente na isca, cada vez mais frio e fechado no combate, azul calmo no fim. */
export function Gloom({ step }: { step: number }) {
  const def = useDef()
  const [top, low] = [['#1A1410', '#2A1820', '#1C1830', '#0A101C', '#2E3A4E'][step], ['#140E0A', '#1E1418', '#141424', '#060A12', '#243040'][step]]
  return (
    <g>
      <defs>
        <linearGradient id={def.id('shiratani-gloom')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={tint(top, 3)} />
          <stop offset="1" style={tint(low, 3)} />
        </linearGradient>
        <radialGradient id={def.id('shiratani-vignette')} cx=".52" cy=".45" r=".75">
          <stop offset=".55" stopColor="#05070A" stopOpacity={0} />
          <stop offset="1" stopColor="#05070A" stopOpacity={0.85} />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill={def.url('shiratani-gloom')} style={fade([0, 0.2, 0.36, 0.52, 0.34][step], 3)} />
      <rect width={W} height={H} fill={def.url('shiratani-vignette')} style={fade([0.35, 0.45, 0.6, 0.8, 0.35][step], 3)} />
    </g>
  )
}

