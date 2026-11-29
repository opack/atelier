import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseFrontMatter } from '../lib/common.mjs'
import { parseAmendments } from '../lib/spec.mjs'
import { unmatchedRemovedLines } from '../lib/tdd.mjs'
import { atelierRun, commit, commitFiles, git, headOf, makeSlicedRepository, setHeader, specData, specFileText } from './helpers.mjs'

const testA = "it('a', () => {\n  assert.equal(compute(1), 2)\n})\n"
const testB = "it('b', () => {\n  assert.equal(compute(2), 4)\n})\n"
const testC = "it('c', () => {\n  assert.equal(compute(3), 6)\n})\n"
const testD = "it('d', () => {\n  assert.equal(compute(4), 8)\n})\n"

// Slice 2 of FEAT-20 in « tests first », the files of `before` committed in slice 1.
function sliceTwoWith(before) {
  const directory = makeSlicedRepository()
  commitFiles(directory, before, 'test: slice 1')
  commitFiles(directory, { 'src/one.mjs': 'export const one = 1\n' }, 'feat: slice 1')
  setHeader(directory, 'FEAT-20', { slice: '2', slice_base: headOf(directory) })
  return directory
}

function amendmentEntries(directory) {
  return parseAmendments(parseFrontMatter(specFileText(directory, 'FEAT-20')).body).entries
}

// Freezes and checks the freeze succeeded without any reopening nor amendment entry.
function assertFrozenWithoutReopening(directory, label) {
  const entries = amendmentEntries(directory)
  const { status, output } = atelierRun(directory, 'freeze-tests')
  assert.equal(status, 0, `${label} : ${output}`)
  assert.ok(specData(directory, 'FEAT-20').tests_commit, label)
  assert.deepEqual(amendmentEntries(directory), entries, label)
}

// Freezes and checks the refusal, with nothing written in the spec.
function refusedFreeze(directory, label) {
  const before = specFileText(directory, 'FEAT-20')
  const { status, output } = atelierRun(directory, 'freeze-tests')
  assert.notEqual(status, 0, label)
  assert.equal(specFileText(directory, 'FEAT-20'), before, label)
  assert.equal(specData(directory, 'FEAT-20').tests_commit ?? '', '', label)
  return output
}

