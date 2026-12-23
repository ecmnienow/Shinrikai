import { add, at, noise, num, polar, pt, useDef, type Pt } from '../../battle/art'
import { EDGE, GOLD, KARAGINU, KASANE, UCHIKI } from './look'

/*
 * Jūnihitoe da Tamamo, de trás para a frente: o mo branco arrastando, a manga de lá, o hakama, o uchiki lavanda, o
 * karaginu de brocado vermelho e as mangas de cá. Luz: o luar frio vem do alto à esquerda e acende os ombros, as cristas
 * das dobras e a borda de cima das mangas; a luz quente do jardim (fogueira e kitsunebi), baixa e à esquerda, doura a
 * borda esquerda de cada peça. O peso da seda puxa tudo para baixo: as dobras nascem estreitas no ombro e na cintura e
 * se abrem até a barra, onde o tecido amontoa no chão.
 *
 * O brocado é tecido, não estampado: a trama de losangos (hishi) corre em diagonal no fundo, as karahana ficam em
 * fileiras desencontradas, presas por flores miúdas de quatro pétalas nos nós, e cada pétala tem o fio de ouro com brilho
 * do lado da luz. Para manter poucos nós, cada camada (trama, pétalas, veios, brilhos) é um path só, gerado aqui.
 */

export const ROBE = 'M342 118C330 121 319 128 313 140C306 168 300 206 293 244C289 266 283 286 276 300H432C426 276 420 248 415 218C410 186 404 156 398 136C392 125 380 119 366 118L352 134Z'
const KARAGINU_BODY = 'M342 118C330 121 319 128 313 140C309 160 306 182 304 204C330 212 380 214 413 206C409 180 404 154 398 136C392 125 380 119 366 118L352 134Z'
const MO = 'M396 196C420 214 452 238 492 260C524 278 552 290 578 298L580 301H410L404 250Z'
const HAKAMA = 'M282 288C300 284 340 284 372 286L436 288C448 292 452 297 450 301H264C264 295 272 290 282 288Z'
const FAR_HEM = 'M388 252C404 256 422 254 432 246'
const FAR_SLEEVE = 'M392 132C406 140 414 160 418 184C422 208 426 228 430 246C422 254 404 256 390 252C386 230 384 200 386 170Z'
// Seigaiha (ondas) na barra branca do mo.
export const WAVES = [[452, 288], [478, 292], [504, 295], [530, 297], [466, 278], [492, 284], [440, 278]]
  .map(([x, y]) => `M${x - 7} ${y}a7 7 0 0 1 14 0m-3 0a4 4 0 0 0 -8 0`).join('')
// Folhinhas estampadas no kimono lavanda.
export const LEAF = 'M0 0Q3 -4 7 -2Q4 2 0 0Z'
const LEAF_SPOTS: Pt[] = [[318, 228], [342, 246], [370, 232], [396, 248], [332, 272], [360, 266], [388, 282], [410, 226], [312, 288], [406, 266]]
// Cada folhinha do uchiki é um raminho tecido: o talo e três folhas (a do meio maior), girado pela posição.
const sprig = ([x, y]: Pt, i: number) => {
  const a = noise(i + 90) * 360
  const leaf = (len: number, b: number) => {
    const tip = add([x, y], polar(len, a + b))
    const mid = add([x, y], polar(len * 0.55, a + b))
    return `M${x} ${y}Q${pt(add(mid, polar(len * 0.3, a + b - 90)))} ${pt(tip)}Q${pt(add(mid, polar(len * 0.3, a + b + 90)))} ${x} ${y}Z`
  }
  return leaf(7, 0) + leaf(5, -50) + leaf(5, 50)
}
const sprigStems = LEAF_SPOTS.map(([x, y], i) => `M${x} ${y}l${pt(polar(4, noise(i + 90) * 360 + 180))}`).join('')
const sprigsOf = (odd: boolean) => LEAF_SPOTS.map((p, i) => ((i % 2 === 1) === odd ? sprig(p, i) : '')).join('')
// Nervura do meio de cada folha, na direção do raminho.
const sprigRibs = LEAF_SPOTS.map(([x, y], i) => `M${x} ${y}l${pt(polar(6, noise(i + 90) * 360))}`).join('')
const SLEEVE_MOUTH = 'M302 146C298 152 296 160 296 170C294 196 294 222 298 246'
// Passa das bordas da manga, que recorta as pontas das faixas.
const SLEEVE_TOP = 'M306 148.6C316 150.6 328 153.6 340 156.4C348 158.2 356 159.6 364 160.6'
// A manga do braço do leque é uma peça à parte, pendurada no antebraço: em repouso cai baixa, com a borda de cima na
// altura do pulso e a gola à mostra acima dela. Ao erguer a mão ela gira para cima (pivô no canto de dentro, TamamoNoMae.css), cobre a
// gola e fica atravessada no antebraço. A bainha é a borda de fora, a abertura larga do kimono, do pulso até o pé.
const SWING_SLEEVE = 'M300 198C318 193 340 188 358 185C366 205 373 236 371 267C346 260 320 252 296 245C295 230 296 214 300 198Z'
const SWING_MOUTH = 'M358 185C366 205 373 236 371 267'
// Na isca a manga de lá é uma só: sobe com o antebraço até a mão e pende embaixo dele. A bainha desce do pulso pela
// borda da frente, com o mesmo comprimento da manga do leque.
const LEFT_SLEEVE = 'M396 149C408 156 418 170 422 190C425 206 424 220 419 230C412 235 402 235 393.6 230.8C388 207 387 180 391 157Z'
const LEFT_SLEEVE_MOUTH = 'M396 149L391 157C387 180 388 207 393.6 230.8'

// Cores da luz: o luar frio, o reflexo quente do jardim e a sombra funda do carmim e da lavanda.
const MOONLIT = '#E6E4FF'
const WARM = '#FFC07A'
const CRIMSON_DEEP = '#4A0A14'
const CRIMSON_LIT = '#D2485C'
const LAVENDER_DEEP = '#4E3E70'
const LAVENDER_LIT = '#E2D8F6'
const SILK_SHADE = '#8E94B8'

// ——— Brocado do karaginu ———

// Trama de losangos (hishi): as duas famílias de diagonais na área (x0, y0, largura, altura), com passo p.
const lattice = (x0: number, y0: number, w: number, h: number, p: number) => {
  let d = ''
  for (let k = -h; k < w; k += p) d += `M${x0 + k} ${y0}l${h} ${h}M${x0 + k + h} ${y0}l${-h} ${h}`
  return d
}
// Karahana em fileiras desencontradas sobre a área (x0, y0, largura, altura): passo dx, dy, escala por linha.
const motifGrid = (x0: number, y0: number, w: number, h: number, dx: number, dy: number): [number, number, number, number][] => {
  const out: [number, number, number, number][] = []
  for (let row = 0, y = y0; y < y0 + h; row++, y += dy) {
    for (let x = x0 + (row % 2 ? dx / 2 : 0); x < x0 + w; x += dx) out.push([x, y, 0.78 + noise(row * 13 + x) * 0.14, row * 11 + x * 0.3])
  }
  return out
}
// Nós da trama entre as karahana: as florzinhas de quatro pétalas (hanabishi).
const nodeGrid = (x0: number, y0: number, w: number, h: number, dx: number, dy: number): Pt[] => {
  const out: Pt[] = []
  for (let row = 0, y = y0 + dy / 2; y < y0 + h; row++, y += dy) {
    for (let x = x0 + (row % 2 ? 0 : dx / 2); x < x0 + w; x += dx) out.push([x, y])
  }
  return out
}
// Pétalas da karahana (oito, ponta fina), veio do meio de cada uma, fio de ouro aceso do lado do luar e o miolo.
const petals = (spots: [number, number, number, number][]) => spots.map(([x, y, s, r]) => Array.from({ length: 8 }, (_, k) => {
  const a = k * 45 + r
  return `M${x} ${y}Q${pt(add([x, y], polar(4 * s, a - 22)))} ${pt(add([x, y], polar(7 * s, a)))}Q${pt(add([x, y], polar(4 * s, a + 22)))} ${x} ${y}Z`
}).join('')).join('')
const veins = (spots: [number, number, number, number][]) => spots.map(([x, y, s, r]) => Array.from({ length: 8 }, (_, k) => `M${pt(add([x, y], polar(1.6 * s, k * 45 + r)))}L${pt(add([x, y], polar(5.6 * s, k * 45 + r)))}`).join('')).join('')
// O luar vem de cima e da esquerda (−135°): só as pétalas voltadas para ele brilham, do lado de lá do veio.
const glints = (spots: [number, number, number, number][]) => spots.map(([x, y, s, r]) => Array.from({ length: 8 }, (_, k) => k * 45 + r)
  .filter((a) => Math.cos(((a + 135) * Math.PI) / 180) > 0.3)
  .map((a) => `M${pt(add([x, y], polar(2.4 * s, a - 12)))}Q${pt(add([x, y], polar(4.6 * s, a - 13)))} ${pt(add([x, y], polar(6.2 * s, a - 3)))}`).join('')).join('')
const hearts = (spots: [number, number, number, number][]) => spots.map(([x, y, s]) => `M${num(x - 1.5 * s)} ${y}a${num(1.5 * s)} ${num(1.5 * s)} 0 1 0 ${num(3 * s)} 0a${num(1.5 * s)} ${num(1.5 * s)} 0 1 0 ${num(-3 * s)} 0Z`).join('')
const rings = (spots: [number, number, number, number][]) => spots.map(([x, y, s]) => `M${num(x - 8.6 * s)} ${y}a${num(8.6 * s)} ${num(8.6 * s)} 0 1 0 ${num(17.2 * s)} 0a${num(8.6 * s)} ${num(8.6 * s)} 0 1 0 ${num(-17.2 * s)} 0Z`).join('')
const hanabishi = (nodes: Pt[]) => nodes.map(([x, y]) => [0, 90, 180, 270].map((a) => {
  const tip = add([x, y], polar(2.6, a))
  return `M${x} ${y}Q${pt(add([x, y], polar(1.8, a - 40)))} ${pt(tip)}Q${pt(add([x, y], polar(1.8, a + 40)))} ${x} ${y}Z`
}).join('')).join('')

type Brocade = { lattice: string; petals: string; veins: string; glints: string; hearts: string; rings: string; nodes: string }
const brocade = (x0: number, y0: number, w: number, h: number, dx = 24, dy = 22, dy0 = 0): Brocade => {
  const spots = motifGrid(x0, y0 + dy0, w, h, dx, dy)
  return {
    lattice: lattice(x0, y0, w, h, 6),
    petals: petals(spots),
    veins: veins(spots),
    glints: glints(spots),
    hearts: hearts(spots),
    rings: rings(spots),
    nodes: hanabishi(nodeGrid(x0, y0 + dy0, w, h, dx, dy)),
  }
}
const BODY_BROCADE = brocade(300, 112, 118, 104, 24, 22, 8)
const SLEEVE_BROCADE = brocade(290, 126, 88, 136, 22, 22, 14)
const SWING_BROCADE = brocade(292, 180, 84, 92, 22, 22, 8)
const FAR_BROCADE = brocade(384, 132, 50, 126, 22, 22, 6)
const LEFT_BROCADE = brocade(386, 146, 40, 92, 20, 20, 6)

