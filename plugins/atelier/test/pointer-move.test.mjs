import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { assertLine, atelierRun, commit, git, makeRepository, specData } from './helpers.mjs'
import { branchWith, decisionsOf, decisionsPathOf, pointerOf, repositoryWithOrigin, specOf, specPathOf, touchWorkItem } from './helpers-pointer.mjs'
import { pointTo, writeWorkItem } from './helpers.mjs'
import { assertRefused } from './helpers-pointer.mjs'

// `atelier move <ID> [branch]` (FEAT-119, slice 5): the official branch of a work item becomes the current branch
// (`branch:` rewritten, a dated entry in decisions.md, the pointer written). A target branch is reached first by
// the git actions the command gives (switch, creation from the official ref, fast-forward), writing nothing.

const move = (directory, ...args) => atelierRun(directory, 'move', ...args)
const today = () => new Date().toISOString().slice(0, 10)
const currentOf = (directory) => git(directory, 'rev-parse', '--abbrev-ref', 'HEAD').trim()
const headOf = (directory) => git(directory, 'rev-parse', 'HEAD').trim()
const decisionsTemplate = readFileSync(fileURLToPath(new URL('../templates/decisions.md', import.meta.url)), 'utf8')

// The entries of decisions.md dated today, outside comments: each heading with its body.
function entriesOfToday(text) {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/^(?=## )/m)
    .filter((block) => block.startsWith(`## ${today()} `))
}

// Commits a code file on the current branch (a commit that does not touch any work item).
function commitCode(directory, text = 'export const a = 1\n') {
  mkdirSync(join(directory, 'src'), { recursive: true })
  writeFileSync(join(directory, 'src', 'app.js'), text)
  git(directory, 'add', '-A')
  commit(directory, 'feat: app')
}

// A `move --json` expected to give actions: exit 0, nothing written, HEAD and the branch unchanged; → the output.
function actionsOf(directory, id, ...args) {
  const before = { head: headOf(directory), branch: currentOf(directory), spec: specOf(directory, id), decisions: decisionsOf(directory, id) }
  const run = move(directory, id, ...args, '--json')
  assert.equal(run.status, 0, run.output)
  assert.equal(pointerOf(directory), null, 'pointeur intact')
  assert.equal(specOf(directory, id), before.spec, 'spec intacte')
  assert.equal(decisionsOf(directory, id), before.decisions, 'decisions.md intact')
  assert.equal(headOf(directory), before.head, 'aucune action lancée par la CLI')
  assert.equal(currentOf(directory), before.branch, 'aucune bascule lancée par la CLI')
  return { result: JSON.parse(run.stdout), stderr: run.stderr }
}

// Runs the git actions given by the command, in order.
function runActions(directory, actions) {
  actions.forEach((action) => git(directory, ...action))
}

// A `move --json` expected to move FEAT-1 from `from` to `to`: `branch:`, the pointer and one entry of today.
function assertMoved(directory, run, { from, to }) {
  assert.equal(run.status, 0, run.output)
  const result = JSON.parse(run.stdout)
  assert.equal(result.actions, undefined, 'aucune action git')
  assert.equal(result.id, 'FEAT-1')
  assert.equal(result.branch, to)
  assert.equal(specData(directory, 'FEAT-1').branch, to)
  assert.deepEqual(JSON.parse(pointerOf(directory)), { [to]: 'FEAT-1' })
  const entries = entriesOfToday(decisionsOf(directory, 'FEAT-1') ?? '')
  assert.equal(entries.length, 1, decisionsOf(directory, 'FEAT-1') ?? 'decisions.md absent')
  assert.ok(entries[0].includes(from), `ancienne branche ${from} absente de l’entrée :\n${entries[0]}`)
  assert.ok(entries[0].includes(to), `nouvelle branche ${to} absente de l’entrée :\n${entries[0]}`)
  return result
}

describe('atelier move: the current branch becomes the official branch', () => {
  it('branche courante qui contient la version officielle : branch: la nomme, entrée datée dans decisions.md créé depuis le modèle, pointeur, spec et decisions.md à commiter, avertissement sur l’ancienne branche [FEAT-119 AC-20]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/y')
    const before = specOf(directory, 'FEAT-1')
    assert.equal(decisionsOf(directory, 'FEAT-1'), null)

    const run = move(directory, 'FEAT-1', '--reason', 'un nom de branche plus clair', '--json')
    const result = assertMoved(directory, run, { from: 'feat/x', to: 'feat/y' })
    assert.equal(result.spec.path, specPathOf(directory, 'FEAT-1'))
    assert.equal(result.decisions.path, decisionsPathOf(directory, 'FEAT-1'))
    assert.equal(specOf(directory, 'FEAT-1'), before.replace('branch: feat/x', 'branch: feat/y'), 'seule la ligne branch: change')

    const decisions = decisionsOf(directory, 'FEAT-1')
    const fromTemplate = decisionsTemplate.replaceAll('{{ID}}', 'FEAT-1').replaceAll('{{TITLE}}', 'Essai FEAT-1').trimEnd()
    assert.ok(decisions.startsWith(fromTemplate), `decisions.md créé depuis le modèle :\n${decisions}`)
    const [entry] = entriesOfToday(decisions)
    assert.match(entry, new RegExp(`^## ${today()} : `), 'entrée datée, sans marqueur (Claude)')
    assert.doesNotMatch(entry, /\(Claude\)/)
    assert.match(entry, /un nom de branche plus clair/)

    assertLine(run.stderr, [/^atelier : /, /feat\/x/, /existe/], 'avertissement : l’ancienne branche existe encore')
    assert.match(run.stderr, /\/atelier:branches/)
    assert.equal(currentOf(directory), 'feat/y', 'aucune bascule')
  })

  it('decisions.md existant et raison vide : l’entrée s’ajoute après le contenu existant, gardé tel quel ; une branche qui a commité sur le dossier de X contient toujours la version officielle [FEAT-119 AC-20]', () => {
    const existing = '# Décisions : FEAT-1 Essai FEAT-1\n\n## 2026-01-02 : choix initial\n- Contexte : départ.\n'
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1', files: { 'decisions.md': existing } }])
    git(directory, 'switch', '-q', '-c', 'feat/y')
    touchWorkItem(directory, 'FEAT-1', 'travail sur feat/y\n')

    const run = move(directory, 'FEAT-1', '--reason', '', '--json')
    assertMoved(directory, run, { from: 'feat/x', to: 'feat/y' })
    const decisions = decisionsOf(directory, 'FEAT-1')
    assert.ok(decisions.startsWith(existing.trimEnd()), `contenu existant gardé :\n${decisions}`)
    assert.match(decisions, /^## 2026-01-02 : choix initial$/m)
    const [entry] = entriesOfToday(decisions)
    assert.match(entry, new RegExp(`^## ${today()} : `))
    assert.doesNotMatch(entry, /\(Claude\)/)
    assert.doesNotMatch(entry, /undefined|null/, 'raison vide sans valeur parasite')
  })

  it('HEAD qui contient déjà la version officielle : un fichier non suivi et un fichier suivi modifié hors du dossier de X n’empêchent pas le déplacement et restent tels quels [FEAT-119 AC-20]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/y')
    commitCode(directory)
    writeFileSync(join(directory, 'src', 'app.js'), 'export const a = 2\n')
    writeFileSync(join(directory, 'brouillon.txt'), 'idée\n')

    assertMoved(directory, move(directory, 'FEAT-1', '--json'), { from: 'feat/x', to: 'feat/y' })
    assert.equal(readFileSync(join(directory, 'src', 'app.js'), 'utf8'), 'export const a = 2\n')
    assert.equal(readFileSync(join(directory, 'brouillon.txt'), 'utf8'), 'idée\n')
    const status = git(directory, 'status', '--porcelain', '--', 'src', 'brouillon.txt').split('\n').filter(Boolean)
    assert.deepEqual(status, [' M src/app.js', '?? brouillon.txt'], 'ni indexés ni commités')
  })

  it('la branche par défaut vient de la règle du remote : avec origin/HEAD sur develop, une branche locale main qui contient la version officielle devient la branche officielle [FEAT-119 AC-20, AC-23]', () => {
    const directory = repositoryWithOrigin()
    git(directory, 'branch', 'develop')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }], 'develop')
    git(directory, 'switch', '-q', 'main')
    git(directory, 'merge', '-q', '--ff-only', 'feat/x')
    git(directory, 'update-ref', 'refs/remotes/origin/develop', 'develop')
    git(directory, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop')

    assertMoved(directory, move(directory, 'FEAT-1', '--json'), { from: 'feat/x', to: 'main' })
  })

  it('ancienne branche officielle égale à la branche par défaut : l’avertissement dit qu’elle existe encore, sans inviter à /atelier:branches [FEAT-119 AC-20]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: 'main' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] spec')
    git(directory, 'switch', '-q', '-c', 'feat/y')

    const run = move(directory, 'FEAT-1', '--json')
    assertMoved(directory, run, { from: 'main', to: 'feat/y' })
    assertLine(run.stderr, [/^atelier : /, /\bmain\b/, /existe/], 'avertissement : l’ancienne branche existe encore')
    assert.doesNotMatch(run.stderr, /\/atelier:branches/)
  })

  it('un autre chantier actif de la branche, aux tests figés sans revue : le déplacement s’applique avec l’avertissement de use [FEAT-119 AC-20]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    branchWith(directory, 'feat/y', [{ id: 'FEAT-3', tdd: 'yes', relations: { tests_commit: 'abc1234' } }], 'feat/x')
    pointTo(directory, 'FEAT-3')

    const run = move(directory, 'FEAT-1', '--json')
    assertMoved(directory, run, { from: 'feat/x', to: 'feat/y' })
    assert.match(run.stderr, /atelier : .*FEAT-3.*tests figés.*revue/)
  })

  it('un EPIC avec branche d’intégration, depuis une branche qui contient sa version officielle : le déplacement s’applique comme pour un autre chantier [FEAT-119 AC-20]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'epic/x', [{ id: 'EPIC-8', relations: { integration_branch: 'yes' } }])
    git(directory, 'switch', '-q', '-c', 'epic/y')
    const before = specOf(directory, 'EPIC-8')

    const run = move(directory, 'EPIC-8', '--reason', 'un nom plus clair', '--json')
    assert.equal(run.status, 0, run.output)
    const result = JSON.parse(run.stdout)
    assert.equal(result.actions, undefined, 'aucune action git')
    assert.equal(result.id, 'EPIC-8')
    assert.equal(result.branch, 'epic/y')
    assert.equal(specOf(directory, 'EPIC-8'), before.replace('branch: epic/x', 'branch: epic/y'), 'seule la ligne branch: change')
    assert.equal(specData(directory, 'EPIC-8').integration_branch, 'yes')
    assert.deepEqual(JSON.parse(pointerOf(directory)), { 'epic/y': 'EPIC-8' })
    const entries = entriesOfToday(decisionsOf(directory, 'EPIC-8') ?? '')
    assert.equal(entries.length, 1, decisionsOf(directory, 'EPIC-8') ?? 'decisions.md absent')
    assert.ok(entries[0].includes('epic/x') && entries[0].includes('epic/y'), `ancienne et nouvelle branche dans l’entrée :\n${entries[0]}`)
    assert.match(entries[0], /un nom plus clair/)
    assert.equal(currentOf(directory), 'epic/y', 'aucune bascule')
  })
})

