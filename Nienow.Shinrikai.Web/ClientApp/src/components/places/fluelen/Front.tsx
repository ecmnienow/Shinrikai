import { noise, num, pt, shade, useDef, type Pt } from '../../battle/art'
import { PALETTE, ROAD, scale, SNOW, SNOW_SHADE, track, TREE_ROW, type Season } from './layout'
import { add, arch, DIR, dot, H, lerp, on, poly, quad, seg } from './draw'
import { Farm } from './Farm'
import { Bank, Canopy, CanopyShade, Tuft } from './Flora'
import { Balcony, Birch, Firs, FrameShade, Sway } from './Frame'
import { HouseBox, type House } from './Houses'
import { Crown, Spruce } from './Village'

/**
 * Primeiro plano, na frente do trem: as casas da vila do lado de cá da linha, que escondem a ponta dela onde o trem
 * entra na estação; a igreja velha de São Jorge e São Nicolau, branca, com a torre de agulha de ardósia que é o marco
 * da vila, e o cemitério murado; a fileira de árvores entre a estrada e a linha e o muro de pedra; e a moldura de quem
 * olha (Frame.tsx e Flora.tsx): a bétula à esquerda, os abetos e o corrimão da sacada com a floreira à direita, as copas
 * escuras da encosta embaixo.
 */
const HOUSES: House[] = [
  { p: [0, 446], w: 46, d: 40, h: 48, roof: 10, wall: '#F2EEE4', rows: 5, shutters: '#2E5A34', flowers: true, shop: '#2E5A8A', bracket: true, dormers: 2 },
  { p: [52, 432], w: 30, d: 30, h: 30, roof: 10, wall: '#EAD8B8', rows: 3, kind: 'chalet' },
  { p: [86, 420], w: 24, d: 26, h: 22, roof: 9, wall: '#F0E6D4', shutters: '#7A2A22', dormers: 1, painted: '#6A7A9A' },
  { p: [40, 404], w: 22, d: 20, h: 18, roof: 8, wall: '#E6D2B0', kind: 'chalet', door: false },
  { p: [66, 396], w: 24, d: 22, h: 16, roof: 7, wall: '#EEE4D0', door: false },
  { p: [0, 398], w: 30, d: 24, h: 22, roof: 8, wall: '#E2D8C8', shutters: '#2E5A34', door: false, painted: '#B8643A' },
  { p: [96, 392], w: 16, d: 16, h: 12, roof: 6, wall: '#EDE0C8', door: false, chimney: false },
  { p: [0, 520], w: 40, d: 46, h: 40, roof: 14, wall: '#DCC2A0', rows: 3, tone: '#6A3A2A', kind: 'chalet' },
  { p: [60, 488], w: 34, d: 34, h: 30, roof: 12, wall: '#EFE8DA', rows: 3, shutters: '#2E5A34', flowers: true, dormers: 2 },
]

/*
 * Igreja velha. Nesta vista aparecem a frente de cada volume e o lado esquerdo, que foge para o fundo na direção da
 * linha (DIR) e pega o sol em cheio; a frente fica à meia-luz. A nave tem o oitão com o portal, o alpendre e o óculo, as
 * janelas altas em arco entre os contrafortes do lado e o telhado de ardósia. A torre quadrada, de cunhais de pedra,
 * tem as frestas, o relógio nas duas faces, o campanário de arcos com venezianas entre duas cornijas e a agulha de oito
 * faces com a bola dourada, a cruz e o galo.
 */
const NAVE = { p: [80, 438] as Pt, w: 38, d: 54, h: 26, roof: 18 }
const TOWER = { p: [124, 436] as Pt, w: 20, d: 12, h: 100, spire: 62 }
const SLATE = ['#3E444E', '#3C424C', '#40444C', '#566070']
const [SUNLIT, HALF, GLASS, QUOIN] = ['#FFFCF2', '#DEDDE2', '#364252', '#CFC6B4']

