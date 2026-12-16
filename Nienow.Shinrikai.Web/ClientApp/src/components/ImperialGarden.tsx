import type { CSSProperties } from 'react'
import { glide, noise, num, samples, useDef } from './art'

/**
 * Cenário da Tamamo-no-Mae, seguindo a lenda: o jardim de areia branca diante do Seiryōden, no palácio de Heian, numa
 * noite de lua de outono em que o imperador Toba dava um banquete. A cada faixa a história avança: o vento apaga as
 * luzes uma a uma conforme ela perde vida (fogueira, lanterna, salão, candeeiro e a última lanterna) e espalha folhas
 * de bordo (foi no escuro que o corpo dela brilhou); o onmyōji Abe no Yasunari a desmascara com o altar e o gohei, as
 * nuvens cobrem a lua e a sudare rasga (≤50%); ela foge e as flechas dos caçadores de Nasu se cravam no chão e na
 * madeira, mais a cada golpe (≤25%). Os ofuda pregados no palácio são os da Tamamo, com as palavras acertadas. Derrotada, o palácio some e fica
 * a planície vulcânica de Nasu, onde ela virou a Sesshō-seki: o vapor de enxofre que mata quem se aproxima, as crostas
 * amarelas nas pedras, os Senbon Jizō de babador vermelho com os cata-ventos e a placa do lugar.
 */
const W = 680
const MOON_HALO = [0.65, 0.45, 0.18, 0.05, 0]
const MOUNTAINS_BACK = 'M0 184C70 162 140 176 210 156C280 138 350 164 420 150C500 136 580 160 680 146V330H0Z'
const MOUNTAINS = 'M0 190C50 172 96 182 140 168C190 154 240 170 290 162C350 152 404 170 460 160C520 152 580 168 680 158V330H0Z'
// Pavilhões ao fundo (x, beiral, largura, altura do telhado, parede): telhado irimoya de casca de cipreste sobre paredes
// e pilares; as janelas acesas se apagam com o vento.
const HALLS: [number, number, number, number, number][] = [[18, 194, 140, 24, 20], [190, 184, 220, 32, 28], [424, 198, 80, 16, 14]]
const hallRoof = ([x, y, w, h]: number[]) => `M${x - 8} ${y - 4}Q${x + w / 2} ${y + 5} ${x + w + 8} ${y - 4}L${num(x + w * 0.8)} ${y - h}H${num(x + w * 0.2)}Z`
const hallGable = ([x, y, w, h]: number[]) => `M${num(x + w * 0.36)} ${y - h}L${num(x + w * 0.42)} ${num(y - h * 1.5)}H${num(x + w * 0.58)}L${num(x + w * 0.64)} ${y - h}Z`
const GALLERY = 'M0 210H680V218H0Z'
const GROUND = 'M0 238C120 233 260 241 400 236C520 232 600 238 680 236V330H0Z'
// Areia branca rastelada em ondas, mais juntas ao longe.
const RAKE = samples(9).slice(1).map((u) => {
  const y = 240 + u * u * 88
  return `M0 ${num(y)}${[1, 2, 3, 4, 5, 6].map((n) => `Q${n * 113 - 56} ${num(y + (n % 2 ? 2.4 : -2.4) * (1 + u))} ${n * 113} ${num(y)}`).join('')}`
}).join('')

