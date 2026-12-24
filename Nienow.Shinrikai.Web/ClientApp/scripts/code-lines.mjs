// Plugins do Vite: `virtual:creature-lines` traz quantas linhas de código tem a criatura e o cenário de cada chave de
// creatures.ts, somando os arquivos que ela importa de monsters/ e scenes/; `virtual:place-lines`, as de cada lugar,
// somando a pasta dele em places/. Contado no build e, em dev, a cada edição.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'

const COMPONENTS = resolve(import.meta.dirname, '../src/components').replaceAll('\\', '/')
const REGISTRY = `${COMPONENTS}/battle/creatures.ts`
// Base comum a várias criaturas: não é linha de nenhuma delas.
const SHARED = /\/monsters\/(Dragon\.tsx|parts\/)/

const linesOf = (source) => source.split('\n').length - 1
const nameOf = (file) => basename(file).replace(/\.tsx?$/, '')

/** Arquivos do projeto que o fonte importa, com os nomes trazidos; `import type` fica de fora. */
const importsOf = (file, source) =>
  [...source.matchAll(/^import (?!type )([^'"]*?) from '(\.[^']+)'/gm)].map(([, names, path]) => {
    const target = resolve(dirname(file), path).replaceAll('\\', '/')
    return { names: names.match(/\w+/g), target: [`${target}.tsx`, `${target}.ts`, `${target}/index.ts`].find(existsSync) }
  })

/** Do arquivo de outra criatura só vêm peças emprestadas, a não ser que esta seja uma variante dela (cyberDragonOf). */
const isBorrowed = ({ names, target }, creatures) =>
  creatures.has(nameOf(target)) && !names.some((n) => n.toLowerCase() === `${nameOf(target)}Of`.toLowerCase())

/** O Layer mora no Graveyard, mas serve a todos os cenários: sozinho, não traz o cemitério junto. */
const isLayerOnly = ({ names }) => names.join() === 'Layer'

function countLines(watch) {
  const read = (file) => {
    watch(file)
    return readFileSync(file, 'utf8')
  }
  const entries = [...read(REGISTRY).matchAll(/^ {2}(\w+): \{[^}]*?\bArt: (\w+)/gm)]
  const creatures = new Set(entries.map(([, , art]) => art))

  return Object.fromEntries(entries.map(([, key, art]) => {
    const lines = { creature: 0, scene: 0 }
    const seen = new Set()
    const visit = (file) => {
      if (seen.has(file)) return
      seen.add(file)
      const source = read(file)
      lines[file.includes('/scenes/') ? 'scene' : 'creature'] += linesOf(source)
      importsOf(file, source)
        .filter(({ target }) => /\/(monsters|scenes)\//.test(target) && !SHARED.test(target))
        .filter((i) => !isBorrowed(i, creatures) && !isLayerOnly(i))
        .forEach((i) => visit(i.target))
    }
    visit(`${COMPONENTS}/monsters/${art}.tsx`)
    return [key, lines]
  }))
}

/** O que um lugar pega de outro ou da raiz de places/ é emprestado ou comum: conta só a pasta dele. */
function countPlaces(watch) {
  const places = readdirSync(`${COMPONENTS}/places`, { withFileTypes: true }).filter((e) => e.isDirectory())
  return Object.fromEntries(places.map(({ name }) => {
    const folder = `${COMPONENTS}/places/${name}`
    const files = readdirSync(folder, { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => join(folder, f))
    files.forEach(watch)
    return [name, files.reduce((sum, f) => sum + linesOf(readFileSync(f, 'utf8')), 0)]
  }))
}

const plugin = (name, count) => ({
  name,
  resolveId: (id) => (id === `virtual:${name}` ? `\0${id}` : undefined),
  load(id) {
    if (id === `\0virtual:${name}`) return `export default ${JSON.stringify(count((file) => this.addWatchFile(file)))}`
  },
})

export const creatureLines = () => plugin('creature-lines', countLines)
export const placeLines = () => plugin('place-lines', countPlaces)
