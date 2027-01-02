import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { describe, it } from 'node:test'
import { atelierBin, atelierRun, commit, commitFiles, draftsWithoutCause, epicPlan, git, headOf, makeRepository, planOf, pointTo, setHeader, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// The rule of the remote (ADR 0028) applied by the commands that read a remote: the remote of a
// branch is the one it tracks, else origin, else the only remote; the default branch is <R>/HEAD,
// else <R>/main, else <R>/master, the local main and master only without any remote. Each case is
// built so that reading `origin`, or a local branch, would give another answer.

const EPIC_BRANCH = 'epic/EPIC-1-x'
const CHILD_BRANCH = 'feat/FEAT-2-x'

function commitAll(directory, subject = 'docs(work-items): chantiers') {
  git(directory, 'add', '-A')
  commit(directory, subject)
}

// A bare repository declared as the remote `name` of `directory`.
function addRemote(directory, name) {
  const bare = temporaryDirectory(`atelier-tec96-${name}-`)
  git(bare, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', name, bare)
}

// Pushes `refspecs` to `name`, then fetches it.
function push(directory, name, ...refspecs) {
  git(directory, 'push', '-q', name, ...refspecs)
  git(directory, 'fetch', '-q', name)
}

// Pushes to `name`/`branch` a commit made on top of `branch` by `change`, without moving the local branch.
function pushAhead(directory, name, branch, change, back = 'main') {
  git(directory, 'switch', '-q', '-c', 'scratch', branch)
  change()
  commitAll(directory, 'docs(work-items): ahead')
  push(directory, name, `scratch:${branch}`)
  git(directory, 'switch', '-q', back)
  git(directory, 'branch', '-q', '-D', 'scratch')
}

// `atelier list --ready --json`, parsed (exit code 0 checked), with its error output.
function ready(directory) {
  const result = atelierWithEnv(directory, {}, 'list', '--ready', '--json')
  assert.equal(result.status, 0, result.output)
  return { ...JSON.parse(result.stdout), stderr: result.output }
}

const ids = (items) => items.map((item) => item.id)

// main: EPIC-1 (integration branch, committed on its own branch from main), its child FEAT-2
// (without TDD, two slices) on CHILD_BRANCH started from the integration branch, pointed to.
function childOfIntegration(directory) {
  git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
  writeWorkItem(directory, { id: 'EPIC-1', relations: { epic_delivery: 'whole' }, files: epicPlan })
  commitAll(directory, 'docs(work-items): [EPIC-1] spec')
  git(directory, 'switch', '-q', '-c', CHILD_BRANCH)
  writeWorkItem(directory, { id: 'FEAT-2', tdd: 'no', relations: { rel_parent: 'EPIC-1' }, files: { 'plan.md': planOf([1, 2], { tdd: 'no' }) } })
  commitAll(directory, 'docs(work-items): [FEAT-2] spec')
  pointTo(directory, 'FEAT-2')
}

// A sibling FIX-`number` delivers code into the local integration branch (merge commit), then `back` is checked out.
function deliverSibling(directory, number, back) {
  git(directory, 'switch', '-q', EPIC_BRANCH)
  git(directory, 'switch', '-q', '-c', `fix/FIX-${number}-x`)
  commitFiles(directory, { [`src/sibling-${number}.mjs`]: `export const sibling = ${number}\n` }, `fix(sibling): [FIX-${number}] deliver`)
  git(directory, 'switch', '-q', EPIC_BRANCH)
  git(directory, 'merge', '-q', '--no-ff', '--no-edit', `fix/FIX-${number}-x`)
  git(directory, 'switch', '-q', back)
}

describe('list --ready reads the remote of the rule', () => {
  it('branche de référence lue sur l’unique remote, sans origin, en avance sur le main local [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FIX-10', status: 'draft' })
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft', relations: { rel_depends_on: 'FIX-10' } })
    commitAll(directory)
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main')
    pushAhead(directory, 'upstream', 'main', () => writeWorkItem(directory, { id: 'FIX-10', status: 'done' }))

    const result = ready(directory)
    assert.ok(ids(draftsWithoutCause(result)).includes('FEAT-3'), JSON.stringify(result))
  })

  it('un remote sans HEAD, main ni master : branche de référence introuvable, le main local n’en tient pas lieu, le message nomme le remote [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    // TEC-99 unknown: judging FEAT-3 on the local main would give it a cause.
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft', relations: { rel_depends_on: 'TEC-99' } })
    commitAll(directory)
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main:trunk')

    const result = ready(directory)
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-3'], JSON.stringify(result))
    assert.match(result.stderr, /upstream\/main/)
    assert.doesNotMatch(result.stderr, /origin/)
  })

  it('branche d’intégration lue sur le remote qu’elle suit, pas sur origin [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: EPIC_BRANCH } })
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FIX-4' } })
    writeWorkItem(directory, { id: 'FIX-4', status: 'signed', files: { 'plan.md': '# Plan\n' } })
    commitAll(directory)
    addRemote(directory, 'origin')
    addRemote(directory, 'fork')
    push(directory, 'origin', 'main')
    git(directory, 'branch', '-q', EPIC_BRANCH)
    push(directory, 'origin', EPIC_BRANCH)
    git(directory, 'push', '-q', '-u', 'fork', EPIC_BRANCH)
    pushAhead(directory, 'fork', EPIC_BRANCH, () => writeWorkItem(directory, { id: 'FIX-4', status: 'done', files: { 'plan.md': '# Plan\n' }, relations: { branch: '' } }))

    const result = ready(directory)
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-2'], JSON.stringify(result))
  })
})

