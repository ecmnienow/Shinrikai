import { at, blob, glide, noise, num, samples, useDef, type Pt } from '../../battle/art'
import { KAGARIBI, MOON_SHADOW, type Garden } from './layout'

const GROUND = 'M0 238C120 233 260 241 400 236C520 232 600 238 680 236V330H0Z'
// Areia branca rastelada em ondas, mais juntas ao longe.
const RAKE = samples(9).slice(1).map((u) => {
  const y = 240 + u * u * 88
  return `M0 ${num(y)}${[1, 2, 3, 4, 5, 6].map((n) => `Q${n * 113 - 56} ${num(y + (n % 2 ? 2.4 : -2.4) * (1 + u))} ${n * 113} ${num(y)}`).join('')}`
}).join('')
export const ROCKS = 'M210 300L222 286L240 284L252 296Z M600 302L612 290L632 292L640 304Z M8 300L20 290L36 294L40 304Z'
// Aresta de cima das pedras, onde bate a luz da lua.
export const ROCK_LIGHT = 'M211 299L222 286L240 284M601 301L612 290L632 292M9 299L20 290L36 294'

// Força do luar no chão: as nuvens cobrem a lua a partir de 50% e as sombras projetadas esmaecem com ela.
const MOONLIGHT = [1, 0.85, 0.45, 0.2, 0]
const SHADOW = '#2A2C4A'
const oval = (x: number, y: number, rx: number, ry: number) => `M${num(x - rx)} ${num(y)}a${num(rx)} ${num(ry)} 0 1 0 ${num(rx * 2)} 0a${num(rx)} ${num(ry)} 0 1 0 ${num(-rx * 2)} 0Z`
// Ponta da sombra de um ponto a h de altura sobre o chão em (x, y).
const cast = (x: number, y: number, h: number): Pt => [x + MOON_SHADOW[0] * h, y + MOON_SHADOW[1] * h]

// Pé da galeria: a borda de cima da areia (os dois trechos do GROUND) e, rente a ela, o amaochi-ishi, a faixa de
// seixos de rio que recebe a água da goteira do beiral.
const EDGE: Pt[][] = [[[0, 238], [120, 233], [260, 241], [400, 236]], [[400, 236], [520, 232], [600, 238], [680, 236]]]
const DRIP_BED = 'M0 238C120 233 260 241 400 236C520 232 600 238 680 236V242C600 244 520 238 400 242C260 247 120 239 0 244Z'
const PEBBLES = EDGE.flatMap((c, i) => samples(46).map((t, n): [number, number, number, number] => {
  const [x, y] = at(c, t)
  const k = i * 50 + n
  return [x + (noise(k + 2000) - 0.5) * 4, y + 2.4 + noise(k + 2100) * 2.6, 1.4 + noise(k + 2200) * 1.4, 0.8 + noise(k + 2300) * 0.5]
}))
const PEBBLE_BODY = PEBBLES.map(([x, y, rx, ry]) => oval(x, y, rx, ry)).join('')
const PEBBLE_LIT = PEBBLES.map(([x, y, rx, ry]) => `M${num(x - rx * 0.8)} ${num(y - ry * 0.1)}Q${num(x - rx * 0.3)} ${num(y - ry)} ${num(x + rx * 0.4)} ${num(y - ry * 0.8)}`).join('')

// Manchas largas na areia (x, y, rx, ry, clara?): onde o rastelo deixou mais ou menos grão solto.
const MOTTLE: [number, number, number, number, boolean][] = [
  [90, 276, 70, 9, true], [300, 300, 90, 10, false], [520, 312, 110, 9, true], [210, 266, 60, 5, false],
  [400, 258, 80, 5, true], [640, 286, 50, 6, false], [40, 318, 60, 6, false],
]

