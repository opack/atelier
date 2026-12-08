import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readTestDeclarations } from '../lib/test-names.mjs'
import { recordedTestPaths } from './helpers-node-test-recorder.mjs'

// readTestDeclarations(source) → { declarations: [{ kind, name, path, established }], unreadable: [{ reason }] }.
// A declaration is a describe / it / test call whose name is at least partly written in the source;
// `path` holds the names of its enclosing describes then its own; `established` says that this
// path is known exactly (literal names all along, nesting established).

const read = readTestDeclarations
const paths = (source) => read(source).declarations.map(({ path }) => path.join(' > '))
const reasons = (source) => read(source).unreadable.map(({ reason }) => reason)

describe('lecture des déclarations de test', () => {
  it('lit les describe, it et test imbriqués, avec .only, .skip et .todo, par leur chemin complet [TEC-95 AC-2]', () => {
    const source = [
      "describe('groupe', () => {",
      "  it('premier', () => {})",
      "  describe.skip('sous-groupe', function () {",
      "    test.only('second', async () => {})",
      '  })',
      '})',
      'it.todo("seul")',
      'test(`sans expression`, () => {})',
      '',
    ].join('\n')
    const { declarations, unreadable } = read(source)
    assert.deepEqual(unreadable, [])
    assert.deepEqual(declarations.map(({ kind, path, established }) => ({ kind, path: path.join(' > '), established })), [
      { kind: 'describe', path: 'groupe', established: true },
      { kind: 'test', path: 'groupe > premier', established: true },
      { kind: 'describe', path: 'groupe > sous-groupe', established: true },
      { kind: 'test', path: 'groupe > sous-groupe > second', established: true },
      { kind: 'test', path: 'seul', established: true },
      { kind: 'test', path: 'sans expression', established: true },
    ])
  })

  it('rend le nom tel qu’il est écrit, étiquette comprise, échappements lus [TEC-95 AC-2]', () => {
    const { declarations } = read("it('l\\'appel [TEC-95 AC-2]', () => {})\n")
    assert.deepEqual(declarations.map(({ name }) => name), ["l'appel [TEC-95 AC-2]"])
  })

  it('lit un describe à options et une déclaration écrite sur plusieurs lignes [TEC-95 AC-2]', () => {
    const source = "describe('groupe', { concurrency: true }, () => {\n  it(\n    'long nom',\n    () => {},\n  )\n})\n"
    assert.deepEqual(paths(source), ['groupe', 'groupe > long nom'])
    assert.deepEqual(reasons(source), [])
  })

  it('ignore une déclaration écrite dans une chaîne, un template, un commentaire ou une expression régulière [TEC-95 AC-2]', () => {
    const source = [
      'const fixture = "it(\'dans une chaîne\', () => {})"',
      "const template = `describe('dans un template', () => {})`",
      "// it('dans un commentaire', () => {})",
      "/* test('dans un bloc',",
      '   () => {}) */',
      "const pattern = /it\\('dans une regex'\\)/",
      "it('vrai', () => {})",
      '',
    ].join('\n')
    assert.deepEqual(paths(source), ['vrai'])
    assert.deepEqual(reasons(source), [])
  })

  it('ne se désynchronise ni sur une regex à guillemet, ni sur une division, ni sur un template imbriqué, ni sur \\r\\n [TEC-95 AC-2]', () => {
    const source = [
      'const quote = /[\'"`]/g',
      "it('après la regex', () => {})",
      'const half = total / 2 / count',
      "it('après une division', () => {})",
      'const nested = `a ${`b ${c} \'`} d`',
      "it('après un template imbriqué', () => {})",
      '',
    ].join('\r\n')
    assert.deepEqual(paths(source), ['après la regex', 'après une division', 'après un template imbriqué'])
    assert.deepEqual(reasons(source), [])
  })

  it('un nom généré garde sa partie fixe mais n’est pas établi, et rend la déclaration illisible [TEC-95 AC-2]', () => {
    const source = "describe(`groupe ${index}`, () => {\n  it('cas fixe [TEC-95 AC-2]', () => {})\n})\n"
    const { declarations } = read(source)
    assert.equal(declarations.length, 2)
    assert.ok(declarations[0].name.startsWith('groupe '), declarations[0].name)
    assert.ok(declarations[1].name.endsWith('[TEC-95 AC-2]'), declarations[1].name)
    assert.deepEqual(declarations.map(({ established }) => established), [false, false], 'un chemin sous un nom généré n’est pas connu')
    assert.deepEqual(reasons(source), ['generated-name'])
  })

  it('un nom non littéral (variable, concaténation, accès) n’est pas une déclaration lue et la rend illisible [TEC-95 AC-2]', () => {
    const source = "it(label, () => {})\ndescribe('groupe ' + suffix, () => {})\ntest(names[0], () => {})\n"
    assert.deepEqual(read(source).declarations, [])
    assert.deepEqual(reasons(source), ['non-literal-name', 'non-literal-name', 'non-literal-name'])
  })

  it('.each, t.test à nom littéral et suite rendent la déclaration illisible [TEC-95 AC-2]', () => {
    assert.deepEqual(reasons("test.each([[1]])('cas %s', () => {})\n"), ['each'])
    assert.deepEqual(reasons("describe.each([[1]])('groupe %s', () => {})\n"), ['each'])
    assert.deepEqual(reasons("it('parent', async (t) => {\n  await t.test('sous-test', () => {})\n})\n"), ['t-test'])
    assert.deepEqual(reasons("suite('groupe', () => {})\n"), ['suite'])
    assert.deepEqual(reasons("it('cherche', () => assert.ok(pattern.test(value)))\n"), [], 'un .test( sans nom littéral n’est pas un sous-test')
  })

  it('une déclaration hors du corps d’un describe (boucle, condition, fonction, forEach, autre test) n’a pas d’imbrication établie [TEC-95 AC-2]', () => {
    const cases = [
      "for (const value of values) {\n  it('dans une boucle', () => {})\n}\n",
      "if (enabled) {\n  it('dans une condition', () => {})\n}\n",
      "function cases() {\n  it('dans une fonction', () => {})\n}\n",
      "describe('groupe', () => {\n  values.forEach((value) => it('dans un forEach', () => {}))\n})\n",
      "it('parent', () => {\n  it('dans un test', () => {})\n})\n",
    ]
    for (const source of cases) {
      assert.deepEqual(reasons(source), ['nesting'], source)
      const inner = read(source).declarations.find(({ name }) => name.startsWith('dans '))
      assert.equal(inner?.established, false, source)
    }
  })

  it('un import de node:test renommé, par défaut sous un autre nom ou en espace de noms rend le fichier illisible [TEC-95 AC-2]', () => {
    assert.deepEqual(reasons("import { describe, it as check } from 'node:test'\n"), ['renamed-import'])
    assert.deepEqual(reasons("import {\n  describe,\n  test as check,\n} from 'node:test'\n"), ['renamed-import'])
    assert.deepEqual(reasons("import * as nodeTest from 'node:test'\n"), ['renamed-import'])
    assert.deepEqual(reasons("import check from 'node:test'\n"), ['renamed-import'])
    assert.deepEqual(reasons("import { after, describe, it } from 'node:test'\nimport { readFile as read } from 'node:fs'\n"), [])
  })

  it('un texte non refermé (chaîne, template, commentaire, bloc) rend le fichier illisible [TEC-95 AC-2]', () => {
    const cases = [
      "it('non refermé, () => {})\n",
      "const text = `non refermé\nit('après', () => {})\n",
      "/* non refermé\nit('après', () => {})\n",
      "describe('groupe', () => {\n  it('dedans', () => {})\n",
    ]
    for (const source of cases) assert.ok(reasons(source).includes('unterminated'), source)
  })
})

