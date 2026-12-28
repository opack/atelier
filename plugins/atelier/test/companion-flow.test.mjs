import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { FIXED_NAMES } from '../lib/common.mjs'
import { commit, git, headOf, makeRepository, reviewTextOf, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, writeRegistry } from './helpers-companion.mjs'

// A whole TDD work item led through the CLI (FEAT-52, slice 8, AC-14): the same journey, step by step,
// in an atelier project and in a companion whose client holds decoys. Every reader moved in slice 2
// is met on the way (`use`, `sign`, `check-plan`, `freeze-tests`, `reopen-tests`, `set-reviewed`,
// `close-check`, `set-status`, `follow-ups`, `list`, `path`; OD13), and the documents are committed
// by `atelier commit-docs` at the moments the skills do.

const KEY = 'github.com/client/app'
const ID = 'FEAT-3'
const BRANCH = 'feature/login'
// The CLI runs `git commit` itself (commit-docs): the git identity is given through the environment.
const GIT_ENV = {
  GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com',
  GIT_CONFIG_COUNT: '3',
  GIT_CONFIG_KEY_0: 'commit.gpgsign', GIT_CONFIG_VALUE_0: 'false',
  GIT_CONFIG_KEY_1: 'user.name', GIT_CONFIG_VALUE_1: 'Test',
  GIT_CONFIG_KEY_2: 'user.email', GIT_CONFIG_VALUE_2: 'test@example.com',
}

const SPEC_BODY = [
  '## 1. Contexte', 'Les clients se connectent à la main.', '',
  '## 2. Description', 'Connexion et déconnexion.', '',
  "## 5. Critères d'acceptation", '- [ ] AC-1 : connexion.', '- [ ] AC-2 : déconnexion.', '',
  '## 6. Non-fonctionnel', 'N/A.', '',
  '## Amendements', '',
].join('\n')

const PLAN = [
  `# Plan : ${ID}`, '', '## Approche', 'Deux fonctions.', '',
  '## Tranches',
  '1. Connexion — AC couverts : AC-1 — TDD : oui — Supervision : full',
  '2. Déconnexion — AC couverts : AC-2 — TDD : oui — Supervision : light', '',
  "## Risques et points d'attention", '- aucun', '',
].join('\n')

const DONE_REPORT = '# Bilan : FEAT-1\n\n## 7. Suites\n- F1 : vérifier la connexion lente.\n'
const DECOY_REPORT = '# Bilan : FEAT-8\n\n## 7. Suites\n- F1 : leurre du client.\n'
const JOURNEY_REPORT = `# Bilan : ${ID}\n\n## 7. Suites\n- F1 : mesurer la connexion.\n`

// The atelier root of a world: FEAT-1 done (an open follow-up), FEAT-3 in draft, without report.
function seedDocuments(root) {
  writeWorkItem(root, { id: 'FEAT-1', relations: { done_at: '2026-11-01' }, status: 'done', files: { 'report.md': DONE_REPORT } })
  writeWorkItem(root, { id: ID, status: 'draft', tdd: 'yes', body: SPEC_BODY })
  rmSync(join(workItemDirectoryOf(root, ID), FIXED_NAMES.report))
}

// An atelier project on `BRANCH`: code and documents in the same repository.
function projectWorld() {
  const project = makeRepository()
  writeFileSync(join(project, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: FIXED_NAMES.workItemsDir, branchFormat: null }))
  seedDocuments(project)
  git(project, 'add', '-A')
  commit(project, 'chore: atelier')
  git(project, 'switch', '-q', '-c', BRANCH)
  return world(project, project, configDirectory())
}

