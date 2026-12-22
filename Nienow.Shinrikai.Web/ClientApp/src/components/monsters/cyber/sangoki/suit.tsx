import type { CSSProperties, SVGProps } from 'react'
import { add, angleOf, dist, ik, num, polar, pt, STILL, type Pt } from '../../../battle/art'
import { ACTUATORS, bandOf, EYE as eyeTone, FLAMEOUT, type CyberSuit, type Posture } from '../../CyberDragon'
import { CRAWL_TILT, FAR_WING_OFFSET, fk, FRONT_LIMB, GAIT_PHASES, HIND_LIMB, TAIL_LEN, WING_ACTUATOR_BASE, type BonePart } from '../../Dragon'
import { centroid, go, GROUND, hullAt, HULL_TOP, MovingPiston, pointOnBone, Toe, yAt, type LimbSlot, type Piece, type PistonPaint } from '../../parts/Mech'
import { lerp } from '../../parts/Skeleton'
import { Drones } from '../../../scenes/KeihinDrone'
import type { Mark } from '../nigoki/ink'
import { AGENDA, Beam, chargeAt, Glare, Neck } from './aim'
import { FARTHER, blued, TURNS, type Plating, type Surge } from './armor/kit'
import { socketAt, thorn, type Thorn } from './armor/crest'
import { BLADE_TIP, CHEEK_BLADE, CHEEK_SPUR, CREST, HIGH_HORN, JAW, LONG_HORN, SKULL } from './armor/face'
import { HELM } from './armor/helm'
import { limbPlates, lowered, toeOf } from './armor/limbs'
import { LINKS, MANE_ROOTS, NECK, SOCKETS } from './armor/neck'
import { FIT } from './armor/volume'
import { gemOf, neckOf, sting, vertebra, VERTEBRAE, type Vertebra } from './armor/tail'
import { BELLY, BREAST, CASING, CHEST, CORE, CRADLE, CUIRASS, GORGET, PAULDRON, RUMP, WINDOW } from './armor/torso'
import { BROW, cheek, CRANIUM, CROWN, FAR_CROWN, INNER_HORN, JAW_SPIKE, LOWER_FANGS, MANDIBLE, UPPER_FANGS, type Bone, type Horn } from './armor/skull'
import { LINER, UNDER_TORSO, underLimb, wingMount, WING_PIVOT } from './armor/under'
import { electric, HORN_VOLTS, MANE_TURNS, type Volt } from './armor/volts'
import { BONES, RAGS, wingArt, type Scrap, type WingArt } from './armor/wing'
import type { Bone as Bony } from './bones/bone'
import { limbBones, SCAPULA, tarsus, toeBone } from './bones/limbs'
import { NECK_BONES, rootJoint, tailBone, tailBoneFall, tailCord } from './bones/spine'
import { CAGE, CORE_FRAME, FAR_CAGE } from './bones/torso'
import { drawn, lit, moved, plateMarks, type Light } from './marks'
import { limbSystems, tailSystems } from './systems/body'
import { FACE_SYSTEMS, HEAD_SYSTEMS, NECK_SYSTEMS } from './systems/neck'
import { BURST, DARK, type Art, type System } from './systems/parts'
import { CAVITY, DEEP, LEAK, MOUNTED } from './systems/torso'

/*
 * Traje do dragão cibernético III: armadura própria, na estética do II, sobre o corpo que caminha do primeiro. Do primeiro
 * vêm só os movimentos: por baixo das chapas claras vai uma subarmadura (armor/under), que cai depois delas, e por baixo dela
 * o esqueleto (bones), osso facetado de aço com a medula azul, nas medidas da armadura e do crânio, com os sistemas internos
 * (systems) entre os ossos.
 */

// O texto SVG de cada peça sai uma vez por tom: ligado ou desligado (degrau 0, a isca).
const cached = (make: (off: boolean) => string) => {
  const done: Record<string, string> = {}
  return (off: boolean) => (done[`${off}`] ??= make(off))
}
/**
 * Pulso de luz que desce pelas escamas de baixo, da garganta à ponta da cauda: o cristal de cada uma clareia e solta um
 * clarão na sua vez. Em SMIL, no relógio do svg, para a onda não se desencontrar quando uma peça é redesenhada.
 */
const WAVE = { every: 5.2, step: 0.095, glow: 0.5 }
const surging = ({ turn, gem, r }: Surge) => {
  if (STILL) return ''
  const [x, y] = centroid(gem)
  const [t0, t1, t2] = [turn * WAVE.step, turn * WAVE.step + 0.12, turn * WAVE.step + WAVE.glow].map((t) => ((t + 0.02) / WAVE.every).toFixed(4))
  // A primeira escama anuncia o laço para a sonoplastia (loopsOf, no CyberDragon).
  const heard = turn === 0 ? ` data-sound="surge" data-begin="0" data-period="${WAVE.every}"` : ''
  const light = `<circle cx="${num(x)}" cy="${num(y)}" r="${num(r)}" fill="url(#sango-flare)"/><path d="M${gem.map(pt).join('L')}Z" fill="#DDF7FF" stroke="#8FDCFF" stroke-width="1.6" stroke-linejoin="round"/>`
  // Antes do laser, a carga sobe pelo mesmo caminho, do peito à boca.
  const { values, keyTimes, dur } = chargeAt(turn)
  const charge = turn > TURNS.chest ? '' : `<g class="sango-charge" opacity="0"><animate attributeName="opacity" values="${values}" keyTimes="${keyTimes}" dur="${dur}" repeatCount="indefinite"/>${light}</g>`
  return `${charge}<g class="sango-surge" opacity="0"${heard}><animate attributeName="opacity" values="0;0;1;0;0" keyTimes="0;${t0};${t1};${t2};1" dur="${WAVE.every}s" repeatCount="indefinite"/>${light}</g>`
}
/** flat: chapa sem lâmina, para o giro (turning.ts). */
type Extra = { far?: boolean; spark?: boolean; surge?: Surge; volt?: Volt; flat?: boolean }
const svgPiece = (slot: string, from: number, pose: { c: Pt; axis: number; w: number }, make: (light: Light) => string, { far = false, spark = true, flat }: Extra = {}): Piece => {
  const html = cached((off) => make({ far, off }))
  return { slot, kind: 'armor', from, ...pose, spark: spark && !far ? pose.c : undefined, draw: (n) => <g fillRule="evenodd" data-far={far || undefined} data-flat={flat} dangerouslySetInnerHTML={{ __html: html(n === 0) }} /> }
}
// No tronco, as chapas junto dos espinhos são do aço azul do dorso do pescoço e da cauda; a da garupa emenda os dois.
const dorsal = (slot: string, [x, y]: Pt) => slot === 'torso' && y < hullAt(x, x > 520 ? 0.6 : 0.34)[1]
/** Osso ou mecânica que só entra no desenho quando o que o cobre começa a abrir. */
const hiddenUntil = (opens: number, piece: Piece): Piece => ({ ...piece, draw: (n, motion) => (n < opens ? null : piece.draw(n, motion)) })
const artOf = (art: Art[], light: Light = {}) => art.map((a) => (typeof a === 'string' ? lit(a, light) : drawn([a], light))).join('')
/** Marcas novas, já no lugar, em volta do centro c. */
const etch = (slot: string, marks: Mark[], c: Pt, from: number, axis = 0, w = 5, extra?: Extra) => {
  const own = dorsal(slot, c) ? blued(marks) : marks
  return svgPiece(slot, from, { c, axis, w }, (light) => drawn(own, light) + (extra?.surge && !light.off ? surging(extra.surge) : '') + (extra?.volt && !light.off ? electric(extra.volt) : ''), extra)
}
const fitted = (list: Plating[], extra?: Extra) => list.map(({ slot, from, c, w, axis, marks, surge, link }): Piece => ({ ...etch(slot, marks, c, from, axis, w, { ...extra, surge }), link }))

