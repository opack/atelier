import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { pathToFileURL } from 'node:url'
import { loadConfig } from '../lib/cli/common.mjs'
import { contentDeliveries, mergeCommits } from '../lib/cli/merge-commit.mjs'
import { commit, git, makeRepository, temporaryDirectory, writeWorkItem } from './helpers.mjs'

// Merge commit of a work item (first commit of the reference branch, following the first parent,
// where the work item, found by its identifier, is `done`) and comparison of a branch's content with
// it (each file the branch changes since its common base with the reference has the blob of the
// merge commit, a deleted file is absent from it). Commits are given abbreviated, as `git rev-parse
// --short` gives them.
//
// mergeCommits(projectRoot, config, reference, ids) → Map id → commit, null when not found.
// contentDeliveries(projectRoot, reference, [{ name, commit }]) → Map name → { commit, base,
// differingFiles } (the `delivery` that judgeBranch reads; base null when not found).

const short = (directory, revision) => git(directory, 'rev-parse', '--short', revision).trim()

// `files`: path → content, null to delete the file.
function writeFiles(directory, files) {
  for (const [path, content] of Object.entries(files)) {
    if (content === null) {
      rmSync(join(directory, path))
    } else {
      mkdirSync(dirname(join(directory, path)), { recursive: true })
      writeFileSync(join(directory, path), content)
    }
  }
}

function commitAll(directory, subject, files = {}) {
  writeFiles(directory, files)
  git(directory, 'add', '-A')
  commit(directory, subject)
}

const BASE_FILES = { 'src/a.txt': 'a0\n', 'src/b.txt': 'b0\n', 'src/d.txt': 'd0\n' }
// Modification, deletion and addition, so that a delivered branch covers the three.
const CODE = { 'src/a.txt': 'a1\n', 'src/d.txt': null, 'src/e.txt': 'e1\n' }

// main with the base files; branch `feat/<id>-x` from it: code commit (signed), then the closure
// (done) as its last commit. main then gets a commit of its own, so that a rebase rewrites commits.
function repositoryWithBranch({ id = 'FEAT-1', code = CODE } = {}) {
  const directory = makeRepository('main')
  commitAll(directory, 'chore: base', BASE_FILES)
  const branch = addBranch(directory, { id, code })
  commitAll(directory, 'chore: autre chose', { 'src/other.txt': 'o1\n' })
  return { directory, branch }
}

function addBranch(directory, { id, code }) {
  const branch = `feat/${id}-x`
  git(directory, 'switch', '-q', '-c', branch, 'main')
  writeWorkItem(directory, { id, status: 'signed' })
  commitAll(directory, `feat: [${id}] code`, code)
  writeWorkItem(directory, { id, status: 'done' })
  commitAll(directory, `docs(work-items): [${id}] close`)
  git(directory, 'switch', '-q', 'main')
  return branch
}

// Merges `branch` into main as GitHub does: squash, merge commit, or rebase (commits replayed on
// main). Returns the commit where the work item becomes done on main.
function mergeInto(directory, branch, style) {
  if (style === 'squash') {
    git(directory, 'merge', '--squash', '-q', branch)
    commit(directory, `feat: squash ${branch}`)
  } else if (style === 'merge') {
    git(directory, 'merge', '--no-ff', '-q', '-m', `Merge ${branch}`, branch)
  } else {
    for (const replayed of git(directory, 'rev-list', '--reverse', `main..${branch}`).trim().split('\n')) {
      git(directory, 'cherry-pick', replayed)
    }
  }
  return short(directory, 'HEAD')
}

// A commit on `branch` after its merge.
function commitOnBranch(directory, branch, files, move = null) {
  git(directory, 'switch', '-q', branch)
  if (move) git(directory, 'mv', ...move)
  commitAll(directory, 'feat: après la fusion', files)
  git(directory, 'switch', '-q', 'main')
}

const mergeCommitOf = (directory, id, reference = 'main') => mergeCommits(directory, loadConfig(directory), reference, [id]).get(id)
const deliveryOf = (directory, branch, mergeCommit, reference = 'main') =>
  contentDeliveries(directory, reference, [{ name: branch, commit: mergeCommit }]).get(branch)