/** O brocado tecido do karaginu na área já recortada: trama, karahana com o ouro e as florzinhas dos nós. */
function Weave({ b, dim = 1 }: { b: Brocade; dim?: number }) {
  return (
    <g>
      <path d={b.lattice} fill="none" stroke="#6E0E1C" strokeWidth={0.7} opacity={0.45 * dim} />
      <path d={b.lattice} fill="none" stroke="#C23A4E" strokeWidth={0.3} opacity={0.32 * dim} transform="translate(0.5 0)" />
      <path d={b.rings} fill="none" stroke="#C49434" strokeWidth={0.4} opacity={0.35 * dim} />
      <path d={b.petals} fill={GOLD} opacity={0.86 * dim} />
      <path d={b.petals} fill="none" stroke="#7A4A12" strokeWidth={0.3} opacity={0.6 * dim} />
      <path d={b.veins} fill="none" stroke="#8A5A1C" strokeWidth={0.35} opacity={0.7 * dim} />
      <path d={b.glints} fill="none" stroke="#FFF0B8" strokeWidth={0.5} strokeLinecap="round" opacity={0.75 * dim} />
      <path d={b.hearts} fill="#B8243A" stroke="#F3D27A" strokeWidth={0.35} opacity={dim} />
      <path d={b.nodes} fill="#E0B85A" opacity={0.7 * dim} />
    </g>
  )
}

// ——— Dobras ———

// Dobra (vale na sombra e crista no luar ao lado): a crista corre deslocada para o lado da luz.
type Fold = { valley: string; ridge: string }
const fold = (valley: string, ridge: string): Fold => ({ valley, ridge })
const valleys = (folds: Fold[]) => folds.map((f) => f.valley).join('')
const ridges = (folds: Fold[]) => folds.map((f) => f.ridge).join('')

// Karaginu: o tecido cai do ombro de lá e da gola até a barra curta; na lombar a peça abre sobre o uchiki.
const BODY_FOLDS: Fold[] = [
  fold('M398 140C402 158 404 178 406 206', 'M395 142C399 160 401 180 402.6 206.6'),
  fold('M386 128C390 150 392 176 392 210', 'M383 130C386.6 152 388.6 176 388.8 210.4'),
  fold('M374 124C378 146 378 178 376 211', 'M371.4 126C375 148 375 176 373 211'),
  fold('M366 120C362 140 362 168 364 210', 'M363.6 122C359.6 142 359.4 168 361 210.2'),
  fold('M408 164C410 182 411 194 412 206', 'M405.6 166C407.6 182 408.4 194 409.4 206.4'),
  fold('M330 132C324 150 318 178 314 206', 'M332.6 134C327 152 321.6 178 317.6 207'),
]
// Repuxo em leque no ombro de lá, onde a manga pesa e estica o tecido.
const BODY_STRAIN = 'M396 136Q402 146 404 156M392 132Q400 144 403 160M389 129Q398 142 401 164'
// Uchiki: as dobras nascem sob a barra do karaginu e se abrem até o chão, mais largas para fora.
const UCHIKI_FOLDS: Fold[] = [
  fold('M300 206C296 236 290 266 282 300', 'M303 206C299.4 236 293.6 266 286 300'),
  fold('M318 210C314 240 308 270 302 300', 'M321.6 210C317.6 240 312 270 306.4 300'),
  fold('M338 213C336 242 332 272 328 300', 'M341.6 213C339.8 242 336.4 272 332.8 300'),
  fold('M362 214C362 244 362 272 364 300', 'M365.6 214C365.8 244 366 272 368.4 300'),
  fold('M384 212C388 240 392 270 396 300', 'M387.4 212C391.6 240 396 270 400.4 300'),
  fold('M402 208C408 236 414 266 420 300', 'M405 208C411.2 236 417.6 266 424 300'),
  fold('M414 206C418 230 424 262 430 300', 'M412 214C416 236 421 264 426.4 299'),
]
// Onde o uchiki toca o chão ele amontoa: ondas curtas na barra, alternando sombra e luz.
const HEM_POOL = 'M280 297C286 292.6 292 295.4 298 293.6C304 291.8 310 295 316 293.4C322 291.8 330 295.4 336 293.8C342 292.2 350 295.2 356 293.8C362 292.4 370 295.6 376 294C382 292.4 390 295.4 396 293.8C402 292.4 410 295.4 416 294C421 292.8 426 295 430 294'
const HEM_POOL_LIT = 'M282 295.6C287 291.6 292.6 293.8 297.6 292.2M302 292.6C307 290.8 312 293 316.4 291.8M322 292.2C327 290.8 332 293.4 336.6 292.2M342 291.8C347 290.8 352 293 356.4 292.2M362 292C367 291 372 293.4 376.6 292.4M382 292C387 291 392 293.2 396.6 292.2M402 292.2C407 291.2 412 293.4 416.4 292.6'
// Tatewaku: o padrão tecido das linhas onduladas que sobem em pares, no fundo lavanda.
const tatewaku = (() => {
  let d = ''
  for (let x = 282; x < 440; x += 14) {
    for (const side of [-1, 1]) {
      d += `M${x + side * 1.6} 204`
      for (let y = 204; y < 300; y += 12) d += `Q${num(x + side * (1.6 + (y % 24 ? 3.4 : -0.4)))} ${y + 6} ${num(x + side * 1.6)} ${y + 12}`
    }
  }
  return d
})()
// Faixas de brilho do cetim nas cristas: o luar risca a seda num fio estreito e comprido.
const SATIN = 'M305 214C302 240 297 266 291 296M324 218C321 244 316 270 311 298M345 220C343.6 246 341 272 338 298M369 220C369.4 246 370 272 372 298M391 218C395 244 399 270 403 298'

// Manga de cá: o pano cai do ombro em pregas largas até a boca, pesado embaixo, onde o canto arredonda.
const SLEEVE_FOLDS: Fold[] = [
  fold('M330 140C324 170 318 206 312 244', 'M333.6 141C328 171 322.4 206 316.6 245'),
  fold('M346 144C346 176 342 212 336 250', 'M349.6 145C349.8 177 346.4 212 341 251'),
  fold('M314 150C308 178 304 212 304 244', 'M317.6 150C312 178 308 212 308 246'),
  fold('M360 154C364 182 366 214 364 246', 'M356.8 156C360.6 184 362.4 214 360.4 248'),
  fold('M300 176C299 200 299 224 301 244', 'M303 178C302.4 200 302.4 224 304.6 246'),
]
// O fundo da manga pesa: dobras curtas e curvas logo acima da bainha, por onde o pano vira.
const SLEEVE_BELLY = 'M304 240Q318 248 334 249M316 246Q330 252 346 251M336 250Q350 252 366 246M300 232Q306 238 312 240'
// Repuxo diagonal do cotovelo, onde o braço por dentro dobra.
const SLEEVE_ELBOW = 'M336 176Q344 182 352 184M334 184Q344 190 354 191M340 170Q346 175 352 176'
// Na isca, o kimono caído sobre o braço: o pano sobra e afunda em pregas curvas entre o ombro e a manga.
const LURE_SAG = 'M312 160Q328 170 346 168M306 170Q326 182 352 180M302 182Q324 194 356 190M318 156Q334 162 352 162'
const LURE_SAG_LIT = 'M313 158Q328 167 345.6 165.6M307 168Q326 179 351.6 177.4M303 180Q324 191 355.6 187.4'

// Manga do leque na isca, pendurada no antebraço: as pregas descem do pulso e se abrem para a bainha larga.
const SWING_FOLDS: Fold[] = [
  fold('M318 196C318 216 316 236 314 252', 'M321.6 195C321.8 215 320 236 318 253'),
  fold('M336 192C338 214 338 238 338 258', 'M339.6 191.4C341.8 213 342 238 342 259'),
  fold('M350 188C356 210 360 236 362 262', 'M353.4 187.6C359.4 210 363.6 236 365.6 263'),
  fold('M304 204C303 220 302 234 302 246', 'M307.4 203C306.6 220 305.6 234 305.6 247'),
]
// Manga de lá na isca: sobe com o antebraço e o pano pende embaixo dele em pregas curvas.
const LEFT_FOLDS: Fold[] = [
  fold('M400 156C406 176 410 200 410 228', 'M397 158C403 177 406.6 200 406.4 229'),
  fold('M410 166C416 184 418 206 416 230', 'M407.4 168C413 186 415 206 413 230.6'),
  fold('M394 172C394 192 396 212 398 232', 'M391.6 174C391.6 193 393.4 212 395 232'),
]
// Manga de lá (fora da isca): está atrás do corpo, na sombra, com as pregas apenas sugeridas.
const FAR_FOLDS: Fold[] = [
  fold('M400 150C406 178 410 210 414 248', 'M397.4 152C403 180 407 210 410.6 249'),
  fold('M412 176C416 200 420 224 424 248', 'M409.6 178C413.4 201 417.2 224 421 249'),
  fold('M392 172C392 200 394 228 396 252', 'M389.8 174C389.6 201 391.4 228 393.4 252'),
]

// ——— Mo ———

