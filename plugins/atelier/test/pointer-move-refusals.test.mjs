import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierRun, commit, git, makeRepository, temporaryDirectory } from './helpers.mjs'
import { assertRefused, branchWith, decisionsOf, repositoryWithOrigin, specOf, specPathOf, touchWorkItem } from './helpers-pointer.mjs'
import { pointTo } from './helpers.mjs'
import { pointerOf } from './helpers-pointer.mjs'
import { assertLine } from './helpers.mjs'

// Refusals of `atelier move <ID> [branch]` (FEAT-119, slice 5): a non-zero exit, nothing written (spec, decisions.md,
// pointer), no git action given nor run.

const move = (directory, ...args) => atelierRun(directory, 'move', ...args)
const currentOf = (directory) => git(directory, 'rev-parse', '--abbrev-ref', 'HEAD').trim()
const headOf = (directory) => git(directory, 'rev-parse', 'HEAD').trim()
// The invitation to commit the spec and decisions.md, on one line of `output`.
const assertCommitInvitation = (output) => assertLine(output, [/commit/i, /\bspec\b/, /decisions\.md/], 'invitation à commiter la spec et decisions.md')

// Runs `atelier move FEAT-1 <args> --json` and asserts it is refused without writing anything; → the run.
function refusedMove(directory, ...args) {
  const before = { head: headOf(directory), branch: currentOf(directory), spec: specOf(directory, 'FEAT-1'), decisions: decisionsOf(directory, 'FEAT-1') }
  const run = move(directory, 'FEAT-1', ...args, '--json')
  assertRefused(directory, 'FEAT-1', run, { spec: before.spec })
  assert.equal(decisionsOf(directory, 'FEAT-1'), before.decisions, 'decisions.md intact')
  assert.equal(headOf(directory), before.head, 'HEAD intacte')
  assert.equal(currentOf(directory), before.branch, 'aucune bascule')
  return run
}

describe('atelier move: target that cannot become the official branch', () => {
  it('cible égale à la branche par défaut, courante ou donnée : refus [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', 'main')
    git(directory, 'merge', '-q', '--ff-only', 'feat/x')

    const current = refusedMove(directory)
    assert.match(current.output, /\bmain\b/)
    assert.match(current.output, /par défaut/)

    git(directory, 'switch', '-q', '-c', 'feat/y')
    const given = refusedMove(directory, 'main')
    assert.match(given.output, /\bmain\b/)
    assert.match(given.output, /par défaut/)
  })

  it('la branche par défaut vient de la règle du remote, pas de son nom : refus vers develop (origin/HEAD) [FEAT-119 AC-23]', () => {
    const directory = repositoryWithOrigin()
    git(directory, 'branch', 'develop')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }], 'develop')
    git(directory, 'switch', '-q', 'develop')
    git(directory, 'merge', '-q', '--ff-only', 'feat/x')
    git(directory, 'update-ref', 'refs/remotes/origin/develop', 'develop')
    git(directory, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop')

    const run = refusedMove(directory)
    assert.match(run.output, /\bdevelop\b/)
    assert.match(run.output, /par défaut/)
  })

  it('cible égale à la branche officielle, courante ou donnée : refus « déjà la branche officielle » [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])

    const current = refusedMove(directory)
    assert.match(current.output, /déjà la branche officielle/)
    assert.match(current.output, /feat\/x/)

    git(directory, 'switch', '-q', '-c', 'feat/y')
    const given = refusedMove(directory, 'feat/x')
    assert.match(given.output, /déjà la branche officielle/)
    assert.match(given.output, /feat\/x/)
  })

  it('move relancé avant son commit (branch: vaut déjà la branche courante, non commité) : refus « déjà la branche officielle » qui invite à commiter la spec et decisions.md, rien n’est réécrit [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/y')
    const first = move(directory, 'FEAT-1', '--reason', 'un nom plus clair', '--json')
    assert.equal(first.status, 0, first.output)
    const pointer = pointerOf(directory)
    const spec = specOf(directory, 'FEAT-1')
    const decisions = decisionsOf(directory, 'FEAT-1')
    const head = headOf(directory)
    assert.match(spec, /^branch: feat\/y$/m, 'branch: vaut la branche courante')
    const status = git(directory, 'status', '--porcelain', '--untracked-files=all')
    assert.match(status, /docs\/work-items\/FEAT-1-x\/spec\.md/, 'spec non commitée')
    assert.match(status, /docs\/work-items\/FEAT-1-x\/decisions\.md/, 'decisions.md non commité')

    for (const args of [[], ['feat/y']]) {
      const again = move(directory, 'FEAT-1', ...args, '--json')
      assertRefused(directory, 'FEAT-1', again, { pointer, spec })
      assert.equal(decisionsOf(directory, 'FEAT-1'), decisions, 'decisions.md intact')
      assert.equal(headOf(directory), head, 'HEAD intacte')
      assert.equal(currentOf(directory), 'feat/y', 'aucune bascule')
      assert.match(again.output, /déjà la branche officielle/)
      assert.match(again.output, /feat\/y/)
      assertCommitInvitation(again.output)
    }
  })

  it('cible égale à la branche officielle commitée, courante ou donnée : le refus « déjà la branche officielle » invite aussi à commiter la spec et decisions.md [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])

    const current = refusedMove(directory)
    assert.match(current.output, /déjà la branche officielle/)
    assertCommitInvitation(current.output)

    git(directory, 'switch', '-q', '-c', 'feat/y')
    const given = refusedMove(directory, 'feat/x')
    assert.match(given.output, /déjà la branche officielle/)
    assertCommitInvitation(given.output)
  })
})