function Church({ s }: { s: Season }) {
  const def = useDef()
  const winter = s === 3
  const slate = SLATE[s]
  const { p: n, w: nw, d: nd, h: nh } = NAVE
  const [t0, t1, ridge] = [on(n, H, 0, nh), on(n, H, nw, nh), add(on(n, H, nw / 2, nh + NAVE.roof), DIR, -1.6)]
  const eave: Pt = [t0[0] - 1.8, t0[1] + 1.6]
  const far = (p: Pt) => add(p, DIR, nd + 2)
  const { p, w: tw, d: td, h: th } = TOWER
  // Topo da torre (A e B na frente, D e C atrás) e os oito cantos da base da agulha que se veem dele.
  const [a, b, d] = [on(p, H, 0, th), on(p, H, tw, th), on(p, DIR, td, th)]
  const c = add(b, DIR, td)
  const tip: Pt = [(d[0] + b[0]) / 2, (d[1] + b[1]) / 2 - TOWER.spire]
  const ring = [lerp(d, c, 0.28), lerp(d, a, 0.3), lerp(d, a, 0.72), lerp(a, b, 0.28), lerp(a, b, 0.72), lerp(b, c, 0.3)]
  const clock = on(p, H, tw / 2, 50)
  const sideClock = (r: number) => poly(Array.from({ length: 16 }, (_, k) => on(p, DIR, td / 2 + Math.cos((k / 16) * Math.PI * 2) * r * 0.66, 50 + Math.sin((k / 16) * Math.PI * 2) * r)))
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fl-church-face')} x1={p[0]} y1="0" x2={p[0] + tw} y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.35} />
          <stop offset="1" stopColor="#4A5068" stopOpacity={0.3} />
        </linearGradient>
        <linearGradient id={def.id('fl-church-foot')} x1="0" y1={p[1] - th} x2="0" y2={p[1]} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFE8B8" stopOpacity={0.22} />
          <stop offset="0.5" stopColor="#FFE8B8" stopOpacity={0} />
          <stop offset="1" stopColor="#3A4A5A" stopOpacity={0.22} />
        </linearGradient>
      </defs>
      {/* Sombras no chão: a da torre atravessa a estrada, a da nave cai no adro. */}
      <path d={poly([on(p, H, 0, 0), on(p, H, tw, 0), add(on(p, H, tw, 0), [64, -15]), add(on(p, H, 0, 0), [58, -22])])} fill="#14202E" opacity={0.2} />
      <path d={poly([n, on(n, H, nw, 0), add(on(n, H, nw, 0), [10, 5]), add(n, [4, 6])])} fill="#14202E" opacity={0.18} />

      {/* Nave: o lado ao sol com as janelas e os contrafortes, o telhado e o oitão. */}
      <path d={quad(n, DIR, 0, nd, 0, nh)} fill={SUNLIT} />
      <path d={quad(n, DIR, 0, nd, 0, 2.6)} fill={winter ? '#C4CAD2' : '#B0A898'} />
      {[10, 21, 32, 43].map((u) => (
        <g key={u}>
          <path d={arch(n, DIR, u, 5.4, 5, 16.4)} fill={QUOIN} />
          <path d={arch(n, DIR, u, 4, 5.8, 16)} fill={GLASS} />
          <path d={seg(on(n, DIR, u, 5.8), on(n, DIR, u, 18)) + seg(on(n, DIR, u - 2, 11), on(n, DIR, u + 2, 11))} stroke="#C8CCD4" strokeWidth={0.35} />
          <path d={quad(n, DIR, u + 0.4, u + 1.5, 12, 15.6)} fill="#A8C4E0" opacity={0.6} />
        </g>
      ))}
      <path d={[4, 15.5, 26.5, 37.5, 49].map((u) => quad(n, DIR, u - 1.1, u + 1.1, 0, 19) + poly([on(n, DIR, u - 1.1, 19), on(n, DIR, u + 1.1, 19), on(n, DIR, u + 1.1, 22)])).join('')} fill="#EDE6D6" />
      <path d={[4, 15.5, 26.5, 37.5, 49].map((u) => seg(on(n, DIR, u - 1.1, 0), on(n, DIR, u - 1.1, 19))).join('')} stroke="#8A8478" strokeWidth={0.4} opacity={0.6} />
      <path d={quad(n, DIR, 0, nd, nh - 3.4, nh)} fill="#2A3040" opacity={0.3} />
      <path d={poly([eave, ridge, far(ridge), far(eave)])} fill={winter ? SNOW : slate} />
      <path d={poly([lerp(eave, ridge, 0.62), ridge, far(ridge), far(lerp(eave, ridge, 0.62))])} fill={winter ? '#FFFFFF' : shade(slate, 1.3)} opacity={0.6} />
      <path d={Array.from({ length: 9 }, (_, k) => seg(lerp(eave, ridge, (k + 1) / 10), far(lerp(eave, ridge, (k + 1) / 10)))).join('')} stroke={winter ? SNOW_SHADE : shade(slate, 0.6)} strokeWidth={0.4} opacity={winter ? 0.5 : 0.8} />
      <path d={seg(eave, far(eave))} stroke={winter ? SNOW_SHADE : '#1E2228'} strokeWidth={1} />
      <path d={seg(ridge, far(ridge))} stroke={winter ? '#FFFFFF' : shade(slate, 1.7)} strokeWidth={0.8} />
      <path d={poly([n, on(n, H, nw, 0), t1, on(n, H, nw / 2, nh + NAVE.roof), t0])} fill={HALF} />
      <path d={quad(n, H, 0, nw, 0, 2.6)} fill={winter ? '#AEB4BE' : '#9C9488'} />
      <path d={`M${pt(eave)}L${pt(ridge)}L${pt([t1[0] + 1.8, t1[1] + 1.6])}`} fill="none" stroke="#2A3040" strokeWidth={3} opacity={0.22} transform="translate(0 1.6)" />
      <path d={`M${pt(eave)}L${pt(ridge)}L${pt([t1[0] + 1.8, t1[1] + 1.6])}`} fill="none" stroke={winter ? SNOW : shade(slate, 0.8)} strokeWidth={1.8} strokeLinejoin="round" />
      <path d={[7, nw - 7].map((u) => arch(n, H, u, 4.4, 6, 16)).join('')} fill={GLASS} />
      <path d={[7, nw - 7].map((u) => quad(n, H, u - 1.6, u - 0.6, 12, 16)).join('')} fill="#A8C4E0" opacity={0.5} />
      <path d={dot(on(n, H, nw / 2, 31), 3.4)} fill={GLASS} stroke="#F6F2E8" strokeWidth={1} />
      <path d={seg(on(n, H, nw / 2 - 3, 31), on(n, H, nw / 2 + 3, 31)) + seg(on(n, H, nw / 2, 28), on(n, H, nw / 2, 34))} stroke="#C8CCD4" strokeWidth={0.4} />
      <path d={arch(n, H, nw / 2, 9, 0, 10)} fill="#BEB6A6" />
      <path d={arch(n, H, nw / 2, 6.6, 0, 9.4)} fill="#553620" />
      <path d={seg(on(n, H, nw / 2, 0), on(n, H, nw / 2, 12.4))} stroke="#2E1C10" strokeWidth={0.5} />
      <path d={poly([on(n, H, nw / 2 - 8, 14.6), on(n, H, nw / 2 + 8, 14.6), on(n, H, nw / 2, 21)])} fill={winter ? SNOW : shade(slate, 0.9)} />
      <path d={quad(n, H, nw / 2 - 7, nw / 2 + 7, 13.4, 14.6)} fill="#2A3040" opacity={0.35} />
      <path d={quad(n, H, nw / 2 - 7, nw / 2 + 7, -1.6, 0)} fill="#A8A092" />

      {/* Torre: o lado ao sol, a frente à meia-luz, o soco, os cunhais, as frestas e as cornijas. */}
      <path d={quad(p, DIR, 0, td, 0, th)} fill={SUNLIT} />
      <path d={quad(p, H, 0, tw, 0, th)} fill={HALF} />
      <path d={quad(p, H, 0, tw, 0, th)} fill={def.url('fl-church-face')} />
      <path d={quad(p, H, 0, tw, 0, th) + quad(p, DIR, 0, td, 0, th)} fill={def.url('fl-church-foot')} />
      <path d={quad(p, H, 0, tw, 0, 4) + quad(p, DIR, 0, td, 0, 4)} fill={winter ? '#B8BEC8' : '#A49C90'} />
      <path d={Array.from({ length: 30 }, (_, k) => quad(p, H, 0, k % 2 ? 2 : 3.2, 4 + k * 3.1, 6.4 + k * 3.1) + quad(p, H, tw - (k % 2 ? 2 : 3.2), tw, 4 + k * 3.1, 6.4 + k * 3.1) + quad(p, DIR, 0, k % 2 ? 2.8 : 1.8, 4 + k * 3.1, 6.4 + k * 3.1)).join('')} fill={QUOIN} />
      <path d={[[20, 28], [34, 40]].map(([v0, v1]) => quad(p, H, tw / 2 - 1, tw / 2 + 1, v0, v1)).join('')} fill={GLASS} />
      <path d={[20, 34].map((v) => quad(p, H, tw / 2 - 1.8, tw / 2 + 1.8, v - 0.9, v)).join('')} fill={QUOIN} />
      {/* Relógio da frente e o do lado, visto de viés. */}
      <path d={dot(clock, 6.4)} fill="#22242A" />
      <path d={dot(clock, 5.4)} fill="#F6F0DE" />
      <path d={Array.from({ length: 12 }, (_, k) => seg(add(clock, [Math.cos((k / 6) * Math.PI) * 4.1, Math.sin((k / 6) * Math.PI) * 4.1]), add(clock, [Math.cos((k / 6) * Math.PI) * 5, Math.sin((k / 6) * Math.PI) * 5]))).join('')} stroke="#22242A" strokeWidth={0.6} />
      <path d={`M${pt(clock)}l0.4 -4M${pt(clock)}l2.6 1.2`} stroke="#B88A1E" strokeWidth={0.9} strokeLinecap="round" />
      <path d={sideClock(6.4)} fill="#22242A" />
      <path d={sideClock(5.4)} fill="#FFFAEC" />
      <path d={seg(on(p, DIR, td / 2, 50), on(p, DIR, td / 2 + 0.3, 54)) + seg(on(p, DIR, td / 2, 50), on(p, DIR, td / 2 + 2, 49))} stroke="#B88A1E" strokeWidth={0.8} strokeLinecap="round" />
      {/* Campanário: os arcos escuros com as venezianas e o sino de bronze num deles. */}
      <path d={[tw * 0.28, tw * 0.72].map((u) => arch(p, H, u, 6.6, 66, 82)).join('') + arch(p, DIR, td / 2, 6.6, 66, 82)} fill={QUOIN} />
      <path d={[tw * 0.28, tw * 0.72].map((u) => arch(p, H, u, 5, 67, 81.4)).join('') + arch(p, DIR, td / 2, 5, 67, 81.4)} fill="#20222A" />
      <path d={`M${pt(on(p, H, tw * 0.28 - 2, 70))}q0 -5 2 -5.8q2 0.8 2 5.8Z`} fill="#9A7428" />
      <path d={[tw * 0.28, tw * 0.72].flatMap((u) => [74, 76.4, 78.8, 81.2].map((v) => seg(on(p, H, u - 2.4, v), on(p, H, u + 2.4, v - 0.8)))).join('') + [69, 72, 75, 78, 81].map((v) => seg(on(p, DIR, td / 2 - 2.4, v), on(p, DIR, td / 2 + 2.4, v - 0.8))).join('')} stroke="#70747E" strokeWidth={0.5} />
      {[60, th - 4].map((v) => (
        <g key={v}>
          <path d={quad(p, H, 0, tw, v - 3, v) + quad(p, DIR, 0, td, v - 3, v)} fill="#2A3040" opacity={0.22} />
          <path d={quad(p, H, -1.4, tw + 1.4, v, v + 2.6) + quad(add(p, [-1.4, 0]), DIR, 0, td + 1.4, v, v + 2.6)} fill="#F4EEE0" />
          <path d={quad(p, H, -1.4, tw + 1.4, v, v + 0.8)} fill="#8A8478" opacity={0.5} />
        </g>
      ))}
      {/* Escorridos da chuva embaixo das cornijas. */}
      <path d={Array.from({ length: 14 }, (_, k) => seg(on(p, H, 1.5 + noise(k + 9300) * (tw - 3), k % 2 ? 56 : 92), on(p, H, 1.5 + noise(k + 9300) * (tw - 3), (k % 2 ? 56 : 92) - 4 - noise(k + 9320) * 9))).join('')} stroke="#7A7E8A" strokeWidth={0.5} opacity={0.3} />

      {/* Agulha: os cantos do telhado sobre a cornija e as faces, da que pega o sol à da sombra. */}
      <path d={poly([d, ring[0], ring[1]]) + poly([a, ring[2], ring[3]]) + poly([b, ring[4], ring[5]])} fill={winter ? SNOW : shade(slate, 0.7)} />
      {[1.3, 1.9, 1.5, 1, 0.66].map((k, i) => <path key={i} d={poly([ring[i], ring[i + 1], tip])} fill={shade(slate, k)} />)}
      <path d={[1, 2, 3, 4].map((i) => seg(ring[i], tip)).join('')} stroke={shade(slate, 2.2)} strokeWidth={0.4} opacity={0.5} />
      <path d={Array.from({ length: 9 }, (_, k) => `M${ring.map((q) => pt(lerp(q, tip, (k + 1) / 10))).join('L')}`).join('')} fill="none" stroke="#14181E" strokeWidth={0.35} opacity={0.45} />
      {winter && <path d={poly([ring[0], ring[1], ring[2], lerp(ring[2], tip, 0.34), lerp(ring[1], tip, 0.52), lerp(ring[0], tip, 0.3)])} fill={SNOW} opacity={0.92} />}
      {winter && <path d={quad(p, H, -1.4, tw + 1.4, th - 1.4, th - 0.4) + quad(add(p, [-1.4, 0]), DIR, 0, td + 1.4, th - 1.4, th - 0.2)} fill={SNOW} />}
      <path d={dot([tip[0], tip[1] - 1], 1.8)} fill="#D8B040" />
      <path d={dot([tip[0] - 0.5, tip[1] - 1.5], 0.7)} fill="#FFF0A8" />
      <path d={`M${num(tip[0])} ${num(tip[1] - 2.6)}v-10M${num(tip[0] - 2.8)} ${num(tip[1] - 8.6)}h5.6`} stroke="#C8A24A" strokeWidth={0.9} strokeLinecap="round" />
      <path d={`M${num(tip[0] - 2.4)} ${num(tip[1] - 13)}q0.6 -2.4 2.2 -2.6l0.6 -1.2l0.9 1.3q1.6 0 2.4 -1.4q0.6 2.8 -1.6 4.2h-3.2Z`} fill="#D8B040" />
    </g>
  )
}

