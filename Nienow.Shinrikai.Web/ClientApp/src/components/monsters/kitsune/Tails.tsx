import type { CSSProperties } from 'react'
import { at, frame, noise, num, pt, samples, useDef, type Pt } from '../../battle/art'
import { BLOOD, DUSK, FOXFIRE, FUR, GLOW, MOONLIGHT, TAIL_ROOT, TAILS, UNDERCOAT } from './coat'
import { blade } from './fur'

const RUST = '#C9683C'
const SOOT = '#2C2430'

/**
 * Cauda de raposa: espinha curva (raiz na origem, ponta para cima arqueando para trás) com meia largura por ponto,
 * estreita na raiz, cheia no meio e afinando num pincel. Tudo é medido ao longo dela (t, 0 na raiz e 1 na ponta) e através
 * (side, de -1 a 1); as lâminas de pelo seguem a espinha e convergem para a ponta, como no pelo comprido de verdade.
 */
function makeTail(length: number, bend: number, width: number, seed: number) {
  const spine: Pt[] = [[0, 0], [-8, -length * 0.35], [bend * 0.2, -length * 0.72], [bend, -length]]
  const half = (t: number) => (t >= 1 ? 0 : width * Math.pow(Math.sin(Math.PI * t), 0.6) + 6 * (1 - t))
  const p = (t: number, side: number): Pt => {
    const [x, y] = at(spine, t)
    const { nx, ny } = frame(spine, t)
    return [x + nx * half(t) * side, y + ny * half(t) * side]
  }
  // Direção do pelo: a da espinha, fechando para o eixo na metade da ponta e abrindo na da raiz.
  const lay = (t: number, side: number) => {
    const { tx, ty } = frame(spine, t)
    return (Math.atan2(ty, tx) * 180) / Math.PI + side * (18 - 44 * t)
  }
  const grow = (t: number, side: number, len: number, w: number, turn = 0) => blade(...p(t, side), lay(t, side) + turn, len, w, side * -0.12)
  const contour = (side: number) => samples(22).map((t) => pt(p(t * 0.985, side * 0.94)))
  const outline = `M${contour(-1).join('L')}L${pt(p(1, 0))}L${contour(1).reverse().join('L')}Z`

  // Borda: mechas que nascem dentro dela, mais compridas no meio da cauda, e fios soltos que passam das mechas.
  const rim = [-1, 1].map((side) => Array.from({ length: 54 }, (_, k) => {
    const i = seed + k * 3 + side * 7
    const t = 0.02 + (k / 54) * 0.95
    const body = Math.sin(Math.PI * Math.min(1, t * 1.06))
    return grow(t, side * (0.8 + noise(i) * 0.12), 13 + 14 * body * (0.6 + noise(i + 1) * 0.8), 3.2 + noise(i + 2) * 2.4, side * (4 + noise(i + 3) * 13))
  }).join('')).join('')
  const stray = [-1, 1].map((side) => Array.from({ length: 20 }, (_, k) => {
    const i = seed + 500 + k * 5 + side * 11
    return grow(0.08 + (k / 20) * 0.86, side * 0.86, 24 + noise(i) * 16, 0.7, side * (10 + noise(i + 1) * 16))
  }).join('')).join('')

  // Miolo: fileiras de lâminas da raiz à ponta, separadas pelo tom. O lado +1 é o da lua nas caudas de pé.
  const tones = { deep: '', dark: '', light: '', bright: '', rust: '', pale: '' }
  for (let row = 0; row < 30; row++) {
    for (let k = 0; k < 9; k++) {
      const i = seed * 31 + row * 13 + k * 101
      const t = row / 30 + noise(i) * 0.04
      const side = -1.04 + (k + noise(i + 1)) * 0.231
      const len = 13 + 11 * Math.sin(Math.PI * t) * (0.6 + noise(i + 2) * 0.7)
      const tone = noise(i + 3)
      const turn = (noise(i + 4) - 0.5) * 12
      if (tone < 0.12) tones.deep += grow(t, side, len * 1.2, 3.4, turn)
      else if (tone < 0.44) tones.dark += grow(t, side, len, 1, turn)
      else if (tone < 0.84) tones.light += grow(t, side, len, 1.2, turn)
      else tones.bright += grow(t, side, len * 1.5, 0.7, turn)
      // A cor da ponta entra em mechas no branco, e o branco nela, em vez de acabar numa linha.
      if (t > 0.5 && t < 0.94 && noise(i + 5) < (t - 0.42) * 1.5) tones.rust += grow(t, side, len * 1.1, 1.7, turn)
      if (t > 0.6 && t < 0.86 && noise(i + 6) < 0.16) tones.pale += grow(t, side, len * 1.2, 1.5, turn)
    }
  }
  // Mechas maiores que se abrem na curva: cada uma com a sombra que deita na de baixo.
  const parted = [0.2, 0.34, 0.46, 0.58, 0.7].flatMap((t, k) => [-0.5, 0.05, 0.55].map((side, j) => ({ t: t + noise(seed + k * 7 + j) * 0.08, side: side + (noise(seed + k * 11 + j) - 0.5) * 0.3 })))
  const locks = {
    shade: parted.map(({ t, side }) => grow(t, side + 0.06, 30, 6.4, 3)).join(''),
    body: parted.map(({ t, side }) => grow(t, side, 30, 5.4)).join(''),
    glint: parted.map(({ t, side }) => grow(t + 0.01, side - 0.05, 27, 1.1, -2)).join(''),
  }
  // Ponta chamuscada e o talho no meio, que aparecem com o dano.
  // Feixe de count fios sorteados num trecho da cauda: [início, fim] ao longo dela, meia abertura, [menor, maior] comprimento.
  const bundle = (count: number, [t0, t1]: Pt, [s0, s1]: Pt, [l0, l1]: Pt, w: number, turn: number, salt: number) => Array.from({ length: count }, (_, k) => {
    const i = seed + salt + k
    return grow(t0 + noise(i) * (t1 - t0), s0 + noise(i + 40) * (s1 - s0), l0 + noise(i + 80) * (l1 - l0), w, (noise(i + 120) - 0.5) * turn)
  }).join('')
  const soot = bundle(34, [0.76, 0.98], [-0.8, 0.8], [10, 20], 1.5, 30, 700)
  const cut = {
    stain: bundle(20, [0.4, 0.52], [0.1, 0.7], [12, 22], 1.8, 20, 860),
    claws: [0, 1, 2].map((k) => grow(0.34 + k * 0.05, -0.1 + k * 0.12, 30 - k * 4, 1.6 - k * 0.3, 24)).join(''),
  }
  // Pincel da ponta: gira sozinho, atrasado em relação à cauda, e é o que tira dela o ar de peça rígida.
  const plume = {
    root: p(0.76, 0),
    hair: bundle(26, [0.76, 0.94], [-0.7, 0.7], [16, 30], 2, 16, 1100),
    glint: bundle(14, [0.74, 0.9], [-0.7, 0.7], [22, 36], 0.7, 18, 1260),
  }
  return { outline, rim, stray, tones, locks, plume, soot, cut, tip: p(1, 0) }
}

