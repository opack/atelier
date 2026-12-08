import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chmodSync, rmSync, unlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { refreezeTestsEntry, reopenTestsEntry } from '../lib/tdd.mjs'
import { atelierBin, commit, commitFiles, git, headOf, makeRepository, planOf, pointTo, writeWorkItem } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'

// The lists of `atelier new-tests --json` (slice 4): the new tests and the files to review in full,
// computed from git at the starting point and at the merge-base, and from the working tree, at the
// root of the code (codeRoot).

function listsOf(directory, env = {}) {
  const result = spawnSync(process.execPath, [atelierBin, 'new-tests', '--json'], {
    cwd: directory,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: directory, ...env },
  })
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`)
  return JSON.parse(result.stdout)
}

const testFile = (...names) => `import { describe, it } from 'node:test'\ndescribe('groupe', () => {\n${names.map((name) => `  it('${name}', () => {})\n`).join('')}})\n`

// Writes files in the working tree without committing them.
function writeFiles(directory, files) {
  for (const [relativePath, content] of Object.entries(files)) {
    mkdirSync(dirname(join(directory, relativePath)), { recursive: true })
    writeFileSync(join(directory, relativePath), content)
  }
}

// main holds test/a.test.mjs (« ancien »); FEAT-20 (TDD, two slices, `header`, `body`) on feat/FEAT-20-x.
function workItemRepository({ header = {}, body = '' } = {}) {
  const directory = makeRepository('main')
  commitFiles(directory, { 'test/a.test.mjs': testFile('ancien') }, 'test: a')
  git(directory, 'switch', '-q', '-c', 'feat/FEAT-20-x')
  rewriteSpec(directory, { header, body })
  pointTo(directory, 'FEAT-20')
  return directory
}

function rewriteSpec(directory, { header = {}, body = '' }) {
  writeWorkItem(directory, { id: 'FEAT-20', tdd: 'yes', relations: header, body, files: { 'plan.md': planOf([1, 2]) } })
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): [FEAT-20] spec')
}

const amendments = (...entries) => `## Amendements\n${entries.map((entry) => `- ${entry}`).join('\n')}\n`

describe('listes de atelier new-tests', () => {
  it('un test ajouté, non commité, dans un fichier suivi est nouveau, avec son chemin relatif à la racine du code [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    writeFiles(directory, { 'test/a.test.mjs': testFile('ancien', 'nouveau') })
    const result = listsOf(directory)
    assert.deepEqual(result.tests, [{ file: 'test/a.test.mjs', name: 'groupe > nouveau' }])
    assert.deepEqual(result.wholeFiles, [])
  })

  it('un test d’un fichier non suivi est nouveau ; un fichier de test non suivi illisible est à relire en entier [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    writeFiles(directory, { 'test/b.test.mjs': testFile('premier'), 'test/c.test.mjs': "import { it } from 'node:test'\nit(label, () => {})\n" })
    const result = listsOf(directory)
    assert.deepEqual(result.tests, [{ file: 'test/b.test.mjs', name: 'groupe > premier' }])
    assert.deepEqual(result.wholeFiles, [{ file: 'test/c.test.mjs', reasons: ['non-literal-name'] }])
  })

  it('un test commité depuis le point de départ est nouveau ; un test d’avant ne l’est pas [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    commitFiles(directory, { 'test/a.test.mjs': testFile('ancien', 'commité') }, 'test(a): [FEAT-20] add failing tests for AC-1')
    assert.deepEqual(listsOf(directory).tests, [{ file: 'test/a.test.mjs', name: 'groupe > commité' }])
  })

  it('rien de nouveau : listes vides, code 0, distinctes d’une erreur [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    const result = listsOf(directory)
    assert.deepEqual([result.tests, result.wholeFiles], [[], []])
    assert.equal(result.error, undefined)
  })

  it('un fichier hors des chemins de test n’est jamais lu, même s’il déclare des tests [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    writeFiles(directory, { 'src/outil.mjs': testFile('pas un test') })
    const result = listsOf(directory)
    assert.deepEqual([result.tests, result.wholeFiles], [[], []])
  })

  it('après une réouverture, seuls les tests écrits depuis le gel quitté sont nouveaux [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    commitFiles(directory, { 'test/a.test.mjs': testFile('ancien', 'figé') }, 'test(a): [FEAT-20] add failing tests for AC-1')
    const frozen = headOf(directory)
    rewriteSpec(directory, { body: amendments(reopenTestsEntry('2026-12-08', frozen, 'cas oublié')) })
    writeFiles(directory, { 'test/a.test.mjs': testFile('ancien', 'figé', 'oublié') })
    assert.deepEqual(listsOf(directory).tests, [{ file: 'test/a.test.mjs', name: 'groupe > oublié' }])
  })

  it('en tranche 2, un test figé de la tranche 1 n’est pas nouveau [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    commitFiles(directory, { 'test/a.test.mjs': testFile('ancien', 'tranche un') }, 'test(a): [FEAT-20] add failing tests for AC-1')
    rewriteSpec(directory, { header: { slice: 2, slice_base: headOf(directory) }, body: amendments(reopenTestsEntry('2026-12-08', 'abc1234', 'x'), refreezeTestsEntry('2026-12-08', 'def5678')) })
    writeFiles(directory, { 'test/a.test.mjs': testFile('ancien', 'tranche un', 'tranche deux') })
    assert.deepEqual(listsOf(directory).tests, [{ file: 'test/a.test.mjs', name: 'groupe > tranche deux' }])
  })
})

