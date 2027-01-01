import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nextStep } from '../lib/next-step.mjs'
import { assertLine, atelierRun, commit, commitFiles, epicPlan, git, headOf, makeRepository, setHeader, writeWorkItem } from './helpers.mjs'
import { pointTo } from './helpers.mjs'
import { atelierOk, commitSpec, writeReview } from './helpers.mjs'
import { repositoryWithBases, startWork } from './helpers-base.mjs'

const EPIC_BRANCH = 'epic/EPIC-1-x'

// main, then the branch of EPIC-1 (signed, with `option` as epic_delivery).
function epicRepository(option = 'whole') {
  const directory = makeRepository('main')
  git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
  writeWorkItem(directory, { id: 'EPIC-1', relations: { epic_delivery: option }, files: epicPlan })
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): [EPIC-1] plan')
  pointTo(directory, 'EPIC-1') // as /atelier:new would
  return directory
}

// A child `id` of EPIC-1 started from the integration branch: code committed, review recorded on it
// (unless `reviewed` is false), closed, then merged into the integration branch by a merge commit
// (or by a squash when `squash`). The integration branch is left checked out.
function closedChild(directory, { id = 'FEAT-2', type = id.split('-')[0], reviewed = true, squash = false } = {}) {
  const branch = `${type.toLowerCase()}/${id}-x`
  git(directory, 'switch', '-q', '-c', branch, EPIC_BRANCH)
  writeWorkItem(directory, { id, tdd: 'no', relations: { rel_parent: 'EPIC-1' } })
  commitFiles(directory, { [`src/${id}.mjs`]: 'export const x = 1\n' }, `feat(x): [${id}] code`)
  setHeader(directory, id, { ...(reviewed ? { reviewed_commit: headOf(directory) } : {}), status: 'done' })
  git(directory, 'switch', '-q', EPIC_BRANCH)
  if (squash) {
    git(directory, 'merge', '-q', '--squash', branch)
    commit(directory, `[${id}] squash`)
  } else {
    git(directory, 'merge', '-q', '--no-ff', '--no-edit', branch)
  }
}

const closeCheck = (directory) => atelierRun(directory, 'close-check')

describe('close of an EPIC with an integration branch', () => {
  it('exige une revue comme un chantier à tranche unique, et renvoie vers /atelier:review [FEAT-21 AC-8]', () => {
    const directory = epicRepository()
    closedChild(directory)
    const result = closeCheck(directory)
    assert.notEqual(result.status, 0, result.output)
    assert.match(result.output, /Aucune revue enregistrée/)
    assert.match(result.output, /\/atelier:review/)
    assert.doesNotMatch(result.output, /relance la clôture : \/atelier:close/)
  })

  it('revue à jour : la clôture passe ; du code commité depuis la rend obsolète [FEAT-21 AC-8]', () => {
    const directory = epicRepository()
    closedChild(directory)
    setHeader(directory, 'EPIC-1', { reviewed_commit: headOf(directory) })
    const current = closeCheck(directory)
    assert.equal(current.status, 0, current.output)

    closedChild(directory, { id: 'FEAT-3' })
    const stale = closeCheck(directory)
    assert.notEqual(stale.status, 0, stale.output)
    assert.match(stale.output, /Revue obsolète/)
  })

  it('une fusion de la branche par défaut sans conflit après la revue d’ensemble la laisse à jour (règle de FIX-28) [FEAT-21 AC-8]', () => {
    const directory = epicRepository()
    closedChild(directory)
    setHeader(directory, 'EPIC-1', { reviewed_commit: headOf(directory) })
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, { 'src/main-only.mjs': 'export const m = 1\n' }, 'feat(m): [FEAT-9] code on main')
    git(directory, 'switch', '-q', EPIC_BRANCH)
    git(directory, 'merge', '-q', '--no-ff', '--no-edit', 'main')
    const result = closeCheck(directory)
    assert.equal(result.status, 0, result.output)
  })

  it('un EPIC sans l’option reste exempté de revue [FEAT-21 AC-8]', () => {
    const directory = epicRepository('by_lot')
    closedChild(directory)
    const result = closeCheck(directory)
    assert.equal(result.status, 0, result.output)
  })
})

