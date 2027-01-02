import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelierRun, commit, commitFiles, git, headOf, makeRepository, temporaryDirectory } from './helpers.mjs'
import { advanceRemoteBranch, namesBranch, repositoryWithBases, startWork } from './helpers-base.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// `atelier review-measures --json --base <commit>` (TEC-96, slice 5): what the reviewer measures
// instead of asking git itself (ADR 0026): the size of the files touched since the base of the review,
// and the merges made on the branch since that base. Contract:
//   { base, files, merges, warning }
// `base`: full hash of the base given.
// `files`: the files of the diff `<base>...HEAD` (renames found), sorted by path, Markdown and JSON
// left out: { path, previousPath, status, linesAtBase, linesAtHead, size }. `status` among added,
// modified, renamed, deleted; `previousPath` the path at the base of a renamed file, null otherwise;
// `linesAtBase` the lines of `previousPath` (or `path`) at the base, 0 for an added file; `linesAtHead`
// those of `path` in HEAD, 0 for a deleted file; `size`: crosses-limit (from 400 lines or fewer to more
// than 400), grows-over-limit (more lines in HEAD while it had more than 400 at the base), null otherwise.
// `merges`: the merges of `<base>..HEAD` on the first parent, oldest first: { commit (full hash),
// subject, from }, `from` base-branch when its second parent is reachable from the base of the active work
// item (that of the project without one), other otherwise (a child merged into an integration branch, the
// default branch when it is not the base), null when that base is unavailable.
// `warning`: why `from` is null (default branch unknown, declared base not found), null otherwise.
// Exit code 0 whenever the JSON is written; 1 with a message on stderr without `--json`, without
// `--base`, or when the base is not a commit.

// `count` numbered lines.
const lines = (count, prefix = 'line') => Array.from({ length: count }, (_, i) => `${prefix} ${i + 1}\n`).join('')

// `atelier review-measures --json --base <base>` in `directory`: parsed, exit code 0 checked.
function measuresOf(directory, base) {
  const run = atelierWithEnv(directory, {}, 'review-measures', '--json', '--base', base)
  assert.equal(run.status, 0, run.output)
  return JSON.parse(run.stdout)
}

const fileOf = (measures, path) => measures.files.find((file) => file.path === path)

