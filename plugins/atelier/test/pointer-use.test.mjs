import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import {
  atelier, atelierRun, git, commit, makeRepository, writeWorkItem, workItemDirectoryOf, pointTo, specData, temporaryDirectory,
} from './helpers.mjs'

// `atelier use <id>`: { status, output } (stdout and stderr).
const use = (directory, id) => atelierRun(directory, 'use', id)

const pointerOf = (directory) => {
  const path = join(directory, '.atelier', 'pointer.json')
  return existsSync(path) ? readFileSync(path, 'utf8') : null
}
const specOf = (directory, id) => readFileSync(join(workItemDirectoryOf(directory, id), 'spec.md'), 'utf8')
const activeOf = (directory) => JSON.parse(atelier(directory, 'status', '--json')).workItem?.id ?? null

// A repository on `branch`: the `main` specs committed on main (no `branch:`), then the `own`
// specs committed on the branch (declaring it, unless they set `branch`).
function repositoryOn(branch, { main = [], own = [] } = {}) {
  const directory = makeRepository('main')
  main.forEach((spec) => writeWorkItem(directory, spec))
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): specs on main')
  git(directory, 'switch', '-q', '-c', branch)
  if (own.length) {
    own.forEach((spec) => writeWorkItem(directory, spec))
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): specs on the branch')
  }
  return directory
}

// A code file of the project, committed, so that it can be modified later.
function withCodeFile(directory) {
  mkdirSync(join(directory, 'src'), { recursive: true })
  writeFileSync(join(directory, 'src', 'app.js'), 'export const a = 1\n')
  git(directory, 'add', '-A')
  commit(directory, 'feat: app')
  return join(directory, 'src', 'app.js')
}

describe('atelier use: pointer and branch header written', () => {
  it('écrit l’entrée de la branche, garde celles des autres branches et pose branch: sans toucher au reste de la spec [FEAT-46 AC-7]', () => {
    const directory = repositoryOn('dev', { main: [{ id: 'FEAT-1' }, { id: 'FEAT-2', relations: { branch: 'disparue' } }] })
    pointTo(directory, 'FEAT-9', 'autre')
    const before = specOf(directory, 'FEAT-1')
    const result = use(directory, 'FEAT-1')
    assert.equal(result.status, 0, result.output)
    assert.deepEqual(JSON.parse(pointerOf(directory)), { autre: 'FEAT-9', dev: 'FEAT-1' })
    assert.equal(specData(directory, 'FEAT-1').branch, 'dev')
    const after = specOf(directory, 'FEAT-1')
    assert.equal(after.replace(/^branch: dev\n/m, ''), before)
    assert.equal(activeOf(directory), 'FEAT-1')

    const previous = specOf(directory, 'FEAT-2')
    assert.equal(use(directory, 'FEAT-2').status, 0)
    assert.equal(specData(directory, 'FEAT-2').branch, 'dev', 'valeur précédente remplacée')
    assert.equal(specOf(directory, 'FEAT-2'), previous.replace('branch: disparue', 'branch: dev'))
    assert.deepEqual(JSON.parse(pointerOf(directory)), { autre: 'FEAT-9', dev: 'FEAT-2' })
  })

  it('dit quand branch: change, pour que la skill sache s’il faut commiter la spec [FEAT-46 AC-7]', () => {
    const directory = repositoryOn('dev', { main: [{ id: 'FEAT-1' }] })
    const first = use(directory, 'FEAT-1')
    assert.equal(first.status, 0, first.output)
    assert.match(first.output, /branch: dev/)
    const again = use(directory, 'FEAT-1')
    assert.equal(again.status, 0, again.output)
    assert.doesNotMatch(again.output, /branch:/)
  })

  it('réécrit un pointeur illisible en pointeur valide [FEAT-46 AC-19]', () => {
    const directory = repositoryOn('dev', { main: [{ id: 'FEAT-1' }] })
    pointTo(directory, 'FEAT-1')
    writeFileSync(join(directory, '.atelier', 'pointer.json'), '{ oops')
    const result = use(directory, 'FEAT-1')
    assert.equal(result.status, 0, result.output)
    assert.match(result.output, /pointer\.json/)
    assert.deepEqual(JSON.parse(pointerOf(directory)), { dev: 'FEAT-1' })
  })
})

