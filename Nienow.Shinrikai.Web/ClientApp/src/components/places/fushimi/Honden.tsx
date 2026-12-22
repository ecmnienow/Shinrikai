import { noise, samples, shade, useDef, type Pt } from '../../battle/art'
import { mix, poly, seg } from '../fluelen/draw'
import { Bark, bark, Oni, oni, Ridge, type Surface } from './Bark'
import { along, draw, drift, flower, lerp, lower, many, range, SHADOW, strip, trace, type Face } from './romonDraw'
import { airy, p3, PALETTE, SNOW, SNOW_SHADE, type Season } from './layout'
import { oval } from './Trees'

/**
 * O salão principal (honden, 1499), atrás do corredor da esquerda e num patamar mais alto da encosta. Telhado nagare: a
 * água da frente desce longa e côncava do espigão ao beiral, e no meio dela o karahafu ergue o beiral em corcova. Como o
 * salão está bem à esquerda do olho, a profundidade o inclina para a direita e mostra a empena de leste inteira.
 */
const AXIS = -31.6
const HALF = 7.05
const [FRONT, CREST_Z, BACK] = [74, 80, 84.5]
const [EAVE, TOP, REAR_EAVE] = [13.35, 16.7, 14.2]
const at = (x: number, y: number, z: number) => p3([AXIS + x, y, z])
const facade: Face = (x, y) => at(x, y, FRONT)

const lift = (u: number) => 0.5 * Math.abs(u) ** 5
const water: Surface = (a, t) => {
  const u = a * 2 - 1
  return at(u * HALF, lerp(EAVE, TOP, t ** 1.35) + lift(u) * (1 - t) ** 2, lerp(FRONT, CREST_Z, t))
}
const CUT = lower(samples(40).map((a) => water(a, 0)), 6.4)
const ROOF = bark(water, CUT, { rows: 15, veins: 130, seed: 5600, slides: [{ a: 0.86, w: 0.13, t: 0.3 }] })
const SADDLE = along(at(-HALF + 0.1, TOP - 0.05, CREST_Z), at(HALF - 0.1, TOP - 0.05, CREST_Z), 12).map(([x, y], i): Pt => [x, y - 1.4 * ((i - 6) / 6) ** 2])
const CRESTS = SADDLE.filter((_, i) => i % 2 === 1).map(([x, y]): Pt => [x, y - 5.2])
const ONI = [-1, 1].map((d) => oni((u, v) => at(d * (HALF - 0.05 + u * 1.15), TOP - 0.1 + v * 1.15, CREST_Z), d))

/*
 * Beiral da frente: a testeira, as duas fiadas de caibros de ponta dourada, a terça e as mísulas em barco com os
 * kaerumata entre elas. O resto da fachada some atrás da cumeeira do corredor.
 */
const eaveAt = (dy: number) => (x: number): Pt => {
  const [px, py] = facade(x, EAVE + lift(x / HALF))
  return [px, py + 6.4 + dy]
}
const tips = (inset: number, dy: number, w: number, h: number) => many(range(-HALF + inset, HALF - inset, 0.33), (x) => {
  const [px, py] = eaveAt(dy)(x)
  return poly([[px - w / 2, py], [px + w / 2, py], [px + w / 2, py + h], [px - w / 2, py + h]])
})
const BAYS = range(-6, 6, 1.5)
const EAVES = {
  soffit: strip(CUT, 0, 7.5),
  fascia: strip(CUT, 0, 1.5),
  outer: tips(0.15, 1.7, 1.9, 1.7),
  inner: tips(0.32, 4.3, 1.6, 1.3),
  kioi: strip(CUT, 3.5, 4.2),
  purlin: strip(CUT, 6.4, 7.9),
  purlinLight: trace(lower(CUT, 6.7)),
  wall: poly([...lower(CUT, 7.5), facade(HALF, 8), facade(-HALF, 8)]),
  // Tudo o que o ar cobre abaixo da borda do telhado.
  veil: poly([...samples(40).map((a) => water(a, 0)), facade(HALF, 8), facade(-HALF, 8)]),
  posts: many(BAYS, (x) => poly([facade(x - 0.2, 8), facade(x + 0.2, 8), facade(x + 0.2, 12.3), facade(x - 0.2, 12.3)])),
  boats: many(BAYS, (x) => draw((u, v) => facade(x + u, 12.1 + v), 'M', [-0.6, 0.2], 'L', [0.6, 0.2], 'Q', [0.56, -0.08], [0.3, -0.1], 'L', [-0.3, -0.1], 'Q', [-0.56, -0.08], [-0.6, 0.2], 'Z')),
  frogs: many(BAYS.slice(1), (x) => draw((u, v) => facade(x - 0.75 + u, 11.75 + v), 'M', [-0.42, 0], 'Q', [-0.2, 0.4], [0, 0.42], 'Q', [0.2, 0.4], [0.42, 0], 'Z')),
}

