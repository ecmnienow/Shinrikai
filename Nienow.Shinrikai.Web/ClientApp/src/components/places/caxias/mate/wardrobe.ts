/** Pele de sol de roça: luz, meio-tom, sombra e o rosado do nariz e das bochechas. */
export const SKIN = { light: '#F3C9A4', mid: '#E2AA82', shade: '#BC7D5A', deep: '#8E5640', blush: '#D9826A' }

/** Tecido: claro do lado do sol, cor, sombra e dobra funda. */
export type Cloth = [string, string, string, string]
type Nonno = { hat: 'felt' | 'straw' | 'beret'; shirt: Cloth; vest: Cloth | null; poncho: Cloth | null; trousers: Cloth; scarf: Cloth }
export const NONNO: Nonno[] = [
  { hat: 'felt', shirt: ['#FFFFFF', '#E9EEF2', '#BCC8D4', '#8E9EB0'], vest: ['#8A6A4C', '#6C4E36', '#4A3424', '#2E2018'], poncho: null, trousers: ['#B8AC90', '#978A6E', '#6E634C', '#494132'], scarf: ['#E8584A', '#C6302C', '#8C1C20', '#5C1016'] },
  { hat: 'straw', shirt: ['#FFFDF4', '#F3EBD8', '#CFC2A6', '#A39474'], vest: null, poncho: null, trousers: ['#A8B0B4', '#838C92', '#5C656C', '#3C434A'], scarf: ['#E8584A', '#C6302C', '#8C1C20', '#5C1016'] },
  { hat: 'felt', shirt: ['#C9D8E4', '#9FB6C8', '#6E889E', '#4A6076'], vest: ['#7C8456', '#5E663E', '#40472A', '#282D1A'], poncho: null, trousers: ['#A08C6C', '#7C6A4E', '#584A36', '#382E22'], scarf: ['#E8584A', '#C6302C', '#8C1C20', '#5C1016'] },
  { hat: 'beret', shirt: ['#B8BCC4', '#8E949E', '#646A76', '#42474F'], vest: null, poncho: ['#B08258', '#8C6240', '#63422A', '#40291A'], trousers: ['#77706A', '#585250', '#3E3937', '#262322'], scarf: ['#E8584A', '#C6302C', '#8C1C20', '#5C1016'] },
]
type Nonna = { dress: Cloth; print: string; top: Cloth; apron: boolean; shawl: Cloth | null; cap: Cloth | null; sleeves: 'short' | 'long'; stockings: string }
export const NONNA: Nonna[] = [
  { dress: ['#9CC4DC', '#6FA2C4', '#4A7A9E', '#30587A'], print: '#FFFFFF', top: ['#F8D9DE', '#EDB9C4', '#C98A9A', '#9C6070'], apron: true, shawl: null, cap: null, sleeves: 'long', stockings: '#DDA788' },
  { dress: ['#F4C6B0', '#E59C86', '#BC6E60', '#8C4A44'], print: '#FFF6E4', top: ['#F4C6B0', '#E59C86', '#BC6E60', '#8C4A44'], apron: true, shawl: null, cap: null, sleeves: 'short', stockings: '#DDA788' },
  { dress: ['#8E5A64', '#6E3E4A', '#4C2832', '#321820'], print: '#E8B878', top: ['#E0B05E', '#C48C3A', '#926224', '#664216'], apron: true, shawl: null, cap: null, sleeves: 'long', stockings: '#6A5048' },
  { dress: ['#5E6A88', '#444E6A', '#2E364C', '#1E2434'], print: '#A8B4CC', top: ['#6E4A58', '#54343F', '#3A222B', '#26151C'], apron: false, shawl: ['#D8685E', '#B8443F', '#83292B', '#58181C'], cap: ['#E9E2D4', '#CFC4B0', '#A3957E', '#786B58'], sleeves: 'long', stockings: '#3E3230' },
]
/** Quanto a água fumega: no frio, bastante. */
export const STEAM = [0.35, 0.18, 0.6, 1]
