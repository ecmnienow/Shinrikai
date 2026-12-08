import type { CSSProperties } from 'react'
import { noise, num, polar, pt, samples, type Pt } from './art'
import type { DragonEvent } from './Dragon'

// Cenário do bake-danuki: o jardim do Shōjō-ji, em Kisarazu, numa noite de lua cheia, como na lenda do
// tanuki-bayashi. O templo é famoso pelas moitas de hagi (trevo-arbustivo) do pátio; nas noites de luar os tanuki se
// juntavam ali e tocavam a pança como tambor, e o monge respondia da varanda no shamisen. Duelaram noite após noite,
// até que o chefe dos tanuki bateu com tanta força que a pança estourou; o monge o enterrou com reza no tanuki-zuka,
// o montinho que ainda está no templo.
//
// Ao fundo, as colinas e os pinheiros de Kisarazu, o muro de taipa (tsuiji) com telhas no alto e o hondō à direita:
// telhado de kawara em irimoya com o oni-gawara na ponta da cumeeira, pilares, shōji acesos por dentro e a varanda
// (engawa) com a escada. Na varanda, o monge sentado toca o shamisen; no pátio, a lanterna de pedra (ishi-dōrō), as
// moitas de hagi em flor, os tufos de susuki da noite da lua e as pedras do caminho (tobi-ishi). Entre os hagi, os
// outros tanuki da orquestra batem a pança e saltam no ataque. A cada faixa um deles foge, a nuvem cobre mais a lua e
// as flores do hagi caem; derrotado o chefe, o monge para de tocar e une as mãos, e o tanuki-zuka aparece no pátio.
const W = 680
const MOON: Pt = [104, 62]
const HILLS = 'M0 196C40 180 90 172 140 178C190 184 220 168 270 166C320 164 360 182 410 178C450 175 480 160 530 158C580 156 630 168 680 164V250H0Z'
// Pinheiros e bambus atrás do muro: x, altura e largura.
const PINES = [[30, 54, 30], [150, 44, 24], [236, 62, 34], [372, 50, 28], [446, 40, 22]]
const BAMBOO = [188, 194, 201, 318, 325, 333, 340]
// Nuvens que vão cobrindo a lua, uma a mais a cada faixa.
const CLOUDS = [[150, 58, 46], [70, 74, 40], [118, 44, 34], [96, 66, 52]]

// Muro de taipa: telhado de telhas no alto, reboco claro e a barra de madeira escura embaixo.
const WALL_CAP = 'M-4 210Q120 206 240 208Q360 206 476 210L478 218H-6Z'
const WALL_TILES = Array.from({ length: 48 }, (_, k) => `M${num(k * 10 - 2)} 210.6v7`).join('')

// Hondō: beiral com a curva (sori) subindo na ponta, água do telhado, empena do irimoya e cumeeira.
const EAVE = 'M444 158Q452 168 476 168H690V176H474Q446 176 436 162Z'
const ROOF = 'M450 160Q474 150 500 128L560 92H690V168H476Q458 168 450 160Z'
const GABLE = 'M520 124L560 92L600 124Z'
const RIDGE = 'M548 96Q560 88 576 90H690V84H574Q556 82 544 90Z'
const ONIGAWARA = 'M538 92Q534 80 542 74Q548 70 554 76Q560 82 556 92Z'
// Fileiras de telhas (kawara) descendo a água, mais juntas na empena.
const TILE_ROWS = Array.from({ length: 22 }, (_, k) => {
  const x = 506 + k * 8.4
  return `M${num(x)} ${num(Math.max(96, 126 - (x - 506) * 0.9))}L${num(x - 18)} 166`
}).join('')
const PILLARS = [482, 524, 566, 608, 650, 692]
const SHOJI = PILLARS.slice(0, -1).map((x, k) => [x + 4, PILLARS[k + 1] - 4])
// Escada da varanda para o pátio.
const STEPS = [242, 251, 260, 269, 278, 287, 296].map((y) => `M${num(604 - (y - 242) * 0.2)} ${y}H${num(646 + (y - 242) * 0.2)}`).join('')