/*
 * Cemitério ao lado da igreja: o muro baixo de pedra com a capa, o portão de ferro, o caminho de lajes até o portal, as
 * lápides e as cruzes de ferro com as flores de cada estação e duas tuias escuras.
 */
const GRAVES = Array.from({ length: 12 }, (_, i): Pt => [104 + (i % 6) * 9.6 + (Math.floor(i / 6) ? 3 : 0), 453 + Math.floor(i / 6) * 9 + noise(i + 9300) * 1.2])
const GRAVE_FLOWERS = ['#E8384A', '#F2C81E', '#C83A8A']

function Cemetery({ s }: { s: Season }) {
  const winter = s === 3
  const wall = winter ? '#E8ECF0' : '#C8BEAE'
  return (
    <g>
      <path d="M96 444h66v28h-66Z" fill={winter ? '#EEF2F6' : shade(PALETTE.meadow[s], 0.92)} />
      <path d="M124 472L96 442h6L134 472Z" fill={winter ? '#DCE2EA' : '#B8B0A2'} />
      <path d={[0, 1, 2, 3, 4, 5].map((i) => `M${num(125 - i * 4.6)} ${num(467.4 - i * 5)}h${num(8.4 - i * 0.6)}`).join('')} stroke={winter ? '#C8D0DA' : '#9A9284'} strokeWidth={0.3} />
      {GRAVES.map(([x, y], i) => (
        <g key={i}>
          <path d={`M${num(x - 1.4)} ${num(y + 2.4)}l5.4 -1l-0.6 -1.4Z`} fill="#14202E" opacity={0.25} />
          {i % 3 === 1 ? (
            <path d={`M${num(x + 0.3)} ${num(y + 1)}v-7M${num(x - 1.6)} ${num(y - 4)}h3.8`} stroke="#2A2A2E" strokeWidth={0.8} />
          ) : (
            <g>
              <path d={`M${num(x - 1.8)} ${num(y + 1)}v-4.6a2.1 2.1 0 0 1 4.2 0v4.6Z`} fill={i % 2 ? '#8E8A84' : '#A8A29A'} />
              <path d={`M${num(x - 1.8)} ${num(y + 1)}v-4.6a2.1 2.1 0 0 1 1.6 -2v6.6Z`} fill="#DAD6CC" />
            </g>
          )}
          {!winter && <path d={dot([x - 0.6, y + 1], 0.8) + dot([x + 1.2, y + 1.2], 0.8)} fill={GRAVE_FLOWERS[(s + i) % 3]} />}
          {winter && <path d={`M${num(x - 2)} ${num(y - 3.4)}q2.1 -1.6 4.4 0Z`} fill={SNOW} />}
        </g>
      ))}
      {[[166, 462], [92, 470]].map(([x, y], i) => (
        <g key={`t${i}`}>
          <path d={`M${x} ${y + 1}l12 -3l-2 -2Z`} fill="#14202E" opacity={0.22} />
          <path d={`M${x} ${y}q-4.4 -10 0 -26q4.4 16 0 26Z`} fill={PALETTE.forestDark[s]} />
          <path d={`M${x - 0.6} ${y - 2}q-3 -9 0.4 -22q-0.4 12 -0.4 22Z`} fill={shade(PALETTE.forest[s], 1.5)} />
          {winter && <path d={`M${x} ${y - 26}q-2.4 5 -2.6 12q2.4 -6 2.6 -12Z`} fill={SNOW} />}
        </g>
      ))}
      {/* Muro com a capa e o portão. */}
      <path d="M94 472h30v-3.4h-30ZM134 472h32v-3.4h-32Z" fill={wall} />
      <path d="M94 472h30v-1.2h-30ZM134 472h32v-1.2h-32Z" fill="#14202E" opacity={0.2} />
      <path d="M93.4 468.4h31.2M133.4 468.4h33.2" stroke={winter ? SNOW : '#EAE2D2'} strokeWidth={1} />
      <path d="M124 472v-7M134 472v-7" stroke={wall} strokeWidth={1.8} />
      <path d="M125 472v-4.6M126.6 472v-5.2M128.2 472v-5.6M129.8 472v-5.6M131.4 472v-5.2M133 472v-4.6M124.6 468h8.8" stroke="#2A2A2E" strokeWidth={0.35} />
    </g>
  )
}

