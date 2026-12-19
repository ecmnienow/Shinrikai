import type { Pt } from '../../battle/art'

/**
 * Medidas e cores compartilhadas pelas partes do Kinkaku-ji. A vista é a clássica, da margem sudeste do Kyōko-chi (o
 * "lago espelho") olhando para noroeste: o pavilhão na margem norte, de frente para o sul, com o Sōsei (o pavilhão de
 * pesca) avançando sobre a água à esquerda; à esquerda do lago a ilha Ashiwara e as ilhotas com pinheiros, atrás o
 * monte Kinugasa e as serras de Kitayama.
 */
export { FADE_MS, on, SEASONS, type Season } from '../season'

export const W = 1280
export const H = 720
// Linha d'água da margem norte, ao pé do pavilhão: o reflexo do fundo é espelhado em torno dela.
export const SHORE = 432

/**
 * Pavilhão (Shariden), de frente para quem olha, com a face leste fugindo para a direita: a fachada sul vai de left a
 * right; a face leste ocupa depth px a mais e sobe rise px no fundo. Os y são os níveis de cada andar.
 */
export const PAVILION = {
  left: 640,
  right: 830,
  depth: 42,
  rise: 6,
  // Térreo (Hōsui-in, madeira natural e reboco branco): piso da varanda e topo das paredes.
  floor1: 422,
  top1: 372,
  // Beiral fino entre o térreo e o segundo andar.
  eave1: 368,
  // Segundo andar (Chōon-dō, folheado a ouro, com a varanda de guarda-corpo).
  floor2: 362,
  top2: 318,
  // Telhado grande: beiral no meio da fachada e pontas que se erguem.
  eave2: 312,
  eave2Tip: 300,
  eave2Span: [600, 880] as Pt,
  // Terceiro andar (Kukkyō-chō, ouro por dentro e por fora, com as janelas em sino), mais estreito.
  floor3: 286,
  top3: 250,
  left3: 690,
  right3: 790,
  // Telhado piramidal (hōgyō) e a fênix dourada no topo.
  eave3: 246,
  eave3Tip: 236,
  eave3Span: [664, 830] as Pt,
  apex: [746, 206] as Pt,
  phoenixTop: 178,
  // Sōsei, o pavilhão de pesca a oeste, sobre a água.
  sosei: [588, 640] as Pt,
}

// Paleta por estação (primavera, verão, outono, inverno): cada parte pode ter as próprias, mas estas amarram o conjunto.
export const PALETTE = {
  skyTop: ['#93B6D8', '#3C7CC6', '#4C84C4', '#A4AEBA'],
  skyLow: ['#ECE4E6', '#C4DCEE', '#F2DAB4', '#DADEE2'],
  haze: ['#E8E2EA', '#D2E2EE', '#EEDCC4', '#E2E6EA'],
  // Cor da luz que bate nas faces voltadas para o sul (o sol fica atrás de quem olha).
  light: ['#FFF4E4', '#FFFFF2', '#FFD8A0', '#EAF0FF'],
  far: ['#A8B4CA', '#7C98BA', '#98A2B8', '#BAC2CC'],
  waterTop: ['#3E5E52', '#264E44', '#40503E', '#4E5A60'],
  waterLow: ['#7E9AA8', '#4C84A6', '#6C889A', '#8A969E'],
  pine: ['#3C6838', '#2C582C', '#385C34', '#324E38'],
  pineLight: ['#6C984C', '#58883E', '#688846', '#5C785C'],
  cedar: ['#2C4834', '#224030', '#2C4230', '#283C34'],
  broadleaf: ['#5C8844', '#3C6C32', '#4C6C38', '#44603C'],
  maple: ['#98C848', '#4C8832', '#C8321C', '#6A5048'],
  mapleLight: ['#C8E876', '#78AE4E', '#F2682A', '#8A7068'],
  cherry: ['#F4C6D2', '#487832', '#C86838', '#6A5650'],
  ginkgo: ['#A6C65E', '#4C8838', '#F2C02E', '#7A6A58'],
  moss: ['#86AC48', '#5C8C38', '#788A3C', '#5E7A4A'],
  grass: ['#98BE5E', '#689842', '#BEA65E', '#B4AC96'],
  bark: ['#5A4A3C', '#4E4034', '#5A4636', '#4A4440'],
  rock: ['#8A8A82', '#7C7C72', '#8A8274', '#8C9096'],
  gold: ['#E8BC48', '#F4C83E', '#F0B036', '#E0BA56'],
  goldLight: ['#FFF0A6', '#FFF6B6', '#FFE088', '#FFF4D0'],
  goldShade: ['#A6781C', '#AE7E16', '#9E6418', '#887240'],
  roof: ['#4A3A30', '#46362C', '#4A382C', '#3E3834'],
  wood: ['#8A6A4C', '#866448', '#8C6646', '#7E6A58'],
}
export const SNOW = '#F4F8FC'
export const SNOW_SHADE = '#C6D2E2'