describe('check-commits reads the remote of the rule', () => {
  it('branche d’intégration seulement sur l’unique remote, sans origin : elle sert de base [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main')
    childOfIntegration(directory)
    push(directory, 'upstream', EPIC_BRANCH)
    git(directory, 'branch', '-q', '-D', EPIC_BRANCH)
    commit(directory, 'feat(own): [FEAT-2] own code')

    const result = atelierRun(directory, 'check-commits')
    assert.equal(result.status, 0, result.output)
  })

  it('branche d’intégration divergée de l’unique remote : le message de synchronisation nomme ce remote [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main')
    childOfIntegration(directory)
    pushAhead(directory, 'upstream', EPIC_BRANCH, () => {}, CHILD_BRANCH)
    git(directory, 'switch', '-q', EPIC_BRANCH)
    commit(directory, 'docs(work-items): [EPIC-1] local side')
    git(directory, 'switch', '-q', CHILD_BRANCH)

    const result = atelierRun(directory, 'check-commits')
    assert.equal(result.status, 1, result.output)
    assert.match(result.output, /git merge --no-edit upstream\/epic\/EPIC-1-x/)
    assert.doesNotMatch(result.output, /origin/)
  })

  it('plusieurs remotes sans origin ni suivi : refus qui nomme les remotes et la façon de trancher [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'alpha')
    addRemote(directory, 'beta')
    push(directory, 'alpha', 'main')
    push(directory, 'beta', 'main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-12-x')
    writeWorkItem(directory, { id: 'FEAT-12', tdd: 'no' })
    commitAll(directory, 'docs(work-items): [FEAT-12] spec draft')
    pointTo(directory, 'FEAT-12')

    const result = atelierRun(directory, 'check-commits')
    assert.equal(result.status, 1, result.output)
    assert.match(result.output, /alpha/)
    assert.match(result.output, /beta/)
    assert.match(result.output, /git remote rename/)
    const status = atelierRun(directory, 'status', '--json')
    assert.equal(status.status, 0, status.output)
  })
})

describe('set-reviewed reads the remote of the rule', () => {
  it('branche d’intégration lue sur le remote qu’elle suit, pas sur origin ni sur celui de la branche courante [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    addRemote(directory, 'fork')
    push(directory, 'origin', 'main')
    push(directory, 'fork', 'main')
    childOfIntegration(directory)
    git(directory, 'push', '-q', '-u', 'origin', CHILD_BRANCH)
    git(directory, 'switch', '-q', EPIC_BRANCH)
    push(directory, 'origin', EPIC_BRANCH)
    git(directory, 'push', '-q', '-u', 'fork', EPIC_BRANCH)
    const before = git(directory, 'rev-parse', 'HEAD').trim()
    deliverSibling(directory, 5, CHILD_BRANCH)
    push(directory, 'fork', EPIC_BRANCH)
    git(directory, 'branch', '-q', '-f', EPIC_BRANCH, before)
    git(directory, 'merge', '-q', '--no-edit', `fork/${EPIC_BRANCH}`)

    // The sibling's code comes from fork/<integration branch>: the slice has no code of its own.
    const result = atelierRun(directory, 'set-reviewed')
    assert.notEqual(result.status, 0, result.output)
    assert.match(result.output, /tranche vide/i)
  })
})