// Pregas do mo, que saem da cintura num feixe e se abrem até a barra arrastada no chão (topo, pé).
const MO_PLEATS: [Pt, Pt][] = [
  [[404, 212], [414, 301]], [[407, 209], [430, 301]], [[410, 206], [446, 301]], [[413, 205], [462, 301]],
  [[416, 204], [478, 301]], [[419, 205], [494, 301]], [[422, 206], [510, 301]], [[426, 208], [526, 301]],
  [[430, 210], [542, 301]], [[434, 213], [558, 301]], [[438, 216], [574, 301]],
]
// Cada prega é uma faixa; as de número par viram para a sombra (o luar vem da esquerda, a dobra olha para a direita).
const MO_SHADE = MO_PLEATS.slice(0, -1).filter((_, k) => k % 2).map(([a, b], k) => {
  const [c, e] = MO_PLEATS[k * 2 + 2]
  return `M${pt(a)}Q${num((a[0] + b[0]) / 2 + 3)} ${num((a[1] + b[1]) / 2)} ${pt(b)}L${pt(e)}Q${num((c[0] + e[0]) / 2 + 3)} ${num((c[1] + e[1]) / 2)} ${pt(c)}Z`
}).join('')
const MO_CREASES = MO_PLEATS.map(([a, b]) => `M${pt(a)}Q${num((a[0] + b[0]) / 2 + 3)} ${num((a[1] + b[1]) / 2)} ${pt(b)}`).join('')
const MO_CREASE_LIT = MO_PLEATS.filter((_, k) => k % 2 === 0).map(([a, b]) => `M${num(a[0] + 1.2)} ${num(a[1] + 2)}Q${num((a[0] + b[0]) / 2 + 4.6)} ${num((a[1] + b[1]) / 2)} ${num(b[0] + 1.6)} ${num(b[1] - 2)}`).join('')
// O pé do mo vira sobre si no chão: a bainha enrolada e as rugas de arrasto na ponta.
// A borda de cima da cauda do mo tem espessura: a dobra virada pega o luar e a costura corre logo abaixo dela.
const MO_EDGE = 'M396 196C420 214 452 238 492 260C524 278 552 290 578 298'
const MO_HEM = 'M410 299.4C450 299 500 299.2 540 298.4C556 298 568 297.8 578 297.6'
const MO_DRAG = 'M520 296Q534 292 548 295M532 297Q546 293 560 296.4M544 297.6Q556 294 568 297M556 298.6Q566 296 574 298M500 297Q512 294 524 296.6'
// Escamas pintadas de azul, uma sim, uma não, na metade de baixo de cada fileira: o tom que dá corpo às ondas.
const seigaihaTint = (() => {
  let d = ''
  for (let row = 0, y = 268; y < 302; row++, y += 5) {
    const r = 3.2 + row * 0.5
    for (let x = 418 + (row % 2 ? r : 0), k = 0; x < 590; x += r * 2, k++) {
      if ((k + row) % 2) d += `M${num(x - r)} ${y}a${num(r)} ${num(r)} 0 0 1 ${num(r * 2)} 0Z`
    }
  }
  return d
})()
// Kaifu: a beira-mar pintada na barra do mo, com as escamas seigaiha em azul, conchas (hamaguri) e algas.
const seigaihaRows = (() => {
  let d = ''
  for (let row = 0, y = 268; y < 302; row++, y += 5) {
    const r = 3.2 + row * 0.5
    for (let x = 418 + (row % 2 ? r : 0); x < 590; x += r * 2) d += `M${num(x - r)} ${y}a${num(r)} ${num(r)} 0 0 1 ${num(r * 2)} 0m${num(-r * 0.3)} 0a${num(r * 0.7)} ${num(r * 0.7)} 0 0 0 ${num(-r * 1.4)} 0m${num(-r * 0.25)} 0`
  }
  return d
})()
const SHELLS: [number, number, number][] = [[446, 262, 10], [512, 276, 25], [548, 290, -15], [478, 288, 40]]
const shell = ([x, y, a]: [number, number, number]) => `M${pt(add([x, y], polar(4.2, a + 200)))}Q${pt(add([x, y], polar(5.6, a + 270)))} ${pt(add([x, y], polar(4.2, a + 340)))}Q${pt(add([x, y], polar(1.4, a + 90)))} ${pt(add([x, y], polar(4.2, a + 200)))}Z`
const shellRibs = ([x, y, a]: [number, number, number]) => [230, 255, 280, 305].map((b) => `M${pt(add([x, y], polar(1, a + 90)))}L${pt(add([x, y], polar(4.6, a + b)))}`).join('')
const KELP = 'M432 266C430 258 436 254 432 246C430 242 434 238 432 232M436 266C438 260 434 256 438 250M498 276C496 268 502 264 498 256C496 252 500 248 498 242M502 278C504 270 500 266 504 260M560 292C558 286 563 282 560 276'
// Os kogoshi: os dois cordões vermelhos que prendem o mo na cintura, com o nó e as pontas desfiadas.
const KOGOSHI = 'M402 200C398 214 400 232 396 250M408 200C410 216 406 236 410 252'
const KOGOSHI_KNOT = 'M400 197.6C402 195.6 406 195.6 408.4 197.8C406.4 200.4 402.6 200.6 400 197.6Z'
const KOGOSHI_TWIST = [0.12, 0.28, 0.44, 0.6, 0.76, 0.9].map((t) => `M${num(400.6 - t * 4)} ${num(202 + t * 47)}l1.4 1.6M${num(408.6 + t * 1)} ${num(202 + t * 49)}l1.4 1.6`).join('')
const KOGOSHI_FRAY = 'M396 250l-1.4 4M396 250l0 4.6M396 250l1.4 4.2M410 252l-1.2 4.4M410 252l.2 4.8M410 252l1.6 4'

/*
 * Os hikigoshi: as duas faixas compridas que saem da cintura do mo e correm por cima da cauda até perto da barra,
 * pintadas com losangos de ouro e pontos carmim. Têm corpo (a borda escura, o miolo de seda e o fio de luz) e jogam
 * sombra no mo; as pontas cortadas soltam uma franja curta. A 25% a de baixo arrebenta na queimadura e fica pela metade.
 */
const HIKIGOSHI = ['M416 212C432 228 452 244 476 258C500 272 522 282 546 292', 'M420 222C436 238 456 254 480 268C496 278 512 287 530 296']
const HIKIGOSHI_SNAPPED = 'M420 222C436 238 456 254 480 268'
// A pintura: florzinhas de cinco pétalas carmim com o miolo de ouro, espaçadas ao longo de cada faixa (curva, t).
const HIKIGOSHI_CURVES: Pt[][] = [
  [[416, 212], [432, 228], [452, 244], [476, 258]],
  [[476, 258], [500, 272], [522, 282], [546, 292]],
  [[420, 222], [436, 238], [456, 254], [480, 268]],
  [[480, 268], [496, 278], [512, 287], [530, 296]],
]
const BLOSSOM_SPOTS: [number, number][] = [[0, 0.62], [0, 0.92], [1, 0.3], [1, 0.62], [1, 0.9], [2, 0.66], [2, 0.96], [3, 0.36], [3, 0.72]]
const blossomsOf = (s: number) => BLOSSOM_SPOTS.filter(([c]) => s < 3 || c !== 3).map(([c, t]) => at(HIKIGOSHI_CURVES[c], t))
const blossom = ([x, y]: Pt) => [0, 72, 144, 216, 288].map((a) => {
  const [px, py] = add([x, y], polar(0.75, a - 90))
  return `M${num(px - 0.5)} ${num(py)}a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0Z`
}).join('')
const HIKIGOSHI_ENDS: [Pt, number][] = [[[546, 292], 22], [[530, 296], 26]]
const HIKIGOSHI_BREAK: Pt = [480, 268]
// Franja da ponta: os fios saem espalhados pela largura da faixa, com comprimentos desiguais.
const fringe = ([x, y]: Pt, a: number, len: number, n: number) => Array.from({ length: n }, (_, k) => {
  const from = add([x, y], polar((k - (n - 1) / 2) * 0.45, a + 90))
  return `M${pt(from)}l${pt(polar(len * (0.6 + noise(x + y + k) * 0.6), a + (k - (n - 1) / 2) * 7))}`
}).join('')
const cutEnd = ([x, y]: Pt, a: number) => `M${pt(add([x, y], polar(1.3, a + 90)))}L${pt(add([x, y], polar(1.3, a - 90)))}`
// Onde arrebentou, os fios ficam longos e torcidos, com a ponta tostada.
const SNAP_THREADS = [0, 1, 2, 3, 4, 5, 6].map((k) => {
  const [x, y] = add(HIKIGOSHI_BREAK, polar((k - 3) * 0.4, 120))
  const bend = (noise(k + 40) - 0.5) * 3
  return `M${num(x)} ${num(y)}q${num(2 + bend)} ${num(1.6 - bend)} ${num(3.6 + noise(k + 50) * 2.4)} ${num(2.6 + noise(k + 60) * 1.6)}`
}).join('')

// Chidori: as tarambolas em bando sobre as ondas, o par de asas em arco e o corpo miúdo (x, y, escala, giro).
const PLOVERS: [number, number, number, number][] = [[448, 240, 1, -8], [458, 236, 0.9, -4], [466, 243, 0.85, -12], [476, 238, 0.8, -6], [520, 262, 0.9, 6], [530, 258, 0.8, 2], [538, 265, 0.75, 8]]
const plover = ([x, y, s, a]: [number, number, number, number]) => {
  const at = (dx: number, dy: number) => pt(add([x, y], polar(Math.hypot(dx, dy) * s, (Math.atan2(dy, dx) * 180) / Math.PI + a)))
  return `M${at(-4.4, 0.6)}Q${at(-2.4, -2.6)} ${at(0, -0.2)}Q${at(2.4, -2.8)} ${at(4.6, -0.4)}Q${at(2.2, -1.2)} ${at(0, 0.8)}Q${at(-2.2, -1)} ${at(-4.4, 0.6)}Z`
}
// Komatsu: os pinheirinhos novos da praia, o tronco e os tufos de agulhas em leque (x, y do pé, altura).
const PINES: [number, number, number][] = [[438, 276, 12], [444, 278, 8], [502, 288, 10], [568, 296, 7]]
const pineTrunks = PINES.map(([x, y, h]) => `M${x} ${y}C${num(x - 1)} ${num(y - h * 0.4)} ${num(x + 1.4)} ${num(y - h * 0.7)} ${num(x + 0.4)} ${num(y - h)}`).join('')
const pineNeedles = PINES.flatMap(([x, y, h]) => [0.5, 0.75, 1].map((u) => {
  const [cx, cy] = [x + 0.4 * u, y - h * u]
  const w = (1.2 - u * 0.5) * h * 0.45
  return [-1, -0.5, 0, 0.5, 1].map((k) => `M${num(cx)} ${num(cy)}l${num(k * w)} ${num(-1.4 + Math.abs(k) * 0.6)}`).join('')
})).join('')
// Suhama: o banco de areia em forma de nuvem, pintado em ouro velho atrás dos pinheiros.
const SUHAMA = 'M432 280C430 274 438 270 444 273C446 268 456 268 458 274C464 272 470 276 466 281C470 284 466 290 458 288C454 292 444 292 440 288C432 290 426 284 432 280Z M496 290C494 284 502 281 508 284C512 280 520 282 520 287C526 288 526 294 520 294H498C492 294 492 290 496 290Z'
// Kirihaku: quadradinhos de folha de ouro espalhados no alto do mo, onde a pintura acaba.
const KIRIHAKU = Array.from({ length: 26 }, (_, k) => {
  const [x, y] = [414 + noise(k + 960) * 120, 214 + noise(k + 970) * 44]
  const s = 0.5 + noise(k + 980) * 0.7
  return y > 212 + (x - 404) * 0.62 - 6 || x < 420 ? '' : `M${num(x)} ${num(y)}l${num(s)} ${num(-s)}l${num(s)} ${num(s)}l${num(-s)} ${num(s)}Z`
}).join('')