describe('merge commit of a work item', () => {
  for (const style of ['squash', 'merge', 'rebase']) {
    it(`fusion par ${style} : le commit où le chantier devient done sur la branche de référence, en suivant le premier parent [FEAT-100 AC-2]`, () => {
      const { directory, branch } = repositoryWithBranch()
      const merged = mergeInto(directory, branch, style)
      commitAll(directory, 'chore: ensuite', { 'src/later.txt': 'l\n' })
      assert.equal(mergeCommitOf(directory, 'FEAT-1'), merged)
    })
  }

  it('plusieurs chantiers en un appel : chacun son commit, null pour un chantier signé ou absent de la branche de référence [FEAT-100 AC-2]', () => {
    const { directory, branch } = repositoryWithBranch()
    const first = mergeInto(directory, branch, 'squash')
    const second = mergeInto(directory, addBranch(directory, { id: 'FIX-2', code: { 'src/f.txt': 'f\n' } }), 'merge')
    writeWorkItem(directory, { id: 'TEC-3', status: 'signed' })
    commitAll(directory, 'docs(work-items): [TEC-3] spec')
    const found = mergeCommits(directory, loadConfig(directory), 'main', ['FEAT-1', 'FIX-2', 'TEC-3', 'FEAT-9'])
    assert.deepEqual([...found.entries()].sort(), [['FEAT-1', first], ['FEAT-9', null], ['FIX-2', second], ['TEC-3', null]])
  })

  it('dossier du chantier renommé après la fusion : le commit de fusion est trouvé par l’identifiant [FEAT-100 AC-17]', () => {
    const { directory, branch } = repositoryWithBranch()
    const merged = mergeInto(directory, branch, 'squash')
    git(directory, 'mv', 'docs/work-items/FEAT-1-x', 'docs/work-items/FEAT-1-renomme')
    commitAll(directory, 'docs(work-items): [FEAT-1] rename')
    assert.equal(mergeCommitOf(directory, 'FEAT-1'), merged)
  })
})

// Shallow clone of a repository whose main is: base, branch point, other commit, squash of FEAT-1,
// one more commit. With `depth` 3 the squash is inside the history; with 2 it is its boundary, whose
// parent is unknown: nothing proves that the work item was not already done before.
function shallowClone(depth) {
  const { directory: origin, branch } = repositoryWithBranch()
  const merged = mergeInto(origin, branch, 'squash')
  commitAll(origin, 'chore: ensuite', { 'src/later.txt': 'l\n' })
  const clone = join(temporaryDirectory('atelier-shallow-'), 'clone')
  git(origin, 'clone', '-q', '--depth', String(depth), '--no-single-branch', pathToFileURL(origin).href, clone)
  git(clone, 'branch', '-q', branch, `origin/${branch}`)
  return { clone, branch, merged }
}

describe('merge commit in a shallow history', () => {
  it('commit de fusion dans l’historique superficiel, sous sa limite : trouvé [FEAT-100 AC-17]', () => {
    const { clone, merged } = shallowClone(3)
    assert.equal(mergeCommitOf(clone, 'FEAT-1'), merged)
  })

  it('commit de fusion à la limite de l’historique superficiel : introuvable (null), sans erreur [FEAT-100 AC-17]', () => {
    const { clone } = shallowClone(2)
    assert.equal(mergeCommitOf(clone, 'FEAT-1'), null)
  })

  it('base commune hors de l’historique superficiel : base null, sans erreur [FEAT-100 AC-17]', () => {
    const { clone, branch, merged } = shallowClone(3)
    const delivery = deliveryOf(clone, branch, merged)
    assert.equal(delivery.commit, merged)
    assert.equal(delivery.base, null)
  })

  it('commit de fusion introuvable : la livraison le dit (commit null), sans erreur [FEAT-100 AC-17]', () => {
    const { clone, branch } = shallowClone(2)
    assert.equal(deliveryOf(clone, branch, null).commit, null)
  })
})

