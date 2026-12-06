import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import * as pureIdentifiers from '../lib/identifiers.mjs'
import { parsePointer, resolveActiveWorkItem } from '../lib/pointer.mjs'
import * as pointerModule from '../lib/pointer.mjs'
import {
  atelier, atelierRun, atelierBin, git, commit, makeRepository, writeWorkItem, workItemDirectoryOf, pointTo, epicPlan, mjsFiles, temporaryDirectory,
} from './helpers.mjs'

const libDirectory = fileURLToPath(new URL('../lib/', import.meta.url))

// `status --json` of the repository, with what it printed on stderr (`output`).
function status(directory) {
  const result = spawnSync(process.execPath, [atelierBin, 'status', '--json'], {
    cwd: directory,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
  })
  assert.equal(result.status, 0, result.stderr)
  return { ...JSON.parse(result.stdout), output: result.stderr }
}

// The decision of the write guard for a code file: '' when allowed, else the reason of the refusal.
function guardOnCode(directory) {
  const output = execFileSync(process.execPath, [atelierBin, 'hook-guard'], {
    cwd: directory,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
    stdio: ['pipe', 'pipe', 'pipe'],
    input: JSON.stringify({ cwd: directory, tool_name: 'Write', tool_input: { file_path: join(directory, 'src', 'app.js'), content: 'export const a = 1\n' } }),
  })
  return output.trim() ? JSON.parse(output).hookSpecificOutput.permissionDecisionReason : ''
}

// A repository on `branch` (created from main) holding the given work items, committed.
function repositoryOn(branch, specs) {
  const directory = makeRepository('main')
  git(directory, 'switch', '-q', '-c', branch)
  specs.forEach((spec) => writeWorkItem(directory, spec))
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): specs')
  return directory
}

const noBranch = { branch: '' }

describe('active work item resolved by the pointer', () => {
  it('l’entrée du pointeur pour la branche courante désigne le chantier actif, même si un autre déclare la branche [FEAT-46 AC-1]', () => {
    const directory = repositoryOn('dev', [
      { id: 'FEAT-1', relations: noBranch },
      { id: 'FEAT-2' },
    ])
    pointTo(directory, 'FEAT-1')
    const summary = status(directory)
    assert.equal(summary.workItem?.id, 'FEAT-1')
    assert.equal(summary.workItemSource, 'pointer')
  })

  it('le chantier actif suit la branche : A, puis B, puis de nouveau A [FEAT-46 AC-2]', () => {
    const directory = repositoryOn('a', [{ id: 'FEAT-1', relations: noBranch }])
    pointTo(directory, 'FEAT-1')
    git(directory, 'switch', '-q', '-c', 'b', 'main')
    writeWorkItem(directory, { id: 'FEAT-2', relations: noBranch })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): FEAT-2')
    pointTo(directory, 'FEAT-2')
    assert.equal(status(directory).workItem?.id, 'FEAT-2')
    git(directory, 'switch', '-q', 'a')
    assert.equal(status(directory).workItem?.id, 'FEAT-1')
    git(directory, 'switch', '-q', 'b')
    assert.equal(status(directory).workItem?.id, 'FEAT-2')
  })

  it('deux worktrees, chacun avec son pointeur : la garde applique les règles de son propre chantier [FEAT-46 AC-11]', () => {
    // FEAT-1 is in TDD without frozen tests: code is refused. FEAT-2 is signed without TDD: code is allowed.
    const first = repositoryOn('a', [{ id: 'FEAT-1', tdd: 'yes', relations: noBranch }])
    const second = join(temporaryDirectory('atelier-worktree-'), 'b')
    git(first, 'worktree', 'add', '-q', '-b', 'b', second, 'main')
    writeWorkItem(second, { id: 'FEAT-2', tdd: 'no', relations: noBranch })
    git(second, 'add', '-A')
    commit(second, 'docs(work-items): FEAT-2')
    pointTo(first, 'FEAT-1')
    pointTo(second, 'FEAT-2')
    assert.match(guardOnCode(first), /FEAT-1/)
    assert.equal(guardOnCode(second), '')
    assert.equal(status(first).workItem?.id, 'FEAT-1')
    assert.equal(status(second).workItem?.id, 'FEAT-2')
  })
})