describe('atelier move: work item that cannot be moved', () => {
  it('move : X clos dans l’arbre courant : refus [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1', status: 'done' }])
    git(directory, 'switch', '-q', '-c', 'feat/y')

    assert.match(refusedMove(directory).output, /clos/)
  })

  it('move : branche officielle ambiguë : refus qui liste les candidates [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/a', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/b')
    const path = specPathOf(directory, 'FEAT-1')
    writeFileSync(path, readFileSync(path, 'utf8').replace('branch: feat/a', 'branch: feat/b'))
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] branch feat/b')
    git(directory, 'switch', '-q', 'feat/a')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', '-c', 'feat/y', 'feat/a~1')

    const run = refusedMove(directory)
    assert.match(run.output, /ambiguë/)
    assert.match(run.output, /feat\/a/)
    assert.match(run.output, /feat\/b/)
  })

  it('versions de X sur b et sur r/b divergentes : refus qui nomme la divergence et propose de fusionner r/b dans b [FEAT-119 AC-23]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    touchWorkItem(directory, 'FEAT-1', 'distante\n')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    touchWorkItem(directory, 'FEAT-1', 'locale\n')
    git(directory, 'switch', '-q', '-c', 'feat/y')

    const run = refusedMove(directory)
    assert.match(run.output, /diverg/)
    assert.match(run.output, /fusionne origin\/feat\/x dans feat\/x/i)
  })

  it('branche, donnée ou courante, qui n’est pas ancêtre de la version officielle : refus [FEAT-119 AC-22]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/y')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', 'feat/y')
    writeFileSync(join(directory, 'app.js'), 'export const a = 1\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')

    const current = refusedMove(directory)
    assert.match(current.output, /feat\/x/)
    assert.doesNotMatch(current.stdout, /--ff-only/)

    git(directory, 'switch', '-q', 'feat/x')
    const given = refusedMove(directory, 'feat/y')
    assert.match(given.output, /feat\/y/)
    assert.doesNotMatch(given.stdout, /switch|--ff-only/)
  })

  it('X clos dans l’arbre courant sans version qui se déclare (branch: vide, ou branche déclarée supprimée), avec ou sans cible : refus « clos », pas « introuvable » [FEAT-119 AC-23]', () => {
    const empty = makeRepository('main')
    branchWith(empty, 'feat/y', [{ id: 'FEAT-1', status: 'done', relations: { branch: '' } }])

    const deleted = makeRepository('main')
    branchWith(deleted, 'feat/x', [{ id: 'FEAT-1', status: 'done' }])
    git(deleted, 'switch', '-q', '-c', 'feat/y')
    git(deleted, 'branch', '-q', '-D', 'feat/x')

    for (const directory of [empty, deleted]) {
      for (const args of [[], ['feat/clair']]) {
        const run = refusedMove(directory, ...args)
        assert.match(run.output, /clos/)
        assert.doesNotMatch(run.output, /introuvable/)
      }
    }
  })

  it('X un EPIC sans branche d’intégration, présent dans l’arbre courant et déclaré sur une autre branche, avec ou sans cible : refus qui renvoie à /atelier:use, rien n’est écrit [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'EPIC-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/y')
    git(directory, 'branch', 'feat/z')
    const spec = specOf(directory, 'EPIC-1')
    const head = headOf(directory)

    for (const args of [[], ['feat/clair'], ['feat/z']]) {
      const run = move(directory, 'EPIC-1', ...args, '--json')
      assertRefused(directory, 'EPIC-1', run, { spec })
      assert.equal(decisionsOf(directory, 'EPIC-1'), null, 'decisions.md non créé')
      assert.equal(headOf(directory), head, 'HEAD intacte')
      assert.equal(currentOf(directory), 'feat/y', 'aucune bascule')
      assert.match(run.output, /\/atelier:use/)
    }
  })

  it('X un EPIC sans branche d’intégration dont branch: est vide ou vaut la branche courante, avec ou sans cible : refus qui renvoie à /atelier:use, rien n’est écrit [FEAT-119 AC-23]', () => {
    const empty = makeRepository('main')
    branchWith(empty, 'feat/y', [{ id: 'EPIC-1', relations: { branch: '' } }])

    const current = makeRepository('main')
    branchWith(current, 'feat/y', [{ id: 'EPIC-1' }])

    for (const directory of [empty, current]) {
      const spec = specOf(directory, 'EPIC-1')
      const head = headOf(directory)
      for (const args of [[], ['feat/clair']]) {
        const run = move(directory, 'EPIC-1', ...args, '--json')
        assertRefused(directory, 'EPIC-1', run, { spec })
        assert.equal(decisionsOf(directory, 'EPIC-1'), null, 'decisions.md non créé')
        assert.equal(headOf(directory), head, 'HEAD intacte')
        assert.equal(currentOf(directory), 'feat/y', 'aucune bascule')
        assert.match(run.output, /\/atelier:use/)
      }
    }
  })

  it('X un EPIC sans branche d’intégration absent de l’arbre courant et présent seulement sur une autre branche, avec ou sans cible : refus qui renvoie à /atelier:use, rien n’est écrit [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'EPIC-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/y', 'main')
    const head = headOf(directory)

    for (const args of [[], ['feat/clair'], ['feat/x']]) {
      const run = move(directory, 'EPIC-1', ...args, '--json')
      assertRefused(directory, 'EPIC-1', run)
      assert.equal(decisionsOf(directory, 'EPIC-1'), null, 'decisions.md non créé')
      assert.equal(headOf(directory), head, 'HEAD intacte')
      assert.equal(currentOf(directory), 'feat/y', 'aucune bascule')
      assert.match(run.output, /\/atelier:use/)
    }

    // Its official branch cannot be found (`branch:` empty): still refused as an EPIC, not as a lost work item.
    const unfound = makeRepository('main')
    branchWith(unfound, 'feat/x', [{ id: 'EPIC-1', relations: { branch: '' } }])
    git(unfound, 'switch', '-q', '-c', 'feat/y', 'main')
    const unfoundHead = headOf(unfound)

    for (const args of [[], ['feat/clair']]) {
      const run = move(unfound, 'EPIC-1', ...args, '--json')
      assertRefused(unfound, 'EPIC-1', run)
      assert.equal(decisionsOf(unfound, 'EPIC-1'), null, 'decisions.md non créé')
      assert.equal(headOf(unfound), unfoundHead, 'HEAD intacte')
      assert.equal(currentOf(unfound), 'feat/y', 'aucune bascule')
      assert.match(run.output, /\/atelier:use/)
      assert.doesNotMatch(run.output, /introuvable/)
    }
  })
})

