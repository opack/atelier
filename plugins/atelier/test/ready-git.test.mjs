import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { cpSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { causesOf, commit, draftsWithCauses, draftsWithoutCause, git, makeRepository, planNotAccepted, temporaryDirectory, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// `atelier list --ready` on real repositories: the reference branch (its remote-tracking ref when
// there is one, origin/HEAD resolved), the committed tree of HEAD when the base is the current
// branch, and the dependencies living only on the current branch.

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

// A bare remote `origin` for `directory`, with `main` pushed.
function addOrigin(directory) {
  const origin = temporaryDirectory('atelier-feat86-origin-')
  git(origin, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', 'origin', origin)
  git(directory, 'push', '-q', 'origin', 'main')
}

// Pushes to origin/main a commit made on top of main by `change`, without moving the local main.
function pushAheadOfLocalMain(directory, change) {
  git(directory, 'switch', '-q', '-c', 'scratch', 'main')
  change()
  commitAll(directory, 'docs(work-items): ahead')
  git(directory, 'push', '-q', 'origin', 'scratch:main')
  git(directory, 'switch', '-q', 'main')
  git(directory, 'branch', '-q', '-D', 'scratch')
  git(directory, 'fetch', '-q', 'origin')
}

describe('atelier list --ready on the reference branch', () => {
  it('prêt : signé, à planifier ; brouillons à part, sans cause quand leurs dépendances sont done ; commencés, clos et EPIC exclus ; une dépendance d’une seule version compte [FEAT-86 AC-1]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FIX-10', status: 'done' })
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft', relations: { rel_depends_on: 'FIX-10' } })
    writeWorkItem(directory, { id: 'FEAT-4', status: 'signed', relations: planNotAccepted })
    writeWorkItem(directory, { id: 'TEC-5', status: 'signed', files: PLAN })
    writeWorkItem(directory, { id: 'FIX-6', status: 'done' })
    writeWorkItem(directory, { id: 'FIX-7', status: 'abandoned' })
    writeWorkItem(directory, { id: 'EPIC-8', status: 'draft' })
    writeWorkItem(directory, { id: 'FEAT-20', status: 'draft' })
    writeWorkItem(directory, { id: 'FIX-21', status: 'draft' })
    commitAll(directory)
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-20-x')
    writeWorkItem(directory, { id: 'FEAT-20', status: 'draft', relations: { rel_depends_on: 'FIX-21' } })
    commitAll(directory)
    git(directory, 'switch', '-q', 'main')

    const result = ready(directory)
    assert.deepEqual(ids(result.ready), ['FEAT-4'])
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-3', 'FIX-21'])
    assert.deepEqual(ids(draftsWithCauses(result)), ['FEAT-20'])
    assert.deepEqual(causesOf(result, 'FEAT-20'), [{ cause: 'not-done', dependency: 'FIX-21', status: 'draft' }])
  })

  describe('causes of the work items not started', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'TEC-30', status: 'draft', relations: { rel_depends_on: 'FIX-31, FEAT-32, FIX-33, FEAT-34, TEC-99' } })
    writeWorkItem(directory, { id: 'FIX-31', status: 'done' })
    writeWorkItem(directory, { id: 'FIX-33', status: 'abandoned' })
    writeWorkItem(directory, { id: 'FEAT-34', status: 'signed', files: PLAN })
    commitAll(directory)
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-32-x')
    writeWorkItem(directory, { id: 'FEAT-32', status: 'done' })
    commitAll(directory)
    git(directory, 'switch', '-q', 'main')

    it('JSON : une cause par dépendance non livrée, dans l’ordre, la branche où elle est done [FEAT-86 AC-2]', () => {
      assert.deepEqual(causesOf(ready(directory), 'TEC-30'), [
        { cause: 'not-in-base', dependency: 'FEAT-32', status: 'done', branches: ['feat/FEAT-32-x'], uncommitted: false },
        { cause: 'abandoned', dependency: 'FIX-33', status: 'abandoned' },
        { cause: 'not-done', dependency: 'FEAT-34', status: 'signed' },
        { cause: 'not-found', dependency: 'TEC-99' },
      ])
    })

    it('texte : la section des brouillons, chaque cause en mots sous son chantier, pas la liste ordinaire [FEAT-86 AC-2]', () => {
      const result = run(directory)
      assert.equal(result.status, 0, result.output)
      const lines = result.stdout.split(/\r?\n/)
      assert.ok(lines.includes('Brouillons'), result.stdout)
      assert.match(result.stdout, /^Prêts : aucun$/m)
      const position = lines.findIndex((line) => line.startsWith('TEC-30 '))
      assert.ok(position >= 0, result.stdout)
      const causes = lines.slice(position + 1).join('\n')
      assert.match(causes, /^\s+FEAT-32 : livrée mais pas dans la branche de base \(done sur feat\/FEAT-32-x\)$/m)
      assert.match(causes, /^\s+FIX-33 : abandonnée$/m)
      assert.match(causes, /^\s+FEAT-34 : pas livrée \(statut : signed\)$/m)
      assert.match(causes, /^\s+TEC-99 : introuvable$/m)
      assert.ok(!lines.some((line) => line.startsWith('FEAT-34 ')), 'un chantier commencé n’est pas listé')
    })
  })

  it('dépendances sur la branche courante seulement : done commitée, done sur le disque, draft ; jamais introuvables [FEAT-86 AC-3]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FIX-51', status: 'draft', relations: { rel_depends_on: 'FEAT-50, FEAT-52, FEAT-55' } })
    commitAll(directory)
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    writeWorkItem(directory, { id: 'FEAT-50', status: 'done' })
    writeWorkItem(directory, { id: 'FEAT-52', status: 'signed', files: PLAN })
    writeWorkItem(directory, { id: 'FEAT-55', status: 'draft' })
    commitAll(directory)
    writeWorkItem(directory, { id: 'FEAT-52', status: 'done', files: PLAN })

    assert.deepEqual(causesOf(ready(directory), 'FIX-51'), [
      { cause: 'not-in-base', dependency: 'FEAT-50', status: 'done', branches: ['feat/FEAT-1-x'], uncommitted: false },
      { cause: 'not-in-base', dependency: 'FEAT-52', status: 'done', branches: [], uncommitted: true },
      { cause: 'not-done', dependency: 'FEAT-55', status: 'draft' },
    ])
    assert.match(run(directory).stdout, /^\s+FEAT-52 : livrée mais pas dans la branche de base \(done sur le disque, pas commitée\)$/m)
  })

  it('branche de référence = branche courante sans remote : lue dans l’arbre commité de HEAD, jamais sur le disque [FEAT-86 AC-5]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FIX-10', status: 'signed', files: PLAN })
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft', relations: { rel_depends_on: 'FIX-10' } })
    commitAll(directory)
    writeWorkItem(directory, { id: 'FIX-10', status: 'done', files: PLAN })

    assert.deepEqual(causesOf(ready(directory), 'FEAT-3'), [{ cause: 'not-in-base', dependency: 'FIX-10', status: 'done', branches: [], uncommitted: true }])
    assert.match(run(directory).stdout, /^\s+FIX-10 : livrée mais pas dans la branche de base \(done sur le disque, pas commitée\)$/m)
    commitAll(directory, 'docs(work-items): FIX-10 done')
    assert.deepEqual(ids(draftsWithoutCause(ready(directory))), ['FEAT-3'])
  })

  for (const withOriginHead of [true, false]) {
    it(`ref de suivi plus avancée que le main local, ${withOriginHead ? 'origin/HEAD résolu vers origin/main' : 'sans origin/HEAD'} : c’est elle qui est lue [FEAT-86 AC-6]`, () => {
      const directory = makeRepository('main')
      writeWorkItem(directory, { id: 'FIX-10', status: 'draft' })
      writeWorkItem(directory, { id: 'FEAT-3', status: 'draft', relations: { rel_depends_on: 'FIX-10' } })
      commitAll(directory)
      addOrigin(directory)
      if (withOriginHead) git(directory, 'remote', 'set-head', 'origin', 'main')
      pushAheadOfLocalMain(directory, () => writeWorkItem(directory, { id: 'FIX-10', status: 'done' }))
      if (!withOriginHead) {
        // git fetch creates origin/HEAD since git 2.48 (remote.origin.followRemoteHEAD): remove it.
        git(directory, 'remote', 'set-head', 'origin', '-d')
        assert.throws(() => git(directory, 'rev-parse', '--verify', '-q', 'refs/remotes/origin/HEAD'))
      }

      const result = ready(directory)
      assert.ok(ids(draftsWithoutCause(result)).includes('FEAT-3'), JSON.stringify(result))
      assert.ok(!ids(result.blocked).includes('FEAT-3'), JSON.stringify(result))
    })
  }

  it('origin/HEAD vers origin/develop, origin/main en retard : la cible d’origin/HEAD est lue [FEAT-86 AC-6]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FIX-10', status: 'draft' })
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft', relations: { rel_depends_on: 'FIX-10' } })
    commitAll(directory)
    addOrigin(directory)
    git(directory, 'switch', '-q', '-c', 'develop')
    writeWorkItem(directory, { id: 'FIX-10', status: 'done', relations: { branch: '' } })
    commitAll(directory, 'docs(work-items): FIX-10 done')
    git(directory, 'push', '-q', 'origin', 'develop')
    git(directory, 'switch', '-q', 'main')
    git(directory, 'branch', '-q', '-D', 'develop')
    git(directory, 'remote', 'set-head', 'origin', 'develop')

    const result = ready(directory)
    assert.ok(ids(draftsWithoutCause(result)).includes('FEAT-3'), JSON.stringify(result))
    assert.ok(!ids(result.blocked).includes('FEAT-3'), JSON.stringify(result))
  })

  it('branche de référence introuvable : message sur la sortie d’erreur, aucun chantier jugé, avertissement no-reference-branch, code 0 [FEAT-86 AC-7]', () => {
    const directory = makeRepository('trunk')
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft' })
    writeWorkItem(directory, { id: 'FIX-4', status: 'draft', relations: { rel_depends_on: 'TEC-99' } })
    commitAll(directory)

    const json = run(directory, '--json')
    assert.equal(json.status, 0, json.output)
    const result = JSON.parse(json.stdout)
    assert.deepEqual(result.ready, [])
    assert.deepEqual(result.blocked, [])
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-3', 'FIX-4'])
    assert.deepEqual(result.warnings, [{ code: 'no-reference-branch' }])
    assert.match(json.stderr, /branche de référence/)
    const text = run(directory)
    assert.equal(text.status, 0, text.output)
    assert.match(text.stderr, /branche de référence/)
    assert.match(text.stdout, /^Brouillons\nFEAT-3 .*\nFIX-4 /m)
    assert.doesNotMatch(text.stdout, /TEC-99/, 'la dépendance de FIX-4 n’est pas jugée')
  })

  it('deux dossiers du même identifiant dans l’arbre courant : --ready n’écrit rien sur la sortie d’erreur [FEAT-89 AC-7]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft' })
    cpSync(workItemDirectoryOf(directory, 'FEAT-3'), join(directory, 'docs', 'work-items', 'FEAT-3-autre'), { recursive: true })
    commitAll(directory)

    for (const result of [run(directory), run(directory, '--json')]) {
      assert.equal(result.status, 0, result.output)
      assert.equal(result.stderr, '')
    }
  })

  it('branche courante sans commit : refus clair, code 1, au lieu de ranger le disque sous un nom vide', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '--orphan', 'orphan')
    mkdirSync(join(directory, '.claude'), { recursive: true })
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items' }))
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft', relations: { branch: '' } })

    const result = run(directory)
    assert.equal(result.status, 1, result.output)
    assert.match(result.stderr, /commit/)
  })
})