describe('freezing moved test lines', () => {
  it('en tranche 2, un test déplacé plus bas dans le même fichier, réindenté, se fige sans réouverture [FEAT-43 AC-1]', () => {
    const directory = sliceTwoWith({ 'test/one.test.mjs': `${testA}\n${testB}` })
    const reindentedA = testA.split('\n').map((line) => (line ? `    ${line}` : line)).join('\n')
    commitFiles(directory, {
      'test/one.test.mjs': `${testB}\n${reindentedA}`,
      'test/two.test.mjs': testC,
    }, 'test: two')
    assertFrozenWithoutReopening(directory, 'même fichier')
  })

  it('en tranche 2, un test déplacé vers un autre fichier de tests, nouveau ou existant, ou un fichier renommé se fige sans réouverture [FEAT-43 AC-2]', () => {
    const toNewFile = sliceTwoWith({ 'test/one.test.mjs': `${testA}\n${testB}` })
    commitFiles(toNewFile, { 'test/one.test.mjs': testB, 'test/domain.test.mjs': `${testA}\n${testC}` }, 'test: move a')
    assertFrozenWithoutReopening(toNewFile, 'nouveau fichier')

    const toExistingFile = sliceTwoWith({ 'test/one.test.mjs': `${testA}\n${testB}`, 'test/other.test.mjs': testD })
    commitFiles(toExistingFile, { 'test/one.test.mjs': testB, 'test/other.test.mjs': `${testD}\n${testA}\n${testC}` }, 'test: move a')
    assertFrozenWithoutReopening(toExistingFile, 'fichier existant')

    const renamed = sliceTwoWith({ 'test/one.test.mjs': `${testA}\n${testB}` })
    git(renamed, 'mv', 'test/one.test.mjs', 'test/renamed.test.mjs')
    commit(renamed, 'test: rename')
    commitFiles(renamed, { 'test/two.test.mjs': testC }, 'test: two')
    assertFrozenWithoutReopening(renamed, 'fichier renommé')
  })

  it('en tranche 2, un fichier de tests supprimé dont les lignes non vides sont réparties ailleurs se fige sans réouverture [FEAT-43 AC-3]', () => {
    const directory = sliceTwoWith({ 'test/one.test.mjs': `${testA}\n\n${testB}\n`, 'test/other.test.mjs': testD })
    commitFiles(directory, {
      'test/one.test.mjs': null,
      'test/other.test.mjs': `${testD}${testA}`,
      'test/three.test.mjs': `${testB}\n${testC}`,
    }, 'test: split one')
    assertFrozenWithoutReopening(directory, 'fichier supprimé')
  })

  it('en tranche 2, une ligne de test modifiée, supprimée ou recopiée hors des tests refuse le gel en citant ce fichier et cette ligne, pas le fichier des seuls déplacements [FEAT-43 AC-4]', () => {
    const before = { 'test/one.test.mjs': `${testA}\n${testB}`, 'test/other.test.mjs': `${testC}\n${testD}` }
    const movesOnlyInOther = { 'test/other.test.mjs': `${testD}\n${testC}` }
    for (const [label, change] of [
      ['ligne modifiée', { 'test/one.test.mjs': `${testA}\n${testB.replace('compute(2), 4', 'compute(2), 5')}` }],
      ['ligne supprimée', { 'test/one.test.mjs': `${testA}\n${testB.replace('  assert.equal(compute(2), 4)\n', '')}` }],
      ['ligne recopiée hors des tests', { 'test/one.test.mjs': testA, 'src/copy.mjs': testB }],
    ]) {
      const directory = sliceTwoWith(before)
      commitFiles(directory, { ...movesOnlyInOther, ...change, 'test/two.test.mjs': 'test 2\n' }, 'test: two')
      const output = refusedFreeze(directory, label)
      assert.match(output, /test\/one\.test\.mjs/, label)
      assert.ok(output.includes('assert.equal(compute(2), 4)'), `${label} : ${output}`)
      assert.doesNotMatch(output, /test\/other\.test\.mjs/, label)
      assert.match(output, /ajouter ou déplacer/, label)
    }
  })

  it('un refus cite au plus trois lignes non retrouvées par fichier, suivies de « … » [FEAT-43 AC-4]', () => {
    const lost = ['perdue 1', 'perdue 2', 'perdue 3', 'perdue 4', 'perdue 5']
    const directory = sliceTwoWith({ 'test/one.test.mjs': `${lost.join('\n')}\n` })
    commitFiles(directory, { 'test/one.test.mjs': 'reste\n' }, 'test: lose lines')
    const output = refusedFreeze(directory, 'cinq lignes perdues')
    for (const line of lost.slice(0, 3)) assert.ok(output.includes(line), `${line} : ${output}`)
    for (const line of lost.slice(3)) assert.ok(!output.includes(line), `${line} : ${output}`)
    assert.ok(output.includes('…'), output)
  })
})