// Os dentes do rasgo: a bainha arrancada mostra as camadas de dentro e solta fios.
const TEAR = 'M298 246L310 238L317 252L329 243L341 255'
const TEAR_POINTS: Pt[] = [[298, 246], [304, 242], [310, 238], [313.5, 245], [317, 252], [323, 247.5], [329, 243], [335, 249], [341, 255]]
const FRAY = TEAR_POINTS.map(([x, y], k) => {
  const len = 2.6 + noise(k + 1010) * 4
  const lean = (noise(k + 1020) - 0.5) * 3
  return `M${x} ${y}q${num(lean * 0.3)} ${num(len * 0.6)} ${num(lean)} ${num(len)}`
}).join('')
// Dois fios compridos que se soltaram e pendem do rasgo, enrolando na ponta.
const LOOSE_THREADS = 'M317 252C318 258 315 263 317 268C318 271 321 271 320.4 268.6M329 243.6C331 250 328 256 331 262'
// Sem o rasgo, a bainha de baixo da manga tem a borda virada e pesada (fuki), com o forro aparecendo de leve.
const SLEEVE_HEM = 'M298 246C320 256 348 256 370 246'
// Costuras: a que prende a manga ao corpo (sodetsuke) e a do ombro, com os pontos miúdos.
const SODETSUKE = 'M352 132C359 139 363 148 366 160'
const SHOULDER_SEAM = 'M398 136C402 146 404 154 405 162'
// O vinco do ombro: onde o karaginu dobra por cima do ombro e cai, um vale na sombra com a crista acesa pelo luar.
const SHOULDER_CREASE = fold('M322 128Q330 133 341 131.6M374 128Q382 134 390 133', 'M322.4 126.2Q330.4 131 341 129.6M374.4 126.2Q382 132 390.4 131')
// Na manga, o vinco em que o pano cai do ombro, logo abaixo da borda de cima.
const SLEEVE_CREASE = fold('M333 134Q321 137.6 310 147', 'M333.4 132Q321.4 135.4 310.6 144.6')
// Na manga de cá, a sombra da boca escurece mais no alto, onde o pulso entra; embaixo, o canto pesado vira para fora e
// mostra o forro oliva pelo avesso.
const MOUTH_WRIST = 'M319.4 147C316 152.6 314 160 313.8 171'
const LINING_FLAP = 'M298 246C294 243.6 291.8 240.2 292 235.6C294.6 239.8 298.6 242.8 304.4 244.6Z'
const LINING_FLAP_CREASE = 'M292 235.6C294.6 239.8 298.6 242.8 304.4 244.6'
const LINING_FLAP_LIT = 'M292.6 237.4C293.2 240.4 295.2 242.8 297.8 244.4'
const LINING_FLAP_SHADE = 'M292.2 236.4C295 240.6 299 243.6 304.4 245.6L305 247.4C299 245.6 294.6 242.4 292.2 238.6Z'

// ——— Hakama ———

// O hakama só aparece nas pontas, onde a saia amontoa no chão: pregas curtas e a barra pesada.
const HAKAMA_PLEATS = 'M268 300C270 296 274 292 280 289M274 300C276 296 279 293 284 290.6M434 289C440 292 444 296 446 300.4M438 289.4C443 292.4 447 296 448.4 300M428 288.4C432 292 434 296 435 300.6'
const HAKAMA_LIT = 'M266.4 298.6C268.6 294.6 273 291 279 288.4M432.6 288.4C438.6 291 443 294.6 445.4 299'
const HAKAMA_HEM = 'M264 300.4C300 299.6 400 299.6 450 300.4'
// A sombra que o uchiki joga no hakama dos dois lados, rente à borda dele.
const HAKAMA_UNDER = 'M293 244C289 266 283 286 276 300M415 218C420 248 426 276 432 300'
// O cetim do hakama brilha largo no alto de cada lado, onde a seda dobra por cima do volume.
const HAKAMA_SHEEN = 'M268.4 296.4C272 292.4 276.6 290 282 289M436 290.2C440.4 292.2 443.6 295 445.6 298.4'
// Nas pontas, a saia abre e mostra o avesso mais escuro, com a borda da costura.
const HAKAMA_INSIDE = 'M264 300.4C265 297 267 294.6 270 293C269 295.6 268.6 298 269 300.6ZM450 300.4C449.6 297.2 448 294.8 445.4 293.4C446.4 295.8 446.8 298 446.6 300.6Z'
const HAKAMA_STITCH = 'M268 298.8C300 298.2 400 298.2 446 298.8'

// ——— Desgaste da luta ———

/*
 * A roupa estraga conforme a vida cai (faixa s): na primeira faixa ela só apanha a areia do jardim e as folhas de bordo
 * que o vento do leque solta; a partir de 50% as rajadas de kitsunebi chamuscam a seda e abrem buracos de borda
 * queimada (ainda em brasa na faixa do fogo); a 25% as flechas dos caçadores rasgam o pano e furam o brocado, a costura
 * do ombro abre, o mo enlameado rasga na barra e o ouro do brocado perde o brilho. Cada item diz a faixa (from) em que
 * aparece; os de uma peça viram poucos paths juntos.
 */

// O brilho do ouro do brocado por faixa: a fuligem e a poeira o apagam.
const GLOSS = [1, 0.96, 0.86, 0.7, 0.7]
const SOOT = '#1A0A08'
const ASH = '#8A7E70'
const MUD = '#5A4632'
const EMBER = '#FF7A2A'
const CHAR = '#140806'

// Contorno irregular em volta de (x, y): raio variando em n pontos, para queimadura, lama e buraco não serem elipses.
const ragged = ([x, y]: Pt, rx: number, ry: number, seed: number, n = 11) =>
  `M${Array.from({ length: n }, (_, k) => {
    const a = (k * 2 * Math.PI) / n
    const j = 0.72 + noise(seed + k * 7) * 0.5
    return pt([x + Math.cos(a) * rx * j, y + Math.sin(a) * ry * j])
  }).join('L')}Z`

// Queimadura (x, y, rx, ry, from): o halo tostado, o anel carbonizado, o furo mostrando a camada de baixo, a borda em
// brasa e a franja crespa da seda que encolheu com o calor, um pouco para fora do anel.
type Burn = [number, number, number, number, number]
const burnsOf = (burns: Burn[], s: number) => {
  const on = burns.filter((b) => s >= b[4])
  const seed = (b: Burn) => b[0] * 3 + b[1]
  return {
    halo: on.map((b) => ragged([b[0], b[1]], b[2] * 2.2, b[3] * 2.1, seed(b) + 1)).join(''),
    scorch: on.map((b) => ragged([b[0], b[1]], b[2] * 1.55, b[3] * 1.5, seed(b) + 2)).join(''),
    char: on.map((b) => ragged([b[0], b[1]], b[2] * 1.12, b[3] * 1.1, seed(b) + 3, 13)).join(''),
    hole: on.map((b) => ragged([b[0], b[1]], b[2], b[3], seed(b) + 4, 13)).join(''),
    crisp: on.map((b) => ragged([b[0], b[1]], b[2] * 1.32, b[3] * 1.3, seed(b) + 5, 17)).join(''),
  }
}

// Rasgo de flecha (x, y, giro, comprimento, from): a fenda em lente, os lábios (o de cima pega luz), as camadas de dentro
// à mostra e os fios arrebentados atravessando a abertura.
type Rip = [number, number, number, number, number]
const ripsOf = (rips: Rip[], s: number) => {
  const on = rips.filter((r) => s >= r[4])
  const parts = on.map(([x, y, a, len]) => {
    const [ax, ay] = add([x, y], polar(len / 2, a + 180))
    const [bx, by] = add([x, y], polar(len / 2, a))
    const w = len * 0.17
    const up = add([x, y], polar(w, a - 90))
    const down = add([x, y], polar(w, a + 90))
    const threads = [0.2, 0.35, 0.5, 0.65, 0.8].map((t, k) => {
      const base = add([ax + (bx - ax) * t, ay + (by - ay) * t], polar(w * (0.5 - (k % 2) * 0.9), a - 90))
      return `M${pt(base)}l${pt(polar(w * (0.6 + noise(x + k) * 0.5), a + (k % 2 ? -80 : 100)))}`
    }).join('')
    return {
      gap: `M${num(ax)} ${num(ay)}Q${pt(up)} ${num(bx)} ${num(by)}Q${pt(down)} ${num(ax)} ${num(ay)}Z`,
      upper: `M${num(ax)} ${num(ay)}Q${pt(up)} ${num(bx)} ${num(by)}`,
      lower: `M${num(ax)} ${num(ay)}Q${pt(down)} ${num(bx)} ${num(by)}`,
      threads,
    }
  })
  const join = (k: 'gap' | 'upper' | 'lower' | 'threads') => parts.map((p) => p[k]).join('')
  return { gap: join('gap'), upper: join('upper'), lower: join('lower'), threads: join('threads') }
}

// Furo de ponta de flecha (x, y, from): o buraco redondo, os rasgos curtos em estrela e as fibras empurradas para dentro.
type Puncture = [number, number, number]
const puncturesOf = (list: Puncture[], s: number) => {
  const on = list.filter((p) => s >= p[2])
  return {
    hole: on.map(([x, y]) => ragged([x, y], 1.7, 1.5, x + y, 9)).join(''),
    tears: on.map(([x, y]) => [20, 95, 160, 230, 300].map((a, k) => `M${pt(add([x, y], polar(1.4, a)))}L${pt(add([x, y], polar(3 + noise(x + k) * 2.4, a + (noise(y + k) - 0.5) * 20)))}`).join('')).join(''),
  }
}

// Folha de bordo presa na seda (x, y, giro, from): sete lóbulos, o talo e a nervura, em três tons do carmim ao seco.
type Stuck = [number, number, number, number]
const LOBES = [-225, -180, -135, -90, -45, 0, 45]
const LOBE_LEN = [0.55, 0.8, 0.95, 1, 0.95, 0.8, 0.55]
const momiji = ([cx, cy]: Pt, r: number, rot: number) => {
  const at = (deg: number, len: number) => pt(add([cx, cy], polar(len, deg + rot)))
  return LOBES.map((d, i) => `${i ? 'L' : 'M'}${at(d - 18, r * 0.32)}L${at(d, r * LOBE_LEN[i])}`).join('') + `L${at(63, r * 0.32)}L${at(90, r * 0.2)}Z`
}
const LEAF_TONES = ['#B8321F', '#D2622A', '#8A3A22']
const leavesOf = (list: Stuck[], s: number, tone: number) => list.filter((l, k) => s >= l[3] && k % 3 === tone).map(([x, y, a]) => momiji([x, y], 4.2, a)).join('')
const leafStems = (list: Stuck[], s: number) => list.filter((l) => s >= l[3]).map(([x, y, a]) => `M${pt(add([x, y], polar(0.8, a + 90)))}l${pt(polar(3.6, a + 100))}`).join('')
const leafVeins = (list: Stuck[], s: number) => list.filter((l) => s >= l[3]).map(([x, y, a]) => [-135, -90, -45].map((d) => `M${x} ${y}L${pt(add([x, y], polar(3.2, d + a)))}`).join('')).join('')

// Poeira e areia (x0, x1, y0, y1, quantos por faixa, semente): grãos miúdos assentados nas dobras de baixo, mais a
// cada faixa; dust é o véu de pó por cima, só o contorno irregular de uma mancha larga.
type Dust = [number, number, number, number, number, number]
const grainsOf = (bands: Dust[], s: number) => bands.map(([x0, x1, y0, y1, per, seed]) => Array.from({ length: per * Math.min(s, 3) }, (_, k) => {
  const x = x0 + noise(seed + k * 2) * (x1 - x0)
  // Mais grãos embaixo: o pó sobe pouco da barra.
  const y = y1 - Math.pow(noise(seed + k * 2 + 1), 1.8) * (y1 - y0)
  return `M${num(x)} ${num(y)}h.01`
}).join('')).join('')
const veilsOf = (bands: Dust[], s: number) => (s < 1 ? '' : bands.map(([x0, x1, y0, y1, , seed]) => ragged([(x0 + x1) / 2, y1 - (y1 - y0) * 0.25], (x1 - x0) * 0.55, (y1 - y0) * (0.25 + s * 0.08), seed, 15)).join(''))

