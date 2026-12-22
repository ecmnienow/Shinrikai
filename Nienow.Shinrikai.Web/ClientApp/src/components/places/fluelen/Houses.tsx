import { blob, noise, num, pt, shade, type Pt } from '../../battle/art'
import { add, DIR, H, lerp, mix, on, poly, quad, seg } from './draw'
import { PALETTE, SNOW, SNOW_SHADE, type Season } from './layout'

/**
 * Casas de Flüelen, usadas pela vila (atrás do trem) e pelo primeiro plano: a caixa de paredes e telhado de duas águas
 * alinhada à linha. O sol vem da esquerda, um pouco por trás: a parede da esquerda e a água da esquerda do telhado
 * ficam acesas, a frente fica na sombra e a casa joga a sombra no chão para a direita e para a frente. O detalhe
 * acompanha o tamanho (as casas pequenas do fundo só têm os vãos escuros) e as de cima, mais longe, esmaecem na bruma.
 */

// Vãos de uma face: n colunas por rows andares, acima do soco (from). A grade é a mesma que a noite usa para acender as janelas.
function openings(o: Pt, axis: Pt, len: number, n: number, rows: number, h: number, from: number, skip?: (r: number, i: number) => boolean) {
  const fh = (h - from) / rows
  const ww = Math.min((len / n) * 0.42, fh * 0.42)
  const cells = Array.from({ length: rows * n }, (_, k) => ({ r: Math.floor(k / n), i: k % n }))
    .filter(({ r, i }) => !skip?.(r, i))
    .map(({ r, i }) => ({ r, u: (len * (i + 0.5)) / n, v: from + fh * (r + 0.24), top: from + fh * (r + 0.76) }))
  return {
    cells,
    ww,
    frame: cells.map((c) => quad(o, axis, c.u - ww / 2 - 0.35, c.u + ww / 2 + 0.35, c.v - 0.35, c.top + 0.35)).join(''),
    glass: cells.map((c) => quad(o, axis, c.u - ww / 2, c.u + ww / 2, c.v, c.top)).join(''),
    // Céu refletido na metade de cima da vidraça.
    sky: cells.map((c) => quad(o, axis, c.u - ww / 2, c.u + ww / 2, c.v + (c.top - c.v) * 0.55, c.top)).join(''),
    cross: cells.map((c) => seg(on(o, axis, c.u, c.v), on(o, axis, c.u, c.top))).join(''),
    sill: cells.map((c) => quad(o, axis, c.u - ww / 2 - 0.6, c.u + ww / 2 + 0.6, c.v - 0.7, c.v - 0.2)).join(''),
    shutters: cells.map((c) => quad(o, axis, c.u - ww - 0.4, c.u - ww / 2 - 0.4, c.v, c.top) + quad(o, axis, c.u + ww / 2 + 0.4, c.u + ww + 0.4, c.v, c.top)).join(''),
    flowers: cells.filter((c) => c.r < 2).map((c) => quad(o, axis, c.u - ww / 2 - 0.4, c.u + ww / 2 + 0.4, c.v - 1.5, c.v - 0.4)).join(''),
  }
}

/*
 * Casa: caixa de base p (canto da frente à esquerda), largura w de lado, fundo d ao longo da linha e altura h, com
 * telhado de duas águas de cumeeira no sentido do fundo (o oitão para quem olha). Vê-se a frente, o lado esquerdo, a
 * água da esquerda do telhado e um fio da outra, na sombra. Com turn a casa fica virada: a cumeeira corre de lado, a
 * água da frente desce para quem olha e o oitão fica no lado esquerdo. Quatro jeitos:
 * - stucco: alvenaria rebocada, soco de pedra, persianas;
 * - chalet: térreo rebocado e o andar de cima de tábuas escurecidas, a sacada de madeira e o beiral largo;
 * - hotel: mais andares, a placa com o nome na frente e o toldo do terraço;
 * - barn: o celeiro, de soco alto de pedra e tabuado vertical, com as frestas no oitão, a porta do estábulo embaixo e o
 *   portão do feno no lado, onde chega a rampa.
 * Sem tone, a cor do telhado sai da posição: telha velha, telha nova, madeira escurecida ou fibrocimento cinza.
 * bracket, dormers e painted ficaram do desenho antigo e não aparecem mais.
 */
