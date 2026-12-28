import assert from 'node:assert/strict'
import { appendFileSync, readFileSync } from 'node:fs'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { parseFrontMatter } from '../lib/common.mjs'
import { setFrontMatterValues } from '../lib/common.mjs'
import { atelierRun, commit, commitFiles, git, headOf, makeRepository, pointTo, specData, workItemDirectoryOf, writeReview, writeWorkItem } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, hookIn, inClient, statusOf, writeRegistry } from './helpers-companion.mjs'
import { planOf, slicesSection } from './helpers.mjs'
import { commitInCompanion, onBranch, PLACES, seed } from './helpers-companion.mjs'

// The review of a work item in a companion (FEAT-52, slice 6): `set-reviewed` records the commit of
// the companion next to the reviewed commit of the project, and an amendment committed in the
// companion after the review makes it stale.

const KEY = 'github.com/client/app'
const SPEC_BODY = '## 1. Contexte\nTexte d’origine.\n\n## Amendements\n- 2026-12-01 : première entrée\n'

// A client repository with decoys and its companion holding FEAT-3 (signed, without TDD, single
// slice), active on the branch `feature/login` of the project, which holds one commit of code. The
// companion holds a review.md with a section for the review of the work item, committed.
function reviewableClient() {
  const configDir = configDirectory()
  const companion = companionRepository([])
  writeWorkItem(companion, { id: 'FEAT-3', tdd: 'no', body: SPEC_BODY })
  git(companion, 'add', '.')
  commit(companion, 'docs(work-items): [FEAT-3] spec')
  const project = clientWithDecoys()
  writeRegistry(configDir, { [KEY]: companion })
  git(project, 'switch', '-q', '-c', 'feature/login')
  pointTo(project, 'FEAT-3')
  commitFiles(project, { 'src/login.js': 'export const login = 1\n' }, 'feat: login')
  writeReview(companion, 'FEAT-3', ['chantier'], [headOf(project)])
  git(companion, 'add', '.')
  commit(companion, 'docs(work-items): [FEAT-3] review.md')
  return { configDir, companion, project }
}

function specPathOf(companion) {
  return join(workItemDirectoryOf(companion, 'FEAT-3'), 'spec.md')
}

function headerOf(companion) {
  return parseFrontMatter(readFileSync(specPathOf(companion), 'utf8')).data
}

// Commits the documents of the companion, as the skill does after `set-reviewed` or an amendment.
function commitCompanion(companion, subject) {
  git(companion, 'add', '-A')
  commit(companion, subject)
}

function reviewStateOf(project, configDir) {
  return statusOf(project, configDir).workItem.reviewState
}

describe('review in a companion', () => {
  it('set-reviewed enregistre le commit revu du projet et le commit du compagnon [FEAT-52 AC-15]', () => {
    const { configDir, companion, project } = reviewableClient()
    const companionHead = headOf(companion)
    const run = inClient(project, configDir, 'set-reviewed')
    assert.equal(run.status, 0, run.output)
    const header = headerOf(companion)
    assert.equal(header.reviewed_commit, headOf(project))
    assert.equal(header.reviewed_companion_commit, companionHead)
  })

  it('la revue est à jour sans amendement, périmée après un amendement commité dans le compagnon, que close-check refuse [FEAT-52 AC-15]', () => {
    const { configDir, companion, project } = reviewableClient()
    assert.equal(inClient(project, configDir, 'set-reviewed').status, 0)
    commitCompanion(companion, 'docs(work-items): [FEAT-3] review')
    assert.equal(reviewStateOf(project, configDir), 'current')
    const current = inClient(project, configDir, 'close-check')
    assert.equal(current.status, 0, current.output)

    appendFileSync(specPathOf(companion), '- 2026-12-03 : critère ajouté après la revue\n')
    commitCompanion(companion, 'docs(work-items): [FEAT-3] amend spec')
    assert.equal(reviewStateOf(project, configDir), 'stale')
    const stale = inClient(project, configDir, 'close-check')
    assert.notEqual(stale.status, 0, stale.output)
    assert.match(stale.output, /amendée/)
  })

  it('refuse que l’agent écrive reviewed_companion_commit dans la spec [FEAT-52 AC-15]', () => {
    const { configDir, companion, project } = reviewableClient()
    // With an amendment entry, so that only the reserved field can explain the refusal.
    const entry = { old_string: '- 2026-12-01 : première entrée\n', new_string: '- 2026-12-01 : première entrée\n- 2026-12-03 : revue\n' }
    const field = { old_string: 'tdd: no', new_string: 'tdd: no\nreviewed_companion_commit: abc1234' }
    const decision = (edits) => {
      const run = hookIn(project, configDir, 'hook-guard', { cwd: project, tool_name: 'MultiEdit', tool_input: { file_path: specPathOf(companion), edits } })
      assert.equal(run.status, 0, run.stderr)
      return run.stdout.trim() === '' ? null : JSON.parse(run.stdout).hookSpecificOutput
    }
    assert.equal(decision([entry])?.permissionDecision, undefined, 'entrée seule acceptée')
    const refused = decision([entry, field])
    assert.equal(refused?.permissionDecision, 'deny', 'champ réservé accepté')
    assert.match(refused.permissionDecisionReason, /reviewed_companion_commit/)
  })
})