describe('unmatched removed lines of a diff', () => {
  const diffOf = (...files) => files.map(({ path, removed = [], added = [] }) => [
    `diff --git a/${path} b/${path}`,
    `--- a/${path}`,
    `+++ b/${path}`,
    `@@ -1,${removed.length} +1,${added.length} @@`,
    ...removed.map((line) => `-${line}`),
    ...added.map((line) => `+${line}`),
  ].join('\n')).join('\n') + '\n'

  it('compte à l’occurrence : une ligne retirée deux fois et ajoutée une fois laisse une ligne non retrouvée [FEAT-43 AC-5]', () => {
    const diff = diffOf(
      { path: 'test/a.test.mjs', removed: ['  assert.ok(x)', 'assert.ok(x)'] },
      { path: 'test/b.test.mjs', added: ['assert.ok(x)'] },
    )
    const unmatched = unmatchedRemovedLines(diff)
    assert.deepEqual(unmatched.map(({ file }) => file), ['test/a.test.mjs'])
    assert.equal(unmatched[0].lines.length, 1)
    assert.match(unmatched[0].lines[0], /assert\.ok\(x\)/)
  })

  it('ignore les lignes vides ou faites seulement d’espaces retirées sans réapparaître [FEAT-43 AC-5]', () => {
    const diff = diffOf({ path: 'test/a.test.mjs', removed: ['', '   ', '\t'], added: ['assert.ok(y)'] })
    assert.deepEqual(unmatchedRemovedLines(diff), [])
    assert.deepEqual(unmatchedRemovedLines(''), [])
  })

  it('lit comme lignes retirées et ajoutées celles qui ressemblent à un en-tête dans un bloc [FEAT-43 AC-5]', () => {
    const diff = diffOf(
      { path: 'test/a.test.mjs', removed: ['-- pas un en-tête'] },
      { path: 'test/b.test.mjs', added: ['++ pas un en-tête'] },
    )
    assert.deepEqual(unmatchedRemovedLines(diff).map(({ file }) => file), ['test/a.test.mjs'])
  })

  it('retrouve une ligne déplacée d’un fichier supprimé vers un autre fichier, espaces ignorés [FEAT-43 AC-5]', () => {
    const diff = [
      'diff --git a/test/gone.test.mjs b/test/gone.test.mjs',
      'deleted file mode 100644',
      '--- a/test/gone.test.mjs',
      '+++ /dev/null',
      '@@ -1,2 +0,0 @@',
      "-it('a', () => {",
      '-})',
      'diff --git a/test/new.test.mjs b/test/new.test.mjs',
      'new file mode 100644',
      '--- /dev/null',
      '+++ b/test/new.test.mjs',
      '@@ -0,0 +1,2 @@',
      "+  it( 'a', () => {",
      '+  })',
      '',
    ].join('\n')
    assert.deepEqual(unmatchedRemovedLines(diff), [])
  })
})

describe('moved lines kept in their own file', () => {
  it('ne cite que le fichier qui perd une ligne commune, pas celui qui ne fait que déplacer les siennes [FEAT-43 AC-4]', () => {
    const diff = [
      'diff --git a/test/moves.test.mjs b/test/moves.test.mjs',
      '--- a/test/moves.test.mjs',
      '+++ b/test/moves.test.mjs',
      '@@ -1,3 +1,3 @@',
      '-})',
      ' assert.ok(a)',
      '+})',
      'diff --git a/test/loses.test.mjs b/test/loses.test.mjs',
      '--- a/test/loses.test.mjs',
      '+++ b/test/loses.test.mjs',
      '@@ -1,2 +1,1 @@',
      '-})',
      ' assert.ok(b)',
      '',
    ].join('\n')
    assert.deepEqual(unmatchedRemovedLines(diff).map(({ file }) => file), ['test/loses.test.mjs'])
  })
})

describe('documentation of moved tests', () => {
  const text = (relativePath) => readFileSync(fileURLToPath(new URL(`../../../${relativePath}`, import.meta.url)), 'utf8')

  it('le reviewer ne signale pas un test déplacé, et vérifie les lignes retirées test par test [FEAT-43 AC-6]', () => {
    const reviewer = text('plugins/atelier/agents/reviewer.md')
    assert.match(reviewer, /seulement déplacé[^.]*n'est pas une modification à signaler/)
    assert.match(reviewer, /dès qu'un double est ajouté ailleurs/)
    assert.match(reviewer, /se retrouve dans ce même test, déplacé en entier/)
    assert.match(reviewer, /copie existe ailleurs/)
    assert.match(reviewer, /ordre des lignes changé/)
  })

  it('write-tests et le site disent que le gel accepte les lignes seulement déplacées [FEAT-43 AC-7]', () => {
    const writeTests = text('plugins/atelier/skills/write-tests/SKILL.md')
    assert.match(writeTests, /se déplacer à l'identique/)
    assert.match(writeTests, /ceux du projet antérieurs au chantier/)
    assert.match(writeTests, /imports du fichier quitté/)
    assert.match(text('site/cycle/tests.md'), /accepte une ligne de test[^]*réapparaît ajoutée ailleurs/)
    assert.match(text('site/cycle/tests.md'), /autre fichier de tests/)
    assert.match(text('site/reference/commandes.md'), /seulement déplacées \(autre place, autre fichier de tests/)
  })

  it('build admet le déplacement à l’identique en tranche « TDD : non » [FEAT-43 AC-7]', () => {
    const build = text('plugins/atelier/skills/build/SKILL.md')
    assert.match(build, /déplacé à l'identique[^.]*n'est pas une modification/)
  })
})