describe('atelier use: refusals', () => {
  // Runs `use`, expects a refusal matching `reason`, and checks that the pointer and the spec did not change.
  function assertRefused(directory, id, reason) {
    const pointer = pointerOf(directory)
    const spec = existsSync(workItemDirectoryOf(directory, id)) ? specOf(directory, id) : null
    const result = use(directory, id)
    assert.notEqual(result.status, 0, result.output)
    assert.match(result.output, reason)
    assert.equal(pointerOf(directory), pointer, 'pointeur intact')
    if (spec !== null) assert.equal(specOf(directory, id), spec, 'spec intacte')
  }

  it('refuse un chantier clos, un chantier absent de l’arbre courant et une HEAD détachée [FEAT-46 AC-8]', () => {
    const directory = repositoryOn('dev', { main: [{ id: 'FEAT-1' }, { id: 'FEAT-3', status: 'done' }] })
    assertRefused(directory, 'FEAT-3', /FEAT-3.*clos|clos.*FEAT-3/)
    assertRefused(directory, 'FEAT-99', /FEAT-99/)
    git(directory, 'switch', '-q', '--detach')
    assertRefused(directory, 'FEAT-1', /HEAD détachée/)
  })

  it('refuse de changer de chantier avec du code modifié ou non suivi non commité [FEAT-46 AC-8]', () => {
    const directory = repositoryOn('dev', { main: [{ id: 'FEAT-1' }, { id: 'FEAT-2' }] })
    const code = withCodeFile(directory)
    pointTo(directory, 'FEAT-1')
    writeFileSync(code, 'export const a = 2\n')
    assertRefused(directory, 'FEAT-2', /non commit/)
    git(directory, 'checkout', '--', 'src/app.js')
    writeFileSync(join(directory, 'src', 'new.js'), 'export const b = 1\n')
    assertRefused(directory, 'FEAT-2', /non commit/)
  })

  it('refuse aussi de quitter avec du code non commité un chantier actif par le repli [FEAT-46 AC-8]', () => {
    const directory = repositoryOn('dev', { main: [{ id: 'FEAT-2' }], own: [{ id: 'FEAT-1' }] })
    const code = withCodeFile(directory)
    assert.equal(activeOf(directory), 'FEAT-1')
    writeFileSync(code, 'export const a = 2\n')
    assertRefused(directory, 'FEAT-2', /non commit/)
  })

  it('refuse une branche dont le nom ne se relirait pas dans branch: [FEAT-46 AC-7, AC-8]', () => {
    const directory = repositoryOn("feat/x'", { main: [{ id: 'FEAT-1' }] })
    assertRefused(directory, 'FEAT-1', /feat\/x'/)
  })

  it('rattache une branche dont le nom contient # [FEAT-46 AC-7]', () => {
    const directory = repositoryOn('fix/#12-login', { main: [{ id: 'FEAT-1' }] })
    const result = use(directory, 'FEAT-1')
    assert.equal(result.status, 0, result.output)
    assert.equal(specData(directory, 'FEAT-1').branch, 'fix/#12-login')
    assert.equal(activeOf(directory), 'FEAT-1')
  })

  it('ne bloque pas : modifications dans freePaths ou dans les chantiers, aucun chantier actif, chantier clos désigné, même chantier [FEAT-46 AC-8]', () => {
    const directory = repositoryOn('dev', { main: [{ id: 'FEAT-1' }, { id: 'FEAT-2' }, { id: 'FEAT-3', status: 'done' }] })
    const code = withCodeFile(directory)
    pointTo(directory, 'FEAT-1')
    writeFileSync(join(directory, 'README.md'), '# Projet\n')
    writeFileSync(join(workItemDirectoryOf(directory, 'FEAT-1'), 'notes.md'), 'notes\n')
    assert.equal(use(directory, 'FEAT-2').status, 0, 'freePaths et dossier des chantiers')
    assert.equal(activeOf(directory), 'FEAT-2')

    writeFileSync(code, 'export const a = 2\n')
    assert.equal(use(directory, 'FEAT-2').status, 0, 'vers le chantier déjà actif')

    const other = repositoryOn('dev', { main: [{ id: 'FEAT-1' }, { id: 'FEAT-3', status: 'done' }] })
    writeFileSync(join(other, 'loose.js'), 'export const c = 1\n')
    assert.equal(use(other, 'FEAT-1').status, 0, 'sans chantier actif')
    git(other, 'switch', '-q', '-c', 'clos')
    pointTo(other, 'FEAT-3')
    assert.equal(use(other, 'FEAT-1').status, 0, 'avec seulement un chantier clos désigné')
  })
})

describe('atelier use: warnings', () => {
  it('avertit en nommant le chantier quitté quand ses tests sont figés sans revue enregistrée [FEAT-46 AC-9]', () => {
    const directory = repositoryOn('dev', {
      main: [
        { id: 'FEAT-1', tdd: 'yes', relations: { tests_commit: 'abc1234' } },
        { id: 'FEAT-2' },
        { id: 'FEAT-4', tdd: 'yes', relations: { tests_commit: 'abc1234', reviewed_commit: 'def5678' } },
      ],
    })
    pointTo(directory, 'FEAT-1')
    const result = use(directory, 'FEAT-2')
    assert.equal(result.status, 0, result.output)
    assert.match(result.output, /FEAT-1/)
    assert.equal(activeOf(directory), 'FEAT-2')

    pointTo(directory, 'FEAT-4')
    const reviewed = use(directory, 'FEAT-2')
    assert.equal(reviewed.status, 0, reviewed.output)
    assert.doesNotMatch(reviewed.output, /FEAT-4/)
  })

  it('avertit en nommant l’ancienne branche quand elle existe encore, localement ou sur le remote [FEAT-46 AC-9]', () => {
    const directory = repositoryOn('dev', {
      main: [{ id: 'FEAT-1', relations: { branch: 'feat/locale' } }, { id: 'FEAT-2', relations: { branch: 'feat/distante' } }, { id: 'FEAT-3', relations: { branch: 'feat/supprimee' } }],
    })
    git(directory, 'branch', 'feat/locale', 'main')
    const origin = temporaryDirectory('atelier-use-origin-')
    git(origin, 'init', '-q', '--bare', '-b', 'main')
    git(directory, 'remote', 'add', 'origin', origin)
    git(directory, 'push', '-q', 'origin', 'main:feat/distante')
    git(directory, 'fetch', '-q', 'origin')

    for (const [id, previous] of [['FEAT-1', 'feat/locale'], ['FEAT-2', 'feat/distante']]) {
      const result = use(directory, id)
      assert.equal(result.status, 0, result.output)
      assert.match(result.output, new RegExp(previous), id)
      assert.equal(specData(directory, id).branch, 'dev', id)
    }
    const gone = use(directory, 'FEAT-3')
    assert.equal(gone.status, 0, gone.output)
    assert.doesNotMatch(gone.output, /feat\/supprimee/)
  })
})

describe('atelier use: identifier case', () => {
  it('accepte l’identifiant en minuscules, comme path et open, et pointe l’identifiant normalisé [FEAT-46 AC-7]', () => {
    const directory = repositoryOn('dev', { main: [{ id: 'FEAT-1' }] })
    const result = use(directory, 'feat-1')
    assert.equal(result.status, 0, result.output)
    assert.deepEqual(JSON.parse(pointerOf(directory)), { dev: 'FEAT-1' })
    assert.equal(specData(directory, 'FEAT-1').branch, 'dev')
  })
})