// Três formatos (comprimento, arco, largura) alternados, para as caudas não parecerem cópias em leque.
const SHAPES = [makeTail(150, 30, 25, 11), makeTail(142, 12, 22, 37), makeTail(156, 40, 24, 59)]

const spread = (count: number) => Array.from({ length: count }, (_, i) => (count === 1 ? 50 : -6 + (i * 90) / (count - 1) + (noise(i + 3) - 0.5) * 6))
// Raízes espalhadas pela garupa, não num ponto só.
const placed = (angle: number, i: number) =>
  `translate(${num(TAIL_ROOT[0] + (noise(i + 11) - 0.5) * 12)} ${num(TAIL_ROOT[1] + (noise(i + 13) - 0.5) * 8)}) rotate(${num(angle)}) scale(${num(0.9 + noise(i + 7) * 0.12)})`

export function TailDefs() {
  const def = useDef()
  return (
    <>
      <linearGradient id={def.id('kitsune-tail-side')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={DUSK} stopOpacity={0.5} />
        <stop offset=".4" stopColor={DUSK} stopOpacity={0.1} />
        <stop offset=".68" stopColor="#FFFFFF" stopOpacity={0.3} />
        <stop offset="1" stopColor={DUSK} stopOpacity={0.16} />
      </linearGradient>
      {/* Nas caudas deitadas o lado da lua é o outro. */}
      <linearGradient id={def.id('kitsune-tail-flat')} x1="1" y1="0" x2="0" y2="0">
        <stop offset="0" stopColor={DUSK} stopOpacity={0.56} />
        <stop offset=".4" stopColor={DUSK} stopOpacity={0.12} />
        <stop offset=".7" stopColor="#FFFFFF" stopOpacity={0.3} />
        <stop offset="1" stopColor={DUSK} stopOpacity={0.12} />
      </linearGradient>
      <linearGradient id={def.id('kitsune-tail-root')} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#3A3450" stopOpacity={0.62} />
        <stop offset=".22" stopColor={DUSK} stopOpacity={0.22} />
        <stop offset=".42" stopColor={DUSK} stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('kitsune-tail-tip')} x1="0" y1="1" x2="0" y2="0">
        <stop offset=".5" stopColor="#E2A078" stopOpacity={0} />
        <stop offset=".78" stopColor="#D8783F" stopOpacity={0.34} />
        <stop offset=".93" stopColor="#9D3E22" stopOpacity={0.72} />
        <stop offset="1" stopColor="#5E2016" stopOpacity={0.9} />
      </linearGradient>
      <linearGradient id={def.id('kitsune-tail-plume')} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#E9B48E" stopOpacity={0.7} />
        <stop offset=".5" stopColor="#C2602F" stopOpacity={0.8} />
        <stop offset="1" stopColor="#6E2616" />
      </linearGradient>
      <linearGradient id={def.id('kitsune-tail-blaze')} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#EAF8FF" stopOpacity={0.9} />
        <stop offset=".4" stopColor="#8FD0FF" stopOpacity={0.8} />
        <stop offset="1" stopColor="#2F74CF" stopOpacity={0} />
      </linearGradient>
      <radialGradient id={def.id('kitsune-tail-spark')}>
        <stop offset="0" stopColor={FOXFIRE} stopOpacity={0.6} />
        <stop offset="1" stopColor={FOXFIRE} stopOpacity={0} />
      </radialGradient>
    </>
  )
}

