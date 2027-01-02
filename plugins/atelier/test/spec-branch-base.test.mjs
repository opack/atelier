import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertLine, atelierOk, atelierRun, commitFiles, git, pointTo, specData, writeWorkItem } from './helpers.mjs'
import { repositoryWithBases, startWork } from './helpers-base.mjs'

// The `branch_base` of a spec, checked by `atelier check-spec` and by the signature: it has to be a branch that
// receives closed work items, not the branch of an open one, and an EPIC delivered as a whole leaves no choice.

const SPEC_PATH = 'docs/work-items/TEC-9-x/spec.md'

// A repository where the draft TEC-9, complete and reviewed, is active and declares `relations`; `workItems` are
// known on every branch.
function draftDeclaring(relations, workItems = []) {
  const directory = repositoryWithBases({ workItems })
  startWork(directory, { branch: 'tec/TEC-9-x' })
  writeWorkItem(directory, { id: 'TEC-9', status: 'draft', relations: { spec_reviewed_at: '2026-12-30', ...relations } })
  commitFiles(directory, {}, 'docs(work-items): [TEC-9] spec')
  pointTo(directory, 'TEC-9')
  return directory
}

// Commits `workItem` on its own branch only, known on origin too, then comes back.
function leadOn(directory, branch, workItem) {
  git(directory, 'switch', '-q', '-c', branch, 'main')
  writeWorkItem(directory, workItem)
  commitFiles(directory, {}, `docs(work-items): [${workItem.id}] spec`)
  git(directory, 'update-ref', `refs/remotes/origin/${branch}`, branch)
  git(directory, 'switch', '-q', '-')
}

// Checks that check-spec and the signature refuse TEC-9 with a line matching `patterns`; returns what they said.
function assertSpecRefused(directory, patterns) {
  const outputs = [['check-spec', SPEC_PATH], ['sign']].map((command) => {
    const { status, output } = atelierRun(directory, ...command)
    assert.equal(status, 2, `${command[0]} : ${output}`)
    assertLine(output, patterns, command[0])
    return output
  })
  assert.equal(specData(directory, 'TEC-9').status, 'draft')
  return outputs.join('\n')
}

function assertSpecSigned(directory, situation) {
  const { status, output } = atelierRun(directory, 'check-spec', SPEC_PATH)
  assert.equal(status, 0, `${situation} : ${output}`)
  atelierOk(directory, 'sign')
  assert.equal(specData(directory, 'TEC-9').status, 'signed', situation)
}

describe('branch_base under an EPIC delivered as a whole', () => {
  const WHOLE_EPIC = { id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: 'epic/crm' } }
  const NESTED_EPIC = { id: 'EPIC-2', relations: { epic_delivery: 'by_lot', rel_parent: 'EPIC-1' } }

  for (const [situation, parent] of [['parent', 'EPIC-1'], ['ancêtre plus lointain', 'EPIC-2']]) {
    it(`${situation} livré d’un bloc : la spec est refusée, le champ et l’EPIC étant nommés [FEAT-152 AC-8]`, () => {
      const directory = draftDeclaring({ rel_parent: parent, branch_base: 'release/1.x' }, [WHOLE_EPIC, NESTED_EPIC])
      assertSpecRefused(directory, [/\bbranch_base\b/, /\bEPIC-1\b/])
    })
  }
})

describe('branch_base that is no base', () => {
  it('absente du remote, elle est refusée avec le git fetch à lancer [FEAT-152 AC-9]', () => {
    const directory = draftDeclaring({ branch_base: 'release/2.x' })
    assertSpecRefused(directory, [/\bbranch_base\b/, /release\/2\.x/, /git fetch origin\b/])
  })

  it('branche d’un chantier ouvert, connu sur elle seule : elle est refusée, le chantier étant nommé, sans renvoi à rel_parent [FEAT-152 AC-9]', () => {
    const directory = draftDeclaring({ branch_base: 'feat/FEAT-4-x' })
    leadOn(directory, 'feat/FEAT-4-x', { id: 'FEAT-4' })

    const namesFeatureItself = /\bFEAT-4\b(?!-x)/ // not only its branch
    const output = assertSpecRefused(directory, [/\bbranch_base\b/, namesFeatureItself])
    assert.doesNotMatch(output, /rel_parent/)
  })

  it('branche d’un EPIC livré d’un bloc : elle est refusée, avec renvoi à rel_parent [FEAT-152 AC-9]', () => {
    const directory = draftDeclaring({ branch_base: 'epic/crm' })
    leadOn(directory, 'epic/crm', { id: 'EPIC-1', relations: { epic_delivery: 'whole' } })

    assertSpecRefused(directory, [/\bbranch_base\b/, /\bEPIC-1\b/, /\brel_parent\b/])
  })
})

describe('branch_base that is a base', () => {
  const LOT_BY_LOT_EPIC = { id: 'EPIC-1', relations: { epic_delivery: 'by_lot', branch: 'release/1.x' } }
  const CLOSED_FIX = { id: 'FIX-2', status: 'done', relations: { branch: 'release/1.x' } }

  for (const { situation, relations = {}, workItems } of [
    { situation: 'chantier rattaché à un EPIC livré lot par lot', relations: { rel_parent: 'EPIC-1' }, workItems: [{ id: 'EPIC-1' }] },
    { situation: 'EPIC livré lot par lot rattaché à cette branche', workItems: [LOT_BY_LOT_EPIC] },
    { situation: 'chantier clos mené sur cette branche', workItems: [CLOSED_FIX] },
  ]) {
    it(`${situation} : la spec est acceptée et se signe [FEAT-152 AC-8, AC-9]`, () => {
      assertSpecSigned(draftDeclaring({ branch_base: 'release/1.x', ...relations }, workItems), situation)
    })
  }
})
