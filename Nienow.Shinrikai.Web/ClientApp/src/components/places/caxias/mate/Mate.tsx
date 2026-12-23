import { memo } from 'react'
import { at } from '../draw'
import { g3, px, type Season } from '../layout'
import { BenchBack, BenchSeat } from './Bench'
import { Dog } from './Dog'
import { GearDefs, MateBag, Steam } from './gear'
import { Nonna } from './Nonna'
import { Nonno } from './Nonno'
import { STEAM } from './wardrobe'

/**
 * A roda de chimarrão no gramado: o nonno toma, baixa a cuia, a nonna serve a água da térmica e ele volta a tomar, numa
 * volta de 16 s. O banco fica à noite; eles e o cachorro são do dia. Tudo em centímetros, com o chão do banco em (0, 0).
 */
const [X, Z] = [-4.35, 14]
const place = `translate(${at(g3(X, Z))}) scale(${(px(Z) / 100).toFixed(3)})`
const [HIM, HER] = [-34, 35]

export const MateBench = memo(() => <g transform={place}><BenchBack /><BenchSeat /></g>)

export const Mate = memo(({ s }: { s: Season }) => (
  <g transform={place}>
    <GearDefs />
    <g transform="translate(-101 3)"><MateBag /></g>
    <g transform={`translate(${HER} 0)`}><Nonna s={s} /></g>
    {/* Água caindo na cuia, só enquanto a térmica está inclinada. */}
    <path className="cx-mate-stream" d="M14.4 -76Q13.6 -73 13.6 -69.5" fill="none" stroke="#DDF1F8" strokeWidth="1.2" strokeLinecap="round" />
    <g transform={`translate(${HIM} 0)`}><Nonno s={s} /></g>
    <g transform="translate(13 -72)"><g className="cx-mate-served"><Steam strength={STEAM[s]} /></g></g>
    <g transform="translate(-28 -116)"><g className="cx-mate-sipped"><Steam strength={STEAM[s]} /></g></g>
    <g transform="translate(80 15)"><Dog /></g>
  </g>
))