/** Uma cauda (raiz na origem, ponta para cima); flat é a deitada, que recebe o luar pelo outro lado. */
export function TailArt({ s, i, flat = false }: { s: number; i: number; flat?: boolean }) {
  const def = useDef()
  const { outline, rim, stray, tones, locks, soot, cut } = SHAPES[i % SHAPES.length]
  const coat = outline + rim
  const singed = s >= 1 && i % 3 === 1
  const slashed = s >= 2 && i === 2
  return (
    <>
      {/* Sombra que esta cauda deita na de trás: é o que separa uma da outra no leque. */}
      <path d={coat} fill="#1E1A34" opacity={0.2} transform="translate(-4 3)" />
      <path d={stray} fill={FUR[s]} opacity={0.8} />
      <path d={coat} fill={FUR[s]} />
      <path d={tones.deep} fill={DUSK} opacity={0.14} />
      <path d={tones.dark} fill={UNDERCOAT} opacity={0.34} />
      <path d={locks.shade} fill={DUSK} opacity={0.16} />
      <path d={locks.body} fill={FUR[s]} opacity={0.5} />
      <path d={tones.light} fill="#FFFFFF" opacity={0.55} />
      <path d={outline} fill={def.url(flat ? 'kitsune-tail-flat' : 'kitsune-tail-side')} />
      <path d={coat} fill={def.url('kitsune-tail-tip')} />
      <path d={tones.rust} fill={RUST} opacity={0.3} />
      <path d={tones.pale} fill={FUR[s]} opacity={0.6} />
      <path d={outline} fill={def.url('kitsune-tail-root')} />
      <path d={locks.glint} fill="#FFFFFF" opacity={0.5} />
      <path d={tones.bright} fill={MOONLIGHT} opacity={s === 4 ? 0.3 : 0.6} />
      {singed && <path d={soot} fill={SOOT} opacity={0.4 + 0.12 * s} />}
      {slashed && (
        <>
          <path d={cut.stain} fill="#A8443A" opacity={0.5} />
          <path d={cut.claws} fill={BLOOD} />
        </>
      )}
    </>
  )
}