describe('atelier review-measures: the files of the diff and their size', () => {
  it('fichier ajouté, modifié, supprimé, renommé : statut, ancien chemin et lignes à la base et dans HEAD [TEC-96 AC-4]', () => {
    const directory = makeRepository('main')
    commitFiles(directory, {
      'src/kept.mjs': lines(10),
      'src/gone.mjs': lines(7),
      'src/old-name.mjs': lines(30),
    }, 'feat: base')
    const base = headOf(directory)
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    git(directory, 'mv', 'src/old-name.mjs', 'src/new-name.mjs')
    commitFiles(directory, {
      'src/kept.mjs': lines(12),
      'src/gone.mjs': null,
      'src/added.mjs': lines(5, 'added'),
      'src/new-name.mjs': `${lines(30)}${lines(2, 'extra')}`,
    }, 'feat: change')

    const measures = measuresOf(directory, base)
    assert.equal(measures.base, base)
    assert.deepEqual(measures.files, [
      { path: 'src/added.mjs', previousPath: null, status: 'added', linesAtBase: 0, linesAtHead: 5, size: null },
      { path: 'src/gone.mjs', previousPath: null, status: 'deleted', linesAtBase: 7, linesAtHead: 0, size: null },
      { path: 'src/kept.mjs', previousPath: null, status: 'modified', linesAtBase: 10, linesAtHead: 12, size: null },
      { path: 'src/new-name.mjs', previousPath: 'src/old-name.mjs', status: 'renamed', linesAtBase: 30, linesAtHead: 32, size: null },
    ])
  })

  it('Markdown et JSON écartés ; une base qui accepte une ref courte rend le hash complet [TEC-96 AC-4]', () => {
    const directory = makeRepository('main')
    const base = headOf(directory)
    commitFiles(directory, { 'README.md': lines(3), 'data/config.json': '{}\n', 'test/app.test.mjs': lines(4) }, 'feat: files')
    const measures = measuresOf(directory, git(directory, 'rev-parse', '--short', base).trim())
    assert.equal(measures.base, base)
    assert.deepEqual(measures.files.map((file) => file.path), ['test/app.test.mjs'])
  })

  it('seuil de 400 lignes : franchi par un fichier ajouté ou qui grossit, dépassé et qui grossit encore ; rien pour un fichier qui maigrit ou reste à 400 [TEC-96 AC-4]', () => {
    const directory = makeRepository('main')
    commitFiles(directory, {
      'src/crossing.mjs': lines(400),
      'src/big.mjs': lines(450),
      'src/shrinking.mjs': lines(500),
      'src/at-limit.mjs': lines(399),
      'src/renamed-big.mjs': lines(420),
    }, 'feat: base')
    const base = headOf(directory)
    git(directory, 'mv', 'src/renamed-big.mjs', 'src/moved-big.mjs')
    commitFiles(directory, {
      'src/crossing.mjs': lines(401),
      'src/big.mjs': lines(451),
      'src/shrinking.mjs': lines(480),
      'src/at-limit.mjs': lines(400),
      'src/new-big.mjs': lines(401),
      'src/moved-big.mjs': `${lines(420)}${lines(1, 'extra')}`,
    }, 'feat: grow')

    const sizes = Object.fromEntries(measuresOf(directory, base).files.map((file) => [file.path, file.size]))
    assert.deepEqual(sizes, {
      'src/at-limit.mjs': null,
      'src/big.mjs': 'grows-over-limit',
      'src/crossing.mjs': 'crosses-limit',
      'src/moved-big.mjs': 'grows-over-limit',
      'src/new-big.mjs': 'crosses-limit',
      'src/shrinking.mjs': null,
    })
  })

  it('dernière ligne sans saut de ligne : comptée comme wc -l, qui ne compte que les sauts de ligne [TEC-96 AC-4]', () => {
    const directory = makeRepository('main')
    commitFiles(directory, { 'src/app.mjs': 'a\nb' }, 'feat: base')
    const base = headOf(directory)
    commitFiles(directory, { 'src/app.mjs': 'a\nb\nc' }, 'feat: c')
    const file = fileOf(measuresOf(directory, base), 'src/app.mjs')
    assert.equal(file.linesAtBase, 1)
    assert.equal(file.linesAtHead, 2)
  })
})