// Lama (x, y, rx, ry, from) com os respingos em volta.
type Splash = [number, number, number, number, number]
const mudOf = (list: Splash[], s: number) => list.filter((m) => s >= m[4]).map(([x, y, rx, ry]) => ragged([x, y], rx, ry, x * 2 + y, 12)).join('')
const spattersOf = (list: Splash[], s: number) => list.filter((m) => s >= m[4]).map(([x, y, rx, ry]) => Array.from({ length: 6 }, (_, k) => {
  const [px, py] = add([x, y], [Math.cos(k * 1.1 + x) * rx * (1.6 + noise(x + k) * 0.8), Math.sin(k * 1.1 + x) * ry * (1.6 + noise(y + k) * 0.8)])
  const r = 0.35 + noise(x + y + k) * 0.5
  return `M${num(px - r)} ${num(py)}a${num(r)} ${num(r)} 0 1 0 ${num(r * 2)} 0a${num(r)} ${num(r)} 0 1 0 ${num(-r * 2)} 0Z`
}).join('')).join('')

/** O desgaste de uma peça na faixa s: under é a cor do que aparece pelos furos e rasgos (a camada de baixo). */
type Wear = { burns?: Burn[]; rips?: Rip[]; punctures?: Puncture[]; leaves?: Stuck[]; dust?: Dust[]; mud?: Splash[]; soot?: Splash[] }
function Damage({ w, s, under, lit = CRIMSON_LIT }: { w: Wear; s: number; under: string; lit?: string }) {
  if (s < 1) return null
  const burn = burnsOf(w.burns ?? [], s)
  const rip = ripsOf(w.rips ?? [], s)
  const hole = puncturesOf(w.punctures ?? [], s)
  // As brasas só seguem acesas na faixa das rajadas de fogo; depois esfriam em cinza.
  const ember = s === 2 ? 0.75 : 0.25
  return (
    <g>
      {w.soot && <path d={mudOf(w.soot, s)} fill={SOOT} opacity={0.14} />}
      {w.dust && (
        <g>
          <path d={veilsOf(w.dust, s)} fill={ASH} opacity={0.08 + s * 0.04} />
          <path d={grainsOf(w.dust, s)} fill="none" stroke="#B8AE9A" strokeWidth={0.7} strokeLinecap="round" opacity={0.55} />
          <path d={grainsOf(w.dust, s)} fill="none" stroke="#5E5446" strokeWidth={0.5} strokeLinecap="round" opacity={0.4} transform="translate(0.4 0.3)" />
        </g>
      )}
      {w.mud && (
        <g>
          <path d={mudOf(w.mud, s)} fill={MUD} opacity={0.38} />
          <path d={mudOf(w.mud, s)} fill="none" stroke="#3A2C1E" strokeWidth={0.4} opacity={0.4} />
          <path d={spattersOf(w.mud, s)} fill={MUD} opacity={0.5} />
        </g>
      )}
      {burn.hole && (
        <g>
          <path d={burn.halo} fill="#6A3A18" opacity={0.18} />
          <path d={burn.scorch} fill="#4A2410" opacity={0.32} />
          <path d={burn.char} fill={CHAR} opacity={0.6} />
          <path d={burn.hole} fill={under} />
          <path d={burn.hole} fill="#000000" opacity={0.35} />
          <path d={burn.hole} fill="none" stroke={EMBER} strokeWidth={0.6} opacity={ember} />
          <path d={burn.crisp} fill="none" stroke="#2A140A" strokeWidth={0.35} strokeDasharray="0.7 1.1" opacity={0.55} />
        </g>
      )}
      {rip.gap && (
        <g fill="none" strokeLinecap="round">
          <path d={rip.gap} fill={under} stroke="none" />
          <path d={rip.gap} fill="#000000" stroke="none" opacity={0.3} />
          {KASANE.slice(0, 4).map((c, k) => <path key={c} d={rip.lower} stroke={c} strokeWidth={0.7} opacity={0.8} transform={`translate(${num(-0.3 * k)} ${num(-0.5 - k * 0.55)})`} />)}
          <path d={rip.upper} stroke={lit} strokeWidth={0.6} opacity={0.7} />
          <path d={rip.lower} stroke={CHAR} strokeWidth={0.5} opacity={0.6} />
          <path d={rip.threads} stroke={GOLD} strokeWidth={0.3} opacity={0.85} />
          <path d={rip.threads} stroke={lit} strokeWidth={0.25} transform="translate(0.5 0.3)" />
        </g>
      )}
      {hole.hole && (
        <g>
          <path d={hole.tears} fill="none" stroke={CHAR} strokeWidth={0.5} strokeLinecap="round" opacity={0.65} />
          <path d={hole.tears} fill="none" stroke={lit} strokeWidth={0.3} strokeLinecap="round" opacity={0.5} transform="translate(-0.4 -0.3)" />
          <path d={hole.hole} fill={under} />
          <path d={hole.hole} fill="#000000" opacity={0.45} />
        </g>
      )}
      {w.leaves && (
        <g>
          <path d={leafStems(w.leaves, s)} fill="none" stroke="#5A2A14" strokeWidth={0.4} strokeLinecap="round" />
          {LEAF_TONES.map((c, k) => <path key={c} d={leavesOf(w.leaves ?? [], s, k)} fill={c} stroke="#5A1A10" strokeWidth={0.25} />)}
          <path d={leafVeins(w.leaves, s)} fill="none" stroke="#F2B070" strokeWidth={0.25} opacity={0.6} />
        </g>
      )}
    </g>
  )
}

// O desgaste de cada peça. As posições evitam as bordas recortadas, para nada ficar pela metade.
const BODY_WEAR: Wear = {
  leaves: [[322, 158, 20, 1], [402, 180, -30, 1], [384, 140, 70, 2], [338, 196, -60, 3]],
  burns: [[326, 178, 3.6, 2.8, 2], [392, 152, 2.8, 2.2, 2], [350, 198, 4.4, 3, 3], [404, 192, 3, 2.4, 3]],
  rips: [[374, 172, -62, 15, 3]],
  punctures: [[362, 150, 3], [318, 196, 3]],
  // Fuligem das rajadas no lado da figura voltado para os kitsunebi (a esquerda).
  soot: [[316, 182, 12, 22, 2], [330, 204, 16, 6, 3]],
}
const UCHIKI_WEAR: Wear = {
  dust: [[282, 432, 276, 300, 22, 1300]],
  leaves: [[300, 272, 10, 1], [418, 262, -40, 1], [356, 288, 80, 2], [388, 284, -10, 2], [322, 286, 140, 3]],
  burns: [[298, 256, 3.4, 2.6, 2], [410, 246, 2.8, 2.2, 2], [372, 268, 3.8, 2.8, 3]],
  rips: [[332, 266, -82, 17, 3], [394, 236, -100, 12, 3]],
  mud: [[308, 294, 9, 2.6, 3], [404, 293, 7, 2.2, 3]],
}
const MO_WEAR: Wear = {
  dust: [[420, 578, 282, 300, 34, 1400], [460, 560, 270, 290, 14, 1450]],
  leaves: [[452, 252, 30, 1], [500, 272, -20, 1], [540, 288, 60, 1], [474, 284, 110, 2], [560, 296, -70, 2], [424, 238, 10, 3]],
  mud: [[470, 296, 14, 2.8, 2], [532, 297, 12, 2.4, 2], [500, 290, 7, 2.4, 3], [560, 297, 9, 2, 3]],
  burns: [[444, 246, 3.2, 2.4, 2], [508, 284, 3, 2.2, 3]],
  rips: [[486, 268, -150, 18, 3], [548, 292, -170, 14, 3]],
}
const SLEEVE_WEAR: Wear = {
  leaves: [[312, 206, 40, 1], [358, 214, -15, 2], [330, 168, 95, 3]],
  burns: [[318, 198, 3.6, 2.8, 2], [352, 228, 3, 2.2, 2], [340, 176, 2.6, 2, 3]],
  punctures: [[336, 186, 3], [304, 224, 3]],
  rips: [[326, 222, -70, 14, 3]],
  soot: [[306, 214, 10, 26, 2]],
  dust: [[300, 366, 234, 250, 8, 1500]],
}
const FAR_WEAR: Wear = {
  burns: [[404, 200, 3, 2.4, 2]],
  rips: [[412, 228, -80, 12, 3]],
  leaves: [[420, 236, -30, 1]],
  dust: [[392, 428, 238, 252, 6, 1600]],
}
const HAKAMA_WEAR: Wear = {
  dust: [[266, 300, 290, 301, 8, 1700], [430, 450, 289, 301, 6, 1750]],
  mud: [[280, 298, 6, 1.6, 2], [440, 298, 4, 1.4, 3]],
  leaves: [[272, 296, 30, 1], [442, 295, -50, 2]],
  burns: [[280, 295, 2.4, 1.6, 3]],
}
// A costura do ombro abre a 25%: o vão mostra o uchiki lavanda e os pontos arrebentados pendem dos dois lados.
const SEAM_GAP = 'M399.4 140C402.4 147 404 153 404.6 158C403.6 153 401.6 147 398.4 141Z'
const SEAM_BROKEN = 'M399.6 141.4l-1.6 1.4M400.4 143.6l2 .6M401.4 146.4l-1.8 1.2M402.4 149l2.2 .4M403 152l-1.6 1.6M403.8 154.8l2 .8'
// O mo rasga na barra: as pontas arrancadas viram para cima e mostram o avesso, com os fios da trama soltos.
const MO_TATTERS = 'M488 299.6L492 293L495 299.4M520 299L523 294.6L527 299.2L530 295L533 299M556 298.2L559 293.6L561 298'
const MO_TATTER_BACK = 'M492 293L494 296L495 299.4M523 294.6L525 297L527 299.2M559 293.6L560.4 296L561 298'
const MO_TATTER_THREADS = 'M492 293l-.6 -2.6M492 293l.8 -2.4M523 294.6l-.4 -2.8M530 295l.6 -2.6M559 293.6l-.4 -2.4'

// ——— Kasane ———

/**
 * Bordas das camadas do kasane: cada camada é uma faixa com a sombra que ela joga na de baixo, o corpo da cor e o fio de
 * luz na borda do tecido, que mostra a espessura de cada seda.
 */
export function Kasane({ d, dx, dy }: { d: string; dx: number; dy: number }) {
  // A luz bate no lado de cada faixa que olha para a esquerda e para cima.
  const [lx, ly] = [num(-Math.sign(dy) * 0.3 - (dy === 0 ? 0.9 : 0)), num(-Math.sign(dx) * 0.3 - (dx === 0 ? 0.9 : 0))]
  return (
    <g fill="none" strokeLinecap="round">
      {KASANE.map((c, k) => (
        <g key={c} transform={`translate(${num(dx * k)} ${num(dy * k)})`}>
          <path d={d} stroke="#2A121A" strokeWidth={3.1} strokeOpacity={0.28} />
          <path d={d} stroke={c} strokeWidth={2.5} />
          <path d={d} stroke="#FFFFFF" strokeWidth={0.5} strokeOpacity={k === 2 || k === 5 ? 0.35 : 0.22} transform={`translate(${lx} ${ly})`} />
        </g>
      ))}
    </g>
  )
}

/**
 * A boca de uma manga por dentro: depois da última camada do kasane, a espessura das sedas joga uma sombra funda no
 * brocado; os pontos miúdos da costura de bolso (fukuro-nui) correm na camada de fora. dx/dy: o passo das camadas.
 */
