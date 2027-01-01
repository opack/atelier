import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { BRANCH_REASON_CODES } from '../lib/branches.mjs'
import { assertLine, commitFiles, git, writeWorkItem } from './helpers.mjs'
import { advanceRemoteBranch, namesBranch, PROTECTED_BRANCHES, repositoryWithBases, repositoryWithProtectedBranches, startWork } from './helpers-base.mjs'
import { branchesOf, refsAndWorktrees, run } from './helpers-branches.mjs'
import { gitProcessesOf } from './helpers-delivery.mjs'

// Where `atelier branches` seeks the proof that the content of a branch is delivered (ADR 0082): in the branch where
// its work item is delivered, or in the base of the project for a branch without a work item. A protected branch
// (ADR 0085) is kept whatever its content.

const RELEASE = { branch_base: 'release/1.x' }
const DELETED_BASE = { branch_base: 'release/2.x' }
const UNKNOWN_KEY = { unknown_key: 'yes' }

const codeOf = (id) => `src/${id}.txt`

// Closes the work item `id` on `branch`, started from origin/<start>: a first version of its code, then the final one
// with its closed spec.
function closeOnBranch(directory, { id, start, branch = `fix/${id}-x`, relations = {} }) {
  startWork(directory, { start: `origin/${start}`, branch })
  commitFiles(directory, { [codeOf(id)]: 'first version\n' }, `fix: [${id}] code`)
  writeWorkItem(directory, { id, status: 'done', relations: { branch, ...relations } })
  commitFiles(directory, { [codeOf(id)]: 'final version\n' }, `fix: [${id}] correction and close`)
  git(directory, 'switch', '-q', 'main')
  return branch
}

// Squashes `branch` into `target` of origin only; `workItems` are closed in the same commit.
function squashInto(directory, target, branch, workItems = []) {
  git(directory, 'switch', '-q', '--detach', `origin/${target}`)
  git(directory, 'merge', '-q', '--squash', branch)
  workItems.forEach((workItem) => writeWorkItem(directory, { status: 'done', ...workItem }))
  commitFiles(directory, {}, `chore: merge ${branch}`)
  git(directory, 'update-ref', `refs/remotes/origin/${target}`, 'HEAD')
  git(directory, 'switch', '-q', 'main')
}

// Merges `branch` into `target` of origin only, by a merge commit: unlike a squash, `target` then contains its commits.
function mergeInto(directory, target, branch) {
  git(directory, 'switch', '-q', '--detach', `origin/${target}`)
  git(directory, 'merge', '-q', '--no-ff', '-m', `chore: merge ${branch}`, branch)
  git(directory, 'update-ref', `refs/remotes/origin/${target}`, 'HEAD')
  git(directory, 'switch', '-q', 'main')
}

// Closes a work item on its branch, then merges it into `target`, where it started.
function deliver(directory, target, workItem) {
  const branch = closeOnBranch(directory, { start: target, ...workItem })
  squashInto(directory, target, branch)
  return branch
}

// Leaves `branch` one commit behind its remote branch.
function leaveBehindRemote(directory, branch) {
  git(directory, 'update-ref', `refs/remotes/origin/${branch}`, branch)
  git(directory, 'branch', '-q', '-f', branch, `${branch}~1`)
  git(directory, 'branch', '-q', `--set-upstream-to=origin/${branch}`, branch)
}

const mergeCommitOf = (directory, target, branch) =>
  git(directory, 'log', '-1', '--format=%h', '--fixed-strings', `--grep=merge ${branch}`, `origin/${target}`).trim()

// The judged branch `name` in the result of `atelier branches --json`.
function branchIn({ branches }, name) {
  const found = branches.find((branch) => branch.name === name)
  assert.ok(found, `${name} absente du résultat`)
  return found
}

// { name: verdict } of the branches `names`.
const verdictsOf = (judged, names) => Object.fromEntries(names.map((name) => [name, branchIn(judged, name).verdict]))

