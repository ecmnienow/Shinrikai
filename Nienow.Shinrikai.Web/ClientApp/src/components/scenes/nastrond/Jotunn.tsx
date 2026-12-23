import { blob, noise, num, pt, samples, STILL, type Pt } from '../../battle/art'
import { Still } from '../Still'
import { Crow } from './Birds'
import { BLOOD, BONE, curve, FLESH, oozes, tube, type Spine } from './layout'

/*
 * A cabeça do gigante, mais adiante na margem que as costelas dele: enterrada até a boca, meio esfolada, com o couro
 * cabeludo arrancado de um lado e o crânio roído, um olho pendurado, que um corvo puxa, e as lanças de quem tentou
 * matá-lo antes. Na versão censurada é só o crânio, com musgo. A base fica na origem.
 */
export const JOTUNN_DEFS = (
  <>
    <linearGradient id="nastrond-jotunn" x1="0" y1="0" x2="1" y2=".5">
      <stop offset="0" stopColor="#A3B7A6" />
      <stop offset=".4" stopColor="#5E7268" />
      <stop offset="1" stopColor="#1E2A27" />
    </linearGradient>
    <radialGradient id="nastrond-eyeball" cx=".35" cy=".35">
      <stop offset="0" stopColor="#FBF6E0" />
      <stop offset=".6" stopColor="#D3C4A0" />
      <stop offset="1" stopColor="#7A4A3A" />
    </radialGradient>
  </>
)