function MouthDepth({ d, dx, dy }: { d: string; dx: number; dy: number }) {
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#1A0810" strokeWidth={5} opacity={0.28} transform={`translate(${num(dx * 6.5)} ${num(dy * 6.5)})`} />
      <path d={d} stroke={GOLD} strokeWidth={0.3} strokeDasharray="0.8 1.2" opacity={0.55} transform={`translate(${num(dx * 0.55)} ${num(dy * 0.55)})`} />
    </g>
  )
}

// ——— Guizo ———

// Guizo (suzu) dourado: a fenda da boca com os dois furos, a costura do meio, o anel de cima e a borla de seda oliva.
const BELL_SLOT = 'M333.8 266.6C335.6 267.8 340.4 267.8 342.2 266.6'
const BELL_HOLES = 'M334.6 266.6a.9 .9 0 1 0 1.8 0a.9 .9 0 1 0 -1.8 0ZM339.6 266.6a.9 .9 0 1 0 1.8 0a.9 .9 0 1 0 -1.8 0Z'
const BELL_SEAM = 'M332.9 264.4C335 263.4 341 263.4 343.1 264.4'
const BELL_LOOP = 'M336.4 260.6a1.6 1.4 0 1 1 3.2 0'
// Karakusa gravado na metade de cima do guizo.
const BELL_SCROLL = 'M334.4 262.6Q335.8 261 337.2 262.2Q338.4 263.2 339.6 262Q340.8 261 342 262.2M335.4 261Q336.4 260.2 337 260.8M339.4 260.8Q340.2 260.2 341 260.8'
// Cordão torcido do guizo até a bainha, em dois fios.
const BELL_CORD = 'M336 248C336.8 252 337.4 256 338 260'
const BELL_CORD_TWIST = [249.5, 251.5, 253.5, 255.5, 257.5].map((y) => `M${num(335.6 + (y - 248) * 0.17)} ${y}l1.2 1`).join('')
// Borla: a cabeça enrolada em fio de ouro e os fios soltos que se abrem embaixo.
const TASSEL_HEAD = 'M334.6 270.2C335.6 269.4 340.4 269.4 341.4 270.2L341.8 274.2C340 275 336 275 334.2 274.2Z'
const TASSEL_WRAP = 'M334.4 271.6C336 272.2 340 272.2 341.6 271.6M334.3 273C336 273.6 340 273.6 341.7 273'
const TASSEL_THREADS = Array.from({ length: 13 }, (_, k) => {
  const u = k / 12
  const x = 334.6 + u * 7
  return `M${num(x)} 274.4Q${num(x + (u - 0.5) * 2)} 282 ${num(x + (u - 0.5) * 5 + (noise(k + 880) - 0.5) * 1.4)} ${num(289 + noise(k + 890) * 4)}`
}).join('')
const TASSEL_LIT = 'M335.4 275Q335 281 334.2 287M336.6 275Q336.4 282 336 289'

// Guizo dourado com borla, preso por dentro da bainha da manga e pendendo dela.
export function Bell() {
  const def = useDef()
  return (
    <g>
      <defs>
        <radialGradient id={def.id('robes-bell-shine')} cx=".3" cy=".25" r=".35">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0.9} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
        </radialGradient>
      </defs>
      <path d={BELL_CORD} stroke="#6B7A2E" strokeWidth={1.4} fill="none" />
      <path d={BELL_CORD_TWIST} stroke="#3E4A18" strokeWidth={0.4} fill="none" />
      <path d={TASSEL_THREADS} fill="none" stroke="#5E6C26" strokeWidth={0.55} strokeLinecap="round" />
      <path d={TASSEL_THREADS} fill="none" stroke="#8C9A48" strokeWidth={0.3} strokeLinecap="round" transform="translate(-0.3 0)" />
      <path d={TASSEL_LIT} fill="none" stroke="#C8D27A" strokeWidth={0.35} strokeLinecap="round" opacity={0.7} />
      <path d={TASSEL_HEAD} fill="#6B7A2E" stroke="#3E4A18" strokeWidth={0.3} />
      <path d={TASSEL_WRAP} fill="none" stroke={GOLD} strokeWidth={0.5} />
      <path d={BELL_LOOP} fill="none" stroke="#8A5A1C" strokeWidth={0.9} />
      <circle cx="338" cy="265" r="5.2" fill={def.url('tamamo-bell')} stroke="#8A5A1C" strokeWidth={0.5} />
      <path d={BELL_SEAM} fill="none" stroke="#6A4410" strokeWidth={0.5} />
      <path d={BELL_SEAM} fill="none" stroke="#FFF1B0" strokeWidth={0.3} opacity={0.6} transform="translate(0 -0.5)" />
      <path d={BELL_SCROLL} fill="none" stroke="#8A5A1C" strokeWidth={0.3} opacity={0.75} />
      <path d={BELL_SLOT} fill="none" stroke="#3A2408" strokeWidth={0.9} strokeLinecap="round" />
      <path d={BELL_HOLES} fill="#3A2408" />
      <path d="M338 267.6V270" stroke="#3A2408" strokeWidth={0.7} />
      {/* Luz refletida do tecido vermelho embaixo do guizo e o brilho do luar no alto. */}
      <path d="M334 268.4Q338 270.8 342 268.4" fill="none" stroke="#E8505C" strokeWidth={0.6} opacity={0.45} />
      <circle cx="338" cy="265" r="5.2" fill={def.url('robes-bell-shine')} />
    </g>
  )
}

/** Mo: a cauda branca de seda que arrasta atrás dela, em pregas, com a beira-mar pintada e os cordões vermelhos. */
export function Train({ s }: { s: number }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <clipPath id={def.id('robes-mo-clip')}><path d={MO} /></clipPath>
        <linearGradient id={def.id('robes-mo-fade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset=".55" stopColor="#FFFFFF" stopOpacity={0} />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity={0.9} />
        </linearGradient>
      </defs>
      <path d={MO} fill="#F4F1EA" stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.4} />
      <g clipPath={def.url('robes-mo-clip')}>
        <path d={MO_SHADE} fill={SILK_SHADE} opacity={0.22} />
        <path d={MO_CREASES} fill="none" stroke="#A8A0B4" strokeWidth={0.6} opacity={0.7} />
        <path d={MO_CREASE_LIT} fill="none" stroke="#FFFFFF" strokeWidth={1} strokeLinecap="round" opacity={0.75} />
        {/* Kaifu pintado: escamas de onda em fileiras, conchas e algas, apagando para a cintura. */}
        <path d={seigaihaTint} fill="#B8CCE4" opacity={0.35} />
        <path d={seigaihaRows} fill="none" stroke="#8FB0D0" strokeWidth={0.45} opacity={0.55} />
        <path d={KELP} fill="none" stroke="#6B8A4A" strokeWidth={0.8} strokeLinecap="round" opacity={0.6} />
        <path d={SHELLS.map(shell).join('')} fill="#E8B8A8" stroke="#9A6A5A" strokeWidth={0.35} opacity={0.8} />
        <path d={SHELLS.map(shellRibs).join('')} fill="none" stroke="#9A6A5A" strokeWidth={0.25} opacity={0.7} />
        <path d={SUHAMA} fill="#D8C48A" opacity={0.3} />
        <path d={pineTrunks} fill="none" stroke="#5A4630" strokeWidth={0.8} strokeLinecap="round" opacity={0.75} />
        <path d={pineNeedles} fill="none" stroke="#4E6A3A" strokeWidth={0.5} strokeLinecap="round" opacity={0.8} />
        <path d={PLOVERS.map(plover).join('')} fill="#5A6478" opacity={0.7} />
        <path d={KIRIHAKU} fill={GOLD} opacity={0.55} />
        <path d={MO} fill={def.url('tamamo-mo')} />
        <path d={MO_EDGE} fill="none" stroke="#7C7890" strokeWidth={2.6} opacity={0.3} transform="translate(0.4 1.4)" />
        <path d={MO_EDGE} fill="none" stroke="#FFFFFF" strokeWidth={1.2} opacity={0.75} />
        <path d={MO_EDGE} fill="none" stroke="#A8A0B4" strokeWidth={0.3} strokeDasharray="1 1.4" opacity={0.8} transform="translate(0.6 2.4)" />
        <path d={MO_DRAG} fill="none" stroke="#9A94AC" strokeWidth={0.6} strokeLinecap="round" opacity={0.7} />
        <path d={MO_HEM} fill="none" stroke="#7C7890" strokeWidth={1.6} opacity={0.5} />
        <path d={MO_HEM} fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.8} transform="translate(0 -1.4)" />
        <path d="M404 198L420 212L404 232Z" fill={CRIMSON_DEEP} opacity={0.18} />
        <Damage w={MO_WEAR} s={s} under="#3A3448" lit="#FFFFFF" />
        {s >= 3 && (
          <g strokeLinejoin="round" strokeLinecap="round">
            <path d={MO_TATTER_BACK} fill="#DCD4C8" stroke="#8A8274" strokeWidth={0.3} />
            <path d={MO_TATTERS} fill="none" stroke="#6A6274" strokeWidth={0.6} />
            <path d={MO_TATTER_THREADS} fill="none" stroke="#F4F1EA" strokeWidth={0.3} />
          </g>
        )}
      </g>
      <path d={WAVES} fill="none" stroke="#7FA3C4" strokeWidth={0.7} opacity={0.6} />
      <Hikigoshi s={s} />
      <path d={KOGOSHI} fill="none" stroke="#7E1414" strokeWidth={2} strokeLinecap="round" />
      <path d={KOGOSHI} fill="none" stroke="#B8322B" strokeWidth={1.4} strokeLinecap="round" />
      <path d={KOGOSHI_TWIST} fill="none" stroke="#6E0E10" strokeWidth={0.4} />
      <path d={KOGOSHI} fill="none" stroke="#F08A80" strokeWidth={0.35} strokeLinecap="round" opacity={0.6} transform="translate(-0.5 0)" />
      <path d={KOGOSHI_KNOT} fill="#B8322B" stroke="#6E0E10" strokeWidth={0.4} />
      <path d={KOGOSHI_FRAY} fill="none" stroke="#B8322B" strokeWidth={0.4} strokeLinecap="round" />
    </g>
  )
}

