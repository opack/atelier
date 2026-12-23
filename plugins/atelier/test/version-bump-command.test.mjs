import assert from 'node:assert/strict'
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { before, describe, it } from 'node:test'
import { commit, commitFiles, git, headOf, makeRepository, pointTo, temporaryDirectory, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, GIT_ENV, writeRegistry } from './helpers-companion.mjs'
import { configText, validVersion, versionedFiles } from './helpers-version-bump.mjs'
import { assertLine, setHeader } from './helpers.mjs'
import { reviewedRepository, workItemStatus, writeConfig } from './helpers-version-bump.mjs'

// `atelier bump-version <level>`: runs the command of the project, checks what it changed, then commits
// the bump alone, or gives back the working tree and the index as they were before the command (left
// as they are when the command made a commit itself).

const PACKAGE = 'package.json'
const PLUGIN = '.claude-plugin/plugin.json'
const CHANGELOG = 'CHANGELOG.md' // tracked, not declared, already modified by every test
const NOTES = 'notes.txt' // untracked, already there in every test
const BANNER = 'src/banner.mjs' // tracked, not declared, clean
const BUNDLE = 'dist/bundle.mjs' // tracked, not declared, clean, in a folder that git ignores
const RUNS = join('.atelier', 'bump-runs') // ignored by git: the levels the command ran with

const BUMP_PACKAGE = `edit('${PACKAGE}', '1.2.3', next)`
const BUMP_BOTH = `${BUMP_PACKAGE}; edit('${PLUGIN}', '"1.2.3"', JSON.stringify(next))`
const WORK_ITEMS = ['FEAT-20', 'FIX-21', 'REF-22', 'TEC-23']

// The bump script of the project: records its level, then runs `body`.
const bumpScript = (body) => `import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
const level = process.argv[2]
appendFileSync('.atelier/bump-runs', level + '\\n')
const next = { patch: '1.2.4', minor: '1.3.0', major: '2.0.0' }[level]
const edit = (path, from, to) => writeFileSync(path, readFileSync(path, 'utf8').replace(from, to))
const git = (...gitArguments) => execFileSync('git', gitArguments)
${body}
`

function bumpVersion(directory, level, env = {}) {
  return atelierWithEnv(directory, { ...GIT_ENV, ...env }, 'bump-version', level)
}

function runsOf(directory) {
  const path = join(directory, RUNS)
  return existsSync(path) ? readFileSync(path, 'utf8').split('\n').filter(Boolean) : []
}

// The index and the working tree of `directory`: what a bump leaves as it was.
function treeOf(directory) {
  const notes = join(directory, NOTES)
  return {
    status: git(directory, 'status', '--porcelain', '--untracked-files=all'),
    staged: git(directory, 'diff', '--cached'),
    unstaged: git(directory, 'diff'),
    notes: existsSync(notes) ? readFileSync(notes, 'utf8') : null,
  }
}

const stateOf = (directory) => ({ head: headOf(directory), ...treeOf(directory) })

function filesOfHead(directory) {
  return git(directory, 'diff-tree', '--no-commit-id', '--name-only', '-r', 'HEAD').trim().split('\n').sort()
}

function appendToReport(directory, id) {
  appendFileSync(join(workItemDirectoryOf(directory, id), 'report.md'), '\nVerdict : accepté\n')
}