// Pedras do caminho, do pé da escada ao centro do pátio.
const STONES = [[624, 306, 18], [580, 314, 16], [526, 308, 17], [470, 318, 18], [410, 312, 16], [196, 316, 18], [140, 308, 16]]
const GRASS = Array.from({ length: 70 }, (_, k) => [num(noise(k + 3100) * W), num(252 + noise(k + 3110) * 76), num(3 + noise(k + 3120) * 5)])
// Pétalas de hagi caídas no chão: aparecem mais a cada faixa.
const FALLEN = Array.from({ length: 60 }, (_, k) => [num(noise(k + 3200) * W), num(258 + noise(k + 3210) * 68), k % 3])
const FALL_COUNT = [6, 18, 32, 46, 60]

// Moitas de hagi: base, tamanho e semente. As do fundo (atrás do muro baixo do pátio) e as da frente.
const HAGI_BACK = [[60, 262, 62, 3300], [214, 258, 48, 3330], [452, 252, 58, 3360]]
const HAGI_FRONT = [[8, 316, 70, 3400], [664, 318, 64, 3430]]
const BLOSSOM = ['#C2477E', '#D96A9E', '#9C3A70']
// Quanto da flor ainda resta no hagi em cada faixa.
const BLOOM = [1, 0.8, 0.6, 0.42, 0.3]

// Tufos de susuki (capim-dos-pampas) da noite da lua: base e semente.
const SUSUKI = [[132, 268, 3500], [404, 258, 3520], [692, 300, 3540]]

// Orquestra dos tanuki entre os hagi: x, base, escala e lado (1 olha para a esquerda); fogem na ordem da lista.
const BAND: [number, number, number, number][] = [[98, 262, 0.95, -1], [242, 258, 0.8, 1], [170, 266, 1, -1], [472, 254, 0.75, 1], [36, 268, 0.9, -1]]
const PLAYING = [5, 4, 3, 2, 0]

// Moita de hagi: ramos finos que saem da touceira em arco e pendem nas pontas, com as folhas de três folíolos ao longo
// e os cachos de flor rosa-arroxeada nas pontas.
function Hagi({ x, y, size, seed, bloom }: { x: number; y: number; size: number; seed: number; bloom: number }) {
  const branches = Array.from({ length: 11 }, (_, k) => {
    const a = -168 + (k / 10) * 156 + (noise(seed + k) - 0.5) * 16
    const len = size * (0.65 + noise(seed + k + 20) * 0.5)
    const [dx, dy] = polar(len, a)
    const c: Pt = [x + dx * 0.55, y + dy * 1.25]
    const tip: Pt = [x + dx * 1.2, y + dy * 0.5 + len * 0.2]
    const at = (t: number): Pt => [(1 - t) ** 2 * x + 2 * (1 - t) * t * c[0] + t * t * tip[0], (1 - t) ** 2 * y + 2 * (1 - t) * t * c[1] + t * t * tip[1]]
    return { c, tip, at, k }
  })
  return (
    <g className="shojo-hagi" style={{ transformOrigin: `${x}px ${y}px` } as CSSProperties}>
      <path d={branches.map((b) => `M${x} ${y}Q${pt(b.c)} ${pt(b.tip)}`).join('')} fill="none" stroke="#3B3324" strokeWidth={0.9} />
      {branches.flatMap((b) => samples(7).slice(1).map((t, i) => {
        const [lx, ly] = b.at(t)
        const r = 2.4 - t
        return (
          <g key={`${b.k}-${i}`} transform={`translate(${num(lx)} ${num(ly)}) rotate(${num(noise(seed + b.k * 9 + i) * 360)})`} fill={i % 2 ? '#2E4630' : '#3A5638'}>
            <ellipse cx={num(r)} rx={num(r)} ry={num(r * 0.55)} />
            <ellipse cx={num(-r * 0.6)} cy={num(r * 0.9)} rx={num(r * 0.8)} ry={num(r * 0.45)} transform="rotate(-50)" />
            <ellipse cx={num(-r * 0.6)} cy={num(-r * 0.9)} rx={num(r * 0.8)} ry={num(r * 0.45)} transform="rotate(50)" />
          </g>
        )
      }))}
      {branches.flatMap((b) => samples(9).filter((t) => t > 0.45 && noise(seed + b.k * 13 + t * 100) < bloom).map((t, i) => {
        const [fx, fy] = b.at(t)
        return <circle key={`f${b.k}-${i}`} cx={num(fx + (noise(seed + i) - 0.5) * 3)} cy={num(fy + 1.4)} r={num(1.3 + noise(seed + b.k + i) * 0.9)} fill={BLOSSOM[(b.k + i) % 3]} />
      }))}
    </g>
  )
}

