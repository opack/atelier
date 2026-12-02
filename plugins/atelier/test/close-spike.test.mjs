import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { assertLine, atelierRun, commit, commitFiles, epicPlan, git, headOf, makeRepository, makeWorkItemsRepository, pointTo, setHeader, writeWorkItem } from './helpers.mjs'

// Folder of the ADR read from the configuration, never the default one: the guard must read it there.
const ADR_DIR = 'notes/adr'
const SPIKE_BRANCH = 'spike/SPIKE-20-x'
const EPIC_BRANCH = 'epic/EPIC-1-x'

const closeCheck = (directory) => atelierRun(directory, 'close-check')

function accepted(directory, label) {
  const result = closeCheck(directory)
  assert.equal(result.status, 0, `${label}\n${result.output}`)
}

function refused(directory, label) {
  const result = closeCheck(directory)
  assert.notEqual(result.status, 0, `${label}\n${result.output}`)
  return result.output
}

// Asserts that `file` is named as code to remove, and on no line as a follow-up.
function namedAsCode(output, file) {
  const name = new RegExp(file.replaceAll('.', '\\.'))
  assertLine(output, [name, /retir/i], `${file} : code à retirer`)
  assert.ok(!output.split(/\r?\n/).some((line) => name.test(line) && /suite/i.test(line)), `${file} présenté comme une suite\n${output}`)
}

// Asserts that `file` is named as a follow-up to report, and on no line as code to remove.
function namedAsFollowUp(output, file) {
  const name = new RegExp(file.replaceAll('.', '\\.'))
  assertLine(output, [name, /suite/i], `${file} : à reporter en suite`)
  assert.ok(!output.split(/\r?\n/).some((line) => name.test(line) && /retir|jeter/i.test(line)), `${file} présenté comme du code à jeter\n${output}`)
}

// main with the ADR folder configured and `mainFiles`, then SPIKE-20 (signed, without TDD, report
// conforming) on its own branch `spike/SPIKE-20-x`, which it declares.
function spikeRepository({ defaultBranch = 'main', mainFiles = {} } = {}) {
  const directory = makeRepository(defaultBranch)
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', decisionsDir: ADR_DIR }))
  commitFiles(directory, { 'src/kept.mjs': 'export const kept = 1\n', ...mainFiles }, 'chore: project')
  git(directory, 'switch', '-q', '-c', SPIKE_BRANCH)
  writeWorkItem(directory, { id: 'SPIKE-20', tdd: 'no' })
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): [SPIKE-20] spec')
  pointTo(directory, 'SPIKE-20')
  return directory
}

