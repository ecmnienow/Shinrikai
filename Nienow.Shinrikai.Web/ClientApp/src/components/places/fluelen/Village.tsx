import { blob, noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { add, arch, band, depth, DIR, dot, H, lerp, LOT, mix, poly, quad, seg, shore } from './draw'
import { HouseBox, type House } from './Houses'
import { Lawn } from './Lawn'
import { MPX, PALETTE, ROAD, scale, SNOW, SNOW_SHADE, track, TRACK_NEAR, type Season } from './layout'

/**
 * Margem de cá, atrás do trem: o chão (Lawn.tsx); a estrada da beira do lago, com o asfalto mais claro para o fundo, a
 * calçada e os taludes; a linha do Gotthard com o lastro, os dormentes, os trilhos e a catenária (os postes ficam do
 * lado do lago); a estação de Flüelen na ponta da linha; a fila de hotéis do cais, com as árvores entre as casas; e os
 * carros no largo do porto. Grove, numa camada acima do vapor e do brilho do lago, é tudo o que tem copa ou mastro
 * contra a água: a mata do delta por trás do porto, o galpão do cais (o vapor encosta por trás dele), os barcos, os
 * maciços do parque da orla e a fileira de plátanos do calçadão.
 *
 * As copas e os abetos daqui servem também ao primeiro plano (Front.tsx e Farm.tsx). O sol vem da esquerda: cada árvore
 * tem o lado aceso, o lado na sombra e a sombra no chão, para a direita.
 */

const strip = (q0: number, q1: number, side: [number, number], up = 0, n = 40) => {
  const qs = Array.from({ length: n + 1 }, (_, i) => q0 + ((q1 - q0) * i) / n)
  return poly([...qs.map((q) => track(q, side[0], up)), ...qs.reverse().map((q) => track(q, side[1], up))])
}
const along = (q0: number, q1: number, side: number, up = 0, n = 40) =>
  `M${Array.from({ length: n + 1 }, (_, i) => pt(track(q0 + ((q1 - q0) * i) / n, side, up))).join('L')}`
// Espessura na tela de m metros no ponto q, sem sumir ao longe.
const thick = (q: number, m: number, min = 0.4) => Math.max(min, m * MPX * scale(q))

/* ------------------------------------------------------------ Estrada ------------------------------------------------------------ */

const ROAD_END = 1100
const MID = (ROAD[0] + ROAD[1]) / 2
// Faixa do meio: traços de 3 m a cada 9 m, que encolhem com a distância.
const DASHES = Array.from({ length: 25 }, (_, i) => band([TRACK_NEAR + i * 48, TRACK_NEAR + i * 48 + 16], [MID - 0.09, MID + 0.09])).join('')
// Balizadores brancos de faixa preta do lado da linha.
const POSTS = Array.from({ length: 11 }, (_, i) => -40 + i * 104)
// Caixa no chão, de q[0] a q[1] e de um lado ao outro, entre duas alturas: o tampo, a face de cá e a testa de perto.
const box = (q: number[], side: number[], u0: number, u1: number) => [
  band(q, side, u1),
  poly([track(q[0], side[0], u0), track(q[1], side[0], u0), track(q[1], side[0], u1), track(q[0], side[0], u1)]),
  poly([track(q[0], side[0], u0), track(q[0], side[1], u0), track(q[0], side[1], u1), track(q[0], side[0], u1)]),
]
// Dois carros parados no acostamento perto da vila e os do largo do porto, em quatro filas ao comprido.
const CARS: [number, string][] = [[872, '#C9CBD0'], [948, '#3A4A66']]
const PAINT = ['#D9DBDD', '#2B3442', '#8E9296', '#1E2226', '#9C2A22', '#E8E6E0', '#34506E']
const PARKED = Array.from({ length: 24 }, (_, i) => ({ q: LOT.q[1] - 30 - Math.floor(i / 4) * 29, side: LOT.side[0] + 1.2 + (i % 4) * 6.4, color: PAINT[Math.floor(noise(i + 8100) * PAINT.length)] }))
  .filter((_, i) => noise(i + 8120) < 0.62)

/*
 * Carro: a caixa da carroceria e a da cabine, com os vidros escuros, o teto claro ao sol e a sombra no asfalto, para a
 * direita.
 */
function Car({ q, side, color, s }: { q: number; side: number; color: string; s: Season }) {
  const body = box([q, q + 23], [side, side + 1.8], 0.25, 0.85)
  const cab = box([q + 5, q + 17], [side + 0.1, side + 1.7], 0.85, 1.4)
  return (
    <g>
      <path d={band([q - 1, q + 23], [side + 0.4, side + 3.3])} fill="#0C1618" opacity={0.42} />
      <path d={body[2]} fill={shade(color, 0.55)} />
      <path d={body[1]} fill={shade(color, 0.8)} />
      <path d={body[0]} fill={color} />
      <path d={cab[1] + cab[2]} fill="#232C36" />
      <path d={cab[0]} fill={s === 3 ? SNOW : shade(color, 1.18)} />
    </g>
  )
}

/*
 * Estrada: o talude de capim que desce para o prado, a calçada com o meio-fio, o asfalto (mais claro para o fundo, com o
 * lustro das rodeiras), as faixas e, do outro lado, a banqueta de capim na sombra do muro e das árvores. No inverno o
 * limpa-neve deixa o asfalto molhado entre duas leiras de neve.
 */
function Road({ s }: { s: Season }) {
  const def = useDef()
  const winter = s === 3
  const [near, far] = [track(0), track(ROAD_END)]
  const grass = winter ? '#E9EEF4' : PALETTE.meadow[s]
  const asphalt = winter ? '#5E646E' : '#64676E'
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fl-asphalt')} x1={near[0]} y1={near[1]} x2={far[0]} y2={far[1]} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={asphalt} />
          <stop offset="0.5" stopColor={mix(asphalt, PALETTE.haze[s], 0.22)} />
          <stop offset="1" stopColor={mix(asphalt, PALETTE.haze[s], 0.5)} />
        </linearGradient>
      </defs>
      <path d={strip(TRACK_NEAR, ROAD_END, [ROAD[0] - 3.6, ROAD[0] - 1.6])} fill={winter ? SNOW_SHADE : shade(grass, 0.78)} opacity={winter ? 0.7 : 1} />
      <path d={strip(TRACK_NEAR, ROAD_END, [ROAD[0] - 3.6, ROAD[0] - 2.9])} fill={winter ? '#FFFFFF' : shade(grass, 1.08)} />
      <path d={strip(TRACK_NEAR, ROAD_END, [ROAD[1], -2.9])} fill={winter ? '#E4EAF2' : shade(grass, 0.92)} />
      <path d={strip(TRACK_NEAR, ROAD_END, [-5.6, -3.4])} fill={winter ? '#8AA0C4' : mix(shade(grass, 0.6), '#1E4A5A', 0.25)} opacity={winter ? 0.4 : 0.5} />
      <path d={strip(TRACK_NEAR, ROAD_END, [ROAD[0] - 1.7, ROAD[0]])} fill={winter ? '#DCE2EA' : '#C2BCB0'} />
      <path d={strip(TRACK_NEAR, ROAD_END, [ROAD[0], ROAD[1]])} fill={def.url('fl-asphalt')} />
      {/* Rodeiras: lustrosas no asfalto seco, escuras e molhadas entre a neve batida no inverno. */}
      <path d={[-11.9, -10.5, -9.5, -8.1].map((side) => strip(TRACK_NEAR, ROAD_END, [side - 0.3, side + 0.3])).join('')} fill={winter ? '#2E343E' : '#FFFFFF'} opacity={winter ? 0.4 : 0.07} />
      {winter && <path d={[ROAD[0] + 0.5, MID, ROAD[1] - 0.5].map((side) => strip(TRACK_NEAR, ROAD_END, [side - 0.35, side + 0.35])).join('')} fill="#DDE4EE" opacity={0.5} />}
      <path d={strip(TRACK_NEAR, ROAD_END, [ROAD[0] - 0.12, ROAD[0] + 0.1])} fill="#3E4046" opacity={0.7} />
      <path d={strip(TRACK_NEAR, ROAD_END, [ROAD[0] + 0.3, ROAD[0] + 0.48]) + strip(TRACK_NEAR, ROAD_END, [ROAD[1] - 0.48, ROAD[1] - 0.3]) + DASHES} fill="#F0EEE6" opacity={winter ? 0.45 : 0.9} />
      {/* Leiras de neve que o limpa-neve empurra para as duas beiras, com a sombra azul do lado de cá. */}
      {winter && <path d={strip(TRACK_NEAR, ROAD_END, [ROAD[0] - 1.9, ROAD[0] - 0.5]) + strip(TRACK_NEAR, ROAD_END, [ROAD[1] - 0.2, ROAD[1] + 1.2])} fill="#FFFFFF" />}
      {winter && <path d={strip(TRACK_NEAR, ROAD_END, [ROAD[0] - 0.9, ROAD[0] - 0.4]) + strip(TRACK_NEAR, ROAD_END, [ROAD[1] + 0.7, ROAD[1] + 1.3])} fill="#8FA6C8" opacity={0.6} />}
      {POSTS.map((q) => (
        <g key={q}>
          <path d={seg(track(q, ROAD[1] + 0.6), track(q, ROAD[1] + 0.6, 1))} stroke="#F4F4F0" strokeWidth={thick(q, 0.14, 0.5)} />
          <path d={seg(track(q, ROAD[1] + 0.6, 0.66), track(q, ROAD[1] + 0.6, 0.86))} stroke="#1A1A1A" strokeWidth={thick(q, 0.14, 0.5)} />
        </g>
      ))}
      {CARS.map(([q, color]) => <Car key={q} q={q} side={ROAD[0] - 2.5} color={color} s={s} />)}
    </g>
  )
}

