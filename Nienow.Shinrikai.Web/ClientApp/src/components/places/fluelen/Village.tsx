import { blob, noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { add, band, dot, lerp, mix, poly, seg } from './draw'
import { HouseBox, type House } from './Houses'
import { Lawn } from './Lawn'
import { MPX, PALETTE, ROAD, scale, SNOW, SNOW_SHADE, track, TRACK_NEAR, type Season } from './layout'

/**
 * Margem de cá, atrás do trem: o prado (Lawn.tsx) com as sebes, as fileiras de frutíferas e a nogueira solta; a estrada
 * da beira do lago, com o asfalto mais claro para o fundo, a calçada e os taludes; a linha do Gotthard com o lastro, os
 * dormentes, os trilhos e a catenária (os postes ficam do lado do lago); a estação de Flüelen na ponta da linha; a fila
 * de hotéis do cais, com as árvores entre as casas; a estação de barcos com o pavilhão de madeira e a marina. Grove,
 * numa camada acima do vapor, é o bosque do cais, que esconde o vapor quando ele encosta, e as árvores do calçadão.
 *
 * As copas, os abetos, as moitas e as sebes daqui servem também ao primeiro plano (Front.tsx e Farm.tsx). O sol vem da
 * esquerda: cada árvore tem o lado aceso, o lado na sombra e a sombra no chão, para a direita.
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
// Dois carros parados no acostamento perto da vila.
const CARS: [number, string][] = [[872, '#C9CBD0'], [948, '#3A4A66']]
function Car({ q, color, s }: { q: number; color: string; s: Season }) {
  const [x, y] = track(q, ROAD[0] - 2.6)
  const k = scale(q) * 1.1
  const body = `M${num(x)} ${num(y - 1 * k)}h${num(11 * k)}v${num(-3.4 * k)}l${num(-2 * k)} ${num(-0.6 * k)}l${num(-1.6 * k)} ${num(-2.4 * k)}h${num(-4.8 * k)}l${num(-1.8 * k)} ${num(2.4 * k)}l${num(-0.8 * k)} ${num(0.6 * k)}Z`
  return (
    <g>
      <path d={blob([x + 7 * k, y + 0.2 * k], 7.4 * k, 1.5 * k, q, 0.15)} fill="#10181C" opacity={0.28} />
      <path d={body} fill={color} />
      <path d={`M${num(x + 2.6 * k)} ${num(y - 4.6 * k)}l${num(1.5 * k)} ${num(-2 * k)}h${num(2 * k)}v${num(2 * k)}ZM${num(x + 6.6 * k)} ${num(y - 4.6 * k)}v${num(-2 * k)}h${num(1.6 * k)}l${num(1.3 * k)} ${num(2 * k)}Z`} fill="#46546A" />
      <path d={`M${num(x + 0.6 * k)} ${num(y - 4.3 * k)}h${num(10 * k)}`} stroke={shade(color, 1.25)} strokeWidth={0.5 * k} />
      <path d={dot([x + 2.4 * k, y - 0.8 * k], 1.1 * k) + dot([x + 8.6 * k, y - 0.8 * k], 1.1 * k)} fill="#1E1E22" />
      {s === 3 && <path d={`M${num(x + 1.8 * k)} ${num(y - 6.8 * k)}h${num(6.6 * k)}v${num(0.9 * k)}h${num(-6.6 * k)}Z`} fill={SNOW} />}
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
      {CARS.map(([q, color]) => <Car key={q} q={q} color={color} s={s} />)}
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
      <path d={scrub(0, 0, 0.86)} fill={winter ? SNOW : s === 2 ? '#9C8A3C' : mix(PALETTE.forest[s], PALETTE.beech[s], 0.5)} />
      {!winter && <path d={scrub(-0.3, -0.34, 0.5)} fill={s === 2 ? '#CDB14E' : PALETTE.beechLit[s]} opacity={0.9} />}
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
const YARD_BACK: [Pt, number, number][] = [[[196, 350], 11, 0], [[240, 350], 9, 1], [[298, 344], 14, 0], [[334, 350], 8, 0], [[372, 350], 12, 1], [[412, 356], 9, 0], [[156, 360], 12, 0]]
const YARD: [Pt, number, number][] = [[[232, 374], 9, 0], [[294, 370], 11, 1], [[330, 370], 7, 0], [[404, 366], 10, 0]]
/*
 * Estação de barcos (Schiffstation): o pavilhão de madeira no pontão, com as arcadas, o quadro dos horários, o lambrequim
 * recortado e o pináculo; o passadiço de tábuas desde o calçadão; as estacas e defensas; a boia salva-vidas; e o mastro
 * com a bandeira suíça e a de Uri.
 */
function Pier({ s }: { s: Season }) {
  const winter = s === 3
  const roof = winter ? SNOW : '#6A4632'
  const planks = Array.from({ length: 16 }, (_, k) => {
    const a = lerp([420, 427], [520, 407], k / 15)
    return seg(a, add(a, [1.4, -5.6]))
  }).join('')
  return (
    <g>
      {/* Passadiço. */}
      <path d="M420 424L470 412L520 404L522 410L472 418L422 430Z" fill={winter ? '#E8ECF0' : '#9A8A72'} />
      <path d={planks} stroke="#6A5A46" strokeWidth={0.3} opacity={winter ? 0.3 : 0.8} />
      <path d="M420 424L470 412L520 404M422 430L472 418L522 410" stroke="#4A4036" strokeWidth={0.7} fill="none" />
      <path d="M420 424L420 420M440 419.4V415.4M460 414.6V410.6M480 410.4V406.4M500 407.2V403.2M520 404V400" stroke="#E8E6E0" strokeWidth={0.4} />
      <path d="M420 420L470 408.4L520 400" stroke="#E8E6E0" strokeWidth={0.4} fill="none" />
      {/* Pontão e pavilhão. */}
      <path d="M492 408h44v6h-44Z" fill="#4E4640" />
      <path d="M492 408h44" stroke="#8A8278" strokeWidth={0.6} />
      <path d="M498 408v-12h32v12Z" fill="#EDE4D0" />
      <path d="M498 408v-12h32v12Z" fill="none" stroke="#7A5A3A" strokeWidth={0.4} />
      {[0, 1, 2, 3].map((k) => <path key={k} d={`M${500 + k * 7.6} 408v-7a2.6 2.6 0 0 1 5.2 0v7Z`} fill="#3E4652" opacity={0.85} />)}
      <path d="M500.6 401h4.2M508.2 401h4.2M515.8 401h4.2M523.4 401h4.2" stroke="#F4ECDA" strokeWidth={0.3} />
      <path d="M494 396l4 -6h32l4 6Z" fill={roof} />
      <path d="M494 396h40" stroke={winter ? SNOW_SHADE : '#4A2C1A'} strokeWidth={0.8} />
      <path d={Array.from({ length: 13 }, (_, k) => `M${495 + k * 3} 396q1.5 1.4 3 0`).join('')} stroke="#F4ECDA" strokeWidth={0.5} fill="none" />
      <path d="M514 390v-4M512.6 387.2l1.4 -2l1.4 2" stroke="#C8A24A" strokeWidth={0.6} fill="none" />
      {/* Quadro dos horários e a placa da estação. */}
      <path d="M498.6 393.4h10v2h-10Z" fill="#1E3A6A" />
      <text x="503.6" y="395" fontSize="1.4" fill="#FFFFFF" textAnchor="middle" fontFamily="Arial, sans-serif">FLÜELEN</text>
      <path d="M531 406h3v-4h-3Z" fill="#F4F4F0" stroke="#3A3A3A" strokeWidth={0.2} />
      {/* Estacas, defensas de borracha e a boia salva-vidas. */}
      <path d="M494 414v7M500 414v7M506 414v7M512 414v7M518 414v7M524 414v7M530 414v7M535 414v7" stroke="#3E362E" strokeWidth={1} />
      <path d="M494 414h42" stroke="#2A241E" strokeWidth={1.2} />
      <path d="M497 410v3M509 410v3M521 410v3M533 410v3" stroke="#1A1A1A" strokeWidth={1.4} />
      <circle cx="527" cy="404" r="1.4" fill="none" stroke="#E84A1E" strokeWidth={0.8} />
      <path d="M526 403l2 2M528 403l-2 2" stroke="#FFFFFF" strokeWidth={0.5} />
      {/* Cabeços de amarração. */}
      <path d="M496.4 407.6h1.4v-1.4h-1.4ZM532 407.6h1.4v-1.4h-1.4Z" fill="#2A2A2A" />
      {/* Mastro das bandeiras. */}
      <path d="M538 414V380" stroke="#E8E8E8" strokeWidth={0.8} />
      <path d="M538 380h7v4.6h-7Z" fill="#D52B1E" />
      <path d="M540.8 381v2.6M539.5 382.3h2.6" stroke="#FFFFFF" strokeWidth={0.8} />
      <path d="M538 386h5.4v3.6h-5.4Z" fill="#F2C81E" />
      <path d="M540 387.4a0.8 0.8 0 1 0 1.6 0a0.8 0.8 0 1 0 -1.6 0Z" fill="#1A1A1A" />
      {/* Molhe de pedras do porto, com o farolete verde da entrada na ponta. */}
      <path d={blob([552, 418], 14, 2.4, 8900, 0.25, -12)} fill={winter ? '#DCE2EA' : '#8A867E'} />
      <path d={Array.from({ length: 9 }, (_, k) => blob([541 + k * 3, 419 - k * 0.6], 1.4, 0.9, 8910 + k, 0.3)).join('')} fill={winter ? SNOW : '#A8A49A'} />
      <path d="M564 415v-9" stroke="#F4F4F0" strokeWidth={1.4} />
      <path d="M564 409v-1.6" stroke="#2E8A4A" strokeWidth={1.4} />
      <path d="M562.8 406h2.4l-1.2 -1.2Z" fill="#2E8A4A" />
      {/* Barco de pesca encostado no pontão: o casco verde, a cabine branca e as redes enroladas na popa. */}
      <path d="M494 420q-4 0 -5 -3h18l-1 3Z" fill="#2E5A4A" />
      <path d="M489 417h18" stroke="#E8E4DA" strokeWidth={0.5} />
      <path d={winter ? 'M496 417v-3.6h5v3.6Z' : 'M497 417v-3.6h4.6v3.6Z'} fill={winter ? SNOW : '#F2EEE4'} />
      <path d="M498 415.8h1.2v-1.4h-1.2ZM500 415.8h1.2v-1.4h-1.2Z" fill="#3E4A58" />
      <path d="M502.4 416.6q1.4 -1.6 2.8 0" fill={s === 2 ? '#C8642A' : '#D8823A'} />
      <path d="M499.4 413.4v-5" stroke="#C8C8C8" strokeWidth={0.35} />
      {/* Reflexo do pontão e das estacas na água parada do porto. */}
      <path d="M494 421h42v3h-42Z" fill="#2A3A3A" opacity={0.25} />
    </g>
  )
}

/*
 * Marina: o pontão com os dedos de atracação e os barcos em fila no braço d'água do porto, os veleiros com o mastro e a
 * capa da vela, as lanchas com a capota; no inverno ficam só os que passam o ano na água, cobertos de lona.
 */
const BERTHS = Array.from({ length: 14 }, (_, i) => ({
  c: [444 + i * 4.8, 424 - i * 1.1] as Pt,
  l: 2.6 + noise(i + 8000) * 1.6,
  hull: ['#F4F4F0', '#2A4A7A', '#F4F4F0', '#C83A2A', '#F4F4F0', '#E8E2D0', '#1E5A4A'][i % 7],
  sail: noise(i + 8010) < 0.55,
  cover: ['#2A4A8A', '#3A6A5A', '#8A2A2A', '#D8D2C2'][i % 4],
}))
// Boias de amarração e de balizamento, vermelhas e brancas, ao largo do porto.
const BUOYS: [Pt, string][] = [[[560, 398], '#E8381E'], [[582, 404], '#FFFFFF'], [[604, 396], '#E8381E'], [[548, 410], '#F2C81E'], [[624, 402], '#FFFFFF']]

function Marina({ s }: { s: Season }) {
  const winter = s === 3
  const boats = BERTHS.filter((_, i) => !winter || i % 3 === 0)
  return (
    <g>
      <path d="M440 428L512 412" stroke="#8A7A66" strokeWidth={1.6} />
      <path d={BERTHS.map(({ c }) => seg(add(c, [-1, 3]), add(c, [-2.6, 6.4]))).join('')} stroke="#8A7A66" strokeWidth={0.8} />
      {boats.map(({ c, l, hull, sail, cover }, i) => (
        <g key={i}>
          <path d={blob(add(c, [0, 1.6]), l * 1.1, 0.9, 8220 + i, 0.1)} fill="#1A2A2A" opacity={0.25} />
          <path d={`M${num(c[0] - l)} ${num(c[1])}q${num(l)} ${num(1.6)} ${num(2 * l)} ${num(-0.4)}l${num(0.4)} ${num(-1.2)}h${num(-2.4 * l)}Z`} fill={hull} />
          {winter ? (
            <path d={`M${num(c[0] - l * 0.9)} ${num(c[1] - 1.2)}q${num(l * 0.9)} ${num(-2.4)} ${num(l * 1.8)} 0Z`} fill={SNOW} />
          ) : sail ? (
            <g>
              <path d={`M${num(c[0])} ${num(c[1] - 1.2)}v${num(-9 - l)}`} stroke="#D8D8D8" strokeWidth={0.35} />
              <path d={`M${num(c[0])} ${num(c[1] - 2)}h${num(l * 1.3)}`} stroke={cover} strokeWidth={0.9} strokeLinecap="round" />
            </g>
          ) : (
            <path d={`M${num(c[0] - l * 0.4)} ${num(c[1] - 1.2)}q${num(l * 0.4)} ${num(-1.6)} ${num(l * 0.9)} 0Z`} fill={cover} />
          )}
        </g>
      ))}
      {/* Defensas brancas penduradas no costado dos barcos que estão na água. */}
      <path d={boats.map(({ c, l }) => dot([c[0] - l * 0.4, c[1] + 0.2], 0.35) + dot([c[0] + l * 0.4, c[1] + 0.1], 0.35)).join('')} fill="#F4F4F0" />
      {BUOYS.map(([c, color], i) => (
        <g key={i}>
          <path d={dot(c, 0.9)} fill={color} />
          <path d={`M${num(c[0] - 1.6)} ${num(c[1] + 1)}h3.2`} stroke="#FFFFFF" strokeWidth={0.4} opacity={0.5} />
        </g>
      ))}
    </g>
  )
}

/* ------------------------------------------------------------- Prado ------------------------------------------------------------- */

// Sebes que fecham os talhões do prado da orla (q, lado de uma ponta e da outra; o vão é a porteira).
const HEDGES: [number, number, number][] = [[640, 41, 57], [640, 9, 35], [400, 9, 48]]
// Fileiras de macieiras e pereiras de tronco alto no talhão ceifado, paralelas à linha, do fundo para cá.
const FRUIT: [number, number][] = [374, 316, 258, 200].flatMap((q): [number, number][] => [[q + 16, 30], [q, 15]])
// Nogueira solta no capim alto.
const WALNUT: [number, number] = [520, 31]

export function Village({ s }: { s: Season }) {
  const winter = s === 3
  const walnut = track(...WALNUT)
  const yard = ([c, r, t]: [Pt, number, number], i: number) => <Crown key={i} c={c} r={r} seed={8300 + i * 23 + r} s={s} tint={t} />
  return (
    <g>
      <Lawn s={s} />
      <Road s={s} />
      <Line s={s} />

      {HEDGES.slice(0, 2).map(([q, a, b], i) => <Hedge key={i} a={track(q, a)} b={track(q, b)} h={9} seed={8760 + i * 40} s={s} />)}
      <Crown c={[walnut[0], walnut[1] - 22]} r={20} seed={8790} s={s} trunk={1.3} />
      <Hedge a={track(HEDGES[2][0], HEDGES[2][1])} b={track(HEDGES[2][0], HEDGES[2][2])} h={10} seed={8840} s={s} />
      {FRUIT.map(([q, side], i) => {
        const [x, y] = track(q, side)
        const r = (12 + noise(i + 8800) * 4) * scale(q)
        return <Crown key={q + side} c={[x, y - r * 1.1]} r={r} seed={8801 + i * 13} s={s} blossom trunk={1.3} />
      })}

      {/* Estação, cais e porto: as árvores dos quintais por trás e entre as casas. */}
      {YARD_BACK.map(yard)}
      {QUAY.slice(5).sort((h0, h1) => h0.p[1] - h1.p[1]).map((h) => <HouseBox key={h.p[0]} house={h} s={s} />)}
      {/* Rua de trás, na frente das casas do fundo, e a travessa que sobe do cais até ela. */}
      <path d="M160 384L410 370L410 375L160 389ZM364 399L375 398L389 372L381 372Z" fill={winter ? '#DDE3EC' : '#C6BCA6'} />
      {YARD.map(yard)}
      <Station s={s} />
      <path d="M186 405L366 392.4L368 399L188 412Z" fill={winter ? '#E6EAF0' : '#CFC6B4'} />
      {QUAY.slice(0, 5).reverse().map((h) => <HouseBox key={h.p[0]} house={h} s={s} />)}
      {/* O cais na frente dos hotéis fica claro ao sol (por baixo, para receber a sombra das casas); por cima, a sombra dos toldos e os lampiões. */}
      <path d="M190 406L362 394L362.6 395.4L190.6 407.4Z" fill="#2A2E3A" opacity={0.2} />
      {[[228, 407], [298, 402], [356, 398]].map(([x, y]) => <Lamp key={x} p={[x, y]} k={0.5} />)}
      <Marina s={s} />
      <Pier s={s} />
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
// Ponto dentro de uma copa: ângulo entre a0 e a1 (em voltas, 0 para a direita, 0,75 para cima), mais perto do meio.
const within = ([x, y]: Pt, rx: number, ry: number, seed: number, a0 = 0, a1 = 1): Pt => {
  const a = (a0 + noise(seed) * (a1 - a0)) * Math.PI * 2
  const d = Math.sqrt(noise(seed + 1)) * 0.82
  return [x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d]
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
// Cores de outono, por árvore, da que domina à que só salpica: o ouro que ainda guarda verde, o cobre, o bordo
// vermelho, a que mal começou a virar, a cor de vinho e o castanho da faia.
const AUTUMN = [
  ['#D2A032', '#E4BC44', '#A2A03C', '#C2762C'],
  ['#C2702A', '#B24A2A', '#D8A02C', '#8A8C3A'],
  ['#AC402C', '#8C2E34', '#C86A2C', '#D49C30'],
  ['#8A963A', '#B0AA3E', '#D2A032', '#6C863A'],
  ['#8C2E34', '#A6482C', '#70282E', '#C47A2E'],
  ['#9C6030', '#B87C32', '#82502C', '#A4A03C'],
]

/*
 * Copa de folhosa (faia, tília, bordo, nogueira, frutíferas). O tronco se abre na forquilha em pernadas de comprimentos
 * desiguais e cada uma carrega um maço de folhagem com um maço menor por cima: a silhueta sai torta, com reentrâncias
 * por onde se veem os galhos, e muda de tamanho e de proporção com a semente. A folhagem é pintada em massas: a
 * silhueta escura, os maços cada um num tom, a sombra nos da direita e de baixo, a luz nos de cima e da esquerda, os
 * vincos e os brilhos. tint 1 é a copa mais clara (bordo, lariço do jardim). Na primavera as frutíferas (blossom)
 * florescem e dão fruta no verão; no outono cada árvore tem a sua paleta, perde parte dos maços e deixa as folhas no
 * chão; no inverno fica a galhada fina com a neve nos galhos grossos.
 */
export function Crown({ c, r, seed, s, tint = 0, trunk = 1, blossom = false }: { c: Pt; r: number; seed: number; s: Season; tint?: number; trunk?: number; blossom?: boolean }) {
  const winter = s === 3
  const R = r * (0.7 + noise(seed + 6) * 0.6)
  const [rx, ry] = [R * (0.82 + noise(seed + 3) * 0.34), R * (0.8 + noise(seed + 7) * 0.28)]
  const [x, foot] = [c[0], c[1] + r * 1.1]
  const y = foot - R * (1.3 + noise(seed + 4) * 0.3)
  const tw = R * 0.09 * trunk
  const fork = y + R * 0.55
  // A copa pende para um lado do tronco.
  const cx = x + (noise(seed + 12) - 0.5) * R * 0.5
  const wood = (
    <g>
      {/* Sombra comprida no chão: a do tronco e, na ponta, a da copa. */}
      <path d={`M${num(x - tw * 1.5)} ${num(foot)}L${num(x + R * 0.98)} ${num(foot + R * 0.1)}v${num(tw * 1.3)}L${num(x - tw * 1.5)} ${num(foot + tw * 1.5)}Z${blob([x + R * 1.9, foot + R * 0.2], R * 0.95, R * 0.2, seed + 8, 0.25, 5)}`} fill={winter ? '#6A84B0' : '#10281C'} opacity={winter ? 0.36 : 0.24} />
      <path d={`M${num(x - tw * 1.7)} ${num(foot)}Q${num(x - tw)} ${num(foot - R * 0.2)} ${num(x - tw * 0.7)} ${num(fork)}L${num(x + tw * 0.7)} ${num(fork)}Q${num(x + tw)} ${num(foot - R * 0.2)} ${num(x + tw * 1.8)} ${num(foot)}Z`} fill={winter ? '#4E423A' : '#4A3C30'} />
      <path d={`M${num(x - tw * 1.1)} ${num(foot - tw)}Q${num(x - tw * 0.6)} ${num(foot - R * 0.2)} ${num(x - tw * 0.36)} ${num(fork)}`} stroke="#8A7458" strokeWidth={tw * 0.5} fill="none" opacity={0.8} />
    </g>
  )
  if (winter) {
    const levels = R > 30 ? 4 : R > 9 ? 3 : 2
    const out = Array.from({ length: levels + 1 }, () => '')
    ;[-1.05, -0.55, -0.1, 0.35, 0.85].forEach((da, i) => boughs([x, fork + R * (0.1 - Math.abs(da) * 0.2)], R * 0.37 * (rx / ry) ** Math.abs(da), -Math.PI / 2 + da * 0.95, levels, seed + i * 7, out))
    const width = (level: number) => Math.max(0.3, (R * 0.055 * (level + 0.4)) / (levels + 0.4))
    return (
      <g>
        {wood}
        <path d={cloud([x, y - R * 0.05], rx * 1.02, ry * 0.98, seed, 9)} fill="#8E8078" opacity={0.09} />
        {out.map((d, level) => <path key={level} d={d} stroke={level < 2 ? '#7E7068' : '#54463E'} strokeWidth={width(level)} fill="none" strokeLinecap="round" opacity={level ? 1 : 0.75} />)}
        {out.slice(-2).map((d, i) => <path key={`s${i}`} d={d} stroke={SNOW} strokeWidth={width(levels - 1 + i) * 0.55} fill="none" strokeLinecap="round" transform={`translate(${num(-width(levels) * 0.2)} ${num(-width(levels - 1 + i) * 0.45)})`} />)}
        <path d={blob([x, foot], tw * 4.4, tw * 1.1, seed + 2, 0.3)} fill={SNOW} />
      </g>
    )
  }
  const base = tint ? PALETTE.larch[s] : PALETTE.beech[s]
  const hue = noise(seed + 5)
  const green = mix(base, hue < 0.5 ? '#2E6A3C' : '#C2CC52', Math.abs(hue - 0.5) * 0.44)
  const flower = blossom && s === 0
  const tones = flower
    ? ['#F0DAE2', '#F8ECF0', '#E6C8D4', '#FFFFFF']
    : s === 2 ? AUTUMN[tint ? 0 : Math.floor(noise(seed + 9) * AUTUMN.length)] : [green, shade(green, 0.88), mix(green, '#C6CC56', 0.24), shade(green, 0.78)]
  const lit = flower ? '#FFFFFF' : s === 2 ? '#FFE08A' : mix(green, tint ? shade(base, 1.2) : PALETTE.beechLit[s], 0.75)
  const dark = mix(shade(tones[0], flower ? 0.7 : 0.5), '#1E2E3A', 0.2)
  const n = R > 14 ? 5 : R > 7 ? 4 : 3
  const limbs = Array.from({ length: n }, (_, i): Pt => {
    const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * 2.7 + (noise(seed + i * 5) - 0.5) * 0.5
    const len = 0.3 + noise(seed + i * 5 + 1) * 0.62
    return [cx + Math.cos(a) * rx * len, fork - R * 0.16 + Math.sin(a) * ry * len * 1.15]
  })
  // Maços: o do miolo, o da ponta de cada pernada e um menor por cima (que no outono já pode ter caído); light diz o
  // quanto cada um olha para o sol (em cima, à esquerda) e tone, a cor da paleta que ele pega.
  const lobes = [
    { p: [cx, fork - R * 0.6] as Pt, k: 0.5 },
    ...limbs.map((p, i) => ({ p, k: 0.28 + noise(seed + i * 5 + 2) * 0.34 })),
    ...limbs.map(([px, py], i) => ({ p: [px + (noise(seed + i * 5 + 3) - 0.5) * R * 0.5, py - R * (0.14 + noise(seed + i * 5 + 4) * 0.3)] as Pt, k: 0.24 + noise(seed + i * 5 + 6) * 0.16 }))
      .filter((_, i) => s !== 2 || noise(seed + i * 5 + 8) > 0.36),
  ].map((l, i) => ({ ...l, i, light: -((l.p[0] - cx) / rx + ((l.p[1] - y) / ry) * 1.3), tone: Math.floor(noise(seed + i * 11 + 9) ** 1.6 * 4) }))
  const mass = (dx: number, dy: number, k: number, pick: (l: (typeof lobes)[number]) => boolean = () => true) =>
    lobes.filter(pick).map((l) => cloud([l.p[0] + dx * R, l.p[1] + dy * R], l.k * R * k * 1.06, l.k * R * k * 0.92, seed + l.i * 13, l.i ? 6 : 8)).join('')
  // Ponto dentro de um dos maços (a copa tem vãos: nada pode cair fora da folhagem).
  const spot = (i: number, k: number, a0 = 0, a1 = 1) => within(lobes[i % lobes.length].p, lobes[i % lobes.length].k * R * 0.86, lobes[i % lobes.length].k * R * 0.76, seed + k + i * 3, a0, a1)
  const specks = (n: number, k: number, a0: number, a1: number, size: number) =>
    Array.from({ length: n }, (_, i) => blob(spot(i, k, a0, a1), size * (0.7 + noise(seed + k + i) * 0.6), size * 0.6, seed + i, 0.3, -30 + noise(seed + i + k) * 60)).join('')
  const count = (per: number, max: number) => Math.round(Math.min(max, R * per))
  return (
    <g>
      {wood}
      <path d={limbs.map((p) => `M${num(x)} ${num(fork + R * 0.06)}Q${num(x + (p[0] - x) * 0.25)} ${num(p[1] + (fork - p[1]) * 0.35)} ${pt(p)}`).join('')} stroke="#4A3C30" strokeWidth={Math.max(0.5, tw * 0.9)} fill="none" strokeLinecap="round" />
      <path d={mass(0.05, 0.07, 1.07)} fill={dark} />
      {tones.map((tone, j) => <path key={tone + j} d={mass(-0.01, -0.02, 0.95, (l) => l.tone === j)} fill={tone} />)}
      <path d={mass(0.06, 0.1, 0.7, (l) => l.light < -0.1)} fill={dark} opacity={flower ? 0.2 : 0.4} />
      <path d={mass(-0.07, -0.09, 0.56, (l) => l.light > 0)} fill={lit} opacity={s === 2 ? 0.3 : 0.7} />
      {/* Tufos de folhas dos outros tons por cima dos maços, para a copa não sair em bolas lisas. */}
      {[1, 2, 3].map((j) => <path key={j} d={specks(count(0.9, 46), 340 + j * 40, 0, 1, Math.max(0.7, R * 0.1))} fill={tones[j]} opacity={0.9} />)}
      {/* Vincos de sombra entre as folhas, embaixo; brilhos soltos em cima. */}
      <path d={Array.from({ length: count(0.6, 36) }, (_, i) => {
        const [px, py] = spot(i, 200, 0, 0.5)
        const w = R * (0.07 + noise(seed + 210 + i) * 0.08)
        return `M${num(px - w)} ${num(py)}q${num(w)} ${num(w * 0.9)} ${num(2 * w)} ${num(-w * 0.1)}`
      }).join('')} stroke={dark} strokeWidth={Math.max(0.4, R * 0.028)} fill="none" strokeLinecap="round" opacity={0.42} />
      <path d={specks(count(0.6, 44), 300, 0.45, 0.85, Math.max(0.6, R * 0.07))} fill={s === 2 ? '#FFE9A2' : flower ? '#FFFFFF' : shade(lit, 1.14)} opacity={s === 2 ? 0.6 : 0.85} />
      {flower && <path d={specks(count(0.5, 20), 400, 0, 1, Math.max(0.5, R * 0.06))} fill="#8FBA5A" opacity={0.7} />}
      {!blossom && s === 0 && <path d={specks(count(0.3, 14), 500, 0.3, 1, Math.max(0.5, R * 0.05))} fill="#F4F8D8" opacity={0.7} />}
      {blossom && s > 0 && <path d={Array.from({ length: count(0.7, 16) }, (_, i) => dot(spot(i, 600), Math.max(0.5, R * 0.06))).join('')} fill={s === 1 ? '#C8402E' : '#E0B23A'} />}
      {/* Folhas caídas em volta do pé no outono. */}
      {s === 2 && [0, 1].map((j) => <path key={j} d={Array.from({ length: count(0.5, 30) }, (_, i) => blob([x + (noise(seed + 700 + j * 90 + i * 2) - 0.36) * rx * 3, foot + (noise(seed + 701 + j * 90 + i * 2) - 0.35) * R * 0.4], Math.max(0.6, R * 0.05), Math.max(0.3, R * 0.025), seed + i, 0.3)).join('')} fill={tones[j]} opacity={0.85} />)}
    </g>
  )
}

/*
 * Sebe viva entre dois pontos do chão (espinheiro, aveleira e abrunheiro misturados): uma massa só, baixa, de topo
 * desencontrado, com um arbusto que passa dos outros aqui e ali; a sombra cai no chão para a direita e o capim fica
 * por ceifar ao pé dela. Florida de branco na primavera, manchada de ferrugem e ocre no outono e, no inverno, a ramagem
 * castanha debaixo da neve.
 */
const HEDGE = ['#6FA548', '#3F7A36', '#8A8438', '#74665E']

export function Hedge({ a, b, h, seed, s }: { a: Pt; b: Pt; h: number; seed: number; s: Season }) {
  const winter = s === 3
  const n = Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / (h * 0.5)))
  const tops = Array.from({ length: n + 1 }, (_, i): Pt => {
    const [x, y] = lerp(a, b, i / n)
    return [x + (noise(seed + i + 50) - 0.5) * h * 0.24, y - (i % n ? h * (0.44 + noise(seed + i) * 0.3 + (noise(seed + i + 90) > 0.86 ? 0.42 : 0)) : h * 0.24)]
  })
  const crest = tops.slice(1).map((p, i) => `Q${pt([(tops[i][0] + p[0]) / 2, Math.min(tops[i][1], p[1]) - h * 0.13])} ${pt(p)}`).join('')
  // Corpo da sebe acima de base (a faixa de baixo fica com a massa escura).
  const body = (base: number) => `M${num(a[0])} ${num(a[1] - base)}L${pt(tops[0])}${crest}L${num(b[0])} ${num(b[1] - base)}Z`
  // Manchas dentro da folhagem, entre o topo (0) e o chão (1).
  const patches = (pick: (i: number) => boolean, at: number, k: number) => tops.map(([x, y], i): [Pt, number] => [[x + (noise(seed + i * 3 + 20) - 0.5) * h * 0.5, y + (lerp(a, b, i / n)[1] - y) * (at + noise(seed + i * 3 + 21) * 0.2)], i])
    .filter(([, i]) => i % n && pick(i)).map(([p, i]) => blob(p, h * k * (0.8 + noise(seed + i + 70) * 0.6), h * k * 0.5, seed + i * 7, 0.35)).join('')
  const cast: Pt = [h * 0.8, h * 0.2]
  return (
    <g>
      <path d={`M${pt(a)}L${tops.map((p) => pt(add(p, [h * 0.8, (lerp(a, b, 0.5)[1] - p[1]) * 0.9 + h * 0.2]))).join('L')}L${pt(add(b, cast))}L${pt(b)}Z`} fill={winter ? '#6A84B0' : '#10281C'} opacity={winter ? 0.36 : 0.24} />
      {!winter && <path d={Array.from({ length: n * 3 }, (_, i) => {
        const [x, y] = lerp(a, b, (i + noise(seed + i + 300)) / (n * 3))
        const l = h * (0.2 + noise(seed + i + 310) * 0.24)
        return `M${num(x)} ${num(y + h * 0.14)}l${num((noise(seed + i + 320) - 0.5) * l)} ${num(-l)}M${num(x - h * 0.5)} ${num(y - h * 0.04)}l${num((noise(seed + i + 330) - 0.7) * l)} ${num(-l * 0.8)}`
      }).join('')} stroke={shade(HEDGE[s], s === 2 ? 0.9 : 0.72)} strokeWidth={Math.max(0.5, h * 0.06)} fill="none" strokeLinecap="round" />}
      <path d={body(0)} fill={winter ? '#665A54' : shade(HEDGE[s], 0.54)} opacity={winter ? 0.6 : 1} />
      {winter ? (
        <g fill="none" strokeLinecap="round">
          <path d={Array.from({ length: n * 3 }, (_, i) => {
            const [x, y] = lerp(a, b, i / (n * 3))
            return `M${num(x)} ${num(y)}q${num((noise(seed + i * 5) - 0.5) * h * 0.4)} ${num(-h * 0.3)} ${num((noise(seed + i * 5 + 9) - 0.5) * h * 0.5)} ${num(-h * (0.4 + noise(seed + i * 5 + 4) * 0.3))}`
          }).join('')} stroke={HEDGE[3]} strokeWidth={Math.max(0.4, h * 0.05)} />
          <path d={`M${pt(tops[0])}${crest}`} stroke={SNOW_SHADE} strokeWidth={h * 0.3} transform={`translate(${num(h * 0.04)} ${num(h * 0.1)})`} />
          <path d={`M${pt(tops[0])}${crest}`} stroke={SNOW} strokeWidth={h * 0.26} />
        </g>
      ) : (
        <g>
          <path d={body(h * 0.22)} fill={HEDGE[s]} />
          <path d={patches((i) => i % 3 === 1, 0.5, 0.3)} fill={shade(HEDGE[s], 0.72)} />
          {s === 2 && <path d={patches((i) => i % 4 === 0, 0.34, 0.34)} fill="#B05A2C" />}
          {s === 2 && <path d={patches((i) => i % 5 === 2, 0.3, 0.28)} fill="#CFA136" />}
          <path d={patches((i) => noise(seed + i + 30) > 0.3, 0.16, 0.26)} fill={s === 2 ? '#C9B052' : shade(HEDGE[s], 1.3)} opacity={0.9} />
          {s === 0 && <path d={tops.flatMap(([x, y], i) => [0, 1, 2].map((j) => dot([x + (noise(seed + i * 9 + j) - 0.5) * h * 0.6, y + noise(seed + i * 9 + j + 4) * h * 0.3], Math.max(0.5, h * 0.06)))).join('')} fill="#FFFFFF" />}
        </g>
      )}
    </g>
  )
}

// Tufos de folhagem das moitas: espalhados numa elipse em volta de c, os de cima primeiro.
type Tuft = { p: Pt; r: number; k: number }
function tufts([x, y]: Pt, r: number, seed: number, flat = 0.8): Tuft[] {
  const n = Math.max(9, Math.min(30, Math.round(r * 0.5)))
  return Array.from({ length: n }, (_, i) => {
    const a = noise(seed + i * 3) * Math.PI * 2
    const d = Math.sqrt(noise(seed + i * 3 + 1)) * 0.78
    const p: Pt = [x + Math.cos(a) * r * d, y + Math.sin(a) * r * d * flat - r * 0.1]
    return { p, r: r * (0.24 + noise(seed + i * 3 + 2) * 0.14), k: i }
  }).sort((a, b) => a.p[1] - b.p[1])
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

/*
 * Moitas do pé do quadro, em três espécies: a aveleira, redonda, com os amentilhos amarelos pendentes no fim do
 * inverno; a roseira-brava, de varas em arco, com as flores rosadas no começo do verão e os frutos vermelhos do outono
 * ao inverno; o espinheiro, com as flores brancas em maio e as bagas vermelho-escuras no outono. No inverno, só as
 * varas, com a neve por cima.
 */
export type BushKind = 0 | 1 | 2 | 3
const BUSH_LEAF: string[][] = [
  ['#7AB04A', '#4E8A3A', '#D8A838', '#8A7A6E'],
  ['#6A9A44', '#3E7A34', '#B8641E', '#7A5A4A'],
  ['#84B852', '#4A8236', '#A8401E', '#6A5A50'],
  ['#78AC4C', '#467E36', '#9A8A3A', '#7A6A5A'],
]

export function Bush({ c, r, kind, seed, s }: { c: Pt; r: number; kind: BushKind; seed: number; s: Season }) {
  const [x, y] = c
  const winter = s === 3
  const color = BUSH_LEAF[kind][s]
  const list = tufts([x, y - r * 0.1], r, seed, 0.62)
  const canes = Array.from({ length: kind === 1 ? 7 : 5 }, (_, i) => {
    const a = -Math.PI / 2 + (i / (kind === 1 ? 6 : 4) - 0.5) * (kind === 1 ? 2.6 : 1.8)
    const [ex, ey] = [x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 0.9]
    return `M${num(x + (i - 2) * r * 0.05)} ${num(y + r * 0.4)}Q${num(x + Math.cos(a) * r * 0.4)} ${num(y - r * (kind === 1 ? 0.9 : 0.4))} ${num(ex)} ${num(ey + (kind === 1 ? r * 0.3 : 0))}`
  }).join('')
  const marks = (n: number, k: number) => Array.from({ length: n }, (_, i): Pt => [x + (noise(seed + i * 2 + k) - 0.5) * r * 1.7, y - r * 0.2 + (noise(seed + i * 2 + k + 1) - 0.5) * r * 0.9])
  if (winter) {
    return (
      <g>
        <path d={canes} stroke="#5A4A40" strokeWidth={Math.max(0.6, r * 0.04)} fill="none" strokeLinecap="round" />
        {kind === 1 && <path d={marks(10, 3).map((p) => dot(p, 1.2)).join('')} fill="#B8281E" />}
        <path d={blob([x, y + r * 0.2], r * 1.1, r * 0.36, seed, 0.3)} fill={SNOW} />
        <path d={blob([x - r * 0.2, y - r * 0.1], r * 0.6, r * 0.18, seed + 1, 0.4)} fill={SNOW} opacity={0.9} />
        <path d={blob([x + r * 0.3, y + r * 0.35], r * 0.9, r * 0.2, seed + 2, 0.3)} fill={SNOW_SHADE} opacity={0.5} />
      </g>
    )
  }
  const lit = shade(color, 1.25)
  return (
    <g>
      <path d={list.map((t) => blob([t.p[0] + t.r * 0.2, t.p[1] + t.r * 0.22], t.r, t.r * 0.86, seed + t.k * 5, 0.35)).join('')} fill={shade(color, 0.62)} />
      {kind === 1 && <path d={canes} stroke="#5A3A2A" strokeWidth={Math.max(0.6, r * 0.035)} fill="none" strokeLinecap="round" />}
      <path d={list.map((t) => blob(t.p, t.r * 0.92, t.r * 0.78, seed + t.k * 5 + 1, 0.35)).join('')} fill={color} />
      <path d={list.filter((t) => t.p[1] < y).map((t) => blob([t.p[0] - t.r * 0.25, t.p[1] - t.r * 0.28], t.r * 0.5, t.r * 0.38, seed + t.k * 5 + 2, 0.3)).join('')} fill={lit} opacity={0.9} />
      <path d={list.flatMap((t) => [0, 1, 2].map((j) => {
        const a = -Math.PI / 2 + (noise(seed + t.k * 9 + j) - 0.5) * 2.6
        return `M${num(t.p[0] + Math.cos(a) * t.r * 0.9)} ${num(t.p[1] + Math.sin(a) * t.r * 0.75)}l${num(Math.cos(a) * 2)} ${num(Math.sin(a) * 2)}`
      })).join('')} stroke={lit} strokeWidth={1.1} strokeLinecap="round" />
      {/* Vãos escuros entre as folhas e os galhinhos que saem da base. */}
      <path d={list.filter((t) => t.k % 3 === 1).map((t) => blob([t.p[0] + t.r * 0.3, t.p[1] + t.r * 0.45], t.r * 0.28, t.r * 0.14, seed + t.k + 70, 0.4)).join('')} fill={shade(color, 0.4)} opacity={0.7} />
      <path d={[-0.5, -0.15, 0.2, 0.5].map((k) => `M${num(x + k * r * 0.3)} ${num(y + r * 0.45)}l${num(k * r * 0.25)} ${num(-r * 0.22)}`).join('')} stroke="#4A3A2A" strokeWidth={Math.max(0.5, r * 0.03)} />
      {kind === 0 && s === 0 && <path d={marks(12, 5).map(([mx, my]) => `M${num(mx)} ${num(my)}q0.6 2.4 -0.2 4.4`).join('')} stroke="#E8C83A" strokeWidth={1.2} strokeLinecap="round" fill="none" />}
      {kind === 1 && s === 1 && <path d={marks(12, 7).map((p) => dot(p, 1.6)).join('')} fill="#F2A8C0" />}
      {kind === 1 && s === 1 && <path d={marks(12, 7).map((p) => dot(p, 0.5)).join('')} fill="#F8E070" />}
      {kind === 1 && s === 2 && <path d={marks(12, 9).map(([mx, my]) => blob([mx, my], 1.1, 1.5, seed, 0.1)).join('')} fill="#C8281E" />}
      {kind === 2 && s === 0 && <path d={marks(18, 11).map((p) => dot(p, 1.4)).join('')} fill="#FFFFFF" opacity={0.95} />}
      {/* Sabugueiro: as umbelas chatas de florzinhas creme no fim da primavera, os cachos de bagas pretas no outono. */}
      {kind === 3 && s === 0 && <path d={marks(9, 15).map(([mx, my]) => blob([mx, my], 3.2, 1.2, seed + Math.round(mx), 0.3)).join('')} fill="#F4EED2" />}
      {kind === 3 && s === 0 && <path d={marks(9, 15).map(([mx, my]) => Array.from({ length: 6 }, (_, j) => dot([mx + (j - 2.5) * 1, my - 0.4 + (j % 2) * 0.6], 0.35)).join('')).join('')} fill="#E8DCA8" />}
      {kind === 3 && s === 2 && <path d={marks(8, 17).map(([mx, my]) => `M${num(mx)} ${num(my - 3)}l-2 3M${num(mx)} ${num(my - 3)}l2 3M${num(mx)} ${num(my - 3)}v3`).join('')} stroke="#8A2A4A" strokeWidth={0.4} />}
      {kind === 3 && s === 2 && <path d={marks(8, 17).map(([mx, my]) => Array.from({ length: 7 }, (_, j) => dot([mx + (j - 3) * 0.8, my + (j % 3) * 0.5], 0.5)).join('')).join('')} fill="#1E1428" />}
      {kind === 2 && s === 2 && <path d={marks(16, 13).map((p) => dot(p, 0.9)).join('')} fill="#8A1E1E" />}
    </g>
  )
}

/* ------------------------------------------------------------- Bosque ------------------------------------------------------------- */

// Bosque do cais e da orla (do lado do lago, atrás do trem): cobre o pontão quando o vapor encosta.
const QUAY_TREES: [Pt, number, number][] = [[[420, 392], 16, 0], [[446, 386], 20, 0], [[476, 380], 18, 1], [[506, 378], 15, 0], [[536, 384], 14, 0], [[556, 392], 12, 0], [[408, 402], 11, 0], [[390, 384], 13, 0]]
// Árvores soltas do calçadão, do fundo para cá: tílias e bordos de tamanhos diferentes; com true, o banco e o lampião.
const SHORE_TREES: [Pt, number, number, boolean][] = [[[612, 478], 15, 0, true], [[652, 508], 10, 1, false], [[686, 528], 18, 1, true], [[736, 566], 12, 0, false], [[770, 586], 22, 0, true], [[836, 632], 26, 0, true]]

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

/*
 * Salgueiro-chorão na beira do calçadão: o tronco torto, a cúpula da copa e os véus de varas finas que caem até quase o
 * chão, verde-amarelados na primavera, verdes no verão, amarelos no outono; no inverno, só as varas cor de palha.
 */
const WILLOW: Pt = [516, 452]
const WILLOW_INK = ['#8FB45A', '#5E9044', '#B89C44', null]
// Véus: o meio de cada um e o meio comprimento, mais curtos nas pontas da copa.
const VEILS = Array.from({ length: 11 }, (_, i): [Pt, number] => [[WILLOW[0] - 19 + i * 3.8 + (noise(i + 8960) - 0.5) * 2, WILLOW[1] - 13 + Math.abs(i - 5) * 0.8 + noise(i + 8961) * 3], 8 + noise(i + 8962) * 4 - Math.abs(i - 5) * 0.5])

function Willow({ s }: { s: Season }) {
  const [x, y] = WILLOW
  const ink = WILLOW_INK[s]
  const veils = (dx: number, dy: number, k: number) => VEILS.map(([[vx, vy], l], i) => blob([vx + dx, vy + dy], 3 * k, l * k, 8970 + i, 0.3)).join('')
  return (
    <g>
      <path d={blob([x + 12, y + 3], 22, 4, 8959, 0.2)} fill={ink ? '#10281C' : '#7088AC'} opacity={ink ? 0.24 : 0.3} />
      <path d={`M${x - 2} ${y + 2}q1 -8 -2 -14q3 -6 3 -12h2q0 6 2 10q-2 8 -1 16Z`} fill="#5A4A3A" />
      {ink ? (
        <g>
          <path d={cloud([x + 1, y - 22], 21, 10, 8958, 9) + veils(1, 1.2, 1.05)} fill={shade(ink, 0.6)} />
          <path d={cloud([x, y - 23], 19.5, 9, 8958, 9) + veils(0, 0, 0.9)} fill={ink} />
          <path d={cloud([x - 5, y - 26], 11, 4.6, 8957, 7) + VEILS.slice(0, 6).map(([[vx, vy], l], i) => blob([vx - 0.8, vy - l * 0.3], 1.4, l * 0.55, 8990 + i, 0.3)).join('')} fill={shade(ink, 1.25)} />
        </g>
      ) : (
        <g fill="none">
          <path d={VEILS.filter((_, i) => i % 2 === 0).map(([[vx, vy], l]) => `M${x} ${y - 20}Q${num((x + vx) / 2)} ${num(vy - l - 8)} ${num(vx)} ${num(vy - l)}`).join('')} stroke="#5A4A3A" strokeWidth={0.9} />
          <path d={VEILS.flatMap(([[vx, vy], l], i) => [-1.4, 0, 1.4].map((dx) => `M${num(vx + dx)} ${num(vy - l)}q${num((i - 5) * 0.2)} ${num(l)} ${num((i - 5) * 0.3 + dx * 0.3)} ${num(l * 1.9)}`)).join('')} stroke="#B89A5A" strokeWidth={0.5} strokeLinecap="round" />
          <path d={VEILS.filter((_, i) => i % 2 === 0).map(([[vx, vy], l]) => `M${num(vx - 1.6)} ${num(vy - l - 0.6)}h3.2`).join('')} stroke={SNOW} strokeWidth={0.9} strokeLinecap="round" />
        </g>
      )}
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
      <Spruce c={[440, 400]} h={44} seed={8500} s={s} />
      {QUAY_TREES.map(([c, r, t], i) => <Crown key={i} c={c} r={r} seed={8600 + i * 17} s={s} tint={t} />)}
      <Spruce c={[528, 404]} h={36} seed={8520} s={s} />
      <Willow s={s} />
      <Jetty s={s} />
      {SHORE_TREES.map(([c, r, t], i) => <Crown key={`s${i}`} c={c} r={r} seed={8700 + i * 17} s={s} tint={t} />)}
      {SHORE_TREES.filter(([, , , seat]) => seat).map(([[x, y], r], i) => (
        <g key={`b${i}`}>
          <Bench p={[x + r * 0.5, y + r * 1.14]} k={r / 20} s={s} />
          <Lamp p={[x - r * 0.9, y + r * 1.12]} k={r / 20} />
        </g>
      ))}
      {/* Um só vulto sentado no banco de perto, olhando o lago. */}
      {s !== 3 && (
        <g className="place-day">
          <path d="M849 663.6v-5.4q0 -2 2 -2h1.6q1.8 0 1.8 2v5.4Z" fill="#2A4A6A" />
          <circle cx="852" cy="654" r="1.7" fill="#E0B898" />
          <path d="M850.6 652.8q1.4 -1.8 3 0" stroke="#5A3A24" strokeWidth={0.9} fill="none" />
        </g>
      )}
    </g>
  )
}