// A client repository with decoys (FEAT-9 folder, `[FEAT-9]` commit, `feat/FEAT-12-x` branch, and a
// FEAT-8 done whose report has an open follow-up), on `BRANCH`, and its registered companion.
function companionWorld() {
  const configDir = configDirectory()
  const companion = companionRepository([], { branchFormat: null })
  seedDocuments(companion)
  git(companion, 'add', '-A')
  commit(companion, 'docs(work-items): seed')
  const project = clientWithDecoys()
  writeWorkItem(project, { id: 'FEAT-8', status: 'done', files: { 'report.md': DECOY_REPORT } })
  git(project, 'add', '-A')
  commit(project, 'docs: [FEAT-8] leurre du client')
  writeRegistry(configDir, { [KEY]: companion })
  git(project, 'switch', '-q', '-c', BRANCH)
  return world(project, companion, configDir)
}

function world(code, docs, configDir) {
  const run = (...cliArguments) => atelierWithEnv(code, { CLAUDE_CONFIG_DIR: configDir, ...GIT_ENV }, ...cliArguments)
  const ok = (...cliArguments) => {
    const result = run(...cliArguments)
    assert.equal(result.status, 0, `atelier ${cliArguments.join(' ')} (${code === docs ? 'projet' : 'compagnon'})\n${result.output}`)
    return result.stdout
  }
  const directory = workItemDirectoryOf(docs, ID)
  return {
    code, docs, configDir, start: headOf(code), run, ok,
    file: (name) => join(directory, name),
    write: (name, text) => writeFileSync(join(directory, name), text),
    // As the skills do: the named documents of the work item, committed by the CLI.
    commitDocs: (description, ...names) => ok('commit-docs', ID, description, ...names.map((name) => join(directory, name))),
    status: () => JSON.parse(ok('status', '--json')),
  }
}

// Code and tests are committed in the code repository, file by file (never `git add -A`).
function commitCode(w, files, subject) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(w.code, path)), { recursive: true })
    writeFileSync(join(w.code, path), content)
  }
  git(w.code, 'add', '--', ...Object.keys(files))
  commit(w.code, subject)
}

// What the journey compares between the two worlds after each step, hashes left out.
function stepFacts(w) {
  const { workItem: item, nextStep } = w.status()
  const hashless = (text) => String(text ?? '').replace(/\b[0-9a-f]{7,40}\b/g, '<hash>')
  return {
    status: item?.status, testDrivenPhase: item?.testDrivenPhase, slice: item?.slice ?? null,
    reviewState: item?.reviewState, nextStep: hashless(nextStep),
  }
}

// Paths changed in the working copy of `directory` (`git status --porcelain`).
function porcelain(directory) {
  return git(directory, 'status', '--porcelain', '--untracked-files=all').split('\n').filter(Boolean).map((line) => line.slice(3))
}

const isCodeOrTest = (path) => /^(src|test)\//.test(path)