/* ------------------------------------------------------------- Linha ------------------------------------------------------------- */

const LINE_END = 1250
// Postes da catenária, um a cada 150 de q, do lado do lago.
const MASTS = Array.from({ length: 9 }, (_, i) => TRACK_NEAR + 40 + i * 150)
// Pedras do lastro: pontinhos claros e escuros, mais miúdos ao longe.
const BALLAST = Array.from({ length: 560 }, (_, i) => {
  const q = TRACK_NEAR + noise(i + 8400) * 1300
  return { p: track(q, (noise(i + 8401) - 0.5) * 5), r: 0.3 + scale(q) * 0.5, light: noise(i + 8402) < 0.5 }
})
// Macegas do talude do lado do lago: sabugueiro e salgueiro-anão em moitas soltas ao pé do lastro.
const SCRUB = Array.from({ length: 30 }, (_, i) => ({ q: TRACK_NEAR + 30 + i * 31 + noise(i + 8440) * 18, side: 4.9 + noise(i + 8441) * 1.5, r: 0.7 + noise(i + 8442) * 0.8 })).filter((_, i) => noise(i + 8443) < 0.7)
const scrub = (dx: number, dy: number, k: number) => SCRUB.map(({ q, side, r }, i) => {
  const [x, y] = track(q, side, r * 0.8)
  const m = r * MPX * scale(q)
  return blob([x + dx * m, y + dy * m], m * 1.3 * k, m * 0.9 * k, 8450 + i, 0.4)
}).join('')
// Fio de sustentação: pendurado de poste a poste, com a barriga no meio do vão.
const STOPS = [TRACK_NEAR - 110, ...MASTS, LINE_END]
const SPANS = STOPS.slice(1).map((q1, i) => [STOPS[i], q1])
const sag = (q0: number, q1: number, t: number) => track(q0 + (q1 - q0) * t, 0, 7 - 2.6 * t * (1 - t))
const MESSENGER = SPANS.map(([q0, q1]) => `M${Array.from({ length: 9 }, (_, i) => pt(sag(q0, q1, i / 8))).join('L')}`).join('')
const DROPPERS = SPANS.flatMap(([q0, q1]) => [1, 2, 3, 4, 5].map((i) => seg(sag(q0, q1, i / 6), track(q0 + ((q1 - q0) * i) / 6, 0, 5.6)))).join('')

/*
 * Poste da catenária: a sapata de concreto, o perfil de aço (a aba da esquerda ao sol), o tubo de cima do console, a
 * escora em diagonal e o braço de registro, que segura o fio de contato; os isoladores ficam junto do poste.
 */
function Mast({ q, s }: { q: number; s: Season }) {
  const at = (side: number, up: number) => track(q, side, up)
  return (
    <g fill="none" strokeLinecap="round">
      <path d={seg(at(3.6, 0), add(at(3.6, 0), [8.3 * MPX * scale(q) * 0.6, 0.9 * MPX * scale(q)]))} stroke={s === 3 ? '#7088AC' : '#10281C'} strokeWidth={thick(q, 0.3)} opacity={0.3} />
      <path d={poly([at(3.0, 0), at(3.9, 0), at(3.9, 0.4), at(3.0, 0.4)])} fill={s === 3 ? SNOW : '#B8B4AC'} />
      <path d={poly([at(3.26, 0.3), at(3.64, 0.3), at(3.57, 8.3), at(3.33, 8.3)])} fill="#62686E" />
      <path d={seg(at(3.3, 0.4), at(3.36, 8.3))} stroke="#B4BABE" strokeWidth={thick(q, 0.08, 0.3)} />
      <path d={Array.from({ length: 7 }, (_, i) => seg(at(3.33, 1 + i * 1.05), at(3.6, 1.5 + i * 1.05))).join('')} stroke="#454A50" strokeWidth={thick(q, 0.05, 0.25)} />
      <path d={seg(at(3.45, 7.5), at(-0.35, 7)) + seg(at(3.45, 5.4), at(0.5, 7.04))} stroke="#7E848A" strokeWidth={thick(q, 0.1)} />
      <path d={seg(at(2.2, 6.1), at(-0.5, 6)) + seg(at(-0.5, 6), at(0.2, 5.62))} stroke="#7E848A" strokeWidth={thick(q, 0.07, 0.35)} />
      <path d={seg(at(3.2, 7.47), at(2.6, 7.39)) + seg(at(3.2, 5.54), at(2.7, 5.82))} stroke="#8A5E44" strokeWidth={thick(q, 0.24, 0.6)} strokeLinecap="butt" />
      <path d={seg(at(3.45, 8.3), at(3.45, 8.8))} stroke="#62686E" strokeWidth={thick(q, 0.1)} />
      {s === 3 && <path d={seg(at(3.4, 7.62), at(-0.3, 7.12))} stroke={SNOW} strokeWidth={thick(q, 0.06, 0.4)} />}
    </g>
  )
}

/*
 * Linha: os taludes de capim, o lastro em três planos (a banqueta da esquerda ao sol, o leito e a da direita na
 * sombra), os dormentes, os trilhos com o brilho do boleto, a canaleta dos cabos e a catenária.
 */