describe('atelier review-measures: the merges since the base', () => {
  // main, then the integration branch epic/EPIC-1-x started from it (the base), where a child is merged,
  // then main moves on and is merged in.
  function integrationBranch() {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'epic/EPIC-1-x')
    const base = headOf(directory)
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-2-x')
    commitFiles(directory, { 'src/child.mjs': lines(3) }, 'feat: child')
    git(directory, 'switch', '-q', 'epic/EPIC-1-x')
    git(directory, 'merge', '-q', '--no-ff', '-m', '[FEAT-2] Enfant (#12)', 'feat/FEAT-2-x')
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, { 'src/main.mjs': lines(2) }, 'feat: main moves on')
    git(directory, 'switch', '-q', 'epic/EPIC-1-x')
    git(directory, 'merge', '-q', '--no-ff', '-m', 'Merge main', 'main')
    return { directory, base }
  }

  it('fusion d’un enfant puis de la branche par défaut : dans l’ordre, la seconde reconnue à son second parent, pas à son message [TEC-96 AC-4]', () => {
    const { directory, base } = integrationBranch()
    const [child, main] = git(directory, 'rev-list', '--first-parent', '--merges', '--reverse', `${base}..HEAD`).trim().split('\n')
    const measures = measuresOf(directory, base)
    assert.deepEqual(measures.merges, [
      { commit: child, subject: '[FEAT-2] Enfant (#12)', from: 'other' },
      { commit: main, subject: 'Merge main', from: 'base-branch' },
    ])
    assert.equal(measures.warning, null)
  })

  it('un message qui nomme la branche par défaut ne suffit pas : enfant fusionné sous « Merge branch main » reste other [TEC-96 AC-4]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'epic/EPIC-1-x')
    const base = headOf(directory)
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-2-x')
    commitFiles(directory, { 'src/child.mjs': lines(3) }, 'feat: child')
    git(directory, 'switch', '-q', 'epic/EPIC-1-x')
    git(directory, 'merge', '-q', '--no-ff', '-m', "Merge branch 'main'", 'feat/FEAT-2-x')
    assert.deepEqual(measuresOf(directory, base).merges.map((merge) => merge.from), ['other'])
  })

  it('branche par défaut sur le remote de la règle : une fusion de <R>/main est base-branch [TEC-96 AC-4]', () => {
    const directory = makeRepository('main')
    const bare = temporaryDirectory('atelier-tec96-upstream-')
    git(bare, 'init', '-q', '--bare', '-b', 'main')
    git(directory, 'remote', 'add', 'upstream', bare)
    git(directory, 'push', '-q', 'upstream', 'main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    const base = headOf(directory)
    commitFiles(directory, { 'src/a.mjs': lines(1) }, 'feat: a')
    // main moves on only on the remote: the local main stays behind.
    git(directory, 'switch', '-q', '-c', 'scratch', 'main')
    commit(directory, 'chore: remote main moves on')
    git(directory, 'push', '-q', 'upstream', 'scratch:main')
    git(directory, 'fetch', '-q', 'upstream')
    git(directory, 'switch', '-q', 'feat/FEAT-1-x')
    git(directory, 'branch', '-q', '-D', 'scratch')
    git(directory, 'merge', '-q', '--no-ff', '-m', 'sync', 'upstream/main')
    assert.deepEqual(measuresOf(directory, base).merges.map((merge) => merge.from), ['base-branch'])
  })

  it('aucune fusion depuis la base : liste vide [TEC-96 AC-4]', () => {
    const { directory } = integrationBranch()
    assert.deepEqual(measuresOf(directory, headOf(directory)).merges, [])
  })

  it('branche par défaut inconnue (plusieurs remotes sans origin) : from null et un avertissement qui nomme les remotes [TEC-96 AC-4]', () => {
    const { directory, base } = integrationBranch()
    for (const name of ['alpha', 'beta']) {
      const bare = temporaryDirectory(`atelier-tec96-${name}-`)
      git(bare, 'init', '-q', '--bare', '-b', 'main')
      git(directory, 'remote', 'add', name, bare)
    }
    const measures = measuresOf(directory, base)
    assert.deepEqual(measures.merges.map((merge) => merge.from), [null, null])
    assert.match(measures.warning, /alpha, beta/)
  })
})

describe('atelier review-measures: the merges when the base is not the default branch', () => {
  const INTEGRATION_BRANCH = 'epic/crm'

  const wholeEpic = (relations = {}) => ({ id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: INTEGRATION_BRANCH, ...relations } })

  // The origin of three merges into an integration branch started from dev: a child, then dev, which has moved on,
  // then main. `epic` is the active work item, if any, and `parent` the EPIC it is attached to, if any.
  function originsOfMerges({ config, epic = null, parent = null }) {
    const workItems = [epic, parent].filter((workItem) => workItem !== null)
    const directory = repositoryWithBases({ config, workItems })
    startWork(directory, { start: 'origin/dev', branch: INTEGRATION_BRANCH, id: epic?.id })
    const base = headOf(directory)

    git(directory, 'switch', '-q', '-c', 'feat/FEAT-2-x')
    commitFiles(directory, { 'src/child.mjs': lines(3) }, 'feat: child')
    git(directory, 'switch', '-q', INTEGRATION_BRANCH)
    advanceRemoteBranch(directory, 'origin', 'dev', 'origin/dev')
    for (const merged of ['feat/FEAT-2-x', 'origin/dev', 'origin/main']) {
      git(directory, 'merge', '-q', '--no-ff', '-m', `Merge ${merged}`, merged)
    }

    const { merges, warning } = measuresOf(directory, base)
    return { origins: merges.map((merge) => merge.from), warning }
  }

  for (const { situation, config, epic, parent } of [
    { situation: 'branch_base de l’EPIC actif', epic: wholeEpic({ branch_base: 'dev' }) },
    {
      situation: 'branch_base de l’EPIC parent, l’EPIC actif n’en déclarant pas',
      epic: wholeEpic({ rel_parent: 'EPIC-3' }),
      parent: { id: 'EPIC-3', relations: { branch_base: 'dev' } },
    },
    { situation: 'branchBase du projet, l’EPIC actif n’en déclarant pas', config: { branchBase: 'dev' }, epic: wholeEpic() },
    { situation: 'branchBase du projet, sans chantier actif', config: { branchBase: 'dev' } },
  ]) {
    it(`${situation} : seule la fusion de cette base est base-branch, pas celle d’un enfant ni de la branche par défaut [FEAT-152 AC-30]`, () => {
      assert.deepEqual(originsOfMerges({ config, epic, parent }), { origins: ['other', 'base-branch', 'other'], warning: null })
    })
  }

  it('base déclarée introuvable : from null et un avertissement qui la nomme, sans repli sur la branche par défaut [FEAT-152 AC-30]', () => {
    const { origins, warning } = originsOfMerges({ epic: wholeEpic({ branch_base: 'release/2.x' }) })
    assert.deepEqual(origins, [null, null, null])
    assert.match(warning, namesBranch('release/2.x'))
  })
})