describe('branch of a work item delivered in the base it declares', () => {
  // The default branch, main, is the base of the project. All declare release/1.x and are merged there, except FIX-3,
  // merged into main. FIX-4 got one more commit after its merge, FIX-5 is behind its remote branch, and only the spec
  // of FIX-6, merged in release/1.x alone, tells that hotfix/login is its branch.
  function repositoryWithReleaseFixes() {
    const directory = repositoryWithBases()
    deliver(directory, 'release/1.x', { id: 'FIX-2', relations: RELEASE })
    deliver(directory, 'main', { id: 'FIX-3', relations: RELEASE })

    const reworked = deliver(directory, 'release/1.x', { id: 'FIX-4', relations: RELEASE })
    git(directory, 'switch', '-q', reworked)
    commitFiles(directory, { [codeOf('FIX-4')]: 'after the merge\n' }, 'fix: [FIX-4] after the merge')
    git(directory, 'switch', '-q', 'main')

    leaveBehindRemote(directory, deliver(directory, 'release/1.x', { id: 'FIX-5', relations: RELEASE }))
    deliver(directory, 'release/1.x', { id: 'FIX-6', branch: 'hotfix/login', relations: RELEASE })
    return directory
  }

  const directory = repositoryWithReleaseFixes()
  const judged = branchesOf(directory)

  it('contenu prouvé dans cette base : supprimable, chantier clos et commit de fusion nommés [FEAT-152 AC-20]', () => {
    const { workItem, verdict, reason, text } = branchIn(judged, 'fix/FIX-2-x')
    assert.deepEqual({ workItem, verdict, reason }, { workItem: { id: 'FIX-2', status: 'done' }, verdict: 'deletable', reason: 'delivered' })
    assert.ok(text.includes(mergeCommitOf(directory, 'release/1.x', 'fix/FIX-2-x')), text)
  })

  it('fusionnée dans la seule branche par défaut, qui n’est pas sa base : gardée [FEAT-152 AC-20]', () => {
    assert.equal(branchIn(judged, 'fix/FIX-3-x').verdict, 'kept')
  })

  it('un commit ajouté après la fusion dans cette base : gardée, fichier nommé [FEAT-152 AC-20]', () => {
    const { verdict, reason, text } = branchIn(judged, 'fix/FIX-4-x')
    assert.deepEqual({ verdict, reason }, { verdict: 'kept', reason: 'content-differs' })
    assert.ok(text.includes(codeOf('FIX-4')), text)
  })

  it('en retard sur sa distante, dont le contenu est prouvé dans cette base : supprimable [FEAT-152 AC-20]', () => {
    const { verdict, reason } = branchIn(judged, 'fix/FIX-5-x')
    assert.deepEqual({ verdict, reason }, { verdict: 'deletable', reason: 'delivered-upstream' })
  })

  it('un nom sans identifiant, que seule la spec livrée dans cette base rattache au chantier : supprimable [FEAT-152 AC-20]', () => {
    const { workItem, verdict } = branchIn(judged, 'hotfix/login')
    assert.deepEqual({ workItem, verdict }, { workItem: { id: 'FIX-6', status: 'done' }, verdict: 'deletable' })
  })
})

describe('branches judged in the base of the project', () => {
  // The project declares dev, where FEAT-2 is merged. Without a work item, in-dev holds nothing more than dev, and
  // in-main the commit of main that dev does not have.
  function repositoryBasedOnDev() {
    const directory = repositoryWithBases({ config: { branchBase: 'dev' } })
    deliver(directory, 'dev', { id: 'FEAT-2', branch: 'feat/FEAT-2-x' })
    git(directory, 'branch', '--no-track', 'in-dev', 'origin/dev')
    git(directory, 'branch', '--no-track', 'in-main', 'origin/main')
    return directory
  }

  const judged = branchesOf(repositoryBasedOnDev())

  it('un chantier qui ne déclare pas de base est prouvé dans la branchBase, branche de référence du résultat [FEAT-152 AC-20]', () => {
    assert.equal(judged.referenceBranch, 'origin/dev')
    assert.equal(branchIn(judged, 'feat/FEAT-2-x').verdict, 'deletable')
  })

  it('une branche sans chantier est supprimable contenue dans la branchBase, gardée si elle ne l’est que dans la branche par défaut', () => {
    assert.deepEqual(verdictsOf(judged, ['in-dev', 'in-main']), { 'in-dev': 'deletable', 'in-main': 'kept' })
  })

  it('branche par défaut inconnue : la branchBase suffit pour juger [FEAT-152 AC-20]', () => {
    const directory = repositoryBasedOnDev()
    git(directory, 'update-ref', '-d', 'refs/remotes/origin/main')

    const judgedWithoutDefault = branchesOf(directory)
    assert.equal(judgedWithoutDefault.referenceBranch, 'origin/dev')
    assert.equal(branchIn(judgedWithoutDefault, 'feat/FEAT-2-x').verdict, 'deletable')
  })
})