/*
 * Empena de leste: a tábua hafu acompanha a queda curta de trás e a longa da frente; dentro, o reboco com a viga, o pilar
 * curto (taiheizuka) e a treliça, e no vértice o gegyo dourado.
 */
const frontVerge = samples(14).map((t) => water(1, t))
const backVerge = samples(10).map((t) => at(HALF, lerp(TOP, REAR_EAVE, 1 - (1 - t) ** 1.5), lerp(CREST_Z, BACK, t)))
const APEX = at(HALF, TOP, CREST_Z)
const inside = (t: number, y: number) => at(HALF, y, lerp(FRONT + 1.4, BACK - 0.6, t))
const GABLE = {
  field: poly([CUT[40], ...frontVerge, ...backVerge, inside(1, 11), facade(HALF, 11)]),
  // Frontão de tábuas em treliça (kitsune-goshi) acima da viga, e a janela no vão do meio.
  pediment: poly([...frontVerge.slice(5), ...backVerge.slice(0, 9), inside(0.95, 14.1), inside(0.16, 14.1)]),
  lattice: many([0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82], (t) => seg(inside(t, 14.2), inside(t, 16 - Math.abs(t - 0.52) * 4.4))) + many([14.6, 14.95, 15.45], (y) => seg(inside(0.2 + (y - 14.2) * 0.12, y), inside(0.9 - (y - 14.2) * 0.16, y))),
  window: poly([inside(0.26, 12.6), inside(0.41, 12.6), inside(0.41, 13.8), inside(0.26, 13.8)]),
  shade: strip([...frontVerge.slice(3), ...backVerge], 0, 5),
  corner: poly([inside(0, 11), inside(0.05, 11), inside(0.05, 13.75), inside(0, 13.75)]) + poly([inside(0, 12.5), inside(0.97, 12.5), inside(0.97, 12.25), inside(0, 12.25)]),
  // Fundo do beiral da frente, visto de lado antes da quina da parede.
  eaveSide: poly([CUT[40], frontVerge[3], inside(0, 13.75), inside(0, 11), facade(HALF, 11)]),
  beams: many([[14.05, 0.05, 0.97], [15.05, 0.3, 0.78]], ([y, a, b]) => poly([inside(a, y), inside(b, y), inside(b, y + 0.3), inside(a, y + 0.3)])),
  beamLight: many([[14.35, 0.05, 0.97], [15.35, 0.3, 0.78]], ([y, a, b]) => seg(inside(a, y), inside(b, y))),
  struts: many([0.22, 0.44, 0.58, 0.8], (t) => poly([inside(t - 0.025, 12.4), inside(t + 0.025, 12.4), inside(t + 0.025, 14.05), inside(t - 0.025, 14.05)])) + poly([inside(0.48, 14.35), inside(0.56, 14.35), inside(0.55, 15.05), inside(0.49, 15.05)]),
  bark: strip(backVerge, -2.8, 1.2),
  board: strip(backVerge, 1.2, 4) + strip(frontVerge.slice(4), 2.2, 4.8),
  boardLight: trace(lower(backVerge, 1.6)) + trace(lower(frontVerge.slice(4), 2.6)),
  metals: [frontVerge[7], backVerge[4], backVerge[8]].map(([x, y]): Pt => [x, y + 3.2]),
  gegyo: `M${APEX[0] - 2.4} ${APEX[1] + 3}h4.8q1.2 3 -1 4.2l-1.4 3.4l-1.4 -3.4q-2.2 -1.2 -1 -4.2Z`,
}