function Line({ s }: { s: Season }) {
  const winter = s === 3
  const grass = winter ? '#E9EEF4' : PALETTE.meadow[s]
  return (
    <g>
      <path d={strip(TRACK_NEAR, 960, [2.6, 7.6])} fill={winter ? '#DCE4EE' : shade(grass, 0.9)} />
      <path d={strip(TRACK_NEAR, 960, [2.6, 4.8])} fill={winter ? '#8AA0C4' : mix(shade(grass, 0.56), '#1E4A5A', 0.25)} opacity={winter ? 0.45 : 0.6} />
      <path d={strip(TRACK_NEAR, LINE_END, [-2.9, -1.7])} fill={winter ? '#E6EBF2' : '#A8A090'} />
      <path d={strip(TRACK_NEAR, LINE_END, [1.7, 2.9])} fill={winter ? '#A9B6CA' : '#6C665C'} />
      <path d={strip(TRACK_NEAR, LINE_END, [-1.7, 1.7])} fill={winter ? '#B4BAC4' : '#8A8274'} />
      <path d={BALLAST.filter((b) => b.light).map((b) => dot(b.p, b.r)).join('')} fill={winter ? '#EEF2F6' : '#B4AC9C'} opacity={0.7} />
      <path d={BALLAST.filter((b) => !b.light).map((b) => dot(b.p, b.r)).join('')} fill="#5A5248" opacity={0.5} />
      <path d={Array.from({ length: 220 }, (_, i) => band([TRACK_NEAR + i * 6, TRACK_NEAR + i * 6 + 1.9], [-1.3, 1.3])).join('')} fill={winter ? '#6E6A6A' : '#54473C'} opacity={0.75} />
      <path d={strip(TRACK_NEAR, LINE_END, [-0.82, -0.62], 0.16) + strip(TRACK_NEAR, LINE_END, [0.62, 0.82], 0.16)} fill="#34363C" />
      <path d={strip(TRACK_NEAR, LINE_END, [-0.76, -0.69], 0.19) + strip(TRACK_NEAR, LINE_END, [0.68, 0.75], 0.19)} fill="#E2E4E8" />
      <path d={strip(TRACK_NEAR, LINE_END, [-4.2, -3.6], 0.15)} fill={winter ? '#F0F4F8' : '#BEBAB2'} />
      <path d={strip(TRACK_NEAR, LINE_END, [-3.6, -3.45])} fill="#2A2E34" opacity={0.3} />
      {/* Macegas do talude: a massa escura, o corpo e a luz por cima; no inverno, só os montes de neve. */}
      <path d={scrub(0.5, 0.5, 1)} fill={winter ? '#7088AC' : '#10281C'} opacity={0.25} />
      <path d={scrub(0.1, 0.1, 1)} fill={winter ? SNOW_SHADE : shade(PALETTE.forest[s], 0.8)} />
      <path d={scrub(0, 0, 0.86)} fill={winter ? SNOW : s === 2 ? '#5E6A2E' : mix(PALETTE.forest[s], PALETTE.beech[s], 0.3)} />
      {!winter && <path d={scrub(-0.3, -0.34, 0.5)} fill={s === 2 ? '#8E9440' : mix(PALETTE.forest[s], PALETTE.beechLit[s], 0.6)} opacity={0.9} />}
      {MASTS.map((q) => <Mast key={q} q={q} s={s} />)}
      <path d={MESSENGER} stroke="#3C3E42" strokeWidth={0.7} fill="none" />
      <path d={along(TRACK_NEAR - 110, LINE_END, 0, 5.6, 80)} stroke="#2E3034" strokeWidth={0.8} fill="none" />
      <path d={along(TRACK_NEAR - 110, LINE_END, 3.45, 8.8, 80)} stroke="#4A4C50" strokeWidth={0.5} fill="none" />
      <path d={DROPPERS} stroke="#4A4C50" strokeWidth={0.4} />
    </g>
  )
}

/* ------------------------------------------------------------ Estação ------------------------------------------------------------ */

/*
 * Estação de Flüelen, do lado do lago, na ponta da linha: o prédio de 1882, de reboco creme, com a placa do nome; a
 * plataforma com a borda branca, o abrigo de vidro, os postes de luz e o relógio; e o armazém de cargas antigo.
 */
const STATION_Q = 1040
const PLATFORM: [number, number] = [930, 1250]
const SHELTER = [960, 1010]
const LAMPS = [950, 1050, 1150]
const CLOCK_Q = 1022

function Station({ s }: { s: Season }) {
  const winter = s === 3
  const clock = track(CLOCK_Q, 4.6, 3.9)
  const house: House = { p: track(STATION_Q, 6.6), w: 26 * scale(STATION_Q) * 1.6, d: 46, h: 20, roof: 7, wall: '#EEDFC0', rows: 2, shutters: '#5A6A3A', tone: '#7A4A3A', sign: 'FLÜELEN' }
  return (
    <g>
      <path d={strip(PLATFORM[0], PLATFORM[1], [1.75, 5.4], 0.55)} fill={winter ? '#E4E8EE' : '#B4B0A6'} />
      <path d={strip(PLATFORM[0], PLATFORM[1], [1.75, 1.95], 0.55)} fill="#F6F6F2" />
      <path d={strip(PLATFORM[0], PLATFORM[1], [1.5, 1.75], 0.3)} fill="#5E5A54" />
      <HouseBox house={house} s={s} />
      {/* Abrigo: pilares, a cobertura fina e o vidro do fundo. */}
      {SHELTER.map((q) => <path key={q} d={seg(track(q, 3.6, 0.55), track(q, 3.6, 3.2))} stroke="#3E4246" strokeWidth={thick(q, 0.18, 0.6)} />)}
      <path d={strip(SHELTER[0], SHELTER[1], [3.4, 3.7], 0.55, 6)} fill="#A9C2CE" opacity={0.5} />
      <path d={strip(SHELTER[0] - 6, SHELTER[1] + 6, [2.6, 4.8], 3.3, 6)} fill={winter ? SNOW : '#5A6A72'} />
      {/* Sinal de saída, verde. */}
      <path d={seg(track(900, 2.6), track(900, 2.6, 4.6))} stroke="#2E3236" strokeWidth={1} />
      <path d={dot(track(900, 2.6, 4.6), 1.1)} fill="#1A1A1A" />
      <path d={dot(track(900, 2.6, 4.75), 0.45)} fill="#3AE070" />
      {/* Postes de luz da plataforma, de braço curto sobre a borda. */}
      {LAMPS.map((q) => (
        <g key={q}>
          <path d={seg(track(q, 5, 0.55), track(q, 5, 4.4)) + seg(track(q, 5, 4.4), track(q, 4, 4.4))} stroke="#4A4E52" strokeWidth={thick(q, 0.12)} fill="none" />
          <path d={strip(q - 2, q + 2, [3.7, 4.3], 4.2, 1)} fill="#E8E4D8" />
        </g>
      ))}
      {/* Relógio da estação: mostrador branco, ponteiros pretos e o dos segundos vermelho de disco na ponta. */}
      <path d={seg(track(CLOCK_Q, 4.6, 0.55), track(CLOCK_Q, 4.6, 3.4))} stroke="#3A3E42" strokeWidth={thick(CLOCK_Q, 0.14, 0.5)} />
      <path d={dot(clock, 1.5)} fill="#2A2E32" />
      <path d={dot(clock, 1.3)} fill="#FFFFFF" />
      <path d={seg(clock, add(clock, [0.5, -0.6])) + seg(clock, add(clock, [-0.2, -1]))} stroke="#1A1A1A" strokeWidth={0.22} />
      <path d={seg(clock, add(clock, [0.8, 0.5]))} stroke="#D52B1E" strokeWidth={0.12} />
      <path d={dot(add(clock, [0.7, 0.44]), 0.18)} fill="#D52B1E" />
      <HouseBox house={{ p: track(1210, 11), w: 22 * scale(1210) * 1.6, d: 30, h: 9, roof: 5, wall: '#C8B090', kind: 'barn', rows: 1, door: false, tone: '#6A4A3A' }} s={s} />
    </g>
  )
}

