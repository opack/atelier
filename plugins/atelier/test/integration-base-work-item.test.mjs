import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertLine, atelierOk, commitFiles, git, planNotAccepted, planOf, pointTo, writeWorkItem } from './helpers.mjs'
import { atelierRun } from './helpers.mjs'
import { assertNamesPlan, UNKNOWN_FIELD, withUnknownField } from './helpers-plan-unreadable.mjs'
import { advanceRemoteBranch, baseOf, baseOfWorkItem, jsonOf, repositoryWithBases, startWork, unavailableMessage } from './helpers-base.mjs'

// The base of a work item, the first rule that applies: its own `branch_base`, what its closest ancestor EPIC
// that fixes a base gives (its branch when it is delivered as a whole, else its `branch_base`), the base of the
// project. A base that cannot be read is never replaced by that of the next rule.

const PROJECT = { branchBase: 'dev' }
const RELEASE = { branch: 'release/1.x', remote: 'origin', ref: 'origin/release/1.x', error: null }

const statusOf = (directory) => jsonOf(directory, 'status', '--json').workItem

// Checks the ref of the base of each work item: { id: ref }.
function assertBaseRefs(directory, expected) {
  const refs = Object.keys(expected).map((id) => [id, baseOfWorkItem(directory, id).ref])
  assert.deepEqual(Object.fromEntries(refs), expected)
}

describe('base declared by a work item', () => {
  it('base --json et status --json donnent sa branch_base, pas la base du projet [FEAT-152 AC-5]', () => {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [{ id: 'FEAT-3', relations: { branch_base: 'release/1.x' } }] })
    startWork(directory, { start: 'origin/release/1.x', id: 'FEAT-3' })

    const { base, mergeBase } = baseOf(directory)
    assert.deepEqual(base, RELEASE)
    assert.equal(mergeBase, git(directory, 'rev-parse', 'origin/release/1.x').trim())
    assert.equal(statusOf(directory).baseBranch, 'release/1.x')
  })

  it('un correctif déjà fusionné dans sa base ne compte pas dans le chantier [FEAT-152 AC-5]', () => {
    const directory = repositoryWithBases({ config: PROJECT })
    startWork(directory, { start: 'origin/release/1.x', branch: 'fix/FIX-1-x' })
    commitFiles(directory, { 'src/first.mjs': 'export const first = 1\n' }, 'fix(app): [FIX-1] first')
    git(directory, 'update-ref', 'refs/remotes/origin/release/1.x', 'HEAD')

    startWork(directory, { start: 'origin/release/1.x', branch: 'fix/FIX-2-x' })
    writeWorkItem(directory, { id: 'FIX-2', relations: { branch_base: 'release/1.x' }, files: { 'plan.md': planOf([1, 2]) } })
    commitFiles(directory, {}, 'docs(work-items): [FIX-2] spec')
    pointTo(directory, 'FIX-2')
    assert.equal(statusOf(directory).codeCommitted, false)

    commitFiles(directory, { 'src/second.mjs': 'export const second = 2\n' }, 'fix(app): [FIX-2] second')
    assert.equal(statusOf(directory).codeCommitted, true)
    const netDiff = git(directory, 'diff', '--name-only', baseOf(directory).mergeBase, 'HEAD', '--', 'src').trim()
    assert.equal(netDiff, 'src/second.mjs')
  })

  it('absente du remote, la sienne ou celle de son EPIC, elle est signalée avec le git fetch à lancer, sans prendre la règle suivante [FEAT-152 AC-5, AC-6]', () => {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [
      { id: 'EPIC-1', relations: { branch_base: 'release/2.x' } },
      { id: 'FEAT-2', relations: { rel_parent: 'EPIC-1' } },
      { id: 'FEAT-3', relations: { branch_base: 'release/2.x' } },
    ] })
    startWork(directory)
    for (const id of ['FEAT-2', 'FEAT-3']) {
      pointTo(directory, id)
      const reportsMissing = [/\bbranch_base\b/, /release\/2\.x/, /git fetch origin\b/]
      assertLine(unavailableMessage(baseOf(directory)), reportsMissing, id)
      assertLine(atelierOk(directory, 'status'), reportsMissing, `status de ${id}`)
    }
  })

  it('une branch_base qui n’est pas un nom de branche est signalée, sans git fetch à lancer [FEAT-152 AC-5]', () => {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [
      { id: 'FEAT-2', relations: { branch_base: 'dev..x' } },
      { id: 'FEAT-3', relations: { branch_base: '-dev' } },
    ] })
    startWork(directory)

    for (const [id, declared] of [['FEAT-2', /dev\.\.x/], ['FEAT-3', /-dev/]]) {
      pointTo(directory, id)
      const message = unavailableMessage(baseOf(directory))
      assertLine(message, [/\bbranch_base\b/, declared], id)
      assert.doesNotMatch(message, /git fetch/, id)
    }
  })

  // Its base may have been deleted once delivered (ADR 0081).
  it('status ne signale pas la base disparue d’un chantier clos [FEAT-152 AC-5]', () => {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [{ id: 'FEAT-3', status: 'done', relations: { branch_base: 'release/2.x' } }] })
    startWork(directory, { id: 'FEAT-3' })

    const output = atelierOk(directory, 'status')
    assert.match(output, /FEAT-3/)
    assert.doesNotMatch(output, /branch_base|release\/2\.x|git fetch/)
  })
})