// ——— Cabeça, no sistema dela (antes do HEAD_FIT) ———
const HINGE: Pt = [288, 114]
const EYE: Pt = [234.4, 80.4]
const EYE_SHAPE = 'M252.8 77.8Q240.5 71.6 224.9 75.3Q213.1 79.7 213.3 84.1Q226.1 89.6 240.6 86.7Q250.8 83.2 252.8 77.8Z'
const EYE_PIECE: Piece = {
  slot: 'head', kind: 'armor', from: 11, c: EYE, axis: 0, w: 5,
  draw: (n) => (
    <g>
      <path d={EYE_SHAPE} fill={n === 0 ? '#141A26' : '#1348B8'} stroke="#08090C" strokeWidth={1.4} />
      <g className="cyber-power cyber-eye" style={{ '--at': '0.9s' } as CSSProperties}>
        <circle cx={EYE[0]} cy={EYE[1]} r={24} fill="url(#sango-halo)" />
        <ellipse cx={EYE[0]} cy={EYE[1]} rx={9} ry={5.2} fill="#45C1FF" /><ellipse cx={EYE[0]} cy={EYE[1]} rx={6.4} ry={3.9} fill="none" stroke="#1467D8" strokeWidth={0.8} strokeDasharray="1.8 1" />
        <ellipse cx={EYE[0]} cy={EYE[1] - 0.2} rx={3.8} ry={2.7} fill="#E4FAFF" /><ellipse cx={EYE[0] - 0.6} cy={EYE[1] - 0.2} rx={1.1} ry={2.5} fill="#0D3C9C" />
      </g>
    </g>
  ),
}
const worn = (slot: 'head' | 'jaw', { from, c, w, axis, marks }: Omit<Plating, 'slot'>, extra?: Extra) => etch(slot, marks, c, from, axis, w, extra)
const FAR_HORNS = [LONG_HORN, HIGH_HORN].map((h) => worn('head', { ...h, from: 6, c: add(h.c, FARTHER), marks: moved(h.marks, FARTHER) }, { far: true }))
const FACE: Piece[] = [
  ...([[HIGH_HORN, 'high'], [BLADE_TIP, 'blade'], [LONG_HORN, 'long'], [CREST, 'crest'], [CHEEK_BLADE, 'cheek'], [CHEEK_SPUR, 'spur']] as const).map(([piece, horn]) => worn('head', piece, { volt: HORN_VOLTS[horn] })),
  EYE_PIECE,
  ...fitted(HELM.filter((p) => p.slot === 'head'), { flat: true }),
]

// ——— Crista: um espinho por vértebra do pescoço e um por placa do dorso, caindo de trás para a frente ———
const crest = (slot: string, kind: Thorn, root: Pt, len: number, deg: number, from: number, extra?: Extra) => etch(slot, thorn(kind, root, len, deg), add(root, polar(len * 0.45, deg)), from, deg, 4, extra)
const MANE_THORNS = [['tipped', 50, -34, 8], ['glow', 48, -29, 8], ['tipped', 46, -25, 7], ['glow', 43, -22, 6], ['tipped', 39, -21, 5], ['steel', 32, -24, 4]] as const
const onThorn = (i: number, u: number) => add(MANE_ROOTS[i], polar(MANE_THORNS[i][1] * u, MANE_THORNS[i][2]))
// O salto vai na peça que cai primeiro, a de trás, para não sobrar raio apontando para o vazio.
const MANE = MANE_THORNS.map(([kind, len, deg, from], i): Piece => {
  const volt: Volt = { turn: MANE_TURNS - 1 - i, from: onThorn(i, 0.08), to: onThorn(i, 0.98), leap: i > 0 ? [onThorn(i, 0.8), onThorn(i - 1, 0.6)] : undefined }
  return { ...crest('neck', kind, MANE_ROOTS[i], len, deg, from, { volt }), link: i }
})