/*
 * Karahafu: côncavo nas pontas e em corcova no meio, saliente do beiral. O corte da casca é grosso e acompanha a curva;
 * debaixo dele vão a tábua preta de filete dourado e o tímpano com a viga em arco-íris (kōryō) e a fênix entalhada.
 */
const K_HALF = 4.3
const K_FOOT = 13.05
const K_RISE = 1.6
const kara = (w: number, dy = 0) => samples(36).map((t) => {
  const u = t * 2 - 1
  return at(u * w, K_FOOT + dy + K_RISE * ((1 + Math.cos(Math.PI * u)) / 2) ** 0.9 + 0.28 * Math.abs(u) ** 7, 73)
})
const ARC = kara(K_HALF)
const K: Face = (x, y) => at(x, K_FOOT + y, 73)
const KARA = {
  shadow: poly([...ARC.map(([x, y], i): Pt => [x + 5, y - 7 * Math.sin((i / 36) * Math.PI) ** 0.6]), ...lower(ARC, 2).reverse()]),
  bark: strip(ARC, -5.4, 1.4),
  layers: many([-4, -2.7, -1.4, -0.1], (dy) => trace(lower(ARC, dy))),
  lip: trace(lower(ARC, -5.4)),
  foot: trace(lower(ARC, 1.1)),
  board: strip(ARC, 1.4, 4.6),
  rim: trace(lower(ARC, 2)) + trace(lower(ARC, 4.2)),
  tips: many(range(-K_HALF + 0.3, K_HALF - 0.3, 0.3), (x) => {
    const [px, py] = ARC[Math.round(((x / K_HALF + 1) / 2) * 36)]
    return oval([px, py + 5.4], 0.7, 0.8)
  }),
  soffit: strip(ARC, 4.4, 8.4),
  tympanum: poly([...lower(ARC, 4.4).slice(6, 31), K(2.95, -4), K(-2.95, -4)]),
  beam: draw(K, 'M', [-2.9, 0.1], 'Q', [0, 0.62], [2.9, 0.1], 'L', [2.9, -0.28], 'Q', [0, 0.26], [-2.9, -0.28], 'Z'),
  beamLight: draw(K, 'M', [-2.9, 0.06], 'Q', [0, 0.58], [2.9, 0.06]),
  scrolls: many([-1, 1], (d) => draw(K, 'M', [d * 2.5, -0.06], 'C', [d * 2.1, 0.16], [d * 1.7, 0.12], [d * 1.8, -0.02], 'Q', [d * 1.95, -0.08], [d * 2, 0.04])),
  // Asas abertas e cauda da fênix sobre a viga.
  phoenix: many([-1, 1], (d) => draw(K, 'M', [0, 0.5], 'C', [d * 0.4, 0.95], [d * 0.9, 0.95], [d * 1.35, 0.6], 'Q', [d * 0.9, 0.72], [d * 0.75, 0.5], 'Q', [d * 0.4, 0.62], [0, 0.42], 'Z')),
  gegyo: draw(K, 'M', [-0.55, 1.16], 'L', [0.55, 1.16], 'Q', [0.8, 0.9], [0.34, 0.86], 'L', [0, 0.58], 'L', [-0.34, 0.86], 'Q', [-0.8, 0.9], [-0.55, 1.16], 'Z'),
  metals: [1, 9, 18, 27, 35].map((k) => ARC[k]).map(([x, y]): Pt => [x, y + 3]),
  pillars: many([-2.9, 2.9], (x) => poly([K(x - 0.2, -4), K(x + 0.2, -4), K(x + 0.2, -0.2), K(x - 0.2, -0.2)])),
  pillarLight: many([-2.9, 2.9], (x) => poly([K(x - 0.15, -4), K(x - 0.06, -4), K(x - 0.06, -0.2), K(x - 0.15, -0.2)])),
  pillarBands: many([-2.9, 2.9], (x) => poly([K(x - 0.23, -0.5), K(x + 0.23, -0.5), K(x + 0.23, -0.28), K(x - 0.23, -0.28)])),
  crest: poly([K(-0.4, K_RISE + 0.35), K(0.4, K_RISE + 0.35), K(0.46, K_RISE + 0.75), K(0, K_RISE + 0.98), K(-0.46, K_RISE + 0.75)]),
  crestBoss: K(0, K_RISE + 0.62),
}