describe('close-check reads the remote of the rule', () => {
  it('SPIKE sans parent, branche par défaut seulement sur l’unique remote, sans origin : elle sert de base [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    commitFiles(directory, { 'src/kept.mjs': 'export const kept = 1\n' }, 'chore: project')
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main')
    git(directory, 'switch', '-q', '-c', 'spike/SPIKE-20-x')
    writeWorkItem(directory, { id: 'SPIKE-20', tdd: 'no' })
    commitAll(directory, 'docs(work-items): [SPIKE-20] spec')
    pointTo(directory, 'SPIKE-20')
    git(directory, 'branch', '-q', '-D', 'main')
    commitFiles(directory, { 'src/explore.mjs': 'export const explore = 1\n' }, 'chore: explore')
    setHeader(directory, 'SPIKE-20', { reviewed_commit: headOf(directory) })
    commitFiles(directory, { 'src/explore.mjs': null }, 'chore: remove exploration code')

    const result = atelierRun(directory, 'close-check')
    assert.equal(result.status, 0, result.output)
  })
})

describe('default branch read on the remote of the rule (atelier base)', () => {
  it('désignée par <R>/HEAD de l’unique remote, sans origin, plutôt que par le main local [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-1' })
    commitAll(directory)
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main')
    git(directory, 'switch', '-q', '-c', 'develop')
    commit(directory, 'chore: develop')
    push(directory, 'upstream', 'develop')
    git(directory, 'switch', '-q', 'main')
    git(directory, 'branch', '-q', '-D', 'develop')
    git(directory, 'remote', 'set-head', 'upstream', 'develop')

    const result = atelierWithEnv(directory, {}, 'base', '--json', '--parent', 'EPIC-1')
    assert.equal(result.status, 0, result.output)
    const { base } = JSON.parse(result.stdout)
    assert.equal(base.branch, 'develop')
    assert.equal(base.remote, 'upstream')
    assert.equal(base.ref, 'upstream/develop')
  })

  it('un remote sans HEAD, main ni master : branche par défaut inconnue malgré le main local, le message nomme les candidats sur ce remote [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-1' })
    commitAll(directory)
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main:trunk')

    const result = atelierWithEnv(directory, {}, 'base', '--json', '--parent', 'EPIC-1')
    assert.equal(result.status, 0, result.output)
    const { base } = JSON.parse(result.stdout)
    assert.equal(base.ref, null)
    assert.equal(base.error.reason, 'default-branch-unknown')
    assert.match(base.error.message, /upstream\/main/)
    assert.doesNotMatch(base.error.message, /origin/)
  })

  it('new-tests : branche par défaut inconnue sur l’unique remote, le message nomme ce remote [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main:trunk')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-20-x')
    writeWorkItem(directory, { id: 'FEAT-20', tdd: 'yes', files: { 'plan.md': planOf([1, 2]) } })
    commitAll(directory, 'docs(work-items): [FEAT-20] spec')
    pointTo(directory, 'FEAT-20')

    const result = atelierWithEnv(directory, {}, 'new-tests', '--json')
    assert.notEqual(result.status, 0, result.output)
    const { error } = JSON.parse(result.stdout)
    assert.equal(error.reason, 'default-branch-unknown')
    assert.match(error.message, /upstream/)
    assert.doesNotMatch(error.message, /origin/)
  })
})