// Seiryōden à direita: assoalho elevado (sunoko) com guarda-corpo, pilares de hinoki, beiral de casca de cipreste,
// sudare meio baixada entre os pilares, lanternas de bronze penduradas e, por trás, o salão com kichō e tōdai.
const PILLARS = [492, 586, 676]
const BAYS: [number, number][] = [[460, 487], [497, 581], [591, 671]]
const ROOF = 'M436 40Q560 30 690 18V0H436Z'
const ROOF_LAYERS = 'M436 34Q560 24 690 12M436 28Q560 18 690 6'
const RAFTERS = samples(16).map((u) => `M${num(440 + u * 240)} ${num(40 - u * 22)}v5`).join('')
const UNDER = 'M456 214H680V264H456Z'
const POSTS = [474, 528, 582, 636]
const RAIL_POSTS = [456, 520, 584, 648]
const LANTERNS = [539, 633]
const lantern = (x: number) => `M${x - 6} 66L${x + 6} 66L${x + 8} 72L${x + 6} 84L${x - 6} 84L${x - 8} 72Z`
const lanternRoof = (x: number) => `M${x - 10} 66L${x} 58L${x + 10} 66Z`
// Sudare: tiras de bambu na horizontal, com a borda de brocado em cima e dos lados e as borlas vermelhas.
const sudareSlats = ([a, b]: [number, number], bottom: number) => samples(Math.round((bottom - 60) / 3)).map((u) => `M${a} ${num(60 + u * (bottom - 60))}H${b}`).join('')
const tornEdge = ([a, b]: [number, number]) => `M${a} 60H${b}V${136}L${b - 10} 150L${b - 22} 132L${b - 36} 158L${b - 50} 138L${a + 26} 152L${a + 12} 134L${a} 146Z`

// Jardim à esquerda: kuretake atrás da cerca de bambu, fogueira (kagaribi), pedras e susuki.
const CULMS = [34, 48, 58, 72, 86, 98, 112]
const culm = (x: number, k: number) => `M${x} 252C${num(x + 2 - noise(k + 300) * 4)} 200 ${num(x + 4 - noise(k + 310) * 8)} 160 ${num(x + 6 - noise(k + 320) * 12)} ${num(112 + noise(k + 330) * 20)}`
const bambooLeaves = (x: number, k: number) => {
  const top: [number, number] = [x + 6 - noise(k + 320) * 12, 112 + noise(k + 330) * 20]
  return Array.from({ length: 7 }, (_, n) => {
    const a = (-150 + n * 30 + noise(k * 7 + n) * 20) * (Math.PI / 180)
    const y = top[1] + 6 + n * 7
    const [tx, ty] = [top[0] + Math.cos(a) * 18, y + Math.sin(a) * 6 + 6]
    return `M${num(top[0])} ${num(y)}Q${num((top[0] + tx) / 2)} ${num(y - 3)} ${num(tx)} ${num(ty)}Q${num((top[0] + tx) / 2)} ${num(y + 1)} ${num(top[0])} ${num(y)}Z`
  }).join('')
}
const FENCE = 'M8 226H146M8 240H146M8 254H146'
const FENCE_POSTS = [10, 44, 78, 112, 144]
const FENCE_LATTICE = [26, 60, 94, 128].map((x) => `M${x} 222V262`).join('')
const KAGARIBI = 172
const SUSUKI = [[612, 300, 1], [650, 304, 1.2], [20, 306, 0.9], [580, 306, 0.7]] as const
const susukiBlades = (x: number, y: number, k: number) => [-34, -20, -8, 6, 18, 30].map((a, n) => `M${x} ${y}Q${num(x + a * 0.4 * k)} ${num(y - 26 * k)} ${num(x + a * k)} ${num(y - (34 + noise(n + x) * 12) * k)}`).join('')
const susukiPlumes = (x: number, y: number, k: number) => [-14, -2, 10].map((a, n) => `M${num(x + a * 0.5 * k)} ${num(y - 30 * k)}Q${num(x + a * k)} ${num(y - 48 * k)} ${num(x + (a + 10) * k)} ${num(y - (50 + n * 4) * k)}`).join('')

// Folha de bordo (momiji) de cinco pontas, levada pelo vento.
const MOMIJI = Array.from({ length: 5 }, (_, k) => {
  const a = (-90 + k * 72) * (Math.PI / 180)
  const b = (-90 + k * 72 + 36) * (Math.PI / 180)
  return `${k ? 'L' : 'M'}${num(Math.cos(a) * 5)} ${num(Math.sin(a) * 5)}L${num(Math.cos(b) * 2)} ${num(Math.sin(b) * 2)}`
}).join('') + 'Z'
const LEAVES = samples(8).map((u, k) => [num(400 + u * 300), num(30 + noise(k + 500) * 160), num(-noise(k + 510) * 7)])
// Gohei: o papel dobrado em zigue-zague do altar.
const GOHEI = 'M0 0L-7 5L0 9L-7 14L0 18L-7 23M0 0L7 5L0 9L7 14L0 18L7 23'
// Flechas dos caçadores de Nasu: haste, penas brancas com faixa preta (takanoha) e ponta enterrada.
const ARROWS: [number, number, number][] = [[226, 300, -62], [512, 298, -118], [592, 168, -150], [148, 302, -70], [470, 196, -135], [610, 300, -100]]