describe('content of a branch compared with the merge commit', () => {
  for (const style of ['squash', 'merge', 'rebase']) {
    it(`fusion par ${style}, modification, suppression et ajout livrés : aucun fichier différent, base commune trouvée [FEAT-100 AC-2]`, () => {
      const { directory, branch } = repositoryWithBranch()
      const merged = mergeInto(directory, branch, style)
      const delivery = deliveryOf(directory, branch, merged)
      assert.equal(delivery.commit, merged)
      assert.ok(delivery.base)
      assert.deepEqual(delivery.differingFiles, [])
    })
  }

  it('fichier modifié de nouveau sur la branche de référence après la fusion : comparé au commit de fusion, pas à sa pointe [FEAT-100 AC-2]', () => {
    const { directory, branch } = repositoryWithBranch()
    const merged = mergeInto(directory, branch, 'squash')
    commitAll(directory, 'feat: autre chantier', { 'src/a.txt': 'a9\n', 'src/e.txt': null, 'src/d.txt': 'd9\n' })
    assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, [])
  })

  const afterMerge = [
    ['modifie un fichier', { 'src/a.txt': 'a2\n' }, null, ['src/a.txt']],
    ['ajoute un fichier', { 'src/new.txt': 'n\n' }, null, ['src/new.txt']],
    ['supprime un fichier', { 'src/b.txt': null }, null, ['src/b.txt']],
    ['renomme un fichier (les deux chemins)', {}, ['src/a.txt', 'src/c.txt'], ['src/a.txt', 'src/c.txt']],
  ]
  for (const [change, files, move, expected] of afterMerge) {
    it(`commit postérieur à la fusion qui ${change} : fichiers nommés, triés [FEAT-100 AC-3]`, () => {
      const { directory, branch } = repositoryWithBranch()
      const merged = mergeInto(directory, branch, 'squash')
      commitOnBranch(directory, branch, files, move)
      assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, expected)
    })
  }

  it('nom de fichier accentué : livré, rien de différent ; modifié après la fusion, nommé tel quel [FEAT-100 AC-2, AC-3]', () => {
    const { directory, branch } = repositoryWithBranch({ code: { 'src/café.txt': 'c1\n' } })
    const merged = mergeInto(directory, branch, 'squash')
    assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, [])
    commitOnBranch(directory, branch, { 'src/café.txt': 'c2\n' })
    assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, ['src/café.txt'])
  })

  it('plusieurs branches en un appel : chacune sa livraison [FEAT-100 AC-2, AC-3]', () => {
    const { directory, branch } = repositoryWithBranch()
    const other = addBranch(directory, { id: 'FIX-2', code: { 'src/f.txt': 'f\n' } })
    const first = mergeInto(directory, branch, 'squash')
    const second = mergeInto(directory, other, 'squash')
    commitOnBranch(directory, other, { 'src/f.txt': 'f2\n' })
    const deliveries = contentDeliveries(directory, 'main', [{ name: branch, commit: first }, { name: other, commit: second }])
    assert.deepEqual(deliveries.get(branch).differingFiles, [])
    assert.equal(deliveries.get(other).commit, second)
    assert.deepEqual(deliveries.get(other).differingFiles, ['src/f.txt'])
  })
})

describe('content of a branch that goes back after the merge', () => {
  const goingBack = [
    ['supprime de nouveau un fichier que la branche avait ajouté', { 'src/e.txt': null }, ['src/e.txt']],
    ['rétablit un fichier dans son état d’avant la branche', { 'src/a.txt': 'a0\n' }, ['src/a.txt']],
  ]
  for (const [change, files, expected] of goingBack) {
    it(`commit postérieur à la fusion qui ${change} : absent du diff net, mais nommé [FEAT-100 AC-3]`, () => {
      const { directory, branch } = repositoryWithBranch()
      const merged = mergeInto(directory, branch, 'squash')
      commitOnBranch(directory, branch, files)
      assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, expected)
    })
  }

  it('étiquette du même nom que la branche, sur un commit plus ancien : c’est la branche qui est comparée [FEAT-100 AC-3]', () => {
    const { directory, branch } = repositoryWithBranch()
    const merged = mergeInto(directory, branch, 'squash')
    git(directory, 'tag', branch, branch)
    commitOnBranch(directory, branch, { 'src/a.txt': 'a2\n' })
    assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, ['src/a.txt'])
  })
})