function Facade({ s }: { s: Season }) {
  const [red, dark, gold] = [PALETTE.vermilion[s], PALETTE.vermilionDark[s], PALETTE.gold[s]]
  return (
    <g>
      <path d={EAVES.wall} fill={shade(dark, 0.6)} />
      <path d={EAVES.posts} fill={shade(red, 0.8)} />
      <path d={EAVES.frogs} fill={PALETTE.renji[s]} stroke={gold} strokeWidth="0.4" />
      <path d={EAVES.boats} fill={shade(red, 0.92)} />
      <path d={EAVES.soffit} fill={shade(dark, 0.5)} />
      <path d={EAVES.inner} fill={shade(gold, 0.82)} />
      <path d={EAVES.kioi} fill={shade(red, 0.75)} />
      <path d={EAVES.outer} fill={mix(gold, PALETTE.plaster[s], 0.4)} />
      <path d={EAVES.fascia} fill={red} />
      <path d={EAVES.purlin} fill={shade(red, 0.84)} />
      <path d={EAVES.purlinLight} fill="none" stroke={PALETTE.vermilionLight[s]} strokeWidth="0.5" opacity="0.7" />
    </g>
  )
}

function Gable({ s }: { s: Season }) {
  const [red, dark, gold] = [PALETTE.vermilion[s], PALETTE.vermilionDark[s], PALETTE.gold[s]]
  return (
    <g>
      <path d={GABLE.field} fill={mix(PALETTE.plaster[s], SHADOW, 0.46)} />
      <path d={GABLE.pediment} fill={shade(dark, 0.62)} />
      <path d={GABLE.lattice} fill="none" stroke={shade(red, 0.62)} strokeWidth="0.7" />
      <path d={GABLE.window} fill={shade(PALETTE.renji[s], 0.45)} stroke={shade(red, 0.62)} strokeWidth="0.7" />
      <path d={GABLE.eaveSide} fill={shade(dark, 0.55)} />
      <path d={GABLE.struts + GABLE.beams + GABLE.corner} fill={shade(red, 0.74)} />
      <path d={GABLE.beamLight} fill="none" stroke={shade(PALETTE.vermilionLight[s], 0.85)} strokeWidth="0.5" />
      <path d={GABLE.shade} fill={SHADOW} opacity="0.42" />
      <path d={GABLE.board} fill={shade(red, 0.88)} />
      <path d={GABLE.boardLight} fill="none" stroke={PALETTE.vermilionLight[s]} strokeWidth="0.5" />
      <path d={GABLE.bark} fill={shade(PALETTE.barkDark[s], 0.92)} />
      <path d={trace(lower(backVerge, -2.6))} fill="none" stroke={PALETTE.barkLight[s]} strokeWidth="0.7" opacity="0.7" />
      <path d={GABLE.gegyo} fill={gold} stroke={shade(dark, 0.6)} strokeWidth="0.4" />
      <path d={many(GABLE.metals, (p) => flower(p, 1.5, 6))} fill={gold} />
      {s === 3 && <path d={strip(backVerge, -5, -2.4)} fill={SNOW} />}
    </g>
  )
}

/*
 * Vão da frente, na penumbra do karahafu: as portas douradas de treliça, a cortina roxa recolhida, a shimenawa de viga a
 * viga e duas lanternas acesas. A cumeeira do corredor corta tudo a pouco mais de um metro abaixo da viga.
 */