describe('active work item resolved by the spec header branch', () => {
  it('sans entrée du pointeur, le seul chantier non clos qui déclare la branche est actif ; clos et EPIC sans branche d’intégration ne comptent pas [FEAT-46 AC-3]', () => {
    const directory = repositoryOn('dev', [
      { id: 'FEAT-1' },
      { id: 'FEAT-2', status: 'done' },
      { id: 'FEAT-3', status: 'abandoned' },
      { id: 'EPIC-4', files: epicPlan },
    ])
    const summary = status(directory)
    assert.equal(summary.workItem?.id, 'FEAT-1')
    assert.equal(summary.workItemSource, 'header')
  })

  it('un EPIC sans branche d’intégration qui déclare la branche n’est jamais actif par le repli [FEAT-46 AC-3]', () => {
    const directory = repositoryOn('epic/EPIC-4-x', [{ id: 'EPIC-4', files: epicPlan }])
    const summary = status(directory)
    assert.equal(summary.workItem, null)
    assert.equal(summary.workItemSource, null)
  })

  it('un EPIC à branche d’intégration qui déclare sa branche y est actif, et la garde refuse le code [FEAT-46 AC-12]', () => {
    const directory = repositoryOn('epic/EPIC-5-x', [
      { id: 'EPIC-5', relations: { integration_branch: 'yes' }, files: epicPlan },
      { id: 'FEAT-6', status: 'done', relations: { rel_parent: 'EPIC-5', branch: 'feat/FEAT-6-x' } },
      { id: 'FEAT-7', status: 'done', relations: { rel_parent: 'EPIC-5', branch: 'epic/EPIC-5-x' } },
    ])
    const summary = status(directory)
    assert.equal(summary.workItem?.id, 'EPIC-5')
    assert.equal(summary.workItemSource, 'header')
    assert.match(guardOnCode(directory), /EPIC-5/)
  })
})

describe('end of the heuristics', () => {
  it('ni le nom de la branche ni les commits [<ID>] ne rendent un chantier actif [FEAT-46 AC-5]', () => {
    const directory = repositoryOn('feat/FEAT-12-budget', [{ id: 'FEAT-12', relations: noBranch }])
    commit(directory, 'feat(budget): [FEAT-12] add budget')
    const summary = status(directory)
    assert.equal(summary.workItem, null)
    assert.equal(summary.workItemSource, null)
    assert.match(guardOnCode(directory), /aucun chantier actif/i)
  })

  it('les fonctions de déduction par nom de branche et par commits n’existent plus ; celles de next-id restent [FEAT-46 AC-5]', () => {
    const source = mjsFiles(libDirectory).map((file) => readFileSync(file, 'utf8')).join('\n')
    for (const name of ['workItemIdFromCommitSubjects', 'workItemIdFromBranchCommits', 'branchCommitSubjects']) {
      assert.doesNotMatch(source, new RegExp(`\\b${name}\\b`), name)
    }
    assert.equal(typeof pureIdentifiers.branchNameIdentifiers, 'function')
    assert.equal(typeof pureIdentifiers.commitSubjectIdentifiers, 'function')
  })
})

describe('unusable pointer entries', () => {
  it('une entrée vers un chantier clos, absent, ou un dossier sans spec est ignorée : le repli s’applique [FEAT-46 AC-6]', () => {
    for (const [pointed, extra] of [['FEAT-9', { id: 'FEAT-9', status: 'done', relations: noBranch }], ['FEAT-99', null], ['FEAT-11', 'no-spec']]) {
      const directory = repositoryOn('dev', [{ id: 'FEAT-10' }, ...(extra && extra !== 'no-spec' ? [extra] : [])])
      if (extra === 'no-spec') {
        const folder = workItemDirectoryOf(directory, 'FEAT-11')
        mkdirSync(folder, { recursive: true })
        writeFileSync(join(folder, 'plan.md'), '# Plan\n')
      }
      pointTo(directory, pointed)
      const summary = status(directory)
      assert.equal(summary.workItem?.id, 'FEAT-10', pointed)
      assert.equal(summary.workItemSource, 'header', pointed)
    }
  })

  it('un pointeur illisible vaut un pointeur vide, avec un avertissement qui le nomme ; la garde décide comme sans pointeur [FEAT-46 AC-19]', () => {
    const directory = repositoryOn('dev', [{ id: 'FEAT-8', tdd: 'no' }])
    pointTo(directory, 'FEAT-8')
    writeFileSync(join(directory, '.atelier', 'pointer.json'), '{ oops')
    const summary = status(directory)
    assert.equal(summary.workItem?.id, 'FEAT-8')
    assert.equal(summary.workItemSource, 'header')
    assert.match(summary.output, /pointer\.json/)
    assert.equal(guardOnCode(directory), '')
  })
})