// Nasu: o Chausu-dake fumegando, o chão de cinza vulcânica com enxofre, os Jizō e a placa da Sesshō-seki.
const VOLCANO = 'M300 214L392 132Q414 112 438 114Q462 116 480 132L590 204L680 214V330H300Z'
const NASU_GROUND = 'M0 250C80 244 160 256 260 250C360 244 460 254 560 248C620 244 660 250 680 248V330H0Z'
const SULFUR: [number, number, number][] = [[96, 286, 22], [248, 300, 30], [530, 292, 26], [620, 310, 18], [182, 312, 16]]
const VENTS: [number, number][] = [[120, 284], [560, 290], [436, 124]]
const JIZO: [number, number, number][] = [[18, 262, 0.8], [40, 266, 0.9], [62, 262, 0.8], [86, 270, 1], [110, 266, 0.85], [134, 274, 1.05], [160, 270, 0.9], [188, 280, 1.1]]
const PINWHEELS: [number, number, string][] = [[52, 246, '#E25B5B'], [124, 252, '#E7C64A'], [176, 258, '#5B8FE2']]
const PINWHEEL = [0, 90, 180, 270].map((a) => `M0 0L${num(Math.cos((a * Math.PI) / 180) * 6)} ${num(Math.sin((a * Math.PI) / 180) * 6)}L${num(Math.cos(((a + 60) * Math.PI) / 180) * 5)} ${num(Math.sin(((a + 60) * Math.PI) / 180) * 5)}Z`).join('')
const ROCKS = 'M210 300L222 286L240 284L252 296Z M600 302L612 290L632 292L640 304Z M8 300L20 290L36 294L40 304Z'
// Aresta de cima das pedras, onde bate a luz da lua.
const ROCK_LIGHT = 'M211 299L222 286L240 284M601 301L612 290L632 292M9 299L20 290L36 294'
// Amarras nos cruzamentos da cerca.
const FENCE_TIES = [26, 60, 94, 128].flatMap((x) => [226, 240, 254].map((y) => `M${x - 2} ${y - 2}L${x + 2} ${y + 2}M${x + 2} ${y - 2}L${x - 2} ${y + 2}`)).join('')
// Sulcos de erosão descendo do cone do Chausu-dake.
const GULLIES = 'M404 136L380 176L356 206M424 128L414 170L404 214M450 128L462 168L478 210M470 136L506 172L540 200'
// Shide: tiras de papel em zigue-zague penduradas na corda.
const SHIDE = [320, 365, 415, 460].map((x) => `M${x} 285l-3 4l3 3l-3 4l3 3`)

// Fração de vida acima da qual cada luz segue acesa.
const FIRE = 0.82
const HALL = 0.7
const LAMP = 0.62
const LANTERN_LIGHT = [0.76, 0.55]

