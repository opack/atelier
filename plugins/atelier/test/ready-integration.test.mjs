import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { causesOf, commit, draftsWithCauses, draftsWithoutCause, git, makeRepository, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// `atelier list --ready` for work items whose base is the integration branch of an ancestor EPIC:
// the more advanced of its local and remote-tracking refs, the committed tree of HEAD when it is the
// current branch, `base-unavailable` when it has diverged or is missing, and the fallback on the
// reference branch (`base-fallback`) when the base cannot be found from `rel_parent`.

const EPIC_BRANCH = 'epic/EPIC-1-x'
const LOCAL_EPIC = `refs/heads/${EPIC_BRANCH}`
const REMOTE_EPIC = `refs/remotes/origin/${EPIC_BRANCH}`
const INTEGRATION = { epic_delivery: 'whole', branch: EPIC_BRANCH }
const PLAN = { 'plan.md': '# Plan\n' }

function commitAll(directory, subject = 'docs(work-items): chantiers') {
  git(directory, 'add', '-A')
  commit(directory, subject)
}

function run(directory, ...cliArguments) {
  return atelierWithEnv(directory, {}, 'list', '--ready', ...cliArguments)
}

// `atelier list --ready --json`, parsed (exit code 0 checked).
function ready(directory) {
  const result = run(directory, '--json')
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout)
}

const ids = (items) => items.map((item) => item.id)
const hashOf = (directory, ref) => git(directory, 'rev-parse', ref).trim()

// Commits `specs` on `branch` (created from `from` when given), then checks out `back`.
function commitOn(directory, branch, specs, { from = null, back = 'main' } = {}) {
  git(directory, 'switch', '-q', ...(from ? ['-c', branch, from] : [branch]))
  specs.forEach((spec) => writeWorkItem(directory, spec))
  commitAll(directory, `docs(work-items): ${branch}`)
  git(directory, 'switch', '-q', back)
}

// Points `ref` at `hash`, or deletes it when `hash` is null.
function setRef(directory, ref, hash) {
  if (hash) {
    git(directory, 'update-ref', ref, hash)
  } else {
    git(directory, 'update-ref', '-d', ref)
  }
}