describe('branches when the base of the project cannot be used', () => {
  // FIX-2, and FIX-3 which declares main, are merged into main: judged there, both branches would be deletable.
  function repositoryDeclaring(branchBase) {
    const directory = repositoryWithBases({ config: { branchBase } })
    deliver(directory, 'main', { id: 'FIX-2' })
    deliver(directory, 'main', { id: 'FIX-3', relations: { branch_base: 'main' } })
    return directory
  }

  const UNUSABLE_BASES = [
    { cause: 'introuvable', branchBase: 'develop', advisesFetch: true },
    { cause: 'qui n’est pas un nom de branche', branchBase: 'dev..x', advisesFetch: false },
  ]

  for (const { cause, branchBase, advisesFetch } of UNUSABLE_BASES) {
    describe(`branchBase ${cause}`, () => {
      const directory = repositoryDeclaring(branchBase)
      const remedy = advisesFetch ? 'avec le git fetch à lancer' : 'sans git fetch à lancer'

      function assertNamesDeclaration(message) {
        assertLine(message, [/\bbranchBase\b/, namesBranch(branchBase)])
        assert.equal(/git fetch origin\b/.test(message), advisesFetch, message)
      }

      it(`branchBase ${cause} : aucune branche jugée, la clé et sa valeur étant nommées, ${remedy} [FEAT-152 AC-3]`, () => {
        const { status, stdout, stderr, output } = run(directory, 'branches')
        assert.equal(status, 1, output)
        assert.equal(stdout, '')
        assertNamesDeclaration(stderr)
      })

      it(`branchBase ${cause} : --json nomme aussi la clé et sa valeur, sous le code no-reference, sans aucune branche [FEAT-152 AC-3]`, () => {
        const { status, stdout, output } = run(directory, 'branches', '--json')
        assert.equal(status, 1, output)

        const { referenceBranch, branches, unavailable } = JSON.parse(stdout)
        assert.deepEqual({ referenceBranch, branches, reason: unavailable.reason }, { referenceBranch: null, branches: [], reason: 'no-reference' })
        assertNamesDeclaration(unavailable.text)
      })

      it(`branchBase ${cause} : --delete ne supprime rien, même une branche nommée [FEAT-152 AC-3]`, () => {
        const before = refsAndWorktrees(directory)
        for (const options of [['--delete'], ['--json', '--delete'], ['--delete', 'fix/FIX-2-x']]) {
          const { status, output } = run(directory, 'branches', ...options)
          assert.deepEqual(refsAndWorktrees(directory), before, options.join(' '))
          assert.equal(status, 1, output)
        }
      })
    })
  }
})

describe('protected branches', () => {
  it('branche par défaut, branchBase et branch_base d’un chantier, contenues dans la base du projet : gardées, la branche par défaut étant dite telle [FEAT-152 AC-26]', () => {
    const directory = repositoryWithProtectedBranches()
    git(directory, 'branch', 'dev', 'main')
    git(directory, 'branch', 'release/1.x', 'main')

    const judged = branchesOf(directory)
    for (const name of PROTECTED_BRANCHES) {
      const { verdict, reason, text } = branchIn(judged, name)
      assert.deepEqual({ verdict, reason }, { verdict: 'kept', reason: 'protected-branch' }, name)
      assert.equal(/branche par défaut/.test(text), name === 'main', `${name} : ${text}`)
    }
    assert.ok(BRANCH_REASON_CODES.includes('protected-branch'))
  })
})