describe('atelier move <ID> <t>: a target branch to create', () => {
  it('t absente en local et sur le remote : rend la création de t depuis la branche officielle, sans suivi et sans rien écrire ; une fois sur t, move X t comme move X s’applique [FEAT-119 AC-21]', () => {
    const fromMain = () => {
      const directory = makeRepository('main')
      branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
      git(directory, 'switch', '-q', 'main')
      return directory
    }
    const withTarget = fromMain()
    const { result } = actionsOf(withTarget, 'FEAT-1', 'feat/clair')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '--no-track', '-c', 'feat/clair', 'feat/x']] })
    runActions(withTarget, result.actions)
    const moved = assertMoved(withTarget, move(withTarget, 'FEAT-1', 'feat/clair', '--json'), { from: 'feat/x', to: 'feat/clair' })

    const withoutTarget = fromMain()
    runActions(withoutTarget, actionsOf(withoutTarget, 'FEAT-1', 'feat/clair').result.actions)
    const plain = assertMoved(withoutTarget, move(withoutTarget, 'FEAT-1', '--json'), { from: 'feat/x', to: 'feat/clair' })
    const relative = (output) => ({ ...output, spec: { ...output.spec, path: null }, decisions: { ...output.decisions, path: null } })
    assert.deepEqual(relative(moved), relative(plain))
  })

  it('depuis la branche officielle elle-même (renommage) : t est créée depuis elle [FEAT-119 AC-21]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])

    const { result } = actionsOf(directory, 'FEAT-1', 'feat/nom-clair')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '--no-track', '-c', 'feat/nom-clair', 'feat/x']] })
    runActions(directory, result.actions)
    assertMoved(directory, move(directory, 'FEAT-1', 'feat/nom-clair', '--json'), { from: 'feat/x', to: 'feat/nom-clair' })
  })

  it('branche officielle locale en retard sur r/b, ou seulement distante : t est créée depuis la ref distante [FEAT-119 AC-21]', () => {
    const behind = repositoryWithOrigin()
    branchWith(behind, 'feat/x', [{ id: 'FEAT-1' }])
    touchWorkItem(behind, 'FEAT-1')
    git(behind, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(behind, 'reset', '-q', '--hard', 'HEAD~1')
    git(behind, 'switch', '-q', 'main')
    const { result } = actionsOf(behind, 'FEAT-1', 'feat/clair')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '--no-track', '-c', 'feat/clair', 'origin/feat/x']] })
    runActions(behind, result.actions)
    assertMoved(behind, move(behind, 'FEAT-1', 'feat/clair', '--json'), { from: 'feat/x', to: 'feat/clair' })

    const remoteOnly = repositoryWithOrigin()
    branchWith(remoteOnly, 'feat/x', [{ id: 'FEAT-1' }])
    git(remoteOnly, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(remoteOnly, 'switch', '-q', 'main')
    git(remoteOnly, 'branch', '-q', '-D', 'feat/x')
    assert.deepEqual(actionsOf(remoteOnly, 'FEAT-1', 'feat/clair').result, { id: 'FEAT-1', actions: [['switch', '--no-track', '-c', 'feat/clair', 'origin/feat/x']] })
  })

  it('X absent de l’arbre courant et clos dans sa version officielle : la création de t est rendue avec l’avertissement de use ; une fois sur t, move X t refuse [FEAT-119 AC-21]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1', status: 'done' }])
    git(directory, 'switch', '-q', 'main')

    const { result, stderr } = actionsOf(directory, 'FEAT-1', 'feat/clair')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '--no-track', '-c', 'feat/clair', 'feat/x']] })
    assert.match(stderr, /atelier : .*FEAT-1.*clos/)

    runActions(directory, result.actions)
    const spec = specOf(directory, 'FEAT-1')
    const refused = move(directory, 'FEAT-1', 'feat/clair', '--json')
    assertRefused(directory, 'FEAT-1', refused, { spec })
    assert.equal(decisionsOf(directory, 'FEAT-1'), null, 'decisions.md non créé')
    assert.match(refused.output, /clos/)
  })
})