export type House = {
  p: Pt
  w: number
  d: number
  h: number
  roof: number
  wall: string
  tone?: string
  rows?: number
  shutters?: string
  flat?: boolean
  kind?: 'stucco' | 'chalet' | 'hotel' | 'barn'
  sign?: string
  awning?: string
  chimney?: boolean
  flowers?: boolean
  door?: boolean
  shop?: string
  bracket?: boolean
  dormers?: number
  painted?: string
  turn?: boolean
}
const WOOD = ['#8A5A38', '#845434', '#7E5030', '#6E4C38']
const BARN = ['#7E5638', '#724E32', '#6E4A32', '#624838']
const ROOFS = ['#6E3C30', '#7C4636', '#58382E', '#56545A', '#6C4A3A']
const GLASS = ['#4E5C6C', '#465868', '#50525C', '#5A6676']
const STONE = '#A8A094'
const COOL = '#56688A'

export function HouseBox({ house, s }: { house: House; s: Season }) {
  const { p, w, d, h, roof, wall, tone, rows = 2, shutters, flat, kind = 'stucco', sign, awning, chimney = w > 20 && kind !== 'barn', flowers, door = true, shop, turn } = house
  const barn = kind === 'barn'
  const chalet = kind === 'chalet'
  const winter = s === 3
  const fine = w >= 28
  const p1 = add(p, [w, 0])
  const back = add(p, DIR, d)
  const [t0, t1, t3] = [add(p, [0, -h]), add(p1, [0, -h]), add(back, [0, -h])]
  const over = chalet || barn ? 2.6 : 1.4
  const eave: Pt = [-over, over * 0.35]
  // Água que se vê, do beiral a0-a1 à cumeeira b0-b1: a da esquerda, acesa, ou, na casa virada, a da frente.
  const apex = turn ? add(add(t0, DIR, d / 2), [0, -roof]) : add(t0, [w / 2, -roof])
  const e1 = add(t1, [over, over * 0.35])
  const [a0, a1, b0, b1] = turn
    ? [add(t0, [-over * 0.5, over * 0.35]), e1, add(apex, [-over * 0.5, 0]), add(apex, [w + over, 0])]
    : [add(t0, eave), add(add(t0, eave), DIR, d + over), add(apex, DIR, -over * 0.4), add(apex, DIR, d + over)]
  const verge = turn ? [a0, b0, add(t3, [-over * 0.5, over * 0.35])] : [a0, b0, e1]
  const roofColor = tone != null ? shade(tone, 0.8) : ROOFS[Math.abs(Math.round(p[0] * 0.37 + p[1] * 0.61 + w)) % ROOFS.length]
  const lit = winter ? (turn ? '#E2E9F3' : SNOW) : shade(roofColor, turn ? 0.94 : 1.16)
  const dark = winter ? SNOW_SHADE : shade(roofColor, 0.56)
  const sun = mix(wall, '#FFF4D8', 0.45)
  const face = mix(shade(wall, 0.74), COOL, winter ? 0.26 : 0.2)
  const wood = chalet ? WOOD[s] : BARN[s]
  const woodFace = mix(shade(wood, 0.68), COOL, 0.16)
  const socle = barn ? h * 0.4 : Math.min(2.4, h * 0.1)
  const timber = chalet ? h * 0.52 : socle
  const nf = Math.max(2, Math.round(w / 7))
  const front = openings(p, H, w, nf, rows, h, socle, (r, i) => (door && r === 0 && i === Math.floor(nf / 2)) || (!!shop && r === 0))
  const side = openings(p, DIR, d, Math.max(2, Math.round(d / 7)), rows, h, socle)
  const shutter = shutters ?? (chalet ? '#3E6A40' : undefined)
  const doorH = Math.min(8, (h / rows) * 0.78)
  // Ponto da água que se vê: u ao longo do beiral, t do beiral (0) à cumeeira (1).
  const slope = (u: number, t: number) => lerp(lerp(a0, a1, u), lerp(b0, b1, u), t)
  const chim = slope(0.42 + noise(w + p[0]) * 0.2, 0.62)
  const fade = Math.max(0, Math.min(0.18, (428 - p[1]) / 220))
  const cast: Pt = [h * 0.5, h * 0.13]
  return (
    <g>
      {/* Sombra no chão, para a direita e para a frente. */}
      <path d={poly([p, add(p, cast), add(p1, cast), add(add(p1, DIR, d), cast), add(p1, DIR, d)])} fill={winter ? '#6A84B0' : '#0C2016'} opacity={winter ? 0.36 : 0.38} />

      {/* Paredes: o lado esquerdo ao sol, a frente na sombra clara, o soco de pedra. */}
      <path d={poly([p, back, t3, t0])} fill={sun} />
      <path d={poly([p, p1, t1, t0])} fill={face} />
      <path d={quad(p, DIR, 0, d, 0, socle)} fill={winter ? '#D4D9E0' : STONE} />
      <path d={quad(p, H, 0, w, 0, socle)} fill={mix(shade(STONE, 0.8), COOL, 0.16)} />
      {barn && fine && (
        <path d={Array.from({ length: Math.floor(socle / 1.6) }, (_, k) => seg(on(p, H, 0, (k + 1) * 1.6), on(p, H, w, (k + 1) * 1.6))).join('')
          + Array.from({ length: Math.floor(w / 3) }, (_, k) => seg(on(p, H, k * 3 + (k % 2) * 1.4, 0), on(p, H, k * 3 + (k % 2) * 1.4, socle))).join('')} stroke={shade(STONE, 0.6)} strokeWidth={0.25} opacity={0.7} />
      )}
      {(chalet || barn) && (
        <g>
          <path d={quad(p, DIR, 0, d, timber, h)} fill={shade(wood, 1.1)} />
          <path d={quad(p, H, 0, w, timber, h)} fill={woodFace} />
          {/* Tábuas: deitadas no chalé, em pé no celeiro. */}
          {chalet && <path d={Array.from({ length: Math.round((h - timber) / 1.6) }, (_, k) => seg(on(p, H, 0, timber + k * 1.6), on(p, H, w, timber + k * 1.6)) + seg(on(p, DIR, 0, timber + k * 1.6), on(p, DIR, d, timber + k * 1.6))).join('')} stroke={shade(wood, 0.6)} strokeWidth={0.25} />}
          {barn && <path d={Array.from({ length: Math.round(w / 1.5) }, (_, k) => seg(on(p, H, k * 1.5, timber), on(p, H, k * 1.5, h))).join('')
            + Array.from({ length: Math.round(d / 1.5) }, (_, k) => seg(on(p, DIR, k * 1.5, timber), on(p, DIR, k * 1.5, h))).join('')} stroke={shade(wood, 0.56)} strokeWidth={0.3} opacity={0.8} />}
        </g>
      )}
      {barn && (
        <g>
          {/* Portão do feno no lado, com a rampa de terra, e a porta de duas folhas do estábulo na frente. */}
          <path d={quad(p, DIR, d * 0.32, d * 0.68, timber, timber + (h - timber) * 0.82)} fill={shade(wood, 0.6)} />
          <path d={seg(on(p, DIR, d * 0.5, timber), on(p, DIR, d * 0.5, timber + (h - timber) * 0.82))} stroke={shade(wood, 0.36)} strokeWidth={0.4} />
          {s !== 0 && <path d={quad(p, DIR, d * 0.34, d * 0.66, timber + (h - timber) * 0.64, timber + (h - timber) * 0.8)} fill="#CDB874" />}
          <path d={poly([on(p, DIR, d * 0.3, timber), on(p, DIR, d * 0.7, timber), add(on(p, DIR, d * 0.76, 0), [-h * 0.5, 1]), add(on(p, DIR, d * 0.24, 0), [-h * 0.5, 1])])} fill={winter ? '#E6ECF4' : '#9C9070'} />
          <path d={quad(p, H, w * 0.3, w * 0.7, 0, socle * 0.86)} fill="#40301F" />
          <path d={seg(on(p, H, w / 2, 0), on(p, H, w / 2, socle * 0.86))} stroke="#2E2018" strokeWidth={0.4} />
          {[0.14, 0.86].map((u) => <path key={u} d={quad(p, H, w * u - 0.9, w * u + 0.9, socle * 0.45, socle * 0.75)} fill="#2E3036" />)}
        </g>
      )}

      {/* Telhado. */}
      {flat ? (
        <g>
          <path d={poly([add(t0, [-over, 0]), add(t1, [over, 0]), add(add(t1, DIR, d), [over, 0]), add(t3, [-over, 0])])} fill={winter ? SNOW : shade(roofColor, 1.1)} />
          <path d={seg(add(t0, [-over, 0]), add(t1, [over, 0])) + seg(add(t0, [-over, 0]), add(t3, [-over, 0]))} stroke={shade(wall, 0.7)} strokeWidth={0.8} />
        </g>
      ) : (
        <g>
          {/* Oitão (na frente ou, na casa virada, no lado ao sol) e a sombra do beiral no alto das paredes. */}
          <path d={poly([t0, apex, turn ? t3 : t1])} fill={chalet || barn ? (turn ? shade(wood, 1.1) : woodFace) : turn ? sun : face} />
          <path d={turn ? quad(p, H, 0, w, h - Math.min(3, h * 0.14), h) : poly([t0, apex, t1, add(t1, [0, 1.6]), add(apex, [0, 2.2]), add(t0, [0, 1.6])]) + quad(p, DIR, 0, d, h - Math.min(2.4, h * 0.12), h)} fill="#1E2430" opacity={0.2} />
          {!turn && <path d={poly([b0, e1, add(e1, DIR, d + over), b1])} fill={dark} />}
          {(chalet || barn) && fine && !turn && <path d={Array.from({ length: Math.round(w / 1.6) }, (_, k) => {
            const x = t0[0] + (k + 0.5) * 1.6
            return `M${num(x)} ${num(t0[1])}V${num(t0[1] - roof * (1 - Math.abs(x - apex[0]) / (w / 2)))}`
          }).join('')} stroke={shade(wood, 0.56)} strokeWidth={0.3} />}
          {barn && !turn && <path d={[-1, 1].map((k) => quad(t0, H, w / 2 + k * 1.6 - 0.4, w / 2 + k * 1.6 + 0.4, 1.4, roof * 0.5)).join('')} fill="#1E1A16" />}
          {!barn && !turn && roof > 7 && <path d={quad(t0, H, w / 2 - 1.2, w / 2 + 1.2, roof * 0.2, roof * 0.2 + 2.6)} fill={GLASS[s]} />}
          <path d={poly([a0, b0, b1, a1])} fill={lit} />
          {/* A água clareia para a cumeeira e escurece no beiral; as fiadas de telha só de perto. */}
          <path d={poly([slope(0, 0.6), b0, b1, slope(1, 0.6)])} fill={winter ? '#FFFFFF' : shade(roofColor, 1.4)} opacity={winter ? 0.7 : 0.32} />
          <path d={poly([a0, slope(0, 0.22), slope(1, 0.22), a1])} fill={winter ? SNOW_SHADE : shade(roofColor, 0.7)} opacity={0.4} />
          {fine && !winter && <path d={Array.from({ length: Math.round(roof / 1.5) }, (_, k) => seg(slope(0, (k + 1) / (Math.round(roof / 1.5) + 1)), slope(1, (k + 1) / (Math.round(roof / 1.5) + 1)))).join('')} stroke={shade(roofColor, 0.72)} strokeWidth={0.3} opacity={0.6} />}
          {/* Testeira do oitão, mais larga e escura no chalé, e a linha da cumeeira. */}
          <path d={`M${verge.map(pt).join('L')}`} stroke={winter ? '#EEF3F9' : chalet || barn ? shade(wood, 0.5) : shade(roofColor, 0.5)} strokeWidth={chalet ? 1.1 : 0.8} fill="none" strokeLinejoin="round" />
          {winter && <path d={`M${verge.map((v) => pt(add(v, [0, 1]))).join('L')}`} stroke={shade(roofColor, 0.5)} strokeWidth={0.5} fill="none" />}
          <path d={seg(b0, b1)} stroke={winter ? '#FFFFFF' : shade(roofColor, 0.56)} strokeWidth={0.7} />
          <path d={seg(a0, a1)} stroke={winter ? '#9FB2CC' : shade(roofColor, 0.46)} strokeWidth={0.7} />
          {chimney && (
            <g>
              <path d={poly([chim, add(chim, [2.6, 0]), add(chim, [2.6, -4.6]), add(chim, [0, -4.6])])} fill={winter ? '#CFCBC6' : '#C2B8AC'} />
              <path d={poly([add(chim, [1.7, 0]), add(chim, [2.6, 0]), add(chim, [2.6, -4.6]), add(chim, [1.7, -4.6])])} fill="#2A2E3A" opacity={0.3} />
              <path d={poly([add(chim, [-0.5, -4.6]), add(chim, [3.1, -4.6]), add(chim, [3.1, -5.4]), add(chim, [-0.5, -5.4])])} fill={winter ? SNOW : '#5A5250'} />
              {/* Fumaça da lenha no inverno, subindo devagar e deitando para o lago no ar parado. */}
              {winter && <path d={[0, 1, 2].map((i) => blob(add(chim, [1.4 + i * 1.6, -7.4 - i * 3.2]), 1.5 + i * 0.9, 1.3 + i * 0.6, Math.round(w * 7) + i, 0.35)).join('')} fill="#EEF1F6" opacity={0.6} />}
              {winter && <path d={[3, 4, 5, 6].map((i) => blob(add(chim, [1 + i * 2.6, -8.6 - i * 2.8]), 2 + i * 1.1, 1.4 + i * 0.6, Math.round(w * 7) + i, 0.4)).join('')} fill="#EEF1F6" opacity={0.3} />}
            </g>
          )}
          {/* A neve que escorrega e fica pendurada no beiral, em ondas. */}
          {winter && <path d={`M${pt(a0)}${Array.from({ length: 5 }, (_, k) => `Q${pt(add(lerp(a0, a1, (k + 0.5) / 5), [-0.3, 1.2 + noise(k + w) * 0.9]))} ${pt(lerp(a0, a1, (k + 1) / 5))}`).join('')}Z`} fill={SNOW} />}
        </g>
      )}

      {/* Janelas: de perto com o caixilho, o peitoril e as persianas; de longe só o vão. */}
      {!barn && (
        <g>
          {fine && <path d={front.frame} fill={shade(wall, 1.04)} />}
          <path d={front.glass} fill={GLASS[s]} />
          <path d={side.glass} fill={shade(GLASS[s], 1.16)} />
          {fine && <path d={front.sky + side.sky} fill="#9FB6CC" opacity={0.45} />}
          {fine && <path d={front.cross} stroke={shade(wall, 1.04)} strokeWidth={0.3} />}
          {fine && <path d={front.sill + side.sill} fill={winter ? SNOW : shade(wall, 0.82)} />}
          {shutter && fine && <path d={front.shutters} fill={mix(shade(shutter, 0.86), COOL, 0.12)} />}
          {shutter && fine && <path d={side.shutters} fill={mix(shutter, wall, 0.2)} />}
          {fine && (flowers || chalet) && (s === 1 || s === 0) && <path d={front.flowers} fill={s === 1 ? '#C8404A' : '#5E8A44'} opacity={0.85} />}
        </g>
      )}

      {/* Vitrine da loja no térreo: o vidro largo e o letreiro em cima. */}
      {shop && (
        <g>
          <path d={quad(p, H, w * 0.08, w * 0.92, socle, socle + 5.4)} fill={shade(GLASS[s], 0.85)} />
          <path d={quad(p, H, w * 0.08, w * 0.92, socle + 3.4, socle + 5.4)} fill="#9FB6CC" opacity={0.35} />
          <path d={quad(p, H, w * 0.08, w * 0.92, socle + 5.4, socle + 6.8)} fill={mix(shop, wall, 0.2)} />
        </g>
      )}

      {/* Porta da frente com a verga e o degrau. */}
      {door && !barn && (
        <g>
          <path d={quad(p, H, w / 2 - 2.2, w / 2 + 2.2, 0, doorH)} fill="#54382A" />
          <path d={quad(p, H, w / 2 - 2.8, w / 2 + 2.8, doorH, doorH + 0.7)} fill={shade(wall, 0.82)} />
          <path d={quad(p, H, w / 2 - 3, w / 2 + 3, -0.6, 0.2)} fill={winter ? SNOW : '#9E988E'} />
        </g>
      )}

      {/* Sacada de madeira do chalé, que dobra a esquina, com a sombra que ela joga no reboco. */}
      {chalet && (
        <g>
          <path d={quad(p, H, 0, w, timber - 2.6, timber - 0.6)} fill="#1E2430" opacity={0.2} />
          <path d={quad(p, DIR, -0.6, d, timber - 0.6, timber + 2.8)} fill={shade(wood, 0.96)} />
          <path d={quad(p, H, -0.6, w + 0.6, timber - 0.6, timber + 2.8)} fill={shade(wood, 0.7)} />
          <path d={seg(on(p, DIR, d, timber + 2.8), on(p, H, -0.6, timber + 2.8)) + seg(on(p, H, -0.6, timber + 2.8), on(p, H, w + 0.6, timber + 2.8))} stroke={winter ? SNOW : shade(wood, 1.24)} strokeWidth={0.6} />
          {fine && <path d={Array.from({ length: Math.round(w / 1.5) }, (_, k) => seg(on(p, H, (k + 0.5) * 1.5, timber - 0.4), on(p, H, (k + 0.5) * 1.5, timber + 2.6))).join('')} stroke={shade(wood, 0.5)} strokeWidth={0.3} />}
        </g>
      )}
      {sign && (
        <g>
          <path d={quad(p, H, w * 0.12, w * 0.88, h - 3.6, h - 0.6)} fill={shade(wall, 1.02)} stroke={shade(wall, 0.7)} strokeWidth={0.3} />
          <text x={p[0] + w / 2} y={p[1] - h + 2.8} fontSize={Math.min(2.8, w / (sign.length * 0.8))} fontFamily="Georgia, serif" fontWeight="bold" fill="#3A3A42" textAnchor="middle" letterSpacing="0.2">{sign}</text>
        </g>
      )}
      {awning && !winter && (
        <g>
          <path d={poly([on(p, H, -1, socle + 7), on(p, H, w + 1, socle + 7), on(p, H, w + 2, socle + 4.4), on(p, H, -2, socle + 4.4)])} fill={mix(awning, wall, 0.25)} />
          <path d={quad(p, H, -2, w + 2, socle + 2.6, socle + 4.4)} fill="#1E2430" opacity={0.2} />
        </g>
      )}

      {/* Bruma da distância por cima da casa inteira. */}
      {fade > 0 && (
        <g opacity={fade} fill={PALETTE.haze[s]}>
          <path d={poly([p, p1, t1, t0])} />
          <path d={poly([p, back, t3, t0])} />
          {!flat && <path d={poly([a0, b0, b1, a1])} />}
          {!flat && <path d={poly([t0, apex, turn ? t3 : t1])} />}
        </g>
      )}
    </g>
  )
}