describe('content of a branch synchronized with the reference', () => {
  it('branche qui a fusionné la branche de référence, retouchée ensuite par celle-ci avant le squash : aucun fichier différent [FEAT-100 AC-2]', () => {
    const directory = makeRepository('main')
    commitAll(directory, 'chore: base', BASE_FILES)
    const branch = 'feat/FEAT-1-x'
    git(directory, 'switch', '-q', '-c', branch, 'main')
    writeWorkItem(directory, { id: 'FEAT-1', status: 'signed' })
    commitAll(directory, 'feat: [FEAT-1] code', CODE)
    git(directory, 'switch', '-q', 'main')
    commitAll(directory, 'chore: autre chantier', { 'src/b.txt': 'b2\n' })
    git(directory, 'switch', '-q', branch)
    git(directory, 'merge', '--no-ff', '-q', '-m', 'Merge main', 'main')
    writeWorkItem(directory, { id: 'FEAT-1', status: 'done' })
    commitAll(directory, 'docs(work-items): [FEAT-1] close')
    git(directory, 'switch', '-q', 'main')
    commitAll(directory, 'chore: encore un autre chantier', { 'src/b.txt': 'b3\n' })
    const merged = mergeInto(directory, branch, 'squash')
    assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, [])
  })
})

describe('content of a branch whose own merge commit changes files', () => {
  it('commit de fusion de la branche de référence dans la branche, après la fusion, qui modifie un fichier touché par aucun autre commit de la branche : nommé [FEAT-100 AC-3]', () => {
    const { directory, branch } = repositoryWithBranch()
    const merged = mergeInto(directory, branch, 'squash')
    git(directory, 'switch', '-q', branch)
    git(directory, 'merge', '--no-ff', '--no-commit', '-q', 'main')
    commitAll(directory, 'Merge main', { 'src/b.txt': 'b2\n' })
    git(directory, 'switch', '-q', 'main')
    assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, ['src/b.txt'])
  })
})

// Commit on `branch` whose tree is the tip's tree plus root entries `[{ mode, type, id, name }]`,
// written with plumbing only: names that no file system of the CI accepts never reach the disk.
function commitTreeEntries(directory, branch, entries) {
  const tip = git(directory, 'rev-parse', `refs/heads/${branch}`).trim()
  const listed = git(directory, 'ls-tree', '-z', tip).split('\0').filter(Boolean)
  const added = entries.map(({ mode, type, id, name }) => `${mode} ${type} ${id}\t${name}`)
  const tree = execFileSync('git', ['mktree', '-z'], { cwd: directory, encoding: 'utf8', input: `${[...listed, ...added].join('\0')}\0` }).trim()
  const next = git(directory, 'commit-tree', tree, '-p', tip, '-m', 'feat: après la fusion').trim()
  git(directory, 'update-ref', `refs/heads/${branch}`, next)
}

describe('content of a branch with paths that cat-file cannot read', () => {
  const unreadable = [
    ['un chemin qui contient un saut de ligne', 'new\nline.txt'],
    ['un chemin qui finit par un retour chariot', 'cr.txt\r'],
  ]
  for (const [change, name] of unreadable) {
    it(`commit postérieur à la fusion qui ajoute ${change} : nommé, jamais jugé identique [FEAT-100 AC-3]`, () => {
      const { directory, branch } = repositoryWithBranch()
      const merged = mergeInto(directory, branch, 'squash')
      const blob = execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: directory, encoding: 'utf8', input: 'x\n' }).trim()
      commitTreeEntries(directory, branch, [{ mode: '100644', type: 'blob', id: blob, name }])
      assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, [name])
    })
  }

  // The commit of a submodule lives in its own repository, never in this one.
  it('commit postérieur à la fusion qui ajoute un sous-module : nommé, jamais jugé identique [FEAT-100 AC-3]', () => {
    const { directory, branch } = repositoryWithBranch()
    const merged = mergeInto(directory, branch, 'squash')
    commitTreeEntries(directory, branch, [{ mode: '160000', type: 'commit', id: '1'.repeat(40), name: 'sub' }])
    assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, ['sub'])
  })
})