// Tufo de susuki: folhas finas em arco e as plumas prateadas que balançam ao vento.
function Susuki({ x, y, seed }: { x: number; y: number; seed: number }) {
  const blades = Array.from({ length: 9 }, (_, k) => {
    const a = -140 + (k / 8) * 100 + (noise(seed + k) - 0.5) * 10
    const [dx, dy] = polar(30 + noise(seed + k + 10) * 18, a)
    return `M${x} ${y}Q${num(x + dx * 0.4)} ${num(y + dy * 1.1)} ${num(x + dx)} ${num(y + dy * 0.7)}`
  }).join('')
  return (
    <g>
      <path d={blades} fill="none" stroke="#3E4A34" strokeWidth={1.1} strokeLinecap="round" />
      {/* Haste que se curva no alto e a pluma pendendo dela, em fios finos que caem para o lado da curva. */}
      {[0, 1, 2, 3].map((k) => {
        const [dx, dy] = polar(44 + noise(seed + k + 30) * 14, -116 + k * 18)
        const lean = dx < 0 ? -1 : 1
        const top: Pt = [x + dx + lean * 6, y + dy + 4]
        return (
          <g key={k} className="shojo-plume" style={{ transformOrigin: `${x}px ${y}px`, '--i': k } as CSSProperties}>
            <path d={`M${x} ${y}Q${num(x + dx * 0.8)} ${num(y + dy * 1.05)} ${pt(top)}`} fill="none" stroke="#5A5A46" strokeWidth={0.7} />
            <path d={samples(7).map((t) => {
              const [px, py] = [x + dx * (0.7 + t * 0.3) + lean * t * 6, y + dy * (0.88 + t * 0.12) + t * 4]
              return `M${num(px)} ${num(py)}q${num(lean * 2)} 2 ${num(lean * 3)} ${num(5 + t * 3)}`
            }).join('')} fill="none" stroke="#CFC8B0" strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
          </g>
        )
      })}
    </g>
  )
}