describe('lecture des déclarations des fichiers de test du dépôt', () => {
  it('lit comme node:test chaque déclaration établie, et toutes celles d’un fichier entièrement lisible [TEC-95 AC-2]', () => {
    const testDirectory = dirname(fileURLToPath(import.meta.url))
    const files = readdirSync(testDirectory).filter((name) => name.endsWith('.test.mjs')).map((name) => join(testDirectory, name))
    const recorded = recordedTestPaths(files)
    const joined = (pathList) => pathList.map((path) => path.join(' > ')).sort()
    let wholeFiles = 0
    for (const file of files) {
      const { declarations, unreadable } = read(readFileSync(file, 'utf8'))
      assert.ok(!unreadable.some(({ reason }) => reason === 'unterminated'), `${file} : lecture interrompue`)
      const expected = new Set(joined(recorded[file]))
      const missing = joined(declarations.filter(({ established }) => established).map(({ path }) => path)).filter((path) => !expected.has(path))
      assert.deepEqual(missing, [], `${file} : déclarations établies que node:test ne voit pas`)
      if (unreadable.length > 0) continue
      wholeFiles++
      assert.deepEqual(joined(declarations.map(({ path }) => path)), joined(recorded[file]), file)
    }
    assert.ok(wholeFiles > 0, 'aucun fichier entièrement lisible')
  })
})