const LEAF_XS = range(-2.1, 2.1, 1.05)
const rope = samples(24).map((t) => K(lerp(-2.7, 2.7, t), -0.36 - 0.24 * Math.sin(t * Math.PI)))
const SANCTUM = {
  doors: many(LEAF_XS, (x) => poly([K(x - 0.48, -4), K(x + 0.48, -4), K(x + 0.48, 0.1), K(x - 0.48, 0.1)])),
  lattice: many(LEAF_XS, (x) => many([-0.32, -0.16, 0, 0.16, 0.32], (k) => seg(K(x + k, -2), K(x + k, 0)))) + many([-0.75, -0.95, -1.15, -1.35], (y) => seg(K(-2.6, y), K(2.6, y))),
  frames: many(LEAF_XS, (x) => seg(K(x - 0.48, -2), K(x - 0.48, 0.1)) + seg(K(x + 0.48, -2), K(x + 0.48, 0.1))),
  curtain: draw(K, 'M', [-2.7, 0.3], 'L', [2.7, 0.3], 'L', [2.7, -0.95], 'Q', [2.3, -0.9], [2.1, -0.3], 'Q', [1, -0.52], [0, -0.3], 'Q', [-1, -0.52], [-2.1, -0.3], 'Q', [-2.3, -0.9], [-2.7, -0.95], 'Z'),
  folds: many([-2.52, -2.38, 2.38, 2.52], (x) => seg(K(x, -0.85), K(x * 0.96, -0.1))),
  rope: trace(rope),
  twist: many(rope.slice(1, -1), ([x, y]) => seg([x - 0.7, y + 0.8], [x + 0.7, y - 0.8])),
  shide: many([8, 12, 16], (k) => {
    const [x, y] = rope[k]
    return poly([[x - 0.9, y + 1], [x + 1, y + 1.6], [x + 0.5, y + 3.6], [x + 1.7, y + 4], [x + 1.1, y + 6], [x - 0.5, y + 5.4], [x, y + 3.8], [x - 1.4, y + 3.2]])
  }),
  lamps: many([-1.6, 1.6], (x) => draw((u, v) => K(x + u, -0.95 + v), 'M', [-0.12, -0.2], 'L', [0.12, -0.2], 'L', [0.14, 0.12], 'L', [-0.14, 0.12], 'Z')),
  lampCaps: many([-1.6, 1.6], (x) => draw((u, v) => K(x + u, -0.83 + v), 'M', [-0.22, 0], 'L', [0.22, 0], 'L', [0.05, 0.16], 'L', [0.05, 0.4], 'L', [-0.05, 0.4], 'L', [-0.05, 0.16], 'Z')),
  halos: many([-1.6, 1.6], (x) => oval(K(x, -0.98), 7, 6)),
  dusk: poly([K(-2.7, -0.75), K(-2.7, 0.3), K(2.7, 0.3), K(2.7, -0.75), K(0, -0.35)]),
}
function Sanctum({ s }: { s: Season }) {
  const gold = PALETTE.gold[s]
  return (
    <g>
      <path d={SANCTUM.doors} fill={mix(gold, '#3A1A10', 0.66)} />
      <path d={SANCTUM.lattice} fill="none" stroke={shade(gold, 0.72)} strokeWidth="0.4" />
      <path d={SANCTUM.frames} fill="none" stroke="#1C0C0A" strokeWidth="0.9" />
      <path d={SANCTUM.halos} fill="#FFC860" opacity="0.2" />
      <path d={SANCTUM.curtain} fill="#4E3266" />
      <path d={SANCTUM.folds} fill="none" stroke="#2C1A3E" strokeWidth="0.6" />
      <path d={SANCTUM.dusk} fill="#12080C" opacity="0.36" />
      <path d={SANCTUM.lampCaps} fill={shade(gold, 0.6)} />
      <path d={SANCTUM.lamps} fill="#FFE0A0" />
      <path d={SANCTUM.shide} fill="#F4F2EE" />
      <path d={SANCTUM.rope} fill="none" stroke="#C8A85E" strokeWidth="2" />
      <path d={SANCTUM.twist} fill="none" stroke="#7E6430" strokeWidth="0.5" />
    </g>
  )
}