describe('branches of the children of an EPIC delivered as a whole', () => {
  // Both EPICs are delivered in release/1.x. EPIC-1, open, holds its child FEAT-3 in its branch; EPIC-2 was merged with
  // its child FEAT-4, epic/billing being deleted since.
  function repositoryWithWholeEpics() {
    const wholeEpic = (id, branch) => ({ id, relations: { ...RELEASE, epic_delivery: 'whole', branch } })
    const deliveredEpic = wholeEpic('EPIC-2', 'epic/billing')
    const directory = repositoryWithBases({ workItems: [wholeEpic('EPIC-1', 'epic/crm'), deliveredEpic] })
    advanceRemoteBranch(directory, 'origin', 'epic/crm', 'origin/release/1.x')
    advanceRemoteBranch(directory, 'origin', 'epic/billing', 'origin/release/1.x')

    deliver(directory, 'epic/crm', { id: 'FEAT-3', branch: 'feat/FEAT-3-x', relations: { rel_parent: 'EPIC-1' } })
    deliver(directory, 'epic/billing', { id: 'FEAT-4', branch: 'feat/FEAT-4-x', relations: { rel_parent: 'EPIC-2' } })
    squashInto(directory, 'release/1.x', 'origin/epic/billing', [deliveredEpic])
    git(directory, 'update-ref', '-d', 'refs/remotes/origin/epic/billing')
    return directory
  }

  it('gardée tant que l’EPIC est ouvert, supprimable une fois l’EPIC livré dans sa propre base [FEAT-152 AC-28]', () => {
    const judged = branchesOf(repositoryWithWholeEpics())
    assert.deepEqual(verdictsOf(judged, ['feat/FEAT-3-x', 'feat/FEAT-4-x']), { 'feat/FEAT-3-x': 'kept', 'feat/FEAT-4-x': 'deletable' })
  })
})

describe('branches of the closed work items whose base no longer exists', () => {
  it('gardées, base déclarée par le chantier ou par son EPIC, même fusionnées dans la branche par défaut [FEAT-152 AC-29]', () => {
    const directory = repositoryWithBases({ workItems: [{ id: 'EPIC-3', status: 'done', relations: DELETED_BASE }] })
    deliver(directory, 'main', { id: 'FIX-2', relations: DELETED_BASE })
    deliver(directory, 'main', { id: 'FIX-4', relations: { rel_parent: 'EPIC-3' } })

    assert.deepEqual(verdictsOf(branchesOf(directory), ['fix/FIX-2-x', 'fix/FIX-4-x']), { 'fix/FIX-2-x': 'kept', 'fix/FIX-4-x': 'kept' })
  })
})

describe('branches of the closed children of an unreadable EPIC', () => {
  // All are merged into main. EPIC-3 is delivered as a whole, EPIC-1 is not; only FIX-5 declares its own base.
  function repositoryWithUnreadableEpics() {
    const directory = repositoryWithBases({ workItems: [
      { id: 'EPIC-1', relations: UNKNOWN_KEY },
      { id: 'EPIC-3', relations: { ...UNKNOWN_KEY, epic_delivery: 'whole', branch: 'epic/crm' } },
    ] })
    deliver(directory, 'main', { id: 'FIX-2', relations: { rel_parent: 'EPIC-1' } })
    deliver(directory, 'main', { id: 'FIX-4', relations: { rel_parent: 'EPIC-3' } })
    deliver(directory, 'main', { id: 'FIX-5', relations: { rel_parent: 'EPIC-1', branch_base: 'main' } })
    return directory
  }

  const judged = branchesOf(repositoryWithUnreadableEpics())

  it('gardées, que l’EPIC soit livré d’un bloc ou non, même fusionnées dans la branche par défaut [FEAT-152 AC-23]', () => {
    assert.deepEqual(verdictsOf(judged, ['fix/FIX-2-x', 'fix/FIX-4-x']), { 'fix/FIX-2-x': 'kept', 'fix/FIX-4-x': 'kept' })
  })

  it('jugée dans la base que l’enfant déclare lui-même : supprimable [FEAT-152 AC-23]', () => {
    assert.equal(branchIn(judged, 'fix/FIX-5-x').verdict, 'deletable')
  })
})