describe('base asked for a work item to open', () => {
  // EPIC-1 is delivered lot by lot, EPIC-2 as a whole.
  const repositoryWithEpics = () => repositoryWithBases({ config: PROJECT, workItems: [
    { id: 'EPIC-1', relations: { branch_base: 'main' } },
    { id: 'EPIC-2', relations: { epic_delivery: 'whole', branch: 'epic/crm' } },
  ] })

  // Under EPIC-2 too: check-spec and the signature are what refuse a base declared there.
  it('--branch-base donne la base demandée, avant celle du projet ou d’un EPIC, quelle que soit sa livraison [FEAT-152 AC-11]', () => {
    const directory = repositoryWithEpics()
    for (const parentOptions of [['--no-parent'], ['--parent', 'EPIC-1'], ['--parent', 'EPIC-2']]) {
      const { base, mergeBase } = baseOf(directory, ...parentOptions, '--branch-base', 'release/1.x')
      assert.deepEqual(base, RELEASE, parentOptions.join(' '))
      assert.equal(mergeBase, git(directory, 'merge-base', 'HEAD', 'origin/release/1.x').trim())
    }
  })

  it('une base demandée absente du remote est signalée avec le git fetch à lancer, sans prendre celle du projet [FEAT-152 AC-11]', () => {
    const report = baseOf(repositoryWithEpics(), '--no-parent', '--branch-base', 'release/2.x')
    assertLine(unavailableMessage(report), [/release\/2\.x/, /git fetch origin\b/])
  })

  it('--branch-base sans nom de branche est refusé avec l’usage [FEAT-152 AC-11]', () => {
    const { status, output } = atelierRun(repositoryWithEpics(), 'base', '--json', '--branch-base', '--no-parent')
    assert.equal(status, 1, output)
    assertLine(output, [/^Usage : atelier base --json/, /--branch-base/])
  })
})

describe('base given by the ancestor EPICs', () => {
  it('un EPIC lot par lot donne sa branch_base à l’enfant qui n’en déclare pas ; celle de l’enfant l’emporte [FEAT-152 AC-6]', () => {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [
      { id: 'EPIC-1', relations: { epic_delivery: 'by_lot', branch_base: 'release/1.x' } },
      { id: 'FEAT-2', relations: { rel_parent: 'EPIC-1', branch_base: '' } },
      { id: 'FEAT-3', relations: { rel_parent: 'EPIC-1', branch_base: 'main' } },
      { id: 'FEAT-4' },
    ] })
    startWork(directory)

    assertBaseRefs(directory, {
      'EPIC-1': 'origin/release/1.x',
      'FEAT-2': 'origin/release/1.x',
      'FEAT-3': 'origin/main',
      'FEAT-4': 'origin/dev',
    })
    assert.deepEqual(baseOf(directory, '--parent', 'EPIC-1').base, RELEASE, 'enfant à ouvrir')
  })

  it('un EPIC livré d’un bloc garde sa branch_base pour lui et donne sa branche à ses enfants [FEAT-152 AC-7]', () => {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [
      { id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: 'epic/EPIC-1-x', branch_base: 'release/1.x' } },
      { id: 'FEAT-2', relations: { rel_parent: 'EPIC-1' } },
    ] })
    advanceRemoteBranch(directory, 'origin', 'epic/EPIC-1-x', 'origin/release/1.x')
    startWork(directory)

    assertBaseRefs(directory, { 'EPIC-1': 'origin/release/1.x', 'FEAT-2': 'origin/epic/EPIC-1-x' })
  })

  it('parmi des EPIC imbriqués, le plus proche qui fixe une base l’emporte, qu’il soit livré lot par lot ou d’un bloc [FEAT-152 AC-7]', () => {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [
      { id: 'EPIC-1', relations: { branch_base: 'release/1.x' } },
      { id: 'EPIC-2', relations: { rel_parent: 'EPIC-1' } },
      { id: 'EPIC-3', relations: { rel_parent: 'EPIC-1', branch_base: 'main' } },
      { id: 'EPIC-4', relations: { rel_parent: 'EPIC-1', epic_delivery: 'whole', branch: 'epic/EPIC-4-x' } },
      { id: 'FEAT-5', relations: { rel_parent: 'EPIC-2' } },
      { id: 'FEAT-6', relations: { rel_parent: 'EPIC-3' } },
      { id: 'FEAT-7', relations: { rel_parent: 'EPIC-4' } },
    ] })
    advanceRemoteBranch(directory, 'origin', 'epic/EPIC-4-x', 'origin/release/1.x')
    startWork(directory)

    assertBaseRefs(directory, {
      'FEAT-5': 'origin/release/1.x',
      'FEAT-6': 'origin/main',
      'FEAT-7': 'origin/epic/EPIC-4-x',
    })
  })
})