// ——— Tronco: o reator no berço, o painel aceso no dorso e as costelas de energia ———
const chapa = (slot: string, ps: Pt[], from: number, more: Mark[] = [], tone?: 'panel' | 'mid' | 'dark', surge?: Surge) => etch(slot, [...plateMarks(ps, { tone }), ...more], centroid(ps), from, angleOf(ps[0], ps[1]), 6, { surge })
// Filete de cristal na beira de baixo de cada placa do ventre, por onde o pulso passa do peito à cauda.
const keelGem = (x: number) => ([[4.6, 0.925], [18.4, 0.925], [19.6, 0.945], [18.8, 0.962], [5.4, 0.962], [3.8, 0.945]] as const).map(([dx, v]) => hullAt(x + dx, v))
// Costela de energia: a calha azul-marinho, a barra acesa e o halo, do dorso para o ventre.
const rib = (x: number, v0: number, v1: number, lean: number): Mark[] => {
  const [a, b] = [hullAt(x, v0), hullAt(x + lean, v1)]
  const deg = angleOf(a, b)
  const bar = (w: number, trim: number) => [go(a, deg, trim, -w), go(b, deg, -trim, -w), go(b, deg, -trim * 0.4, 0), go(b, deg, -trim, w), go(a, deg, trim, w), go(a, deg, trim * 0.4, 0)]
  const path = (ps: Pt[]) => `M${ps.map(pt).join('L')}Z`
  return [['ink', path(bar(4.6, -2))], ['navy', path(bar(3.4, 0))], ['azure', path(bar(2.2, 2))], ['ice', path(bar(0.8, 5))], ['aura', `M${pt(a)}L${pt(b)}`],
    ['hair', [0.25, 0.5, 0.75].map((u) => `M${pt(go(lerp(a, b, u), deg, 0, -2.4))}L${pt(go(lerp(a, b, u), deg, 0, 2.4))}`).join('')]]
}
// Miolo do reator: a sede com aletas, dois anéis em sentidos opostos e o plasma.
// O do esqueleto (frame) falha sem a bomba, no BURST, e apaga sem os tanques, no DARK.
const reactor = (slot: string, c: Pt, r: number, from: number, kind: Piece['kind'] = 'armor'): Piece => ({
  slot, kind, from, c, axis: 0, w: r, spark: kind === 'armor' ? c : undefined,
  draw: (n) => {
    const o = { transformOrigin: `${c[0]}px ${c[1]}px` }
    const ring = (k: number, a0: number, a1: number) => `M${pt(add(c, polar(r * k, a0)))}A${num(r * k)} ${num(r * k)} 0 0 1 ${pt(add(c, polar(r * k, a1)))}`
    const spokes = (m: number, k0: number, k1: number, skew: number) => Array.from({ length: m }, (_, i) => `M${pt(add(c, polar(r * k0, (i * 360) / m)))}L${pt(add(c, polar(r * k1, (i * 360) / m + skew)))}`).join('')
    return (
      <g>
        <circle cx={c[0]} cy={c[1]} r={r * 1.22} fill="#121317" /><circle cx={c[0]} cy={c[1]} r={r * 1.12} fill="none" stroke="#8F8995" strokeWidth={r * 0.13} />
        <circle cx={c[0]} cy={c[1]} r={r} fill="#0A1C44" stroke="#08090C" strokeWidth={r * 0.08} /><path d={spokes(24, 0.88, 0.98, 0)} stroke="#6E7FA8" strokeWidth={r * 0.045} />
        {n > 0 && (kind === 'armor' || n < DARK) && (
          <g className="cyber-power" style={{ '--at': '0.5s' } as CSSProperties} fill="none" strokeLinecap="round">
            {kind === 'frame' && n >= BURST && !STILL && <animate attributeName="opacity" values="1;0.35;0.9;0.2;1;1;0.5;1" keyTimes="0;0.05;0.12;0.2;0.3;0.7;0.76;1" dur="1.7s" repeatCount="indefinite" />}
            <circle cx={c[0]} cy={c[1]} r={r * 2.1} fill="url(#sango-halo)" /><circle cx={c[0]} cy={c[1]} r={r * 0.86} fill="url(#sango-core)" />
            <path className="nigo-spin" style={o} d={[0, 95, 200, 275].map((a, i) => ring(0.79, a, a + [70, 45, 50, 60][i])).join('')} stroke="#A5E0FF" strokeWidth={r * 0.09} />
            <path className="nigo-spin back" style={o} d={spokes(6, 0.32, 0.64, 46)} stroke="#0B3C9A" strokeWidth={r * 0.07} />
            <circle cx={c[0]} cy={c[1]} r={r * 0.38} fill="#3FB4FF" /><circle cx={c[0] - r * 0.08} cy={c[1] - r * 0.1} r={r * 0.19} fill="#E4F8FF" />
          </g>
        )}
      </g>
    )
  },
})
const TORSO: Piece[] = [
  ...fitted(CASING, { spark: false }),
  ...fitted(CUIRASS),
  // Ventre: placas claras encavaladas, da virilha ao peito
  ...[506, 484, 462, 440, 418, 396].map((x, i) => chapa('torso', [hullAt(x, 0.83), hullAt(x + 19, 0.83), add(hullAt(x + 21, 0.98), [0, 1]), add(hullAt(x + 3, 0.98), [0, 1])], 6 - (i % 2), [...BELLY[i], ['ink', `M${pt(hullAt(x + 2.6, 0.91))}L${pt(hullAt(x + 19.8, 0.91))}L${pt(hullAt(x + 20.8, 0.945))}L${pt(hullAt(x + 19.6, 0.978))}L${pt(hullAt(x + 4.4, 0.978))}Z`], ['azure', `M${keelGem(x).map(pt).join('L')}Z`]], i % 2 ? 'mid' : 'panel', { turn: TURNS.belly + 5 - i, gem: keelGem(x), r: 17 })),
  etch('torso', [...rib(463, 0.36, 0.76, -9), ...rib(474, 0.36, 0.78, -9)], hullAt(466, 0.56), 8, 100, 6),
  chapa('torso', [hullAt(452, 0.05), hullAt(486, 0.05), hullAt(482, 0.27), hullAt(455, 0.27)], 7, WINDOW),
  // Garupa: a chapa grande com a fresta acesa
  chapa('torso', [hullAt(514, 0.06), hullAt(534, 0.1), [543, 184], [544, 212], [532, 229], hullAt(516, 0.86), [521, 200]], 9, [
    ['navy', 'M529 176L534 178L538 192L538 208L533 220L529 218L533 206L533 192Z'], ['azure', 'M530.6 178L533.4 180L536.6 193L536.4 207L532.6 216L534 206L533.8 193Z'],
    ['neon', 'M531 178L535.4 193L535.2 207L532 217'], ...RUMP,
  ]),
  ...fitted(CHEST),
  chapa('torso', [[343, 224], [358, 214], [374, 224], [374, 244], [357, 243]], 8, BREAST),
  ...fitted(CRADLE),
  // O reator por cima do berço, para o halo acender as foices.
  reactor('torso', CORE, 15.5, 9),
]
// Nas costas, a mesma crista: cresce até o meio e deita na garupa, onde encontra a da cauda. Cai tarde, para ainda estar lá
// quando a membrana da asa, que a cobre, acaba (GONE); o soquete cai com a placa do dorso em que está.
const SPINES = ([['glow', 385, 38, -44, 11], ['tipped', 404, 42, -45, 11], ['glow', 424, 45, -45, 11], ['tipped', 446, 46, -44, 10], ['glow', 468, 45, -41, 10], ['tipped', 490, 42, -36, 10], ['glow', 510, 38, -28, 8], ['tipped', 529, 34, -16, 6]] as const)
  .map(([kind, x, len, deg, from]) => ({ kind, len, deg, from, root: [x, yAt(HULL_TOP, x) + 4] as Pt }))