// The whole journey; `facts` receives the facts after each step, `afterStep` checks the world.
function journey(w, afterStep = () => {}) {
  const facts = []
  const step = (label, action) => {
    action()
    afterStep(w, label)
    facts.push([label, stepFacts(w)])
  }
  step('use', () => { w.ok('use', ID); w.commitDocs('use branch', FIXED_NAMES.spec) })
  step('sign', () => { w.ok('record-review', 'spec-critic'); w.ok('sign'); w.commitDocs('sign spec', FIXED_NAMES.spec) })
  step('plan', () => { w.write(FIXED_NAMES.plan, PLAN); w.ok('check-plan'); w.commitDocs('plan', FIXED_NAMES.plan, FIXED_NAMES.spec) })
  step('tests 1', () => { w.ok('record-review', 'test-reviewer'); commitCode(w, { 'test/login.test.mjs': 'connexion a\nconnexion b\n' }, 'test: login'); w.ok('freeze-tests'); w.commitDocs('freeze tests', FIXED_NAMES.spec) })
  step('reopen 1', () => { w.ok('reopen-tests', 'cas oublié'); w.commitDocs('reopen tests', FIXED_NAMES.spec) })
  step('refreeze 1', () => { w.ok('record-review', 'test-reviewer'); commitCode(w, { 'test/login.test.mjs': 'connexion a\nconnexion b\nconnexion c\n' }, 'test: login, cas oublié'); w.ok('freeze-tests'); w.commitDocs('freeze tests', FIXED_NAMES.spec) })
  step('code 1', () => { commitCode(w, { 'src/login.mjs': 'export const login = 1\n' }, 'feat: login') })
  step('review 1', () => { w.ok('record-review', 'overfit-checker'); w.commitDocs('overfit check', FIXED_NAMES.spec); w.write(FIXED_NAMES.review, reviewTextOf([{ title: 'Revue 1 : tranche 1 : 2026-12-04' }])); w.ok('set-reviewed'); w.commitDocs('review 1', FIXED_NAMES.spec, FIXED_NAMES.review) })
  step('tests 2', () => { w.ok('record-review', 'test-reviewer'); commitCode(w, { 'test/logout.test.mjs': 'déconnexion\n' }, 'test: logout'); w.ok('freeze-tests'); w.commitDocs('freeze tests', FIXED_NAMES.spec) })
  step('code 2', () => { commitCode(w, { 'src/logout.mjs': 'export const logout = 1\n' }, 'feat: logout') })
  step('review 2', () => { w.ok('record-review', 'overfit-checker'); w.commitDocs('overfit check', FIXED_NAMES.spec); w.write(FIXED_NAMES.review, reviewTextOf([{ title: 'Revue 1 : tranche 1' }, { title: 'Revue 1 : tranche 2' }])); w.ok('set-reviewed'); w.commitDocs('review 2', FIXED_NAMES.spec, FIXED_NAMES.review) })
  step('review chantier', () => {
    w.write(FIXED_NAMES.review, reviewTextOf([{ title: 'Revue 1 : tranche 1' }, { title: 'Revue 1 : tranche 2' }, { title: 'Revue 1 : chantier' }]))
    w.ok('set-reviewed')
    w.commitDocs('review chantier', FIXED_NAMES.spec, FIXED_NAMES.review)
  })
  step('close', () => {
    w.write(FIXED_NAMES.report, JOURNEY_REPORT)
    w.ok('close-check')
    w.ok('set-status', 'done')
    w.commitDocs('close', FIXED_NAMES.spec, FIXED_NAMES.report)
  })
  return facts
}

// The companion journey, run once for the three tests below, with the changed paths of the project
// after each step.
let companionRun = null
function companionJourney() {
  if (!companionRun) {
    const w = companionWorld()
    const changedByStep = []
    const facts = journey(w, (current, label) => changedByStep.push([label, porcelain(current.code)]))
    companionRun = { w, facts, changedByStep }
  }
  return companionRun
}

