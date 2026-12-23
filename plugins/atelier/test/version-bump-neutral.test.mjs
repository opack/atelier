import assert from 'node:assert/strict'
import { before, beforeEach, describe, it } from 'node:test'
import { filesNotOnlyBumped } from '../lib/version-bump.mjs'
import { assertLine, atelierOk, atelierRun, commit, commitFiles, git, headOf, implementedSlice, pointTo, setHeader, specData, writeReview, writeWorkItem } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, statusOf, writeRegistry } from './helpers-companion.mjs'
import { configText, reviewedRepository, validVersion, versionedFiles, workItemStatus } from './helpers-version-bump.mjs'

// A commit after the reviewed one that only bumps the version in the declared files is neutral: it does
// not make the review stale. Any other change of these files, and any merge, still does. Only the review
// is concerned: during a slice, such a commit counts as code.

const PACKAGE = 'package.json'
const PLUGIN = '.claude-plugin/plugin.json'
const SQL = 'src/release.sql'
const BINARY = 'src/data.bin'
const files = {
  ...versionedFiles,
  [SQL]: [
    '-- atelier 1.2.3',
    "insert into release values ('1.2.3', 'atelier-1.2.3.tgz');",
    '-- keep this rule',
    'select 1;',
    '-- end of 1.2.3',
    '',
  ].join('\n'),
  // The null byte makes git treat it as binary: its diff has no `@@` block.
  [BINARY]: 'data\0one\n',
  'src/VERSION': '1.2.3',
  'src/api.txt': 'api 1.2\n',
  'src/undeclared.json': '{\n  "version": "1.2.3"\n}\n',
}
const version = { ...validVersion, files: [PACKAGE, PLUGIN, SQL, BINARY, 'src/VERSION', 'src/api.txt', 'src/created.txt'] }

// `path` with each `[from, to]` replaced once in its committed text, as files to commit.
function edited(path, ...replacements) {
  const text = replacements.reduce((current, [from, to]) => {
    assert.ok(current.includes(from), `${path} : ${from}`)
    return current.replace(from, to)
  }, files[path])
  return { [path]: text }
}
const BUMP = ['1.2.3', '1.2.4']
const VERSION_LINE = '  "version": "1.2.3",\n'

// Each case: the commits made after the review, each one as { path: content } (null: deleted).
const neutral = {
  'le champ version d’un fichier': [edited(PACKAGE, BUMP)],
  'le même numéro dans plusieurs fichiers': [{ ...edited(PACKAGE, BUMP), ...edited(PLUGIN, ['"1.2.3"', '"1.2.4"']) }],
  'toutes les occurrences du numéro sur une ligne': [edited(SQL, ["'1.2.3'", "'1.2.4'"], ['atelier-1.2.3', 'atelier-1.2.4'])],
  'une des occurrences du numéro sur une ligne': [edited(SQL, ["'1.2.3'", "'1.2.4'"])],
  'deux lignes voisines': [edited(SQL, ['-- atelier 1.2.3', '-- atelier 1.2.4'], ["'1.2.3'", "'1.2.4'"])],
  'un numéro à deux nombres': [edited('src/api.txt', ['1.2', '1.3'])],
  'un fichier sans saut de ligne final': [edited('src/VERSION', BUMP)],
  'deux montées successives, par une préversion': [edited(PACKAGE, ['1.2.3', '2.0.0-beta.1']), edited(PACKAGE, ['1.2.3', '2.0.0'])],
}