describe('branch of a closed work item whose own spec is unreadable', () => {
  it('gardée, même fusionnée dans la base du chantier [FEAT-152 AC-23]', () => {
    const directory = repositoryWithBases()
    const branch = deliver(directory, 'main', { id: 'FIX-2', relations: UNKNOWN_KEY })

    assert.equal(branchIn(branchesOf(directory), branch).verdict, 'kept')
  })

  // A version readable elsewhere, here on the current branch, does not make up for a spec unreadable in the branch where
  // the work item is delivered.
  it('illisible dans sa branche de livraison, bien que lisible dans la branche courante : gardée sous le motif base-not-found [FEAT-152 AC-23]', () => {
    const directory = repositoryWithBases()
    const branch = deliver(directory, 'main', { id: 'FIX-2', relations: UNKNOWN_KEY })
    startWork(directory, { start: 'origin/main' })
    writeWorkItem(directory, { id: 'FIX-2', status: 'done', relations: { branch } })
    commitFiles(directory, {}, 'docs(work-items): [FIX-2] remove the unknown key')

    const { verdict, reason } = branchIn(branchesOf(directory), branch)
    assert.deepEqual({ verdict, reason }, { verdict: 'kept', reason: 'base-not-found' })
  })
})

describe('branches of the closed work items whose delivery branch is unknown', () => {
  it('base disparue, EPIC illisible ou spec du chantier illisible : gardées sous le motif base-not-found [FEAT-152 AC-23, AC-29]', () => {
    const directory = repositoryWithBases({ workItems: [{ id: 'EPIC-1', relations: UNKNOWN_KEY }] })
    const branchOfCause = {
      'base disparue': deliver(directory, 'main', { id: 'FIX-2', relations: DELETED_BASE }),
      'EPIC illisible': deliver(directory, 'main', { id: 'FIX-3', relations: { rel_parent: 'EPIC-1' } }),
      'spec du chantier illisible': deliver(directory, 'main', { id: 'FIX-4', relations: UNKNOWN_KEY }),
    }

    const judged = branchesOf(directory)
    for (const [cause, branch] of Object.entries(branchOfCause)) {
      const { verdict, reason } = branchIn(judged, branch)
      assert.deepEqual({ verdict, reason }, { verdict: 'kept', reason: 'base-not-found' }, cause)
    }
    assert.ok(BRANCH_REASON_CODES.includes('base-not-found'))
  })
})

describe('branches without an identifier in their name, merged only into the default branch', () => {
  // Only the `branch:` of their specs, which main alone holds, links them to their work items. Without that link, they
  // would pass for branches without a work item, contained in main, so deletable.
  it('chantier clos à livrer dans une autre base, existante ou disparue : gardées [FEAT-152 AC-20, AC-29]', () => {
    const directory = repositoryWithBases()
    const elsewhere = closeOnBranch(directory, { id: 'FIX-2', start: 'main', branch: 'hotfix/login', relations: RELEASE })
    const nowhere = closeOnBranch(directory, { id: 'FIX-3', start: 'main', branch: 'hotfix/search', relations: DELETED_BASE })
    mergeInto(directory, 'main', elsewhere)
    mergeInto(directory, 'main', nowhere)

    assert.deepEqual(verdictsOf(branchesOf(directory), [elsewhere, nowhere]), { [elsewhere]: 'kept', [nowhere]: 'kept' })
  })
})

describe('cost of the proof sought in a declared base', () => {
  it('une branche livrée de plus sur une même base ne coûte qu’un processus git', () => {
    const directory = repositoryWithBases()
    const deliverFix = (id) => deliver(directory, 'release/1.x', { id, relations: RELEASE })
    const processesToProve = (branches) => gitProcessesOf(() => {
      const judged = branchesOf(directory)
      branches.forEach((branch) => assert.equal(branchIn(judged, branch).verdict, 'deletable', branch))
    })

    const first = deliverFix('FIX-1')
    const forOne = processesToProve([first])
    const others = [deliverFix('FIX-2'), deliverFix('FIX-3')]
    assert.equal(processesToProve([first, ...others]), forOne + others.length)
  })
})