/** Só o contorno do leque de caudas da faixa, para as sombras. */
export const TailShapes = ({ s }: { s: number }) => (
  <>{spread(TAILS[s]).map((angle, i) => <path key={i} d={SHAPES[i % SHAPES.length].outline} transform={placed(angle, i)} />)}</>
)

// Onde uma cauda se foi, a raiz fica chamuscada na beira da garupa.
const STUBS = [0, 1, 2, 3].map((k) => {
  const [x, y] = [TAIL_ROOT[0] + 8 + k * 4, TAIL_ROOT[1] - 5 + k * 6.4]
  return {
    x, y,
    burnt: Array.from({ length: 12 }, (_, j) => {
      const i = 9801 + k * 20 + j
      return blade(x + (noise(i) - 0.5) * 7, y + (noise(i + 200) - 0.5) * 5, -52 + k * 30 + 60 * (noise(i + 400) - 0.5), 5 + 5 * noise(i + 600), 1.5)
    }).join(''),
  }
})

export function TailStubs({ s }: { s: number }) {
  return (
    <>
      {STUBS.slice(0, s).map(({ x, y, burnt }) => (
        <g key={num(x)}>
          <path d={burnt} fill="#6A5248" opacity={0.5} />
          <path d={`M${num(x - 1.6)} ${num(y + 0.8)}Q${num(x)} ${num(y - 1.4)} ${num(x + 1.8)} ${num(y + 0.4)}`} fill="none" stroke="#8E3A2A" strokeWidth={0.9} strokeLinecap="round" />
        </g>
      ))}
    </>
  )
}

/** O leque de caudas; before é quantas havia antes do último golpe: as perdidas se desfazem em fogo azul e as que voltam brotam. */
export function Tails({ s, before }: { s: number; before: number }) {
  const def = useDef()
  const count = TAILS[s]
  const angles = s === 4 ? [100] : spread(count)
  return (
    <>
      {before > count && (
        <g key={count}>
          {spread(before).filter((_, i) => i % Math.ceil(before / (before - count)) === 0).slice(0, before - count).map((angle, i) => (
            <g key={angle} transform={placed(angle, i)}>
              <g className="kitsune-tail-burn" style={{ '--i': i } as CSSProperties}>
                <path d={SHAPES[i % 3].outline + SHAPES[i % 3].rim} fill={def.url('kitsune-tail-blaze')} />
                <path d={SHAPES[i % 3].tones.bright} fill="#FFFFFF" opacity={0.8} />
              </g>
            </g>
          ))}
        </g>
      )}
      {angles.map((angle, i) => {
        const { tip: [x, y], plume } = SHAPES[i % SHAPES.length]
        const { root } = plume
        return (
          <g key={i} transform={placed(angle, i)}>
            <g className={before < count && i >= before ? 'kitsune-tail-sprout' : undefined}>
              <g className="kitsune-tail" style={{ animationDelay: `${-i * 0.18}s` }}>
                <TailArt s={s} i={i} flat={angle > 42} />
                <g className="kitsune-plume" style={{ transformOrigin: `${num(root[0])}px ${num(root[1])}px`, animationDelay: `${-i * 0.18 - 0.4}s` }}>
                  <path d={plume.hair} fill={def.url('kitsune-tail-plume')} />
                  <path d={plume.glint} fill={MOONLIGHT} opacity={s === 4 ? 0.2 : 0.5} />
                </g>
                {/* O kitsunebi nasce na ponta das caudas: um resto dele fica aceso ali. */}
                {GLOW[s] > 0 && i % 2 === 0 && (
                  <g transform={`translate(${num(x)} ${num(y)})`} opacity={GLOW[s]}>
                    <circle r="15" fill={def.url('kitsune-tail-spark')} />
                    <circle className="kitsune-tail-ember" r="1.2" fill="#D8F1FF" style={{ '--delay': `${-i * 0.7}s` } as CSSProperties} />
                  </g>
                )}
              </g>
            </g>
          </g>
        )
      })}
    </>
  )
}