/* -------------------------------------------------------------- Cais -------------------------------------------------------------- */

// Fila de hotéis e casas do cais, entre a linha e o porto (do lado do lago), e as casas da vila atrás deles.
const QUAY: House[] = [
  { p: [196, 404], w: 30, d: 34, h: 26, roof: 13, wall: '#F1E9D6', shutters: '#3A6A3A', rows: 3, kind: 'hotel', sign: 'HOTEL', awning: '#B8322A', tone: '#7C4A3A' },
  { p: [232, 400], w: 24, d: 28, h: 22, roof: 8, turn: true, wall: '#EAD6B6', rows: 3, kind: 'chalet' },
  { p: [262, 398], w: 34, d: 30, h: 30, roof: 9, turn: true, wall: '#F4F0E8', rows: 4, kind: 'hotel', sign: 'GASTHOF', awning: '#2E5A8A', shutters: '#7A2A22', tone: '#6C6A6C' },
  { p: [302, 396], w: 22, d: 24, h: 18, roof: 11, wall: '#E2CEB0', kind: 'chalet' },
  { p: [330, 392], w: 26, d: 22, h: 16, roof: 10, wall: '#EFE5D2', kind: 'hotel', awning: '#3A7A4A', rows: 2 },
  { p: [214, 374], w: 26, d: 22, h: 18, roof: 8, turn: true, wall: '#F2EADC', shutters: '#3A6A3A' },
  { p: [248, 372], w: 18, d: 18, h: 13, roof: 9, wall: '#E4D0AE', kind: 'chalet' },
  { p: [276, 370], w: 22, d: 20, h: 14, roof: 10, wall: '#F0E6D4', door: false },
  { p: [306, 368], w: 20, d: 16, h: 12, roof: 6, turn: true, wall: '#EADEC6', door: false, kind: 'chalet' },
  { p: [348, 366], w: 22, d: 16, h: 11, roof: 9, wall: '#F0E8D8', door: false },
  { p: [388, 368], w: 18, d: 14, h: 10, roof: 6, turn: true, wall: '#E6DAC2', door: false, chimney: false },
  { p: [170, 380], w: 20, d: 18, h: 13, roof: 9, wall: '#ECE2CE', door: false },
]
// Árvores dos quintais, por trás e entre as casas do cais (centro, raio, tom).
const YARD_BACK: [Pt, number, number][] = [[[150, 358], 14, 0], [[192, 346], 13, 0], [[240, 344], 12, 1], [[296, 338], 16, 0], [[340, 346], 11, 0], [[376, 346], 14, 1], [[412, 352], 12, 0]]
const YARD: [Pt, number, number][] = [[[232, 374], 9, 0], [[294, 370], 11, 1], [[330, 370], 7, 0], [[404, 366], 10, 0]]
/*
 * Estação de barcos (Schiffstation): o galpão comprido do cais, de telhado escuro, sobre o trapiche de estacas que sai
 * da margem; o vapor encosta por trás dele. Vê-se a frente, na sombra clara, com os vãos escuros das arcadas, o oitão
 * da esquerda ao sol e, na ponta, o mastro com a bandeira.
 */
const HALL: Pt = [474, 422]
function Pier({ s }: { s: Season }) {
  const winter = s === 3
  const back = add(HALL, DIR, 10)
  const ridge = add(add(HALL, DIR, 5), [0, -19])
  const eave = [add(HALL, [-3, -11.4]), add(HALL, [81, -11.4])]
  return (
    <g>
      {/* Reflexo na água, estacas e tabuado. */}
      <path d="M466 427h96l6 9h-94Z" fill="#0E2A30" opacity={0.36} />
      <path d={Array.from({ length: 13 }, (_, i) => `M${468 + i * 7.6} 425v6`).join('')} stroke="#2E2A26" strokeWidth={1.1} />
      <path d="M464 421.6h97v4h-97Z" fill={winter ? '#E8ECF2' : '#A8977A'} />
      <path d="M464 425.6h97" stroke="#3A322A" strokeWidth={1.2} />
      <path d={poly([HALL, back, add(back, [0, -12]), ridge, add(HALL, [0, -12])])} fill="#F3E9D2" />
      <path d={quad(HALL, H, 0, 78, 0, 12)} fill="#C9BEA8" />
      <path d={Array.from({ length: 8 }, (_, i) => arch(HALL, H, 6 + i * 9.4, 5.6, 0, 6.6)).join('')} fill="#2E3540" />
      <path d={quad(HALL, H, 0, 78, 9.6, 12)} fill="#1E2430" opacity={0.3} />
      {/* Telhado: a água da frente, mais escura no beiral, e a luz na cumeeira e na empena. */}
      <path d={poly([...eave, add(ridge, [79, 0]), add(ridge, [-1.5, 0])])} fill={winter ? SNOW : '#4E3A30'} />
      <path d={poly([...eave, add(eave[1], [-0.6, -2.2]), add(eave[0], [0.3, -2.2])])} fill={winter ? SNOW_SHADE : '#32241E'} />
      <path d={seg(add(ridge, [-1.5, 0]), add(ridge, [79, 0]))} stroke={winter ? '#FFFFFF' : '#8A6A54'} strokeWidth={0.9} />
      <path d={seg(eave[0], add(ridge, [-1.5, 0]))} stroke={winter ? '#FFFFFF' : '#6E5444'} strokeWidth={0.8} />
      <path d="M557 425V391" stroke="#ECECEC" strokeWidth={0.9} />
      <path d="M557 391h8v5.6h-8Z" fill="#D52B1E" />
      <path d="M561 392.2v3.2M559.4 393.8h3.2" stroke="#FFFFFF" strokeWidth={1} />
    </g>
  )
}

/*
 * Barcos do porto (x, y da linha d'água, meio comprimento, altura do mastro): os do fundo do braço d'água e os do
 * pontão ao abrigo do trapiche. Casco claro com o costado na sombra, a capa de lona e, nos veleiros, o mastro; no
 * inverno ficam poucos, cobertos de neve.
 */
const PONTOON: Pt[] = [[521, 446], [584, 435]]
const BOATS = [
  [448, 408, 4.6, 0], [457, 413, 5.2, 13], [533, 441, 5.4, 15], [546, 438.6, 4.8, 0], [559, 436.4, 5.6, 16], [572, 434, 5, 12],
  [538, 450, 5.2, 0], [552, 447.6, 5.8, 14], [566, 445, 5, 0], [580, 442.6, 5.4, 13],
]
const COVERS = ['#2A4A8A', '#3A6A5A', '#8A2A2A', '#D8D2C2']