describe('closed work item designated by the pointer', () => {
  it('juste après set-status done, le chantier pointé reste lisible par status (base, PR) et la garde le dit clos [FEAT-46 AC-18]', () => {
    const directory = repositoryOn('dev', [
      { id: 'FEAT-3', status: 'done' },
      { id: 'FEAT-7', status: 'done' },
    ])
    pointTo(directory, 'FEAT-7')
    const summary = status(directory)
    assert.equal(summary.workItem?.id, 'FEAT-7')
    assert.equal(summary.workItem.status, 'done')
    assert.equal(summary.workItem.baseBranch, 'main')
    assert.match(summary.nextStep, /PR/)
    assert.match(guardOnCode(directory), /FEAT-7 est clos/)
  })

  it('sans entrée du pointeur, un chantier clos qui déclare la branche n’est jamais rendu [FEAT-46 AC-18]', () => {
    const directory = repositoryOn('dev', [{ id: 'FEAT-7', status: 'done' }])
    const summary = status(directory)
    assert.equal(summary.workItem, null)
    assert.equal(summary.workItemSource, null)
  })
})

describe('resolution order, as a pure function', () => {
  const header = (id, data = {}) => ({ id, data: { type: id.split('-')[0], status: 'signed', branch: 'dev', ...data } })
  const open = [header('FEAT-1'), header('FEAT-2')]
  const closed = header('FEAT-3', { status: 'done' })

  it('un chantier clos pointé est rendu quand le repli trouve plusieurs candidats, qui restent listés [FEAT-46 AC-18]', () => {
    assert.deepEqual(
      resolveActiveWorkItem({ branch: 'dev', entries: { dev: 'FEAT-3' }, headers: [...open, closed] }),
      { id: 'FEAT-3', source: 'pointer', candidates: ['FEAT-1', 'FEAT-2'] },
    )
  })

  it('un chantier clos pointé cède la place au seul candidat ouvert du repli [FEAT-46 AC-6, AC-18]', () => {
    assert.deepEqual(
      resolveActiveWorkItem({ branch: 'dev', entries: { dev: 'FEAT-3' }, headers: [open[0], closed] }),
      { id: 'FEAT-1', source: 'header', candidates: [] },
    )
  })

  it('candidates ne liste que les candidats d’un repli ambigu : vide quand un chantier est actif par le pointeur ou par branch: [FEAT-46 AC-1, AC-3]', () => {
    assert.deepEqual(resolveActiveWorkItem({ branch: 'dev', entries: { dev: 'FEAT-1' }, headers: open }).candidates, [])
    assert.deepEqual(resolveActiveWorkItem({ branch: 'dev', entries: {}, headers: [open[0]] }).candidates, [])
    assert.deepEqual(resolveActiveWorkItem({ branch: 'dev', entries: {}, headers: open }), { id: null, source: null, candidates: ['FEAT-1', 'FEAT-2'] })
  })

  it('un pointeur dont une valeur n’est pas une chaîne non vide a des entrées invalides, ignorées et signalées [FEAT-46 AC-19]', () => {
    const { entries, problem } = parsePointer('{"dev": 5, "main": "FEAT-1"}')
    assert.ok(problem, 'problème signalé')
    assert.deepEqual(entries, { main: 'FEAT-1' })
    assert.equal(parsePointer('{"dev": "FEAT-1"}').problem, null)
  })
})

describe('closed work item designated on a shared branch', () => {
  it('sur une branche que déclarent deux chantiers ouverts, le chantier pointé juste clos reste lisible par status [FEAT-46 AC-18]', () => {
    const directory = repositoryOn('dev', [{ id: 'FEAT-1' }, { id: 'FEAT-2' }, { id: 'FEAT-7', status: 'done' }])
    pointTo(directory, 'FEAT-7')
    const summary = status(directory)
    assert.equal(summary.workItem?.id, 'FEAT-7')
    assert.equal(summary.workItem.baseBranch, 'main')
    assert.match(guardOnCode(directory), /FEAT-7 est clos/)
  })
})

// The message shared by the guard, the commands needing an active work item and the session start hook.
const noActiveMessage = (candidates) => pointerModule.noActiveWorkItemMessage(candidates)

describe('message when no work item is active', () => {
  it('deux chantiers déclarent la branche : garde, commande et démarrage donnent le même message, qui les nomme et propose /atelier:use [FEAT-46 AC-4]', () => {
    const directory = repositoryOn('dev', [{ id: 'FEAT-1' }, { id: 'FEAT-2' }])
    const summary = status(directory)
    assert.equal(summary.workItem, null)
    assert.deepEqual(summary.candidates, ['FEAT-1', 'FEAT-2'])
    const message = noActiveMessage(['FEAT-1', 'FEAT-2'])
    assert.match(message, /FEAT-1/)
    assert.match(message, /FEAT-2/)
    assert.match(message, /\/atelier:use/)
    assert.ok(guardOnCode(directory).includes(message), guardOnCode(directory))
    const command = atelierRun(directory, 'set-tdd', 'no', 'essai')
    assert.notEqual(command.status, 0)
    assert.ok(command.output.includes(message), command.output)
    assert.ok(atelier(directory, 'hook-session-start').includes(message))
  })

  it('sans candidat, candidates vaut [] et le message propose /atelier:new sans nommer de chantier [FEAT-46 AC-4]', () => {
    const directory = repositoryOn('dev', [{ id: 'FEAT-1', relations: noBranch }])
    assert.deepEqual(status(directory).candidates, [])
    const message = noActiveMessage([])
    assert.match(message, /\/atelier:new/)
    assert.doesNotMatch(message, /FEAT-/)
    assert.ok(guardOnCode(directory).includes(message), guardOnCode(directory))
    const command = atelierRun(directory, 'set-tdd', 'no', 'essai')
    assert.notEqual(command.status, 0)
    assert.ok(command.output.includes(message), command.output)
  })

  it('un chantier actif donne candidates [] dans status --json [FEAT-46 AC-4]', () => {
    const directory = repositoryOn('dev', [{ id: 'FEAT-1' }])
    assert.deepEqual(status(directory).candidates, [])
  })
})