describe('base of the children of an unreadable EPIC', () => {
  // [key at fault, header of the EPIC]: its `branch_base` is not read either.
  const UNREADABLE_EPICS = [
    ['integration_branch', { integration_branch: 'no', branch_base: 'release/1.x' }],
    ['epic_delivery', { epic_delivery: 'yes', branch_base: 'release/1.x' }],
  ]

  // EPIC-1 is unreadable. FEAT-2 is its child, FEAT-5 its grandchild; FEAT-3, its child, declares a base; FEAT-6
  // has no parent.
  function childrenOfUnreadable(epicHeader) {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [
      { id: 'EPIC-1', relations: epicHeader },
      { id: 'FEAT-2', relations: { ...planNotAccepted, rel_parent: 'EPIC-1' } },
      { id: 'FEAT-3', relations: { ...planNotAccepted, rel_parent: 'EPIC-1', branch_base: 'main' } },
      { id: 'EPIC-4', relations: { rel_parent: 'EPIC-1' } },
      { id: 'FEAT-5', relations: { ...planNotAccepted, rel_parent: 'EPIC-4' } },
      { id: 'FEAT-6', relations: planNotAccepted },
    ] })
    startWork(directory)
    return directory
  }

  for (const [key, epicHeader] of UNREADABLE_EPICS) {
    describe(`en-tête fautif : ${key}`, () => {
      const directory = childrenOfUnreadable(epicHeader)
      const namesFault = [/EPIC-1-x\/spec\.md/, new RegExp(`\\b${key}\\b`)]

      it(`${key} : la base de ceux qui n’en déclarent pas est indisponible, la spec de l’EPIC et la clé étant nommées [FEAT-152 AC-23]`, () => {
        for (const id of ['FEAT-2', 'FEAT-5']) {
          pointTo(directory, id)
          assertLine(unavailableMessage(baseOf(directory)), namesFault, id)
          assertLine(atelierOk(directory, 'status'), namesFault, `status de ${id}`)
          assert.equal(statusOf(directory).baseBranch, null, id)
        }
      })

      it(`${key} : la base de l’enfant qui en déclare une et celle des autres chantiers restent lues [FEAT-152 AC-23]`, () => {
        assertBaseRefs(directory, { 'FEAT-3': 'origin/main', 'FEAT-6': 'origin/dev' })
      })

      it(`${key} : list --ready ne donne pas pour prêts ceux dont la base est indisponible, et juge les autres [FEAT-152 AC-23]`, () => {
        const { ready } = jsonOf(directory, 'list', '--ready', '--json')
        assert.deepEqual(ready.map((workItem) => workItem.id), ['FEAT-3', 'FEAT-6'])
      })
    })
  }

  // Without its `type`, nothing but its place in the chain says that the parent is an EPIC.
  it('un parent dont la clé type est mal écrite rend aussi la base de son enfant indisponible [FEAT-152 AC-23]', () => {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [{ id: 'FEAT-2', relations: { ...planNotAccepted, rel_parent: 'EPIC-1' } }] })
    startWork(directory, { id: 'FEAT-2' })
    const misspelledSpec = '---\nid: EPIC-1\ntyp: EPIC\ntitle: Essai\nstatus: signed\nbranch_base: release/1.x\n---\n\n# EPIC-1\n'
    commitFiles(directory, { 'docs/work-items/EPIC-1-x/spec.md': misspelledSpec })

    const namesFault = [/EPIC-1-x\/spec\.md/, /\btyp\b/]
    assertLine(unavailableMessage(baseOf(directory)), namesFault)
    assertLine(atelierOk(directory, 'status'), namesFault)
    assert.deepEqual(jsonOf(directory, 'list', '--ready', '--json').ready, [])
    assert.equal(atelierRun(directory, 'list', '--ready').stdout.trim(), 'Aucun chantier jugé : base indisponible.')
  })
})