const HEAD = 'M-47 4C-54 -12 -56 -34 -48 -53C-40 -71 -19 -82 4 -81C29 -80 48 -65 52 -44C56 -26 52 -10 47 4Z'
// Linha do rasgo no couro cabeludo: um caminho torto, com passos e recuos desiguais.
const TEAR: Pt[] = [[6, -81], [3.6, -76], [6.4, -72], [4.4, -67], [9, -63.6], [8.4, -58.6], [13.6, -57], [17, -59.4], [19.6, -54.6], [25, -52.6], [26.4, -48.4], [31.4, -49.8], [34.6, -45.4], [38.4, -46], [41, -41.4], [46.4, -40.4], [48.6, -36.6], [52.8, -35]]
const EDGE = curve(TEAR)
const PLATE = `${EDGE}C53 -38 52.6 -41 52 -44C48 -65 29 -80 6 -81Z`
// O furo roído: contorno lascado, a espessura do osso e o fundo.
const chipped = (rx: number, ry: number, seed: number) => `M${Array.from({ length: 19 }, (_, k) => {
  const a = (k / 19) * Math.PI * 2
  const r = 0.72 + noise(seed + k) ** 1.6 * 0.6
  return `${num(31 + Math.cos(a) * rx * r)} ${num(-66 + Math.sin(a) * ry * r)}`
}).join('L')}Z`
const [CHIP, HOLE] = [chipped(12, 10, 25500), chipped(9, 7.2, 25520)]
const FISSURES = 'M20 -68L15 -71L12 -69L9.6 -71M41 -62L45 -57L44 -52L47.6 -48M31 -57L29.6 -53.6M34 -75L37 -77M15 -71L14 -75'
const BROW = 'M-47 -41C-37 -51 -22 -50 -12 -42C-6 -39 1 -39 7 -42C17 -50 32 -49 45 -39L43 -32C31 -39 19 -40 9 -33C3 -30 -5 -30 -11 -33C-21 -40 -34 -40 -45 -32Z'
const SOCKET = 'M-37 -31C-35 -38 -20 -39 -15 -31C-15 -24 -22 -21 -27 -21.6C-33 -22 -37 -26 -37 -31Z'
// O outro olho: fundo, a pálpebra caída e só um fio do branco, já leitoso.
const HOLLOW = 'M10 -33C15 -40 36 -41 43 -31C41 -23 33 -19 25 -19.6C16 -20 10 -26 10 -33Z'
const LID = 'M13 -31C18 -37 34 -38 39 -30C35 -27.6 30 -26.6 26 -26.6C21 -26.6 16 -28 13 -31Z'
const SLIVER = 'M15 -29.4C20 -26.6 32 -26.4 37.6 -28.8C33 -23.8 20 -23.4 15 -29.4Z'
const NOSE = 'M-7 -34C-8 -26 -15 -19 -13 -13C-9 -8 4 -8 10 -13C12 -19 6 -26 5 -34Z'
const CAVITY = 'M-7 -17C-7 -22 -3 -26 -0.6 -28C2 -25 5 -21 4 -16C3 -13 1 -15 -1 -12C-3 -14 -6 -13 -7 -17Z'
// A bochecha sem pele: o músculo em leque e o osso da face.
const CHEEK = 'M-52 -30C-44 -28 -37 -20 -33 -12C-30 -7 -28 -2 -27 4H-47C-54 -8 -55 -20 -52 -30Z'
const STRANDS = samples(9).map((u) => `M${num(-50 + u * 14)} ${num(-28 + u * 14)}C${num(-46 + u * 10)} ${num(-18 + u * 10)} ${num(-44 + u * 12)} ${num(-6 + u * 4)} ${num(-45 + u * 16)} 4`).join('')
const ZYGOMA = 'M-52 -27C-44 -29 -36 -25 -30 -20L-32 -15C-38 -20 -45 -22 -52 -21Z'
const GUMS = 'M-25 -6C-14 -11 14 -11 28 -6L27 4H-25Z'
const TEETH = Array.from({ length: 11 }, (_, k) => {
  const x = -23.6 + k * 4.7
  const top = -6.4 - Math.sin((k / 10) * Math.PI) * 2.6
  // Um quebrado e um que falta.
  if (k === 3) return ''
  return k === 7 ? `M${num(x)} ${num(top)}L${num(x + 1)} ${num(top + 5)}L${num(x + 2.4)} ${num(top + 3.4)}L${num(x + 4)} ${num(top + 6)}L${num(x + 4.2)} ${num(top)}Z` : `M${num(x)} ${num(top)}Q${num(x - 0.3)} ${num(top + 7)} ${num(x + 0.4)} 4H${num(x + 3.8)}Q${num(x + 4.5)} ${num(top + 7)} ${num(x + 4.2)} ${num(top)}Q${num(x + 2.1)} ${num(top - 1.8)} ${num(x)} ${num(top)}Z`
}).join('')
const WRINKLES = 'M-40 -56C-28 -62 -14 -62 -4 -57M-36 -62C-26 -67 -14 -67 -6 -64M-10 -40L-8 -47M-2 -39L-2 -46M16 -20C24 -18 32 -19 38 -23M14 -8C20 -14 28 -16 38 -14M-14 -12C-18 -8 -20 -6 -23 -5M12 -12C17 -9 21 -7 26 -6'
const EAR = 'M51 -38C58 -44 65 -39 63 -29C62 -21 56 -16 52 -19Z'
const BEARD = Array.from({ length: 12 }, (_, k) => {
  const x = k < 6 ? -44 + k * 3.4 : 25 + (k - 6) * 3.8
  const [w, len, dx] = [1.8 + noise(25000 + k) * 1.4, 9 + noise(25030 + k) * 8, (noise(25060 + k) - 0.5) * 7]
  return `M${num(x - w)} -4C${num(x - w)} ${num(-4 + len * 0.5)} ${num(x + dx)} ${num(-4 + len * 0.7)} ${num(x + dx)} ${num(-4 + len)}C${num(x + dx + 1)} ${num(-4 + len * 0.6)} ${num(x + w)} ${num(-4 + len * 0.4)} ${num(x + w)} -4Z`
}).join('')
// Mechas grossas que escorrem pelo lado, para fora do rosto.
const LOCKS = Array.from({ length: 11 }, (_, k) => {
  const u = k / 10
  const [x, y] = [-50 + u * 40, -46 - Math.sin(u * 1.45) * 34]
  const [tx, ty] = [-66 + u * 12 + noise(25100 + k) * 7, -14 + noise(25130 + k) * 18]
  const w = 3 + noise(25160 + k) * 3
  return {
    body: `M${num(x - w)} ${num(y + 2)}C${num(x - 16)} ${num(y + 8)} ${num(tx - 6)} ${num(ty - 26)} ${num(tx)} ${num(ty)}C${num(tx + 4)} ${num(ty - 22)} ${num(x - 8)} ${num(y + 14)} ${num(x + w)} ${num(y)}Z`,
    shine: `M${num(x)} ${num(y + 2)}C${num(x - 12)} ${num(y + 10)} ${num(tx - 2)} ${num(ty - 26)} ${num(tx + 0.4)} ${num(ty - 6)}`,
  }
})
const LIVID = [[-20, -62, 12], [24, -12, 10], [40, -50, 7], [-8, -72, 9], [32, -20, 8]].map(([x, y, r], k) => blob([x, y], r, r * 0.6, 25180 + k * 13, 0.6)).join('')
const NERVE: Spine = [[-26, -27, 1.6], [-28, -19, 1.2], [-33, -12, 1], [-37, -7, 1.2]]
const EYE: Pt = [-39, -1]