function Boats({ s }: { s: Season }) {
  const winter = s === 3
  return (
    <g>
      <path d={seg(PONTOON[0], PONTOON[1])} stroke="#0E2A30" strokeWidth={3.4} opacity={0.4} transform="translate(1 2)" />
      <path d={seg(PONTOON[0], PONTOON[1])} stroke={winter ? '#EEF2F6' : '#B8A88A'} strokeWidth={2.2} />
      {BOATS.map(([x, y, l, mast], i) => (!winter || i % 3 === 0) && (
        <g key={x}>
          <path d={blob([x + 1, y + 1.5], l * 1.2, 1.3, 8220 + i, 0.1)} fill="#0E2A30" opacity={0.4} />
          <path d={`M${num(x - l)} ${num(y - 1.6)}h${num(2.3 * l)}l-0.5 1.9q${num(-l)} 1 ${num(0.4 - 2 * l)} -0.2Z`} fill="#F4F3EE" />
          <path d={`M${num(x - l + 0.5)} ${num(y + 0.3)}q${num(l)} 1.2 ${num(2 * l - 0.6)} 0`} stroke="#9AA6B0" strokeWidth={0.8} fill="none" />
          <path d={`M${num(x - l * 0.5)} ${num(y - 1.6)}q${num(l * 0.5)} -2.2 ${num(l * 1.1)} 0Z`} fill={winter ? SNOW : COVERS[i % 4]} />
          {mast > 0 && !winter && <path d={`M${num(x)} ${num(y - 2)}v${num(-mast)}`} stroke="#E4E4E0" strokeWidth={0.55} />}
        </g>
      ))}
    </g>
  )
}

/* -------------------------------------------------------------- Vila -------------------------------------------------------------- */

export function Village({ s }: { s: Season }) {
  const winter = s === 3
  const yard = ([c, r, t]: [Pt, number, number], i: number) => <Crown key={i} c={c} r={r} seed={8300 + i * 23 + r} s={s} tint={t} />
  return (
    <g>
      <Lawn s={s} />
      <Road s={s} />
      <Line s={s} />
      {PARKED.map((car) => <Car key={`${car.q} ${car.side}`} {...car} s={s} />)}

      {/* Estação e cais: as árvores dos quintais por trás e entre as casas. */}
      {YARD_BACK.map(yard)}
      {QUAY.slice(5).sort((h0, h1) => h0.p[1] - h1.p[1]).map((h) => <HouseBox key={h.p[0]} house={h} s={s} />)}
      {/* Rua de trás, na frente das casas do fundo, e a travessa que sobe do cais até ela. */}
      <path d="M160 384L410 370L410 375L160 389ZM364 399L375 398L389 372L381 372Z" fill={winter ? '#DDE3EC' : '#B4AC9A'} />
      {YARD.map(yard)}
      <Station s={s} />
      <path d="M186 405L366 392.4L368 399L188 412Z" fill={winter ? '#E6EAF0' : '#C4BBA8'} />
      {QUAY.slice(0, 5).reverse().map((h) => <HouseBox key={h.p[0]} house={h} s={s} />)}
      {/* O cais na frente dos hotéis fica claro ao sol (por baixo, para receber a sombra das casas); por cima, a sombra dos toldos e os lampiões. */}
      <path d="M190 406L362 394L362.6 395.4L190.6 407.4Z" fill="#2A2E3A" opacity={0.2} />
      {[[228, 407], [298, 402], [356, 398]].map(([x, y]) => <Lamp key={x} p={[x, y]} k={0.5} />)}
    </g>
  )
}

/* ------------------------------------------------------------- Copas ------------------------------------------------------------- */

// Contorno de folhagem em gomos: n arcos estufados em volta de uma elipse.
const cloud = ([cx, cy]: Pt, rx: number, ry: number, seed: number, n = 7) => {
  const pts = Array.from({ length: n }, (_, i): Pt => {
    const a = ((i + noise(seed + i) * 0.5) / n) * Math.PI * 2
    const k = 0.84 + noise(seed + i * 3 + 1) * 0.24
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]
  })
  return `M${pt(pts[0])}${pts.map((p, i) => {
    const q = pts[(i + 1) % n]
    return `Q${pt([(p[0] + q[0]) * 0.68 - cx * 0.36, (p[1] + q[1]) * 0.68 - cy * 0.36])} ${pt(q)}`
  }).join('')}Z`
}
// Galhada nua: cada galho se abre em dois mais curtos; os traços saem separados por nível, do mais fino (0) ao mais grosso.
function boughs(p: Pt, len: number, a: number, level: number, seed: number, out: string[]) {
  const bend = (noise(seed) - 0.5) * 0.5
  const end: Pt = [p[0] + Math.cos(a + bend) * len, p[1] + Math.sin(a + bend) * len]
  out[level] += `M${pt(p)}Q${pt([p[0] + Math.cos(a) * len * 0.5, p[1] + Math.sin(a) * len * 0.5])} ${pt(end)}`
  if (level === 0) return
  const spread = 0.3 + noise(seed + 1) * 0.3
  boughs(end, len * 0.68, a + bend - spread, level - 1, seed * 3 + 1, out)
  boughs(end, len * 0.62, a + bend + spread, level - 1, seed * 3 + 2, out)
}
/*
 * Folhagem de uma copa por estação: o corpo, a luz e a sombra funda. No outono vai do verde-escuro que ainda não virou
 * ao ocre, ao cobre e ao oliva; a última de cada estação é a copa clara (tint 1).
 */
type Leaf = [string, string, string]
const LEAF: Leaf[][] = [
  [['#4F8C3A', '#93C452', '#1F4A2A'], ['#437E38', '#82B44E', '#1A4026'], ['#69A242', '#B2D668', '#26522C']],
  [['#2F6B34', '#6FA84A', '#123220'], ['#27603A', '#5E9A4C', '#0F2C20'], ['#3F7C38', '#86B852', '#163A22']],
  [['#3C5C2E', '#7F9642', '#15301C'], ['#9C7A24', '#D8B440', '#3E3214'], ['#7C4420', '#B46C2C', '#2E1810'], ['#5A6E2C', '#A6A83E', '#1F3018'], ['#8B9A2D', '#D2CB4C', '#323F19']],
]
const BLOSSOM: Leaf = ['#EBCFDB', '#FFFFFF', '#9A7488']

/*
 * Copa de folhosa (faia, tília, bordo, nogueira, frutíferas, plátano podado). A folhagem é um volume só, de gomos que
 * se sobrepõem de cima para baixo: cada gomo tem a sombra que joga no de trás, o corpo (mais claro nos que olham para o
 * sol, em cima e à esquerda; fundo nos de baixo e da direita) e a mancha de luz no alto. O tronco aparece curto por
 * baixo e a sombra da copa cai inteira no chão, para a direita. tint 1 é a copa clara (bordo, tília nova), tint 2 o
 * plátano podado, cor de cobre no outono; na primavera as frutíferas (blossom) florescem; no inverno fica a galhada
 * fina com a neve nos galhos grossos.
 */