describe('review in an atelier project', () => {
  it('set-reviewed n’écrit pas reviewed_companion_commit [FEAT-52 AC-15]', () => {
    const project = makeRepository()
    git(project, 'switch', '-q', '-c', 'feat/FEAT-3-x')
    writeWorkItem(project, { id: 'FEAT-3', tdd: 'no' })
    commitFiles(project, { 'src/a.mjs': 'export const a = 1\n' }, 'feat: [FEAT-3] a')
    writeReview(project, 'FEAT-3', ['chantier'])
    const run = atelierRun(project, 'set-reviewed')
    assert.equal(run.status, 0, run.output)
    const data = specData(project, 'FEAT-3')
    assert.equal(data.reviewed_commit, headOf(project))
    assert.equal(data.reviewed_companion_commit, undefined)
  })
})

// ---------- Slice 8: tests postponed from slice 6 (OD37) and the commit hint of set-reviewed (RD29) ----------

// Writes the header `values` of FEAT-3 in the companion and commits it, as the skill would.
function setCompanionHeader(companion, values) {
  const text = readFileSync(specPathOf(companion), 'utf8')
  writeFileSync(specPathOf(companion), setFrontMatterValues(text, values))
  commitCompanion(companion, 'docs(work-items): [FEAT-3] header')
}

// The reviewable client, its review recorded by set-reviewed and committed in the companion.
function reviewedClient() {
  const client = reviewableClient()
  const run = inClient(client.project, client.configDir, 'set-reviewed')
  assert.equal(run.status, 0, run.output)
  commitCompanion(client.companion, 'docs(work-items): [FEAT-3] review')
  assert.equal(reviewStateOf(client.project, client.configDir), 'current', 'précondition : revue à jour')
  return client
}

function closeRefused(project, configDir) {
  const run = inClient(project, configDir, 'close-check')
  assert.notEqual(run.status, 0, run.output)
}

describe('review in a companion: reviewed commits and staleness', () => {
  it('la validation d’une tranche intermédiaire n’écrit ni reviewed_commit ni reviewed_companion_commit [FEAT-52 AC-15]', () => {
    const { configDir, companion, project } = reviewableClient()
    const section = slicesSection([{ title: 'Connexion', criteria: ['AC-1'], tdd: 'no' }, { title: 'Déconnexion', criteria: ['AC-2'], tdd: 'no' }])
    writeFileSync(join(workItemDirectoryOf(companion, 'FEAT-3'), 'plan.md'), `# Plan : FEAT-3\n\n${section}`)
    writeReview(companion, 'FEAT-3', ['tranche 1'], [headOf(project)])
    setCompanionHeader(companion, { slice: '1', slice_base: git(project, 'rev-parse', 'HEAD~1').trim() })
    const run = inClient(project, configDir, 'set-reviewed')
    assert.equal(run.status, 0, run.output)
    const header = headerOf(companion)
    assert.equal(header.slice, '2')
    assert.equal(header.reviewed_commit, undefined)
    assert.equal(header.reviewed_companion_commit, undefined)
  })

  it('une revue sans reviewed_companion_commit est périmée, et close-check la refuse [FEAT-52 AC-15]', () => {
    const { configDir, companion, project } = reviewedClient()
    const text = readFileSync(specPathOf(companion), 'utf8').replace(/^reviewed_companion_commit:.*\n/m, '')
    writeFileSync(specPathOf(companion), text)
    commitCompanion(companion, 'docs(work-items): [FEAT-3] drop field')
    assert.equal(headerOf(companion).reviewed_companion_commit, undefined)
    assert.equal(reviewStateOf(project, configDir), 'stale')
    closeRefused(project, configDir)
  })

  it('une revue dont le commit du compagnon est introuvable est périmée, et close-check la refuse [FEAT-52 AC-15]', () => {
    const { configDir, companion, project } = reviewedClient()
    setCompanionHeader(companion, { reviewed_companion_commit: 'f'.repeat(40) })
    assert.equal(reviewStateOf(project, configDir), 'stale')
    closeRefused(project, configDir)
  })

  it('un amendement écrit dans le compagnon après la revue, pas encore commité, la rend périmée [FEAT-52 AC-15]', () => {
    const { configDir, companion, project } = reviewedClient()
    appendFileSync(specPathOf(companion), '- 2026-12-04 : critère ajouté, pas encore commité\n')
    assert.equal(reviewStateOf(project, configDir), 'stale')
    closeRefused(project, configDir)
  })
})