// Árvores entre a estrada e a linha, só no trecho do fundo e espaçadas: de perto tapavam o trem.
const ROW = [330, 474, 618, 762, 906]
// Bolas vermelhas e douradas da árvore de Natal do adro.
const BAUBLES: Pt[] = [[166, 466], [173, 462], [168, 458], [172, 470], [164, 472], [175, 467], [170, 455]]
const GOLD: Pt[] = [[169, 466], [166, 461], [174, 459], [171, 473]]

// Poste da estrada: coluna fina, braço curvo e a luminária achatada.
function RoadLamp({ q }: { q: number }) {
  const k = scale(q)
  const base = track(q, ROAD[0] - 2)
  const top = add(base, [0, -38 * k])
  return (
    <g>
      <path d={seg(base, top)} stroke="#3A3E42" strokeWidth={Math.max(0.6, 1.4 * k)} />
      <path d={`M${pt(top)}q${num(1 * k)} ${num(-3 * k)} ${num(6 * k)} ${num(-2.6 * k)}`} stroke="#3A3E42" strokeWidth={Math.max(0.5, 1 * k)} fill="none" />
      <path d={`M${num(top[0] + 4.6 * k)} ${num(top[1] - 2.8 * k)}h${num(4 * k)}l${num(-0.6 * k)} ${num(1.2 * k)}h${num(-2.8 * k)}Z`} fill="#4A4E52" />
    </g>
  )
}

