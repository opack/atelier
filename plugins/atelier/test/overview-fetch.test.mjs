import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { git, makeRepository, planNotAccepted, temporaryDirectory } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'
import { overviewOf, run } from './helpers-overview.mjs'
import { embeddedModel, headerText, NOT_FETCHED_WARNING, rowsNaming, visibleText } from './helpers-overview-page.mjs'
import { bareRepository, branchWith, clonedRepository, fetchWitness, knowsRef, onRemoteOnly } from './helpers-pointer.mjs'
import { companionWorld } from './helpers-pointer-companion.mjs'

// `atelier overview` fetches the remote before it reads the refs, in its three modes: work items the clone did not know
// are shown, and a fetch that is not done is said on the page and on the error output, never fatal.

// `--open` never opens a browser here: without a display, the page is only written (Linux).
const linuxOnly = { skip: process.platform !== 'linux' && 'ouverture testée sous Linux seulement' }
const NO_DISPLAY = { DISPLAY: undefined, WAYLAND_DISPLAY: undefined }

const lines = (text) => text.split(/\r?\n/).filter((line) => line.trim() !== '')

// The page written by `atelier overview <option>` (exit code 0 checked), its embedded model and the run.
function pageOf(directory, option) {
  const result = atelierWithEnv(directory, NO_DISPLAY, 'overview', option)
  assert.equal(result.status, 0, result.output)
  const html = readFileSync(join(directory, '.atelier', 'overview.html'), 'utf8')
  return { html, model: JSON.parse(embeddedModel(html)), result }
}

// A clone on `main` whose remote holds feat/FEAT-1-x, with FEAT-1, that the clone does not know.
function cloneBehind() {
  const directory = clonedRepository()
  branchWith(directory, 'feat/FEAT-1-x', [{ id: 'FEAT-1', tdd: 'yes', relations: planNotAccepted }])
  git(directory, 'switch', '-q', 'main')
  onRemoteOnly(directory, 'feat/FEAT-1-x')
  return directory
}

// Checks that `model` holds FEAT-1 with its step and its branch, read on the remote.
function assertFetchedWorkItem(model) {
  const found = model.workItems.find((workItem) => workItem.id === 'FEAT-1')
  assert.ok(found, `FEAT-1 absent du modèle : ${JSON.stringify(model.workItems)}`)
  const { step, branch, location } = found
  assert.deepEqual({ step, branch, location }, { step: 'plan', branch: 'feat/FEAT-1-x', location: 'origin/feat/FEAT-1-x' })
}

// Checks that the page `html` shows FEAT-1 with `state` and its branch.
function assertShownWorkItem(html, state = 'Prêt') {
  const rows = rowsNaming(html, 'FEAT-1').map(visibleText)
  assert.ok(rows.some((row) => row.includes(state) && row.includes('feat/FEAT-1-x')), `FEAT-1 « ${state} » absent de la page : ${rows.join(' / ')}`)
}

// A clone that knows feat/FEAT-1-x, with FEAT-1, and whose remote can no longer be reached (`injoignable.git`).
function unreachableRemote() {
  const directory = clonedRepository()
  branchWith(directory, 'feat/FEAT-1-x', [{ id: 'FEAT-1', tdd: 'yes', relations: planNotAccepted }])
  git(directory, 'switch', '-q', 'main')
  git(directory, 'remote', 'set-url', 'origin', join(temporaryDirectory('atelier-gone-'), 'injoignable.git').replaceAll('\\', '/'))
  return directory
}

// A repository that knows feat/FEAT-1-x, with FEAT-1, and has two remotes, none of which the rule of the remote chooses.
function unchosenRemote() {
  const directory = makeRepository('main')
  branchWith(directory, 'feat/FEAT-1-x', [{ id: 'FEAT-1', tdd: 'yes', relations: planNotAccepted }])
  git(directory, 'switch', '-q', 'main')
  for (const name of ['alpha', 'beta']) git(directory, 'remote', 'add', name, bareRepository())
  return directory
}

describe('atelier overview: work item on a branch of the remote not yet fetched', () => {
  it('--json : le chantier figure dans le modèle, avec son étape et sa branche [FIX-142 AC-1]', () => {
    const { model } = overviewOf(cloneBehind())
    assertFetchedWorkItem(model)
    assert.deepEqual(model.fetch, { outcome: 'done' })
  })

  it('--html : le chantier figure dans la page, avec son état et sa branche [FIX-142 AC-1]', () => {
    const { html, model } = pageOf(cloneBehind(), '--html')
    assertFetchedWorkItem(model)
    assertShownWorkItem(html)
  })

  it('--open : le chantier figure dans la page, avec son état et sa branche [FIX-142 AC-1]', linuxOnly, () => {
    const { html, model } = pageOf(cloneBehind(), '--open')
    assertFetchedWorkItem(model)
    assertShownWorkItem(html)
  })

  it('branche courante qui suit un autre remote : le remote récupéré est celui de la branche par défaut [FIX-142 AC-1]', () => {
    const directory = cloneBehind()
    git(directory, 'remote', 'add', 'fork', bareRepository())
    fetchWitness(directory, 'fork')
    git(directory, 'switch', '-q', '-c', 'session')
    git(directory, 'config', 'branch.session.remote', 'fork')
    assertFetchedWorkItem(overviewOf(directory).model)
    assert.equal(knowsRef(directory, 'fork/temoin'), false, 'fork récupéré')
  })
})