function Karahafu({ s }: { s: Season }) {
  const [red, dark, gold] = [PALETTE.vermilion[s], PALETTE.vermilionDark[s], PALETTE.gold[s]]
  return (
    <g>
      <path d={KARA.shadow} fill={SHADOW} opacity="0.3" />
      <path d={KARA.tympanum} fill={shade(dark, 0.55)} />
      <path d={KARA.soffit} fill={shade(dark, 0.42)} opacity="0.8" />
      <Sanctum s={s} />
      <path d={KARA.pillars} fill={red} />
      <path d={KARA.pillarLight} fill={PALETTE.vermilionLight[s]} opacity="0.8" />
      <path d={KARA.pillarBands} fill={gold} />
      <path d={KARA.phoenix} fill={mix(gold, '#FFFFFF', 0.15)} />
      <path d={KARA.beam} fill={red} />
      <g fill="none">
        <path d={KARA.beamLight} stroke={PALETTE.vermilionLight[s]} strokeWidth="0.6" />
        <path d={KARA.scrolls} stroke={PALETTE.plaster[s]} strokeWidth="0.5" />
      </g>
      <path d={KARA.tips} fill={shade(gold, 0.9)} />
      <path d={KARA.board} fill={shade(PALETTE.black[s], 0.85)} />
      <path d={KARA.rim} fill="none" stroke={gold} strokeWidth="0.6" />
      <path d={KARA.bark} fill={PALETTE.bark[s]} />
      <g fill="none">
        <path d={KARA.layers} stroke={shade(PALETTE.barkDark[s], 0.7)} strokeWidth="0.5" opacity="0.8" />
        <path d={KARA.foot} stroke={PALETTE.barkLight[s]} strokeWidth="0.6" opacity="0.6" />
        <path d={KARA.lip} stroke={mix(PALETTE.barkLight[s], PALETTE.light[s], 0.45)} strokeWidth="1.1" />
      </g>
      <path d={KARA.gegyo} fill={gold} stroke={shade(gold, 0.5)} strokeWidth="0.4" />
      <path d={many(KARA.metals, (p) => flower(p, 1.9))} fill={gold} />
      <path d={many(KARA.metals, (p) => oval(p, 0.7, 0.7))} fill={shade(gold, 0.55)} />
      {s === 3 && (
        <g>
          <path d={strip(ARC, -9, -4.6)} fill={shade(SNOW_SHADE, 0.92)} />
          <path d={drift(lower(ARC, -6.2), 3, 5650)} fill={SNOW} />
        </g>
      )}
      <path d={KARA.crest} fill={PALETTE.barkDark[s]} />
      <path d={oval(KARA.crestBoss, 1.8, 1.8)} fill={gold} />
    </g>
  )
}

// Manchas de umidade que escorrem do pé do espigão, onde a casca nunca seca.
const DAMP = many(range(0, 13, 1), (i) => {
  const [a, w, len] = [noise(5660 + i) * 0.94, 0.012 + noise(5680 + i) * 0.03, 0.2 + noise(5700 + i) * 0.4]
  return poly([water(a, 0.97), water(a + w, 0.97), water(a + w * 0.8, 0.97 - len * 0.7), water(a + w * 0.4, 0.97 - len)])
})

export function Honden({ s }: { s: Season }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <linearGradient id={def.id('fi-honden-air')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={airy(PALETTE.air[s], s, 1)} stopOpacity="0.1" />
          <stop offset="1" stopColor={airy(PALETTE.air[s], s, 1)} stopOpacity="0.26" />
        </linearGradient>
      </defs>
      <Facade s={s} />
      <Gable s={s} />
      <Bark s={s} b={ROOF} />
      {s !== 3 && <path d={DAMP} fill={PALETTE.barkDark[s]} opacity="0.2" />}
      <Karahafu s={s} />
      <Ridge s={s} pts={SADDLE} k={10.5} crests={CRESTS} />
      {ONI.map((o, k) => <Oni key={k} s={s} o={o} k={12.5} />)}
      {/* O ar entre o salão e o portão. */}
      <path d={ROOF.body + GABLE.field + EAVES.veil} fill={def.url('fi-honden-air')} />
    </g>
  )
}
