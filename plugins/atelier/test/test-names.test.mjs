import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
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

  it('un import de node:test qui déclare sous un autre nom (skip, todo, only, suite) ou un chargement par require ou import() rend le fichier illisible [TEC-95 AC-2]', () => {
    assert.deepEqual(reasons("import { skip, todo } from 'node:test'\n"), ['renamed-import'])
    assert.deepEqual(reasons("import { describe, only } from 'node:test'\n"), ['renamed-import'])
    assert.deepEqual(reasons("import { suite } from 'node:test'\n"), ['renamed-import'])
    assert.deepEqual(reasons("const { it: check } = require('node:test')\n"), ['renamed-import'])
    assert.deepEqual(reasons("const nodeTest = require('node:test')\n"), ['renamed-import'])
    assert.deepEqual(reasons("const nodeTest = await import('node:test')\n"), ['renamed-import'])
    assert.deepEqual(reasons("const { describe, it } = require('node:test')\n"), [])
    assert.deepEqual(reasons("import { afterEach, beforeEach, describe, it, mock, test } from 'node:test'\n"), [])
  })

  it('un membre de describe, it ou test autre que only, skip, todo et each (test.it, test.describe, suite.skip) rend la déclaration illisible [TEC-95 AC-2]', () => {
    assert.deepEqual(reasons("import test from 'node:test'\ntest.it('par test.it', () => {})\n"), ['member'])
    assert.deepEqual(reasons("test.describe('groupe', () => {})\n"), ['member'])
    assert.deepEqual(reasons("suite.skip('groupe', () => {})\n"), ['suite'])
    assert.deepEqual(reasons("describe.skip('groupe', () => {\n  it.only('cas', () => {})\n})\n"), [])
  })

  it('une référence à describe, it ou test hors d’un appel, d’un membre ou d’un import (alias, déstructuration, accès calculé) rend le fichier illisible [TEC-95 AC-2]', () => {
    assert.deepEqual(reasons("const check = it\ncheck('cas', () => {})\n"), ['alias'])
    assert.deepEqual(reasons("import test from 'node:test'\nconst { it: check } = test\ncheck('cas', () => {})\n"), ['alias'])
    assert.deepEqual(reasons("const check = it.only\ncheck('cas', () => {})\n"), ['alias'])
    const cases = [
      "it['only']('cas', () => {})\n", "it?.('cas', () => {})\n", ";(0, it)('cas', () => {})\n", "const cases = [describe, test]\n",
      "test.skip.call(null, 'cas', () => {})\n", "const cases = [it.skip, it.todo]\n",
    ]
    for (const source of cases) assert.ok(reasons(source).length > 0, source)
    assert.deepEqual(reasons("import { describe, it } from 'node:test'\nfunction test() {}\ndescribe('groupe', () => {\n  it('cas', () => {})\n})\n"), [])
  })

  it('une chaîne node:test hors d’un import ou d’un require sûr rend le fichier illisible [TEC-95 AC-2]', () => {
    assert.ok(reasons("const { it: check } = process.getBuiltinModule('node:test')\n").includes('renamed-import'))
    assert.ok(reasons("const { it: check } = module.require('node:test')\n").includes('renamed-import'))
    assert.ok(reasons("const name = 'node:test'\n").includes('renamed-import'))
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

  it('un fichier écrit avec les autres formes de node:test (défaut, membres, skip et todo importés, import()) n’est jamais lu sans motif à tort [TEC-95 AC-2]', () => {
    const directory = mkdtempSync(join(tmpdir(), 'test-names-'))
    try {
      const fixtures = {
        'default-members.mjs': "import test from 'node:test'\ntest.describe('groupe', () => {\n  test.it('par test.it', () => {})\n})\n",
        'named-shorthands.mjs': "import { skip, todo } from 'node:test'\nskip('par skip', () => {})\ntodo('par todo')\n",
        'dynamic-import.mjs': "const { it } = await import('node:test')\nit('par import()', () => {})\n",
        'default-destructured.mjs': "import test from 'node:test'\nconst { it: check } = test\ncheck('par déstructuration', () => {})\n",
        'modifier-alias.mjs': "import { it } from 'node:test'\nconst check = it.only\ncheck('par alias de modificateur', () => {})\n",
        'computed-member.mjs': "import { it } from 'node:test'\nit['only']('par accès calculé', () => {})\n",
      }
      const files = Object.entries(fixtures).map(([name, source]) => {
        const file = join(directory, name)
        writeFileSync(file, source)
        return file
      })
      const recorded = recordedTestPaths(files)
      for (const file of files) {
        assert.ok(recorded[file].length > 0, `${file} : node:test n’y voit aucun test`)
        const { unreadable } = read(readFileSync(file, 'utf8'))
        assert.ok(unreadable.length > 0, `${file} : des tests que la lecture ne voit pas, sans motif`)
      }
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  })
})

describe('lecture des déclarations : identifiants, expressions de template et incréments', () => {
  it('un identifiant non ASCII qui contient describe, it ou test n’est ni une déclaration ni un motif [TEC-95 AC-2]', () => {
    const source = "prétest('x', () => {})\nconst testé = 1\nconst ité = describeś\nit('vrai', () => {})\n"
    assert.deepEqual(paths(source), ['vrai'])
    assert.deepEqual(reasons(source), [])
  })

  it('une déclaration écrite dans l’expression ${…} d’un template n’est jamais absente en silence [TEC-95 AC-2]', () => {
    const source = "const text = `${it('dans une expression', () => {})}`\n"
    const { declarations, unreadable } = read(source)
    assert.ok(unreadable.length > 0 || declarations.some(({ name }) => name === 'dans une expression'), 'déclaration ni lue ni signalée')
    assert.ok(!declarations.some(({ established }) => established), 'une déclaration dans un template n’a pas d’imbrication établie')
  })

  it('une division après ++ ou -- n’est pas lue comme une expression régulière [TEC-95 AC-2]', () => {
    const source = [
      'const half = count++ / 2',
      "it('après ++', () => {})",
      'const rest = total-- / 2',
      "it('après --', () => {})",
      "const both = index++ / 2, after = it('masqué sinon', () => {}), last = size / 1",
      '',
    ].join('\n')
    assert.deepEqual(paths(source), ['après ++', 'après --', 'masqué sinon'])
    assert.deepEqual(reasons(source), [])
  })
})
