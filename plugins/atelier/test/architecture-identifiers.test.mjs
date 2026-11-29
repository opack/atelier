import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readSource, mjsFiles } from './helpers.mjs'
import { readFileSync } from 'node:fs'
import { basename, dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

// English identifiers rule (REF-41): the code uses no French domain word as an identifier.
// This file holds the finder; the scan of the whole repository comes with a later slice.

const FRENCH_WORDS = ['chantier', 'revue', 'bilan', 'tranche']

// Splits an identifier into its camelCase / PascalCase / snake_case / SCREAMING_CASE segments.
function segments(identifier) {
  return identifier
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1_$2')
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1_$2')
    .replace(/(?<=\p{L})(?=\p{N})|(?<=\p{N})(?=\p{L})/gu, '_') // digits are a segment boundary
    .split(/[_$]+/)
    .filter(Boolean)
}

function isFrenchSegment(segment) {
  const lower = segment.toLowerCase()
  return FRENCH_WORDS.some((word) => lower === word || lower === `${word}s`)
}

// source → [{ identifier, line }]: identifiers (variables, properties, keys, template expressions)
// with a segment that is exactly a French word, singular or plural. Comments, strings, template
// text and regular expressions are ignored (they are not code tokens).
function frenchIdentifiers(source) {
  return readSource(source)
    .filter(({ type, text }) => type === 'code' && /^[\p{L}_$][\p{L}\p{N}_$]*$/u.test(text))
    .filter(({ text }) => segments(text).some(isFrenchSegment))
    .map(({ text, line }) => ({ identifier: text, line }))
}

const found = (source) => frenchIdentifiers(source).map(({ identifier }) => identifier)

describe('identifiants français dans le code', () => {
  it('relève les identifiants dans toutes les casses, au singulier et au pluriel [REF-41 AC-1]', () => {
    const source = 'const chantier = 1; writeChantier(); makeChantiersRepository(); const CHANTIER_TYPES = 1; OPEN_CHANTIERS; chantier_id; tranches; Revue; bilan; chantier2; chantiers2; tranche1; slice2Tranche; v1chantier; a2tranche3; revueÉtat'
    assert.deepEqual(found(source), ['chantier', 'writeChantier', 'makeChantiersRepository', 'CHANTIER_TYPES', 'OPEN_CHANTIERS', 'chantier_id', 'tranches', 'Revue', 'bilan', 'chantier2', 'chantiers2', 'tranche1', 'slice2Tranche', 'v1chantier', 'a2tranche3', 'revueÉtat'])
  })

  it('relève les propriétés, les clés d’objet et les identifiants des interpolations [REF-41 AC-1]', () => {
    assert.deepEqual(found('x.chantier; const o = { chantierSource: 1 }'), ['chantier', 'chantierSource'])
    assert.deepEqual(found('const s = `id ${chantier.id} et ${a + reviewTranche}`'), ['chantier', 'reviewTranche'])
  })

  it('donne la ligne de chaque identifiant [REF-41 AC-1]', () => {
    const source = 'const a = 1\n/* multi\nline */\nconst bilan = `x\n${tranche}`\n'
    assert.deepEqual(frenchIdentifiers(source), [{ identifier: 'bilan', line: 4 }, { identifier: 'tranche', line: 5 }])
  })

  it('ne relève rien dans les commentaires, chaînes, textes de gabarit ni expressions régulières [REF-41 AC-1]', () => {
    assert.deepEqual(found('// chantier\n/* revue */ const a = "bilan" + \'tranche\''), [])
    assert.deepEqual(found('const a = `le chantier ${x} la revue`'), [])
    assert.deepEqual(found('const a = /chantier|revue/g'), [])
  })

  it('ne relève pas les faux amis dont le segment n’est pas exactement le mot [REF-41 AC-1]', () => {
    assert.deepEqual(found('revuew; bilanguage; tranchet; unbilan; xchantier; preview; review; reviewer'), [])
    assert.deepEqual(found('const rebilan = 1; mychantier(); chantierX; Tranchee'), ['chantierX'])
  })
})

// File names: a segment of the name (split at `-` and `.` too) that is a French word.
const hasFrenchName = (fileName) => fileName.split(/[-.]/).some((part) => segments(part).some(isFrenchSegment))

const pluginDirectory = join(dirname(fileURLToPath(import.meta.url)), '..')
const scanned = [
  ...['lib', 'test'].flatMap((folder) => mjsFiles(join(pluginDirectory, folder))),
  join(pluginDirectory, 'bin', 'atelier'),
]

describe('identifiants et noms de fichiers du plugin', () => {
  it('relève un nom de fichier qui contient un mot français [REF-41 AC-2]', () => {
    assert.equal(hasFrenchName('chantier-facts.mjs'), true)
    assert.equal(hasFrenchName('review-revue.test.mjs'), true)
    assert.equal(hasFrenchName('work-item-facts.mjs'), false)
    assert.equal(hasFrenchName('preview.mjs'), false)
  })

  it('n’a aucun identifiant ni nom de fichier français dans lib/, lib/cli/, test/ et bin/atelier [REF-41 AC-2]', () => {
    const problems = scanned.flatMap((path) => {
      const name = relative(pluginDirectory, path).split(sep).join('/')
      const source = readFileSync(path, 'utf8')
      // A shebang is neutralized, same length, as the other architecture tests do.
      const identifiers = frenchIdentifiers(source.startsWith('#!') ? `//${source.slice(2)}` : source)
        .map(({ identifier, line }) => `${name}:${line}: ${identifier}`)
      return hasFrenchName(basename(path)) ? [`${name}: nom de fichier`, ...identifiers] : identifiers
    })
    assert.deepEqual(problems, [])
  })
})