describe('base of a work item whose own spec is unreadable', () => {
  // [key at fault, header of FEAT-3]: a base declared next to the fault is not read either.
  const UNREADABLE_HEADERS = [
    ['base_branch', { base_branch: 'release/1.x' }],
    ['integration_branch', { integration_branch: 'no', branch_base: 'release/1.x' }],
    ['language', { language: 'xx', branch_base: 'release/1.x' }],
  ]

  for (const [key, header] of UNREADABLE_HEADERS) {
    it(`${key} : base --json, check-commits et status ne donnent pas d’autre base, la spec et la clé étant nommées [FEAT-152 AC-23]`, () => {
      const directory = repositoryWithBases({ config: PROJECT, workItems: [{ id: 'FEAT-3', relations: header }] })
      startWork(directory, { id: 'FEAT-3' })

      const report = baseOf(directory)
      const message = unavailableMessage(report)
      assertLine(message, [/FEAT-3-x\/spec\.md/, new RegExp(`\\b${key}\\b`)])
      assert.equal(report.base.error.reason, 'spec-unreadable')

      const checkCommits = atelierRun(directory, 'check-commits')
      assert.notEqual(checkCommits.status, 0)
      assert.ok(checkCommits.output.includes(message), checkCommits.output)

      assert.equal(statusOf(directory).baseBranch, null)
    })
  }
})

describe('base of a work item whose plan is unreadable', () => {
  // The base is declared in the spec, which is sound: a plan to correct does not hide it.
  it('base --json et status --json donnent la base que déclare sa spec [FEAT-152 AC-23]', () => {
    const unreadablePlan = { 'plan.md': withUnknownField(planOf([1, 2])) }
    const directory = repositoryWithBases({ config: PROJECT, workItems: [{ id: 'FEAT-3', relations: { branch_base: 'release/1.x' }, files: unreadablePlan }] })
    startWork(directory, { start: 'origin/release/1.x', id: 'FEAT-3' })
    assertNamesPlan(jsonOf(directory, 'status', '--json').nextStep, UNKNOWN_FIELD)

    assert.deepEqual(baseOf(directory).base, RELEASE)
    assert.equal(statusOf(directory).baseBranch, 'release/1.x')
  })
})

describe('reason of an unavailable base', () => {
  const directory = repositoryWithBases({ config: PROJECT, workItems: [
    { id: 'EPIC-1', relations: { integration_branch: 'no' } },
    { id: 'FEAT-2', relations: { branch_base: 'dev..x' } },
    { id: 'FEAT-3', relations: { branch_base: 'release/2.x' } },
    { id: 'FEAT-4', relations: { rel_parent: 'EPIC-1' } },
  ] })
  startWork(directory)

  for (const { situation, id, reason, criterion } of [
    { situation: 'nom de branche invalide', id: 'FEAT-2', reason: 'base-invalid', criterion: 'AC-5' },
    { situation: 'branche absente du remote', id: 'FEAT-3', reason: 'base-missing', criterion: 'AC-5' },
    { situation: 'EPIC parent illisible', id: 'FEAT-4', reason: 'spec-unreadable', criterion: 'AC-23' },
  ]) {
    it(`${situation} : base --json et new-tests --json donnent le motif ${reason} [FEAT-152 ${criterion}]`, () => {
      assert.equal(baseOfWorkItem(directory, id).error.reason, reason)

      const newTests = atelierRun(directory, 'new-tests', '--json')
      assert.equal(newTests.status, 2, newTests.output)
      assert.equal(JSON.parse(newTests.stdout).error.reason, reason)
    })
  }
})
