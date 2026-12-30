import assert from 'node:assert/strict'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { pathToFileURL } from 'node:url'
import * as deliveryReads from '../lib/cli/delivery.mjs'
import * as delivery from '../lib/delivery.mjs'
import { commitFiles, git, headOf, makeWorkItemsRepository, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { clientRepository, clientWithDecoys, companionRepository, configDirectory, inClient, reachHttpsLocally, writeRegistry } from './helpers-companion.mjs'
import { overviewOf } from './helpers-overview.mjs'
import { embeddedModel } from './helpers-overview-page.mjs'

// The proof by git that the reviewed code of a done work item is in the reference branch of the client
// (ADR 0078), sought by `atelier overview` in a companion: merging the reviewed commit would change nothing
// there, now or in a past state that this commit does not already hold.

const CLIENT = 'github.com/client/app'
const UNKNOWN_COMMIT = '0123456789abcdef0123456789abcdef01234567'

// The text of a file of nine lines, `changes` giving the ones to replace ({ number: text }).
const nineLines = (changes = {}) => Array.from({ length: 9 }, (_, index) => `${changes[index + 1] ?? `ligne ${index + 1}`}\n`).join('')

// Moves the reference branch of the project, as its clone knows it, to its local `main`.
const publishMain = (project) => git(project, 'update-ref', 'refs/remotes/origin/main', 'main')

// One commit per entry of `commits` ({ path: content }) on `branch`, created from `main` unless it exists;
// `main` is left checked out. Returns the last commit, the one a review would record.
function develop(project, branch, ...commits) {
  const known = git(project, 'branch', '--list', branch).trim() !== ''
  git(project, 'switch', '-q', ...(known ? [branch] : ['-c', branch, 'main']))
  commits.forEach((files, index) => commitFiles(project, files, `feat: ${branch} ${index + 1}`))
  const reviewed = headOf(project)
  git(project, 'switch', '-q', 'main')
  return reviewed
}

function squashMerge(project, branch) {
  git(project, 'merge', '-q', '--squash', branch)
  commitFiles(project, {}, `feat: ${branch} (squash)`)
}

// The companion of `project`, holding `workItems` (specs, `reviewed_commit` and the like in `relations`),
// and `run`, the CLI in the project.
function followed(project, workItems) {
  const configDir = configDirectory()
  const companion = companionRepository([], { branchFormat: null })
  workItems.forEach((workItem) => writeWorkItem(companion, workItem))
  commitFiles(companion, {}, 'docs(work-items): [FEAT-1] work items')
  writeRegistry(configDir, { [CLIENT]: companion })
  return { project, companion, run: (...cliArguments) => inClient(project, configDir, ...cliArguments) }
}

const reviewedAt = (id, commit) => ({ id, status: 'done', relations: { reviewed_commit: commit } })

// The same work item as `deliveryProofs` takes it: its identifier and the header of its spec.
const versionOf = (id, commit) => ({ id, data: { id, type: 'FEAT', status: 'done', reviewed_commit: commit } })

// The [state, delivery] of the work item `id` of `model`.
function deliveryIn(model, id) {
  const workItem = model.workItems.find((candidate) => candidate.id === id)
  assert.ok(workItem, `${id} absent du modèle`)
  return [workItem.state, workItem.delivery]
}

const PROVEN = ['delivered', { code: 'proven' }]
const NOT_PROVEN = ['done', { code: 'not-proven' }]
const unverifiable = (cause) => ['done', { code: 'unverifiable', cause }]

// The lines of the error output that say a delivery could not be verified.
const unverifiableLines = ({ stderr }) => stderr.split(/\r?\n/).filter((line) => /non vérifiable/.test(line))

// What seeking a proof must leave untouched in a repository: branches and other refs, index, files.
const stateOf = (directory) => ({
  head: git(directory, 'symbolic-ref', 'HEAD'),
  refs: git(directory, 'for-each-ref'),
  index: git(directory, 'ls-files', '--stage'),
  status: git(directory, 'status', '--porcelain', '--untracked-files=all'),
})

// Every way for the code of a work item to be, or not, in the reference branch, in one repository: git is
// slow to start on the Windows runner. Each work item has its own files, `main` moving on after its start.
function mergesWorld() {
  const project = clientWithDecoys()
  commitFiles(project, { 'src/shared.js': nineLines(), 'src/kept.js': nineLines(), 'src/undone.js': nineLines() }, 'chore: sources')
  commitFiles(project, { 'src/old-name.js': nineLines() }, 'chore: old name')

  const merged = develop(project, 'merged', { 'src/merged.js': 'fusion\n' })
  // A name that git quotes in its lists unless told otherwise.
  const squashed = develop(project, 'squashed', { 'src/réglage d’été.js': 'un\n' }, { 'src/squashed.js': 'deux\n' })
  const rebased = develop(project, 'rebased', { 'src/rebased-1.js': 'un\n' }, { 'src/rebased-2.js': 'deux\n' })
  const waiting = develop(project, 'waiting', { 'src/waiting.js': 'pas fusionné\n' })
  const partial = develop(project, 'partial', { 'src/partial-1.js': 'fusionné\n' }, { 'src/partial-2.js': 'pas fusionné\n' })
  const firstOfTwo = develop(project, 'two-in-a-row', { 'src/shared.js': nineLines({ 2: 'premier chantier' }) })
  const retouched = develop(project, 'retouched', { 'src/kept.js': nineLines({ 2: 'chantier' }) })
  const undone = develop(project, 'undone', { 'src/undone.js': nineLines({ 2: 'chantier' }) })
  // Every state to try holds the merge of `two-in-a-row`, which changes the same line.
  const conflicting = develop(project, 'conflicting', { 'src/shared.js': nineLines({ 2: 'autre chantier' }) })
  const renamed = develop(project, 'renamed', { 'src/old-name.js': nineLines({ 2: 'chantier' }) })

  // The client changes another line first: the first state that touches the file does not hold the code yet.
  commitFiles(project, { 'src/kept.js': nineLines({ 8: 'client' }) }, 'fix: client')
  git(project, 'merge', '-q', '--no-ff', '--no-edit', 'merged')
  squashMerge(project, 'squashed')
  git(project, 'cherry-pick', 'main..rebased')
  git(project, 'cherry-pick', 'partial~1')
  squashMerge(project, 'two-in-a-row')
  squashMerge(project, 'retouched')
  commitFiles(project, { 'src/kept.js': nineLines({ 2: 'retouche du client', 8: 'client' }) }, 'fix: retouch')
  squashMerge(project, 'undone')
  git(project, 'revert', '--no-edit', 'HEAD')
  // The merge follows the client's renaming: it touches the file under its new name only.
  git(project, 'mv', 'src/old-name.js', 'src/new-name.js')
  commitFiles(project, {}, 'refactor: rename')
  squashMerge(project, 'renamed')

  // After the merge of the first work item, the second one goes on, on the same branch and the same file.
  const secondOfTwo = develop(project, 'two-in-a-row', { 'src/shared.js': nineLines({ 2: 'premier chantier', 6: 'second chantier' }) })
  const redone = develop(project, 'redone', { 'src/undone.js': nineLines({ 2: 'chantier' }) })
  commitFiles(project, { 'src/later.js': 'suite\n' }, 'feat: later')
  publishMain(project)
  // Updated from the reference branch after its merge: it holds every state of that branch, the present one included.
  const updated = git(project, 'commit-tree', 'main^{tree}', '-p', 'squashed', '-p', 'main', '-m', 'update').trim()
  // Merged by the user in the local `main` only: the reference branch is the one of the remote.
  squashMerge(project, 'waiting')

  // Code without any commit in common with the reference branch.
  git(project, 'switch', '-q', '--orphan', 'unrelated')
  commitFiles(project, { 'src/unrelated.js': 'autre histoire\n' }, 'feat: unrelated')
  const unrelated = headOf(project)
  git(project, 'switch', '-q', 'main')

  // Work in progress of the user, staged and not staged.
  writeFileSync(join(project, 'staged.js'), 'indexé\n')
  git(project, 'add', 'staged.js')
  writeFileSync(join(project, 'README.md'), '# Client modifié\n')

  const world = followed(project, [
    reviewedAt('FEAT-1', merged), reviewedAt('FEAT-2', squashed), reviewedAt('FEAT-3', rebased), reviewedAt('FEAT-4', waiting),
    reviewedAt('FEAT-5', partial), reviewedAt('FEAT-6', firstOfTwo), reviewedAt('FEAT-7', secondOfTwo),
    reviewedAt('FEAT-8', retouched), reviewedAt('FEAT-10', undone), reviewedAt('FEAT-11', redone),
    reviewedAt('FEAT-13', unrelated), reviewedAt('FEAT-14', conflicting), reviewedAt('FEAT-15', renamed), reviewedAt('FEAT-16', updated),
    // No proof to seek: their unknown commit would be reported if one was sought.
    { id: 'FEAT-20', status: 'signed', relations: { reviewed_commit: UNKNOWN_COMMIT } },
    { id: 'FEAT-21', status: 'abandoned', relations: { reviewed_commit: UNKNOWN_COMMIT } },
    { id: 'FEAT-22', status: 'done', relations: { reviewed_commit: UNKNOWN_COMMIT, delivered_at: '2026-12-20' } },
    { id: 'SPIKE-23', status: 'done', relations: { reviewed_commit: UNKNOWN_COMMIT } },
    { id: 'EPIC-24', status: 'done', relations: { reviewed_commit: UNKNOWN_COMMIT } },
    { id: 'EPIC-25', status: 'done', relations: { integration_branch: 'yes', reviewed_commit: waiting } },
  ])
  return { ...world, commits: { merged, waiting } }
}

let mergesWorldBuilt = null
const mergesWorldOnce = () => (mergesWorldBuilt ??= mergesWorld())

describe('delivery proven by git in a companion', () => {
  // Read once, at the first test that needs it, with the state of both repositories around the run.
  let read = null
  function overview() {
    if (!read) {
      const { project, companion, run } = mergesWorldOnce()
      const states = () => ({ project: stateOf(project), companion: stateOf(companion) })
      const before = states()
      const result = run('overview', '--json')
      assert.equal(result.status, 0, result.output)
      read = { result, model: JSON.parse(result.stdout), before, after: states() }
    }
    return read
  }
  const assertDeliveries = (expected) => {
    const { model } = overview()
    assert.deepEqual(Object.fromEntries(Object.keys(expected).map((id) => [id, deliveryIn(model, id)])), expected)
  }

  it('code revu entré par un commit de fusion, un squash ou un rebase : livraison prouvée ; code absent, en conflit, sans histoire commune ou fusionné en local seulement : non prouvée [FEAT-146 AC-2]', () => {
    assertDeliveries({ 'FEAT-1': PROVEN, 'FEAT-2': PROVEN, 'FEAT-3': PROVEN, 'FEAT-4': NOT_PROVEN, 'FEAT-13': NOT_PROVEN, 'FEAT-14': NOT_PROVEN })
  })

  it('fichier renommé par le client avant la fusion du code revu : livraison prouvée [FEAT-146 AC-2]', () => {
    assertDeliveries({ 'FEAT-15': PROVEN })
  })

  it('branche remise à jour depuis la branche de référence après la fusion de son code : livraison prouvée [FEAT-146 AC-2]', () => {
    assertDeliveries({ 'FEAT-16': PROVEN })
  })

  it('chercher la preuve ne change ni référence, ni index, ni fichier du projet ou du compagnon [FEAT-146 AC-2]', () => {
    const { before, after } = overview()
    // Holds only once a proof has been sought.
    assertDeliveries({ 'FEAT-2': PROVEN })
    assert.deepEqual(after, before)
  })

  it('code revu fusionné en partie : non prouvé ; de deux chantiers sur la même branche fusionnée entre les deux, seul le premier est livré [FEAT-146 AC-13]', () => {
    assertDeliveries({ 'FEAT-5': NOT_PROVEN, 'FEAT-6': PROVEN, 'FEAT-7': NOT_PROVEN })
  })

  it('code fusionné puis retouché sur les mêmes lignes, ou annulé : livré ; code annulé puis refait à l’identique, pas encore fusionné : non prouvé [FEAT-146 AC-15]', () => {
    assertDeliveries({ 'FEAT-8': PROVEN, 'FEAT-10': PROVEN, 'FEAT-11': NOT_PROVEN })
  })

  it('la preuve n’est cherchée que pour un chantier clos, pas enregistré et qui a du code à livrer [FEAT-146 AC-4]', () => {
    const { model } = overview()
    assert.deepEqual(['FEAT-4', 'FEAT-20', 'FEAT-21', 'FEAT-22', 'SPIKE-23', 'EPIC-24', 'EPIC-25'].map((id) => deliveryIn(model, id)[1]), [
      { code: 'not-proven' },
      null,
      null,
      { code: 'recorded', at: '2026-12-20' },
      { code: 'nothing-to-deliver' },
      { code: 'nothing-to-deliver' },
      { code: 'not-proven' },
    ])
    assert.deepEqual(unverifiableLines(overview().result), [])
  })
})

describe('delivery in a project without a companion', () => {
  it('la preuve n’est jamais cherchée [FEAT-146 AC-4]', () => {
    const { model, result } = overviewOf(makeWorkItemsRepository({ main: [reviewedAt('FEAT-1', UNKNOWN_COMMIT)] }))
    assert.deepEqual(deliveryIn(model, 'FEAT-1'), ['delivered', null])
    assert.deepEqual(unverifiableLines(result), [])
  })
})

describe('delivery that git cannot verify', () => {
  // The model of the page written by `atelier overview --html` (exit code 0 checked), and the run.
  function pageOf({ project, run }) {
    const result = run('overview', '--html')
    assert.equal(result.status, 0, result.output)
    return { result, model: JSON.parse(embeddedModel(readFileSync(join(project, '.atelier', 'overview.html'), 'utf8'))) }
  }

  // Checks that the page is written with the work items `ids` closed for `cause`, said once in `words`.
  function assertUnverifiable(world, ids, { cause, words }) {
    const { model, result } = pageOf(world)
    for (const id of ids) {
      assert.deepEqual(deliveryIn(model, id), unverifiable(cause), id)
    }
    const said = unverifiableLines(result)
    assert.equal(said.length, 1, result.stderr)
    assert.match(said[0], words)
    return model
  }

  it('commit revu introuvable, absent de la spec ou qui n’est pas un hash complet : cause dite une fois, les autres chantiers restent prouvés [FEAT-146 AC-3]', () => {
    const project = clientWithDecoys()
    const world = followed(project, [
      reviewedAt('FEAT-1', UNKNOWN_COMMIT),
      { id: 'FEAT-2', status: 'done' },
      // A name git would resolve to a commit of the reference branch.
      reviewedAt('FEAT-3', 'origin/main'),
      reviewedAt('FEAT-4', headOf(project)),
      reviewedAt('FEAT-5', headOf(project).slice(0, 10)),
    ])
    const model = assertUnverifiable(world, ['FEAT-1', 'FEAT-2', 'FEAT-3', 'FEAT-5'], { cause: 'commit-not-found', words: /introuvable/ })
    assert.deepEqual(deliveryIn(model, 'FEAT-4'), PROVEN)
  })

  it('branche de référence du projet inconnue : cause dite une fois pour tous les chantiers [FEAT-146 AC-3]', () => {
    const project = clientRepository({ origin: `https://${CLIENT}.git` })
    reachHttpsLocally(project)
    const world = followed(project, [reviewedAt('FEAT-1', headOf(project)), reviewedAt('FEAT-2', headOf(project))])
    assertUnverifiable(world, ['FEAT-1', 'FEAT-2'], { cause: 'no-reference-branch', words: /branche de référence/ })
  })

  it('clone superficiel où manque le départ de deux chantiers : cause dite une fois, un code déjà dans la branche de référence reste prouvé [FEAT-146 AC-3]', () => {
    const complete = clientRepository()
    const first = develop(complete, 'first', { 'src/first.js': 'un\n' })
    const second = develop(complete, 'second', { 'src/second.js': 'deux\n' })
    commitFiles(complete, { 'src/later.js': 'suite\n' }, 'feat: later')
    const project = join(temporaryDirectory('atelier-shallow-'), 'app')
    git(complete, 'clone', '-q', '--depth', '1', '--no-single-branch', pathToFileURL(complete).href, project)
    git(project, 'remote', 'set-url', 'origin', `https://${CLIENT}.git`)
    reachHttpsLocally(project)
    const world = followed(project, [reviewedAt('FEAT-1', first), reviewedAt('FEAT-2', second), reviewedAt('FEAT-3', headOf(complete))])
    const model = assertUnverifiable(world, ['FEAT-1', 'FEAT-2'], { cause: 'incomplete-history', words: /historique incomplet/ })
    assert.deepEqual(deliveryIn(model, 'FEAT-3'), PROVEN)
  })

  it('état de la branche de référence sans histoire commune avec un commit revu : chaque chantier garde sa propre réponse [FEAT-146 AC-3]', () => {
    const project = clientRepository()
    commitFiles(project, { 'src/page.js': nineLines() }, 'feat: page')
    const delivered = develop(project, 'delivered', { 'src/page.js': nineLines({ 2: 'livré' }) })
    const waiting = develop(project, 'waiting', { 'src/page.js': nineLines({ 8: 'en attente' }) })
    const elsewhere = develop(project, 'elsewhere', { 'src/elsewhere.js': 'ailleurs\n' })

    // The reference branch goes on from another history, which has the same file and takes in the one of the project.
    git(project, 'switch', '-q', '--orphan', 'imported')
    commitFiles(project, { 'src/page.js': nineLines() }, 'feat: imported page')
    git(project, 'merge', '-q', '--no-edit', '--allow-unrelated-histories', 'main')
    git(project, 'branch', '-q', '-M', 'main')
    squashMerge(project, 'delivered')
    squashMerge(project, 'elsewhere')

    const versions = [versionOf('FEAT-1', delivered), versionOf('FEAT-2', waiting), versionOf('FEAT-3', elsewhere)]
    assert.deepEqual(deliveryReads.deliveryProofs(project, versions, { referenceRef: 'refs/heads/main' }), new Map([
      ['FEAT-1', { code: 'proven' }],
      ['FEAT-2', { code: 'not-proven' }],
      ['FEAT-3', { code: 'proven' }],
    ]))
  })

  it('délai dépassé dès le départ ou au premier appel à git : chaque chantier est non vérifiable, sans erreur [FEAT-146 AC-3]', () => {
    const { project, commits } = mergesWorldOnce()
    const versions = [versionOf('FEAT-1', commits.merged), versionOf('FEAT-4', commits.waiting)]
    const proofsWithin = (limit) => deliveryReads.deliveryProofs(project, versions, { referenceRef: 'refs/remotes/origin/main', ...limit })

    // Within the usual limit, git answers for the same work items.
    assert.deepEqual(proofsWithin({}), new Map([['FEAT-1', { code: 'proven' }], ['FEAT-4', { code: 'not-proven' }]]))
    const late = { code: 'unverifiable', cause: 'timeout' }
    for (const limitMs of [0, 1]) {
      assert.deepEqual(proofsWithin({ limitMs }), new Map([['FEAT-1', late], ['FEAT-4', late]]), `${limitMs} ms`)
    }
  })

  it('réponse de git coupée par le délai : les simulations rendues comptent, le reste est non vérifiable [FEAT-146 AC-3]', () => {
    const state = 'a'.repeat(40)
    const other = 'b'.repeat(40)
    // The answers of `git merge-tree --stdin --no-messages`: fields ended by a NUL, the last one empty.
    const answer = (...fields) => [...fields, ''].map((field) => `${field}\0`).join('')
    const clean = (tree) => answer('1', tree)
    // A file changed on one side and deleted on the other: the tree of the conflict is the one of the state.
    const conflict = answer('0', state, `100644 ${other} 1\tsrc/a.js`, `100644 ${other} 2\tsrc/a.js`)
    const simulations = ['FEAT-1', 'FEAT-2', 'FEAT-3', 'FEAT-4', 'FEAT-5', 'FEAT-6', 'FEAT-1', 'FEAT-4'].map((id) => ({ id, tree: state }))
    const cut = clean(state).slice(0, 20)

    const late = { code: 'unverifiable', cause: 'timeout' }
    assert.deepEqual(delivery.proofsFromSimulations(simulations, [clean(state), clean(other), conflict, clean(other), cut].join('')), new Map([
      ['FEAT-1', { code: 'proven' }],
      ['FEAT-2', { code: 'not-proven' }],
      ['FEAT-3', { code: 'not-proven' }],
      // Another of its states was still to try.
      ['FEAT-4', late],
      ['FEAT-5', late],
      ['FEAT-6', late],
    ]))
  })

  it('échec de git : chaque chantier est non vérifiable, sans erreur [FEAT-146 AC-3]', () => {
    const failed = { code: 'unverifiable', cause: 'git-failed' }
    const proofs = deliveryReads.deliveryProofs(
      temporaryDirectory('atelier-not-a-repository-'),
      [versionOf('FEAT-1', UNKNOWN_COMMIT), versionOf('FEAT-2', UNKNOWN_COMMIT)],
      { referenceRef: 'refs/remotes/origin/main' },
    )
    assert.deepEqual(proofs, new Map([['FEAT-1', failed], ['FEAT-2', failed]]))
  })

  it('causes différentes : une ligne par cause, délai dépassé compris, rien pour une preuve rendue [FEAT-146 AC-3]', () => {
    const lines = delivery.unverifiableWarnings(new Map([
      ['FEAT-1', { code: 'unverifiable', cause: 'timeout' }],
      ['FEAT-2', { code: 'proven' }],
      ['FEAT-3', { code: 'unverifiable', cause: 'commit-not-found' }],
      ['FEAT-4', { code: 'unverifiable', cause: 'timeout' }],
      ['FEAT-5', { code: 'not-proven' }],
    ]))
    assert.equal(lines.length, 2, lines.join('\n'))
    for (const words of [/délai dépassé/, /introuvable/]) {
      assert.equal(lines.filter((line) => /non vérifiable/.test(line) && words.test(line)).length, 1, lines.join('\n'))
    }
  })
})

describe('cost of the proof of delivery', () => {
  // The proofs sought for `versions`, and the number of git processes it took: one trace file each in a
  // directory (GIT_TRACE2_EVENT).
  function tracedProofs(project, versions) {
    const traces = temporaryDirectory('atelier-delivery-trace-')
    const previous = process.env.GIT_TRACE2_EVENT
    process.env.GIT_TRACE2_EVENT = traces
    try {
      const proofs = deliveryReads.deliveryProofs(project, versions, { referenceRef: 'refs/remotes/origin/main' })
      return { proofs, processes: readdirSync(traces).length }
    } finally {
      if (previous === undefined) {
        delete process.env.GIT_TRACE2_EVENT
      } else {
        process.env.GIT_TRACE2_EVENT = previous
      }
    }
  }

  it('autant de processus git pour quatre chantiers que pour un seul', () => {
    const { project } = mergesWorldOnce()
    // Four commits of their own with the code of `retouched`: absent from the first state that touches its
    // file, it takes every simulation of the proof.
    const versions = ['un', 'deux', 'trois', 'quatre'].map((message, index) => {
      const id = `FEAT-${index + 1}`
      const reviewed = git(project, 'commit-tree', 'retouched^{tree}', '-p', 'retouched~1', '-m', message).trim()
      return versionOf(id, reviewed)
    })

    const one = tracedProofs(project, versions.slice(0, 1))
    const four = tracedProofs(project, versions)
    assert.deepEqual(one.proofs, new Map([['FEAT-1', { code: 'proven' }]]))
    assert.deepEqual(four.proofs, new Map(versions.map(({ id }) => [id, { code: 'proven' }])))
    assert.ok(one.processes > 0, 'aucune trace de git : GIT_TRACE2_EVENT ignoré')
    assert.equal(four.processes, one.processes, `un chantier : ${one.processes} processus git, quatre : ${four.processes}`)
  })
})
