import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { add, at, blob, DefsScope, frame, noise, num, pt, samples, scoped, STILL, useDef, useScope, type Pt } from '../battle/art'
import { DRAGON, Dragon, SCALES, TAIL_HALF, TAIL_LEN, type DragonEvent, type DragonLook, type JawMotion } from './Dragon'
import { MouthCorner } from './parts/MouthCorner'
import { SkyRuins } from '../scenes/SkyRuins'
import { cracks } from './Zirnitra'

/*
 * Dragão ancestral (lenda em lore.ts): pele de pedra em placas, com líquen por cima, e o raio carmesim correndo por
 * dentro das fendas. Duas cabeças, e do pescoço do meio, colado aos outros dois, sobra o toco cauterizado com a
 * vértebra partida, de onde ainda saltam raios. Desenhado sobre o dragão europeu (Dragon), com os dois pescoços a mais
 * (DragonLook.necks), a coroa de pontas na cabeça e a barba de tentáculos de pedra sob a mandíbula.
 *
 * Degraus de dano: vinte e quatro por batalha. Do 0 ao 2 ele é a isca, o ovo de pedra que as asas fechadas formam,
 * flutuando (ver Egg); do 3 ao 23 anda, e a cada degrau cai uma crosta de pedra, abre-se um rasgo, rasga-se a asa,
 * quebra-se uma ponta da coroa ou um tentáculo da barba, enquanto o raio enfraquece; no 24 (derrota) apaga.
 */
const STEPS = 24
const LURE_STEPS = 3
// Contado em inteiros, para o fim da isca cair junto com os 87,5% dos outros (3 de 24).
const stepOf = (hp: number, max: number) => (max > 0 && hp > 0 ? Math.min(STEPS - 1, Math.max(0, Math.floor(((max - hp) * STEPS) / max + 1e-9))) : STEPS)
// Carga do raio no degrau n: cheia ao acordar, caindo até 0,2 no último degrau vivo; derrotado, nenhuma.
const chargeOf = (n: number) => (n >= STEPS ? 0 : n < LURE_STEPS ? 1 : 1 - ((n - LURE_STEPS) * 0.8) / (STEPS - 1 - LURE_STEPS))

const BOLT = '#FF2E3A'
const BOLT_CORE = '#FFE4E0'
const BOLT_DEEP = '#6A0010'
const STONE = '#8E877B'
const STONE_DARK = '#46423C'
const STONE_LIGHT = '#CFC8B8'
const LICHEN = '#9AA25E'
const GORE = '#4A080C'
const SKIN = ['#7C6E5C', '#776A59', '#6E6456', '#625B52', '#4E4A45']
const FAR = ['#4A4137', '#463E35', '#403A33', '#38342F', '#2C2A27']
// Canto da boca na pele de cada cabeça: membrana carmesim escura, com a borda molhada no vermelho do raio.
const LIP_FLESH = ['#5A1A1C', '#561A1C', '#4E1C1D', '#441E1E', '#341C1C']
const mouthOf = (skin: string[]): DragonLook['mouth'] => (s, jaw) => <MouthCorner jaw={jaw} skin={skin[s]} field={SCALES.head} flesh={LIP_FLESH[s]} ink="#1E1A16" shine={STONE_LIGHT} wet={BOLT} />

const vars = (v: Record<string, string | number>) => v as CSSProperties
const rad = (deg: number) => (deg * Math.PI) / 180

/** Risco de raio: o halo largo, o miolo carmesim e o fio claro no meio, tremeluzindo; apagado, só o sulco escuro. */
function Bolt({ d, charge, w = 1 }: { d: string; charge: number; w?: number }) {
  if (charge === 0) return <path d={d} fill="none" stroke="#1A1412" strokeWidth={1.3 * w} strokeLinecap="round" strokeLinejoin="round" />
  return (
    <g opacity={charge}>
      <g className="ancient-flicker" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} stroke={BOLT} strokeWidth={4 * w} opacity={0.22} />
        <path d={d} stroke={BOLT} strokeWidth={1.5 * w} />
        <path d={d} stroke={BOLT_CORE} strokeWidth={0.55 * w} />
      </g>
    </g>
  )
}

// Zigue-zague de raio de a até b em n trechos, desviando até jag para os lados.
const zigzag = ([ax, ay]: Pt, [bx, by]: Pt, n: number, jag: number, seed: number) => {
  const len = Math.hypot(bx - ax, by - ay)
  const [nx, ny] = [(ay - by) / len, (bx - ax) / len]
  return `M${samples(n).map((u, k) => {
    const off = k === 0 || k === n ? 0 : (noise(seed + k) - 0.5) * 2 * jag
    return pt([ax + (bx - ax) * u + nx * off, ay + (by - ay) * u + ny * off])
  }).join('L')}`
}

// Ponta curva de a, com o comprimento len na direção deg, curvando bend para o lado e com a largura w na base; quebrada,
// sobra a raiz com a ponta lascada.
const spire = ([x, y]: Pt, len: number, deg: number, w: number, bend: number, broken = false) => {
  const l = broken ? len * 0.4 : len
  const [dx, dy] = [Math.cos(rad(deg)), Math.sin(rad(deg))]
  const [nx, ny] = [-dy, dx]
  const at = (u: number, side: number): Pt => {
    const b = bend * Math.sin(Math.PI * u * 0.5) * u
    const half = (w / 2) * (1 - u) ** 0.8
    return [x + dx * len * u + nx * (b + side * half), y + dy * len * u + ny * (b + side * half)]
  }
  const u = l / len
  const tip = broken ? `L${pt(at(u, 0.6))}L${pt(at(u * 0.85, 0))}L${pt(at(u, -0.7))}` : `L${pt(at(1, 0))}`
  return `M${samples(6).map((k) => pt(at(k * u, 1))).join('L')}${tip}L${samples(6).reverse().map((k) => pt(at(k * u, -1))).join('L')}Z`
}

/*
 * Crosta de pedra sobre as escamas: o centro, os raios, a semente do contorno e o degrau em que se parte (0: nunca).
 * Inteira, é pedra cinza com a borda de cima clara, poros e líquen; partida, sobra a cicatriz em carne viva com a fenda
 * acesa, que entra estourando (ancient-chip).
 */
type Crust = [Pt, number, number, number]
function Crusts({ list, n, seed }: { list: Crust[]; n: number; seed: number }) {
  const def = useDef()
  const charge = chargeOf(n)
  return (
    <g>
      {list.map(([c, rx, ry, from], k) => {
        const s = seed + k * 13
        if (from > 0 && from <= n) {
          return (
            <g key={k} className={from === n ? 'ancient-chip' : undefined}>
              <path d={blob(c, rx * 0.9, ry * 0.85, s, 0.5)} fill={GORE} stroke="#1A0606" strokeWidth={0.6} />
              <path d={blob(c, rx * 0.6, ry * 0.5, s + 5, 0.6)} fill={def.url('ancient-raw')} />
              <Bolt d={cracks([[[c[0] - rx * 0.6, c[1] - ry * 0.1], [c[0] + rx * 0.6, c[1] + ry * 0.2], s + 9]])} charge={charge} w={0.7} />
            </g>
          )
        }
        return (
          <g key={k}>
            <path d={blob(c, rx, ry, s, 0.7)} fill={def.url('ancient-stone')} stroke="#2A2620" strokeWidth={0.5} opacity={0.88} />
            <path d={`M${num(c[0] - rx * 0.7)} ${num(c[1] - ry * 0.55)}Q${num(c[0])} ${num(c[1] - ry * 1.05)} ${num(c[0] + rx * 0.7)} ${num(c[1] - ry * 0.55)}`} fill="none" stroke={STONE_LIGHT} strokeWidth={0.7} opacity={0.6} />
            {[0, 1, 2, 3].map((j) => <circle key={j} cx={num(c[0] + (noise(s + j) - 0.5) * rx * 1.2)} cy={num(c[1] + (noise(s + j + 4) - 0.4) * ry * 1.1)} r={num(0.4 + noise(s + j + 8) * 0.6)} fill={STONE_DARK} />)}
            {noise(s + 2) < 0.5 && <path d={blob([c[0] + rx * 0.25, c[1] + ry * 0.2], rx * 0.3, ry * 0.25, s + 3, 0.8)} fill={LICHEN} opacity={0.4} />}
            <path d={cracks([[[c[0] - rx * 0.5, c[1] - ry * 0.3], [c[0] + rx * 0.4, c[1] + ry * 0.4], s + 7]])} fill="none" stroke="#24201C" strokeWidth={0.6} />
          </g>
        )
      })}
    </g>
  )
}

/*
 * Rasgo: o degrau em que abre e os riscos ("Mx yLx y" cada). Cada risco é uma fenda escura com a carne funda por
 * dentro, o raio vazando pelo fundo e o sangue escorrendo da ponta de baixo, mais longo com o dano.
 */
type Gash = { from: number; d: string; w?: number }
const slit = ([ax, ay]: Pt, [bx, by]: Pt, half: number, seed: number) => {
  const len = Math.hypot(bx - ax, by - ay)
  const [nx, ny] = [(ay - by) / len, (bx - ax) / len]
  const side = (dir: number) => samples(8).map((u, k): Pt => {
    const w = half * Math.sin(Math.PI * u) ** 1.3 * (0.6 + 0.8 * noise(seed + k + (dir > 0 ? 0 : 20)))
    return [ax + (bx - ax) * u + nx * w * dir, ay + (by - ay) * u + ny * w * dir]
  })
  return `M${side(1).map(pt).join('L')}L${side(-1).reverse().map(pt).join('L')}Z`
}
function Gashes({ list, n, seed }: { list: Gash[]; n: number; seed: number }) {
  const def = useDef()
  return (
    <g>
      {list.filter(({ from }) => from <= n).map(({ from, d, w = 1.8 }, k) => (
        <g key={k} className={from === n ? 'ancient-chip' : undefined}>
          {[...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)/g)].map((m, j) => {
            const [a, b]: Pt[] = [[+m[1], +m[2]], [+m[3], +m[4]]]
            const low = a[1] > b[1] ? a : b
            const len = 3 + (n - from) * 0.5 + noise(seed + k * 7 + j) * 4
            return (
              <g key={j}>
                <path d={slit(a, b, w * 1.3, seed + k * 31 + j * 7)} fill="#140606" />
                <path d={slit(a, b, w, seed + k * 31 + j * 7 + 40)} fill={def.url('ancient-raw')} />
                <path d={slit(a, b, w * 0.2, seed + k * 31 + j * 7 + 80)} fill={BOLT_CORE} opacity={chargeOf(n)} />
                <path d={`M${num(low[0] - 1)} ${num(low[1])}Q${num(low[0] - 1.2)} ${num(low[1] + len * 0.7)} ${num(low[0])} ${num(low[1] + len)}Q${num(low[0] + 1.2)} ${num(low[1] + len * 0.7)} ${num(low[0] + 1)} ${num(low[1])}Z`} fill={GORE} />
              </g>
            )
          })}
        </g>
      ))}
    </g>
  )
}

// --- Cabeça (nas coordenadas dela, antes de encolher; ver HEAD_FIT) ---

/*
 * Coroa: chifres longos de pedra que nascem do alto do crânio, da testa à nuca (ao longo de CREST), e varrem para trás
 * curvando como uma cabeleira: os da frente saem erguidos e os de trás já deitados (onde na curva, direção, comprimento,
 * quanto curvam até a ponta, largura). A fileira de trás, mais escura, fica entre os da frente. CROWN_BREAK é o degrau
 * em que cada um da frente se parte, na cabeça de cá (0) e na de lá (1); 0: nunca.
 */