// Pedras do jardim, em grupos (a principal e uma companheira baixa): contorno, face ao luar (alto e esquerda), face na
// sombra, fendas, musgo e a base (x0, x1, chão, altura).
type Stone = { body: string; lit: string; shade: string; rim: string; crack: string; moss: string; base: [number, number, number, number] }
const STONES: Stone[] = [
  {
    body: 'M205 300C205 293 211 287 220 284C228 280 240 279 247 284C254 288 257 295 256 300Z',
    lit: 'M207 297C208 291 213 287 220 285C227 282 236 281 242 283C235 286 228 290 224 298Z',
    shade: 'M243 283C251 287 256 294 256 300H231C237 296 240 290 243 283Z',
    rim: 'M206 298C207 292 212 287 220 284.5C228 281 238 280 245 283',
    crack: 'M232 282C230 287 231 292 227 297M247 290L251 297M214 294C217 292 219 293 222 291',
    moss: 'M207 299C213 296 221 297 228 299.5Z M224 282.5C229 280.6 235 280.4 240 281.4C235 282.6 229 283.4 224 282.5Z M246 298C249 296.5 253 297 255 299Z',
    base: [205, 256, 300, 19],
  },
  {
    body: 'M256 302C256 298 259 295 263.5 295C268 295 271 298 271 302Z',
    lit: 'M257 300.5C258 297.5 260 296 263.5 296C262 298 261 300 260.5 301.5Z',
    shade: 'M267 296C270 297.5 271 300 271 302H265C266 300 266.6 298 267 296Z',
    rim: 'M256.6 300C257.6 297 260 295.4 264 295.4',
    crack: 'M264 296.4L263 300',
    moss: 'M257 301.8C260 300.6 263 300.8 266 301.8Z',
    base: [256, 271, 302, 7],
  },
  {
    body: 'M595 304C596 297 603 291 611 289C619 286.5 631 288 636 293C640 297 642 301 641 304Z',
    lit: 'M597 301C598 296 603 292 610 290C617 288 626 288 631 290C624 292 617 296 613 302Z',
    shade: 'M632 290C637 294 641 299 641 304H620C625 300 629 295 632 290Z',
    rim: 'M596 302C597 296 603 291 611 289.4C619 287.4 628 288 633 290.6',
    crack: 'M618 289C617 293 618 297 615 301M634 298L637 302',
    moss: 'M597 303C603 300.6 610 301.4 616 303.6Z M612 288.6C616 287.4 621 287.2 625 287.8C621 288.8 616 289.4 612 288.6Z',
    base: [595, 641, 304, 16],
  },
  {
    body: 'M582 305.5C582.6 301.6 586 299 590.5 299C595 299 598 302 598 305.5Z',
    lit: 'M583.4 304C584 301 586.6 299.8 590.5 299.8C589 301.6 588 303 587.6 305Z',
    shade: 'M594 300C597 301.4 598 303.6 598 305.5H591C592.6 303.6 593.4 302 594 300Z',
    rim: 'M582.8 303.8C583.8 301 586.6 299.4 591 299.4',
    crack: '',
    moss: 'M583 305.2C586 304 589 304.2 592 305.2Z',
    base: [582, 598, 305.5, 7],
  },
  {
    body: 'M3 303C4 296 11 291 19 289C27 287.6 35 290 38 295C40.6 298.6 42 301.6 41 303.4Z',
    lit: 'M5 300C6 295 11 292 18 290C24 288.8 30 289 34 291C28 292.6 22 296 19 301Z',
    shade: 'M35 291C38.6 294.6 41 299 41 303.4H25C29.6 299.6 33 295.6 35 291Z',
    rim: 'M4 301C5 295.6 11 291 19 289.4C26 288 32 289 36 291.6',
    crack: 'M22 289.6C21 293 21.6 296.6 18.6 300',
    moss: 'M5 302.6C11 300 18 300.8 24 303Z',
    base: [3, 41, 303.4, 15],
  },
]
// Ondas rasteladas em volta de cada grupo de pedras (centro, raio do anel de dentro): o rastelo contorna a pedra antes
// de voltar às linhas retas.
const RINGS: [number, number, number][] = [[236, 299, 36], [614, 302, 32], [22, 302, 26]]
const RING_STEP = 6.5
const ringSet = ([x, y, r]: [number, number, number]) => [0, 1, 2, 3].map((n) => oval(x, y, r + n * RING_STEP, (r + n * RING_STEP) * 0.22)).join('')