export function Crown({ c, r, seed, s, tint = 0, trunk = 1, blossom = false }: { c: Pt; r: number; seed: number; s: Season; tint?: number; trunk?: number; blossom?: boolean }) {
  const winter = s === 3
  const R = r * (0.8 + noise(seed + 6) * 0.4)
  const [rx, ry] = [R * (0.92 + noise(seed + 3) * 0.24), R * (0.84 + noise(seed + 7) * 0.2)]
  const [x, foot] = [c[0], c[1] + r * 1.1]
  const y = foot - R * (1.1 + noise(seed + 4) * 0.2)
  const tw = R * 0.09 * trunk
  const fork = y + R * 0.4
  // A copa pende para um lado do tronco.
  const cx = x + (noise(seed + 12) - 0.5) * R * 0.3
  const wood = (
    <g>
      <path d={`M${num(x - tw * 1.5)} ${num(foot)}L${num(x + R * 0.9)} ${num(foot + R * 0.08)}v${num(tw * 1.4)}L${num(x - tw * 1.5)} ${num(foot + tw * 1.6)}Z${blob([x + R * 1.5, foot + R * 0.16], R * 1.25, R * 0.3, seed + 8, 0.25, 5)}`} fill={winter ? '#6A84B0' : '#0C2016'} opacity={winter ? 0.3 : 0.36} />
      <path d={`M${num(x - tw * 1.7)} ${num(foot)}Q${num(x - tw)} ${num(foot - R * 0.2)} ${num(x - tw * 0.7)} ${num(fork)}L${num(x + tw * 0.7)} ${num(fork)}Q${num(x + tw)} ${num(foot - R * 0.2)} ${num(x + tw * 1.8)} ${num(foot)}Z`} fill={winter ? '#4E423A' : '#3A2E26'} />
      <path d={`M${num(x - tw * 1.1)} ${num(foot - tw)}Q${num(x - tw * 0.6)} ${num(foot - R * 0.2)} ${num(x - tw * 0.36)} ${num(fork)}`} stroke="#8A7458" strokeWidth={tw * 0.5} fill="none" opacity={0.8} />
    </g>
  )
  if (winter) {
    const levels = R > 30 ? 4 : R > 9 ? 3 : 2
    const out = Array.from({ length: levels + 1 }, () => '')
    ;[-1.05, -0.55, -0.1, 0.35, 0.85].forEach((da, i) => boughs([x, fork + R * (0.1 - Math.abs(da) * 0.2)], R * 0.37 * (rx / ry) ** Math.abs(da), -Math.PI / 2 + da * 0.95, levels, seed + i * 7, out))
    const width = (level: number) => Math.max(0.45, (R * 0.055 * (level + 0.4)) / (levels + 0.4))
    return (
      <g>
        {wood}
        {/* A ramagem miúda, que de longe é uma névoa parda mais fechada no miolo. */}
        <path d={cloud([x, y - R * 0.05], rx * 1.02, ry * 0.98, seed, 9) + cloud([x + R * 0.08, y + R * 0.1], rx * 0.66, ry * 0.6, seed + 1, 8)} fill="#4E4440" opacity={0.13} />
        {out.map((d, level) => <path key={level} d={d} stroke={level < 2 ? '#5E524C' : '#3A302C'} strokeWidth={width(level)} fill="none" strokeLinecap="round" opacity={level ? 1 : 0.75} />)}
        {out.slice(-2).map((d, i) => <path key={`s${i}`} d={d} stroke={SNOW} strokeWidth={width(levels - 1 + i) * 0.55} fill="none" strokeLinecap="round" transform={`translate(${num(-width(levels) * 0.2)} ${num(-width(levels - 1 + i) * 0.45)})`} />)}
        <path d={blob([x, foot], tw * 4.4, tw * 1.1, seed + 2, 0.3)} fill={SNOW} />
      </g>
    )
  }
  const set = LEAF[s]
  const pick = tint === 2 ? (s === 2 ? 2 : 1) : tint ? set.length - 1 : Math.floor(noise(seed + 9) * (set.length - 1))
  const [body, lit, dark] = blossom && s === 0 ? BLOSSOM : set[pick]
  // No outono a árvore não vira toda de uma vez: um gomo em três fica na cor de outra.
  const other = s === 2 ? set[(pick + 1 + Math.floor(noise(seed + 10) * 3)) % set.length] : set[pick]
  const n = R > 16 ? 13 : R > 8 ? 9 : 5
  // Gomos: o do miolo, os de dentro e os da volta (que saem mais ou menos, para a silhueta não ficar redonda), de cima
  // para baixo; light diz o quanto cada um olha para o sol.
  const lobes = [{ p: [cx, y] as Pt, k: 0.6 }, ...Array.from({ length: n }, (_, i) => {
    const a = ((i + noise(seed + i * 5) * 0.7) / n) * Math.PI * 4
    const d = i % 3 ? 0.5 + noise(seed + i * 5 + 1) * 0.26 : 0.3
    return { p: [cx + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d * 0.94] as Pt, k: (i % 3 ? 0.3 : 0.4) + noise(seed + i * 5 + 2) * 0.14 }
  })].map((l, i) => ({ ...l, i, tone: !blossom && noise(seed + i * 11) < 0.34 ? other : [body, lit], light: -((l.p[0] - cx) / rx + ((l.p[1] - y) / ry) * 1.2) })).sort((a, b) => a.p[1] - b.p[1])
  const puff = (l: (typeof lobes)[number], dx: number, dy: number, k: number) => cloud([l.p[0] + dx * l.k * R, l.p[1] + dy * l.k * R], l.k * R * k * 1.08, l.k * R * k * 0.94, seed + l.i * 13, 7)
  return (
    <g>
      {wood}
      {s === 2 && <path d={blob([x + R * 0.2, foot + R * 0.05], rx * 1.2, R * 0.16, seed + 70, 0.4)} fill={body} opacity={0.3} />}
      <path d={lobes.map((l) => puff(l, 0.1, 0.14, 1.06)).join('')} fill={dark} />
      {lobes.map((l) => (
        <g key={l.i}>
          <path d={puff(l, 0.06, 0.1, 1)} fill={dark} opacity={0.5} />
          <path d={puff(l, 0, 0, 0.94)} fill={mix(l.tone[0], l.light < 0 ? dark : l.tone[1], Math.min(0.7, Math.abs(l.light) * (l.light < 0 ? 0.9 : 0.3)))} />
          {l.light > -0.2 && <path d={puff(l, -0.2, -0.26, 0.6)} fill={l.tone[1]} opacity={0.25 + Math.max(0, l.light) * 0.6} />}
        </g>
      ))}
      <path d={lobes.filter((l) => l.light > 0.2).map((l) => blob([l.p[0] - l.k * R * 0.34, l.p[1] - l.k * R * 0.42], l.k * R * 0.26, l.k * R * 0.15, seed + l.i, 0.3, -20)).join('')} fill={mix(lit, '#FFFFFF', 0.3)} opacity={0.7} />
    </g>
  )
}

/*
 * Abeto: camadas de ramos que caem dos lados do tronco, com a borda de baixo recortada nos raminhos pendentes; a metade
 * da esquerda (do lado do sol) acesa e a da direita escura; nos grandes, as agulhas em traços na borda e as pinhas
 * penduradas perto do topo. No inverno a neve pousa por cima de cada camada.
 */
function branch(x: number, top: number, w: number, drop: number, k: number, n: number, seed: number) {
  const tip: Pt = [x + k * w, top + drop]
  const pts = Array.from({ length: n }, (_, j): Pt => {
    const t = (j + 1) / n
    return [x + k * w * (1 - t), top + drop * (0.8 - 0.3 * t) + noise(seed + j) * drop * 0.12]
  })
  const scallops = pts.map((p, j) => {
    const prev = j ? pts[j - 1] : tip
    return `Q${pt([(prev[0] + p[0]) / 2, Math.max(prev[1], p[1]) + drop * 0.24])} ${pt(p)}`
  }).join('')
  return `M${num(x)} ${num(top)}Q${num(x + k * w * 0.55)} ${num(top + drop * 0.2)} ${pt(tip)}${scallops}Z`
}