/** Os hikigoshi sobre a cauda do mo, com a sombra, a pintura, as pontas e, a 25%, o pedaço arrebentado. */
function Hikigoshi({ s }: { s: number }) {
  const cords = (s >= 3 ? [HIKIGOSHI[0], HIKIGOSHI_SNAPPED] : HIKIGOSHI).join('')
  const ends = s >= 3 ? HIKIGOSHI_ENDS.slice(0, 1) : HIKIGOSHI_ENDS
  return (
    <g fill="none" strokeLinecap="round">
      <path d={cords} stroke={SILK_SHADE} strokeWidth={3.4} opacity={0.35} transform="translate(0.8 1.3)" />
      <path d={cords} stroke="#A8946C" strokeWidth={2.8} />
      <path d={cords} stroke="#F4ECD8" strokeWidth={2.1} />
      <path d={cords} stroke={GOLD} strokeWidth={1.2} strokeDasharray="1 2.2" opacity={GLOSS[s]} />
      <path d={cords} stroke="#B8322B" strokeWidth={0.7} strokeDasharray="0.4 2.8" strokeDashoffset={-1.6} />
      <path d={cords} stroke="#FFFFFF" strokeWidth={0.4} opacity={0.7} transform="translate(-0.4 -0.7)" />
      <path d={blossomsOf(s).map(blossom).join('')} fill="#C23A44" stroke="none" />
      <path d={blossomsOf(s).map(([x, y]) => `M${num(x - 0.35)} ${num(y)}a.35 .35 0 1 0 .7 0a.35 .35 0 1 0 -.7 0Z`).join('')} fill={GOLD} stroke="none" opacity={0.4 + 0.6 * GLOSS[s]} />
      {s >= 2 && <path d={cords} stroke={MUD} strokeWidth={1.8} strokeDasharray="7 12 3 16" strokeDashoffset={-30} opacity={0.3} />}
      <path d={ends.map(([e, a]) => cutEnd(e, a)).join('')} stroke="#8A7A58" strokeWidth={0.5} />
      <path d={ends.map(([e, a]) => fringe(e, a, 2.6, 5)).join('')} stroke="#E4D8BC" strokeWidth={0.35} />
      {s >= 3 && (
        <g>
          <path d={SNAP_THREADS} stroke="#E4D8BC" strokeWidth={0.35} />
          <path d={SNAP_THREADS} stroke={CHAR} strokeWidth={0.5} strokeDasharray="0 3.4 1.4 9" />
          <ellipse cx={HIKIGOSHI_BREAK[0] + 0.6} cy={HIKIGOSHI_BREAK[1] + 0.6} rx={1.8} ry={1.4} fill={SOOT} opacity={0.6} />
        </g>
      )}
    </g>
  )
}

/** A manga de lá do karaginu, atrás do corpo (fora da isca): na sombra, só a borda de fora pega o luar. */
export function FarSleeve({ s }: { s: number }) {
  const def = useDef()
  return (
    <g>
      <defs><clipPath id={def.id('tamamo-far-clip')}><path d={FAR_SLEEVE} /></clipPath></defs>
      <path d={FAR_SLEEVE} fill={KARAGINU} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
      <g clipPath={def.url('tamamo-far-clip')}>
        <rect x="380" y="130" width="54" height="130" fill={def.url('tamamo-brocade')} />
        <Weave b={FAR_BROCADE} dim={0.55 * GLOSS[s]} />
        <path d={valleys(FAR_FOLDS)} fill="none" stroke={CRIMSON_DEEP} strokeWidth={2.4} strokeLinecap="round" opacity={0.4} />
        <path d={ridges(FAR_FOLDS)} fill="none" stroke={CRIMSON_LIT} strokeWidth={1} strokeLinecap="round" opacity={0.3} />
        <path d={FAR_SLEEVE} fill={def.url('tamamo-cloth')} />
        <path d="M384 132H436V262H384Z" fill="#14060C" opacity={0.16} />
        <path d="M392 132C406 140 414 160 418 184C422 208 426 228 430 246" fill="none" stroke={MOONLIT} strokeWidth={1.2} opacity={0.22} />
        <Damage w={FAR_WEAR} s={s} under="#2A1E3A" />
        <Kasane d={FAR_HEM} dx={0} dy={-2.6} />
        <MouthDepth d={FAR_HEM} dx={0} dy={-2.6} />
      </g>
    </g>
  )
}

/** Hakama escarlate, a calça-saia que aparece amontoada na barra, dos dois lados do uchiki. */
export function Hakama({ s }: { s: number }) {
  const def = useDef()
  return (
    <g>
      <defs><clipPath id={def.id('robes-hakama-clip')}><path d={HAKAMA} /></clipPath></defs>
      {/* A sombra de contato no chão, mais funda rente à barra. */}
      <ellipse cx={357} cy={301} rx={98} ry={2.4} fill="#140A14" opacity={0.3} />
      <path d={HAKAMA} fill="#B52A2A" stroke="#6E1414" strokeWidth={0.6} strokeOpacity={0.6} />
      <g clipPath={def.url('robes-hakama-clip')}>
        <path d={HAKAMA_UNDER} fill="none" stroke="#3A0A0C" strokeWidth={5} opacity={0.35} />
        <path d={HAKAMA_SHEEN} fill="none" stroke="#FFB4A0" strokeWidth={2.2} strokeLinecap="round" opacity={0.18} />
        <path d={HAKAMA_PLEATS} fill="none" stroke="#5E0E10" strokeWidth={1.2} strokeLinecap="round" opacity={0.5} />
        <path d={HAKAMA_LIT} fill="none" stroke="#F07A6A" strokeWidth={0.7} strokeLinecap="round" opacity={0.55} />
        <path d={HAKAMA_HEM} fill="none" stroke="#4A0A0C" strokeWidth={1.4} opacity={0.5} />
        <path d={HAKAMA_STITCH} fill="none" stroke="#E86A5A" strokeWidth={0.25} strokeDasharray="0.8 1.1" opacity={0.6} />
        <path d={HAKAMA_INSIDE} fill="#5E0E10" stroke="#3A0A0C" strokeWidth={0.3} />
        <Damage w={HAKAMA_WEAR} s={s} under="#3A0A0A" lit="#F07A6A" />
      </g>
      <path d="M276 296C286 292 296 292 304 294" fill="none" stroke="#6E1414" strokeWidth={0.7} opacity={0.5} />
    </g>
  )
}

/** Uchiki lavanda: o tatewaku tecido com as folhinhas, o brilho do cetim nas dobras e o amontoado no chão. */
export function Uchiki({ s }: { s: number }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <clipPath id={def.id('tamamo-robe-clip')}><path d={ROBE} /></clipPath>
        {/* Sombra que a barra do karaginu joga sobre o uchiki. */}
        <linearGradient id={def.id('robes-hem-shadow')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A0E2A" stopOpacity={0.5} />
          <stop offset="1" stopColor="#1A0E2A" stopOpacity={0} />
        </linearGradient>
        <linearGradient id={def.id('robes-floor')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A0E2A" stopOpacity={0} />
          <stop offset="1" stopColor="#1A0E2A" stopOpacity={0.35} />
        </linearGradient>
      </defs>
      <path d={ROBE} fill={UCHIKI} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.6} />
      <g clipPath={def.url('tamamo-robe-clip')}>
        <path d={tatewaku} fill="none" stroke="#8A78B4" strokeWidth={0.5} opacity={0.55} />
        <path d={tatewaku} fill="none" stroke={LAVENDER_LIT} strokeWidth={0.3} opacity={0.35} transform="translate(0.5 -0.4)" />
        <path d={valleys(UCHIKI_FOLDS)} fill="none" stroke={LAVENDER_DEEP} strokeWidth={3} strokeLinecap="round" opacity={0.28} />
        <path d="M330 214C322 240 312 270 304 298M358 214C356 244 352 274 350 298M386 212C390 240 396 270 402 298" fill="none" stroke="#5E4E7E" strokeWidth={1} opacity={0.5} />
        <path d={ridges(UCHIKI_FOLDS)} fill="none" stroke={LAVENDER_LIT} strokeWidth={1.2} strokeLinecap="round" opacity={0.35} />
        <path d={SATIN} fill="none" stroke="#FFFFFF" strokeWidth={0.6} strokeLinecap="round" opacity={0.35} />
        <path d={sprigStems} fill="none" stroke="#5A6428" strokeWidth={0.5} opacity={0.6} />
        <path d={sprigsOf(true)} fill="#F5EFE3" opacity={0.7} />
        <path d={sprigsOf(false)} fill="#6B7A2E" opacity={0.7} />
        <path d={sprigRibs} fill="none" stroke="#4E3E70" strokeWidth={0.25} opacity={0.5} />
        <path d="M290 200H436V222H290Z" fill={def.url('robes-hem-shadow')} />
        <path d="M270 270H440V302H270Z" fill={def.url('robes-floor')} />
        {/* A manga de cá pesa sobre o uchiki e joga a sombra para baixo e para a direita, longe da luz. */}
        <path d="M300 247C322 258 350 258 372 248L378 258C352 268 322 266 302 256Z" fill="#1A0E2A" opacity={0.18} />
        <path d="M370 160C376 190 378 220 374 250L380 252C384 222 382 190 376 162Z" fill="#1A0E2A" opacity={0.16} />
        <path d={HEM_POOL} fill="none" stroke={LAVENDER_DEEP} strokeWidth={1.2} opacity={0.45} />
        <path d={HEM_POOL_LIT} fill="none" stroke={LAVENDER_LIT} strokeWidth={0.7} strokeLinecap="round" opacity={0.55} />
        <Kasane d="M350 122C340 150 328 190 316 230C308 256 300 280 292 302" dx={2.6} dy={0} />
        <Kasane d="M272 299.5H436" dx={0} dy={-2.6} />
        <Damage w={UCHIKI_WEAR} s={s} under="#2A1A2A" lit={LAVENDER_LIT} />
        <rect x="270" y="110" width="170" height="192" fill={def.url('tamamo-cloth')} />
        {/* Luz quente do jardim na borda esquerda e o luar frio na direita, de raspão. */}
        <path d="M313 140C306 168 300 206 293 244C289 266 283 286 276 300" fill="none" stroke={WARM} strokeWidth={2.4} opacity={0.22} />
        <path d="M415 218C420 248 426 276 432 300" fill="none" stroke={MOONLIT} strokeWidth={1.4} opacity={0.18} />
      </g>
    </g>
  )
}