describe('atelier move [t]: a target that does not hold the official version', () => {
  it('t existante, ancêtre de la version officielle : rend la bascule sur t puis l’avance rapide, sans rien écrire ; une fois à jour, move X t s’applique [FEAT-119 AC-22]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/clair')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', 'main')

    const { result } = actionsOf(directory, 'FEAT-1', 'feat/clair')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/clair'], ['merge', '--ff-only', 'feat/x']] })
    runActions(directory, result.actions)
    assertMoved(directory, move(directory, 'FEAT-1', 'feat/clair', '--json'), { from: 'feat/x', to: 'feat/clair' })
  })

  it('t existante qui contient déjà la version officielle : seule la bascule est rendue [FEAT-119 AC-22]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/clair')
    commitCode(directory)
    git(directory, 'switch', '-q', 'main')

    assert.deepEqual(actionsOf(directory, 'FEAT-1', 'feat/clair').result, { id: 'FEAT-1', actions: [['switch', 'feat/clair']] })
  })

  it('t seulement sur le remote : la bascule crée t qui suit sa ref distante [FEAT-119 AC-22]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'update-ref', 'refs/remotes/origin/feat/clair', 'HEAD')
    git(directory, 'switch', '-q', 'main')

    assert.deepEqual(actionsOf(directory, 'FEAT-1', 'feat/clair').result, { id: 'FEAT-1', actions: [['switch', '-c', 'feat/clair', '--track', 'origin/feat/clair']] })
  })

  it('sans cible, branche courante ancêtre de la version officielle (X absent ou en retard) : rend l’avance rapide seule ; une fois à jour, move X s’applique [FEAT-119 AC-22]', () => {
    const absent = makeRepository('main')
    branchWith(absent, 'feat/x', [{ id: 'FEAT-1' }])
    git(absent, 'switch', '-q', '-c', 'feat/y', 'main')
    const { result } = actionsOf(absent, 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'feat/x']] })
    runActions(absent, result.actions)
    assertMoved(absent, move(absent, 'FEAT-1', '--json'), { from: 'feat/x', to: 'feat/y' })

    const late = makeRepository('main')
    branchWith(late, 'feat/x', [{ id: 'FEAT-1' }])
    git(late, 'branch', 'feat/y')
    touchWorkItem(late, 'FEAT-1')
    git(late, 'switch', '-q', 'feat/y')
    assert.deepEqual(actionsOf(late, 'FEAT-1').result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'feat/x']] })
  })

  it('version officielle portée seulement par r/b (b locale en retard) : l’avance rapide vise la ref distante [FEAT-119 AC-22]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/y')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    git(directory, 'switch', '-q', 'feat/y')

    assert.deepEqual(actionsOf(directory, 'FEAT-1').result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'origin/feat/x']] })
    assert.deepEqual(actionsOf(directory, 'FEAT-1', 'feat/y').result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'origin/feat/x']] }, 'la cible courante donnée ne rend pas de bascule')
  })

  it('sans cible, X absent de l’arbre courant et clos dans sa version officielle : l’avance rapide est rendue avec l’avertissement de use [FEAT-119 AC-22]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1', status: 'done' }])
    git(directory, 'switch', '-q', '-c', 'feat/y', 'main')

    const { result, stderr } = actionsOf(directory, 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'feat/x']] })
    assert.match(stderr, /atelier : .*FEAT-1.*clos/)
  })
})
