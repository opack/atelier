import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { before, describe, it } from 'node:test'
import { commit, commitFiles, git, headOf, pointTo, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv, GIT_ENV } from './helpers-companion.mjs'
import { appendToReport, bumpScript, PACKAGE, runsOf, RUNS, stateOf, validVersion, versionedFiles } from './helpers-version-bump.mjs'
import { assertLine, setHeader } from './helpers.mjs'
import { reviewedRepository, workItemStatus, writeConfig } from './helpers-version-bump.mjs'

// `atelier bump-version [level]`: whether there is something to bump, and by which level. What the bump
// itself does is in version-bump-command.test.mjs.

// `atelier bump-version` with `args` as given: none, or the level.
const bumpWith = (directory, ...args) => atelierWithEnv(directory, GIT_ENV, 'bump-version', ...args)

// Bumps package.json from its current version, whatever it is.
const BUMP_CURRENT = `edit('${PACKAGE}', /\\d+\\.\\d+\\.\\d+/, (current) => {
  const [major, minor, patch] = current.split('.').map(Number)
  return { patch: [major, minor, patch + 1], minor: [major, minor + 1, 0], major: [major + 1, 0, 0] }[level].join('.')
})`

// FEAT-20 reviewed and ready to close, with a bump script.
function closableRepository(version = validVersion) {
  return reviewedRepository({ version, files: { ...versionedFiles, 'scripts/bump.mjs': bumpScript(BUMP_CURRENT) } })
}

const subjectsSince = (directory, from) => git(directory, 'log', '--first-parent', '--format=%s', `${from}..HEAD`).trim().split('\n')