/** f é a fração de vida (hp / max), que gradua as luzes, o halo da lua e as flechas dentro de cada faixa s. */
export function ImperialGarden({ s, f }: { s: number; f: number }) {
  const def = useDef()
  const lit = f > FIRE
  const hall = f > HALL
  const lamp = f > LAMP
  // A rajada que apaga a fogueira é a primeira; o vento segue até a derrota.
  const wind = !lit && s < 4
  const exposed = s >= 2
  return (
    <g>
      <defs>
        <linearGradient id={def.id('garden-sky')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={s === 4 ? '#2A2830' : '#191B36'} />
          <stop offset=".6" stopColor={s === 4 ? '#5A5450' : '#3A3558'} />
          <stop offset="1" stopColor={s === 4 ? '#8C8070' : '#6A5674'} />
        </linearGradient>
        <linearGradient id={def.id('garden-sand')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B9BBCC" />
          <stop offset=".45" stopColor="#9DA0B6" />
          <stop offset="1" stopColor="#72758C" />
        </linearGradient>
        <linearGradient id={def.id('garden-wood')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5A4330" />
          <stop offset=".45" stopColor="#8C6C4C" />
          <stop offset="1" stopColor="#4A3626" />
        </linearGradient>
        <linearGradient id={def.id('garden-hall')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={hall ? '#F2C06A' : '#2A2230'} stopOpacity={hall ? 0.75 : 1} />
          <stop offset="1" stopColor={hall ? '#9A5A2A' : '#16121A'} />
        </linearGradient>
        <radialGradient id={def.id('garden-halo')}>
          <stop offset="0" stopColor="#FFFDF4" stopOpacity={0.9} />
          <stop offset=".25" stopColor="#F6E7C0" stopOpacity={0.45} />
          <stop offset="1" stopColor="#F6E7C0" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('garden-glow')}>
          <stop offset="0" stopColor="#FFE4A3" stopOpacity={0.85} />
          <stop offset=".45" stopColor="#FFB854" stopOpacity={0.35} />
          <stop offset="1" stopColor="#FFB04A" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('garden-smoke')}>
          <stop offset="0" stopColor="#9C98A8" stopOpacity={0.5} />
          <stop offset="1" stopColor="#9C98A8" stopOpacity={0} />
        </radialGradient>
        <radialGradient id={def.id('nasu-steam')}>
          <stop offset="0" stopColor="#E9E4C8" stopOpacity={0.55} />
          <stop offset="1" stopColor="#E9E4C8" stopOpacity={0} />
        </radialGradient>
        <linearGradient id={def.id('nasu-ground')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8A8172" />
          <stop offset="1" stopColor="#4E473E" />
        </linearGradient>
        <linearGradient id={def.id('garden-eave')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#120C0A" stopOpacity={0.75} />
          <stop offset="1" stopColor="#120C0A" stopOpacity={0} />
        </linearGradient>
        <filter id={def.id('garden-soft-glow')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <clipPath id={def.id('garden-frame')}><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath={def.url('garden-frame')}>
        <rect width={W} height={330} fill={def.url('garden-sky')} />
        <circle cx="116" cy="46" r="64" fill={def.url('garden-halo')} opacity={glide(MOON_HALO, f)} />
        {exposed && s < 4 && (
          <g className="garden-clouds" fill="#2C2A40" opacity={0.85}>
            <path d="M40 58C56 44 82 46 94 56C110 46 140 50 146 64C160 66 166 78 154 84H36C22 82 24 64 40 58Z" />
            <path d="M150 28C162 18 182 20 190 28C204 22 222 28 222 38H142C136 34 140 28 150 28Z" opacity={0.7} />
          </g>
        )}

        <g className="garden-palace">
          <path d={MOUNTAINS_BACK} fill="#25233E" opacity={0.7} />
          <path d={MOUNTAINS} fill="#2E2C4A" opacity={0.85} />
          {HALLS.map((h) => (
            <g key={h[0]} fill="#221F38">
              <path d={hallRoof(h)} />
              <path d={hallGable(h)} />
              <rect x={h[0]} y={h[1] - 2} width={h[2]} height={h[4]} />
              {samples(Math.round(h[2] / 24)).slice(1, -1).map((u) => (
                <rect key={u} x={num(h[0] + u * h[2] - 5)} y={h[1] + 4} width="10" height={h[4] - 10} fill={s < 2 ? '#E8A94E' : '#2E2A40'} opacity={hall ? 0.75 : 0.35} />
              ))}
            </g>
          ))}
          <path d={GALLERY} fill="#1C1A2E" />
          <path d={samples(28).map((u) => `M${num(u * 680)} 210V238`).join('')} stroke="#1C1A2E" strokeWidth={2} />

          <path d={GROUND} fill={def.url('garden-sand')} />
          <path d={RAKE} fill="none" stroke="#5E6178" strokeWidth={0.7} opacity={0.45} transform="translate(0 1.2)" />
          <path d={RAKE} fill="none" stroke="#E4E5EE" strokeWidth={0.7} opacity={0.55} />

          {/* Kuretake atrás da cerca de bambu, balançando com o vento. */}
          <g className="garden-bamboo" style={{ '--sway': wind ? '3deg' : '1deg' } as CSSProperties}>
            {CULMS.map((x, k) => (
              <g key={x}>
                <path d={culm(x, k)} fill="none" stroke="#3E5A3A" strokeWidth={3.2} strokeLinecap="round" />
                <path d={culm(x, k)} fill="none" stroke="#5E7E52" strokeWidth={1} strokeDasharray="1 17" strokeLinecap="round" />
                <path d={bambooLeaves(x, k)} fill="#2F4A30" />
              </g>
            ))}
          </g>
          <path d={FENCE} fill="none" stroke="#9C8A5E" strokeWidth={2.2} />
          <path d={FENCE_LATTICE} fill="none" stroke="#8A7850" strokeWidth={1.6} />
          {FENCE_POSTS.map((x) => <rect key={x} x={x - 2.5} y="218" width="5" height="46" rx="1.5" fill="#7A6844" />)}
          <path d="M8 226L44 240M44 226L78 240M78 226L112 240M112 226L146 240" stroke="#5A4A30" strokeWidth={0.9} opacity={0.8} />
          <path d={FENCE_TIES} stroke="#3A2E1E" strokeWidth={0.9} />
          <path d={ROCKS} fill="#5A5C6E" stroke="#3A3C4C" strokeWidth={0.8} />
          <path d={ROCK_LIGHT} fill="none" stroke="#9A9CB0" strokeWidth={0.8} opacity={0.7} />

          {/* Kagaribi: a cesta de ferro sobre o tripé; o vento a apaga e sobra a brasa fumegando. */}
          <path d={`M${KAGARIBI - 10} 302L${KAGARIBI} 250L${KAGARIBI + 10} 302M${KAGARIBI} 250V300`} fill="none" stroke="#2A2422" strokeWidth={2} />
          <path d={`M${KAGARIBI - 11} 236H${KAGARIBI + 11}L${KAGARIBI + 7} 252H${KAGARIBI - 7}Z`} fill="#2A2422" />
          <path d={`M${KAGARIBI - 9} 240H${KAGARIBI + 9}M${KAGARIBI - 8} 246H${KAGARIBI + 8}M${KAGARIBI - 4} 236V252M${KAGARIBI + 4} 236V252`} stroke="#4A403A" strokeWidth={0.8} />
          {lit ? (
            <g filter={def.url('garden-soft-glow')}>
              <circle cx={KAGARIBI} cy="226" r="34" fill={def.url('garden-glow')} className="garden-glow" />
              <path className="tamamo-flicker" d={`M${KAGARIBI - 9} 238C${KAGARIBI - 10} 226 ${KAGARIBI - 3} 222 ${KAGARIBI - 2} 208C${KAGARIBI + 4} 218 ${KAGARIBI + 10} 224 ${KAGARIBI + 9} 238Z`} fill="#F2A93B" />
              <path className="tamamo-flicker" d={`M${KAGARIBI - 5} 238C${KAGARIBI - 5} 230 ${KAGARIBI} 226 ${KAGARIBI + 1} 218C${KAGARIBI + 4} 226 ${KAGARIBI + 6} 230 ${KAGARIBI + 5} 238Z`} fill="#FFE29A" />
            </g>
          ) : (
            <g>
              <path d={`M${KAGARIBI - 8} 237Q${KAGARIBI} 232 ${KAGARIBI + 8} 237`} fill="none" stroke="#C2481E" strokeWidth={2} opacity={s < 3 ? 0.8 : 0.3} />
              {[0, 1, 2].map((k) => <circle key={k} className="garden-smoke" cx={KAGARIBI} cy="228" r="10" fill={def.url('garden-smoke')} style={{ animationDelay: `${-k * 1.4}s` }} />)}
            </g>
          )}

          {SUSUKI.map(([x, y, k]) => (
            <g key={x} className="garden-susuki" style={{ transformOrigin: `${x}px ${y}px`, '--sway': wind ? '6deg' : '2deg' } as CSSProperties}>
              <path d={susukiBlades(x, y, k)} fill="none" stroke="#6E7A58" strokeWidth={1.1} strokeLinecap="round" />
              <path d={susukiPlumes(x, y, k)} fill="none" stroke="#E6DCC4" strokeWidth={2.4} strokeLinecap="round" opacity={0.85} />
            </g>
          ))}

          {/* Seiryōden. */}
          <path d={UNDER} fill="#17141C" />
          {POSTS.map((x) => (
            <g key={x}>
              <rect x={x - 3} y="214" width="6" height="50" fill="#2E241E" />
              <ellipse cx={x} cy="265" rx="7" ry="2.6" fill="#6E6E7E" />
            </g>
          ))}
          {BAYS.map(([a, b], k) => (
            <g key={a}>
              <rect x={a} y="50" width={b - a} height="156" fill={def.url('garden-hall')} />
              {/* Kichō: o biombo de cortinas de seda em pé no salão, atrás da sudare. */}
              {k === 1 && (
                <g opacity={0.7}>
                  <path d="M512 108H566M539 108V200M516 200H562" stroke="#2A1E1A" strokeWidth={1.4} />
                  <path d="M514 110H526V196H514ZM528 110H540V198H528ZM542 110H554V196H542ZM556 110H566V194H556Z" fill="#7A2A3A" opacity={0.6} />
                  <path d="M520 110V196M534 110V198M548 110V196M561 110V194" stroke="#D9AE4E" strokeWidth={0.6} opacity={0.6} />
                </g>
              )}
              {/* Tōdai: o candeeiro de óleo alto do salão. */}
              {k === 2 && (
                <g>
                  <path d="M640 200V158M632 200H648M634 158H646" stroke="#2A2220" strokeWidth={1.6} />
                  {lamp && <path className="tamamo-flicker" filter={def.url('garden-soft-glow')} d="M640 157C637 153 639 149 640 145C641 149 643 153 640 157Z" fill="#FFD27A" />}
                  {!lamp && s < 2 && <circle className="garden-smoke" cx="640" cy="150" r="5" fill={def.url('garden-smoke')} />}
                </g>
              )}
            </g>
          ))}
          {BAYS.map((bay, k) => {
            const torn = exposed && k > 0
            const bottom = torn ? 150 : 148
            return (
              <g key={bay[0]} className={wind ? 'garden-sudare' : undefined} style={{ transformOrigin: `${(bay[0] + bay[1]) / 2}px 56px`, animationDelay: `${-k * 0.7}s` }}>
                <path d={torn ? tornEdge(bay) : `M${bay[0]} 60H${bay[1]}V${bottom}H${bay[0]}Z`} fill="#BFA46A" opacity={0.92} />
                <path d={sudareSlats(bay, torn ? 132 : bottom)} stroke="#8A7244" strokeWidth={0.5} opacity={0.7} />
                <rect x={bay[0]} y="56" width={bay[1] - bay[0]} height="7" fill="#1A1414" />
                <path d={samples(Math.round((bay[1] - bay[0]) / 7)).map((u) => `M${num(bay[0] + u * (bay[1] - bay[0]))} 59.5h3`).join('')} stroke="#E8E2D4" strokeWidth={2} />
                <path d={`M${bay[0] + 1.5} 63V${bottom}M${bay[1] - 1.5} 63V${bottom}`} stroke="#1A1414" strokeWidth={3} />
                <path d={`M${bay[0] + 8} 63V${bottom + 22}M${bay[1] - 8} 63V${bottom + 22}`} stroke="#B8322B" strokeWidth={1} opacity={torn ? 0.5 : 1} />
                <circle cx={bay[0] + 8} cy={bottom + 2} r="2.6" fill="#C8243A" />
                <circle cx={bay[1] - 8} cy={bottom + 2} r="2.6" fill="#C8243A" />
              </g>
            )
          })}
          {PILLARS.map((x) => <rect key={x} x={x - 5} y="38" width="10" height="170" fill={def.url('garden-wood')} />)}
          {/* Sombra do beiral sobre a sudare e o salão. */}
          <rect x="436" y="56" width="244" height="30" fill={def.url('garden-eave')} />
          <rect x="436" y="48" width="244" height="8" fill="#5A4330" />
          <path d="M436 48.6H680" stroke="#9C7C5A" strokeWidth={0.7} />
          <path d={ROOF} fill="#3A2A24" />
          <path d={ROOF_LAYERS} fill="none" stroke="#5E463A" strokeWidth={1.2} />
          <path d={RAFTERS} stroke="#2A1E18" strokeWidth={3} />
          <rect x="452" y="204" width="228" height="12" fill="#6B5038" />
          <path d="M452 206H680" stroke="#8C6C4C" strokeWidth={1} />
          <path d="M452 180H680M452 194H680" stroke="#5A4330" strokeWidth={3} />
          <path d="M452 179H680" stroke="#9C7C5A" strokeWidth={0.8} />
          {RAIL_POSTS.map((x) => <rect key={x} x={x - 2.5} y="176" width="5" height="30" fill="#4E3A28" />)}
          {/* Giboshi: o remate em gota de bronze no pilar do canto do guarda-corpo. */}
          <path d="M456 176C451 172 452 166 456 162C460 166 461 172 456 176Z" fill="#8A7A4A" stroke="#5A4A2A" strokeWidth={0.6} />
          {LANTERNS.map((x, k) => {
            const on = f > LANTERN_LIGHT[k]
            return (
              <g key={x} className={wind ? 'garden-swing' : undefined} style={{ transformOrigin: `${x}px 56px` }}>
                <path d={`M${x} 56V58`} stroke="#3A3A3A" strokeWidth={1} />
                {on && <circle className="garden-glow" cx={x} cy="76" r="22" fill={def.url('garden-glow')} />}
                <path d={lanternRoof(x)} fill="#5A5A44" />
                <path d={lantern(x)} fill={on ? '#F4C76A' : '#3E3A34'} stroke="#4A4A38" strokeWidth={1.2} filter={on ? def.url('garden-soft-glow') : undefined} />
                <path d={`M${x} 66V84M${x - 7} 75H${x + 7}`} stroke="#4A4A38" strokeWidth={1} />
                <path d={`M${x - 4} 84L${x} 90L${x + 4} 84`} fill="#5A5A44" />
              </g>
            )
          })}

          {wind && LEAVES.map(([x, y, delay], k) => (
            <g key={k} transform={`translate(${x} ${y})`}>
              <path className="garden-leaf" d={MOMIJI} fill={k % 3 ? '#C8402A' : '#E28A2A'} style={{ animationDelay: `${delay}s` }} />
            </g>
          ))}

          {exposed && (
            <g>
              {/* Altar do ritual de Abe no Yasunari: mesa baixa de madeira crua com o gohei e os pratos de oferenda. */}
              <rect x="110" y="270" width="40" height="5" fill="#C9B28A" />
              <path d="M114 275V292M146 275V292" stroke="#A8916A" strokeWidth={2.4} />
              <path d="M130 270V244" stroke="#C9B28A" strokeWidth={1.4} />
              <path d={GOHEI} transform="translate(130 246)" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinejoin="bevel" />
              <ellipse cx="117" cy="268" rx="4" ry="1.6" fill="#E9E2D0" />
              <ellipse cx="143" cy="268" rx="4" ry="1.6" fill="#E9E2D0" />
            </g>
          )}

          {s === 3 && ARROWS.slice(0, Math.ceil(ARROWS.length * (1 - f * 4))).map(([x, y, a]) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}>
              <path d="M0 0H34" stroke="#8C6C4C" strokeWidth={1.2} />
              <path d="M24 0L28 -4H35L33 0L35 4H28Z" fill="#F4F1EA" stroke="#9A9488" strokeWidth={0.3} />
              <path d="M29 -3.4V3.4" stroke="#1A1414" strokeWidth={1.2} />
            </g>
          ))}
        </g>

        {s === 4 && (
          <g className="nasu">
            <path d={MOUNTAINS} fill="#4A4448" opacity={0.7} />
            <path d={VOLCANO} fill="#5E554E" />
            <path d={GULLIES} fill="none" stroke="#3E3832" strokeWidth={1.2} strokeLinecap="round" opacity={0.6} />
            <path d="M392 132Q414 112 438 114Q462 116 480 132L470 140Q450 128 430 128Q410 130 398 140Z" fill="#7A6C5E" />
            <path d={NASU_GROUND} fill={def.url('nasu-ground')} />
            {SULFUR.map(([x, y, r]) => (
              <g key={x}>
                <ellipse cx={x} cy={y} rx={r} ry={r * 0.22} fill="#D8C84A" opacity={0.55} />
                <ellipse cx={x - r * 0.2} cy={y - 1} rx={r * 0.5} ry={r * 0.1} fill="#F2E27A" opacity={0.6} />
              </g>
            ))}
            <path d={ROCKS} fill="#6A6058" stroke="#3A342E" strokeWidth={0.8} />
            <path d={ROCK_LIGHT} fill="none" stroke="#9A8E80" strokeWidth={0.8} opacity={0.6} />
            {VENTS.map(([x, y], k) => [0, 1, 2].map((n) => (
              <circle key={`${k}-${n}`} className="nasu-steam" cx={x} cy={y} r="14" fill={def.url('nasu-steam')} style={{ animationDelay: `${-n * 1.6 - k}s` }} />
            )))}
            {/* Senbon Jizō: fileira de jizō de pedra com babador e gorro vermelhos, e os cata-ventos girando. */}
            {JIZO.map(([x, y, k]) => (
              <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
                <path d="M-7 0C-8 -10 -7 -20 0 -22C7 -20 8 -10 7 0Z" fill="#8E8A84" stroke="#5A5650" strokeWidth={0.6} />
                <circle cy="-26" r="5.4" fill="#9A968E" stroke="#5A5650" strokeWidth={0.6} />
                <path d="M-6 -20L0 -12L6 -20Z" fill="#C8243A" />
                <path d="M-5.6 -28C-5 -33 5 -33 5.6 -28Z" fill="#C8243A" />
                <path d="M-1.6 -26H-0.6M0.6 -26H1.6" stroke="#4A4640" strokeWidth={0.5} />
              </g>
            ))}
            {PINWHEELS.map(([x, y, c]) => (
              <g key={x} transform={`translate(${x} ${y})`}>
                <path d="M0 0V24" stroke="#C9B28A" strokeWidth={0.9} />
                <path className="nasu-pinwheel" d={PINWHEEL} fill={c} />
              </g>
            ))}
            {/* Placa de madeira com o nome do lugar, e a cerca baixa de corda em volta da pedra. */}
            <path d="M300 300V280M340 300V278M440 300V278M480 300V280" stroke="#6E5A40" strokeWidth={3} />
            <path d="M300 283Q320 288 340 281Q390 288 440 281Q460 288 480 283" fill="none" stroke="#C9B27A" strokeWidth={1.6} />
            {SHIDE.map((d, k) => <path key={d} className="garden-shide" d={d} fill="none" stroke="#F4F1EA" strokeWidth={1.4} strokeLinejoin="bevel" style={{ animationDelay: `${-k * 0.6}s` }} />)}
            <rect x="560" y="262" width="4" height="40" fill="#6E5A40" />
            <rect x="550" y="214" width="24" height="54" fill="#B89C70" stroke="#6E5A40" strokeWidth={1} />
            <path d="M548 214L562 206L576 214Z" fill="#5A4834" />
            <text x="562" y="222" fill="#2A2018" fontSize="11" writingMode="vertical-rl" textAnchor="start" fontFamily="serif">殺生石</text>
          </g>
        )}
      </g>
    </g>
  )
}