describe('listes et merge-base', () => {
  it('un test apporté par une fusion de la branche par défaut après le point de départ n’est pas nouveau [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    commitFiles(directory, { 'src/one.mjs': 'export const one = 1\n' }, 'feat(one): [FEAT-20] one')
    rewriteSpec(directory, { header: { slice: 2, slice_base: headOf(directory) } })
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, { 'test/m.test.mjs': testFile('venu de main') }, 'test: m')
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    git(directory, 'merge', '-q', '--no-edit', 'main')
    writeFiles(directory, { 'test/a.test.mjs': testFile('ancien', 'du chantier') })
    const result = listsOf(directory)
    assert.deepEqual(result.tests, [{ file: 'test/a.test.mjs', name: 'groupe > du chantier' }])
    assert.deepEqual(result.wholeFiles, [])
  })

  it('un test supprimé par le chantier puis réécrit est nouveau : le merge-base, ancêtre du point de départ, ne compte pas (OD9) [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    commitFiles(directory, { 'test/a.test.mjs': testFile() }, 'test(a): [FEAT-20] remove ancien')
    rewriteSpec(directory, { header: { slice: 2, slice_base: headOf(directory) } })
    writeFiles(directory, { 'test/a.test.mjs': testFile('ancien') })
    assert.deepEqual(listsOf(directory).tests, [{ file: 'test/a.test.mjs', name: 'groupe > ancien' }])
  })
})

describe('listes dans un projet à compagnon', () => {
  it('les tests sont lus dans le dépôt du code, jamais dans le compagnon [TEC-95 AC-2]', () => {
    const configDir = configDirectory()
    const companion = companionRepository([])
    writeWorkItem(companion, { id: 'FEAT-3', tdd: 'yes' })
    writeFiles(companion, { 'test/leurre.test.mjs': testFile('leurre du compagnon') })
    git(companion, 'add', '-A')
    commit(companion, 'docs(work-items): [FEAT-3] spec')
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    git(project, 'switch', '-q', '-c', 'feature/login')
    pointTo(project, 'FEAT-3')
    writeFiles(project, { 'test/login.test.mjs': testFile('connexion') })
    const run = inClient(project, configDir, 'new-tests', '--json')
    assert.equal(run.status, 0, run.output)
    const result = JSON.parse(run.stdout)
    assert.deepEqual(result.tests, [{ file: 'test/login.test.mjs', name: 'groupe > connexion' }])
    assert.deepEqual(result.wholeFiles, [])
  })
})

describe('listes : chemins, suppressions et objets git manquants', () => {
  // Removes the loose object `id` of the repository `directory`, as a damaged or partial clone would lack it.
  function removeObject(directory, id) {
    const path = join(directory, '.git', 'objects', id.slice(0, 2), id.slice(2))
    chmodSync(path, 0o644)
    unlinkSync(path)
  }

  function failureOf(directory) {
    const result = spawnSync(process.execPath, [atelierBin, 'new-tests', '--json'], {
      cwd: directory,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
    })
    assert.notEqual(result.status, 0, `${result.stdout}${result.stderr}`)
    return JSON.parse(result.stdout).error
  }

  it('un chemin avec accents et espaces est lu, suivi ou non suivi [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    commitFiles(directory, { 'test/déjà vu.test.mjs': testFile('suivi') }, 'test: déjà vu')
    rewriteSpec(directory, { header: { slice: 2, slice_base: headOf(directory) } })
    writeFiles(directory, { 'test/déjà vu.test.mjs': testFile('suivi', 'ajouté'), 'test/été chaud.test.mjs': testFile('neuf') })
    assert.deepEqual(listsOf(directory).tests, [
      { file: 'test/déjà vu.test.mjs', name: 'groupe > ajouté' },
      { file: 'test/été chaud.test.mjs', name: 'groupe > neuf' },
    ])
  })

  it('un fichier de test suivi supprimé de l’arbre de travail n’est ni listé ni à relire, sans erreur [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    rmSync(join(directory, 'test', 'a.test.mjs'))
    const result = listsOf(directory)
    assert.deepEqual([result.tests, result.wholeFiles], [[], []])
  })

  it('un fichier de test du point de départ dont le contenu manque dans git : erreur, jamais une source vide [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    removeObject(directory, git(directory, 'rev-parse', 'HEAD:test/a.test.mjs').trim())
    const error = failureOf(directory)
    assert.equal(error.reason, 'git')
    assert.match(error.message, /test\/a\.test\.mjs|introuvable|missing/i)
  })

  it('une erreur de git rend le message de git, pas « Command failed » [TEC-95 AC-2]', () => {
    const directory = workItemRepository()
    removeObject(directory, git(directory, 'rev-parse', 'HEAD:test').trim())
    const error = failureOf(directory)
    assert.equal(error.reason, 'git')
    assert.ok(error.message.length > 0)
    assert.doesNotMatch(error.message, /Command failed/)
  })
})