export function Spruce({ c, h, seed, s }: { c: Pt; h: number; seed: number; s: Season }) {
  const [x, y] = c
  const count = h > 150 ? 14 : h > 60 ? 10 : 7
  const tiers = Array.from({ length: count }, (_, i) => {
    const t = i / count
    return { top: y - h + t * h * 0.9, w: h * (0.06 + t * 0.32) * (0.9 + noise(seed + i) * 0.2), drop: h * (0.1 + t * 0.06) }
  })
  const n = h > 150 ? 6 : 4
  const half = (k: number) => tiers.map((r, i) => branch(x, r.top, r.w, r.drop, k, n, seed + i * 9 + (k > 0 ? 100 : 0))).join('')
  const big = h > 120
  // Raminhos pendentes: traços curtos que caem da borda de baixo de cada camada.
  const twigs = big ? tiers.flatMap((r, i) => Array.from({ length: 10 }, (_, j) => {
    const t = (j + 0.5) / 10
    const side = j % 2 ? 1 : -1
    const px = x + side * r.w * t
    const py = r.top + r.drop * (0.82 - 0.3 * (1 - t))
    return `M${num(px)} ${num(py)}l${num(side * 0.6)} ${num(h * 0.012 + noise(seed + i * 13 + j) * h * 0.012)}`
  })).join('') : ''
  // Barba-de-velho: o líquen claro que pende dos ramos dos abetos grandes no ar úmido do lago.
  const lichen = big ? tiers.slice(3).filter((_, i) => i % 2 === 0).flatMap((r, i) => [0.45, 0.7].map((t, j) => {
    const [px, py] = [x - r.w * t, r.top + r.drop * (0.9 - 0.3 * t)]
    const l = h * (0.02 + noise(seed + i * 5 + j + 70) * 0.025)
    return `M${num(px)} ${num(py)}l${num(-l * 0.1)} ${num(l * 0.35)}l${num(l * 0.15)} ${num(l * 0.3)}l${num(-l * 0.1)} ${num(l * 0.35)}`
  })).join('') : ''
  // Ponto na borda de cima de uma camada, a fração t do tronco até a ponta (a mesma curva de branch).
  const edge = (r: (typeof tiers)[number], k: number, t: number): Pt => [x + k * r.w * (1.1 * t * (1 - t) + t * t), r.top + r.drop * (0.4 * t * (1 - t) + t * t)]
  // Sombra que cada camada joga na de baixo, logo abaixo da borda dela.
  const shadows = big ? tiers.slice(1).map((r, i) => blob([x + r.w * 0.08, r.top + r.drop * 0.3], r.w * 0.6, r.drop * 0.13, seed + i + 200, 0.3)).join('') : ''
  // Agulhas: tracinhos em leque ao longo da borda de cada camada, apontando para fora e para baixo.
  const needles = (k: number) => big ? tiers.flatMap((r, i) => Array.from({ length: 14 }, (_, j) => {
    const [px, py] = edge(r, k, 0.2 + (j / 14) * 0.8)
    const a = (k > 0 ? 0.5 : Math.PI - 0.5) + (noise(seed + i * 17 + j + (k > 0 ? 300 : 0)) - 0.5) * 1.2
    return `M${num(px)} ${num(py)}l${num(Math.cos(a) * h * 0.014)} ${num(Math.sin(a) * h * 0.014)}`
  })).join('') : ''
  // Pinhas penduradas perto das pontas das camadas de cima, onde o abeto as dá.
  const coneAt = big ? tiers.slice(1, 5).flatMap((r, i) => [-0.75, 0.8].map((t, j): Pt => {
    const [px, py] = edge(r, Math.sign(t), Math.abs(t))
    return [px - Math.sign(t) * r.w * 0.06 * j, py + r.drop * 0.12 + noise(seed + i * 3 + j + 400) * r.drop * 0.1]
  })) : []
  // Neve em bolos nas pontas e ao longo da borda de cada camada.
  const clumps = tiers.flatMap((r, i) => [-0.95, -0.6, 0.85].map((t, j) => blob(edge(r, Math.sign(t), Math.abs(t)), h * 0.007 + r.w * 0.025, h * 0.004 + r.drop * 0.03, seed + i * 7 + j + 500, 0.4))).join('')
  const snow = tiers.map((r, i) => {
    const [l, rr] = [r.w * (0.75 + noise(seed + i + 40) * 0.2), r.w * (0.6 + noise(seed + i + 41) * 0.2)]
    return `M${num(x - l)} ${num(r.top + r.drop * 0.78)}Q${num(x - l * 0.5)} ${num(r.top + r.drop * 0.18)} ${num(x)} ${num(r.top - h * 0.005)}Q${num(x + rr * 0.5)} ${num(r.top + r.drop * 0.22)} ${num(x + rr)} ${num(r.top + r.drop * 0.72)}Q${num(x)} ${num(r.top + r.drop * 0.32)} ${num(x - l)} ${num(r.top + r.drop * 0.78)}Z`
  }).join('')
  return (
    <g>
      <path d={`M${num(x - h * 0.025)} ${num(y)}L${num(x - h * 0.008)} ${num(y - h * 0.9)}L${num(x + h * 0.008)} ${num(y - h * 0.9)}L${num(x + h * 0.025)} ${num(y)}Z`} fill="#3A2E26" />
      <path d={half(1)} fill={PALETTE.forestDark[s]} />
      <path d={half(-1)} fill={PALETTE.forest[s]} />
      {shadows && <path d={shadows} fill={shade(PALETTE.forestDark[s], 0.7)} opacity={0.45} />}
      {big && <path d={needles(-1)} stroke={shade(PALETTE.forest[s], 1.25)} strokeWidth={Math.max(0.5, h * 0.0035)} strokeLinecap="round" />}
      {big && <path d={needles(1)} stroke={shade(PALETTE.forestDark[s], 1.3)} strokeWidth={Math.max(0.5, h * 0.0035)} strokeLinecap="round" opacity={0.8} />}
      {twigs && <path d={twigs} stroke={shade(PALETTE.forestDark[s], 0.8)} strokeWidth={Math.max(0.6, h * 0.004)} strokeLinecap="round" />}
      {lichen && <path d={lichen} stroke="#9AA88A" strokeWidth={Math.max(0.5, h * 0.0025)} fill="none" opacity={0.6} />}
      {coneAt.length > 0 && <path d={coneAt.map((p, i) => blob(p, h * 0.0045, h * 0.012, seed + i + 450, 0.15)).join('')} fill="#6A4028" />}
      {coneAt.length > 0 && <path d={coneAt.map((p) => `M${num(p[0] - h * 0.002)} ${num(p[1] - h * 0.008)}v${num(h * 0.014)}`).join('')} stroke="#A06A3A" strokeWidth={Math.max(0.4, h * 0.002)} />}
      {coneAt.length > 0 && <path d={coneAt.map((p) => `M${num(p[0] - h * 0.0045)} ${num(p[1] - h * 0.004)}h${num(h * 0.009)}M${num(p[0] - h * 0.0045)} ${num(p[1] + h * 0.002)}h${num(h * 0.009)}`).join('')} stroke="#4A2C1A" strokeWidth={Math.max(0.3, h * 0.0012)} />}
      {s === 3 && <path d={snow} fill={SNOW} opacity={0.9} />}
      {s === 3 && <path d={clumps} fill={SNOW} />}
      {s === 3 && coneAt.length > 0 && <path d={coneAt.map((p, i) => blob([p[0], p[1] - h * 0.016], h * 0.007, h * 0.004, seed + i + 470, 0.2)).join('')} fill={SNOW} />}
      {s === 3 && <path d={`M${num(x - h * 0.16)} ${num(y)}q${num(h * 0.16)} ${num(-h * 0.03)} ${num(h * 0.32)} 0Z`} fill={SNOW} />}
    </g>
  )
}

/* ------------------------------------------------------------- Bosque ------------------------------------------------------------- */