describe('a whole TDD work item through the CLI, in a companion as in an atelier project', () => {
  it('chaque étape réussit et rend les mêmes faits (phase, tranche, revue, prochaine étape) que dans un projet atelier [FEAT-52 AC-14]', () => {
    const inProject = journey(projectWorld())
    const inCompanion = companionJourney().facts
    for (const [index, [label, facts]] of inProject.entries()) {
      assert.deepEqual(inCompanion[index], [label, facts], `étape ${label}`)
    }
    // The journey really moves: slices, review and close, in both worlds.
    const at = (label) => Object.fromEntries(inCompanion)[label]
    assert.equal(at('sign').status, 'signed')
    assert.equal(at('tests 1').testDrivenPhase, 'implementing')
    assert.equal(at('reopen 1').testDrivenPhase, 'writing-tests')
    assert.equal(String(at('review 1').slice), '2')
    assert.equal(String(at('review 2').slice), 'work-item')
    assert.equal(at('review chantier').reviewState, 'current')
    assert.equal(at('close').status, 'done')
  })

  it('le dépôt du projet ne montre et ne commite que le code et les tests ; spec, revue et bilan sont commités dans le compagnon [FEAT-52 AC-14]', () => {
    const { w, changedByStep } = companionJourney()
    for (const [label, changed] of changedByStep) {
      assert.ok(changed.every(isCodeOrTest), `${label} : git status du projet\n${changed.join('\n')}`)
    }
    assert.deepEqual(porcelain(w.code), [], 'projet propre à la fin')
    const touched = git(w.code, 'log', '--format=', '--name-only', `${w.start}..HEAD`).split('\n').filter(Boolean)
    assert.ok(touched.length > 0)
    assert.deepEqual(touched.filter((path) => !isCodeOrTest(path)), [], 'commit du projet qui touche un fichier d’atelier')
    assert.equal(git(w.code, 'ls-files', '--', FIXED_NAMES.workItemsDir + `/${ID}-x`, '.claude/atelier.json').trim(), '')

    assert.deepEqual(porcelain(w.docs), [], 'compagnon propre à la fin')
    for (const name of [FIXED_NAMES.spec, FIXED_NAMES.review, FIXED_NAMES.report, FIXED_NAMES.plan]) {
      assert.equal(git(w.docs, 'ls-files', '--error-unmatch', w.file(name)).trim() !== '', true, name)
    }
    const subjects = git(w.docs, 'log', '--format=%s', 'HEAD', '--', w.file(FIXED_NAMES.spec)).split('\n').filter(Boolean)
    assert.ok(subjects.every((subject) => subject.startsWith(`${FIXED_NAMES.commitPrefix}(${FIXED_NAMES.commitScope}): `)), subjects.join('\n'))
    const committedSpec = git(w.docs, 'show', `HEAD:${git(w.docs, 'ls-files', '--full-name', w.file(FIXED_NAMES.spec)).trim()}`)
    assert.match(committedSpec, /^status: done$/m)
    assert.match(committedSpec, /^reviewed_companion_commit: [0-9a-f]{40}$/m)
  })

  it('après la clôture, follow-ups, list et path lisent le compagnon, jamais les leurres du client [FEAT-52 AC-14]', () => {
    const { w } = companionJourney()
    const followUps = JSON.parse(w.ok('follow-ups', '--json'))
    const origins = followUps.map((entry) => JSON.stringify(entry))
    assert.ok(origins.some((entry) => entry.includes(ID) && entry.includes('mesurer la connexion')), origins.join('\n'))
    assert.ok(origins.some((entry) => entry.includes('FEAT-1')), origins.join('\n'))
    assert.ok(!origins.some((entry) => entry.includes('FEAT-8') || entry.includes('leurre')), origins.join('\n'))

    const listed = JSON.parse(w.ok('list', '--json', '--all')).map((entry) => entry.id).sort()
    assert.deepEqual(listed, ['FEAT-1', ID])
    assert.equal(w.ok('path', ID).trim(), join(w.status().atelierRoot, FIXED_NAMES.workItemsDir, `${ID}-x`))
    const decoy = w.run('path', 'FEAT-9')
    assert.notEqual(decoy.status, 0, decoy.output)
  })
})

// ---------- OD9: the spec paths shown by sign and set-status ----------

// The companion world with FEAT-3 active, in draft, on `BRANCH`.
function activeDraft() {
  const w = companionWorld()
  w.ok('use', ID)
  w.commitDocs('use branch', FIXED_NAMES.spec)
  w.ok('record-review', 'spec-critic')
  return w
}

describe('spec paths shown in a companion (OD9)', () => {
  it('sign affiche le chemin absolu de la spec dans le compagnon [FEAT-52 AC-14]', () => {
    const w = activeDraft()
    assert.equal(w.ok('sign').trim(), w.file(FIXED_NAMES.spec))
  })

  it('set-status affiche le chemin absolu de la spec dans le compagnon [FEAT-52 AC-14]', () => {
    const w = activeDraft()
    w.ok('sign')
    w.commitDocs('sign spec', FIXED_NAMES.spec)
    const lines = w.ok('set-status', 'abandoned').trim().split(/\r?\n/)
    assert.equal(lines[0], w.file(FIXED_NAMES.spec))
    assert.match(readFileSync(w.file(FIXED_NAMES.spec), 'utf8'), /^status: abandoned$/m)
  })
})