// Checks a page written without the refs of the remote: the known work item, the warning in the header, the outcome.
// Without a chosen remote the base is unknown: the work item cannot be judged ready, it stays signed.
function assertWarnedPage({ html, model }, outcome) {
  assertShownWorkItem(html, outcome === 'remote-unchosen' ? 'Signé' : 'Prêt')
  assert.match(headerText(html), NOT_FETCHED_WARNING)
  assert.deepEqual(model.fetch, { outcome })
}

// Checks that the error output of `result` names both remotes on a line that `atelier list --ready`, which only says
// that the reference branch is unknown, does not write.
function assertUnchosenCause(directory, result) {
  const known = lines(run(directory, 'list', '--ready').stderr)
  const own = lines(result.stderr).filter((line) => !known.includes(line))
  assert.ok(own.some((line) => /alpha/.test(line) && /beta/.test(line)), `remotes en cause absents de la sortie d’erreur :\n${result.stderr}`)
}

describe('atelier overview: page written although the remote is not fetched', () => {
  it('--html, remote injoignable : page écrite avec les refs connues, avertissement dans l’en-tête, erreur de git sur la sortie d’erreur [FIX-142 AC-2]', () => {
    const page = pageOf(unreachableRemote(), '--html')
    assertWarnedPage(page, 'failed')
    assert.match(page.result.stderr, /injoignable\.git/)
  })

  it('--html, plusieurs remotes sans choix possible : page écrite avec les refs connues, avertissement dans l’en-tête, remotes en cause sur la sortie d’erreur [FIX-142 AC-2]', () => {
    const directory = unchosenRemote()
    const page = pageOf(directory, '--html')
    assertWarnedPage(page, 'remote-unchosen')
    assertUnchosenCause(directory, page.result)
  })

  it('--open, remote injoignable ou plusieurs remotes sans choix possible : même page, même avertissement, même cause [FIX-142 AC-2]', linuxOnly, () => {
    const unreachable = pageOf(unreachableRemote(), '--open')
    assertWarnedPage(unreachable, 'failed')
    assert.match(unreachable.result.stderr, /injoignable\.git/)

    const directory = unchosenRemote()
    const unchosen = pageOf(directory, '--open')
    assertWarnedPage(unchosen, 'remote-unchosen')
    assertUnchosenCause(directory, unchosen.result)
  })
})

describe('atelier overview --json: a fetch that fails', () => {
  it('remote injoignable : JSON valide, schemaVersion 7, fetch.outcome failed sans le message de git, qui va sur la sortie d’erreur [FIX-142 AC-3]', () => {
    const { model, result } = overviewOf(unreachableRemote())
    assert.equal(model.schemaVersion, 7)
    assert.deepEqual(model.fetch, { outcome: 'failed' })
    assert.doesNotMatch(result.stdout, /injoignable/)
    assert.match(result.stderr, /injoignable\.git/)
  })
})

describe('atelier overview: nothing to warn about', () => {
  for (const [label, world, outcome] of [
    ['dépôt sans remote', () => makeRepository('main'), 'no-remote'],
    ['remote récupéré', () => clonedRepository(), 'done'],
  ]) {
    it(`${label} : résultat ${outcome}, aucun avertissement dans l’en-tête ni sur la sortie d’erreur [FIX-142 AC-4]`, () => {
      const { html, model, result } = pageOf(world(), '--html')
      assert.deepEqual(model.fetch, { outcome })
      assert.doesNotMatch(headerText(html), /récupéré|incomplète/)
      assert.equal(result.stderr, '')
    })
  }
})

describe('atelier overview: the fetch never prunes', () => {
  it('branche supprimée du remote et fetch.prune=true : sa ref distante existe toujours après la récupération [FIX-142 AC-5]', () => {
    const directory = cloneBehind()
    git(directory, 'update-ref', 'refs/remotes/origin/feat/supprimee', 'main')
    git(directory, 'config', 'fetch.prune', 'true')
    overviewOf(directory)
    assert.ok(knowsRef(directory, 'origin/feat/FEAT-1-x'), 'origin non récupéré')
    assert.ok(knowsRef(directory, 'origin/feat/supprimee'), 'ref distante élaguée')
  })
})

describe('atelier overview in a companion: fetch of the project', () => {
  it('projet et compagnon ayant chacun un remote : celui du projet est récupéré, jamais celui du compagnon [FIX-142 AC-6]', () => {
    const { companion, project, run: runInProject } = companionWorld()
    fetchWitness(project)
    git(companion, 'remote', 'add', 'origin', bareRepository())
    git(companion, 'push', '-q', 'origin', 'main')
    fetchWitness(companion)

    const result = runInProject('overview', '--json')
    assert.equal(result.status, 0, result.output)
    assert.equal(JSON.parse(result.stdout).mode, 'companion')
    assert.ok(knowsRef(project, 'origin/temoin'), 'remote du projet non récupéré')
    assert.equal(knowsRef(companion, 'origin/temoin'), false, 'remote du compagnon récupéré')
  })
})