// Mata do delta, por trás do porto (centro da copa, raio, tom): os pés ficam na margem de lá do braço d'água.
const HARBOUR_WOOD: [Pt, number, number][] = [[[566, 358], 13, 0], [[540, 356], 15, 1], [[506, 358], 16, 0], [[474, 362], 19, 0], [[446, 369], 21, 1], [[418, 385], 17, 0], [[394, 388], 12, 0]]
/*
 * Maciços do parque da orla (q, lado, raio da copa em metros, tom; raio negativo é abeto): poucas árvores grandes,
 * juntas, com as copas uma na frente da outra, e gramado aberto entre um maciço e o outro.
 */
const PARK = [
  [700, 13, 5.6, 0], [668, 20, 6.4, 1], [640, 12, -5, 0], [618, 18, 5.4, 0],
  [480, 15, 6, 0], [452, 24, 6.8, 1], [425, 13, -5.6, 0], [400, 21, 5.8, 0], [372, 13, 5, 0],
  [228, 25, -5.4, 0], [215, 16, 6, 0], [182, 24, 5.4, 1], [150, 14, 6.6, 0],
].map(([q, side, r, tint], i) => ({ p: track(q, side), r: r * MPX * scale(q), tint, i })).sort((a, b) => a.p[1] - b.p[1])
// Fileira de plátanos podados do calçadão, um a cada 9 m, do porto para cá, e os lampiões entre eles.
const PLANES = Array.from({ length: 15 }, (_, i) => shore(track(740 - i * 46)[1], 10))
const LAMPS_Y = [478, 532, 590, 644]

/*
 * Lampião do calçadão: coluna de ferro fundido com a base larga, o braço curvo e a lanterna de quatro vidros.
 * Banco: pés de ferro e três ripas.
 */
function Lamp({ p: [x, y], k }: { p: Pt; k: number }) {
  return (
    <g>
      <path d={`M${num(x - 1.2 * k)} ${num(y)}h${num(2.4 * k)}l${num(-0.6 * k)} ${num(-1.6 * k)}h${num(-1.2 * k)}Z`} fill="#2A2E32" />
      <path d={`M${num(x)} ${num(y - 1.6 * k)}V${num(y - 16 * k)}`} stroke="#2A2E32" strokeWidth={Math.max(0.5, 0.7 * k)} />
      <path d={`M${num(x - 1.1 * k)} ${num(y - 16 * k)}h${num(2.2 * k)}l${num(-0.3 * k)} ${num(-2.6 * k)}h${num(-1.6 * k)}Z`} fill="#F4ECD0" stroke="#2A2E32" strokeWidth={Math.max(0.3, 0.3 * k)} />
      <path d={`M${num(x - 1.4 * k)} ${num(y - 18.6 * k)}h${num(2.8 * k)}l${num(-1.4 * k)} ${num(-1.2 * k)}Z`} fill="#2A2E32" />
    </g>
  )
}
function Bench({ p: [x, y], k, s }: { p: Pt; k: number; s: Season }) {
  return (
    <g>
      <path d={`M${num(x)} ${num(y)}v${num(-2.4 * k)}M${num(x + 6 * k)} ${num(y)}v${num(-2.4 * k)}M${num(x + 0.4 * k)} ${num(y - 2.4 * k)}l${num(-0.6 * k)} ${num(-2.6 * k)}M${num(x + 6.4 * k)} ${num(y - 2.4 * k)}l${num(-0.6 * k)} ${num(-2.6 * k)}`} stroke="#2A2E32" strokeWidth={Math.max(0.4, 0.5 * k)} />
      <path d={`M${num(x - 0.4 * k)} ${num(y - 2.4 * k)}h${num(7 * k)}M${num(x - 0.6 * k)} ${num(y - 3.8 * k)}h${num(7 * k)}M${num(x - 0.8 * k)} ${num(y - 4.8 * k)}h${num(7 * k)}`} stroke={s === 3 ? SNOW : '#8A5A34'} strokeWidth={Math.max(0.6, 0.8 * k)} />
    </g>
  )
}

// Trapiche de banho saindo do calçadão: as tábuas sobre as estacas e a escada de inox na ponta; no inverno, a neve nas tábuas.
function Jetty({ s }: { s: Season }) {
  const winter = s === 3
  const [a, b]: Pt[] = [[786, 616], [834, 604]]
  const deck = poly([a, b, add(b, [1.4, 3]), add(a, [1.4, 3])])
  return (
    <g>
      <path d={Array.from({ length: 6 }, (_, i) => {
        const p = lerp(a, b, i / 5)
        return `M${pt(add(p, [0.4, 3]))}v5M${pt(add(p, [1.2, 3]))}v4`
      }).join('')} stroke="#4A3E34" strokeWidth={0.8} />
      <path d={deck} fill={winter ? SNOW : '#A08868'} />
      <path d={Array.from({ length: 20 }, (_, i) => {
        const p = lerp(a, b, (i + 0.5) / 20)
        return seg(p, add(p, [1.4, 3]))
      }).join('')} stroke="#7A6448" strokeWidth={0.25} opacity={winter ? 0.3 : 0.8} />
      <path d={seg(add(a, [1.4, 3]), add(b, [1.4, 3]))} stroke="#5A4A38" strokeWidth={0.6} />
      {/* Escada da ponta e o reflexo das estacas na água. */}
      <path d={`M${pt(add(b, [-0.6, 0]))}q0.4 -2 1.2 -2.2v7M${pt(add(b, [1.4, 1]))}q0.4 -2 1.2 -2.2v7`} stroke="#C8CCD0" strokeWidth={0.4} fill="none" />
      <path d={[5, 7, 9].map((v) => `M${pt(add(b, [0.6, v]))}h2`).join('')} stroke="#C8CCD0" strokeWidth={0.3} />
      <path d={Array.from({ length: 6 }, (_, i) => `M${pt(add(lerp(a, b, i / 5), [0.4, 9]))}v4`).join('')} stroke="#2A3A3A" strokeWidth={0.8} opacity={0.25} />
    </g>
  )
}

export function Grove({ s }: { s: Season }) {
  return (
    <g>
      <Spruce c={[430, 404]} h={46} seed={8500} s={s} />
      {HARBOUR_WOOD.map(([c, r, t], i) => <Crown key={i} c={c} r={r} seed={8600 + i * 17} s={s} tint={t} />)}
      <Boats s={s} />
      <Pier s={s} />
      {PARK.map(({ p, r, tint, i }) => r < 0
        ? <Spruce key={i} c={p} h={-r * 3.4} seed={8640 + i * 7} s={s} />
        : <Crown key={i} c={[p[0], p[1] - r * 1.1]} r={r} seed={8660 + i * 19} s={s} tint={tint} trunk={1.2} />)}
      <Jetty s={s} />
      {PLANES.map(([x, y], i) => <Crown key={`p${i}`} c={[x, y - 2.6 * MPX * depth(y)]} r={2.4 * MPX * depth(y)} seed={8700 + i * 17} s={s} tint={i % 4 === 1 ? 0 : 2} trunk={1.5} />)}
      {LAMPS_Y.map((y) => <Lamp key={y} p={shore(y, 5.4)} k={1.5 * depth(y)} />)}
      <Bench p={shore(662, 4.6)} k={1.3} s={s} />
      {/* Um só vulto sentado no banco de perto, olhando o lago. */}
      {s !== 3 && (
        <g className="place-day" transform="translate(-30 -1.6)">
          <path d="M849 663.6v-5.4q0 -2 2 -2h1.6q1.8 0 1.8 2v5.4Z" fill="#2A4A6A" />
          <circle cx="852" cy="654" r="1.7" fill="#E0B898" />
          <path d="M850.6 652.8q1.4 -1.8 3 0" stroke="#5A3A24" strokeWidth={0.9} fill="none" />
        </g>
      )}
    </g>
  )
}