/** Karaginu: a jaqueta curta de brocado vermelho com as karahana douradas; na isca, sem a gola de cima. */
export function Karaginu({ bare, s }: { bare: boolean; s: number }) {
  const def = useDef()
  return (
    <g>
      <defs>
        <clipPath id={def.id('tamamo-body-clip')}><path d={KARAGINU_BODY} /></clipPath>
        {/* Luar nos ombros, apagando para baixo. */}
        <linearGradient id={def.id('robes-shoulders')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={MOONLIT} stopOpacity={0.24} />
          <stop offset=".35" stopColor={MOONLIT} stopOpacity={0} />
        </linearGradient>
      </defs>
      <g filter={def.url('tamamo-layer-shadow')}>
        <path d={KARAGINU_BODY} fill={KARAGINU} />
        <g clipPath={def.url('tamamo-body-clip')}>
          <rect x="300" y="110" width="116" height="104" fill={def.url('tamamo-brocade')} />
          <Weave b={BODY_BROCADE} dim={GLOSS[s]} />
          <path d={valleys(BODY_FOLDS)} fill="none" stroke={CRIMSON_DEEP} strokeWidth={2.6} strokeLinecap="round" opacity={0.42} />
          <path d={ridges(BODY_FOLDS)} fill="none" stroke={CRIMSON_LIT} strokeWidth={1.1} strokeLinecap="round" opacity={0.4} />
          <path d={SHOULDER_CREASE.valley} fill="none" stroke={CRIMSON_DEEP} strokeWidth={1.8} strokeLinecap="round" opacity={0.38} />
          <path d={SHOULDER_CREASE.ridge} fill="none" stroke={MOONLIT} strokeWidth={0.7} strokeLinecap="round" opacity={0.3} />
          <path d={BODY_STRAIN} fill="none" stroke={CRIMSON_DEEP} strokeWidth={0.8} strokeLinecap="round" opacity={0.35} />
          <path d={SHOULDER_SEAM} fill="none" stroke={CRIMSON_DEEP} strokeWidth={0.6} strokeDasharray="1.2 1" opacity={0.55} />
          <path d={SHOULDER_SEAM} fill="none" stroke={CRIMSON_LIT} strokeWidth={0.4} opacity={0.4} transform="translate(-0.8 0)" />
          <Damage w={BODY_WEAR} s={s} under={UCHIKI} />
          {s >= 3 && (
            <g>
              <path d={SEAM_GAP} fill={UCHIKI} stroke={CHAR} strokeWidth={0.3} />
              <path d={SEAM_BROKEN} fill="none" stroke="#D9AE4E" strokeWidth={0.3} strokeLinecap="round" />
            </g>
          )}
          <Kasane d="M342 118L352 134" dx={-2.4} dy={0.4} />
          <Kasane d="M366 118L352 134" dx={2.4} dy={0.4} />
          <rect x="300" y="110" width="116" height="104" fill={def.url('tamamo-cloth')} />
          <rect x="300" y="110" width="116" height="104" fill={def.url('robes-shoulders')} />
          {/* A barra curta do karaginu tem espessura: o forro verde-dourado vira por baixo, com a borda acesa. */}
          <path d="M304 200C330 208 380 210 413 202V214H304Z" fill={CRIMSON_DEEP} opacity={0.3} />
          <path d="M313 140C309 160 306 182 304 204" fill="none" stroke={WARM} strokeWidth={2} opacity={0.24} />
        </g>
      </g>
      <path d="M305 206.4C330 214.4 380 216.4 412.6 208.4" fill="none" stroke="#6B7A2E" strokeWidth={1.2} opacity={0.85} />
      <path d={bare ? 'M304 204C330 212 380 214 413 206' : 'M313 140C309 160 306 182 304 204C330 212 380 214 413 206'} fill="none" stroke={GOLD} strokeWidth={1.4} />
      <path d={bare ? 'M304 203.2C330 211.2 380 213.2 413 205.2' : 'M312.4 140C308.4 160 305.4 182 303.4 203.4C330 211.2 380 213.2 413 205.2'} fill="none" stroke="#FFF0B8" strokeWidth={0.4} opacity={0.6} />
    </g>
  )
}

/** Manga de cá (d: inteira, rasgada ou, na isca, só o kimono caído sobre o braço, atravessado pela gola). */
export function Sleeve({ d, bare, torn, s }: { d: string; bare: boolean; torn: boolean; s: number }) {
  const def = useDef()
  return (
    <g>
      <defs><clipPath id={def.id('tamamo-sleeve-clip')}><path d={d} /></clipPath></defs>
      <path d={d} fill={KARAGINU} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.5} />
      <g clipPath={def.url('tamamo-sleeve-clip')}>
        <rect x="292" y="124" width="84" height="134" fill={def.url('tamamo-brocade')} />
        <Weave b={SLEEVE_BROCADE} dim={GLOSS[s]} />
        {bare ? (
          <g>
            <path d={LURE_SAG} fill="none" stroke={CRIMSON_DEEP} strokeWidth={2.2} strokeLinecap="round" opacity={0.4} />
            <path d={LURE_SAG_LIT} fill="none" stroke={CRIMSON_LIT} strokeWidth={0.9} strokeLinecap="round" opacity={0.4} />
          </g>
        ) : (
          <g>
            <path d={valleys(SLEEVE_FOLDS)} fill="none" stroke={CRIMSON_DEEP} strokeWidth={3} strokeLinecap="round" opacity={0.42} />
            <path d="M330 150C328 182 322 214 314 244M350 156C350 188 348 218 346 250" fill="none" stroke="#4A0A14" strokeWidth={0.9} opacity={0.5} />
            <path d={ridges(SLEEVE_FOLDS)} fill="none" stroke={CRIMSON_LIT} strokeWidth={1.2} strokeLinecap="round" opacity={0.42} />
            <path d={SLEEVE_ELBOW} fill="none" stroke={CRIMSON_DEEP} strokeWidth={0.9} strokeLinecap="round" opacity={0.4} />
            <path d={SLEEVE_BELLY} fill="none" stroke={CRIMSON_DEEP} strokeWidth={1.4} strokeLinecap="round" opacity={0.38} />
            <path d={SLEEVE_CREASE.valley} fill="none" stroke={CRIMSON_DEEP} strokeWidth={2} strokeLinecap="round" opacity={0.36} />
            <path d={SLEEVE_CREASE.ridge} fill="none" stroke={MOONLIT} strokeWidth={0.8} strokeLinecap="round" opacity={0.26} />
          </g>
        )}
        {!bare && <Damage w={SLEEVE_WEAR} s={s} under="#2A1220" />}
        {bare && <Kasane d={SLEEVE_TOP} dx={0} dy={2.6} />}
        {bare && <path d={SLEEVE_TOP} fill="none" stroke={GOLD} strokeWidth={1.2} transform="translate(0 15.6)" />}
        {!bare && <path d={MOUTH_WRIST} fill="none" stroke="#0E0408" strokeWidth={4} strokeLinecap="round" opacity={0.3} />}
        {!bare && <Kasane d={SLEEVE_MOUTH} dx={2.6} dy={0} />}
        {!bare && <MouthDepth d={SLEEVE_MOUTH} dx={2.6} dy={0} />}
        <rect x="292" y="124" width="84" height="134" fill={def.url('tamamo-sleeve')} />
        {/* O ombro de cima pega o luar; a borda de fora, a luz quente do jardim. */}
        <path d="M336 126C322 130 310 137 302 146" fill="none" stroke={MOONLIT} strokeWidth={2.4} strokeLinecap="round" opacity={0.3} />
        <path d="M336 126C348 129 358 138 364 154" fill="none" stroke={MOONLIT} strokeWidth={1.4} strokeLinecap="round" opacity={0.2} />
        {!bare && <path d="M296 170C294 196 294 222 298 246" fill="none" stroke={WARM} strokeWidth={2} opacity={0.2} transform="translate(2.6 0)" />}
        {!bare && <path d={SODETSUKE} fill="none" stroke={CRIMSON_DEEP} strokeWidth={0.6} strokeDasharray="1.2 1" opacity={0.55} />}
        {!bare && !torn && (
          <g>
            <path d={SLEEVE_HEM} fill="none" stroke={CRIMSON_DEEP} strokeWidth={3} opacity={0.4} />
            <path d={SLEEVE_HEM} fill="none" stroke={KASANE[1]} strokeWidth={0.8} opacity={0.7} transform="translate(0 -1.2)" />
            <path d={SLEEVE_HEM} fill="none" stroke={CRIMSON_LIT} strokeWidth={0.6} opacity={0.5} transform="translate(0 -2.6)" />
          </g>
        )}
        {/* Rasgada, a bainha arrancada mostra as camadas de dentro ao longo dos dentes. */}
        {torn && KASANE.slice(1, 5).map((c, k) => <path key={c} d={TEAR} fill="none" stroke={c} strokeWidth={1.4} strokeLinejoin="round" transform={`translate(${num(k * 0.4)} ${num(-1.2 - k * 1.3)})`} opacity={0.85} />)}
        {torn && <path d={TEAR} fill="none" stroke={CRIMSON_DEEP} strokeWidth={4} strokeLinejoin="round" opacity={0.35} transform="translate(0 -6.6)" />}
      </g>
      {!bare && !torn && (
        <g>
          <path d={LINING_FLAP_SHADE} fill="#1A0810" opacity={0.4} />
          <path d={LINING_FLAP} fill="#7A8A36" stroke="#4E5A1E" strokeWidth={0.4} />
          <path d={LINING_FLAP_CREASE} fill="none" stroke={KASANE[0]} strokeWidth={0.6} />
          <path d={LINING_FLAP_LIT} fill="none" stroke="#C8D48A" strokeWidth={0.5} strokeLinecap="round" opacity={0.6} />
        </g>
      )}
      {torn && (
        <g fill="none" strokeLinecap="round">
          <path d={FRAY} stroke="#7E1420" strokeWidth={0.5} />
          <path d={FRAY} stroke="#D9AE4E" strokeWidth={0.25} opacity={0.7} transform="translate(0.6 0)" />
          <path d={LOOSE_THREADS} stroke="#9C1C2C" strokeWidth={0.45} />
          <path d={LOOSE_THREADS} stroke={KASANE[0]} strokeWidth={0.3} opacity={0.8} transform="translate(1.2 0.4)" />
        </g>
      )}
    </g>
  )
}

/** Na isca, a manga do braço do leque pendurada no antebraço, que gira para cima quando ela ergue a mão. */
export function SwingSleeve() {
  const def = useDef()
  return (
    <g>
      <defs><clipPath id={def.id('tamamo-swing-clip')}><path d={SWING_SLEEVE} /></clipPath></defs>
      <path d={SWING_SLEEVE} fill={KARAGINU} stroke={EDGE} strokeWidth={0.7} strokeOpacity={0.5} />
      <g clipPath={def.url('tamamo-swing-clip')}>
        <Weave b={SWING_BROCADE} />
        <path d={valleys(SWING_FOLDS)} fill="none" stroke={CRIMSON_DEEP} strokeWidth={2.6} strokeLinecap="round" opacity={0.4} />
        <path d={ridges(SWING_FOLDS)} fill="none" stroke={CRIMSON_LIT} strokeWidth={1} strokeLinecap="round" opacity={0.4} />
        <Kasane d={SWING_MOUTH} dx={-2.6} dy={0} />
        <MouthDepth d={SWING_MOUTH} dx={-2.6} dy={0} />
        <rect x="292" y="176" width="86" height="96" fill={def.url('tamamo-sleeve')} />
        <path d="M300 198C318 193 340 188 358 185" fill="none" stroke={MOONLIT} strokeWidth={1.8} strokeLinecap="round" opacity={0.28} />
      </g>
    </g>
  )
}

/** Na isca, a manga de lá subindo com o antebraço que puxa a gola. */
export function LeftSleeve() {
  const def = useDef()
  return (
    <g>
      <defs><clipPath id={def.id('tamamo-cuff-clip')}><path d={LEFT_SLEEVE} /></clipPath></defs>
      <path d={LEFT_SLEEVE} fill={KARAGINU} stroke={EDGE} strokeWidth={0.6} strokeOpacity={0.5} />
      <g clipPath={def.url('tamamo-cuff-clip')}>
        <Weave b={LEFT_BROCADE} dim={0.8} />
        <path d={valleys(LEFT_FOLDS)} fill="none" stroke={CRIMSON_DEEP} strokeWidth={2.4} strokeLinecap="round" opacity={0.42} />
        <path d={ridges(LEFT_FOLDS)} fill="none" stroke={CRIMSON_LIT} strokeWidth={0.9} strokeLinecap="round" opacity={0.36} />
        <Kasane d={LEFT_SLEEVE_MOUTH} dx={2.6} dy={0} />
        <MouthDepth d={LEFT_SLEEVE_MOUTH} dx={2.6} dy={0} />
        <path d={LEFT_SLEEVE} fill={def.url('tamamo-cloth')} />
        <path d="M396 149C408 156 418 170 422 190" fill="none" stroke={MOONLIT} strokeWidth={1.4} strokeLinecap="round" opacity={0.24} />
      </g>
    </g>
  )
}