describe('several remotes without a choice: the commands that judge refuse', () => {
  it('check-commits : branche d’intégration locale sans suivi, plusieurs remotes sans origin : refus qui nomme les remotes, pas de jugement sur la locale [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'alpha')
    addRemote(directory, 'beta')
    push(directory, 'alpha', 'main')
    push(directory, 'beta', 'main')
    childOfIntegration(directory)
    commit(directory, 'feat(own): [FEAT-2] own code')

    const result = atelierRun(directory, 'check-commits')
    assert.equal(result.status, 1, result.output)
    assert.match(result.output, /alpha/)
    assert.match(result.output, /beta/)
    assert.match(result.output, /git remote rename/)
  })

  it('list --ready : branche d’intégration sans remote choisi, le chantier qui en dépend n’est pas jugé prêt et le message nomme les remotes [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: EPIC_BRANCH } })
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FIX-4' } })
    writeWorkItem(directory, { id: 'FIX-4', status: 'signed', files: { 'plan.md': '# Plan\n' } })
    commitAll(directory)
    addRemote(directory, 'alpha')
    addRemote(directory, 'beta')
    push(directory, 'alpha', 'main')
    push(directory, 'beta', 'main')
    // FIX-4 not done in the local integration branch: reading it without a chosen remote would give FEAT-2 a cause.
    git(directory, 'branch', '-q', EPIC_BRANCH)

    const result = ready(directory)
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-2'], JSON.stringify(result))
    assert.match(result.stderr, /alpha/)
    assert.match(result.stderr, /beta/)
  })

  it('close-follow-up : branche par défaut inconnue (plusieurs remotes sans origin), ne ferme rien et nomme les remotes [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    const report = '# Bilan : essai\n\n## 6. Dette assumée\n- une limite.\n\n## 7. Suites\n- F1 : relire\n\n## 8. Verdict de revue\nok\n'
    writeWorkItem(directory, { id: 'FIX-22', status: 'done', relations: { done_at: '2026-11-20' }, files: { 'report.md': report } })
    commitAll(directory)
    addRemote(directory, 'alpha')
    addRemote(directory, 'beta')
    push(directory, 'alpha', 'main')
    push(directory, 'beta', 'main')
    const before = git(directory, 'rev-parse', 'HEAD').trim()

    const result = spawnSync(process.execPath, [atelierBin, 'close-follow-up', 'FIX-22/F1', 'dismissed'], {
      cwd: directory,
      encoding: 'utf8',
      input: 'plus utile',
      env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
    })
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`
    assert.equal(result.status, 1, output)
    assert.match(output, /alpha/)
    assert.match(output, /beta/)
    assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=all'), '', output)
    assert.equal(git(directory, 'rev-parse', 'HEAD').trim(), before)
  })
})

describe('base and new-tests: no remote chosen, or a remote without <R>/HEAD', () => {
  it('base : branche par défaut sans remote choisi, la branche courante en suit un : refus qui ne conseille que le renommage [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-1' })
    commitAll(directory)
    addRemote(directory, 'alpha')
    addRemote(directory, 'beta')
    git(directory, 'push', '-q', '-u', 'alpha', 'main')
    push(directory, 'beta', 'main')

    const result = atelierWithEnv(directory, {}, 'base', '--json', '--parent', 'EPIC-1')
    assert.equal(result.status, 0, result.output)
    const { base } = JSON.parse(result.stdout)
    assert.equal(base.ref, null)
    assert.match(base.error.message, /alpha/)
    assert.match(base.error.message, /beta/)
    assert.match(base.error.message, /git remote rename/)
    assert.doesNotMatch(base.error.message, /set-upstream/)
  })

  it('new-tests : branche d’intégration sans remote choisi (plusieurs remotes sans origin ni suivi), motif remote-unchosen [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'alpha')
    addRemote(directory, 'beta')
    push(directory, 'alpha', 'main')
    push(directory, 'beta', 'main')
    childOfIntegration(directory)

    const result = atelierWithEnv(directory, {}, 'new-tests', '--json')
    assert.notEqual(result.status, 0, result.output)
    const { error } = JSON.parse(result.stdout)
    assert.equal(error.reason, 'remote-unchosen')
    assert.match(error.message, /alpha/)
    assert.match(error.message, /beta/)
  })

  it('base : unique remote sans <R>/HEAD (retiré), branche par défaut <R>/main, sans main local [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-1' })
    commitAll(directory)
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main')
    git(directory, 'remote', 'set-head', 'upstream', '-d')
    git(directory, 'switch', '-q', '-c', 'work')
    git(directory, 'branch', '-q', '-D', 'main')

    const result = atelierWithEnv(directory, {}, 'base', '--json', '--parent', 'EPIC-1')
    assert.equal(result.status, 0, result.output)
    const { base } = JSON.parse(result.stdout)
    assert.equal(base.branch, 'main')
    assert.equal(base.ref, 'upstream/main')
  })
})