describe('dependencies judged in the integration branch of an ancestor EPIC', () => {
  it('done dans la branche d’intégration seulement : livrée pour ses enfants, même par un sous-EPIC ; done dans main seulement : pas dans leur base [FEAT-86 AC-4]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-1', relations: INTEGRATION })
    writeWorkItem(directory, { id: 'EPIC-5', relations: { rel_parent: 'EPIC-1' } })
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FIX-4' } })
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft', relations: { rel_parent: 'EPIC-5', rel_depends_on: 'FIX-4' } })
    writeWorkItem(directory, { id: 'FIX-6', status: 'draft', relations: { rel_depends_on: 'FIX-4' } })
    writeWorkItem(directory, { id: 'FEAT-8', status: 'draft', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FIX-7' } })
    writeWorkItem(directory, { id: 'FIX-9', status: 'draft', relations: { rel_depends_on: 'FIX-7' } })
    writeWorkItem(directory, { id: 'FIX-4', status: 'signed', files: PLAN })
    writeWorkItem(directory, { id: 'FIX-7', status: 'signed', files: PLAN })
    commitAll(directory)
    commitOn(directory, EPIC_BRANCH, [{ id: 'FIX-4', status: 'done', files: PLAN }], { from: 'main' })
    writeWorkItem(directory, { id: 'FIX-7', status: 'done', files: PLAN })
    commitAll(directory, 'docs(work-items): FIX-7 done')

    const result = ready(directory)
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-2', 'FEAT-3', 'FIX-9'])
    assert.deepEqual(ids(draftsWithCauses(result)), ['FIX-6', 'FEAT-8'])
    assert.deepEqual(causesOf(result, 'FIX-6'), [{ cause: 'not-in-base', dependency: 'FIX-4', status: 'done', branches: [EPIC_BRANCH], uncommitted: false }])
    assert.deepEqual(causesOf(result, 'FEAT-8'), [{ cause: 'not-in-base', dependency: 'FIX-7', status: 'done', branches: ['main'], uncommitted: false }])
  })

  describe('local or remote-tracking ref of the integration branch', () => {
    // main: EPIC-1 (integration branch), FEAT-2 its child depending on FIX-4 (signed). Commits of
    // the integration branch: `base` (FIX-4 signed), `done` (FIX-4 done, on top of base) and `other`
    // (on top of base, diverging from done). The integration branch refs are then set per case.
    function world() {
      const directory = makeRepository('main')
      git(directory, 'remote', 'add', 'origin', directory)
      git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
      writeWorkItem(directory, { id: 'EPIC-1', relations: INTEGRATION })
      writeWorkItem(directory, { id: 'FEAT-2', status: 'draft', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FIX-4' } })
      writeWorkItem(directory, { id: 'FIX-4', status: 'signed', files: PLAN })
      commitAll(directory)
      const base = hashOf(directory, 'main')
      commitOn(directory, EPIC_BRANCH, [{ id: 'FIX-4', status: 'done', files: PLAN }], { from: 'main' })
      const done = hashOf(directory, EPIC_BRANCH)
      git(directory, 'switch', '-q', '-c', 'scratch', base)
      commit(directory, 'chore: other')
      const other = hashOf(directory, 'scratch')
      git(directory, 'switch', '-q', 'main')
      git(directory, 'branch', '-q', '-D', 'scratch')
      return { directory, commits: { base, done, other } }
    }

    const readyCases = [
      ['locale seule', { local: 'done', remote: null }],
      ['distante seule (clone)', { local: null, remote: 'done' }],
      ['locale en avance sur la distante', { local: 'done', remote: 'base' }],
      ['distante en avance sur la locale', { local: 'base', remote: 'done' }],
    ]
    for (const [name, refs] of readyCases) {
      it(`${name} : la plus avancée est lue, la dépendance y est livrée [FEAT-86 AC-4]`, () => {
        const { directory, commits } = world()
        setRef(directory, LOCAL_EPIC, commits[refs.local])
        setRef(directory, REMOTE_EPIC, commits[refs.remote])

        const result = ready(directory)
        assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-2'], JSON.stringify(result))
        assert.deepEqual(result.blocked, [])
      })
    }

    it('branche d’intégration divergée de sa distante : brouillon, seule cause base indisponible (diverged), l’action en texte [FEAT-86 AC-4]', () => {
      const { directory, commits } = world()
      setRef(directory, REMOTE_EPIC, commits.other)

      assert.deepEqual(causesOf(ready(directory), 'FEAT-2'), [{ cause: 'base-unavailable', branch: EPIC_BRANCH, reason: 'diverged' }])
      const text = run(directory)
      assert.equal(text.status, 0, text.output)
      assert.match(text.stdout, /^\s+base indisponible : .*epic\/EPIC-1-x.*git merge --no-edit origin\/epic\/EPIC-1-x/m)
    })

    it('branche d’intégration ni locale ni distante : brouillon, seule cause base indisponible (missing), l’action en texte [FEAT-86 AC-4]', () => {
      const { directory } = world()
      setRef(directory, LOCAL_EPIC, null)

      assert.deepEqual(causesOf(ready(directory), 'FEAT-2'), [{ cause: 'base-unavailable', branch: EPIC_BRANCH, reason: 'missing' }])
      const text = run(directory)
      assert.equal(text.status, 0, text.output)
      assert.match(text.stdout, /^\s+base indisponible : .*epic\/EPIC-1-x.*git fetch/m)
    })
  })

  describe('parent that fixes the base', () => {
    it('version montrée sans parent, une autre version rattachée à l’EPIC : base prise du parent de l’union [FEAT-86 AC-4]', () => {
      const directory = makeRepository('main')
      writeWorkItem(directory, { id: 'EPIC-1', relations: INTEGRATION })
      writeWorkItem(directory, { id: 'TEC-91', status: 'draft', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FIX-4' } })
      writeWorkItem(directory, { id: 'FIX-4', status: 'signed', files: PLAN })
      commitAll(directory)
      commitOn(directory, EPIC_BRANCH, [{ id: 'FIX-4', status: 'done', files: PLAN }], { from: 'main' })
      commitOn(directory, 'tec/TEC-91-x', [{ id: 'TEC-91', status: 'draft', relations: { rel_depends_on: 'FIX-4' } }], { from: 'main' })

      const result = ready(directory)
      assert.deepEqual(ids(draftsWithoutCause(result)), ['TEC-91'], JSON.stringify(result))
      assert.equal(draftsWithoutCause(result)[0].location, 'tec/TEC-91-x', 'version montrée : celle de sa branche')
      assert.deepEqual(draftsWithoutCause(result)[0].parent, [], 'parent de la version montrée')
    })

    it('versions aux parents différents : base prise du parent de la version montrée [FEAT-86 AC-4]', () => {
      const directory = makeRepository('main')
      writeWorkItem(directory, { id: 'EPIC-1', relations: INTEGRATION })
      writeWorkItem(directory, { id: 'EPIC-2' })
      writeWorkItem(directory, { id: 'TEC-91', status: 'draft', relations: { rel_parent: 'EPIC-2', rel_depends_on: 'FIX-4' } })
      writeWorkItem(directory, { id: 'FIX-4', status: 'signed', files: PLAN })
      commitAll(directory)
      commitOn(directory, EPIC_BRANCH, [{ id: 'FIX-4', status: 'done', files: PLAN }], { from: 'main' })
      commitOn(directory, 'tec/TEC-91-x', [{ id: 'TEC-91', status: 'draft', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FIX-4' } }], { from: 'main' })

      const result = ready(directory)
      assert.deepEqual(ids(draftsWithoutCause(result)), ['TEC-91'], JSON.stringify(result))
      assert.equal(draftsWithoutCause(result)[0].location, 'tec/TEC-91-x', 'version montrée : celle de sa branche')
      assert.deepEqual(draftsWithoutCause(result)[0].parent, ['EPIC-1'])
    })
  })
})

describe('integration branch checked out', () => {
  it('branche d’intégration courante jamais poussée : base existante, lue dans l’arbre commité de HEAD, jamais sur le disque [FEAT-86 AC-5]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-1', relations: INTEGRATION })
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FIX-4' } })
    writeWorkItem(directory, { id: 'FIX-4', status: 'signed', files: PLAN })
    commitAll(directory)
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'FIX-4', status: 'done', files: PLAN })

    assert.deepEqual(causesOf(ready(directory), 'FEAT-2'), [{ cause: 'not-in-base', dependency: 'FIX-4', status: 'done', branches: [], uncommitted: true }])
    assert.match(run(directory).stdout, /^\s+FIX-4 : livrée mais pas dans la branche de base \(done sur le disque, pas commitée\)$/m)
    commitAll(directory, 'docs(work-items): FIX-4 done')
    assert.deepEqual(ids(draftsWithoutCause(ready(directory))), ['FEAT-2'])
  })
})

describe('integration branch checked out, ahead of its remote-tracking ref', () => {
  it('dépendance done commitée sur la branche d’intégration courante, pas encore poussée : livrée, la ref locale est lue [FEAT-86 AC-4, AC-5]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-1', relations: INTEGRATION })
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FIX-4' } })
    writeWorkItem(directory, { id: 'FIX-4', status: 'signed', files: PLAN })
    commitAll(directory)
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    setRef(directory, REMOTE_EPIC, hashOf(directory, 'main'))
    writeWorkItem(directory, { id: 'FIX-4', status: 'done', files: PLAN })
    commitAll(directory, 'docs(work-items): FIX-4 done')

    const result = ready(directory)
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-2'], JSON.stringify(result))
    assert.deepEqual(result.blocked, [])
  })
})