describe('reviews of the children of an EPIC with an integration branch', () => {
  // EPIC-1 with its own review recorded, so that only the children's reviews are judged.
  function reviewedEpic(directory) {
    setHeader(directory, 'EPIC-1', { reviewed_commit: headOf(directory) })
    return closeCheck(directory)
  }

  it('un enfant fusionné par squash : refus qui le nomme, avec la cause et le remède [FEAT-21 AC-9]', () => {
    const directory = epicRepository()
    closedChild(directory, { squash: true })
    const result = reviewedEpic(directory)
    assert.notEqual(result.status, 0, result.output)
    assertLine(result.output, [/FEAT-2/, /squash/, /rebase/])
    assert.match(result.output, /rétablir|rétablis/i)
  })

  it('un enfant done sans reviewed_commit : refus qui le nomme [FEAT-21 AC-9]', () => {
    const directory = epicRepository()
    closedChild(directory, { reviewed: false })
    const result = reviewedEpic(directory)
    assert.notEqual(result.status, 0, result.output)
    assertLine(result.output, [/FEAT-2/, /reviewed_commit|revue/])
  })

  it('un enfant clos illisible : la clôture passe et avertit en nommant sa spec, la clé et la valeur [FEAT-62 AC-13]', () => {
    for (const [key, value] of [['language', 'de'], ['slice', 'chantier']]) {
      const directory = epicRepository()
      closedChild(directory)
      setHeader(directory, 'FEAT-2', { [key]: value })
      const { status, output } = reviewedEpic(directory)
      assert.equal(status, 0, `${key}\n${output}`)
      assertLine(output, [/FEAT-2-x\/spec\.md/, new RegExp(`\\b${key}\\b`), new RegExp(`["«]\\s*${value}\\s*["»]`)], key)
    }
  })

  it('un enfant clos illisible sans reviewed_commit : la clôture est refusée avec le motif d’un enfant lisible, et sa spec, la clé et la valeur sont nommées [FEAT-62 AC-13]', () => {
    const directory = epicRepository()
    closedChild(directory, { reviewed: false })
    const reason = reviewedEpic(directory).output.split(/\r?\n/).find((line) => /FEAT-2\b.*reviewed_commit/.test(line))
    assert.ok(reason, 'motif attendu pour un enfant lisible')
    for (const [key, value] of [['language', 'de'], ['slice', 'chantier']]) {
      setHeader(directory, 'FEAT-2', { language: 'fr', slice: '', [key]: value })
      const { status, output } = closeCheck(directory)
      assert.notEqual(status, 0, `${key}\n${output}`)
      assert.ok(output.includes(reason), `${key} : motif « ${reason} » absent de\n${output}`)
      assertLine(output, [/FEAT-2-x\/spec\.md/, new RegExp(`\\b${key}\\b`), new RegExp(`["«]\\s*${value}\\s*["»]`)], key)
    }
  })

  it('un SPIKE sans TDD done sans reviewed_commit : refus qui le nomme, comme tout autre enfant [FEAT-21 AC-9]', () => {
    const directory = epicRepository()
    closedChild(directory)
    closedChild(directory, { id: 'SPIKE-3', reviewed: false })
    const result = reviewedEpic(directory)
    assert.notEqual(result.status, 0, result.output)
    assertLine(result.output, [/SPIKE-3/, /reviewed_commit|revue/])
  })
})

describe('dependencies and the integration branch', () => {
  it('enfant dont la dépendance n’est pas fusionnée : fusionner la branche d’intégration, pas la branche par défaut [FEAT-21 AC-10]', () => {
    const directory = epicRepository()
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-5-x', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'FEAT-5', tdd: 'no', relations: { rel_parent: 'EPIC-1' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-5] spec')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-2-x', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'FEAT-2', tdd: 'no', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FEAT-5' } })
    commitFiles(directory, { 'src/two.mjs': 'export const two = 2\n' }, 'feat(two): [FEAT-2] code')
    setHeader(directory, 'FEAT-2', { reviewed_commit: headOf(directory) })
    const result = closeCheck(directory)
    assert.notEqual(result.status, 0, result.output)
    assertLine(result.output, [/FEAT-5/, /epic\/EPIC-1-x/])
    assert.doesNotMatch(result.output.split('\n').filter((line) => /FEAT-5/.test(line)).join('\n'), /branche par défaut/)
  })

  it('chantier hors de l’EPIC qui dépend d’un enfant done seulement dans la branche d’intégration : attendre la clôture de l’EPIC [FEAT-21 AC-10]', () => {
    const directory = epicRepository()
    closedChild(directory)
    git(directory, 'switch', '-q', '-c', 'tec/TEC-6-x', 'main')
    writeWorkItem(directory, { id: 'TEC-6', relations: { rel_depends_on: 'FEAT-2' } })
    commitFiles(directory, { 'src/six.mjs': 'export const six = 6\n' }, 'chore(six): [TEC-6] code')
    setHeader(directory, 'TEC-6', { reviewed_commit: headOf(directory) })
    const result = closeCheck(directory)
    assert.notEqual(result.status, 0, result.output)
    assertLine(result.output, [/FEAT-2/, /epic\/EPIC-1-x/, /clôture de l’EPIC|clôture de EPIC-1/])
  })

  it('dépendance déjà livrée dans la branche par défaut, encore présente sur la branche d’intégration : pas d’attente de la clôture de l’EPIC [FEAT-21 AC-10]', () => {
    const directory = epicRepository()
    closedChild(directory)
    git(directory, 'switch', '-q', '-c', 'tec/TEC-6-x', 'main')
    writeWorkItem(directory, { id: 'TEC-6', relations: { rel_depends_on: 'FEAT-2' } })
    commitFiles(directory, { 'src/six.mjs': 'export const six = 6\n' }, 'chore(six): [TEC-6] code')
    setHeader(directory, 'TEC-6', { reviewed_commit: headOf(directory) })
    git(directory, 'switch', '-q', 'main')
    git(directory, 'merge', '-q', '--no-ff', '--no-edit', EPIC_BRANCH)
    git(directory, 'switch', '-q', 'tec/TEC-6-x')
    const result = closeCheck(directory)
    assert.notEqual(result.status, 0, result.output)
    assertLine(result.output, [/FEAT-2/, /branche par défaut/])
    assert.doesNotMatch(result.output, /clôture de l’EPIC|clôture de EPIC-1/)
  })
})