// Yarimizu: o regato raso que corta o jardim do palácio, mais largo no canto de baixo à esquerda, mais perto de quem olha.
const STREAM = 'M-2 310.5C50 306.6 110 311.6 160 314.6C210 317.6 252 322.6 288 333H300C262 326 220 327.4 160 325.8C108 324.6 52 323.6 -2 324.6Z'
const FAR_BANK = 'M-2 310.5C50 306.6 110 311.6 160 314.6C210 317.6 252 322.6 288 333'
const NEAR_BANK = 'M300 333C262 326 220 327.4 160 325.8C108 324.6 52 323.6 -2 324.6'
// Correnteza: fios claros que seguem a água, mais curtos ao longe.
const RIPPLES = 'M12 315.6C26 314.8 38 315 50 315.4M70 318.4C84 318 96 318.6 110 319.2M126 317C140 317.6 150 318.4 162 319.4M184 321.4C198 322 210 323 222 324.4M236 325.4C246 326.4 254 327.6 262 329M34 320.4C48 320.2 58 320.6 66 321M150 322.4C164 322.8 176 323.2 188 323.8'
// Seixos da margem de lá, com o alto ao luar.
const BANK_STONES: [number, number, number][] = [[6, 310.4, 3], [30, 308.6, 2.4], [44, 308.4, 3.4], [116, 311.4, 2.6], [140, 313, 3.2], [196, 316.4, 2.8], [222, 318.6, 3.6], [248, 321.6, 2.6], [270, 325.8, 3]]
// Pinguela de laje de pedra (ishibashi) atravessando o regato: o tampo ao luar, a espessura na sombra e a sombra na água.
const SLAB_TOP = 'M66 309.6L94 309L99 325.6L69 326.4Z'
const SLAB_EDGE = 'M69 326.4L99 325.6V328.6L69 329.6Z'
const SLAB_SHADOW = 'M94 309L99.4 309.4L104.6 325.8L99 325.6Z'

// Bambus da kuretake e cerca, para as sombras ao luar: pés dos colmos (y 252) e da cerca (y 264).
const CULM_FEET = [34, 48, 58, 72, 86, 98, 112]
const FENCE_POSTS = [10, 44, 78, 112, 144]
const FENCE_RAILS = [38, 24, 10]
const culmShadows = CULM_FEET.map((x, k) => {
  const [ex, ey] = cast(x, 252, 112 + noise(k + 330) * 16)
  return `M${x} 252Q${num((x + ex) / 2)} ${num((252 + ey) / 2 + 1)} ${num(ex)} ${num(ey)}`
}).join('')
// Copas: manchas esgarçadas na ponta das sombras, onde as folhas deixam passar o luar.
const CANOPY_SHADOW = CULM_FEET.flatMap((x, k) => [0, 1, 2].map((n) => {
  const [ex, ey] = cast(x, 252, 96 + n * 12 + noise(k * 3 + n + 340) * 8)
  return blob([ex, ey], 7 + noise(k * 3 + n + 350) * 5, 1.6 + noise(k * 3 + n + 360), k * 3 + n + 370, 0.5)
})).join('')
const FENCE_SHADOW = [
  ...FENCE_POSTS.map((x) => `M${x} 264L${cast(x, 264, 46).map(num).join(' ')}`),
  ...FENCE_RAILS.map((h) => `M${cast(8, 264, h).map(num).join(' ')}L${cast(146, 264, h).map(num).join(' ')}`),
].join('')
// O kagaribi ao luar: as três pernas e a cesta, deitadas na areia para a direita.
const TRIPOD_SHADOW = `M${KAGARIBI - 12} 303L${cast(KAGARIBI, 303, 48).map(num).join(' ')}M${KAGARIBI + 12} 303L${cast(KAGARIBI, 303, 48).map(num).join(' ')}`
const BASKET_SHADOW = blob(cast(KAGARIBI, 303, 58), 11, 3, 380, 0.2)