const notNeutral = {
  'un autre champ modifié': [edited(PACKAGE, ['"a"', '"b"'])],
  'un autre champ modifié avec la version': [edited(PACKAGE, ['"a"', '"b"'], BUMP)],
  'une ligne ajoutée': [edited(PACKAGE, [VERSION_LINE, `${VERSION_LINE}  "type": "module",\n`])],
  'une ligne ajoutée à côté de la version': [edited(PACKAGE, [VERSION_LINE, '  "version": "1.2.4",\n  "type": "module",\n'])],
  'une ligne retirée': [edited(PLUGIN, ['  "engine": "11.2.3",\n', ''])],
  'une ligne de commentaire « -- » retirée avec la version': [edited(SQL, ['-- atelier 1.2.3', '-- atelier 1.2.4'], ['-- keep this rule\n', ''])],
  'une ligne « ++ » ajoutée avec la version': [edited(SQL, ['-- atelier 1.2.3', '-- atelier 1.2.4'], ['select 1;\n', 'select 1;\n++ drop;\n'])],
  'la ligne de la version déplacée': [edited(PACKAGE, [VERSION_LINE, ''], ['{\n', '{\n  "version": "1.2.4",\n'])],
  'deux lignes de version échangées': [edited(SQL, [
    files[SQL].split('\n').slice(0, 2).join('\n'),
    files[SQL].split('\n').slice(0, 2).reverse().join('\n').replaceAll('1.2.3', '1.2.4'),
  ])],
  'un autre texte changé sur la ligne de la version': [edited(PACKAGE, ['"version": "1.2.3",', '"version": "1.2.4", "type": "module",'])],
  'deux paires de versions dans deux fichiers': [{ ...edited(PACKAGE, BUMP), ...edited(PLUGIN, ['"1.2.3"', '"1.3.0"']) }],
  'deux paires de versions dans un fichier': [edited(SQL, ['-- atelier 1.2.3', '-- atelier 1.2.4'], ['-- end of 1.2.3', '-- end of 1.3.0'])],
  'une seconde version qui contient la première (11.2.3)': [{ ...edited(PACKAGE, BUMP), ...edited(PLUGIN, ['"11.2.3"', '"11.2.4"']) }],
  'un numéro identique, seul le saut de ligne final change': [{ 'src/VERSION': '1.2.3\n' }],
  'le saut de ligne final changé avec la version': [{ 'src/VERSION': '1.2.4\n' }],
  'la fin de ligne changée avec la version': [edited(PACKAGE, [VERSION_LINE, '  "version": "1.2.4",\r\n'])],
  'un nombre qui n’est pas un numéro de version': [edited(PLUGIN, ['8080', '8081'])],
  'la version remplacée par un texte': [edited(PACKAGE, ['1.2.3', 'next'])],
  'un fichier déclaré créé': [{ 'src/created.txt': '1.2.4\n' }],
  'un fichier déclaré supprimé': [{ 'src/VERSION': null }],
  'un fichier déclaré binaire modifié avec la version': [{ ...edited(BINARY, ['one', 'two']), ...edited(PACKAGE, BUMP) }],
  'un fichier déclaré binaire modifié seul': [edited(BINARY, ['one', 'two'])],
  'un fichier de code modifié dans le même commit': [{ ...edited(PACKAGE, BUMP), 'src/a.mjs': 'export const a = 2\n' }],
  'un document modifié dans le même commit': [{ ...edited(PACKAGE, BUMP), 'README.md': '# 1.2.4\n' }],
  'la version d’un fichier non déclaré': [edited('src/undeclared.json', BUMP)],
  'une montée neutre, puis un autre champ dans un second commit': [edited(PACKAGE, BUMP), edited(PACKAGE, BUMP, ['"a"', '"b"'])],
}