const DORSAL = SPINES.map(({ kind, root, len, deg, from }) => crest('back', kind, root, len, deg, from))
const RIDGE = SPINES.map(({ root }) => etch('torso', socketAt(root), root, root[0] < 454 ? 11 : 10, 0, 3, { spark: false }))

// ——— Patas ———
const STEPS_OF: Record<LimbSlot, number[]> = { front: [9, 8, 7], hind: [7, 6, 5], farFront: [5, 4, 3], farHind: [5, 4, 4] }
// Degrau em que cai o pé blindado, inteiro, para os dedos não sobrarem soltos; até lá os dedos do primeiro, por baixo, nem são desenhados.
const toesFrom = (part0: string) => (part0.startsWith('far') ? 15 : 17)
const limb = (part0: LimbSlot): Piece[] => {
  const hind = part0.endsWith('ind')
  const far = part0.startsWith('far')
  const { rest: r, digits } = hind ? HIND_LIMB : FRONT_LIMB
  const plates = limbPlates(part0, [...STEPS_OF[part0], toesFrom(part0)]).map((p) => etch(p.slot, p.marks, p.c, p.from, p.axis, p.w, { far, spark: p.spark }))
  // Dedos: cada um gira na própria base, no motor da marcha; o peito do pé cobre os nós.
  const toes = digits.map(([base], i): Piece => {
    const { marks, ...pose } = toeOf(part0, i)
    const html = cached((off) => drawn(marks, { far, off }))
    const drive = { limb: hind ? HIND_LIMB : FRONT_LIMB, phase: GAIT_PHASES[part0], toe: i }
    return {
      slot: `${part0}3`, kind: 'armor', from: toesFrom(part0), ...pose,
      draw: (n, motion) => <Toe base={lowered(base)} drive={{ ...drive, band: bandOf(n), motion }}><g dangerouslySetInnerHTML={{ __html: html(n === 0) }} /></Toe>,
    }
  })
  return [
    ...plates.slice(0, -1),
    ...(far ? [] : [reactor(`${part0}0`, r[0], hind ? 12 : 8.5, hind ? 8 : 10)]),
    // Do mais longe ao mais perto: o de fora na frente nas patas de cá, o de dentro nas de lá.
    ...(far ? toes : toes.reverse()),
    ...plates.slice(-1),
  ]
}

// ——— Cauda, no sistema de cada vértebra (+x para a ponta, -y para o dorso) ———
const LAST = TAIL_LEN.length - 1
// Inclinação das barbatanas: mais em pé onde a cauda dobra para cima, senão uma deita sobre a outra.
const FIN_LEAN = [-40, -44, -50, -56, -60, -62, -62, -60, -58]
const tailPiece = ({ k, len, h0, scale }: Vertebra, marks: Mark[], from: number, kind: Piece['kind'] = 'armor', surge?: Surge): Piece => {
  const html = cached((off) => drawn(marks, { off }) + (surge && !off ? surging(surge) : ''))
  const c: Pt = [(len * scale) / 2, 0]
  return {
    slot: `tail${k}`, kind, from, c, axis: 0, w: h0 * scale * 0.8, spark: kind === 'armor' && k % 2 === 0 ? c : undefined,
    draw: (n) => <g transform={`scale(${num(scale)})`} dangerouslySetInnerHTML={{ __html: html(n === 0) }} />,
  }
}
// Caem da ponta para a raiz, duas por degrau; o colo de cada uma, dois degraus depois dela, e aí o osso aparece.
const fallOf = (k: number) => 2 + Math.floor((LAST - k) / 2)
const tail = VERTEBRAE.flatMap((v): Piece[] => {
  const surge = { turn: TURNS.tail + v.k, gem: gemOf(v), r: 24 }
  const bone = tailPiece(v, tailBone(v, FIN_LEAN[v.k]), tailBoneFall(v.k), 'frame', { ...surge, gem: tailCord(v), r: 18 })
  const lines: Piece = { ...bone, draw: (n) => <g transform={`scale(${num(v.scale)})`} dangerouslySetInnerHTML={{ __html: artOf(tailSystems(v, n)) }} /> }
  const inner = [lines, bone].map((p) => hiddenUntil(fallOf(v.k) + (v.k === LAST ? 0 : 2), p))
  return v.k === LAST
    ? [...inner, tailPiece(v, sting(v), fallOf(v.k), 'armor', surge)]
    : [...inner, tailPiece(v, neckOf(v), fallOf(v.k) + 2), tailPiece(v, vertebra(v, FIN_LEAN[v.k]), fallOf(v.k), 'armor', surge)]
})

// ——— Montagem ———
// Degrau em que o elmo e a mandíbula começam a abrir: até lá o crânio não aparece por fresta nenhuma, e nem é desenhado.
const OPENS = { head: 11, jaw: 9 }
const bony = ({ slot, from, c, w = 5, axis = 0, marks, surge, link, opens = 0, far }: Bony): Piece =>
  hiddenUntil(opens, { ...svgPiece(slot, from, { c, axis, w }, (light) => drawn(marks, light) + (surge && !light.off ? surging(surge) : ''), { far, spark: false }), kind: 'frame', link })