describe('bump-version with a level', () => {
  let directory
  let start
  before(() => {
    directory = makeRepository('main')
    commitFiles(directory, { ...versionedFiles, [CHANGELOG]: 'one\n', [BANNER]: "export const banner = '1.2.3'\n" }, 'chore: files')
    writeFileSync(join(directory, '.gitignore'), 'dist/\n')
    mkdirSync(join(directory, 'dist'))
    writeFileSync(join(directory, BUNDLE), "export const version = '1.2.3'\n")
    git(directory, 'add', '-f', BUNDLE)
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-20-x')
    for (const id of WORK_ITEMS) writeWorkItem(directory, { id })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-20] specs')
    start = headOf(directory)
  })

  // The repository on the work item `id`, its bump script running `body`, with work not committed: the
  // report, a file staged then modified again, an untracked file.
  function prepare(body, { id = 'FEAT-20', config = {} } = {}) {
    git(directory, 'reset', '-q', '--hard', start)
    git(directory, 'clean', '-fdq')
    pointTo(directory, id)
    rmSync(join(directory, RUNS), { force: true })
    commitFiles(directory, { 'scripts/bump.mjs': bumpScript(body), '.claude/atelier.json': configText(validVersion, config) }, 'chore: bump script')
    appendToReport(directory, id)
    writeFileSync(join(directory, CHANGELOG), 'one\nstaged\n')
    git(directory, 'add', CHANGELOG)
    writeFileSync(join(directory, CHANGELOG), 'one\nstaged\nnot staged\n')
    writeFileSync(join(directory, NOTES), 'untracked\n')
    return stateOf(directory)
  }

  // Nothing committed, everything as before the command, and an error matching every pattern.
  function assertRefused(run, initial, patterns) {
    assert.notEqual(run.status, 0, run.output)
    for (const pattern of patterns) assert.match(run.output, pattern)
    assert.deepEqual(stateOf(directory), initial)
  }

  const bumps = [
    ['FEAT-20', 'patch', '1.2.4', BUMP_PACKAGE, [PACKAGE]],
    ['FIX-21', 'minor', '1.3.0', BUMP_BOTH, [PLUGIN, PACKAGE]],
    ['REF-22', 'major', '2.0.0', BUMP_BOTH, [PLUGIN, PACKAGE]],
    ['TEC-23', 'patch', '1.2.4', `${BUMP_BOTH}; git('add', '${PACKAGE}')`, [PLUGIN, PACKAGE]],
  ]
  for (const [id, level, version, body, files] of bumps) {
    it(`${level} sur ${id} : un seul commit, des seuls fichiers montés (${files.join(', ')}), la version rendue et le travail non commité intact [FEAT-114 AC-2]`, () => {
      const { head, ...tree } = prepare(body, { id })
      const { status, stdout, output } = bumpVersion(directory, level)
      assert.equal(status, 0, output)
      assert.ok(stdout.includes(version), output)
      assert.deepEqual(runsOf(directory), [level])
      assert.equal(git(directory, 'rev-list', '--count', `${head}..HEAD`).trim(), '1')
      assert.equal(git(directory, 'log', '-1', '--format=%s').trim(), `chore(release): [${id}] ${version}`)
      assert.deepEqual(filesOfHead(directory), files)
      assert.equal(git(directory, 'show', `HEAD:${PACKAGE}`), versionedFiles[PACKAGE].replace('1.2.3', version))
      assert.deepEqual(treeOf(directory), tree)
    })
  }

  const notAllowed = {
    'un fichier non déclaré': [`${BUMP_PACKAGE}; edit('${BANNER}', '1.2.3', next)`, /src\/banner\.mjs/],
    'un fichier non déclaré, suivi dans un dossier ignoré par git': [`${BUMP_PACKAGE}; edit('${BUNDLE}', '1.2.3', next)`, /dist\/bundle\.mjs/],
    'un fichier non déclaré, créé': [`${BUMP_PACKAGE}; writeFileSync('package-lock.json', '{}')`, /package-lock\.json/],
    'des fichiers non déclarés qui portaient du travail non commité': [
      `${BUMP_PACKAGE}; writeFileSync('${CHANGELOG}', next); writeFileSync('${NOTES}', next)`,
      /CHANGELOG\.md|notes\.txt/,
    ],
    'un autre champ d’un fichier déclaré': [`${BUMP_PACKAGE}; edit('${PACKAGE}', '"a"', '"réservé"')`, /"name": "réservé"/],
    'un autre champ d’un fichier déclaré, puis l’indexe': [
      `${BUMP_PACKAGE}; edit('${PACKAGE}', '"a"', '"b"'); git('add', '${PACKAGE}')`,
      /"name": "b"/,
    ],
  }
  for (const [label, [body, pattern]] of Object.entries(notAllowed)) {
    it(`refuse et restaure quand la commande du projet change ${label} [FEAT-114 AC-3]`, () => {
      const initial = prepare(body)
      assertRefused(bumpVersion(directory, 'patch'), initial, [pattern])
      assert.deepEqual(runsOf(directory), ['patch'])
    })
  }

  it('garde les accents du message et ceux de la ligne citée quand il refuse un changement non neutre [FEAT-114 AC-3]', () => {
    const initial = prepare(`${BUMP_PACKAGE}; edit('${PACKAGE}', '"a"', '"modèle"')`)
    assertRefused(bumpVersion(directory, 'patch'), initial, [/numéro de version.*"name": "modèle"/])
  })

  it('refuse, en le nommant et sans le défaire, un commit fait par la commande du projet [FEAT-114 AC-3]', () => {
    const { head, ...tree } = prepare(`${BUMP_PACKAGE}; git('commit', '-q', '-m', 'v' + next, '--', '${PACKAGE}')`)
    const { status, output } = bumpVersion(directory, 'patch')
    assert.notEqual(status, 0, output)
    assert.equal(git(directory, 'log', '--format=%s', `${head}..HEAD`).trim(), 'v1.2.4')
    assert.ok(output.includes(headOf(directory).slice(0, 7)), output)
    // Nothing restored: the bumped file stays as committed, the work not committed as it was.
    assert.deepEqual(treeOf(directory), tree)
  })

  it('sort en erreur quand la commande du projet dépasse checkTimeoutSeconds, et restaure ce qu’elle a changé [FEAT-114 AC-4]', () => {
    // 5 s: even a slow machine writes package.json before the limit. The script can outlive its shell by about 2 s:
    // it writes nothing more, and leaves the repository, which Windows could not remove otherwise.
    const initial = prepare(`${BUMP_PACKAGE}; process.chdir('..'); setTimeout(() => {}, 7000)`, { config: { checkTimeoutSeconds: 5 } })
    assertRefused(bumpVersion(directory, 'patch'), initial, [/délai|dépass/i])
  })

  it('sort en erreur avec la sortie de la commande du projet quand elle échoue, et restaure ce qu’elle a changé [FEAT-114 AC-4]', () => {
    const initial = prepare(`${BUMP_BOTH}; edit('${BANNER}', '1.2.3', next); console.error('registre injoignable'); process.exitCode = 3`)
    assertRefused(bumpVersion(directory, 'patch'), initial, [/registre injoignable/])
  })

  it('sort en erreur avec la sortie de la commande du projet quand elle ne change rien [FEAT-114 AC-4]', () => {
    const initial = prepare("console.log('version figée')")
    assertRefused(bumpVersion(directory, 'patch'), initial, [/version figée/])
  })

  it('sort en erreur et restaure les fichiers quand un hook git du projet refuse le commit [FEAT-114 AC-4]', () => {
    const initial = prepare(BUMP_BOTH)
    const hooks = temporaryDirectory('atelier-hooks-')
    writeFileSync(join(hooks, 'commit-msg'), '#!/bin/sh\necho "sujet non conforme" >&2\nexit 1\n', { mode: 0o755 })
    const env = { GIT_CONFIG_COUNT: '4', GIT_CONFIG_KEY_3: 'core.hooksPath', GIT_CONFIG_VALUE_3: hooks }
    assertRefused(bumpVersion(directory, 'patch', env), initial, [/sujet non conforme/])
  })

  for (const [label, staged] of [['dans l’arbre', false], ['dans l’index', true]]) {
    it(`refuse sans lancer la commande du projet quand un fichier déclaré est déjà modifié ${label} [FEAT-114 AC-5]`, () => {
      prepare(BUMP_PACKAGE)
      writeFileSync(join(directory, PLUGIN), versionedFiles[PLUGIN].replace('8080', '8081'))
      if (staged) git(directory, 'add', PLUGIN)
      const initial = stateOf(directory)
      assertRefused(bumpVersion(directory, 'patch'), initial, [/\.claude-plugin\/plugin\.json/])
      assert.deepEqual(runsOf(directory), [])
    })
  }
})

describe('bump-version in a companion', () => {
  it('monte et commite dans le dépôt de code, au format de commit déclaré, sans toucher au compagnon [FEAT-114 AC-2]', () => {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-3'], { version: validVersion, commitFormat: 'build: <description>' })
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    git(project, 'switch', '-q', '-c', 'feature/login')
    commitFiles(project, { ...versionedFiles, 'scripts/bump.mjs': bumpScript(BUMP_PACKAGE) }, 'feat: package')
    pointTo(project, 'FEAT-3')
    appendToReport(companion, 'FEAT-3')
    const [start, companionBefore] = [headOf(project), stateOf(companion)]

    const { status, stdout, output } = bumpVersion(project, 'minor', { CLAUDE_CONFIG_DIR: configDir })
    assert.equal(status, 0, output)
    assert.ok(stdout.includes('1.3.0'), output)
    assert.equal(git(project, 'log', '--format=%s', `${start}..HEAD`).trim(), 'build: 1.3.0')
    assert.deepEqual(filesOfHead(project), [PACKAGE])
    assert.deepEqual(stateOf(companion), companionBefore)
  })
})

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
})