const CREST: [Pt, Pt, Pt] = [[236, 74], [282, 68], [292, 100]]
const crestAt = (t: number): Pt => {
  const [[ax, ay], [cx, cy], [bx, by]] = CREST
  return [(1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t ** 2 * bx, (1 - t) ** 2 * ay + 2 * (1 - t) * t * cy + t ** 2 * by]
}
type Sweep = [number, number, number, number, number]
const CROWN: Sweep[] = [[0.1, -72, 42, 82, 6.5], [0.3, -58, 58, 78, 7.5], [0.5, -44, 68, 70, 8], [0.7, -30, 64, 62, 7.5], [0.9, -16, 50, 52, 6.5]]
const CROWN_BACK: Sweep[] = [[0.2, -66, 54, 80, 5], [0.4, -52, 66, 74, 5.2], [0.6, -38, 70, 66, 5.2], [0.8, -24, 58, 56, 5]]
// Chifre que sai de base na direção deg e vai curvando curl graus até a ponta, afinando da largura w: o contorno e a
// linha clara do dorso. Partido, sobra a raiz com a ponta lascada.
const sweep = ([x, y]: Pt, len: number, deg: number, curl: number, w: number, broken = false) => {
  const l = broken ? len * 0.4 : len
  const angles = samples(14).map((u) => rad(deg + curl * ((u * l) / len) ** 1.3))
  const spine = angles.reduce<Pt[]>((acc, a, k) => (k === 0 ? [[x, y]] : [...acc, add(acc[k - 1], [(Math.cos(a) * l) / 14, (Math.sin(a) * l) / 14])]), [])
  const half = (k: number) => (w / 2) * (1 - ((k / 14) * l) / len) ** 0.9 + 0.25
  const side = (dir: number, f = 1) => spine.map((q, k) => add(q, [-Math.sin(angles[k]) * half(k) * dir * f, Math.cos(angles[k]) * half(k) * dir * f]))
  const a = angles[14]
  const tip = broken ? `L${pt(add(spine[14], [Math.cos(a) * 2 + Math.sin(a) * 0.8, Math.sin(a) * 2 - Math.cos(a) * 0.8]))}` : ''
  return { d: `M${side(1).map(pt).join('L')}${tip}L${side(-1).reverse().map(pt).join('L')}Z`, ridge: `M${side(-1, 0.45).slice(1, -2).map(pt).join('L')}` }
}
const crown = (list: Sweep[], breaks?: number[], n = 0) => list.map(([t, deg, len, curl, w], k) => sweep(crestAt(t), len, deg, curl, w, breaks !== undefined && breaks[k] > 0 && breaks[k] <= n))
/*
 * O sopro é de raio: dentro da baforada (que o Dragon desenha da boca, em 166 121, até uns 140 à esquerda), o tronco do
 * raio e dois galhos acendem junto com a mandíbula aberta.
 */
const BREATH_BOLTS = [zigzag([162, 121], [30, 134], 9, 6, 7180), zigzag([112, 126], [64, 104], 4, 5, 7190), zigzag([86, 129], [48, 150], 4, 5, 7195)].join('')
const CROWN_BREAK = [[0, 15, 0, 6, 21], [1, 0, 17, 0, 9]]
/*
 * Modelado do rosto, só com luz e sombra, para o crânio ganhar volume sem peças por cima: a cavidade da têmpora atrás
 * do olho, a face funda embaixo dele, o brilho da maçã do rosto e da sobrancelha, e o focinho mais claro, de osso gasto.
 * Na sobrancelha, dois esporões curtos.
 */
const TEMPLE: Pt = [262, 90]
const BROW_SPURS = [[248, 75, -34, 8], [258, 76.5, -20, 9]].map(([x, y, deg, len]) => spire([x, y], len, deg, 3, -1)).join('')
const FACE_BOLTS = cracks([[[236, 100], [270, 104], 7101]])
/*
 * Barba de fios de pedra finos e longos sob a mandíbula, do queixo à garganta, em duas camadas (a de trás mais escura e
 * mais longa): cada fio cai para baixo e vai curvando para trás, com comprimento e espaçamento irregulares (base,
 * comprimento, direção, curva, largura). BEARD_BREAK é o degrau em que cada fio da frente se parte.
 */
const beardOf = (count: number, from: number, to: number, long: number, seed: number) => Array.from({ length: count }, (_, k): [Pt, number, number, number, number] => {
  const u = k / (count - 1)
  const x = from + (u + (noise(seed + k + 40) - 0.5) * 0.06) * (to - from)
  return [[x, 127 + Math.sin(Math.PI * u) * 11 - u * 2], 12 + Math.sin(Math.PI * (u * 0.85 + 0.1)) * long + noise(seed + k) * 16, 100 - u * 22, -(36 + noise(seed + k + 20) * 24), 1.6 + Math.sin(Math.PI * u) * 0.8]
})
const BEARD = beardOf(13, 164, 276, 40, 7460)
const BEARD_BACK = beardOf(7, 176, 268, 52, 7480)
const BEARD_BREAK = [[0, 0, 0, 0, 11, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 21, 0, 0, 13, 0, 0, 0]]
const EYE: Pt = [233, 86.2]
// A pálpebra pesa primeiro na cabeça de lá.
const EYE_HEAVY = [18, 16]

// Tentáculo de pedra que sai de base na direção deg com o comprimento len, ondulando e afinando a partir da largura
// thick; partido, termina em lasca.
const tendril = ([x, y]: Pt, len: number, seed: number, broken: boolean, deg = 49, thick = 2.6) => {
  const l = broken ? len * 0.35 : len
  const [dx, dy] = [Math.cos(rad(deg)), Math.sin(rad(deg))]
  const sway = (noise(seed) - 0.5) * 6
  const spine = (u: number): Pt => {
    const o = Math.sin(u * 5 + seed) * sway * u
    return [x + dx * u * l - dy * o, y + dy * u * l + dx * o]
  }
  const w = (u: number) => thick * (1 - u) ** 1.2 + 0.35
  const edge = (dir: number) => samples(10).map((u): Pt => add(spine(u), [-dy * w(u) * dir, dx * w(u) * dir]))
  return `M${edge(-1).map(pt).join('L')}${broken ? `L${pt(add(spine(1), [dx * 1.5 - dy * 0.8, dy * 1.5 + dx * 0.8]))}` : ''}L${edge(1).reverse().map(pt).join('L')}Z`
}
/*
 * Juba de tentáculos de pedra caindo da nuca por cima do pescoço (base, comprimento, direção), mais grossos que os da
 * barba, e o degrau em que se partem, por cabeça.
 */
const MANE: [Pt, number, number][] = [[[288, 92], 30, 10], [[294, 99], 42, 22], [[296, 108], 48, 32], [[292, 117], 40, 44], [[284, 124], 30, 56]]
const MANE_BREAK = [[0, 18, 0, 0, 0], [0, 0, 0, 22, 0]]
// Cicatriz antiga de garra no focinho da cabeça de lá: três sulcos paralelos de pele repuxada.
const SCAR = [0, 1, 2].map((k) => `M${164 + k * 7} ${84 + k * 2}Q${176 + k * 7} ${94 + k * 2} ${186 + k * 6} ${108 + k}`).join('')

function Head({ n, which, jaw }: { n: number; which: number; jaw: JawMotion }) {
  const def = useDef()
  const charge = chargeOf(n)
  const live = n < STEPS
  return (
    <g>
      {/* Modelado do rosto. */}
      <g clipPath="url(#dragon-head-clip)">
        <rect x={130} y={60} width={170} height={60} fill={def.url('ancient-planes')} />
        <path d="M146 96Q178 92 214 90Q224 90 228 92" fill="none" stroke="#14100E" strokeWidth={3} strokeLinecap="round" opacity={0.3} />
        <path d="M148 94.6Q178 90.6 214 88.6" fill="none" stroke="#E8DCC4" strokeWidth={0.8} strokeLinecap="round" opacity={0.35} />
        <ellipse cx={EYE[0]} cy={EYE[1]} rx={15} ry={8} fill={def.url('ancient-hollow')} opacity={0.8} />
        <path d="M222 91.5Q232 94 244 88" fill="none" stroke="#E8DCC4" strokeWidth={0.9} strokeLinecap="round" opacity={0.4} />
        <ellipse cx={TEMPLE[0]} cy={TEMPLE[1]} rx={16} ry={9} fill={def.url('ancient-hollow')} />
        <ellipse cx={238} cy={105} rx={26} ry={6} fill={def.url('ancient-hollow')} opacity={0.55} />
        <path d="M139 96Q160 86 214 82L214 92Q170 96 142 106Z" fill={def.url('ancient-snout')} />
        <ellipse cx={248} cy={98} rx={22} ry={4.5} fill={def.url('ancient-sheen')} />
        <ellipse cx={230} cy={78} rx={16} ry={3.5} fill={def.url('ancient-sheen')} />
        <ellipse cx={180} cy={88} rx={26} ry={3} fill={def.url('ancient-sheen')} opacity={0.7} />
      </g>
      <path d={BROW_SPURS} fill={def.url('ancient-horn')} stroke="#1E1A16" strokeWidth={0.5} />
      {/* Coroa: a fileira de trás, a sombra das raízes e a da frente. */}
      {crown(CROWN_BACK).map(({ d }, k) => <path key={k} d={d} fill="#3A352E" stroke="#1A1612" strokeWidth={0.5} strokeLinejoin="round" />)}
      {CROWN.map(([t, , , , w], k) => <ellipse key={k} cx={crestAt(t)[0]} cy={crestAt(t)[1] + 1.5} rx={w * 0.7} ry={2.2} fill="#14100E" opacity={0.45} />)}
      {crown(CROWN, CROWN_BREAK[which], n).map(({ d, ridge }, k) => (
        <g key={k}>
          <path d={d} fill={def.url('ancient-horn')} stroke="#1E1A16" strokeWidth={0.6} strokeLinejoin="round" />
          <path d={ridge} fill="none" stroke={STONE_LIGHT} strokeWidth={0.7} strokeLinecap="round" opacity={0.6} />
        </g>
      ))}
      {MANE.map(([at, len, deg], k) => {
        const lost = MANE_BREAK[which][k]
        return <path key={k} className="ancient-sway" d={sweep(at, len, deg - 14, 40, 5.5, lost > 0 && lost <= n).d} fill={def.url('ancient-tendril')} stroke="#1E1A16" strokeWidth={0.5} style={vars({ '--d': `${num(-noise(7650 + k) * 3)}s` })} />
      })}
      {which === 1 && (
        <g fill="none" strokeLinecap="round">
          <path d={SCAR} stroke="#1A1410" strokeWidth={2.4} opacity={0.6} />
          <path d={SCAR} stroke="#8A7A66" strokeWidth={1} transform="translate(-0.5 -0.6)" />
        </g>
      )}
      <Bolt d={FACE_BOLTS} charge={charge} w={0.7} />
      {/* O raio aceso dentro do olho, pulsando; pesado, a pálpebra desce até a metade. */}
      {live && (
        <g opacity={charge}>
          <circle className="ancient-pulse" cx={EYE[0]} cy={EYE[1]} r={13} fill={def.url('ancient-eyeglow')} />
        </g>
      )}
      {live && which === 1 && <ellipse cx={EYE[0] + 0.6} cy={EYE[1]} rx={4.6} ry={3.4} fill="#E0D8D0" opacity={0.3} />}
      {live && n >= EYE_HEAVY[which] && <path d="M220 88 Q229 80.5 244 83.5 Q236 88 220 88Z" fill={(which ? FAR : SKIN)[3]} />}
      {live && (
        <g opacity={0}>
          {jaw.sync('opacity', '0', String(charge))}
          <g className="ancient-flicker" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={BREATH_BOLTS} stroke={BOLT} strokeWidth={4} opacity={0.4} />
            <path d={BREATH_BOLTS} stroke={BOLT_CORE} strokeWidth={1.4} />
          </g>
        </g>
      )}
      {/* Brasa carmesim na narina, de onde sai a fumaça. */}
      {live && <g opacity={charge}><ellipse className="ancient-pulse" cx={150.5} cy={96} rx={2} ry={1.3} fill={BOLT} /></g>}
    </g>
  )
}

function Jaw({ n, which }: { n: number; which: number }) {
  const def = useDef()
  return (
    <g>
      {BEARD_BACK.map(([at, len, deg, curl, w], k) => <path key={k} className="ancient-sway" d={sweep(at, len, deg, curl, w).d} fill="#26221E" style={vars({ '--d': `${num(-noise(7420 + k) * 3)}s` })} />)}
      {BEARD.map(([at, len, deg, curl, w], k) => {
        const lost = BEARD_BREAK[which][k]
        return <path key={k} className="ancient-sway" d={sweep(at, len, deg, curl, w, lost > 0 && lost <= n).d} fill={def.url('ancient-tendril')} stroke="#1E1A16" strokeWidth={0.4} style={vars({ '--d': `${num(-noise(7400 + k) * 3)}s` })} />
      })}
      <Bolt d={cracks([[[176, 126], [244, 133], 7500 + which]])} charge={chargeOf(n)} w={0.6} />
    </g>
  )
}

// --- Pescoços (nas coordenadas do pescoço do Dragon) ---

const NECK_CRUSTS: Crust[][] = [
  [[[340, 156], 14, 8, 8], [[300, 116], 9, 6, 0]],
  [[[338, 154], 13, 7, 0], [[310, 128], 10, 6, 14]],
]
const NECK_BOLTS = [cracks([[[360, 180], [334, 150], 7601], [[322, 144], [300, 120], 7611], [[286, 140], [300, 176], 7621]]), cracks([[[356, 176], [330, 148], 7631], [[318, 138], [294, 112], 7641]])]
const NECK_GASHES: Gash[][] = [[{ from: 13, d: 'M292 146L306 162M300 142L314 158' }], [{ from: 20, d: 'M318 150L330 166' }]]

function Neck({ n, which }: { n: number; which: number }) {
  return (
    <g>
      <Bolt d={NECK_BOLTS[which]} charge={chargeOf(n)} />
      <Crusts list={NECK_CRUSTS[which]} n={n} seed={7700 + which * 40} />
      <Gashes list={NECK_GASHES[which]} n={n} seed={7800 + which * 40} />
    </g>
  )
}

/*
 * O pescoço do meio, cortado na linha CUT_A–CUT_B (da nuca à garganta): o recorte do Dragon fica do lado da raiz, e por
 * cima vai o toco. A ponta é um coto arredondado de pele repuxada, com as pregas da cicatriz correndo para o centro, a
 * casca negra da cauterização e a vértebra partida saindo dela, de onde ainda saltam raios da cabeça perdida. Pela
 * nuca, soldas de pedra o prendem aos pescoços vizinhos. No STUMP_OPEN a ferida reabre: os raios param e ele sangra.
 */
const CUT_A: Pt = [294, 104]
const CUT_B: Pt = [258, 124]
const CUT_MID: Pt = [(CUT_A[0] + CUT_B[0]) / 2, (CUT_A[1] + CUT_B[1]) / 2]
const CUT_DEG = Math.atan2(CUT_A[1] - CUT_B[1], CUT_A[0] - CUT_B[0]) * (180 / Math.PI)
const CUT_HALF = Math.hypot(CUT_A[0] - CUT_B[0], CUT_A[1] - CUT_B[1]) / 2
// O lado da cabeça (perpendicular à linha do corte, para cima).
const UP: Pt = [Math.sin(rad(CUT_DEG)), -Math.cos(rad(CUT_DEG))]
const off = ([x, y]: Pt, along: number, up: number): Pt => [x + Math.cos(rad(CUT_DEG)) * along + UP[0] * up, y + Math.sin(rad(CUT_DEG)) * along + UP[1] * up]
const CUT_CLIP = `M${pt(off(CUT_B, -160, 0))}L${pt(off(CUT_A, 160, 0))}L${pt(off(CUT_A, 160, -260))}L${pt(off(CUT_B, -160, -260))}Z`
const STUMP_OPEN = 12
// Coto: dos dois cantos do corte, sobe arredondado até dome acima do meio.
const DOME = 16
const STUMP = `M${pt(off(CUT_B, -1, -2))}C${pt(off(CUT_B, 2, DOME * 0.9))} ${pt(off(CUT_MID, -CUT_HALF * 0.55, DOME * 1.2))} ${pt(off(CUT_MID, 0, DOME))}C${pt(off(CUT_MID, CUT_HALF * 0.55, DOME * 1.2))} ${pt(off(CUT_A, -2, DOME * 0.9))} ${pt(off(CUT_A, 1, -2))}Z`
// Pregas da cicatriz, da borda do coto para a vértebra.
const PUCKERS = samples(9).slice(1, -1).map((u, k) => {
  const rim = off(CUT_MID, (u - 0.5) * CUT_HALF * 1.8, DOME * Math.sin(Math.PI * u) * 0.75)
  const core = off(CUT_MID, (u - 0.5) * 9, DOME * 0.62)
  const bend = (noise(7900 + k) - 0.5) * 4
  return `M${pt(rim)}Q${pt(off([(rim[0] + core[0]) / 2, (rim[1] + core[1]) / 2], bend, 0))} ${pt(core)}`
}).join('')
// Anel de escamas grossas, fundidas pela cauterização, na base do coto: cada uma um arco virado para a ponta.
const COLLAR_SCALES = samples(8).map((u) => off(CUT_B, u * CUT_HALF * 2, 2 + Math.sin(Math.PI * u) * 4))
const COLLAR = COLLAR_SCALES.slice(1).map((p, k) => {
  const a = COLLAR_SCALES[k]
  return `M${pt(a)}Q${pt(off([(a[0] + p[0]) / 2, (a[1] + p[1]) / 2], 0, 5))} ${pt(p)}L${pt(off(p, 0, -2.5))}L${pt(off(a, 0, -2.5))}Z`
}).join('')
const COLLAR_SHINE = COLLAR_SCALES.slice(1).map((p, k) => {
  const a = COLLAR_SCALES[k]
  return `M${pt(off(a, 1.5, 1.6))}Q${pt(off([(a[0] + p[0]) / 2, (a[1] + p[1]) / 2], 0, 4))} ${pt(off(p, -1.5, 1.6))}`
}).join('')
const SCAB = blob(off(CUT_MID, 0, DOME * 0.62), 10, 5, 7910, 0.6, CUT_DEG)
// A vértebra partida: o corpo do osso saindo da casca, com a borda lascada, o canal da medula e o fio de luz.
const BONE_BASE = off(CUT_MID, 0, DOME * 0.6)
const BONE = `M${pt(off(BONE_BASE, -5, 0))}L${pt(off(BONE_BASE, -5.5, 6))}L${pt(off(BONE_BASE, -3, 9))}L${pt(off(BONE_BASE, -1, 7.5))}L${pt(off(BONE_BASE, 1.5, 10.5))}L${pt(off(BONE_BASE, 4, 7))}L${pt(off(BONE_BASE, 5.5, 8))}L${pt(off(BONE_BASE, 5, 0))}Z`
// Reaberto, a vértebra racha de lado a lado e uma aba de pele rasgada pende da borda do coto.
const BONE_CRACK = `M${pt(off(BONE_BASE, -5.2, 3))}L${pt(off(BONE_BASE, -1.5, 4.5))}L${pt(off(BONE_BASE, 0.5, 2.5))}L${pt(off(BONE_BASE, 5, 4))}`
const FLAP = (() => {
  const a = off(CUT_MID, -CUT_HALF * 0.55, DOME * 0.75)
  const b = off(CUT_MID, -CUT_HALF * 0.2, DOME * 0.95)
  return `M${pt(a)}Q${pt(off(a, -6, -4))} ${pt(off(a, -3, -12))}L${pt(off(a, 1, -9))}Q${pt(off(b, -2, -4))} ${pt(b)}Z`
})()
const MARROW = blob(off(BONE_BASE, 0, 6.5), 1.6, 1, 7920, 0.4, CUT_DEG)
// Raios que saltam da vértebra para onde estava a cabeça: de onde, para onde (relativos à vértebra) e o atraso.
const PHANTOM: [Pt, number][] = [[[-26, 30], 0], [[4, 38], 0.7], [[28, 24], 1.3], [[-10, 44], 1.9]]
/*
 * Onde ele se cola ao pescoço de lá: a nuca (a curva de trás do NECK do Dragon, da raiz para a cabeça) vira um sulco
 * escuro, atravessado por pontes de pedra que saem dela para fora (t ao longo da curva e o comprimento).
 */
const NAPE: Pt[] = [[380, 170], [352, 158], [318, 132], [296, 108]]
const NAPE_SEAM = `M${samples(10).slice(2).map((t) => pt(at(NAPE, t))).join('L')}`
const WELDS = [[0.3, 9], [0.42, 12], [0.55, 10], [0.67, 13], [0.8, 11], [0.92, 8]].map(([t, len], k) => {
  // A normal da curva, indo da raiz para a cabeça, aponta para fora da nuca: a ponte sai por ela, sobre o pescoço de lá.
  const { nx, ny } = frame(NAPE, t)
  const [x, y] = at(NAPE, t)
  return blob([x + nx * len * 0.35, y + ny * len * 0.35], 2.6, len * 0.6, 7960 + k, 0.5, (Math.atan2(ny, nx) * 180) / Math.PI + 90)
})
const STUMP_BOLTS = cracks([[[352, 172], [326, 146], 7931], [[300, 146], [286, 132], 7941]])

function Stump({ n }: { n: number }) {
  const def = useDef()
  const open = n >= STUMP_OPEN && n < STEPS
  const charge = chargeOf(n)
  const tip = off(BONE_BASE, 0, 9)
  return (
    <g>
      <Bolt d={STUMP_BOLTS} charge={charge} />
      <Crusts list={[[[332, 158], 9, 6, 0], [[308, 140], 8, 5, 17]]} n={n} seed={7950} />
      <path d={NAPE_SEAM} fill="none" stroke="#14100E" strokeWidth={3.2} strokeLinecap="round" opacity={0.7} />
      {WELDS.map((d, k) => <path key={k} d={d} fill={def.url('ancient-stone')} stroke="#2A2620" strokeWidth={0.5} />)}
      <path d={STUMP} fill={FAR[0]} stroke="#1E1A16" strokeWidth={0.8} />
      <path d={STUMP} fill={def.url('ancient-dome')} />
      <path d={PUCKERS} fill="none" stroke="#221C18" strokeWidth={0.8} strokeLinecap="round" opacity={0.75} />
      <path d={COLLAR} fill={FAR[1]} stroke="#1E1A16" strokeWidth={0.6} />
      <path d={COLLAR_SHINE} fill="none" stroke="#B8A890" strokeWidth={0.6} opacity={0.5} />
      <path d={SCAB} fill={open ? GORE : '#1A1210'} stroke="#0A0606" strokeWidth={0.5} />
      {open && <path className={n === STUMP_OPEN ? 'ancient-chip' : undefined} d={blob(off(CUT_MID, 0, DOME * 0.62), 7, 3, 7915, 0.6, CUT_DEG)} fill={def.url('ancient-raw')} />}
      <path d={BONE} fill={def.url('ancient-bone')} stroke="#3A332B" strokeWidth={0.6} strokeLinejoin="round" />
      <path d={MARROW} fill={open ? GORE : '#3A1A16'} />
      {open && (
        <g className={n === STUMP_OPEN ? 'ancient-chip' : undefined}>
          <path d={BONE_CRACK} fill="none" stroke="#2A1A14" strokeWidth={0.7} strokeLinejoin="round" />
          <path d={FLAP} fill={FAR[1]} stroke="#1E1A16" strokeWidth={0.6} />
          <path d={FLAP} fill={GORE} opacity={0.45} transform="translate(0.6 0.4)" />
        </g>
      )}
      {open && <path d={`M${pt(off(CUT_MID, -6, DOME * 0.4))}q-1 8 1 ${num(12 + (n - STUMP_OPEN) * 0.6)}q1.5 -5 1 -12Z`} fill={GORE} />}
      {!open && charge > 0 && PHANTOM.map(([[dx, dy], delay], k) => (
        <g key={k} className="ancient-arc" style={vars({ '--d': `${-delay}s` })} opacity={charge}>
          <path d={zigzag(tip, off(tip, dx, dy), 6, 3.5, 7970 + k * 9)} fill="none" stroke={BOLT} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" opacity={0.5} />
          <path d={zigzag(tip, off(tip, dx, dy), 6, 3.5, 7970 + k * 9)} fill="none" stroke={BOLT_CORE} strokeWidth={0.7} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      {!open && charge > 0 && <circle className="ancient-pulse" cx={tip[0]} cy={tip[1]} r={9} fill={def.url('ancient-eyeglow')} opacity={charge} />}
    </g>
  )
}

// --- Corpo (nas coordenadas do dragão) ---

const TORSO_CRUSTS: Crust[] = [
  [[404, 166], 24, 10, 0], [[458, 160], 22, 9, 4], [[508, 170], 16, 10, 0], [[376, 206], 14, 12, 11], [[436, 214], 20, 9, 14],
  [[490, 206], 15, 11, 19], [[424, 190], 11, 7, 22],
]
const TORSO_BOLTS = cracks([[[350, 192], [372, 232], 7101], [[386, 220], [414, 238], 7111], [[468, 228], [504, 206], 7121], [[514, 184], [532, 226], 7131], [[432, 176], [460, 202], 7141]])
const TORSO_GASHES: Gash[] = [
  { from: 5, d: 'M446 194L458 216M455 190L467 212M464 188L474 206' },
  { from: 16, d: 'M362 186L372 206M370 182L380 200' },
  { from: 22, d: 'M506 214L516 234M514 210L524 228' },
]
const LIMB_CRUSTS: Record<'front' | 'hind', Crust[]> = {
  hind: [[[500, 214], 10, 12, 0], [[488, 240], 7, 6, 17]],
  front: [[[370, 216], 8, 10, 0], [[364, 238], 6, 6, 0]],
}
const LIMB_GASHES: Record<'front' | 'hind', Gash[]> = {
  hind: [{ from: 10, d: 'M498 218L506 236M505 214L513 230', w: 1.5 }],
  front: [{ from: 20, d: 'M366 214L372 232', w: 1.4 }],
}
const SHIN_BOLTS: Record<'front' | 'hind', string[]> = {
  front: ['', cracks([[[371, 252], [362, 278], 7151]]), cracks([[[356, 285], [347, 292], 7161]])],
  hind: ['', cracks([[[474, 254], [502, 268], 7171]]), cracks([[[507, 274], [504, 289], 7181]])],
}
const SHIN_CRUSTS: Record<'front' | 'hind', Crust[]> = { front: [[[366, 264], 5, 7, 0]], hind: [[[490, 262], 7, 5, 0]] }
// Cauda, por vértebra (x ao longo do osso, y de cima para a barriga): a fenda de raio no dorso e as crostas.
const TAIL_BOLTS = TAIL_LEN.map((len, k) => cracks([[[0, -TAIL_HALF[k] * 0.4], [len, -TAIL_HALF[k + 1] * 0.4], 7200 + k]]))
const TAIL_CRUSTS: Record<number, Crust[]> = { 1: [[[10, -6], 9, 6, 0]], 3: [[[8, -4], 7, 5, 17]], 5: [[[6, -3], 5, 4, 0]] }

/*
 * Figura de Lichtenberg: a cicatriz de raio que desce do pé do pescoço pelo peito e pelo flanco, se ramificando como
 * o próprio raio (cada galho sai para um lado, mais curto, até depth). Fica o sulco escuro, e o raio ainda corre por
 * dentro dele.
 */
const lichtenberg = (from: Pt, deg: number, len: number, depth: number, seed: number): string => {
  const to: Pt = [from[0] + Math.cos(rad(deg)) * len, from[1] + Math.sin(rad(deg)) * len]
  const trunk = zigzag(from, to, 4, len * 0.12, seed)
  if (depth === 0) return trunk
  const mid: Pt = [(from[0] * 0.45 + to[0] * 0.55), (from[1] * 0.45 + to[1] * 0.55)]
  const turn = 28 + noise(seed + 50) * 22
  return trunk + lichtenberg(mid, deg - turn, len * 0.6, depth - 1, seed + 7) + lichtenberg(to, deg + turn * 0.6, len * 0.7, depth - 1, seed + 13)
}
const BURN = lichtenberg([362, 186], 58, 34, 3, 7700) + lichtenberg([372, 182], 18, 40, 3, 7720)
// Cicatrizes antigas de garra no flanco, já fechadas: a pele repuxada em relevo, com a sombra embaixo.
const OLD_SCARS = [0, 1, 2].map((k) => `M${470 + k * 9} ${176 + k * 3}Q${488 + k * 9} ${196 + k * 3} ${494 + k * 8} ${226 + k * 2}`).join('')
// O ventre de placas rachado pela idade.
const BELLY_CRACKS = cracks([[[372, 244], [388, 251], 7740], [[420, 252], [438, 256], 7750], [[470, 252], [488, 248], 7760], [[506, 240], [520, 232], 7770]])

/*
 * Já fraco (do SMOKE_FROM em diante), o raio escapa pelos rasgos do tronco como fumaça escura e rala, subindo da ponta de
 * cima de cada risco aberto.
 */
const SMOKE_FROM = 18
const SMOKE = TORSO_GASHES.flatMap(({ from, d }) => [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)/g)].map((m): [Pt, number] => [[+m[1], +m[2]], from]))
// Estática entre as crostas do tronco (índices em TORSO_CRUSTS) e o atraso; salta enquanto uma das duas está inteira.
const STATIC: [number, number, number][] = [[0, 1, 0.4], [1, 2, 1.5], [3, 6, 0.9], [4, 5, 2.1], [0, 6, 1.2]]

function Torso({ n }: { n: number }) {
  const def = useDef()
  const charge = chargeOf(n)
  return (
    <g>
      {charge > 0 && (
        <g clipPath="url(#dragon-torso-clip)" opacity={charge}>
          <ellipse className="ancient-pulse" cx={384} cy={214} rx={40} ry={26} fill={def.url('ancient-core')} />
        </g>
      )}
      <g clipPath="url(#dragon-torso-clip)">
        <path d={BURN} fill="none" stroke="#1A100C" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={0.55} />
        <Bolt d={BURN} charge={charge * 0.7} w={0.6} />
        <g fill="none" strokeLinecap="round">
          <path d={OLD_SCARS} stroke="#2A221C" strokeWidth={2.6} opacity={0.5} transform="translate(0.6 1)" />
          <path d={OLD_SCARS} stroke="#A89880" strokeWidth={1.2} opacity={0.8} />
        </g>
        <path d={BELLY_CRACKS} fill="none" stroke="#3A2A1C" strokeWidth={0.8} opacity={0.8} />
      </g>
      <Bolt d={TORSO_BOLTS} charge={charge} />
      <Crusts list={TORSO_CRUSTS} n={n} seed={7300} />
      {charge > 0 && STATIC.filter(([a, b]) => TORSO_CRUSTS[a][3] === 0 || TORSO_CRUSTS[a][3] > n || TORSO_CRUSTS[b][3] === 0 || TORSO_CRUSTS[b][3] > n).map(([a, b, delay], k) => {
        const d = zigzag(TORSO_CRUSTS[a][0], TORSO_CRUSTS[b][0], 5, 4, 7790 + k * 7)
        return (
          <g key={k} className="ancient-arc" style={vars({ '--d': `${-delay}s` })} opacity={charge}>
            <path d={d} fill="none" stroke={BOLT} strokeWidth={1.8} opacity={0.5} />
            <path d={d} fill="none" stroke={BOLT_CORE} strokeWidth={0.5} />
          </g>
        )
      })}
      <Gashes list={TORSO_GASHES} n={n} seed={7350} />
      {n >= SMOKE_FROM && n < STEPS && SMOKE.filter(([, from], k) => k % 2 === 0 && from <= n).map(([[x, y]], k) => (
        <circle key={k} className="ancient-steam" cx={x} cy={y} r={2.6} fill="#3A3430" style={vars({ '--d': `${num(-noise(7860 + k) * 3)}s` })} />
      ))}
    </g>
  )
}

/*
 * Asa: a membrana gasta, com a pedra subindo da borda de ataque, as nervuras com o raio correndo por dentro e os
 * rasgos que abrem nos degraus (centro em fração da caixa da asa, para acompanhar a batida): couro esfiapado em volta
 * de um furo.
 */
const RIPS: [number, number, number, number, number][] = [[0.6, 0.55, 0.04, 0.05, 7], [0.38, 0.75, 0.035, 0.03, 14], [0.8, 0.3, 0.03, 0.04, 19]]

function Wing({ id, far, n }: { id: string; far: boolean; n: number }) {
  const def = useDef()
  const clip = `url(#${id}-clip)`
  const open = RIPS.filter(([, , , , from]) => from <= n)
  return (
    <g>
      <use href={`#${id}-membrane`} fill={def.url('ancient-wing-stone')} fillRule="evenodd" />
      <use href={`#${id}-membrane`} fill="none" stroke="#1A1410" strokeWidth={4} opacity={0.5} clipPath={clip} />
      <use href={`#${id}-veins`} fill="none" stroke={STONE} strokeWidth={2.6} opacity={0.35} clipPath={clip} />
      <g opacity={chargeOf(n) * (far ? 0.4 : 0.8)}>
        <use className="ancient-flicker" href={`#${id}-veins`} fill="none" stroke={BOLT} strokeWidth={1.2} opacity={0.6} clipPath={clip} />
      </g>
      {open.length > 0 && (
        <>
          <defs>
            <pattern id={`${id}-rips`} patternUnits="objectBoundingBox" patternContentUnits="objectBoundingBox" width={1} height={1}>
              {open.map(([x, y, rx, ry, from]) => (
                <g key={from} transform="scale(.01)">
                  <path d={blob([x * 100, y * 100], rx * 140, ry * 140, 8000 + from, 0.9)} fill="#2A1A14" />
                  <path d={blob([x * 100, y * 100], rx * 100, ry * 100, 8010 + from, 0.9)} fill="#0E0A0A" />
                </g>
              ))}
            </pattern>
          </defs>
          <use href={`#${id}-membrane`} fill={`url(#${id}-rips)`} fillRule="evenodd" />
        </>
      )}
    </g>
  )
}

// Esporões de pedra atrás da coxa e na ponta do cotovelo (base, comprimento, direção, largura, curva) e o degrau em
// que cada um quebra (0: nunca).
const SPURS: Record<'front' | 'hind', [Pt, number, number, number, number, number][]> = {
  hind: [[[516, 206], 22, -38, 7, -3, 0], [[522, 222], 16, -14, 6, -2, 20]],
  front: [[[376, 232], 16, -30, 6, -2, 0], [[380, 244], 10, -8, 4, -1, 15]],
}

function Limb({ kind, n }: { kind: 'front' | 'hind'; n: number }) {
  const def = useDef()
  return (
    <g>
      <path d={SPURS[kind].map(([at, len, deg, w, bend, from]) => spire(at, len, deg, w, bend, from > 0 && from <= n)).join('')} fill={def.url('ancient-horn')} stroke="#1E1A16" strokeWidth={0.6} strokeLinejoin="round" />
      <Crusts list={LIMB_CRUSTS[kind]} n={n} seed={kind === 'hind' ? 7400 : 7450} />
      <Gashes list={LIMB_GASHES[kind]} n={n} seed={7480} />
    </g>
  )
}

/*
 * Vértebra k da cauda: a fenda de raio no dorso e as crostas; nas três últimas, as pontas de pedra para cima e para
 * baixo, que fazem da ponta da cauda uma maça (a do meio de cima quebra no TAIL_SPIKE_BREAK).
 */
const TAIL_SPIKE_BREAK = 16
function TailPiece({ k, n }: { k: number; n: number }) {
  const def = useDef()
  const last = TAIL_LEN.length - 1
  const len = TAIL_LEN[k]
  return (
    <g>
      {k < last && <Bolt d={TAIL_BOLTS[k]} charge={chargeOf(n)} w={0.5 + TAIL_HALF[k] / 40} />}
      {TAIL_CRUSTS[k] && <Crusts list={TAIL_CRUSTS[k]} n={n} seed={7500 + k * 9} />}
      {k >= last - 2 && (
        <path d={[-1, 1].map((dir) => spire([len * 0.5, dir * TAIL_HALF[k] * 0.85], 5 + (k - last + 3) * 2.5, dir * 50, 3.4, dir * -1, dir < 0 && k === last - 1 && n >= TAIL_SPIKE_BREAK)).join('')} fill={def.url('ancient-horn')} stroke="#1E1A16" strokeWidth={0.5} />
      )}
    </g>
  )
}

// Defs das peças, no começo das do Dragon (DragonLook.defs).
function Defs() {
  const def = useDef()
  return (
    <defs>
      <linearGradient id={def.id('ancient-stone')} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0" stopColor={STONE_LIGHT} />
        <stop offset=".35" stopColor={STONE} />
        <stop offset="1" stopColor={STONE_DARK} />
      </linearGradient>
      <linearGradient id={def.id('ancient-horn')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#D8CFBC" />
        <stop offset=".5" stopColor="#8A8172" />
        <stop offset="1" stopColor="#3A352E" />
      </linearGradient>
      <linearGradient id={def.id('ancient-planes')} x1="0" y1="0" x2="0" y2="1">
        <stop offset=".1" stopColor="#F0E4CC" stopOpacity={0.28} />
        <stop offset=".45" stopColor="#F0E4CC" stopOpacity={0} />
        <stop offset=".6" stopColor="#0E0A08" stopOpacity={0} />
        <stop offset="1" stopColor="#0E0A08" stopOpacity={0.45} />
      </linearGradient>
      <radialGradient id={def.id('ancient-sheen')}>
        <stop offset="0" stopColor="#E8DCC4" stopOpacity={0.4} />
        <stop offset="1" stopColor="#E8DCC4" stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('ancient-hollow')}>
        <stop offset="0" stopColor="#0E0A08" stopOpacity={0.6} />
        <stop offset="1" stopColor="#0E0A08" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={def.id('ancient-snout')} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#B8AE9A" stopOpacity={0.55} />
        <stop offset="1" stopColor="#B8AE9A" stopOpacity={0} />
      </linearGradient>
      <linearGradient id={def.id('ancient-tendril')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#6E6456" />
        <stop offset="1" stopColor="#2E2A26" />
      </linearGradient>
      <linearGradient id={def.id('ancient-bone')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#F2EAD8" />
        <stop offset="1" stopColor="#A89A82" />
      </linearGradient>
      <radialGradient id={def.id('ancient-dome')} cx=".4" cy=".2" r=".9">
        <stop offset="0" stopColor="#F2DDB0" stopOpacity={0.35} />
        <stop offset=".6" stopColor="#F2DDB0" stopOpacity={0} />
        <stop offset="1" stopColor="#120A06" stopOpacity={0.4} />
      </radialGradient>
      <radialGradient id={def.id('ancient-raw')} gradientUnits="objectBoundingBox" r=".6">
        <stop offset="0" stopColor={BOLT} />
        <stop offset=".5" stopColor="#8A1018" />
        <stop offset="1" stopColor={GORE} />
      </radialGradient>
      <radialGradient id={def.id('ancient-eyeglow')}>
        <stop offset="0" stopColor={BOLT} stopOpacity={0.85} />
        <stop offset=".45" stopColor={BOLT} stopOpacity={0.3} />
        <stop offset="1" stopColor={BOLT_DEEP} stopOpacity={0} />
      </radialGradient>
      <radialGradient id={def.id('ancient-core')} cx=".5" cy=".6">
        <stop offset="0" stopColor="#FF6A5A" stopOpacity={0.5} />
        <stop offset=".5" stopColor={BOLT} stopOpacity={0.2} />
        <stop offset="1" stopColor={BOLT_DEEP} stopOpacity={0} />
      </radialGradient>
      {/* Pedra subindo da borda de ataque da asa (em cima, na caixa dela) e sumindo para a borda de trás. */}
      <linearGradient id={def.id('ancient-wing-stone')} x1="0" y1="0" x2="0.3" y2="1">
        <stop offset="0" stopColor={STONE} stopOpacity={0.55} />
        <stop offset=".35" stopColor={STONE} stopOpacity={0.15} />
        <stop offset=".7" stopColor="#120A08" stopOpacity={0} />
        <stop offset="1" stopColor="#120A08" stopOpacity={0.4} />
      </linearGradient>
      <radialGradient id={def.id('ancient-glass')}>
        <stop offset="0" stopColor={BOLT} stopOpacity={0.5} />
        <stop offset=".5" stopColor="#3A1410" stopOpacity={0.5} />
        <stop offset="1" stopColor="#120A08" stopOpacity={0} />
      </radialGradient>
    </defs>
  )
}

/*
 * Por cima de tudo, refeito a cada golpe ou ataque: a cada golpe do aluno, as lascas de pedra saltando da crosta que
 * acabou de cair (ou do peito); a cada ataque dele, o raio que desce do céu diante das cabeças e estoura no chão.
 */
const CHIPS = Array.from({ length: 12 }, (_, k) => [((k / 12) * 2 + noise(k + 8100) * 0.3) * Math.PI, 14 + noise(k + 8110) * 22])
const STRIKE: Pt = [112, 310]
const STRIKE_PATH = zigzag([150, -30], STRIKE, 12, 14, 8120)
const STRIKE_CRACKS = cracks([[STRIKE, [68, 318], 8170], [STRIKE, [160, 320], 8175], [STRIKE, [120, 326], 8180]])
const STRIKE_DEBRIS = Array.from({ length: 8 }, (_, k) => [STRIKE[0] + (noise(k + 8185) - 0.5) * 30, (noise(k + 8190) - 0.5) * 60, -20 - noise(k + 8195) * 30])
const STRIKE_FORKS = [zigzag([136, 120], [96, 200], 5, 8, 8140), zigzag([124, 220], [168, 290], 5, 6, 8150)].join('')

function Over({ n, event }: { n: number; event: DragonEvent | null }) {
  if (STILL || n >= STEPS || n < LURE_STEPS || event === null) return null
  const broken = TORSO_CRUSTS.filter(([, , , from]) => from > 0 && from <= n).sort((a, b) => b[3] - a[3])
  const [hx, hy] = broken.length ? broken[0][0] : [384, 214]
  if (event.kind === 'attack') {
    return (
      <g key={event.id} className="ancient-strike">
        <path d={STRIKE_PATH + STRIKE_FORKS} fill="none" stroke={BOLT} strokeWidth={6} strokeLinejoin="round" opacity={0.3} />
        <path d={STRIKE_PATH + STRIKE_FORKS} fill="none" stroke={BOLT} strokeWidth={2.4} strokeLinejoin="round" />
        <path d={STRIKE_PATH} fill="none" stroke={BOLT_CORE} strokeWidth={0.9} strokeLinejoin="round" />
        <ellipse cx={STRIKE[0]} cy={STRIKE[1]} rx={40} ry={8} fill={BOLT} opacity={0.4} />
        <Bolt d={STRIKE_CRACKS} charge={1} w={0.8} />
        {STRIKE_DEBRIS.map(([x, dx, dy], k) => <path key={k} className="ancient-spark" d={`M${num(x - 2)} 308l2 -2.4l2.4 1l-1.2 2Z`} fill={k % 2 ? STONE : '#5E5446'} style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px` })} />)}
      </g>
    )
  }
  return (
    <g key={event.id}>
      <g className="ancient-strike">
        {[0, 1, 2].map((k) => {
          const a = (k / 3) * 2 * Math.PI + 0.6
          const d = zigzag([hx, hy], [hx + Math.cos(a) * 26, hy + Math.sin(a) * 20], 4, 3, 8160 + k * 5)
          return <g key={k}><path d={d} fill="none" stroke={BOLT} strokeWidth={2} opacity={0.5} /><path d={d} fill="none" stroke={BOLT_CORE} strokeWidth={0.6} /></g>
        })}
      </g>
      {[0, 1, 2, 3].map((k) => <circle key={k} className="ancient-dust" cx={num(hx + (k - 1.5) * 4)} cy={hy} r={3} fill="#A89C88" style={vars({ '--dx': `${(k - 1.5) * 8}px` })} />)}
      {CHIPS.map(([a, r], k) => (
        <path key={k} className="ancient-spark" d={`M${num(hx - 1.5)} ${num(hy)}l1.5 -1.8l2 0.8l-1 1.6Z`} fill={k % 3 ? STONE : BOLT} style={vars({ '--dx': `${num(Math.cos(a) * r)}px`, '--dy': `${num(Math.sin(a) * r + 14)}px` })} />
      ))}
    </g>
  )
}

// Derrotado: o chão vitrificado pelos raios onde ele caiu, lascas de pedra espalhadas e os últimos raios morrendo.
const SCORCH: [Pt, number][] = [[[200, 310], 22], [[372, 311], 30], [[540, 310], 18]]
const SHARDS = Array.from({ length: 16 }, (_, k): [Pt, number] => [[150 + noise(k + 8200) * 440, 309 + noise(k + 8210) * 8], 1.5 + noise(k + 8220) * 2.5])
// Pontas da coroa e pedaços de tentáculo partidos, caídos no chão: onde, comprimento, direção (deitados) e largura.
const FALLEN_TINES: [Pt, number, number, number][] = [[[150, 309], 18, -172, 6], [[238, 311], 14, -8, 5], [[318, 308], 22, -176, 7], [[96, 312], 12, -4, 4], [[268, 313], 16, 174, 5]]
const FALLEN_STRANDS: [Pt, number, number][] = [[[184, 312], 16, 6], [[350, 313], 12, 176], [[126, 310], 10, 168]]
const DYING = [zigzag([300, 309], [276, 296], 4, 3, 8230), zigzag([452, 310], [470, 294], 4, 3, 8240)]

function Ground({ n }: { n: number }) {
  const def = useDef()
  if (n < STEPS) return null
  return (
    <svg overflow="visible">
      {SCORCH.map(([[x, y], r], k) => <ellipse key={k} cx={x} cy={y} rx={r * 1.4} ry={r * 0.22} fill={def.url('ancient-glass')} />)}
      {SHARDS.map(([[x, y], r], k) => <path key={k} d={`M${num(x - r)} ${num(y)}L${num(x - r * 0.2)} ${num(y - r * 0.9)}L${num(x + r)} ${num(y - r * 0.2)}L${num(x + r * 0.4)} ${num(y + r * 0.3)}Z`} fill={k % 4 ? STONE : LICHEN} stroke={STONE_DARK} strokeWidth={0.4} />)}
      <path d={FALLEN_TINES.map(([at, len, deg, w]) => spire(at, len, deg, w, -2)).join('')} fill={def.url('ancient-horn')} stroke="#1E1A16" strokeWidth={0.6} />
      {FALLEN_STRANDS.map(([at, len, deg], k) => <path key={k} d={tendril(at, len, 8250 + k, true, deg, 2)} fill={def.url('ancient-tendril')} stroke="#1E1A16" strokeWidth={0.5} />)}
      {DYING.map((d, k) => <path key={k} className="ancient-dying" d={d} fill="none" stroke={BOLT} strokeWidth={1} style={vars({ '--d': `${k * 0.7}s` })} />)}
    </svg>
  )
}

/*
 * Aparência no degrau n. Os dois pescoços a mais saem da mesma raiz, em leque: o de lá, mais erguido, com a segunda
 * cabeça (na cor do lado de lá); o do meio, entre eles, com o toco.
 */
const lookOf = (n: number): DragonLook => {
  const base: DragonLook = {
    ...DRAGON,
    name: 'Dragão ancestral',
    // Enorme e de pedra: passada mais curta e baixa, e os dedos, pesados, levam mais tempo para deitar.
    step: { lift: 9, push: 0.3, reach: 1.3, toe: { settle: 1.6 } },
    skin: SKIN,
    far: FAR,
    belly: ['#B9A27A', '#B39E79', '#A19177', '#8C8172', '#706A62'],
    membrane: ['#4E2E26', '#4B2D26', '#452C26', '#3C2A26', '#2E2624'],
    farMembrane: ['#2E1A16', '#2C1A16', '#291A17', '#241A17', '#1C1716'],
    eye: ['#FFE0C8', BOLT, '#5A0606'],
    fire: [['#FF6A5A', '#C0141A', '#3A0406'], ['#FFD6CC', BOLT, '#A00E12'], ['#FFFFFF', '#FFE8E0', '#FF6A5A']],
    ember: ['#FFD0C0', BOLT, '#5A0606'],
    light: '#F2DDB0',
    hornless: true,
    nod: 2.4,
    defs: <Defs />,
    scene: (s, speed) => <SkyRuins s={s} speed={speed} lure={n < LURE_STEPS ? n : undefined} />,
    mouth: mouthOf(SKIN),
    head: (_, jaw) => <Head n={n} which={0} jaw={jaw} />,
    jaw: () => <Jaw n={n} which={0} />,
    torso: () => <Torso n={n} />,
    neck: () => <Neck n={n} which={0} />,
    limb: (kind) => <Limb kind={kind} n={n} />,
    shin: (kind, k) => <g><Bolt d={SHIN_BOLTS[kind][k]} charge={chargeOf(n)} w={0.8} />{k === 1 && <Crusts list={SHIN_CRUSTS[kind]} n={n} seed={7490} />}</g>,
    tail: (k) => <TailPiece k={k} n={n} />,
    wing: (id, far) => <Wing id={id} far={far} n={n} />,
    over: (_, event) => <Over n={n} event={event} />,
    ground: () => <Ground n={n} />,
  }
  const second: DragonLook = { ...base, skin: FAR, mouth: mouthOf(FAR), head: (_, jaw) => <Head n={n} which={1} jaw={jaw} />, jaw: () => <Jaw n={n} which={1} /> }
  return {
    ...base,
    necks: [
      { turn: 25, shift: [14, -2], head: second, over: <Neck n={n} which={1} />, sway: 3.2, lag: 0.7, lunge: 0.22 },
      // Colado aos outros pelas soldas, o toco quase não balança.
      { turn: 13, shift: [8, -3], clip: CUT_CLIP, over: <Stump n={n} />, sway: 0.8, lunge: 0.06 },
    ],
  }
}

/*
 * Isca, nos degraus 0 a 2 (vida acima de 87,5%, como a dos outros): ele dorme dentro das próprias asas, fechadas em
 * volta do corpo até formarem um ovo de pedra que flutua sobre as ruínas, com a cauda enrolada na base e os polegares das
 * asas cruzados no topo. As lascas de pedra pairam em volta. Cada golpe é uma fase:
 *  0. o ovo intacto, de pedra fria, pairando devagar;
 *  1. a pedra racha e o raio acende pelas rachaduras; as lascas sobem mais e caem pedrinhas;
 *  2. as asas se entreabrem na emenda: pela fresta brilha o raio e um olho aberto, e os raios estalam em volta.
 * Ao sair da isca (wake) as asas estouram em lascas, um clarão sai da fresta, o anel de choque corre pelo ar e ele
 * aparece no lugar, já andando. Curado de volta (sleep), o ovo se fecha de novo.
 */
const WAKE_MS = 2400
type Entry = 'still' | 'wake' | 'sleep'

const EGG: Pt = [372, 150]
const RX = 74
const RY = 96
// Ponto da casca na latitude lat (de -90 no topo a 90 embaixo) e longitude lon (0 na frente), mais largo embaixo.
const egg = (lat: number, lon: number): Pt => {
  const w = RX * (1 + 0.1 * Math.sin(rad(lat))) * Math.cos(rad(lat))
  return [EGG[0] + w * Math.sin(rad(lon)), EGG[1] + RY * Math.sin(rad(lat))]
}
const SHELL = `M${samples(32).map((u) => pt(egg(-90 + 180 * u, 90))).join('L')}L${samples(32).map((u) => pt(egg(90 - 180 * u, -90))).join('L')}Z`
/*
 * Cada asa (side -1 à esquerda, 1 à direita) fecha com o punho no alto, junto da emenda: dele o antebraço desce pela
 * frente e os dedos abrem em leque, afastando-se depressa do punho e depois descendo pela casca até a base, onde a cauda
 * os prende.
 */
const WRIST_LON = 13
const FINGERS: [number, number][] = [[-1, -30], [-1, -58], [-1, -86], [1, 32], [1, 60], [1, 88]]
const fanAt = (side: number, end: number, u: number, to = 86) => egg(-70 + (to + 70) * u, side * WRIST_LON + (end - side * WRIST_LON) * Math.sin((u * Math.PI) / 2) ** 0.6)
const fan = (side: number, end: number, to = 86) => `M${samples(18).map((u) => pt(fanAt(side, end, u, to))).join('L')}`
// Os dedos acabam antes da base (FINGER_END); entre as pontas, a borda de trás da membrana sobe em arco, e por baixo
// aparece a sombra do corpo encolhido.
const FINGER_END = 44
// A borda da membrana (edge) e a sombra embaixo dela (fill).
const scallops = (side: number, arm: number) => {
  const lons = [arm, ...FINGERS.filter(([s]) => s === side).map(([, lon]) => lon)]
  const edge = lons.slice(1).map((lon, k) => `Q${pt(egg(26, (lon + lons[k]) / 2))} ${pt(egg(FINGER_END, lon))}`).join('')
  const rim = `M${pt(egg(64, arm))}${edge}`
  return { rim, fill: `${rim}L${pt(egg(92, side * 90))}L${pt(egg(92, arm))}Z` }
}
// Crostas de pedra crescidas sobre os dedos, como cracas: em que dedo, onde e o tamanho.
const BARNACLES = Array.from({ length: 10 }, (_, k): [number, number, number] => [k % 6, 0.2 + noise(k + 8580) * 0.7, 1.4 + noise(k + 8590) * 2])
// Veias finas da membrana, entre um dedo e o vizinho (do antebraço ao último), até a borda de trás.
const VEINS = [-1, 1].flatMap((side) => {
  const lons = [side * 5, ...FINGERS.filter(([s]) => s === side).map(([, lon]) => lon)]
  return lons.slice(1).flatMap((lon, k) => [0.35, 0.65].map((u) => fan(side, lons[k] + (lon - lons[k]) * u, 22)))
}).join('')
// Juntas dos dedos, a um terço e a dois terços do caminho.
const KNUCKLES = [1, 2].map((k) => k / 3)
// Painéis de membrana entre os dedos: o meio de cada um cede para dentro (sombra larga).
const SAGS: [number, number][] = [[-1, -16], [-1, -44], [-1, -72], [1, 18], [1, 46], [1, 74]]
// Antebraços, na emenda da frente: o da direita cobre o outro.
const ARMS: [number, number, number][] = [[-1, -4, 4.4], [1, 6, 5.2]]
// Fresta que abre na emenda na última fase, entre os braços: do alto ao baixo, larga no meio.
const SLIT = `M${samples(10).map((u) => pt(egg(-30 + 70 * u, 1 - 11 * Math.sin(Math.PI * u)))).join('L')}L${samples(10).reverse().map((u) => pt(egg(-30 + 70 * u, 1 + 11 * Math.sin(Math.PI * u)))).join('L')}Z`
const SLIT_EYE = egg(-2, 1)
// A emenda entre os antebraços, por onde a luz vaza antes de a fresta abrir.
const SEAM_LEAK = `M${samples(12).map((u) => pt(egg(-50 + 110 * u, 1 + Math.sin(u * 9) * 0.8))).join('L')}`
// Esporões de osso nos punhos, para fora e para cima.
const WRIST_SPURS = [-1, 1].map((side) => spire(egg(-70, side * WRIST_LON), 12, side > 0 ? -40 : -140, 4, side * 2)).join('')
// Punhos no topo e os polegares de garra cruzados por cima do ápice.
const WRISTS: Pt[] = [egg(-70, -WRIST_LON), egg(-70, WRIST_LON)]
// Cada polegar passa por cima do ápice e crava a garra na casca do outro lado, prendendo as asas fechadas.
const THUMB_ENDS: Pt[] = [[EGG[0] + 13, EGG[1] - RY + 8], [EGG[0] - 13, EGG[1] - RY + 9]]
const THUMBS = WRISTS.map((w, k) => `M${pt(w)}Q${pt([EGG[0] + (k ? -3 : 3), EGG[1] - RY - 9])} ${pt(THUMB_ENDS[k])}`)
const CLAWS = THUMB_ENDS.map(([x, y], k) => {
  const dir = k ? -1 : 1
  return `M${num(x - 2)} ${num(y - 1.4)}Q${num(x + dir * 2.5)} ${num(y + 2)} ${num(x + dir * 1.5)} ${num(y + 7)}Q${num(x + dir * 4)} ${num(y + 1.5)} ${num(x + 2)} ${num(y - 1.2)}Z`
}).join('')
/*
 * A cauda enrolada por baixo, aninhando o ovo: sai de trás à esquerda, passa colada ao fundo da casca e sobe pela direita
 * até a ponta (TAIL_TIP), afinando. tail(u, o) é o ponto u do caminho, afastado o do centro do ovo (fração do raio), para
 * os dois lados da cauda; os espinhos do dorso saem do lado de fora.
 */
const tail = (u: number, o: number): Pt => {
  const [x, y] = egg(86 - 32 * u ** 2, -88 + 166 * u)
  return [EGG[0] + (x - EGG[0]) * (1 + o), EGG[1] + (y - EGG[1]) * (1 + o)]
}
const tailHalf = (u: number) => 0.075 - 0.035 * u
const TAIL_BAND = `M${samples(24).map((u) => pt(tail(u, -tailHalf(u)))).join('L')}L${samples(24).reverse().map((u) => pt(tail(u, tailHalf(u)))).join('L')}Z`
const TAIL_TOP = `M${samples(24).map((u) => pt(tail(u, -tailHalf(u) + 0.01))).join('L')}`
const TAIL_SCALES = samples(14).slice(1, -1).map((u) => `M${pt(tail(u, -tailHalf(u)))}Q${pt(tail(u + 0.035, 0))} ${pt(tail(u, tailHalf(u)))}`).join('')
const TAIL_DORSAL = samples(9).slice(1, -1).map((u, k) => {
  const [x, y] = tail(u, tailHalf(u) * 0.8)
  return spire([x, y], 7 - u * 3, (Math.atan2(y - EGG[1], x - EGG[0]) * 180) / Math.PI + 12, 4.5 - u * 1.5, -1.2, k === 3)
}).join('')
const TAIL_ROOT = egg(54, 78)
const TAIL_TIP = tendril(TAIL_ROOT, 34, 8180, false, -62, 4.6)
const TAIL_SPADE = spire([TAIL_ROOT[0] + Math.cos(rad(-62)) * 32, TAIL_ROOT[1] + Math.sin(rad(-62)) * 32], 10, -70, 8, 3)
const TAIL_SPINES = [0.3, 0.55, 0.78].map((u, k) => spire([TAIL_ROOT[0] + Math.cos(rad(-62)) * 34 * u + 2.5, TAIL_ROOT[1] + Math.sin(rad(-62)) * 34 * u + 1], 5 - k, 10, 3 - k * 0.5, 1)).join('')
// Rachaduras da pedra (acendem a partir da fase 1), pintas, líquen e o musgo escorrendo.
const EGG_CRACKS = cracks([
  [egg(-60, -40), egg(-20, -58), 8300], [egg(-10, 40), egg(30, 62), 8310], [egg(10, -30), egg(48, -50), 8320],
  [egg(-48, 28), egg(-22, 50), 8330], [egg(30, 10), egg(52, 22), 8340], [egg(-30, -70), egg(10, -80), 8350],
])
const SPECKS = Array.from({ length: 90 }, (_, k): [Pt, number] => [egg(-80 + noise(k + 8400) * 160, -85 + noise(k + 8410) * 170), 0.3 + noise(k + 8420) * 0.8])
const MOSS = Array.from({ length: 14 }, (_, k): [Pt, number, number] => [egg(-70 + noise(k + 8430) * 120, -80 + noise(k + 8440) * 160), 3 + noise(k + 8450) * 7, 2 + noise(k + 8460) * 4])
// Raízes secas e musgo pendendo da base, de tanto tempo pairando no mesmo lugar: base, comprimento e direção.
const ROOTS = Array.from({ length: 9 }, (_, k): [Pt, number, number] => [egg(70 + noise(k + 8460) * 8, -64 + k * 16), 14 + noise(k + 8470) * 26, 84 + (noise(k + 8480) - 0.5) * 24])
// Vapor que escapa das rachaduras quando o raio acorda por dentro: de onde e o atraso.
const STEAM = Array.from({ length: 8 }, (_, k): [Pt, number] => [egg(-60 + noise(k + 8490) * 110, -60 + noise(k + 8495) * 120), noise(k + 8499) * 3])
// Lascas de pedra pairando em volta: centro, tamanho, atraso do balanço.
const DEBRIS = Array.from({ length: 11 }, (_, k): [Pt, number, number] => {
  const a = (k / 11) * 2 * Math.PI + noise(k + 8500)
  return [[EGG[0] + Math.cos(a) * (RX + 26 + noise(k + 8510) * 26), EGG[1] + Math.sin(a) * (RY * 0.75) + 20], 2.5 + noise(k + 8520) * 4, noise(k + 8530) * 5]
})
// Raios estalando em volta na última fase: da casca para fora.
const EGG_ARCS = [[-40, -70, 40], [10, 80, 46], [-60, 60, 36], [30, -86, 42], [55, -20, 30]].map(([lat, lon, len], k) => {
  const a = egg(lat, lon)
  const out: Pt = [a[0] + Math.sign(lon) * len, a[1] - len * 0.4 + k * 4]
  return zigzag(a, out, 6, 5, 8600 + k * 7)
}).join('')
/*
 * O altar redondo embaixo do ovo, de onde ele flutua: o tampo (elipse em DAIS, de DAIS_RX por DAIS_RY) e a face da frente
 * com DAIS_H de altura, rachada e com um canto lascado. No tampo, o anel de runas, escuras no ovo frio e acesas em
 * carmesim quando o raio acorda; do meio sobem pedrinhas no ar que o ergue.
 */
const DAIS: Pt = [EGG[0], 298]
const DAIS_RX = 96
const DAIS_RY = 11
const DAIS_H = 10
const [DL, DR] = [DAIS[0] - DAIS_RX, DAIS[0] + DAIS_RX]
const DAIS_TOP = `M${DL} ${DAIS[1]}A${DAIS_RX} ${DAIS_RY} 0 0 1 ${DR} ${DAIS[1]}A${DAIS_RX} ${DAIS_RY} 0 0 1 ${DL} ${DAIS[1]}Z`
const DAIS_FACE = `M${DL} ${DAIS[1]}A${DAIS_RX} ${DAIS_RY} 0 0 0 ${DR} ${DAIS[1]}V${DAIS[1] + DAIS_H}A${DAIS_RX} ${DAIS_RY} 0 0 1 ${DL} ${DAIS[1] + DAIS_H}Z`
const DAIS_CHIP = `M${DR - 22} ${DAIS[1] + 8}l6 -2l8 3l2 ${DAIS_H - 1}l-14 1Z`
const DAIS_CRACKS = cracks([[[DAIS[0] - 50, DAIS[1] + 9], [DAIS[0] - 40, DAIS[1] + 19], 8980], [[DAIS[0] + 30, DAIS[1] + 10], [DAIS[0] + 44, DAIS[1] + 20], 8985], [[DAIS[0] - 20, DAIS[1] - 4], [DAIS[0] + 10, DAIS[1] + 3], 8990]])
// Juntas dos blocos na face, que seguem a curva do tampo.
const DAIS_JOINTS = [-0.7, -0.35, 0, 0.35, 0.7].map((u) => {
  const x = DAIS[0] + u * DAIS_RX
  const y = DAIS[1] + DAIS_RY * Math.sqrt(1 - u * u)
  return `M${num(x)} ${num(y)}v${DAIS_H}`
}).join('')
// Runas: em volta do tampo, cada uma três traços curtos achatados pela perspectiva.
const RUNES = Array.from({ length: 16 }, (_, k) => {
  const a = (k / 16) * 2 * Math.PI
  const [x, y] = [DAIS[0] + Math.cos(a) * DAIS_RX * 0.8, DAIS[1] + Math.sin(a) * DAIS_RY * 0.75]
  return [0, 1, 2].map((j) => {
    const [ax, ay, bx, by] = [0, 1, 2, 3].map((i) => (noise(9000 + k * 13 + j * 4 + i) - 0.5) * 7)
    return `M${num(x + ax)} ${num(y + ay * 0.35)}L${num(x + bx)} ${num(y + by * 0.35)}`
  }).join('')
}).join('')
const RUNE_RING = `M${DL + 10} ${DAIS[1]}A${DAIS_RX - 10} ${DAIS_RY * 0.85} 0 0 1 ${DR - 10} ${DAIS[1]}A${DAIS_RX - 10} ${DAIS_RY * 0.85} 0 0 1 ${DL + 10} ${DAIS[1]}Z`
// Pedrinhas subindo do altar até a base do ovo: x, tamanho, atraso.
const RISERS = Array.from({ length: 9 }, (_, k): [number, number, number] => [DAIS[0] - 54 + k * 13.5 + (noise(k + 9100) - 0.5) * 8, 1 + noise(k + 9110) * 1.8, noise(k + 9120) * 4])
/*
 * Onde a pedra estourou na fase 1, por cima das rachaduras: a casca lascada deixa ver o raio por dentro, com a borda
 * clara da pedra quebrada.
 */
const SPALLS: [Pt, number, number][] = [[egg(-40, -49), 7, 5], [egg(10, 51), 6, 7], [egg(29, -40), 8, 5]]
// Lascas da casca que voam ao acordar: de onde (na casca), para onde e o giro.
const SHARDS_OUT = Array.from({ length: 48 }, (_, k) => {
  const [x, y] = egg(-82 + noise(k + 8700) * 164, -88 + noise(k + 8710) * 176)
  const r = 3 + noise(k + 8720) * 7
  return [x, y, (x - EGG[0]) * (1.2 + noise(k + 8730)), (y - EGG[1]) * 0.8 + 120 + noise(k + 8740) * 60, (noise(k + 8750) - 0.5) * 600, r]
})

function Egg({ hp, max, entry, phase }: { hp: number; max: number; entry: Entry; phase: number }) {
  const scope = useScope()
  const def = scoped(scope)
  // Na última fase os antebraços se afastam da emenda e a fresta aparece entre eles.
  const arm = (side: number, lon: number) => (phase === 2 ? lon + side * 11 : lon)
  const label = ['fechado e frio', 'rachando com o raio por dentro', 'com as asas se entreabrindo e um olho aceso na fresta'][phase]
  return (
    <DefsScope.Provider value={scope}>
      <svg className={`dragon ancient-egg ancient-${entry}`} viewBox="0 0 680 330" role="img" aria-label={`Dragão ancestral dentro do ovo de pedra das próprias asas, ${label}, com ${hp} de ${max} pontos de vida`}>
        <defs>
          <radialGradient id={def.id('egg-stone')} cx=".64" cy=".3" r=".85">
            <stop offset="0" stopColor="#D4CCBA" />
            <stop offset=".35" stopColor="#9A9284" />
            <stop offset=".75" stopColor="#5E584E" />
            <stop offset="1" stopColor="#2E2A26" />
          </radialGradient>
          <radialGradient id={def.id('egg-rim')} cx=".5" cy=".5" r=".5">
            <stop offset=".8" stopColor={BOLT} stopOpacity={0} />
            <stop offset="1" stopColor={BOLT} stopOpacity={0.5} />
          </radialGradient>
          <radialGradient id={def.id('egg-glow')}>
            <stop offset="0" stopColor="#FFD6CC" />
            <stop offset=".3" stopColor={BOLT} stopOpacity={0.8} />
            <stop offset="1" stopColor={BOLT_DEEP} stopOpacity={0} />
          </radialGradient>
          <radialGradient id={def.id('egg-shadow')}>
            <stop offset="0" stopColor="#000" stopOpacity={0.45} />
            <stop offset="1" stopColor="#000" stopOpacity={0} />
          </radialGradient>
          <linearGradient id={def.id('egg-bone')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#5E584E" />
            <stop offset=".4" stopColor="#C8C0AE" />
            <stop offset="1" stopColor="#6A6458" />
          </linearGradient>
          <linearGradient id={def.id('egg-side')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#0E0C0A" stopOpacity={0.55} />
            <stop offset=".45" stopColor="#0E0C0A" stopOpacity={0.1} />
            <stop offset=".8" stopColor="#0E0C0A" stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('egg-sunrim')} x1="0" y1="0" x2="1" y2="0">
            <stop offset=".55" stopColor="#FFD890" stopOpacity={0} />
            <stop offset=".9" stopColor="#FFD890" stopOpacity={0.9} />
          </linearGradient>
          <linearGradient id={def.id('egg-beam')} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={phase ? BOLT : '#FFE0A0'} stopOpacity={0.35} />
            <stop offset="1" stopColor={phase ? BOLT : '#FFE0A0'} stopOpacity={0} />
          </linearGradient>
          <linearGradient id={def.id('egg-dais')} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#4E463C" />
            <stop offset=".55" stopColor="#8E8474" />
            <stop offset=".8" stopColor="#C8B898" />
            <stop offset="1" stopColor="#6A6052" />
          </linearGradient>
          <clipPath id={def.id('egg-clip')}><path d={SHELL} /></clipPath>
        </defs>
        <g className="ancient-dais">
          <path d={DAIS_FACE} fill={def.url('egg-dais')} stroke="#1A1612" strokeWidth={0.8} />
          <path d={DAIS_JOINTS} stroke="#2A2620" strokeWidth={0.6} opacity={0.7} />
          <path d={DAIS_CHIP} fill="#2E2A24" stroke="#1A1612" strokeWidth={0.5} />
          <path d={DAIS_TOP} fill="#7A7062" stroke="#1A1612" strokeWidth={0.8} />
          <path d={DAIS_TOP} fill={def.url('egg-dais')} opacity={0.6} />
          <path d={`M${DAIS[0] + 20} ${DAIS[1] + DAIS_RY - 0.4}A${DAIS_RX} ${DAIS_RY} 0 0 0 ${DR - 1} ${DAIS[1] + 0.5}`} fill="none" stroke="#FFE0A8" strokeWidth={0.9} opacity={0.6} />
          <path d={RUNE_RING} fill="none" stroke="#2A2620" strokeWidth={0.6} opacity={0.6} />
          <path d={RUNES} stroke="#2A2620" strokeWidth={1} strokeLinecap="round" />
          {phase > 0 && (
            <g className="ancient-crack-in">
              <g className="ancient-pulse" opacity={phase * 0.5}>
                <path d={RUNES} stroke={BOLT} strokeWidth={2.4} strokeLinecap="round" opacity={0.5} />
                <path d={RUNES} stroke={BOLT_CORE} strokeWidth={0.6} strokeLinecap="round" />
              </g>
            </g>
          )}
          <path d={DAIS_CRACKS} fill="none" stroke="#1A1612" strokeWidth={0.6} />
          {[60, 44, 28].map((w) => <path key={w} d={`M${DAIS[0] - w} ${DAIS[1]}L${DAIS[0] - w * 0.7} 240L${DAIS[0] + w * 0.7} 240L${DAIS[0] + w} ${DAIS[1]}Z`} fill={def.url('egg-beam')} opacity={0.25 + phase * 0.08} />)}
          {RISERS.map(([x, r, delay], k) => <path key={k} className="ancient-rise" d={blob([x, DAIS[1] - 1], r * 1.3, r, 9130 + k, 0.6)} fill={k % 3 ? '#8E877B' : '#5E584E'} style={vars({ '--d': `${num(-delay)}s` })} />)}
        </g>
        <ellipse className="ancient-shadow" cx={EGG[0]} cy={DAIS[1]} rx={60} ry={6} fill={def.url('egg-shadow')} />
        <g className="ancient-hover">
          {phase > 0 && <ellipse className="ancient-pulse" cx={EGG[0]} cy={EGG[1]} rx={RX + 30} ry={RY + 26} fill={def.url('egg-glow')} opacity={phase * 0.18} />}
          <g className="ancient-shell">
            <path d={SHELL} fill={def.url('egg-stone')} stroke="#1A1612" strokeWidth={1.2} />
            <g clipPath={def.url('egg-clip')}>
              {SAGS.map(([side, lon]) => <path key={lon} d={fan(side, lon, 36)} fill="none" stroke="#1A1612" strokeWidth={12} opacity={0.16} />)}
              {MOSS.map(([c, rx, ry], k) => (
                <g key={k}>
                  <path d={blob(c, rx, ry, 8800 + k, 0.7)} fill={LICHEN} opacity={0.45} />
                  <path d={`M${pt([c[0], c[1] + ry * 0.6])}q${num(noise(k + 8810) - 0.5)} ${num(4 + noise(k + 8820) * 8)} 0.4 ${num(8 + noise(k + 8830) * 8)}`} fill="none" stroke="#5E6A3A" strokeWidth={0.9} opacity={0.5} />
                </g>
              ))}
              {SPECKS.map(([[x, y], r], k) => <circle key={k} cx={num(x)} cy={num(y)} r={num(r)} fill={k % 4 ? '#3A3630' : '#D8D0C0'} opacity={0.5} />)}
              <path d={VEINS} fill="none" stroke="#2A2620" strokeWidth={0.5} opacity={0.35} />
              {ARMS.map(([side, lon]) => (
                <g key={lon}>
                  <path d={scallops(side, arm(side, lon)).fill} fill="#221C18" />
                  <path d={scallops(side, arm(side, lon)).rim} fill="none" stroke="#C8C0AE" strokeWidth={0.6} opacity={0.4} transform="translate(0 -0.8)" />
                </g>
              ))}
              {FINGERS.map(([side, lon]) => (
                <g key={lon}>
                  <path d={fan(side, lon, FINGER_END)} fill="none" stroke="#1A1612" strokeWidth={4} strokeLinecap="round" />
                  <path d={fan(side, lon, FINGER_END)} fill="none" stroke="#A8A090" strokeWidth={2.4} strokeLinecap="round" />
                  <path d={fan(side, lon - side * 1.5, FINGER_END)} fill="none" stroke="#E0D8C6" strokeWidth={0.6} opacity={0.6} />
                  {KNUCKLES.map((u) => {
                    const d = `M${pt(fanAt(side, lon, u - 0.025, FINGER_END))}L${pt(fanAt(side, lon, u + 0.025, FINGER_END))}`
                    return <g key={u}><path d={d} stroke="#1A1612" strokeWidth={5.4} strokeLinecap="round" /><path d={d} stroke="#B4AC9C" strokeWidth={4} strokeLinecap="round" /></g>
                  })}
                  {(() => {
                    const [x, y] = fanAt(side, lon, 1, FINGER_END)
                    return <path d={`M${num(x - 1.4)} ${num(y - 1)}Q${num(x + side * 0.5)} ${num(y + 4)} ${num(x + side * 2.5)} ${num(y + 5.5)}Q${num(x + side * 1.5)} ${num(y + 2)} ${num(x + 1.4)} ${num(y - 1)}Z`} fill="#2A2620" stroke="#0E0C0A" strokeWidth={0.4} />
                  })()}
                </g>
              ))}
              {phase === 2 && (
                <g className="ancient-open">
                  <path d={SLIT} fill="#1A0404" />
                  <path className="ancient-pulse" d={SLIT} fill={def.url('egg-glow')} />
                  <g className="ancient-blink">
                  <ellipse cx={SLIT_EYE[0]} cy={SLIT_EYE[1]} rx={7} ry={10} fill={BOLT} />
                  <ellipse cx={SLIT_EYE[0]} cy={SLIT_EYE[1]} rx={4.6} ry={7} fill="#FF8A70" />
                  <ellipse cx={SLIT_EYE[0]} cy={SLIT_EYE[1]} rx={1.4} ry={8.4} fill="#120404" />
                  <circle cx={SLIT_EYE[0] - 2.4} cy={SLIT_EYE[1] - 3.6} r={1.1} fill="#FFF0E8" />
                  </g>
                </g>
              )}
              {BARNACLES.map(([f, u, r], k) => {
                const [side, lon] = FINGERS[f]
                const c = fanAt(side, lon, u, FINGER_END)
                return (
                  <g key={k}>
                    <path d={blob(c, r * 1.6, r, 8600 + k, 0.7)} fill="#6A6458" stroke="#1A1612" strokeWidth={0.5} />
                    <path d={`M${num(c[0] - r * 1.1)} ${num(c[1] - r * 0.3)}Q${num(c[0])} ${num(c[1] - r * 1.1)} ${num(c[0] + r * 1.1)} ${num(c[1] - r * 0.3)}`} fill="none" stroke="#B4AC9C" strokeWidth={0.6} opacity={0.7} />
                  </g>
                )
              })}
              {ARMS.map(([side, lon, w]) => (
                <g key={lon}>
                  <path d={fan(side, arm(side, lon))} fill="none" stroke="#1A1612" strokeWidth={w * 2 + 1.4} strokeLinecap="round" />
                  <path d={fan(side, arm(side, lon))} fill="none" stroke={def.url('egg-bone')} strokeWidth={w * 2} strokeLinecap="round" />
                  <path d={fan(side, arm(side, lon) - 2)} fill="none" stroke="#E8E0CE" strokeWidth={0.8} opacity={0.55} />
                </g>
              ))}
              {phase > 0 && <g className="ancient-crack-in"><Bolt d={EGG_CRACKS} charge={phase === 1 ? 0.75 : 1} w={0.9} /></g>}
              {phase > 0 && SPALLS.map(([c, rx, ry], k) => (
                <g key={k} className="ancient-crack-in">
                  <path d={blob(c, rx, ry, 9200 + k, 0.6)} fill="#2A1012" stroke={STONE_LIGHT} strokeWidth={0.8} />
                  <path className="ancient-pulse" d={blob(c, rx * 0.6, ry * 0.55, 9210 + k, 0.6)} fill={def.url('egg-glow')} />
                </g>
              ))}
              {phase === 1 && <g className="ancient-crack-in"><Bolt d={SEAM_LEAK} charge={0.9} w={0.7} /></g>}
              {phase === 0 && <path d={EGG_CRACKS} fill="none" stroke="#221E1A" strokeWidth={0.8} />}
              <path d={SHELL} fill={def.url('egg-side')} />
              <path d={SHELL} fill="none" stroke={def.url('egg-sunrim')} strokeWidth={6} opacity={1 - phase * 0.3} />
            </g>
            <path d={TAIL_DORSAL} fill="#8E877B" stroke="#1A1612" strokeWidth={0.5} strokeLinejoin="round" />
            <path d={TAIL_BAND} fill="#5A544A" stroke="#1A1612" strokeWidth={0.8} />
            <path d={TAIL_SCALES} fill="none" stroke="#2A2620" strokeWidth={0.7} />
            <path d={TAIL_TOP} fill="none" stroke="#C8C0AE" strokeWidth={0.8} opacity={0.5} />
            <path d={TAIL_SPINES} fill="#8E877B" stroke="#1A1612" strokeWidth={0.5} />
            <path d={TAIL_TIP} fill="#5A544A" stroke="#1A1612" strokeWidth={0.7} />
            <path d={TAIL_SPADE} fill="#6A6458" stroke="#1A1612" strokeWidth={0.7} />
            <path d={WRIST_SPURS} fill="#8E877B" stroke="#1A1612" strokeWidth={0.6} />
            {WRISTS.map(([x, y], k) => <circle key={k} cx={x} cy={y} r={6} fill={def.url('egg-bone')} stroke="#1A1612" strokeWidth={0.8} />)}
            {THUMBS.map((d, k) => <g key={k}><path d={d} fill="none" stroke="#1A1612" strokeWidth={5.4} strokeLinecap="round" /><path d={d} fill="none" stroke="#A8A090" strokeWidth={3.6} strokeLinecap="round" /></g>)}
            <path d={CLAWS} fill="#2A2620" stroke="#0E0C0A" strokeWidth={0.5} />
            <path d={SHELL} fill={def.url('egg-rim')} opacity={phase * 0.25} />
          </g>
          {ROOTS.map(([at, len, deg], k) => <path key={k} className="ancient-sway" d={tendril(at, len, 8860 + k, false, deg, 1.3)} fill={k % 3 ? '#3E4426' : '#2E2A22'} style={vars({ '--d': `${num(-noise(8870 + k) * 3)}s` })} />)}
          {phase > 0 && entry === 'still' && STEAM.map(([[x, y], delay], k) => (
            <circle key={k} className="ancient-steam" cx={num(x)} cy={num(y)} r={3} fill={phase === 2 ? '#8A5A54' : '#9A928A'} style={vars({ '--d': `${num(-delay)}s` })} />
          ))}
          {phase === 2 && entry === 'still' && <g className="ancient-arc-ring"><Bolt d={EGG_ARCS} charge={1} w={0.8} /></g>}
        </g>
        {DEBRIS.map(([[x, y], r, delay], k) => (
          <g key={k} className={phase ? 'ancient-float high' : 'ancient-float'} style={vars({ '--d': `${num(-delay)}s` })}>
            <g transform={`rotate(${num((noise(k + 8540) - 0.5) * 160)} ${num(x)} ${num(y)})`}>
              <path d={`M${num(x - r)} ${num(y)}L${num(x - r * 0.2)} ${num(y - r * 0.7)}L${num(x + r)} ${num(y - r * 0.2)}L${num(x + r * 0.4)} ${num(y + r * 0.7)}L${num(x - r * 0.5)} ${num(y + r * 0.6)}Z`} fill="#5E584E" stroke="#1A1612" strokeWidth={0.5} />
              <path d={`M${num(x - r)} ${num(y)}L${num(x - r * 0.2)} ${num(y - r * 0.7)}L${num(x + r)} ${num(y - r * 0.2)}L${num(x)} ${num(y + r * 0.1)}Z`} fill={k % 3 ? '#9A9284' : '#B4AC9C'} />
            </g>
          </g>
        ))}
        {phase > 0 && entry === 'still' && [0, 1, 2, 3].map((k) => (
          <circle key={k} className="ancient-grit" cx={num(EGG[0] - 40 + noise(k + 8950) * 80)} cy={EGG[1] + RY - 10} r={1.2} fill="#8E877B" style={vars({ '--d': `${num(-k * 0.9)}s` })} />
        ))}
        <g className="ancient-burst">
          {SHARDS_OUT.map(([x, y, dx, dy, turn, r], k) => (
            <path key={k} className="ancient-shard" d={`M${num(x - r)} ${num(y)}L${num(x)} ${num(y - r)}L${num(x + r * 1.2)} ${num(y + r * 0.3)}L${num(x - r * 0.1)} ${num(y + r)}Z`} fill={k % 5 ? '#8E877B' : LICHEN} stroke="#1A1612" strokeWidth={0.4}
              style={vars({ '--dx': `${num(dx)}px`, '--dy': `${num(dy)}px`, '--turn': `${num(turn)}deg`, animationDelay: `${num(0.15 + noise(k + 8760) * 0.3)}s` })} />
          ))}
          <circle className="ancient-flash" cx={EGG[0]} cy={EGG[1]} r={60} fill={def.url('egg-glow')} />
          <ellipse className="ancient-shock" cx={EGG[0]} cy={EGG[1]} rx={RX} ry={RY} fill="none" stroke={BOLT} strokeWidth={2.4} />
        </g>
      </svg>
    </DefsScope.Provider>
  )
}

/**
 * Dragão ancestral: o dragão europeu com duas cabeças e o toco da terceira (ver o topo), andando pelas ruínas sobre as
 * nuvens (SkyRuins). Como o dragão vermelho, se degrada pelas faixas do Dragon, e por cima delas cada degrau traz o seu:
 * caem as crostas de pedra do corpo, do pescoço, das patas e da cauda, deixando a carne viva; abrem-se rasgos; as asas
 * rasgam; as pontas das coroas e os tentáculos das barbas quebram, cada cabeça no seu degrau; o toco reabre e sangra,
 * e os raios da cabeça perdida param; as pálpebras pesam; o raio esfria em tudo. Cada golpe do aluno faz saltar lascas
 * da crosta que caiu por último, e cada ataque dele derruba um raio do céu diante das cabeças. Derrotado, apaga, e fica
 * no chão a pedra vitrificada e as lascas.
 */
export function AncientDragon(props: { hp: number; max: number; event: DragonEvent | null }) {
  const n = stepOf(props.hp, props.max)
  const lure = n < LURE_STEPS
  const [was, setWas] = useState(lure)
  const [entry, setEntry] = useState<Entry>('still')
  if (was !== lure) {
    setWas(lure)
    setEntry(STILL ? 'still' : lure ? 'sleep' : 'wake')
  }
  const egged = lure && entry === 'still'
  // Voltando à isca, anda como no primeiro degrau até o ovo cobri-lo.
  const look = useMemo(() => lookOf(egged ? n : Math.max(n, LURE_STEPS)), [egged, n])
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const body = box.current?.querySelector<SVGSVGElement>('svg.dragon')
    if (egged) body?.pauseAnimations()
    else body?.unpauseAnimations()
  }, [egged])
  useEffect(() => {
    if (entry === 'still') return
    const t = setTimeout(() => setEntry('still'), WAKE_MS)
    return () => clearTimeout(t)
  }, [entry])
  return (
    <div ref={box} className={`ancient-lair ${entry}${egged ? ' egged' : ''}`}>
      <Dragon {...props} look={look} />
      {(lure || entry === 'wake') && <Egg hp={props.hp} max={props.max} entry={entry} phase={Math.min(n, LURE_STEPS - 1)} />}
    </div>
  )
}