const SPEARS: [Pt, Pt][] = [[[-14, -70], [-42, -122]], [[20, -76], [44, -128]], [[46, -30], [92, -66]]]
const shaft = ([[a, b], [c, d]]: [Pt, Pt]) => `M${a} ${b}L${c} ${d}`
// Na versão censurada, o mesmo crânio, já limpo: as fontes fundas, as suturas e o musgo.
const TEMPLES = 'M-49 -46C-42 -44 -40 -34 -44 -24C-50 -26 -54 -36 -49 -46ZM49 -44C43 -42 42 -32 45 -24C51 -26 54 -36 49 -44Z'
const SUTURES = 'M-30 -66l4 3l3 -4l4 4l4 -4l3 5l4 -4l4 3l4 -4l4 4l3 -3M-2 -79l2 5l-3 3l3 4l-2 5M16 -20C24 -16 32 -18 40 -24M-16 -18C-24 -14 -34 -16 -42 -22'
const TUFTS = [[-30, -73, 9], [-20, -78, 11], [-8, -81, 10], [6, -82, 8], [22, -77, 7], [-44, -56, 6], [47, -58, 6]].map(([x, y, r], k) => Array.from({ length: 7 }, (_, i) => {
  const [dx, w] = [(i / 6 - 0.5) * r * 1.7, r * (0.26 + noise(25200 + k * 9 + i) * 0.2)]
  return blob([x + dx, y + Math.abs(dx) * 0.14 + (noise(25220 + k * 9 + i) - 0.5) * 2], w, w * 0.8, 25240 + k * 20 + i * 3, 0.5)
}).join('')).join('')
// Barbas de musgo: pontas finas que saem de baixo dos tufos.
const MOSS_THREADS = [[-32, -69], [-25, -72], [-17, -73], [-10, -76], [-3, -77], [6, -77], [22, -72], [-45, -51], [47, -53]].map(([x, y], k) => `M${x - 1.6} ${y}Q${num(x - 0.8 + noise(25300 + k))} ${num(y + 6)} ${num(x + (noise(25310 + k) - 0.5) * 2)} ${num(y + 8 + noise(25320 + k) * 9)}Q${num(x + 1.2)} ${num(y + 5)} ${x + 1.8} ${y}Z`).join('')

