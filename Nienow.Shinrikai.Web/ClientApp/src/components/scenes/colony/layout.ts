import type { CSSProperties } from 'react'
import { add, blob, polar, pt, type Pt } from '../../battle/art'

/*
 * Medidas e estado compartilhados pelas partes da colônia (Colony). O cilindro é visto ao longo do eixo a partir do
 * ponto de fuga V (a tampa do fundo); a rua corre na horizontal embaixo. À noite a luz vem de baixo e de dentro (janelas,
 * lanternas, a máquina de bebidas, o fogo) e o céu só dá o brilho frio das estrelas e da Terra; de dia, o sol entra
 * pelas janelas do cilindro, ao longo do eixo, e a luz cai do alto, de frente.
 */
export const V: Pt = [236, 60]
export const FAR_R = 900
export type Sector = [number, number]
export const OUR: Sector = [40, 140]
export const WINDOWS: Sector[] = [[140, 195], [245, 295], [345, 400]]
export const LANDS: Sector[] = [[195, 245], [295, 345]]
export const at = (r: number, deg: number) => add(V, polar(r, deg))
export const wedge = ([a0, a1]: Sector) => `M${pt(V)}L${pt(at(FAR_R, a0))}L${pt(at(FAR_R, (a0 + a1) / 2))}L${pt(at(FAR_R, a1))}Z`
export const arc = (r: number, [a0, a1]: Sector) => `M${pt(at(r, a0))}A${r} ${r} 0 0 1 ${pt(at(r, a1))}`
// Anéis do cilindro (ruas transversais, vigas das janelas): o raio cresce para perto como 1/distância.
export const RINGS = [14, 19, 26, 35, 48, 66, 92, 130, 185, 265, 380]
export const inFrame = ([x, y]: Pt) => x > -4 && x < 484 && y > -4 && y < 244

/*
 * Casario atrás da rua: x, largura, altura da parede, em que estrago (fração da vida perdida) pega fogo, e o que vendem
 * as que são comércio, escrito no noren curto da porta: 米 (arroz), 豆腐 (tofu), 薬 (remédios) e 茶 (chá).
 */
export const HOUSES: { x: number; wd: number; h: number; burn: number; pole?: boolean; sign?: string }[] = [
  { x: 150, wd: 46, h: 22, burn: 0.62, sign: '米' },
  { x: 194, wd: 38, h: 28, burn: 2, pole: true },
  { x: 230, wd: 50, h: 20, burn: 0.25, sign: '豆腐' },
  { x: 278, wd: 42, h: 26, burn: 2 },
  { x: 318, wd: 54, h: 22, burn: 0.8, pole: true, sign: '薬' },
  { x: 370, wd: 40, h: 30, burn: 0.45 },
  { x: 408, wd: 48, h: 21, burn: 2, sign: '茶' },
  { x: 454, wd: 40, h: 27, burn: 0.36, pole: true },
]
export const ROW = 192
export const PILLARS = [24, 96, 168, 240, 312, 384, 456]
export const RAIL_Y = 128
// Torre de vigia: base das duas pernas e a plataforma do sino.
export const TOWER = { x: 436, top: 86 }
// Meio-fio entre a calçada e a rua, e o fundo do quadro.
export const CURB = 214
export const BOTTOM = 244

// Rasgo no reboco da loja (Shop) que mostra a trama de bambu; o recorte dela fica nas defs do Colony.
export const KOMAI = blob([16, 86], 9, 5.4, 41, 0.5)

export const FLAMES = (x: number, y: number, k: number) =>
  `M${x - 6 * k} ${y}Q${x - 7 * k} ${y - 10 * k} ${x - 2 * k} ${y - 14 * k}Q${x - 2 * k} ${y - 8 * k} ${x} ${y - 7 * k}Q${x + 1 * k} ${y - 16 * k} ${x + 5 * k} ${y - 20 * k}Q${x + 5 * k} ${y - 11 * k} ${x + 7 * k} ${y - 8 * k}Q${x + 9 * k} ${y - 4 * k} ${x + 7 * k} ${y}Z`
/*
 * Varal de lanternas do matsuri, de poste a poste sobre a rua (Skyline): os dois vãos, o pedaço que pende do poste
 * quando o fio parte e onde cada lanterna fica; a rua (Wreck) usa as mesmas posições para os reflexos.
 */
export const quad = ([x0, y0]: Pt, [x1, y1]: Pt, [x2, y2]: Pt, t: number): Pt => [
  (1 - t) ** 2 * x0 + 2 * (1 - t) * t * x1 + t * t * x2,
  (1 - t) ** 2 * y0 + 2 * (1 - t) * t * y1 + t * t * y2,
]
export const SPANS: [Pt, Pt, Pt][] = [[[150, 124], [261, 150], [372, 120]], [[372, 120], [431, 136], [490, 122]]]
export const DANGLE: [Pt, Pt, Pt] = [[372, 120], [382, 132], [378, 156]]
export const LANTERNS = SPANS.flatMap((span, k) => Array.from({ length: k ? 7 : 13 }, (_, i) => ({ p: quad(...span, (i + 0.5) / (k ? 7 : 13)), k, i })))
export const delay = (i: number) => ({ '--i': i } as CSSProperties)

/**
 * Estado da cena numa faixa s com w, a fração da vida perdida: o alarme vale do despertar até a derrota, burning(from)
 * diz se o estrago já passou de from (e o fogo que vem com ele), e o fio do poste da direita parte com o tiroteio.
 */
export type Scene = { s: number; lure: boolean; sealed: boolean; w: number; alarm: boolean; day: boolean; burning: (from: number) => boolean; snapped: boolean }

export const sceneOf = (s: number, lure: boolean, sealed: boolean, w: number): Scene => {
  const burning = (from: number) => !lure && w >= from
  return { s, lure, sealed, w, alarm: !lure && s < 4, day: s === 4, burning, snapped: burning(0.4) }
}