/**
 * Silhueta do que a frente tapa, em preto. As luzes da noite ficam acima da tinta e, portanto, acima da frente toda; a
 * máscara com esta silhueta as devolve para trás da sacada, dos abetos e das copas da beira da estrada.
 */
export const FrontShade = ({ s }: { s: Season }) => (
  <g fill="#000000">
    <FrameShade s={s} />
    <CanopyShade s={s} />
    {s < 3 && ROW.map((q) => {
      const [k, [x, y]] = [scale(q), track(q, TREE_ROW)]
      return <circle key={q} cx={num(x)} cy={num(y - 21 * k)} r={num(16 * k)} />
    })}
  </g>
)

export function Front({ s }: { s: Season }) {
  const winter = s === 3
  const wall = winter ? '#E8ECF2' : '#B4AC9C'
  return (
    <g>
      {/* Muro baixo de pedra entre a estrada e a fileira, com a capa e as juntas. */}
      <path d={`M${Array.from({ length: 31 }, (_, i) => pt(track(-70 + i * 40, ROAD[1] + 1.4, 0.6))).join('L')}`} stroke={wall} strokeWidth={2} fill="none" />
      <path d={`M${Array.from({ length: 31 }, (_, i) => pt(track(-70 + i * 40, ROAD[1] + 1.4, 0.85))).join('L')}`} stroke={winter ? SNOW : shade(wall, 1.1)} strokeWidth={0.7} fill="none" />
      <path d={Array.from({ length: 90 }, (_, i) => {
        const q = -70 + i * 13
        return seg(track(q, ROAD[1] + 1.4, 0.45), track(q, ROAD[1] + 1.4, 0.75))
      }).join('')} stroke={shade(wall, 0.75)} strokeWidth={0.3} />
      {HOUSES.slice(1, 7).reverse().map((h, i) => <HouseBox key={`f${i}`} house={h} s={s} />)}
      <Church s={s} />
      <HouseBox house={HOUSES[0]} s={s} />
      <Cemetery s={s} />
      {HOUSES.slice(7).map((h, i) => <HouseBox key={`n${i}`} house={h} s={s} />)}
      {/* Árvore de Natal no adro, no inverno: o abeto pequeno com as bolas vermelhas e douradas e a estrela. */}
      {winter && (
        <g>
          <Spruce c={[170, 476]} h={26} seed={9470} s={s} />
          <path d={BAUBLES.map((c, i) => dot(c, 0.8 + (i % 2) * 0.2)).join('')} fill="#C8281E" />
          <path d={GOLD.map((c) => dot(c, 0.7)).join('')} fill="#D8B040" />
          <path d="M170 448.6l0.7 1.6l1.7 0.1l-1.3 1.1l0.4 1.7l-1.5 -0.9l-1.5 0.9l0.4 -1.7l-1.3 -1.1l1.7 -0.1Z" fill="#F2C81E" />
        </g>
      )}
      {/* Jardins entre as casas: a macieira do quintal (que floresce) e o bordo da esquina. */}
      <Crown c={[150, 492]} r={14} seed={9400} s={s} blossom />
      <Crown c={[24, 470]} r={12} seed={9410} s={s} tint={1} />

      {/* Fileira de árvores da estrada. */}
      {ROW.map((q, i) => {
        const k = scale(q)
        const [x, y] = track(q, TREE_ROW)
        return (
          <Sway key={q} at={[x, y]} dur={5 + noise(i + 9500) * 2} deg={1} lag={i}>
            <Crown c={[x, y - 22 * k]} r={17 * k} seed={9600 + i * 11} s={s} tint={i % 3 === 1 ? 1 : 0} />
          </Sway>
        )
      })}
      {[260, 460, 660, 860].map((q) => <RoadLamp key={q} q={q} />)}

      <Farm s={s} />

      {/* Moldura: os abetos, as copas do pé do quadro (a bétula sai do meio delas), o capim e a sacada. */}
      <Firs s={s} />
      <Bank s={s} />
      <Canopy s={s} band={0} />
      <Birch s={s} />
      {[1, 2].map((band) => (
        <Sway key={`c${band}`} at={[300, 1500]} dur={6 + band * 1.6} deg={0.1} lag={band * 1.7}>
          <Canopy s={s} band={band} />
        </Sway>
      ))}
      {[1, 2, 3].map((g) => (
        <Sway key={g} at={[480, 740]} dur={4.4 + g * 0.8} deg={0.3} lag={g * 1.3}>
          <Tuft s={s} group={g} />
        </Sway>
      ))}
      {/* Da sacada só entram no quadro o corrimão, o remate do pilar e a floreira. */}
      <g transform="translate(0 44)">
        <Balcony s={s} />
      </g>
    </g>
  )
}