describe('close of a SPIKE: only its documents are delivered', () => {
  it('refuse le code et les tests du diff net, package.json compris, en les nommant comme code à retirer [FIX-54 AC-1]', () => {
    const directory = spikeRepository()
    commitFiles(directory, {
      'src/explore.mjs': 'export const explore = 1\n',
      'src/kept.mjs': 'export const kept = 2\n',
      'test/explore.test.mjs': 'test\n',
      'package.json': '{}\n',
    }, 'chore: explore')
    const output = refused(directory, 'code de l’exploration')
    for (const file of ['src/explore.mjs', 'src/kept.mjs', 'test/explore.test.mjs', 'package.json']) {
      namedAsCode(output, file)
    }
  })

  it('accepte un SPIKE dont le code a été retiré par un commit et qui ajoute un ADR dans un sous-dossier du dossier des ADR configuré [FIX-54 AC-2]', () => {
    const directory = spikeRepository()
    commitFiles(directory, { 'src/explore.mjs': 'export const explore = 1\n', 'src/kept.mjs': 'export const kept = 2\n' }, 'chore: explore')
    refused(directory, 'précondition : code de l’exploration présent')
    commitFiles(directory, { 'src/explore.mjs': null, 'src/kept.mjs': 'export const kept = 1\n' }, 'chore: remove exploration code')
    commitFiles(directory, { [`${ADR_DIR}/proposed/0001-choix.md`]: '# ADR 0001\n', 'docs/work-items/SPIKE-20-x/decisions.md': '# Décisions\n' }, 'docs(work-items): [SPIKE-20] adr')
    accepted(directory, 'documents du chantier et ADR seulement')
  })

  it('refuse un fichier hors code hors du chantier et des ADR en le désignant comme une suite, pas comme du code à jeter [FIX-54 AC-3]', () => {
    const directory = spikeRepository({ mainFiles: { 'README.md': '# Projet\n' } })
    commitFiles(directory, {
      'README.md': '# Projet\n\nNote du SPIKE.\n',
      'CLAUDE.md': '# Consignes\n',
      '.claude/settings.json': '{}\n',
      'docs/guide.md': '# Guide\n',
      'docs/work-items/FEAT-9-x/report.md': '# Bilan d’un autre chantier\n',
    }, 'docs: notes')
    const output = refused(directory, 'fichiers hors code')
    for (const file of ['README.md', 'CLAUDE.md', '.claude/settings.json', 'docs/guide.md', 'docs/work-items/FEAT-9-x/report.md']) {
      namedAsFollowUp(output, file)
    }
  })

  it('ne signale pas les fichiers apportés par une fusion de la branche par défaut qui a avancé [FIX-54 AC-4]', () => {
    const directory = spikeRepository()
    commitFiles(directory, { 'src/explore.mjs': 'export const explore = 1\n' }, 'chore: explore')
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, { 'src/main-only.mjs': 'export const m = 1\n', 'src/kept.mjs': 'export const kept = 3\n' }, 'feat(m): [FEAT-9] code on main')
    git(directory, 'switch', '-q', SPIKE_BRANCH)
    git(directory, 'merge', '-q', '--no-edit', 'main')
    const output = refused(directory, 'code propre au SPIKE encore présent')
    namedAsCode(output, 'src/explore.mjs')
    assert.doesNotMatch(output, /main-only\.mjs|kept\.mjs/)
    commitFiles(directory, { 'src/explore.mjs': null }, 'chore: remove exploration code')
    accepted(directory, 'seuls les fichiers de la fusion restent dans le diff depuis la base d’origine')
  })

  it('compare un SPIKE enfant d’un EPIC à branche d’intégration à cette branche, sans signaler le code des frères [FIX-54 AC-5]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' }, files: epicPlan })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [EPIC-1] spec')
    git(directory, 'switch', '-q', '-c', 'fix/FIX-4-x')
    commitFiles(directory, { 'src/sibling.mjs': 'export const sibling = 1\n' }, 'fix(sibling): [FIX-4] deliver')
    git(directory, 'switch', '-q', EPIC_BRANCH)
    git(directory, 'merge', '-q', '--no-ff', '--no-edit', 'fix/FIX-4-x')
    git(directory, 'switch', '-q', '-c', 'spike/SPIKE-3-x')
    writeWorkItem(directory, { id: 'SPIKE-3', tdd: 'no', relations: { rel_parent: 'EPIC-1' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [SPIKE-3] spec')
    pointTo(directory, 'SPIKE-3')
    commitFiles(directory, { 'src/own.mjs': 'export const own = 1\n' }, 'chore: explore')
    const output = refused(directory, 'code propre au SPIKE')
    namedAsCode(output, 'src/own.mjs')
    assert.doesNotMatch(output, /sibling\.mjs/)
    commitFiles(directory, { 'src/own.mjs': null }, 'chore: remove exploration code')
    accepted(directory, 'le code du frère vient de la branche d’intégration')
  })

  it('refuse avec un message sur la base quand elle est introuvable ou que la branche d’intégration a divergé [FIX-54 AC-6]', () => {
    const orphan = spikeRepository({ defaultBranch: 'trunk' })
    assert.match(refused(orphan, 'ni origin, ni main, ni master'), /base/i)

    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' }, files: epicPlan })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [EPIC-1] spec')
    git(directory, 'switch', '-q', '-c', 'spike/SPIKE-3-x')
    writeWorkItem(directory, { id: 'SPIKE-3', tdd: 'no', relations: { rel_parent: 'EPIC-1' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [SPIKE-3] spec')
    pointTo(directory, 'SPIKE-3')
    git(directory, 'switch', '-q', EPIC_BRANCH)
    commit(directory, 'docs(work-items): [EPIC-1] remote side')
    git(directory, 'update-ref', `refs/remotes/origin/${EPIC_BRANCH}`, 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    commit(directory, 'docs(work-items): [EPIC-1] local side')
    git(directory, 'switch', '-q', 'spike/SPIKE-3-x')
    const output = refused(directory, 'branche d’intégration divergée')
    assert.match(output, /epic\/EPIC-1-x/)
    assert.match(output, /diverg/i)
  })

  it('refuse la clôture sur une branche que déclare aussi un autre chantier, ouvert ou clos [FIX-54 AC-7]', () => {
    for (const status of ['signed', 'done']) {
      const directory = spikeRepository()
      writeWorkItem(directory, { id: 'FEAT-21', status })
      git(directory, 'add', '-A')
      commit(directory, 'docs(work-items): [FEAT-21] spec')
      assert.match(refused(directory, `autre chantier ${status}`), /propre branche/i, status)
    }
  })

  it('refuse la clôture d’un SPIKE hors de la branche que déclare son branch: [FIX-54 AC-13]', () => {
    const onMain = makeWorkItemsRepository({ main: [{ id: 'SPIKE-20', relations: { branch: SPIKE_BRANCH } }] })
    pointTo(onMain, 'SPIKE-20')
    assert.match(refused(onMain, 'sur la branche par défaut'), /propre branche/i)

    const elsewhere = spikeRepository()
    git(elsewhere, 'switch', '-q', '-c', 'spike/autre')
    pointTo(elsewhere, 'SPIKE-20')
    assert.match(refused(elsewhere, 'sur une autre branche'), /propre branche/i)
  })

  it('ne s’applique pas à un FEAT ni à un FIX revus dont le diff contient du code et des fichiers hors code [FIX-54 AC-10]', () => {
    for (const id of ['FEAT-20', 'FIX-20']) {
      const branch = `${id.split('-')[0].toLowerCase()}/${id}-x`
      const directory = makeWorkItemsRepository({ branches: { [branch]: [{ id, tdd: 'no' }] }, checkout: branch })
      commitFiles(directory, { 'src/a.mjs': 'export const a = 1\n', 'README.md': '# Projet\n', 'package.json': '{}\n' }, `feat(a): [${id}] a`)
      setHeader(directory, id, { reviewed_commit: headOf(directory) })
      accepted(directory, id)
    }
  })
})