describe('arguments of atelier list --ready', () => {
  const directory = makeRepository('main')
  writeWorkItem(directory, { id: 'FEAT-3', status: 'draft' })
  commitAll(directory)

  it('un mot de recherche ou une option de filtre ou de tri : refus qui la nomme, code 1 ; --json accepté [FEAT-86 AC-13]', () => {
    const word = run(directory, 'page')
    assert.equal(word.status, 1, word.output)
    assert.match(word.stderr, /page/)
    for (const option of [['--status', 'draft'], ['--type', 'FEAT'], ['--parent', 'EPIC-1'], ['--all'], ['--sort', 'id']]) {
      const refused = run(directory, ...option)
      assert.equal(refused.status, 1, `${option.join(' ')} : ${refused.output}`)
      assert.match(refused.stderr, new RegExp(option[0]))
    }
    assert.deepEqual(ids(draftsWithoutCause(ready(directory))), ['FEAT-3'])
  })
})

describe('work items delivered in the reference branch, still open in the current tree', () => {
  it('done dans la branche de référence : ni prêt, ni brouillon, ni compté dans les travaux en cours, les autres le restent [FEAT-143 AC-21]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-3', status: 'signed', relations: planNotAccepted })
    writeWorkItem(directory, { id: 'FEAT-4', status: 'signed', files: PLAN })
    writeWorkItem(directory, { id: 'TEC-5', status: 'draft' })
    writeWorkItem(directory, { id: 'FEAT-6', status: 'signed', relations: planNotAccepted })
    writeWorkItem(directory, { id: 'FEAT-7', status: 'signed', files: PLAN })
    writeWorkItem(directory, { id: 'TEC-8', status: 'draft' })
    commitAll(directory)
    git(directory, 'branch', '-q', 'feat/FEAT-9-x')
    for (const id of ['FEAT-3', 'FEAT-4', 'TEC-5']) {
      writeWorkItem(directory, { id, status: 'done' })
    }
    commitAll(directory, 'docs(work-items): delivered')
    git(directory, 'switch', '-q', 'feat/FEAT-9-x')

    const result = ready(directory)
    assert.deepEqual(ids(result.ready), ['FEAT-6'])
    assert.deepEqual(result.blocked, [])
    assert.deepEqual(ids(draftsWithoutCause(result)), ['TEC-8'])
    assert.equal(result.wip.count, 1)
  })
})