describe('bump-version: whether to bump, and by which level', () => {
  let directory
  let start
  before(() => {
    directory = closableRepository()
    // No declared branch: only the pointer makes one of them the active work item.
    for (const id of ['SPIKE-21', 'EPIC-22']) writeWorkItem(directory, { id, relations: { branch: '' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-20] other work items')
    start = headOf(directory)
  })

  // The repository on the work item `id`, the `version` key replaced (undefined: no such key).
  function prepare(options = {}) {
    const { id, version } = { id: 'FEAT-20', version: validVersion, ...options }
    git(directory, 'reset', '-q', '--hard', start)
    git(directory, 'clean', '-fdq')
    pointTo(directory, id)
    rmSync(join(directory, RUNS), { force: true })
    writeConfig(directory, version)
    return stateOf(directory)
  }

  // `bump-version` with `args` ends on an error (`refused`) or on code 0, says every pattern on one line, and
  // neither runs the command of the project nor changes anything.
  function assertNoBump(args, initial, { refused, says }) {
    const { status, output } = bumpWith(directory, ...args)
    const label = `bump-version ${args.join(' ')}`
    assert.equal(status !== 0, refused, `${label}\n${output}`)
    assertLine(output, says, label)
    assert.deepEqual(runsOf(directory), [], label)
    assert.deepEqual(stateOf(directory), initial, label)
  }

  it('sans argument, monte au cran de la politique du projet [FEAT-114 AC-6]', () => {
    const { head } = prepare({ version: { ...validVersion, onClose: 'minor' } })
    const { status, stdout, output } = bumpWith(directory)
    assert.equal(status, 0, output)
    assert.ok(stdout.includes('1.3.0'), output)
    assert.deepEqual(runsOf(directory), ['minor'])
    assert.deepEqual(subjectsSince(directory, head), ['chore(release): [FEAT-20] 1.3.0'])
  })

  const NOTHING = /rien|aucune|pas de montée/i
  const nothingToBump = [
    ['sans argument quand la politique est none', { ...validVersion, onClose: 'none' }, [], NOTHING],
    ['avec none contre la politique patch', validVersion, ['none'], NOTHING],
    ['sans argument ni clé version', undefined, [], /rien à monter/i],
    ['avec none sans clé version', undefined, ['none'], NOTHING],
  ]
  for (const [label, version, args, says] of nothingToBump) {
    it(`ne monte rien et le dit, ${label} [FEAT-114 AC-6]`, () => {
      assertNoBump(args, prepare({ version }), { refused: false, says: [says] })
    })
  }

  it('refuse un niveau sans clé version, en nommant la clé à déclarer [FEAT-114 AC-6]', () => {
    assertNoBump(['patch'], prepare({ version: undefined }), { refused: true, says: [/`version`/] })
  })

  it('refuse un argument inconnu en citant les valeurs admises, sans rien passer au shell [FEAT-114 AC-6]', () => {
    const initial = prepare()
    for (const argument of ['build', 'patch & echo x > injected.txt']) {
      assertNoBump([argument], initial, { refused: true, says: [/\bpatch\b/, /\bminor\b/, /\bmajor\b/, /\bnone\b/] })
    }
  })

  const invalidVersions = {
    onClose: { ...validVersion, onClose: 'build' },
    command: { ...validVersion, command: 'node scripts/bump.mjs patch' },
    files: { ...validVersion, files: [PACKAGE, '../package.json'] },
  }
  for (const [key, version] of Object.entries(invalidVersions)) {
    it(`refuse une clé version dont ${key} est invalide, en nommant ${key}, avec ou sans niveau [FEAT-114 AC-1]`, () => {
      const initial = prepare({ version })
      for (const args of [['patch'], []]) assertNoBump(args, initial, { refused: true, says: [new RegExp(`\\b${key}\\b`)] })
    })
  }

  it('refuse une clé version invalide même quand il n’y aurait rien à monter : avec none, ou sans argument sur un SPIKE [FEAT-114 AC-1]', () => {
    for (const [id, args] of [['FEAT-20', ['none']], ['SPIKE-21', []]]) {
      assertNoBump(args, prepare({ id, version: invalidVersions.onClose }), { refused: true, says: [/\bonClose\b/] })
    }
  })

  for (const [type, id] of [['SPIKE', 'SPIKE-21'], ['EPIC', 'EPIC-22']]) {
    it(`${type} : rien à monter sans argument, et un niveau est refusé parce que ce type ne livre pas de code [FEAT-114 AC-7]`, () => {
      const initial = prepare({ id })
      assertNoBump([], initial, { refused: false, says: [/rien à monter/i] })
      assertNoBump(['patch'], initial, { refused: true, says: [new RegExp(type), /pas de code/i] })
    })
  }

  for (const status of ['draft', 'abandoned']) {
    it(`refuse sur un chantier ${status}, avec ou sans niveau [FEAT-114 AC-8]`, () => {
      prepare()
      setHeader(directory, 'FEAT-20', { status })
      const initial = stateOf(directory)
      for (const args of [['patch'], []]) assertNoBump(args, initial, { refused: true, says: [new RegExp(status)] })
    })
  }

  it('répond « déjà montée » avec la version du commit de montée, même suivi de documents, avec ou sans niveau [FEAT-114 AC-8]', () => {
    prepare()
    const first = bumpWith(directory, 'patch')
    assert.equal(first.status, 0, first.output)
    appendToReport(directory, 'FEAT-20')
    git(directory, 'add', 'docs')
    commit(directory, 'docs(work-items): [FEAT-20] report')
    const initial = stateOf(directory)
    rmSync(join(directory, RUNS))
    for (const args of [[], ['minor']]) assertNoBump(args, initial, { refused: false, says: [/déjà montée en 1\.2\.4/i] })
  })

  it('répond « déjà montée » pour une montée commitée à la main après la revue, avec ou sans niveau [FEAT-114 AC-8]', () => {
    prepare()
    commitFiles(directory, { [PACKAGE]: versionedFiles[PACKAGE].replace('1.2.3', '1.2.4') }, 'chore: bump')
    const initial = stateOf(directory)
    for (const args of [[], ['minor']]) assertNoBump(args, initial, { refused: false, says: [/déjà montée en 1\.2\.4/i] })
  })

  it('monte de nouveau la version d’un chantier done déjà montée avant sa clôture [FEAT-114 AC-8]', () => {
    prepare()
    const first = bumpWith(directory, 'patch')
    assert.equal(first.status, 0, first.output)
    setHeader(directory, 'FEAT-20', { status: 'done' })
    const closed = headOf(directory)
    const { status, stdout, output } = bumpWith(directory, 'patch')
    assert.equal(status, 0, output)
    assert.ok(stdout.includes('1.2.5'), output)
    assert.deepEqual(subjectsSince(directory, closed), ['chore(release): [FEAT-20] 1.2.5'])
  })

  it('sans argument sur un chantier done déjà monté, monte de nouveau au cran de la politique [FEAT-114 AC-6]', () => {
    prepare({ version: { ...validVersion, onClose: 'minor' } })
    const first = bumpWith(directory, 'patch')
    assert.equal(first.status, 0, first.output)
    setHeader(directory, 'FEAT-20', { status: 'done' })
    const closed = headOf(directory)
    const { status, stdout, output } = bumpWith(directory)
    assert.equal(status, 0, output)
    assert.ok(stdout.includes('1.3.0'), output)
    assert.deepEqual(subjectsSince(directory, closed), ['chore(release): [FEAT-20] 1.3.0'])
  })
})

describe('bump-version after the review', () => {
  it('monte le niveau demandé contre la politique none, et la revue reste à jour [FEAT-114 AC-6, AC-9]', () => {
    const directory = closableRepository({ ...validVersion, onClose: 'none' })
    const { status, stdout, output } = bumpWith(directory, 'minor')
    assert.equal(status, 0, output)
    assert.ok(stdout.includes('1.3.0'), output)
    assert.deepEqual(runsOf(directory), ['minor'])
    assert.equal(workItemStatus(directory).reviewState, 'current')
  })

  it('monte la version quand la seule montée depuis la revue vient de la branche par défaut fusionnée [FEAT-114 AC-8]', () => {
    const directory = closableRepository()
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, { [PACKAGE]: versionedFiles[PACKAGE].replace('1.2.3', '1.2.4') }, 'chore(release): [FEAT-19] 1.2.4')
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    git(directory, 'merge', '-q', '--no-edit', 'main')
    const merged = headOf(directory)
    const { status, stdout, output } = bumpWith(directory, 'patch')
    assert.equal(status, 0, output)
    assert.ok(stdout.includes('1.2.5'), output)
    assert.deepEqual(subjectsSince(directory, merged), ['chore(release): [FEAT-20] 1.2.5'])
  })

  it('monte la version quand la seule montée depuis la revue vient de la branche d’intégration de l’EPIC parent fusionnée [FEAT-114 AC-8]', () => {
    const directory = closableRepository()
    git(directory, 'switch', '-q', '-c', 'epic/EPIC-1-x', 'main')
    writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [EPIC-1] spec')
    // The bump of another child of the EPIC, alone in its commit.
    commitFiles(directory, { [PACKAGE]: versionedFiles[PACKAGE].replace('1.2.3', '1.2.4') }, 'chore(release): [FEAT-19] 1.2.4')
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    setHeader(directory, 'FEAT-20', { rel_parent: 'EPIC-1' })
    git(directory, 'merge', '-q', '--no-edit', 'epic/EPIC-1-x')
    const merged = headOf(directory)
    const { status, stdout, output } = bumpWith(directory, 'patch')
    assert.equal(status, 0, output)
    assert.ok(stdout.includes('1.2.5'), output)
    assert.deepEqual(subjectsSince(directory, merged), ['chore(release): [FEAT-20] 1.2.5'])
  })
})