describe('next step of an EPIC with an integration branch', () => {
  const epic = (data = {}) => ({
    id: 'EPIC-1',
    directory: '/p/docs/work-items/EPIC-1-x',
    spec: { data: { status: 'signed', type: 'EPIC', epic_delivery: 'whole', branch: EPIC_BRANCH, ...data }, body: '# x\n' },
    files: ['spec.md', 'plan.md'],
    plan: '# Plan\n',
  })
  const done = [{ id: 'FEAT-2', closed: true, status: 'done' }]

  it('enfants ouverts : les mener à terme ; tous clos sans revue : la revue d’ensemble ; revue à jour : la clôture [FEAT-21 AC-14]', () => {
    assert.match(nextStep(epic(), 'none', [{ id: 'FEAT-2', closed: false, status: 'signed' }]), /encore ouvert/)
    const toReview = nextStep(epic(), 'none', done)
    assert.match(toReview, /\/atelier:review/)
    assert.doesNotMatch(toReview, /\/atelier:close/)
    assert.match(nextStep(epic(), 'stale', done), /\/atelier:review/)
    assert.match(nextStep(epic(), 'current', done), /\/atelier:close/)
  })

  it('sans l’option, tous les enfants clos mènent toujours à la clôture, sans revue [FEAT-21 AC-14]', () => {
    const step = nextStep(epic({ epic_delivery: 'by_lot' }), 'none', done)
    assert.match(step, /\/atelier:close/)
    assert.doesNotMatch(step, /\/atelier:review/)
  })
})

describe('close of an EPIC, by its delivery', () => {
  function recordOverallReview(directory) {
    writeReview(directory, 'EPIC-1', ['ensemble'])
    atelierOk(directory, 'set-reviewed')
    commitSpec(directory)
  }

  it('livré d’un bloc : la clôture attend la revue d’ensemble, puis passe [FEAT-152 AC-15]', () => {
    const directory = epicRepository('whole')
    closedChild(directory)
    const withoutReview = closeCheck(directory)
    assert.notEqual(withoutReview.status, 0, withoutReview.output)
    assert.match(withoutReview.output, /Aucune revue enregistrée/)
    assert.match(withoutReview.output, /\/atelier:review/)

    recordOverallReview(directory)
    const reviewed = closeCheck(directory)
    assert.equal(reviewed.status, 0, reviewed.output)
  })

  it('livré d’un bloc : un enfant clos sans revue enregistrée bloque la clôture, qui le nomme [FEAT-152 AC-15]', () => {
    const directory = epicRepository('whole')
    closedChild(directory, { reviewed: false })
    recordOverallReview(directory)
    const { status, output } = closeCheck(directory)
    assert.notEqual(status, 0, output)
    assertLine(output, [/FEAT-2/, /reviewed_commit|revue/])
  })

  it('livré lot par lot : la clôture n’attend aucune revue d’ensemble [FEAT-152 AC-15]', () => {
    const directory = epicRepository('by_lot')
    closedChild(directory)
    const { status, output } = closeCheck(directory)
    assert.equal(status, 0, output)
  })
})