describe('commits after the review', () => {
  let directory
  let reviewed
  let main
  before(() => {
    directory = reviewedRepository({ version, files })
    reviewed = headOf(directory)
    main = git(directory, 'rev-parse', 'main').trim()
  })
  beforeEach(() => {
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    git(directory, 'reset', '-q', '--hard', reviewed)
    git(directory, 'branch', '-q', '-f', 'main', main)
  })

  for (const [label, commits] of Object.entries(neutral)) {
    it(`la revue reste à jour après une montée de version : ${label} [FEAT-114 AC-9]`, () => {
      commits.forEach((content) => commitFiles(directory, content, 'chore: bump'))
      const { reviewState, reviewProblems } = workItemStatus(directory)
      assert.deepEqual({ reviewState, reviewProblems }, { reviewState: 'current', reviewProblems: [] })
    })
  }

  it('la revue reste à jour quand la branche par défaut est fusionnée sans conflit après la montée [FEAT-114 AC-9]', () => {
    commitFiles(directory, edited(PACKAGE, BUMP), 'chore: bump')
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, { 'src/main.mjs': 'export const main = 1\n' }, 'feat: main')
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    git(directory, 'merge', '-q', '--no-edit', 'main')
    assert.equal(workItemStatus(directory).reviewState, 'current')
  })

  it('la revue reste à jour quand la branche par défaut, fusionnée sans conflit après la montée, change un fichier déclaré [FEAT-114 AC-9]', () => {
    commitFiles(directory, { ...edited(PACKAGE, BUMP), ...edited(PLUGIN, ['"1.2.3"', '"1.2.4"']) }, 'chore: bump')
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, edited(PLUGIN, ['"port": 8080', '"port": 8081']), 'feat: port')
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    git(directory, 'merge', '-q', '--no-edit', 'main')
    assert.equal(workItemStatus(directory).reviewState, 'current')
  })

  it('le code commité après une montée de version périme la revue, et lui seul est nommé [FEAT-114 AC-9]', () => {
    commitFiles(directory, edited(PACKAGE, BUMP), 'chore: bump')
    commitFiles(directory, { 'src/a.mjs': 'export const a = 2\n' }, 'feat: a')
    const { reviewState, reviewProblems } = workItemStatus(directory)
    assert.equal(reviewState, 'stale')
    assert.match(reviewProblems.join('\n'), /src\/a\.mjs/)
    assert.doesNotMatch(reviewProblems.join('\n'), /package\.json/)
  })

  it('close-check et set-status done acceptent une montée de version après la revue [FEAT-114 AC-9]', () => {
    commitFiles(directory, edited(PACKAGE, BUMP), 'chore: bump')
    const check = atelierRun(directory, 'close-check')
    assert.equal(check.status, 0, check.output)
    const done = atelierRun(directory, 'set-status', 'done')
    assert.equal(done.status, 0, done.output)
    assert.equal(specData(directory, 'FEAT-20').status, 'done')
  })

  for (const [label, commits] of Object.entries(notNeutral)) {
    it(`la revue est périmée après un commit qui n’est pas une simple montée de version : ${label} [FEAT-114 AC-10]`, () => {
      commits.forEach((content) => commitFiles(directory, content, 'chore: change'))
      const { reviewState, reviewProblems } = workItemStatus(directory)
      assert.equal(reviewState, 'stale')
      assert.ok(reviewProblems.join('\n').includes(Object.keys(commits.at(-1))[0]), reviewProblems.join('\n'))
    })
  }

  it('la revue est périmée quand le mode du fichier change avec la version [FEAT-114 AC-10]', () => {
    git(directory, 'update-index', '--chmod=+x', PACKAGE)
    commitFiles(directory, edited(PACKAGE, BUMP), 'chore: bump')
    assert.match(git(directory, 'ls-tree', 'HEAD', PACKAGE), /^100755/)
    assert.equal(workItemStatus(directory).reviewState, 'stale')
  })

  it('close-check et set-status done refusent un autre champ modifié après la revue, en nommant le fichier [FEAT-114 AC-10]', () => {
    commitFiles(directory, edited(PACKAGE, ['"a"', '"b"']), 'chore: rename')
    for (const command of [['close-check'], ['set-status', 'done']]) {
      const { status, output } = atelierRun(directory, ...command)
      assert.equal(status, 2, output)
      assertLine(output, [/Revue obsolète/, /package\.json/])
    }
    assert.equal(specData(directory, 'FEAT-20').status, 'signed')
  })
})

describe('declared file that is not in UTF-8', () => {
  it('la revue est périmée quand un octet non UTF-8 en devient un autre sur la ligne de la version [FEAT-114 AC-10]', () => {
    const LATIN1 = 'src/latin1.txt'
    // 0xE9 and 0xE8 (é and è in latin1) are both invalid in UTF-8, where they read as the same character.
    const versionLine = (number, byte) => Buffer.concat([Buffer.from(`version ${number} `), Buffer.from([byte]), Buffer.from('\n')])
    const directory = reviewedRepository({ version: { ...validVersion, files: [LATIN1] }, files: { [LATIN1]: versionLine('1.2.3', 0xe9) } })
    commitFiles(directory, { [LATIN1]: versionLine('1.2.4', 0xe9) }, 'chore: bump')
    assert.equal(workItemStatus(directory).reviewState, 'current')
    commitFiles(directory, { [LATIN1]: versionLine('1.2.5', 0xe8) }, 'chore: bump')
    const { reviewState, reviewProblems } = workItemStatus(directory)
    assert.equal(reviewState, 'stale')
    assert.match(reviewProblems.join('\n'), /src\/latin1\.txt/)
  })
})

describe('files left to the review once the commits are judged', () => {
  it('seul un fichier changé par des commits neutres et par aucun autre est écarté : un fichier absent de tous les commits reste du code [FEAT-114 AC-10]', () => {
    const commits = [
      { files: ['bumped.json', 'both.json'], neutral: true },
      { files: ['both.json', 'changed.mjs'], neutral: false },
    ]
    assert.deepEqual(filesNotOnlyBumped(['bumped.json', 'both.json', 'changed.mjs', 'unseen.json'], commits), ['both.json', 'changed.mjs', 'unseen.json'])
  })
})