// Commit on `branch` whose tree is the tip's tree without the root entries `removed` and with the raw
// root entries `added` (Buffers `<mode> <type> <id>\t<name>`, a name in any bytes): plumbing only.
function commitRawTree(directory, branch, { removed = [], added = [] }) {
  const tip = git(directory, 'rev-parse', `refs/heads/${branch}`).trim()
  const kept = execFileSync('git', ['ls-tree', '-z', tip], { cwd: directory }).toString('latin1').split('\0').filter(Boolean)
    .filter((entry) => !removed.includes(entry.split('\t')[1])).map((entry) => Buffer.from(entry, 'latin1'))
  const input = Buffer.concat([...kept, ...added].flatMap((entry) => [entry, Buffer.from([0])]))
  const tree = execFileSync('git', ['mktree', '-z'], { cwd: directory, input }).toString().trim()
  const next = git(directory, 'commit-tree', tree, '-p', tip, '-m', 'feat: après la fusion').trim()
  git(directory, 'update-ref', `refs/heads/${branch}`, next)
}

describe('content of a branch with paths that cat-file cannot read, after the overfit check', () => {
  it('commit postérieur à la fusion qui supprime un sous-module présent avant la branche : nommé, jamais jugé identique [FEAT-100 AC-3]', () => {
    const directory = makeRepository('main')
    commitAll(directory, 'chore: base', BASE_FILES)
    commitRawTree(directory, 'main', { added: [Buffer.from(`160000 commit ${'1'.repeat(40)}\tsub`)] })
    git(directory, 'reset', '-q', '--hard', 'main')
    const branch = addBranch(directory, { id: 'FEAT-1', code: CODE })
    const merged = mergeInto(directory, branch, 'squash')
    commitRawTree(directory, branch, { removed: ['sub'] })
    assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, ['sub'])
  })

  it('commit postérieur à la fusion qui ajoute un fichier au nom hors UTF-8 : nommé, jamais jugé identique [FEAT-100 AC-3]', () => {
    const { directory, branch } = repositoryWithBranch()
    const merged = mergeInto(directory, branch, 'squash')
    const blob = execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: directory, encoding: 'utf8', input: 'x\n' }).trim()
    commitRawTree(directory, branch, { added: [Buffer.concat([Buffer.from(`100644 blob ${blob}\tcaf`), Buffer.from([0xe9])])] })
    const { differingFiles } = deliveryOf(directory, branch, merged)
    assert.equal(differingFiles.length, 1)
    assert.match(differingFiles[0], /^caf/)
  })
})

describe('content of a branch with paths that the parsing of the history could cut', () => {
  const cut = [
    ['commence par un saut de ligne', '\nnew.txt'],
    ['contient l’octet 0x01', 'a\x01b.txt'],
  ]
  for (const [change, name] of cut) {
    it(`commit postérieur à la fusion qui ajoute un fichier dont le nom ${change} : nommé tel quel, jamais jugé identique [FEAT-100 AC-3]`, () => {
      const { directory, branch } = repositoryWithBranch()
      const merged = mergeInto(directory, branch, 'squash')
      const blob = execFileSync('git', ['hash-object', '-w', '--stdin'], { cwd: directory, encoding: 'utf8', input: 'x\n' }).trim()
      commitRawTree(directory, branch, { added: [Buffer.from(`100644 blob ${blob}\t${name}`)] })
      assert.deepEqual(deliveryOf(directory, branch, merged).differingFiles, [name])
    })
  }
})
