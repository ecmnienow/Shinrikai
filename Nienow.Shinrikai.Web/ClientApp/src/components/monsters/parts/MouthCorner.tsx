import { useId, type ReactNode, type SVGProps } from 'react'
import { pt, useDef, type Pt } from '../../battle/art'
import { EDGE, Grain, type Field, type JawMotion } from '../Dragon'

/*
 * Canto da boca dos dragões feitos sobre o Dragon, como o masseter do dracolich: atrás, a bochecha (a mesma pele da
 * cabeça), do arco da bochecha (a–b, presa no crânio) até a quina da mandíbula (c–d); na frente dela, a membrana da
 * comissura, a pele interna que liga os lábios. Escondem a fresta entre os lábios e o fundo aceso da boca; ao abrir no
 * sopro, a borda de baixo vai com a mandíbula e as duas esticam (a membrana mais, por ser a mais próxima da frente).
 * Liga-se pelo DragonLook.mouth (sob os espinhos da cabeça) ou desenhado no head da aparência (por cima de tudo).
 */
export type Fold = { a: Pt; co: Pt; b: Pt; c: Pt; ci: Pt; d: Pt; cl: Pt; cr: Pt }
// Bochecha rasa, dentro do contorno da cabeça.
export const FLAT_CHEEK: Fold = { a: [256, 110], co: [272, 107.5], b: [288, 106], c: [254, 121.5], ci: [272, 124.5], d: [288, 118.5], cl: [261, 116], cr: [291, 112] }
// Bochecha cheia, que passa da nuca e desce abaixo do lábio (dragão do vento e Abadom).
export const CHEEK_FOLD: Fold = { a: [254, 107], co: [272, 103], b: [292, 102], c: [252, 124], ci: [272, 130], d: [292, 121], cl: [260, 116], cr: [298, 112] }
// A membrana fica na fresta entre os lábios (de cima em y 116, a mandíbula em y 120): fechada, só um fio.
export const WEB_FOLD: Fold = { a: [234, 115.6], co: [248, 116.2], b: [262, 115.6], c: [234, 119.6], ci: [248, 120.6], d: [262, 120.4], cl: [244, 117.6], cr: [266, 118] }

const mix = (p: Pt, q: Pt, f: number): Pt => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]
const bez = (p: Pt, c: Pt, q: Pt, t: number) => mix(mix(p, c, t), mix(c, q, t), t)
const opened = (f: Fold, jaw: JawMotion): Fold => ({ ...f, c: jaw.open(f.c), ci: jaw.open(f.ci), d: jaw.open(f.d), cl: jaw.open(f.cl, 0.5), cr: jaw.open(f.cr, 0.5) })

/*
 * Contorno; a borda de baixo e de trás (a de cima some na cabeça); o vinco da frente, onde a pele dobra; a borda livre
 * da membrana (rim), côncava para a quina; e as rugas, que atravessam a membrana inteira, da borda livre à quina, e se
 * fecham para ela sem chegar a um ponto (u ao longo da boca, v de cima para baixo; o recorte as apara no contorno).
 */
function foldShapes({ a, co, b, c, ci, d, cl, cr }: Fold) {
  const at = (u: number, v: number) => mix(bez(a, co, b, u), bez(c, ci, d, u), v)
  return {
    outline: `M${pt(a)}Q${pt(co)} ${pt(b)}Q${pt(cr)} ${pt(d)}Q${pt(ci)} ${pt(c)}Q${pt(cl)} ${pt(a)}Z`,
    edge: `M${pt(b)}Q${pt(cr)} ${pt(d)}Q${pt(ci)} ${pt(c)}`,
    crease: `M${pt(mix(a, co, 0.1))}Q${pt(mix(cl, ci, 0.15))} ${pt(mix(c, ci, 0.1))}`,
    rim: `M${pt(a)}Q${pt(cl)} ${pt(c)}`,
    wrinkles: [0.08, 0.24, 0.4, 0.56, 0.72, 0.88].map((v) => `M${pt(at(0, v))}Q${pt(at(0.5, 0.5 + (v - 0.5) * 0.75))} ${pt(at(1.1, 0.5 + (v - 0.5) * 0.3))}`).join(''),
  }
}

// Caminho da dobra f que acompanha a boca: fechado como está, aberto com a borda de baixo levada pela mandíbula.
export const morph = (f: Fold, jaw: JawMotion) => {
  const [shut, wide] = [foldShapes(f), foldShapes(opened(f, jaw))]
  return (key: keyof typeof shut, props: SVGProps<SVGPathElement>) => <path d={shut[key]} {...props}>{jaw.sync('d', shut[key], wide[key])}</path>
}

/**
 * A bochecha (skin, com o revestimento field) e a membrana (flesh, escurecendo para o fundo da quina). ink pinta o vinco
 * e a borda, shine o brilho do vinco, wet a borda livre molhada da membrana; fan, se vier, é o brilho das rugas. inWeb vai
 * dentro do recorte da membrana, between entre ela e a bochecha, e webClass anima a membrana.
 */
export function MouthCorner({ jaw, skin, field, flesh, cheek = FLAT_CHEEK, ink = EDGE, shine = '#FFC9B2', wet = '#E08070', fan, webClass, inWeb, between }: {
  jaw: JawMotion; skin: string; field: Field; flesh: string; cheek?: Fold; ink?: string; shine?: string; wet?: string; fan?: string; webClass?: string; inWeb?: ReactNode; between?: ReactNode
}) {
  const def = useDef()
  const id = `mouth${useId().replace(/:/g, '')}`
  const [fold, web] = [morph(cheek, jaw), morph(WEB_FOLD, jaw)]
  return (
    <g>
      <linearGradient id={`${id}-depth`} gradientUnits="userSpaceOnUse" x1="236" y1="0" x2="264" y2="0">
        <stop offset="0" stopColor={flesh} />
        <stop offset="1" stopColor="#240605" />
      </linearGradient>
      <clipPath id={`${id}-web`}>{web('outline', {})}</clipPath>
      {web('outline', { fill: `url(#${id}-depth)`, className: webClass })}
      <g clipPath={`url(#${id}-web)`} fill="none">
        {fan && web('wrinkles', { stroke: '#2A0606', strokeWidth: 0.5, opacity: 0.35 })}
        {fan && web('wrinkles', { stroke: fan, strokeWidth: 0.35, opacity: 0.25, transform: 'translate(0 0.6)' })}
        {inWeb}
        <rect width="680" height="330" fill={def.url('dragon-head-form')} />
      </g>
      {web('rim', { fill: 'none', stroke: wet, strokeWidth: 0.6, strokeLinecap: 'round', opacity: 0.6 })}
      {between}
      <clipPath id={`${id}-cheek`}>{fold('outline', {})}</clipPath>
      {fold('outline', { fill: skin })}
      <Grain clip={`${id}-cheek`} field={field} form={def.url('dragon-head-form')} />
      <g clipPath={`url(#${id}-cheek)`} fill="none">
        {fold('crease', { stroke: ink, strokeWidth: 1, opacity: 0.35 })}
        {fold('crease', { stroke: shine, strokeWidth: 0.5, opacity: 0.25, transform: 'translate(1 0)' })}
      </g>
      {fold('edge', { fill: 'none', stroke: ink, strokeWidth: 0.7, strokeOpacity: 0.4 })}
    </g>
  )
}