describe('the commit hint of set-reviewed in a companion (RD29)', () => {
  it('renvoie vers atelier commit-docs, jamais vers un sujet construit selon le commitFormat du client [FEAT-52 AC-14]', () => {
    const { configDir, companion, project } = reviewableClient()
    const configPath = join(companion, '.claude', 'atelier.json')
    writeFileSync(configPath, JSON.stringify({ ...JSON.parse(readFileSync(configPath, 'utf8')), commitFormat: '<ID>: <description>' }))
    commitCompanion(companion, 'chore: commitFormat du client')
    const run = inClient(project, configDir, 'set-reviewed')
    assert.equal(run.status, 0, run.output)
    assert.match(run.output, /atelier commit-docs/)
    assert.doesNotMatch(run.output, /FEAT-3: review/)
  })
})

describe('the files of a companion inside the project are not code', () => {
  it('set-reviewed juge vide une tranche qui n’a livré que des fichiers du compagnon [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const { configDir, companion, project } = onBranch(place)
      const relations = { slice: '2', slice_base: headOf(project), slice_tdd: 'no', branch: 'feature/login' }
      seed(companion, { id: 'FEAT-1', tdd: 'no', relations, files: { 'plan.md': planOf([1, 2], { tdd: 'no' }) } })
      commitInCompanion(companion)
      const empty = inClient(project, configDir, 'set-reviewed')
      assert.equal(empty.status, 2, `${place} : ${empty.output}`)
      assert.match(empty.output, /tranche vide/i, place)
      commitFiles(project, { 'src/two.js': 'export const two = 2\n' }, 'feat: two')
      writeReview(companion, 'FEAT-1', ['tranche 2'], [headOf(project)])
      const delivered = inClient(project, configDir, 'set-reviewed')
      assert.equal(delivered.status, 0, `${place} : ${delivered.output}`)
    }
  })

  it('une revue reste à jour après un commit du compagnon, et close-check ne la dit pas obsolète [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const { configDir, companion, project } = onBranch(place)
      seed(companion, { id: 'FEAT-1', tdd: 'no', relations: { branch: 'feature/login' } })
      writeReview(companion, 'FEAT-1', ['chantier'], [headOf(project)])
      const reviewed = inClient(project, configDir, 'set-reviewed')
      assert.equal(reviewed.status, 0, `${place} : ${reviewed.output}`)
      git(companion, 'add', '-A')
      commit(companion, 'docs(work-items): [FEAT-1] review')
      commitInCompanion(companion)
      assert.equal(statusOf(project, configDir).workItem.reviewState, 'current', place)
      const close = inClient(project, configDir, 'close-check')
      assert.doesNotMatch(close.output, /Revue obsolète|companion/, place)
    }
  })
})

// ---------- FEAT-109: a stale review of the work item needs a new section ----------

describe('review in a companion: a stale review of the work item needs a later section', () => {
  it('refuse sans section postérieure, compte une section au commit du projet donné par status --json [FEAT-109 AC-22]', () => {
    const { configDir, companion, project } = reviewedClient()
    const reviewed = headerOf(companion).reviewed_commit
    commitFiles(project, { 'src/logout.js': 'export const logout = 1\n' }, 'feat: logout')
    const stale = inClient(project, configDir, 'set-reviewed')
    assert.equal(stale.status, 2, stale.output)
    assert.match(stale.output, /(?<![-\w])reviewer\b/, stale.output)
    assert.match(stale.output, /\/atelier:review\b/, stale.output)
    assert.ok(stale.output.includes(reviewed.slice(0, 7)), stale.output)
    assert.match(stale.output, /atelier status --json/, stale.output)
    assert.equal(headerOf(companion).reviewed_commit, reviewed, 'reviewed_commit inchangé')

    const head = statusOf(project, configDir).head
    assert.equal(head, headOf(project), 'head est le HEAD du projet, pas celui du compagnon')
    writeReview(companion, 'FEAT-3', ['chantier', 'chantier'], [reviewed, head])
    const run = inClient(project, configDir, 'set-reviewed')
    assert.equal(run.status, 0, run.output)
    assert.equal(headerOf(companion).reviewed_commit, headOf(project))
  })

  it('après un amendement seul, HEAD du projet encore au reviewed_commit : la revue se réenregistre au head donné par status --json [FEAT-109 AC-22]', () => {
    const { configDir, companion, project } = reviewedClient()
    const reviewed = headerOf(companion).reviewed_commit
    appendFileSync(specPathOf(companion), '- 2026-12-11 : critère précisé après la revue\n')
    commitCompanion(companion, 'docs(work-items): [FEAT-3] amend spec')
    assert.equal(reviewStateOf(project, configDir), 'stale', 'précondition : revue périmée')
    const head = statusOf(project, configDir).head
    assert.equal(head, reviewed, 'précondition : HEAD du projet inchangé')
    writeReview(companion, 'FEAT-3', ['chantier', 'chantier'], [reviewed, head])
    const run = inClient(project, configDir, 'set-reviewed')
    assert.equal(run.status, 0, run.output)
    assert.equal(headerOf(companion).reviewed_commit, head)
  })
})