const systemic = ({ slot, from, c, w = 5, axis = 0, link, art, opens = 0, far, spark }: System): Piece => {
  const html: string[] = []
  return hiddenUntil(opens, { slot, kind: 'frame', from, c, axis, w, link, spark: spark ? c : undefined, draw: (n) => <g fillRule="evenodd" data-far={far || undefined} dangerouslySetInnerHTML={{ __html: html[n] ??= artOf(art(n), { far }) }} /> })
}
// Base do pivô de cada asa: a de lá e a de cá.
const MOUNTS = [FAR_WING_OFFSET, [0, 0] as Pt].map((off, i): Piece => {
  const c = add(WING_PIVOT, off)
  return { ...svgPiece('torso', 20, { c, axis: 0, w: 10 }, (light) => drawn(wingMount(c, add(WING_ACTUATOR_BASE, off)), light), { far: i === 0, spark: false }), kind: 'frame' }
})
// O forro é só sombra: some em vez de cair, senão viraria uma mancha preta no chão.
const [LINING] = fitted([LINER], { spark: false }).map((piece): Piece => ({ ...piece, draw: (n) => (n < piece.from ? piece.draw(n) : null) }))
const PISTON_PAINT: PistonPaint = { id: 'sango', className: 'sango-piston', edge: ['#121318', '#08090C'], tube: ['#BDB6C1', '#5A5662'], valve: ['#4B4752', '#25232A'], port: ['#45BEFF', '#1D5AA8'] }
/** Ossos da pata, com os cilindros que a movem: por fora do osso nas de cá, por trás dele nas de lá, vistas por dentro. */
const skeleton = (part0: LimbSlot): Piece[] => {
  const far = part0.startsWith('far')
  const kind = part0.endsWith('ind') ? 'hind' : 'front'
  const frame = kind === 'hind' ? HIND_LIMB : FRONT_LIMB
  const { rest: r, digits } = frame
  const pistons = ACTUATORS[kind].map((spec, bone): Piece => {
    const [a, b] = [pointOnBone(r[bone], r[bone + 1], spec.aAlong, spec.aSide), pointOnBone(r[bone + 1], r[bone + 2], spec.bAlong, spec.bSide)]
    return {
      slot: `${part0}${bone}`, kind: 'frame', from: 20, c: lerp(a, b, 0.5), axis: angleOf(a, b), w: spec.radius * 2,
      draw: (n, motion) => <MovingPiston limb={frame} phase={GAIT_PHASES[part0]} bone={bone} {...spec} radius={spec.radius * 0.8} stage={bandOf(n)} live={n < 17} slumped={n >= 19 && kind === 'front'} motion={motion} far={far} paint={PISTON_PAINT} />,
    }
  })
  const bones = limbBones(part0).map((b) => bony({ ...b, far }))
  const lines = limbSystems(part0).map((s) => systemic({ ...s, far }))
  // Os dedos de lá caem antes, com a pata da frente já parada.
  const from = part0 === 'farFront' ? 18 : 20
  const toes = digits.map(([base], i): Piece => {
    const { marks, ...pose } = toeBone(part0, i)
    const html = cached((off) => drawn(marks, { far, off }))
    return hiddenUntil(toesFrom(part0), {
      slot: `${part0}3`, kind: 'frame', from, ...pose,
      draw: (n, motion) => <Toe base={lowered(base)} drive={{ limb: frame, phase: GAIT_PHASES[part0], toe: i, band: bandOf(n), motion }}><g dangerouslySetInnerHTML={{ __html: html(n === 0) }} /></Toe>,
    })
  })
  return [...(far ? [...pistons, ...lines, ...bones, ...toes] : [...lines, ...bones, ...pistons, ...toes.reverse()]), bony({ slot: `${part0}3`, from, c: lowered(r[3]), w: 7.4, marks: tarsus(part0), opens: toesFrom(part0), far })]
}
// Crânio próprio (armor/skull), à vista só sem o elmo ou a mandíbula de cima.
const bone = (slot: 'head' | 'jaw', far = false) => ({ from, c, w, axis, marks }: Bone): Piece => {
  const piece = etch(slot, marks, c, from, axis, w, { far, spark: false })
  return hiddenUntil(OPENS[slot], { ...piece, kind: 'frame' })
}
// Presas: sempre à vista, com a raiz atrás do lábio do elmo ou do osso.
const fangs = (slot: 'head' | 'jaw', { from, c, w, marks }: Bone): Piece => ({
  ...etch(slot, [], c, from, 0, w, { spark: false }), kind: 'frame',
  // Cada uma (a tinta e as duas faces) é um cartão só: de frente, estreita sem sumir (turn.ts).
  draw: () => <>{Array.from({ length: marks.length / 3 }, (_, k) => <g key={k} data-slim={0.62} dangerouslySetInnerHTML={{ __html: drawn(marks.slice(k * 3, k * 3 + 3), {}) }} />)}</>,
})
const horned = (slot: 'head' | 'jaw', far = false, volt?: Volt) => ({ bare, c, w, axis, marks, from }: Horn): Piece => {
  const piece = etch(slot, marks, c, from, axis, w, { far, spark: false, volt })
  return { ...piece, kind: 'frame', draw: (n) => (n < bare ? null : piece.draw(n)) }
}
// Na ordem de CROWN.
const CROWN_VOLTS = (['high', 'long', 'cheek', 'spur', 'crest'] as const).map((horn) => HORN_VOLTS[horn])
const CHEEK = cheek(HINGE)
// Lente no fundo da órbita: azul, vermelha sem armadura e alaranjada e falhando sem a turbina, como o visor do primeiro.
const LENS: Piece = {
  slot: 'head', kind: 'frame', from: 20, c: [234, 80.5], axis: 0, w: 5,
  draw: (n) => n < OPENS.head || n >= 20 ? null : (
    <g className="cyber-power cyber-eye" style={{ '--at': '0.9s' } as CSSProperties}>
      <ellipse cx={234} cy={80.5} rx={16} ry={8} fill={eyeTone(n)} opacity={0.22} />
      <path d="M218.6 84L229 76.6L250 74.6L247 81.6L233 86.6Z" fill={eyeTone(n)} /><path d="M227 82.4L233.4 78.4L242.6 77.2L241 81L232.6 83.8Z" fill="#FFFFFF" opacity={0.85} />
      {n >= FLAMEOUT && !STILL && <animate attributeName="opacity" values="1;0.2;1;1;0.5;1" keyTimes="0;0.08;0.16;0.6;0.66;1" dur="1.3s" repeatCount="indefinite" />}
    </g>
  ),
}
// A de lá rasga no degrau 3 e a de cá no 5; no 7 e no 9 a membrana acaba e fica o esqueleto.
const TORN = { far: 3, near: 5 }
const GONE = { far: 7, near: 9 }
// Asa: os retalhos caem quando a membrana acaba; o esqueleto, com a asa (a de lá se solta no 15, o detach do Dragon).
const fallen = (slot: 'wing' | 'farWing') => {
  const far = slot === 'farWing'
  const drop = (list: Scrap[], from: number) => list.map(({ marks, c, axis, w }) => etch(slot, marks, c, from, axis, w, { far, spark: false }))
  return [...drop(RAGS, GONE[far ? 'far' : 'near']), ...drop(BONES, far ? 15 : 20)]
}
const VERTEBRAL = [...NECK_SYSTEMS.map(systemic), ...NECK_BONES.map(bony)]
const PLATES = fitted(NECK)
const RIVETS = fitted(SOCKETS)
// Camadas do pescoço, do fundo para a frente, cada uma dobrando com as vértebras.
const LAYERS = [MANE, VERTEBRAL, PLATES, RIVETS].map((list) => new Set(list)).map((set) => (p: Piece) => set.has(p))
// A carcaça de cada vértebra tapa o osso até cair.
const CARCASS_FALLS = LINKS.map((_, i) => Math.max(...PLATES.filter((p) => p.link === i).map((p) => p.from)))
const SCALE_FALLS = LINKS.map((_, i) => NECK.find((p) => p.link === i && p.surge)?.from ?? 0)
// O queixo some com a chapa dele e volta com a mandíbula de osso, que aparece quando a blindada cai.
const CHIN_FALLS = Math.min(...HELM.filter((p) => p.slot === 'jaw').map((p) => p.from))