describe('atelier move: guards of the attachment, as for use', () => {
  it('un autre chantier actif de la branche avec du code non commité : refus qui cite le code, comme use, et rien n’est écrit [FEAT-119 AC-20]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    branchWith(directory, 'feat/y', [{ id: 'FEAT-2' }], 'feat/x')
    writeFileSync(join(directory, 'app.js'), 'export const a = 1\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')
    pointTo(directory, 'FEAT-2')
    writeFileSync(join(directory, 'app.js'), 'export const a = 2\n')
    const pointer = pointerOf(directory)
    const spec = specOf(directory, 'FEAT-1')

    const run = move(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', run, { pointer, spec })
    assert.equal(decisionsOf(directory, 'FEAT-1'), null, 'decisions.md non créé')
    assert.match(run.output, /non commit/)
    assert.match(run.output, /app\.js/)
    assert.equal(readFileSync(join(directory, 'app.js'), 'utf8'), 'export const a = 2\n')

    // A new untracked code file, the other work item still active by the pointer.
    git(directory, 'checkout', '--', 'app.js')
    writeFileSync(join(directory, 'new.js'), 'export const b = 1\n')
    const untracked = move(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', untracked, { pointer, spec })
    assert.equal(decisionsOf(directory, 'FEAT-1'), null, 'decisions.md non créé')
    assert.match(untracked.output, /non commit/)
    assert.match(untracked.output, /new\.js/)
    assert.equal(readFileSync(join(directory, 'new.js'), 'utf8'), 'export const b = 1\n')
  })
})

describe('atelier move: guards of the git actions', () => {
  it('cible donnée avec un arbre qui n’est pas propre : refus qui cite les fichiers, que t soit à créer ou existante [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/existante')
    writeFileSync(join(directory, 'brouillon.txt'), 'idée\n')

    assert.match(refusedMove(directory, 'feat/clair').output, /brouillon\.txt/)
    assert.match(refusedMove(directory, 'feat/existante').output, /brouillon\.txt/)
  })

  it('cible donnée extraite dans un autre worktree : refus qui donne le chemin de ce worktree [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/clair')
    const parent = temporaryDirectory('atelier-worktree-')
    git(directory, 'worktree', 'add', '-q', join(parent, 'wt'), 'feat/clair')

    const run = refusedMove(directory, 'feat/clair')
    assert.match(run.output.replaceAll('\\', '/'), new RegExp(`${basename(parent)}/wt`))
  })

  it('sans cible, avance rapide nécessaire sur un arbre qui n’est pas propre : refus qui cite les fichiers, sans rendre l’avance rapide [FEAT-119 AC-22]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/y')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', 'feat/y')
    writeFileSync(join(directory, 'brouillon.txt'), 'idée\n')

    const run = refusedMove(directory)
    assert.match(run.output, /brouillon\.txt/)
    assert.doesNotMatch(run.output, /--ff-only/)
  })

  it('cible présente seulement sur un remote que la règle ne désigne pas, ou sans remote désigné : refus comme use, sans rendre sa création [FEAT-119 AC-22]', () => {
    // origin is the remote of the rule and has no feat/clair: upstream/feat/clair is not a ref of feat/clair.
    const other = repositoryWithOrigin()
    git(other, 'remote', 'add', 'upstream', other)
    branchWith(other, 'feat/x', [{ id: 'FEAT-1' }])
    git(other, 'update-ref', 'refs/remotes/upstream/feat/clair', 'HEAD')
    git(other, 'switch', '-q', 'main')

    // Two remotes without origin nor tracking: the rule designates none.
    const unchosen = makeRepository('main')
    git(unchosen, 'remote', 'add', 'a', unchosen)
    git(unchosen, 'remote', 'add', 'b', unchosen)
    branchWith(unchosen, 'feat/x', [{ id: 'FEAT-1' }])
    git(unchosen, 'update-ref', 'refs/remotes/a/feat/clair', 'HEAD')
    git(unchosen, 'switch', '-q', 'main')

    for (const [directory, ignored] of [[other, /upstream\/feat\/clair/], [unchosen, /\ba\/feat\/clair/]]) {
      const run = refusedMove(directory, 'feat/clair')
      assert.match(run.output, ignored, 'le refus cite la ref écartée')
      assert.doesNotMatch(run.stdout, /switch/)
    }

    // Contrast: a target absent everywhere is created from the official branch, the remotes unchosen notwithstanding.
    const absent = move(unchosen, 'FEAT-1', 'feat/autre', '--json')
    assert.equal(absent.status, 0, absent.output)
    assert.deepEqual(JSON.parse(absent.stdout), { id: 'FEAT-1', actions: [['switch', '--no-track', '-c', 'feat/autre', 'feat/x']] })
    assert.equal(pointerOf(unchosen), null, 'pointeur intact')
  })
})

describe('atelier move: the reason of the decision', () => {
  it('--reason sans valeur, suivi d’une option (--json) ou sur plusieurs lignes : refus, rien n’est écrit [FEAT-119 AC-20]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/y')

    assert.match(refusedMove(directory, '--reason').output, /--reason/)
    assert.match(refusedMove(directory, '--reason', 'plus clair\n## 2026-01-01 : fausse entrée').output, /--reason/)

    const spec = specOf(directory, 'FEAT-1')
    const missing = move(directory, 'FEAT-1', '--json', '--reason')
    assertRefused(directory, 'FEAT-1', missing, { spec })
    assert.equal(decisionsOf(directory, 'FEAT-1'), null, 'decisions.md non créé')
    assert.match(missing.output, /--reason/)
  })
})