describe('session start without an active work item', () => {
  it('le démarrage propose /atelier:use pour un FEAT non clos sans branch:, jamais pour un EPIC sans branche d’intégration ni un chantier clos [FEAT-46 AC-14]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-5', status: 'signed' })
    writeWorkItem(directory, { id: 'EPIC-6', status: 'signed' })
    writeWorkItem(directory, { id: 'FEAT-9', status: 'done' })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): specs')
    const output = atelier(directory, 'hook-session-start')
    assert.match(output, /\/atelier:use FEAT-5/)
    assert.doesNotMatch(output, /EPIC-6/)
    assert.doesNotMatch(output, /FEAT-9/)
  })

  it('le démarrage signale un pointeur illisible en nommant le fichier [FEAT-46 AC-19]', () => {
    const directory = repositoryOn('dev', [{ id: 'FEAT-8' }])
    pointTo(directory, 'FEAT-8')
    writeFileSync(join(directory, '.atelier', 'pointer.json'), '{ oops')
    assert.match(atelier(directory, 'hook-session-start'), /pointer\.json/)
  })
})

describe('source shown by status', () => {
  it('actif par le repli, status l’indique « (par `branch:`) », jamais « déduit des commits » ; actif par le pointeur, non [FEAT-46 AC-15]', () => {
    const directory = repositoryOn('dev', [{ id: 'FEAT-1' }, { id: 'FEAT-2', relations: noBranch }])
    const byHeader = atelier(directory, 'status')
    assert.match(byHeader, /FEAT-1/)
    assert.ok(byHeader.includes('(par `branch:`)'), byHeader)
    assert.doesNotMatch(byHeader, /déduit des commits/)
    assert.doesNotMatch(atelier(directory, 'hook-session-start'), /déduit des commits/)
    pointTo(directory, 'FEAT-2')
    const byPointer = atelier(directory, 'status')
    assert.match(byPointer, /FEAT-2/)
    assert.ok(!byPointer.includes('(par `branch:`)'), byPointer)
  })
})

describe('detached HEAD', () => {
  it('HEAD détachée : aucun chantier actif, même pointé ou déclaré [FEAT-46 AC-8]', () => {
    assert.deepEqual(
      resolveActiveWorkItem({ branch: 'HEAD', entries: { HEAD: 'FEAT-1' }, headers: [{ id: 'FEAT-1', data: { type: 'FEAT', status: 'signed', branch: 'HEAD' } }] }),
      { id: null, source: null, candidates: [] },
    )
  })

  it('HEAD détachée dans un dépôt : aucun chantier actif [FEAT-46 AC-8]', () => {
    const directory = repositoryOn('dev', [{ id: 'FEAT-1' }])
    pointTo(directory, 'FEAT-1')
    git(directory, 'switch', '-q', '--detach')
    assert.equal(status(directory).workItem, null)
  })

  it('en HEAD détachée, la garde et le démarrage demandent de revenir sur une branche, sans proposer /atelier:use [FEAT-46 AC-8]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-5' })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): specs')
    git(directory, 'switch', '-q', '--detach')
    const refusal = guardOnCode(directory)
    assert.match(refusal, /HEAD détachée/)
    assert.doesNotMatch(refusal, /\/atelier:use/)
    const start = atelier(directory, 'hook-session-start')
    assert.match(start, /HEAD détachée/)
    assert.doesNotMatch(start, /\/atelier:use/)
  })
})

describe('session start with an active work item', () => {
  it('avec un chantier actif, le démarrage ne liste aucun chantier à rattacher [FEAT-46 AC-14]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-5' })
    writeWorkItem(directory, { id: 'FEAT-6', tdd: 'no' })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): specs')
    pointTo(directory, 'FEAT-6')
    assert.equal(status(directory).workItem?.id, 'FEAT-6')
    assert.doesNotMatch(atelier(directory, 'hook-session-start'), /\/atelier:use FEAT-5/)
  })
})