/** Chão do jardim: a areia branca rastelada, o amaochi-ishi da galeria, as pedras com os anéis do rastelo, o regato,
 * as sombras do luar (que somem com as nuvens) e as poças quentes da fogueira e do salão enquanto estão acesos. */
export function Ground({ g }: { g: Garden }) {
  const def = useDef()
  const { s, f, lit, hall } = g
  const moon = glide(MOONLIGHT, f)
  return (
    <g>
      <defs>
        {/* No espaço da cena, para as aparas em volta das pedras casarem com a areia de baixo. */}
        <linearGradient id={def.id('garden-sand')} gradientUnits="userSpaceOnUse" x1="0" y1="232" x2="0" y2="330">
          <stop offset="0" stopColor="#B9BBCC" />
          <stop offset=".45" stopColor="#9DA0B6" />
          <stop offset="1" stopColor="#72758C" />
        </linearGradient>
        <radialGradient id={def.id('sand-sheen')}>
          <stop offset="0" stopColor="#EEF0FA" stopOpacity={0.4} />
          <stop offset="1" stopColor="#EEF0FA" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('garden-patch')}>
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={1} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('garden-firepool')}>
          <stop offset="0" stopColor="#FFD58A" stopOpacity={0.7} />
          <stop offset=".4" stopColor="#FFA94A" stopOpacity={0.34} />
          <stop offset="1" stopColor="#FF8A3A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('garden-hallpool')}>
          <stop offset="0" stopColor="#F6C06A" stopOpacity={0.42} />
          <stop offset=".55" stopColor="#E89A4A" stopOpacity={0.14} />
          <stop offset="1" stopColor="#E89A4A" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('garden-stone')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7A7C92" />
          <stop offset=".55" stopColor="#555770" />
          <stop offset="1" stopColor="#34364A" />
        </linearGradient>
        <linearGradient id={def.id('garden-water')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1C1E34" />
          <stop offset=".5" stopColor="#2A2D4A" />
          <stop offset="1" stopColor="#3A3E5E" />
        </linearGradient>
        <linearGradient id={def.id('garden-vignette')} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".6" stopColor="#1A1C30" stopOpacity={0} />
          <stop offset="1" stopColor="#1A1C30" stopOpacity={0.35} />
        </linearGradient>
      </defs>
      <path d={GROUND} fill={def.url('garden-sand')} />
      {/* Grão mais solto ou mais batido, e o brilho frio do luar na areia aberta do meio. */}
      {MOTTLE.map(([x, y, rx, ry, light]) => (
        <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={def.url('garden-patch')} opacity={light ? 0.12 : 0} />
      ))}
      {MOTTLE.filter(([, , , , light]) => !light).map(([x, y, rx, ry]) => (
        <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill="#4A4D66" opacity={0.08} />
      ))}
      <ellipse cx="230" cy="262" rx="250" ry="34" fill={def.url('sand-sheen')} opacity={num(moon)} />
      <path d={RAKE} fill="none" stroke="#5E6178" strokeWidth={0.7} opacity={0.45} transform="translate(0 1.2)" />
      <path d={RAKE} fill="none" stroke="#E4E5EE" strokeWidth={0.7} opacity={0.55} />

      {/* Amaochi-ishi ao pé da galeria. */}
      <path d={DRIP_BED} fill="#6E7088" />
      <path d={DRIP_BED} fill="#262840" opacity={0.25} transform="translate(0 -1.4)" />
      <path d={PEBBLE_BODY} fill="#5A5C74" stroke="#3A3C52" strokeWidth={0.3} />
      <path d={PEBBLE_LIT} fill="none" stroke="#C6C8DA" strokeWidth={0.5} opacity={0.4 + moon * 0.4} />

      {/* Anéis do rastelo: a areia em volta da pedra alisada e as ondas concêntricas, com o sulco escuro e a crista clara. */}
      {RINGS.map((r) => (
        <g key={r[0]}>
          <ellipse cx={r[0]} cy={r[1]} rx={r[2] + 3 * RING_STEP + 2.6} ry={(r[2] + 3 * RING_STEP + 2.6) * 0.22} fill={def.url('garden-sand')} />
          <path d={ringSet(r)} fill="none" stroke="#5E6178" strokeWidth={0.7} opacity={0.45} transform="translate(0 1)" />
          <path d={ringSet(r)} fill="none" stroke="#E4E5EE" strokeWidth={0.7} opacity={0.55} />
        </g>
      ))}

      {/* Sombras do luar, todas para a direita: o assoalho do Seiryōden, a cerca, os colmos e as copas, o kagaribi. */}
      <g fill={SHADOW} stroke={SHADOW} opacity={num(moon)}>
        <path d="M456 264.6H680V277H502Z" stroke="none" opacity={0.3} />
        <path d="M474 265L512 272.6M528 265L566 272.6M582 265L620 272.6M636 265L674 272.6" fill="none" strokeWidth={2.6} opacity={0.22} />
        <path d={FENCE_SHADOW} fill="none" strokeWidth={1.6} strokeLinecap="round" opacity={0.2} />
        <path d={culmShadows} fill="none" strokeWidth={1.8} strokeLinecap="round" opacity={0.16} />
        <path d={CANOPY_SHADOW} stroke="none" opacity={0.14} />
        <path d={TRIPOD_SHADOW} fill="none" strokeWidth={1.2} opacity={0.2} />
        <path d={BASKET_SHADOW} stroke="none" opacity={0.22} />
      </g>

      {/* Luz quente na areia: a poça da fogueira (ou a brasa que sobra) e a do salão aceso, entrando por baixo do beiral. */}
      {lit && <ellipse cx={KAGARIBI} cy="296" rx="104" ry="26" fill={def.url('garden-firepool')} />}
      {!lit && s < 3 && <ellipse cx={KAGARIBI} cy="301" rx="22" ry="5" fill="#C2481E" opacity={s < 2 ? 0.16 : 0.08} />}
      {hall && <ellipse cx="566" cy="270" rx="134" ry="13" fill={def.url('garden-hallpool')} />}
      {/* Cinza e queimado sob a cesta, de noites de vigília. */}
      <path d={blob([KAGARIBI + 1, 303.4], 15, 3, 390, 0.35)} fill="#4A4646" opacity={0.3} />
      <path d={blob([KAGARIBI - 2, 303], 7, 1.6, 400, 0.4)} fill="#2A2626" opacity={0.4} />
      <path d={`M${KAGARIBI - 9} 304.4h1.2M${KAGARIBI + 6} 302.6h1M${KAGARIBI + 13} 304h1.2M${KAGARIBI - 4} 305.2h.8`} stroke={lit ? '#FF9A3A' : '#6A6460'} strokeWidth={1} strokeLinecap="round" />

      {/* Pedras: sombra projetada, sombra de contato, corpo, faces de luz e de sombra, fendas, musgo e o fio de luar. */}
      {STONES.map(({ body, lit: face, shade, rim, crack, moss, base: [x0, x1, y, h] }, k) => (
        <g key={x0}>
          <path d={blob([(x0 + x1) / 2 + h * 0.5, y + 1.2], (x1 - x0) / 2 + h * 0.42, 2.4 + h * 0.08, k + 410, 0.16)} fill={SHADOW} opacity={0.14 + moon * 0.22} />
          <ellipse cx={(x0 + x1) / 2} cy={y + 0.4} rx={(x1 - x0) / 2 + 1} ry="1.6" fill="#22243A" opacity={0.45} />
          <path d={body} fill={def.url('garden-stone')} stroke="#2E3044" strokeWidth={0.6} />
          <path d={face} fill="#A6A8C0" opacity={0.18 + moon * 0.3} />
          <path d={shade} fill="#1E2032" opacity={0.42} />
          {crack && <path d={crack} fill="none" stroke="#24263A" strokeWidth={0.7} strokeLinecap="round" />}
          <path d={moss} fill="#3C5444" opacity={0.75} />
          <path d={moss} fill="none" stroke="#6E8A6A" strokeWidth={0.3} opacity={0.5} transform="translate(-.4 -.3)" />
          <path d={rim} fill="none" stroke="#C8CADE" strokeWidth={0.8} strokeLinecap="round" opacity={0.25 + moon * 0.5} />
        </g>
      ))}
      {/* A pedra perto da fogueira pega o calor na face voltada para ela. */}
      {lit && <path d="M205 300C205 293 211 287 220 284C214 288 209 294 209 300Z" fill="#FFA84A" opacity={0.3} />}

      {/* Yarimizu, com o luar e a fogueira refletidos em traços quebrados pela correnteza. */}
      <path d={STREAM} fill={def.url('garden-water')} />
      <path d={RIPPLES} fill="none" stroke="#8C90B4" strokeWidth={0.5} strokeLinecap="round" opacity={0.35} />
      <path d="M100 314.4h9M104 316.4h13M98 318.6h8M110 318.8h10M102 321h12M106 323.2h7M114 322.6h5" stroke="#E8EAF8" strokeWidth={0.8} strokeLinecap="round" opacity={num(moon * 0.75)} />
      {lit && <path d={`M${KAGARIBI - 6} 318.4h8M${KAGARIBI - 2} 320.4h11M${KAGARIBI - 8} 322.4h7M${KAGARIBI + 1} 324.2h9`} stroke="#FFB45A" strokeWidth={0.9} strokeLinecap="round" opacity={0.7} />}
      <path d={FAR_BANK} fill="none" stroke="#1A1C2C" strokeWidth={1.4} opacity={0.6} />
      <path d={FAR_BANK} fill="none" stroke="#C6C8DA" strokeWidth={0.5} opacity={0.4} transform="translate(0 -1.2)" />
      <path d={NEAR_BANK} fill="none" stroke="#C6C8DA" strokeWidth={0.6} opacity={0.35} transform="translate(0 .8)" />
      {BANK_STONES.map(([x, y, r], k) => (
        <g key={x}>
          <path d={blob([x, y], r, r * 0.5, k + 420, 0.25)} fill="#5A5C72" stroke="#2E3044" strokeWidth={0.4} />
          <path d={`M${num(x - r * 0.7)} ${num(y - r * 0.1)}Q${num(x - r * 0.2)} ${num(y - r * 0.5)} ${num(x + r * 0.4)} ${num(y - r * 0.4)}`} fill="none" stroke="#C6C8DA" strokeWidth={0.5} opacity={0.3 + moon * 0.4} />
        </g>
      ))}
      <path d={SLAB_SHADOW} fill="#14162A" opacity={0.5} />
      <path d={SLAB_TOP} fill="#8E90A6" stroke="#4A4C62" strokeWidth={0.5} />
      <path d="M66 309.6L94 309L95 312.4C86 312.6 76 312.8 67 313.2Z" fill="#C6C8DA" opacity={0.15 + moon * 0.25} />
      <path d="M74 314.6L77 322M86 312.6L84.6 318.8" fill="none" stroke="#5E6078" strokeWidth={0.4} opacity={0.6} />
      <path d={SLAB_EDGE} fill="#3E4056" />
      <path d="M67 310.4C71 309.6 74 310 76 310.6" fill="none" stroke="#3C5444" strokeWidth={1.2} strokeLinecap="round" opacity={0.6} />

      <rect y="232" width="680" height="98" fill={def.url('garden-vignette')} />
    </g>
  )
}