// Tanuki da orquestra, em silhueta contra o luar, de perfil para a esquerda: pança em pera, cabeça larga com as
// bochechas fofas, orelhas curtas e redondas e o focinho fino, a faixa clara da testa e do focinho em volta da máscara,
// cauda grossa com anéis e o braço que sobe e desce na pança; a borda de trás pega a luz da lua.
const BODY = 'M-11 0C-16 -5 -17 -16 -13 -23C-10 -28 -4 -30 2 -29C9 -28 14 -21 14 -12C14 -4 10 0 6 0Z'
const HEAD = 'M-13 -34C-13 -39 -8 -43 -2 -43C5 -43 9 -39 9 -34C9 -31 7 -28 4 -27C2 -25 -1 -25 -3 -26C-6 -26 -9 -28 -12 -30L-17 -32C-18 -33 -17 -34 -13 -34Z'
const EARS = 'M-9 -41C-10 -45 -8 -47 -5 -46C-3 -45 -3 -43 -4 -42ZM1 -43C1 -47 4 -48 6 -46C7 -44 6 -42 5 -41Z'
const CHEEKS = 'M-4 -27L-6 -23L-3 -25L-1 -22L1 -25L3 -22L4 -26Z'
const TAIL = 'M12 -7C17 -13 26 -11 27 -4C27 1 21 2 14 0Z'
const LEGS = 'M-8 0V2H-2V0ZM3 0V2H9V0Z'
const ARM = 'M-4 -25C-9 -23 -13 -19 -14 -14L-10 -13C-9 -17 -6 -20 -2 -22Z'
function Drummer({ x, y, k, face, i }: { x: number; y: number; k: number; face: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${num(face * -k)} ${num(k)})`}>
      <g className="shojo-drummer" style={{ '--i': i } as CSSProperties}>
        <path d={`${BODY}${HEAD}${EARS}${CHEEKS}${TAIL}${LEGS}`} fill="#16131A" />
        <path d="M-13 -8C-15 -13 -13 -19 -9 -22C-7 -16 -7 -8 -9 -3Z" fill="#2E2A36" />
        <path d="M-12 -36C-9 -39 -4 -40 0 -38M-17 -32C-14 -31 -10 -30 -7 -31" fill="none" stroke="#5A586C" strokeWidth={1.4} strokeLinecap="round" />
        <path d="M18 -10L19 -2M22 -10L23 -2" stroke="#0A080C" strokeWidth={1.6} />
        <path d="M14 -12C14 -20 9 -28 2 -29M9 -34C9 -39 5 -43 -2 -43M27 -4C26 -10 20 -12 15 -9" fill="none" stroke="#A8A6C0" strokeWidth={0.8} opacity={0.5} />
        <circle cx="-7" cy="-34" r="1" fill="#E8D890" opacity={0.8} />
        <g className="shojo-drum-arm"><path d={ARM} fill="#16131A" /></g>
      </g>
    </g>
  )
}

// Monge na varanda, sentado em seiza de perfil para o pátio: hábito preto (koromo) com o kesa marrom, cabeça raspada
// e o shamisen na coxa, a mão de cima no braço do instrumento e a de baixo batendo a palheta (bachi). Derrotado o
// chefe dos tanuki, deixa o shamisen ao lado e une as mãos (gasshō).
function Monk({ praying }: { praying: boolean }) {
  return (
    <g>
      <path d="M534 238C530 224 532 208 540 200C546 196 556 196 562 200C570 208 572 224 572 238Z" fill="#141216" />
      <path d="M548 199C556 206 562 220 564 236L556 236C554 222 550 210 544 202Z" fill="#5A3A26" />
      <path d="M548 199C556 206 562 220 564 236" fill="none" stroke="#8A6A3E" strokeWidth={0.7} />
      <path d="M534 238C530 230 530 224 532 220L548 228L560 238Z" fill="#1E1A20" />
      <path d="M540 200C536 206 534 214 534 222" fill="none" stroke="#6E6C88" strokeWidth={0.8} opacity={0.6} />
      <circle cx="548" cy="190" r="8" fill="#B89878" />
      <path d="M541 188C541 183 545 182 548 182C552 182 555 185 555 190" fill="none" stroke="#E8D0B0" strokeWidth={1} opacity={0.5} />
      <path d="M540 191L538 193L540 194" fill="none" stroke="#7A5A44" strokeWidth={0.8} />
      <path d="M542 188.6L545 189" stroke="#2A1C14" strokeWidth={0.8} strokeLinecap="round" />
      <path d="M552 186Q555 186 556 189" fill="none" stroke="#8A6A54" strokeWidth={0.6} />
      {praying ? (
        <g>
          <path d="M518 236L548 232L549 234L519 238Z" fill="#6E4A28" />
          <path d="M512 234L520 232L522 238L514 239Z" fill="#E8DCC0" />
          <path d="M541 214C538 208 539 202 542 200L545 201C543 206 543 210 545 214Z" fill="#B89878" />
          <path d="M546 214C544 208 541 204 541 198" fill="none" stroke="#141216" strokeWidth={4} strokeLinecap="round" />
          <path d="M547 206L540 236" stroke="#3A2A1E" strokeWidth={1.2} strokeDasharray="1.4 1" />
        </g>
      ) : (
        <g>
          <path d="M520 194L548 222" stroke="#5A3A20" strokeWidth={2.4} strokeLinecap="round" />
          <path d="M518 191L522 196M516 194L520 192M519 189L523 193" stroke="#2A1C10" strokeWidth={1.4} strokeLinecap="round" />
          <path d="M538 216L552 216L554 232L538 232Z" fill="#E8DCC0" stroke="#5A3A20" strokeWidth={1.2} />
          <path d="M520 194L547 224M521 193L548 223M522 193L549 222" stroke="#F0E8D0" strokeWidth={0.3} opacity={0.8} />
          <path d="M534 202C530 200 526 198 524 196" fill="none" stroke="#141216" strokeWidth={4} strokeLinecap="round" />
          <circle cx="524" cy="196" r="2.4" fill="#B89878" />
          <g className="shojo-bachi">
            <path d="M560 210C556 216 552 220 548 222" fill="none" stroke="#141216" strokeWidth={4.4} strokeLinecap="round" />
            <circle cx="548" cy="222" r="2.6" fill="#B89878" />
            <path d="M548 222L538 220L539 226Z" fill="#D8C8A0" stroke="#7A6A48" strokeWidth={0.5} />
          </g>
          {[0, 1, 2].map((i) => (
            <path key={i} className="shojo-note" d="M528 212q-6 -4 -4 -10" fill="none" stroke="#E8DCC0" strokeWidth={0.9} strokeLinecap="round" style={{ '--i': i } as CSSProperties} />
          ))}
        </g>
      )}
    </g>
  )
}

export function Shojoji({ s, lure, event }: { s: number; lure: boolean; event: DragonEvent | null }) {
  const fall = lure ? 0 : s
  return (
    <g className={`shojo s${fall}`}>
      <defs>
        <linearGradient id="shojo-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0B1224" />
          <stop offset=".5" stopColor="#1A2440" />
          <stop offset=".85" stopColor="#2E3654" />
          <stop offset="1" stopColor="#3E4460" />
        </linearGradient>
        <linearGradient id="shojo-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2A3028" />
          <stop offset=".3" stopColor="#4A4E40" />
          <stop offset=".7" stopColor="#5A5A4A" />
          <stop offset="1" stopColor="#36382E" />
        </linearGradient>
        <linearGradient id="shojo-roof" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4A5468" />
          <stop offset=".4" stopColor="#262C38" />
          <stop offset="1" stopColor="#14171E" />
        </linearGradient>
        <linearGradient id="shojo-plaster" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B4B0A4" />
          <stop offset="1" stopColor="#7A786E" />
        </linearGradient>
        <linearGradient id="shojo-shoji" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F2D898" />
          <stop offset="1" stopColor="#C89A52" />
        </linearGradient>
        <radialGradient id="shojo-moon-halo">
          <stop offset=".25" stopColor="#F4ECCF" stopOpacity={0.55} />
          <stop offset="1" stopColor="#F4ECCF" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="shojo-moon" cx=".4" cy=".38">
          <stop offset="0" stopColor="#FFFBEA" />
          <stop offset=".7" stopColor="#F2E6C2" />
          <stop offset="1" stopColor="#D8C89E" />
        </radialGradient>
        <radialGradient id="shojo-lamp">
          <stop offset="0" stopColor="#FFD890" stopOpacity={0.6} />
          <stop offset="1" stopColor="#FFD890" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="shojo-cloud" cx=".5" cy=".4">
          <stop offset="0" stopColor="#3C4462" />
          <stop offset=".7" stopColor="#262C46" stopOpacity={0.9} />
          <stop offset="1" stopColor="#262C46" stopOpacity={0} />
        </radialGradient>
        <filter id="shojo-soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.4" /></filter>
        <clipPath id="shojo-frame"><rect width={W} height={330} rx={14} /></clipPath>
      </defs>
      <g clipPath="url(#shojo-frame)">
        <rect width={W} height={330} fill="url(#shojo-sky)" />
        {samples(36).map((u, k) => (
          <circle key={k} className={k % 5 === 0 ? 'shojo-star' : undefined} cx={num(8 + u * 664)} cy={num(6 + noise(k + 3000) * 130)} r={num(0.4 + noise(k + 3010) * 0.7)}
            fill="#E8ECF4" opacity={num(0.2 + noise(k + 3020) * 0.45)} style={{ '--i': k } as CSSProperties} />
        ))}

        {/* Lua cheia da lenda, com os mares e o halo; as nuvens a cobrem mais a cada faixa. */}
        <circle cx={MOON[0]} cy={MOON[1]} r="96" fill="url(#shojo-moon-halo)" />
        <circle cx={MOON[0]} cy={MOON[1]} r="26" fill="url(#shojo-moon)" />
        <path d="M92 54c6 -5 14 -3 15 3c1 6 -6 9 -12 7c-4 -2 -6 -6 -3 -10Z M110 70c4 -2 9 1 8 5c-1 3 -7 4 -9 1Z M88 72c3 0 5 2 3 4c-2 2 -5 0 -3 -4Z M114 50c2 -1 5 0 5 2c0 2 -3 3 -5 2Z" fill="#CDBE96" opacity={0.6} />
        {CLOUDS.slice(0, fall).map(([x, y, r], k) => (
          <ellipse key={k} className="shojo-cloud" cx={x} cy={y} rx={r} ry={num(r * 0.32)} fill="url(#shojo-cloud)" style={{ '--i': k } as CSSProperties} />
        ))}

        {/* Colinas, pinheiros e bambus atrás do muro. */}
        <path d={HILLS} fill="#1A2032" />
        {PINES.map(([x, h, w], k) => (
          <g key={k} fill="#121822">
            <path d={`M${x} 212V${212 - h * 0.5}`} stroke="#121822" strokeWidth={2.4} />
            {[0, 1, 2].map((j) => <ellipse key={j} cx={num(x + (noise(k * 3 + j + 3050) - 0.5) * w * 0.6)} cy={num(212 - h + j * h * 0.28)} rx={num(w * (0.45 + j * 0.15))} ry={num(h * 0.13)} />)}
          </g>
        ))}
        {BAMBOO.map((x, k) => (
          <g key={x} className="shojo-bamboo" style={{ transformOrigin: `${x}px 212px`, '--i': k } as CSSProperties}>
            <path d={`M${x} 212Q${x + 2} 170 ${x + 6} 128`} fill="none" stroke="#18222A" strokeWidth={2} />
            <path d={`M${x + 3} 168l10 -4M${x + 4} 150l-11 -3M${x + 5} 138l9 -6`} fill="none" stroke="#18222A" strokeWidth={2.4} strokeLinecap="round" />
          </g>
        ))}

        {/* Muro de taipa (tsuiji) com o telhado de telhas. */}
        <path d={WALL_CAP} fill="#1C2028" />
        <path d={WALL_TILES} stroke="#2E3440" strokeWidth={1.4} />
        <rect x="-4" y="218" width="482" height="30" fill="url(#shojo-plaster)" opacity={0.55} />
        <path d="M-4 226H478M-4 232H478M-4 238H478" stroke="#5A584E" strokeWidth={0.6} opacity={0.6} />
        <rect x="-4" y="242" width="482" height="8" fill="#26221E" />

        {/* Hondō: telhado de kawara em irimoya, pilares, shōji acesos e a varanda com a escada. */}
        <path d={ROOF} fill="url(#shojo-roof)" />
        <path d={TILE_ROWS} stroke="#0E1016" strokeWidth={1.2} opacity={0.7} clipPath="url(#shojo-frame)" />
        <path d={GABLE} fill="#2A2420" stroke="#14171E" strokeWidth={1} />
        <path d="M530 116H590M540 108H580M548 100H572" stroke="#3E342C" strokeWidth={0.8} />
        <path d={RIDGE} fill="#0E1016" />
        <path d={ONIGAWARA} fill="#2A303C" stroke="#0E1016" strokeWidth={0.8} />
        <path d="M542 80Q546 77 550 80M546 84h4" fill="none" stroke="#8A90A0" strokeWidth={0.6} opacity={0.6} />
        <path d={EAVE} fill="#0E1016" />
        <path d="M444 158Q452 168 476 168H690" fill="none" stroke="#7A84A0" strokeWidth={0.7} opacity={0.5} />
        <rect x="470" y="176" width="220" height="62" fill="#1E1A18" />
        {SHOJI.map(([a, b], k) => (
          <g key={k}>
            <rect className="shojo-room" x={a} y="180" width={b - a} height="54" fill="url(#shojo-shoji)" opacity={s === 4 ? 0.9 : 0.72} />
            <path d={`${[1, 2, 3].map((j) => `M${num(a + ((b - a) * j) / 4)} 180V234`).join('')}${[1, 2, 3, 4, 5].map((j) => `M${a} ${180 + j * 9}H${b}`).join('')}`} stroke="#4A3A28" strokeWidth={0.6} />
          </g>
        ))}
        {PILLARS.map((x) => <rect key={x} x={x - 3} y="174" width="6" height="74" fill="#2A201A" />)}
        <path d="M466 238H690V244H466Z" fill="#3A2E24" />
        <path d="M466 238H690" stroke="#8A7A62" strokeWidth={0.8} opacity={0.6} />
        <rect x="466" y="244" width="224" height="8" fill="#1A1614" />
        <path d="M600 242H650L656 300H594Z" fill="#2E241C" />
        <path d={STEPS} stroke="#6A5A44" strokeWidth={1} />
        <path d="M600 242L594 300M650 242L656 300" stroke="#1A1410" strokeWidth={2} />
        <circle cx="472" cy="200" r="18" fill="url(#shojo-lamp)" className="shojo-glow" />
        <Monk praying={s === 4} />

        {/* Chão do pátio, com a relva rala e as pedras do caminho. */}
        <path d="M0 250H680V330H0Z" fill="url(#shojo-ground)" />
        <path d="M0 250H680" stroke="#7A7E8E" strokeWidth={0.6} opacity={0.3} />
        {GRASS.map(([x, y, h], k) => <path key={k} d={`M${x} ${y}l-1 -${h}M${x} ${y}l1.6 -${h}`} stroke="#3A4434" strokeWidth={0.7} />)}
        {STONES.map(([x, y, r], k) => (
          <g key={k}>
            <ellipse cx={x} cy={y} rx={r} ry={num(r * 0.32)} fill="#5E5E58" />
            <ellipse cx={x - 2} cy={y - 1.4} rx={num(r * 0.7)} ry={num(r * 0.18)} fill="#8A8A82" opacity={0.6} />
          </g>
        ))}

        {/* Ishi-dōrō: base, haste, câmara da luz com a janela acesa, chapéu de pontas viradas e a joia no alto. */}
        <g>
          <ellipse cx="30" cy="290" rx="40" ry="6" fill="url(#shojo-lamp)" className="shojo-glow" />
          <path d="M14 290H46L42 282H18Z" fill="#4A4A46" />
          <path d="M24 282V254H36V282Z" fill="#5A5A54" />
          <path d="M16 254H44L40 248H20Z" fill="#4A4A46" />
          <path d="M20 248V230H40V248Z" fill="#3E3E3A" />
          <path d="M24 234H36V246H24Z" fill="#F2C870" className="shojo-glow" />
          <path d="M30 234V246M24 240H36" stroke="#3E3E3A" strokeWidth={1} />
          <path d="M8 230Q12 226 18 224L30 216L42 224Q48 226 52 230Q44 229 30 229Q16 229 8 230Z" fill="#4E4E4A" />
          <path d="M8 230Q6 227 9 226M52 230Q54 227 51 226" fill="none" stroke="#4E4E4A" strokeWidth={1.6} />
          <path d="M26 216Q26 210 30 208Q34 210 34 216Z" fill="#5A5A54" />
          <path d="M30 208V204" stroke="#5A5A54" strokeWidth={1.6} />
          <circle cx="56" cy="236" r="26" fill="url(#shojo-lamp)" className="shojo-glow" />
        </g>

        {HAGI_BACK.map(([x, y, size, seed]) => <Hagi key={seed} x={x} y={y} size={size} seed={seed} bloom={BLOOM[fall]} />)}
        <g key={event?.id} className={event ? `shojo-${event.kind}` : undefined}>
          {BAND.slice(0, PLAYING[fall]).map(([x, y, k, face], i) => <Drummer key={x} x={x} y={y} k={k} face={face} i={i} />)}
        </g>
        {SUSUKI.map(([x, y, seed]) => <Susuki key={seed} x={x} y={y} seed={seed} />)}

        {/* Tanuki-zuka: o montinho onde o monge enterrou o chefe dos tanuki, com a tábua (sotoba), a pedra e a oferenda. */}
        {s === 4 && (
          <g className="shojo-grave" transform="translate(372 -2)">
            <ellipse cx="170" cy="272" rx="34" ry="9" fill="#3A3428" />
            <path d="M138 272Q150 258 170 257Q190 258 202 272Z" fill="#4E4434" />
            <path d="M144 268Q158 262 170 262" fill="none" stroke="#6E6450" strokeWidth={0.8} />
            <path d="M174 260V226L177 222L180 226V260Z" fill="#B8A88A" stroke="#5A4E3A" strokeWidth={0.6} />
            <path d="M177 230V256M175.6 233h3M175.6 240h3M175.6 247h3" stroke="#2A2018" strokeWidth={0.6} />
            <path d="M156 266Q156 258 162 257Q168 258 168 266Z" fill="#6E6E66" />
            <path d="M186 268h8v-3h-8Z" fill="#7A2E22" />
            <circle cx="190" cy="263" r="2.4" fill="#E8E0CC" />
            <path className="shojo-incense" d="M150 266V258" stroke="#8A7A5A" strokeWidth={0.6} />
            <path className="shojo-smoke" d="M150 258q-3 -6 0 -12q3 -6 0 -12" fill="none" stroke="#C8C4D0" strokeWidth={0.8} opacity={0.5} />
          </g>
        )}

        {FALLEN.slice(0, FALL_COUNT[fall]).map(([x, y, c], k) => <ellipse key={k} cx={x} cy={y} rx="1.4" ry="0.8" fill={BLOSSOM[Number(c)]} opacity={0.75} />)}
        {HAGI_FRONT.map(([x, y, size, seed]) => <Hagi key={seed} x={x} y={y} size={size} seed={seed} bloom={BLOOM[fall]} />)}
      </g>
    </g>
  )
}