export function Jotunn({ at, gore }: { at: Pt; gore: boolean }) {
  return (
    <g transform={`translate(${pt(at)})`} strokeLinejoin="round" strokeLinecap="round">
      <Still name={`nastrond-jotunn-${gore}`} box={[-76, -132, 176, 150]}>
        <ellipse cx={0} cy={3} rx={78} ry={9} fill="url(#nastrond-heap-shade)" />
        <path d={SPEARS.map(shaft).join('')} stroke="#0B0E09" strokeWidth={3} />
        <path d={SPEARS.map(shaft).join('')} stroke="#6E5C3E" strokeWidth={1.6} />
        {gore ? (
          <>
            <path d={EAR} fill="url(#nastrond-jotunn)" stroke="#0B0E09" strokeWidth={1} />
            <path d="M54 -36C58 -38 61 -34 59 -29M57 -19a3.4 3.4 0 1 0 0.1 0" fill="none" stroke="#C9A66A" strokeWidth={1.1} />
            <path d={HEAD} fill="url(#nastrond-jotunn)" stroke="#0B0E09" strokeWidth={1.4} />
            <path d="M47 4C52 -10 56 -26 52 -44C48 -56 42 -66 32 -73C40 -58 42 -40 36 -24C32 -12 26 -4 22 4Z" fill="#070B0A" opacity={0.42} />
            <path d={PLATE} fill="url(#nastrond-ivory)" stroke="#0B0E09" strokeWidth={0.9} />
            {/* A borda do couro: a sombra no osso, a carne e, só do lado da pele, a gordura. */}
            <path d={EDGE} fill="none" stroke="#1A0607" strokeWidth={3.4} opacity={0.5} transform="translate(1.6 -0.8)" />
            <path d={EDGE} fill="none" stroke={FLESH.body} strokeWidth={2.4} />
            <path d={EDGE} fill="none" stroke="#C9A66A" strokeWidth={0.9} strokeDasharray="5 1.6 8 2.4" transform="translate(-1.4 0.9)" opacity={0.8} />
            <path d={CHIP} fill={BONE.lit} stroke={BONE.dark} strokeWidth={0.6} />
            <path d={HOLE} fill="#160405" stroke="#3E1A14" strokeWidth={0.9} />
            <path d={FISSURES} fill="none" stroke={BONE.deep} strokeWidth={0.9} />
            <path d={WRINKLES} fill="none" stroke="#1E2A27" strokeWidth={1.1} opacity={0.75} />
            <path d={BROW} fill="#141C1A" opacity={0.6} />
            <path d="M-46 -42C-37 -51 -22 -50 -12 -42C-6 -39 1 -39 7 -42C17 -50 30 -49 42 -42" fill="none" stroke="#D3E6D0" strokeWidth={1.2} opacity={0.7} />
            <path d={CHEEK} fill="url(#nastrond-meat)" stroke={FLESH.deep} strokeWidth={1.1} />
            <path d={STRANDS} fill="none" stroke={FLESH.deep} strokeWidth={1.1} opacity={0.75} />
            <path d={STRANDS} fill="none" stroke={FLESH.rim} strokeWidth={0.5} opacity={0.6} transform="translate(-1 0)" />
            <path d={ZYGOMA} fill="url(#nastrond-ivory)" stroke={FLESH.deep} strokeWidth={0.8} />
            <path d={SOCKET} fill="#140405" stroke={FLESH.body} strokeWidth={1.8} />
            <path d={LIVID} fill="#5A3E48" opacity={0.3} />
            <path d={HOLLOW} fill="#0E1413" opacity={0.7} />
            <path d={LID} fill="#53665D" stroke="#0B0E09" strokeWidth={0.8} />
            <path d={SLIVER} fill="#B7BBA2" stroke="#2A0E0C" strokeWidth={0.8} />
            <path d="M15 -33C20 -36.4 32 -36.6 37 -32M14 -23C19 -18.6 32 -18.4 38 -23M17 -20C22 -16.6 30 -16.8 34 -19" fill="none" stroke="#0E1413" strokeWidth={0.9} opacity={0.8} />
            <path d={NOSE} fill="url(#nastrond-jotunn)" stroke="#1E2A27" strokeWidth={0.9} />
            <path d={CAVITY} fill="#140405" stroke={BONE.lit} strokeWidth={1.1} />
            <path d={GUMS} fill="#4A1214" stroke="#0B0E09" strokeWidth={0.9} />
            <path d={TEETH} fill="#D9CFA4" stroke="#2A1A10" strokeWidth={0.7} />
            <path d={oozes([[-34, -24], [-24, -22], [-18, -25], [-2, -12], [2, -13], [22, -47], [33, -42], [43, -39], [12, -56]], 20, 1.5, 25300)} fill={BLOOD.body} />
            <path d={tube(NERVE, 25320, 0.2).body} fill="#B4402E" stroke={FLESH.deep} strokeWidth={0.6} />
            <circle cx={EYE[0]} cy={EYE[1]} r={7} fill="url(#nastrond-eyeball)" stroke="#1A0A08" strokeWidth={0.9} />
            <circle cx={EYE[0] - 2.4} cy={EYE[1] + 1} r={2.8} fill="#5E7A72" />
            <circle cx={EYE[0] - 2.6} cy={EYE[1] + 1} r={1.3} fill="#0A0A0A" />
            <path d="M-34 -5q-2 2 -2.4 5M-36 4q1 -2 -0.6 -3.4M-42 -6q-1 2 0.4 3.4" fill="none" stroke="#B4302A" strokeWidth={0.5} />
          </>
        ) : (
          <>
            <path d={HEAD} fill="url(#nastrond-ivory)" stroke="#0B0E09" strokeWidth={1.5} />
            <path d="M47 4C52 -10 56 -26 52 -44C48 -56 42 -66 32 -73C40 -58 42 -40 36 -24C32 -12 26 -4 22 4Z" fill="#0B0E09" opacity={0.4} />
            <path d={TEMPLES} fill={BONE.deep} opacity={0.6} />
            <path d={SUTURES} fill="none" stroke={BONE.dark} strokeWidth={0.9} opacity={0.8} />
            <path d={BROW} fill={BONE.deep} opacity={0.55} />
            <path d="M-46 -42C-37 -51 -22 -50 -12 -42C-6 -39 1 -39 7 -42C17 -50 30 -49 42 -42M-44 -58C-34 -72 -18 -77 -2 -77" fill="none" stroke={BONE.rim} strokeWidth={1.4} opacity={0.8} />
            <path d={SOCKET} fill="#070907" stroke={BONE.dark} strokeWidth={1.4} transform="translate(-6 -6) scale(1.2)" />
            <path d={HOLLOW} fill="#070907" stroke={BONE.dark} strokeWidth={1.4} />
            <path d={CAVITY} fill="#070907" stroke={BONE.dark} strokeWidth={1.2} transform="translate(0 6) scale(1.3)" />
            {/* As maçãs do rosto: a luz em cima do arco e a cova embaixo. */}
            <path d="M-50 -16C-42 -13 -34 -12 -26 -15C-28 -7 -36 -2 -46 -3C-49 -7 -50 -12 -50 -16ZM50 -14C43 -11 34 -11 27 -14C28 -7 36 -2 46 -3C49 -6 50 -10 50 -14Z" fill={BONE.deep} opacity={0.6} />
            <path d="M-51 -20C-43 -16 -34 -15 -25 -18M50 -18C43 -14 34 -14 26 -17" fill="none" stroke={BONE.rim} strokeWidth={1.5} strokeLinecap="round" opacity={0.75} />
            <path d={GUMS} fill={BONE.deep} />
            <path d={TEETH} fill={BONE.lit} stroke="#0B0E09" strokeWidth={0.7} />
            <path d={CHIP} fill={BONE.lit} stroke={BONE.dark} strokeWidth={0.6} />
            <path d={HOLE} fill="#070907" stroke={BONE.deep} strokeWidth={0.8} />
            <path d={FISSURES} fill="none" stroke={BONE.deep} strokeWidth={0.9} />
            <path d={MOSS_THREADS} fill="#3F5A32" />
            <path d={TUFTS} fill="#4A6A3A" stroke="#24361E" strokeWidth={0.6} paintOrder="stroke" />
            <path d={TUFTS} fill="#86A86A" transform="translate(-0.7 -1.1)" opacity={0.55} />
          </>
        )}
        {gore && <path d={LOCKS.map((l) => l.body).join('')} fill="#2C3935" stroke="#0B0E09" strokeWidth={0.8} />}
        {gore && <path d={LOCKS.map((l) => l.shine).join('')} fill="none" stroke="#A9C2B4" strokeWidth={0.8} opacity={0.6} />}
        {gore && <path d={BEARD} fill="#35443F" stroke="#0B0E09" strokeWidth={0.7} />}
        <path d={`${curve(samples(10).map((u, k): Pt => [-82 + u * 164, 2 + (noise(25350 + k) - 0.5) * 4]))}V18H-82Z`} fill="#141C18" />
      </Still>
      {/* O corvo que puxa o olho, e o que rói o alto. */}
      <g>
        {!STILL && gore && <animateTransform attributeName="transform" type="rotate" values="0 -62 2;0 -62 2;7 -62 2;-1 -62 2;0 -62 2" keyTimes="0;0.5;0.62;0.72;1" dur="3.4s" repeatCount="indefinite" />}
        <Crow at={[-58, 3]} flip k={0.95} seed={25400} />
      </g>
      <Crow at={[34, -72]} k={0.95} seed={25410} />
      <Crow at={[-4, -80]} flip k={0.85} seed={25420} />
    </g>
  )
}