export const SUIT_PIECES: Piece[] = [
  ...fallen('farWing'),
  ...skeleton('farFront'), ...fitted(underLimb('farFront'), { far: true, spark: false }), ...limb('farFront'), ...skeleton('farHind'), ...fitted(underLimb('farHind'), { far: true, spark: false }), ...limb('farHind'),
  ...tail,
  ...DORSAL, ...DEEP.map(systemic), ...FAR_CAGE.map(bony), ...CAVITY.map(systemic), ...CAGE.map(bony), ...MOUNTED.map(systemic), ...MOUNTS, LINING, ...fitted(UNDER_TORSO, { spark: false }), ...CORE_FRAME.map(bony), reactor('torso', CORE, 12, 20, 'frame'), ...RIDGE, ...TORSO,
  ...fallen('wing'),
  ...MANE, ...VERTEBRAL, ...PLATES, ...RIVETS, ...fitted(GORGET.map((p) => ({ ...p, marks: blued(p.marks) }))),
  // Os chifres do crânio vêm entre o elmo e as lâminas dele, para surgirem no lugar da que cai.
  ...FAR_CROWN.map(horned('head', true)), ...FAR_HORNS, horned('head', false, HORN_VOLTS.blade)(INNER_HORN), fangs('head', UPPER_FANGS), worn('head', SKULL),
  ...CROWN.map((horn, i) => horned('head', false, CROWN_VOLTS[i])(horn)), horned('head')(BROW), ...HEAD_SYSTEMS.map(systemic), bone('head')(CRANIUM), LENS, ...FACE_SYSTEMS.map(systemic), ...FACE,
  etch('jaw', CHEEK.marks, CHEEK.c, CHEEK.from, 0, CHEEK.w, { spark: false }), horned('jaw')(JAW_SPIKE), fangs('jaw', LOWER_FANGS), bone('jaw')(MANDIBLE), worn('jaw', JAW), ...fitted(HELM.filter((p) => p.slot === 'jaw')),
  ...skeleton('hind'), ...fitted(underLimb('hind'), { far: false, spark: false }), ...limb('hind'),
  bony(SCAPULA), ...skeleton('front'), ...fitted(underLimb('front'), { spark: false }), ...fitted(PAULDRON), ...limb('front'),
]

// ——— Asa: as formas de armor/wing, pintadas ———
type WingProps = { id: string; far: boolean; n: number }
const Shape = ({ id, of, ...style }: { id: string; of: keyof WingArt } & SVGProps<SVGUseElement>) => <use href={`#${id}-${of}`} {...style} />
const Wing = ({ id, far, n }: WingProps) => {
  const side = far ? 'far' : 'near'
  if (n >= GONE[side]) return null
  const tone = `${n >= TORN[side] ? '-torn' : ''}${far ? '-far' : ''}`
  return (
    <g strokeLinejoin="round">
      <Shape id={id} of="web" fill={`url(#sango-web${tone})`} stroke="#0B0C10" strokeWidth={2.2} /><Shape id={id} of="web" fill="none" stroke="#7E83B4" strokeWidth={0.5} opacity={far ? 0.3 : 0.6} />
      <Shape id={id} of="pane" fill={`url(#sango-pane${tone})`} /><Shape id={id} of="lit" fill={far ? '#5A5E8C' : '#8388BD'} opacity={n >= TORN[side] ? 0.12 : 0.34} />
      <g fill="none" opacity={far ? 0.4 : 1}><Shape id={id} of="mesh" stroke="#8A8FC0" strokeWidth={0.45} opacity={0.6} /><Shape id={id} of="stitch" stroke="#B4B8DE" strokeWidth={0.6} strokeDasharray="1.8 1.6" opacity={0.85} /></g>
    </g>
  )
}
const WingOver = ({ id, far, n }: WingProps) => {
  const tone = far ? '-far' : ''
  const live = n > 0 && n < 15
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {(['gun', 'steel', 'plasma'] as const).map((of) => <Shape key={of} id={id} of={of} fill="none" stroke="#0B0C10" strokeWidth={2.8} />)}
      <Shape id={id} of="gun" fill={`url(#sango-gun${tone})`} />
      {live && <Shape id={id} of="plasma" className="cyber-neon" fill="none" stroke="#1F7DFF" strokeWidth={4.4} opacity={far ? 0.12 : 0.3} />}
      <Shape id={id} of="steel" fill={`url(#sango-spar${tone})`} stroke="#0B0C10" strokeWidth={0.7} />
      <Shape id={id} of="shade" fill="#0B0C14" opacity={0.36} />
      <Shape id={id} of="plasma" fill={live ? (far ? '#1D5AA8' : 'url(#sango-tube)') : '#1A2A48'} />
      {live && <Shape id={id} of="ice" className="cyber-neon" fill="#D2F4FF" opacity={far ? 0.3 : 0.9} />}
      <g opacity={far ? 0.35 : 1}><Shape id={id} of="seam" fill="none" stroke="#0E0F14" strokeWidth={0.8} /><Shape id={id} of="rim" fill="none" stroke="#F6F3F9" strokeWidth={0.8} /><Shape id={id} of="bolt" stroke="#17171C" strokeWidth={2} /><Shape id={id} of="bolt" stroke="#C6C0CB" strokeWidth={1.2} /></g>
    </g>
  )
}