describe('merge after the review whose resolution only changes the version', () => {
  // main took 1.3.0 while the branch, reviewed, was bumped to `own` (null: not bumped); the merge ends on 1.3.1.
  function mergedWithResolution(own) {
    const directory = reviewedRepository({ version, files })
    if (own) commitFiles(directory, edited(PACKAGE, ['1.2.3', own]), 'chore: bump')
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, edited(PACKAGE, ['1.2.3', '1.3.0']), 'chore: bump main')
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    let conflict = false
    try {
      git(directory, 'merge', '-q', '--no-ff', '--no-commit', 'main')
    } catch {
      conflict = true
    }
    assert.equal(conflict, own !== null)
    commitFiles(directory, edited(PACKAGE, ['1.2.3', '1.3.1']), 'merge main')
    assert.equal(git(directory, 'rev-list', '--merges', '--count', 'main..HEAD').trim(), '1')
    return directory
  }

  for (const [label, own] of [['conflit sur la ligne de version', '1.2.4'], ['fusion sans conflit, numéro changé à la main', null]]) {
    it(`la revue est périmée : ${label} [FEAT-114 AC-10]`, () => {
      const { reviewState, reviewProblems } = workItemStatus(mergedWithResolution(own))
      assert.equal(reviewState, 'stale')
      assert.match(reviewProblems.join('\n'), /package\.json/)
    })
  }
})

describe('version bump after the review in a companion', () => {
  it('la revue reste à jour après une montée de version dans le dépôt de code, la clé étant déclarée dans le compagnon [FEAT-114 AC-9]', () => {
    const configDir = configDirectory()
    const companion = companionRepository([], { version })
    writeWorkItem(companion, { id: 'FEAT-3', tdd: 'no' })
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    git(project, 'switch', '-q', '-c', 'feature/login')
    pointTo(project, 'FEAT-3')
    commitFiles(project, { [PACKAGE]: files[PACKAGE] }, 'feat: package')
    writeReview(companion, 'FEAT-3', ['chantier'], [headOf(project)])
    git(companion, 'add', '-A')
    commit(companion, 'docs(work-items): [FEAT-3] spec')
    assert.equal(inClient(project, configDir, 'set-reviewed').status, 0)

    commitFiles(project, edited(PACKAGE, BUMP), 'chore: bump')
    assert.equal(statusOf(project, configDir).workItem.reviewState, 'current')
    commitFiles(project, edited(PACKAGE, BUMP, ['"a"', '"b"']), 'chore: rename')
    assert.equal(statusOf(project, configDir).workItem.reviewState, 'stale')
  })
})

describe('version bump during a slice', () => {
  const TEST_VERSION = 'test/version.txt'

  // Slice 2 of FEAT-20 just started (`tdd` yes: its tests frozen), nothing delivered, the version files declared.
  function startedSlice(tdd) {
    const { directory } = implementedSlice({ slice: 2, tdd, extra: { slice_tdd: tdd } })
    commitFiles(directory, { ...files, [TEST_VERSION]: '1.2.3\n', '.claude/atelier.json': configText({ ...version, files: [...version.files, TEST_VERSION] }) }, 'chore: version files')
    const start = headOf(directory)
    setHeader(directory, 'FEAT-20', tdd === 'yes' ? { tests_commit: start } : { slice_base: start })
    return directory
  }

  for (const tdd of ['no', 'yes']) {
    it(`l’étape suivante compte la montée de version comme du code livré (TDD : ${tdd}) [FEAT-114 AC-11]`, () => {
      const directory = startedSlice(tdd)
      assert.equal(workItemStatus(directory).codeCommitted, false)
      commitFiles(directory, edited(PACKAGE, BUMP), 'chore: bump')
      const { workItem, nextStep } = JSON.parse(atelierOk(directory, 'status', '--json'))
      assert.equal(workItem.codeCommitted, true)
      assert.match(nextStep, /Implémentation commitée/)
    })
  }

  it('une tranche dont le seul commit est une montée de version n’est pas vide [FEAT-114 AC-11]', () => {
    const directory = startedSlice('no')
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    const empty = atelierRun(directory, 'set-reviewed')
    assert.equal(empty.status, 2, empty.output)
    assert.match(empty.output, /tranche vide/i)

    commitFiles(directory, edited(PACKAGE, BUMP), 'chore: bump')
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, 'FEAT-20').slice, '3')
  })

  it('une montée de version dans un fichier de test figé reste une modification de test [FEAT-114 AC-11]', () => {
    const directory = startedSlice('yes')
    assert.equal(atelierRun(directory, 'tests-changed').status, 0)
    commitFiles(directory, { [TEST_VERSION]: '1.2.4\n' }, 'chore: bump')
    const { status, output } = atelierRun(directory, 'tests-changed')
    assert.equal(status, 2, output)
    assertLine(output, [/test\/version\.txt/])
  })
})