describe('branch that close-check advises to merge', () => {
  // The line of close-check about the work item `id`, checked not to advise the default branch.
  function adviceAbout(directory, id) {
    const { status, output } = closeCheck(directory)
    assert.notEqual(status, 0, output)
    const advice = output.split(/\r?\n/).find((line) => line.includes(id))
    assert.ok(advice, `${id} absent de\n${output}`)
    assert.doesNotMatch(advice, /branche par défaut/)
    return advice
  }

  // Commits FEAT-5, done, on top of `from`, and points the remote-tracking `branches` of origin at the result.
  function deliverDependency(directory, from, branches) {
    git(directory, 'switch', '-q', '--detach', from)
    writeWorkItem(directory, { id: 'FEAT-5', status: 'done', relations: { rel_parent: 'EPIC-1' } })
    commitSpec(directory)
    branches.forEach((branch) => git(directory, 'update-ref', `refs/remotes/origin/${branch}`, 'HEAD'))
    git(directory, 'switch', '-q', '-')
  }

  for (const { rule, base, config, header } of [
    { rule: 'sa branch_base', base: 'release/1.x', config: { branchBase: 'dev' }, header: { branch_base: 'release/1.x' } },
    { rule: 'la branchBase du projet', base: 'dev', config: { branchBase: 'dev' }, header: {} },
  ]) {
    it(`dépendance pas livrée, base donnée par ${rule} : la base du chantier, pas la branche par défaut [FEAT-152 AC-22]`, () => {
      const directory = repositoryWithBases({ config, workItems: [
        { id: 'FEAT-2', relations: { ...header, rel_depends_on: 'FEAT-5' } },
        { id: 'FEAT-5' },
      ] })
      startWork(directory, { start: `origin/${base}`, id: 'FEAT-2' })

      assert.match(adviceAbout(directory, 'FEAT-5'), new RegExp(`\\b${base}\\b`))
    })
  }

  it('enfant d’un EPIC livré d’un bloc : la branche que déclare l’EPIC [FEAT-152 AC-12, AC-22]', () => {
    const directory = repositoryWithBases({ workItems: [
      { id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: 'epic/crm' } },
      { id: 'FEAT-2', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FEAT-5' } },
      { id: 'FEAT-5', relations: { rel_parent: 'EPIC-1' } },
    ] })
    git(directory, 'branch', 'epic/crm', 'main')
    startWork(directory, { id: 'FEAT-2' })

    assert.match(adviceAbout(directory, 'FEAT-5'), /epic\/crm/)
  })

  it('enfant ouvert d’un EPIC livré lot par lot : la base de l’EPIC [FEAT-152 AC-22]', () => {
    const directory = repositoryWithBases({ config: { branchBase: 'dev' }, workItems: [
      { id: 'EPIC-1', relations: { branch_base: 'release/1.x' } },
      { id: 'FEAT-2', relations: { rel_parent: 'EPIC-1' } },
    ] })
    startWork(directory, { start: 'origin/release/1.x', id: 'EPIC-1' })

    assert.match(adviceAbout(directory, 'FEAT-2'), /release\/1\.x/)
  })

  describe('dépendance livrée dans la branche d’un EPIC livré d’un bloc, vue d’un chantier hors de l’EPIC', () => {
    function dependentOutsideEpic() {
      const directory = repositoryWithBases({ config: { branchBase: 'dev' }, workItems: [
        { id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: 'epic/crm' } },
        { id: 'TEC-6', relations: { rel_depends_on: 'FEAT-5' } },
      ] })
      startWork(directory, { start: 'origin/dev', id: 'TEC-6' })
      return directory
    }

    it('là seulement : attendre la clôture de l’EPIC, puis fusionner la base du chantier [FEAT-152 AC-22]', () => {
      const directory = dependentOutsideEpic()
      deliverDependency(directory, 'main', ['epic/crm'])

      assertLine(adviceAbout(directory, 'FEAT-5'), [/epic\/crm/, /clôture de (l’EPIC|EPIC-1)/, /\bdev\b/])
    })

    it('déjà dans la base du chantier : fusionner cette base, sans attendre la clôture de l’EPIC [FEAT-152 AC-22]', () => {
      const directory = dependentOutsideEpic()
      deliverDependency(directory, 'origin/dev', ['epic/crm', 'dev'])

      const advice = adviceAbout(directory, 'FEAT-5')
      assert.doesNotMatch(advice, /clôture de (l’EPIC|EPIC-1)/)
      const action = advice.split(' : ').at(-1) // after the branches that hold FEAT-5, dev among them
      assert.match(action, /\bdev\b/)
    })
  })
})