describe('atelier review-measures: usage', () => {
  it('sans --json, sans --base ou avec une base qui n’est pas un commit : refusé, code 1, avec l’usage ou la base nommée [TEC-96 AC-4]', () => {
    const directory = makeRepository('main')
    const base = headOf(directory)
    const withoutJson = atelierRun(directory, 'review-measures', '--base', base)
    assert.equal(withoutJson.status, 1)
    assert.match(withoutJson.output, /--json/)
    const withoutBase = atelierRun(directory, 'review-measures', '--json')
    assert.equal(withoutBase.status, 1)
    assert.match(withoutBase.output, /--base/)
    const unknown = atelierRun(directory, 'review-measures', '--json', '--base', 'nulle-part')
    assert.equal(unknown.status, 1)
    assert.match(unknown.output, /nulle-part/)
  })
})

describe('atelier review-measures: binary files, merges made in a child, base without a common ancestor', () => {
  it('fichier binaire écarté de files, même s’il compte plus de 400 octets de saut de ligne [TEC-96 AC-4]', () => {
    const directory = makeRepository('main')
    const base = headOf(directory)
    commitFiles(directory, { 'assets/logo.png': `\u0000PNG${'\n'.repeat(450)}`, 'src/app.mjs': lines(3) }, 'feat: logo')
    assert.deepEqual(measuresOf(directory, base).files.map((file) => file.path), ['src/app.mjs'])
  })

  it('fusion faite dans un enfant (main fusionnée chez lui) : absente de merges, seule la fusion de l’enfant compte [TEC-96 AC-4]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'epic/EPIC-1-x')
    const base = headOf(directory)
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-2-x')
    commitFiles(directory, { 'src/child.mjs': lines(3) }, 'feat: child')
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, { 'src/main.mjs': lines(2) }, 'feat: main moves on')
    git(directory, 'switch', '-q', 'feat/FEAT-2-x')
    git(directory, 'merge', '-q', '--no-ff', '-m', 'Merge main into child', 'main')
    git(directory, 'switch', '-q', 'epic/EPIC-1-x')
    git(directory, 'merge', '-q', '--no-ff', '-m', '[FEAT-2] Enfant (#12)', 'feat/FEAT-2-x')
    assert.deepEqual(measuresOf(directory, base).merges.map((merge) => merge.subject), ['[FEAT-2] Enfant (#12)'])
  })

  it('base sans ancêtre commun avec HEAD : refusée, code 1, par le message de merge-base-missing qui nomme la base, pas par l’échec brut de git [TEC-96 AC-4]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '--orphan', 'other')
    commitFiles(directory, { 'src/other.mjs': lines(1) }, 'feat: unrelated')
    const base = headOf(directory)
    git(directory, 'switch', '-q', 'main')
    const run = atelierRun(directory, 'review-measures', '--json', '--base', base)
    assert.equal(run.status, 1)
    assert.ok(run.output.includes(base), run.output)
    assert.match(run.output, /aucun ancêtre commun/)
    assert.doesNotMatch(run.output, /fatal:|Command failed|\n\s+at /)
  })
})