describe('reference branch not found', () => {
  it('liste partielle : les chantiers à base d’intégration sont jugés, les autres non, code 0 [FEAT-86 AC-7]', () => {
    const directory = makeRepository('trunk')
    writeWorkItem(directory, { id: 'EPIC-1', relations: INTEGRATION })
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FIX-4' } })
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft' })
    writeWorkItem(directory, { id: 'FIX-4', status: 'signed', files: PLAN })
    commitAll(directory)
    commitOn(directory, EPIC_BRANCH, [{ id: 'FIX-4', status: 'done', files: PLAN }], { from: 'trunk', back: 'trunk' })

    const result = ready(directory)
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-2', 'FEAT-3'])
    assert.deepEqual(result.blocked, [])
    assert.deepEqual(result.warnings, [{ code: 'no-reference-branch' }])
    const text = run(directory)
    assert.equal(text.status, 0, text.output)
    assert.match(text.stderr, /branche de référence/)
    assert.match(text.stdout, /^Brouillons\nFEAT-2 .*\nFEAT-3 /m)
    assert.doesNotMatch(text.stdout, /Aucun chantier/)
  })
})

describe('fallback of the base on the reference branch', () => {
  it('parent introuvable ou cycle rel_parent : jugé sur la branche de référence, repli signalé (base-fallback) [FEAT-86 AC-8]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-5', relations: { rel_parent: 'EPIC-6' } })
    writeWorkItem(directory, { id: 'EPIC-6', relations: { rel_parent: 'EPIC-5' } })
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft', relations: { rel_parent: 'EPIC-98', rel_depends_on: 'FIX-4' } })
    writeWorkItem(directory, { id: 'FEAT-7', status: 'draft', relations: { rel_parent: 'EPIC-5', rel_depends_on: 'FIX-4' } })
    writeWorkItem(directory, { id: 'FIX-4', status: 'done', files: PLAN })
    commitAll(directory)

    const json = run(directory, '--json')
    assert.equal(json.status, 0, json.output)
    const result = JSON.parse(json.stdout)
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-2', 'FEAT-7'])
    const byId = (left, right) => left.id.localeCompare(right.id)
    assert.deepEqual([...result.warnings].sort(byId), [
      { code: 'base-fallback', id: 'FEAT-2', reason: 'parent-not-found', parent: 'EPIC-98' },
      { code: 'base-fallback', id: 'FEAT-7', reason: 'parent-cycle', parent: 'EPIC-5' },
    ])
    const text = run(directory)
    assert.equal(text.status, 0, text.output)
    assert.match(text.stderr, /FEAT-2.*EPIC-98|EPIC-98.*FEAT-2/)
    assert.match(text.stderr, /FEAT-7.*cycle|cycle.*FEAT-7/)
  })

  it('repli signalé même sans branche de référence, le chantier n’étant alors pas jugé [FEAT-86 AC-8]', () => {
    const directory = makeRepository('trunk')
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft', relations: { rel_parent: 'EPIC-98' } })
    commitAll(directory)

    const result = ready(directory)
    assert.deepEqual(result.ready, [])
    assert.deepEqual(result.blocked, [])
    const codes = result.warnings.map((warning) => warning.code).sort()
    assert.deepEqual(codes, ['base-fallback', 'no-reference-branch'])
  })
})

describe('integration branch not named after the directory of its EPIC', () => {
  it('la dépendance se juge dans la branche que déclare l’EPIC [FEAT-152 AC-12]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-1', relations: { ...INTEGRATION, branch: 'epic/crm' } })
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FIX-4' } })
    writeWorkItem(directory, { id: 'FIX-4', status: 'signed', files: PLAN })
    commitAll(directory)
    commitOn(directory, 'epic/crm', [{ id: 'FIX-4', status: 'done', files: PLAN }], { from: 'main' })

    assert.deepEqual(ids(draftsWithoutCause(ready(directory))), ['FEAT-2'])
  })
})