// ——— Cores ———
const ramp = (id: string, stops: [number, string][], flat = false) => (
  <linearGradient key={id} id={id} x1="0" y1="0" x2={flat ? 0 : 0.35} y2="1">{stops.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
)
const INKS: Record<string, [number, string][]> = {
  face: [[0, '#DDD8E1'], [0.5, '#AAA3AE'], [1, '#857E8A']], panel: [[0, '#BDB6C1'], [1, '#8D8692']], mid: [[0, '#7C7682'], [1, '#4B4752']], gun: [[0, '#57535F'], [0.55, '#35323B'], [1, '#211F26']], bone: [[0, '#F2EFF5'], [1, '#918B97']], azure: [[0, '#A5E6FF'], [0.5, '#4FB2FF'], [1, '#2573E4']],
  iris: [[0, '#77779C'], [0.5, '#63638A'], [1, '#54547A']], dusk: [[0, '#6C76A2'], [1, '#3D4568']], night: [[0, '#454D74'], [1, '#1F2739']],
}
const FAR_INKS: Record<string, [number, string][]> = {
  face: [[0, '#7E7A86'], [1, '#4B4752']], panel: [[0, '#6A6671'], [1, '#494550']], mid: [[0, '#494650'], [1, '#2D2B33']], gun: [[0, '#2F2D35'], [1, '#19181D']], bone: [[0, '#918D98'], [1, '#54505A']], azure: [[0, '#4C86A8'], [1, '#17407E']],
}
// Rasgos da membrana: a chapa do padrão tem buracos de verdade, com a borda queimada.
const TEARS = 'M14 18L26 10L34 20L30 34L18 32ZM58 40L74 36L80 50L70 66L56 58ZM30 62L40 58L44 72L34 82L26 74ZM84 6L94 10L92 24L82 20Z'
const tearing = (id: string, a: string, b: string) => (
  <pattern key={id} id={id} patternUnits="userSpaceOnUse" width="98" height="88" patternTransform="rotate(18)">
    <path d={`M0 0H98V88H0Z${TEARS}`} fill={a} fillRule="evenodd" /><path d={TEARS} fill="none" stroke={b} strokeWidth="2.4" strokeLinejoin="round" />
  </pattern>
)
const cloth = (id: string, k: string[]) => (
  <linearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1="340" y1="20" x2="560" y2="190">{k.map((c, i) => <stop key={c} offset={i / (k.length - 1)} stopColor={c} />)}</linearGradient>
)
const defs = (
  <>
    {Object.entries(INKS).map(([id, stops]) => ramp(`sango-${id}`, stops))}
    {Object.entries(FAR_INKS).map(([id, stops]) => ramp(`sango-${id}-far`, stops))}
    {ramp('sango-azure-off', [[0, '#39465C'], [1, '#141C2A']])}
    <radialGradient id="sango-halo"><stop offset="0" stopColor="#5CC4FF" stopOpacity=".7" /><stop offset=".45" stopColor="#1F7DFF" stopOpacity=".28" /><stop offset="1" stopColor="#1F7DFF" stopOpacity="0" /></radialGradient>
    <radialGradient id="sango-flare"><stop offset="0" stopColor="#8FDCFF" stopOpacity=".85" /><stop offset=".35" stopColor="#2F9CFF" stopOpacity=".5" /><stop offset="1" stopColor="#1F7DFF" stopOpacity="0" /></radialGradient>
    <linearGradient id="sango-ray" x1="0" y1="0" x2="0" y2="1">{([[0, '#1F7DFF', 0], [0.22, '#1F7DFF', 0.14], [0.36, '#2F9CFF', 0.6], [0.5, '#BFEFFF', 1], [0.64, '#2F9CFF', 0.6], [0.78, '#1F7DFF', 0.14], [1, '#1F7DFF', 0]] as const).map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}</linearGradient>
    <radialGradient id="sango-spark"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".4" stopColor="#DDF7FF" /><stop offset=".7" stopColor="#4FC0FF" stopOpacity=".7" /><stop offset="1" stopColor="#1F7DFF" stopOpacity="0" /></radialGradient>
    <radialGradient id="sango-steam"><stop offset="0" stopColor="#C4D0DE" stopOpacity=".6" /><stop offset="1" stopColor="#9AA8BA" stopOpacity="0" /></radialGradient>
    <radialGradient id="sango-rage"><stop offset="0" stopColor="#FF6A5A" stopOpacity=".7" /><stop offset=".45" stopColor="#FF2A2A" stopOpacity=".28" /><stop offset="1" stopColor="#FF2A2A" stopOpacity="0" /></radialGradient>
    <radialGradient id="sango-core"><stop offset="0" stopColor="#6FD3FF" /><stop offset=".5" stopColor="#1C86F2" /><stop offset="1" stopColor="#0F49B4" /></radialGradient>
    {cloth('sango-spar', ['#E9E5ED', '#AFA8B4', '#87808C'])}
    {cloth('sango-spar-far', ['#6E6A74', '#45424A'])}
    {cloth('sango-web', ['#23253A', '#191B2A', '#12131D'])}
    {cloth('sango-web-far', ['#171926', '#0E0F17'])}
    {cloth('sango-pane', ['#6A6EA6', '#565A8E', '#43477A'])}
    {cloth('sango-pane-far', ['#383B60', '#262944'])}
    {cloth('sango-tube', ['#7FD6FF', '#3FA8FF', '#2476EC'])}
    {tearing('sango-web-torn', '#1B1D2C', '#0A0B10')}
    {tearing('sango-web-torn-far', '#12141F', '#08090D')}
    {tearing('sango-pane-torn', '#54588C', '#0F1018')}
    {tearing('sango-pane-torn-far', '#2C2F4E', '#0A0B12')}
  </>
)
// O corpo mecânico do primeiro no cinza lilás das chapas; o cinza-escuro é o das ferragens dele.
const metals = (
  <>
    {ramp('cyber-armor', [[0, '#5A5964'], [0.3, '#2E2E37'], [0.75, '#1A1B21'], [1, '#101116']], true)}
    {ramp('cyber-armor-far', [[0, '#2A2A32'], [1, '#0C0D11']], true)}
    {ramp('sango-piston-recessed', [[0, '#8D8692'], [0.4, '#57535F'], [1, '#211F26']], true)}
    {ramp('sango-piston-recessed-far', [[0, '#494650'], [1, '#19181D']], true)}
    {ramp('sango-piston-rod', [[0, '#F2EFF5'], [0.45, '#AFA8B4'], [1, '#57535F']], true)}
    {ramp('sango-piston-rod-far', [[0, '#7E7A86'], [1, '#2D2B33']], true)}
    {ramp('cyber-frame', [[0, '#EDE9F0'], [0.4, '#A8A1AD'], [0.75, '#686270'], [1, '#3A3742']], true)}
    {ramp('cyber-frame-far', [[0, '#79747F'], [1, '#2C2A32']], true)}
  </>
)

/**
 * Pata numa postura baixa com a palma no chão: os ângulos do ombro ao nó dos dedos são os do Dragon; o pé fica plano, com o giro
 * do corpo (turn) descontado, e sobe lift até a sola parar no chão, com o cotovelo ou o joelho dobrando o que for preciso; ahead
 * o leva para a frente, para o joelho não furar o piso.
 */
const planted = ({ rest }: { rest: Pt[] }, angles: number[], turn: number, lift: number, ahead = 0): Pt[] => {
  const [root, elbow, ...foot] = fk(rest, [...angles, angleOf(rest[3], rest[4]) - turn])
  const [wrist, knuckle, tip] = foot.map((p) => add(add(p, polar(lift, -90 - turn)), polar(ahead, 180 - turn)))
  const bend = Math.sign((foot[0][0] - root[0]) * (elbow[1] - root[1]) - (foot[0][1] - root[1]) * (elbow[0] - root[0]))
  return [root, ik(root, wrist, dist(rest[0], rest[1]), dist(rest[1], rest[2]), bend), wrist, knuckle, tip]
}
const LYING = { front: planted(FRONT_LIMB, [55, 80, 95], 80, 7.9), hind: planted(HIND_LIMB, [120, -11, 152], 8, 10.8, 8) }
const crouched = (lift: number, ahead: number) => planted(HIND_LIMB, [120, -11, 152].map((deg) => deg - CRAWL_TILT), CRAWL_TILT, lift, ahead)
// A de lá fica mais atrás no giro do corpo, e por isso mais baixa.
const CROUCHED: Partial<Record<LimbSlot, Pt[]>> = { hind: crouched(5.7, 6), farHind: crouched(18.1, 18) }
const SLUMPED = planted(FRONT_LIMB, [104, 150, 180], -9.9, 16)
const lowPose = (part: BonePart, posture: Posture) => {
  const front = /ront$/.test(part)
  if (posture === 'rest') return part === 'tail' ? undefined : LYING[front ? 'front' : 'hind']
  if (posture === 'slump') return front ? SLUMPED : undefined
  return CROUCHED[part as LimbSlot]
}

function Drip({ from: [x, y] }: { from: Pt }) {
  const floor = GROUND + 1.2
  return (
    <g>
      <ellipse cx={x} cy={floor} rx={7} ry={1.2} fill="#12316F" stroke="#17171C" strokeWidth={0.4} /><ellipse cx={x - 1.4} cy={floor - 0.3} rx={3} ry={0.4} fill="#8FDCFF" opacity={0.7} />
      {!STILL && [0, 0.65].map((late) => (
        <circle key={late} cx={x} r={0.9} fill="#8FDCFF" stroke="#12316F" strokeWidth={0.3}><animate attributeName="cy" values={`${num(y)};${num(floor)}`} dur="1.3s" begin={`${late}s`} calcMode="spline" keyTimes="0;1" keySplines=".55 0 1 1" repeatCount="indefinite" /></circle>
      ))}
    </g>
  )
}

export const SANGOKI: CyberSuit = {
  name: 'Dragão cibernético III',
  className: 'sango-lair',
  pieces: SUIT_PIECES,
  bones: Array(5).fill('url(#sango-spar)'),
  farBones: Array(5).fill('url(#sango-spar-far)'),
  laid: true,
  briefSparks: true,
  gun: {
    Neck: ({ n, ...props }) => <Neck {...props} stage={n} layers={LAYERS} armored={n < SKULL.from} chin={n < CHIN_FALLS || n >= JAW.from} bare={(link) => n >= CARCASS_FALLS[link]} spent={(link) => n >= SCALE_FALLS[link]} />,
    Beam,
    Glare: ({ n }) => <Glare eye={EYE} red={n >= SKULL.from && eyeTone(n) !== eyeTone(0)} />,
    Over: () => <g data-slot="over" />,
    // O grupo vazio, sem transform, é o quadro da cena para a mira (turning.ts).
    Front: ({ armed }) => <><g data-slot="scene" /><Drones armed={armed} /></>,
    agenda: AGENDA,
  },
  // Um quarto menor que a do primeiro: com a crina e os chifres, no tamanho dela a cabeça pesava mais que o tronco.
  headFit: `translate(${pt(FIT.nape)}) scale(${FIT.scale}) translate(${pt([-FIT.from[0], -FIT.from[1]])})`,
  // A gola cobre o engate até cair. Sem a bomba, o óleo do distribuidor pinga do toco até a poça no chão.
  skeleton: { pose: lowPose, Root: ({ n, thorax, neck }) => n < GORGET[0].from ? null : (
    <>
      <g dangerouslySetInnerHTML={{ __html: drawn(rootJoint(thorax([366, 171]), neck([380, 170])), {}) }} />
      {n >= BURST && n < 17 && <Drip from={thorax(LEAK)} />}
    </>
  ) },
  wingArt,
  Wing,
  WingOver,
  metals,
  defs,
}
