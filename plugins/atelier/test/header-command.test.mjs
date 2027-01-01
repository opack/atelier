import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import {
  assertLine, atelierOk, atelierRun, listed, makeWorkItemsRepository, pointTo, setHeader, specFileText, tracedSlice,
} from './helpers.mjs'
import { configDirectory, hookIn } from './helpers-companion.mjs'
import { overviewOf } from './helpers-overview.mjs'
import { workItemCell } from './helpers-overview-page.mjs'

// A spec with an unknown header key, as the commands meet it: unreadable, like one of unknown language. Its
// file and the key are named, and the other work items are read.

// - unreadable: EPIC-20 signed, FEAT-21 done, FEAT-22 on its branch only;
// - readable: FEAT-10 signed, TEC-15 in draft.
function repositoryWithUnknownKeys() {
  return makeWorkItemsRepository({
    main: [
      { id: 'FEAT-10' }, { id: 'TEC-15', status: 'draft' },
      { id: 'EPIC-20', relations: { integration_branch: 'no' } },
      { id: 'FEAT-21', status: 'done', relations: { done_at: '2026-12-01', rel_parents: 'EPIC-20' } },
    ],
    branches: { 'feat/FEAT-22-x': [{ id: 'FEAT-22', relations: { integration_branch: '' } }] },
  })
}

const specFile = (id) => `docs/work-items/${id}-x/spec.md`
const UNREADABLE = [
  ['EPIC-20', specFile('EPIC-20'), 'integration_branch'],
  ['FEAT-21', specFile('FEAT-21'), 'rel_parents'],
  ['FEAT-22', specFile('FEAT-22'), 'integration_branch'],
]
const READABLE = ['FEAT-10', 'TEC-15']

// What a line must hold to name the spec of `id` and its unknown key.
const namesKey = (id, key) => [new RegExp(`${id}-x/spec\\.md`), new RegExp(`\\b${key}\\b`)]

describe('work items with an unknown header key', () => {
  const directory = repositoryWithUnknownKeys()

  it('list --json et overview --json les donnent illisibles, avec le fichier et la clé, et lisent les autres [FEAT-152 AC-23]', () => {
    for (const [command, workItems] of [['list', listed(directory, '--all')], ['overview', overviewOf(directory).model.workItems]]) {
      const unreadable = workItems.filter((workItem) => workItem.step === 'unreadable')
      assert.deepEqual(unreadable.map((workItem) => [workItem.id, workItem.unreadable.file, workItem.unreadable.key]), UNREADABLE, command)
      assert.deepEqual(workItems.filter((workItem) => !('unreadable' in workItem)).map((workItem) => workItem.id), READABLE, command)
    }
  })

  // The mention gives the key alone, whether it has a value (EPIC-20, FEAT-21) or not (FEAT-22).
  const unknownKeyMention = (key) => new RegExp(`illisible \\(clé inconnue : ${key}\\)`)

  it('la sortie texte de list montre chaque chantier illisible avec sa clé inconnue, avec ou sans valeur [FEAT-152 AC-23]', () => {
    const output = atelierOk(directory, 'list', '--all')
    for (const [id, , key] of UNREADABLE) {
      assertLine(output, [new RegExp(`^${id} `), unknownKeyMention(key)], id)
    }
  })

  it('la page de la vue d’ensemble montre chaque chantier illisible avec sa clé inconnue, avec ou sans valeur [FEAT-152 AC-23]', () => {
    const page = renderOverviewPage(overviewOf(directory).model)
    for (const [id, , key] of UNREADABLE) {
      assert.match(workItemCell(page, id, 'Avancement'), unknownKeyMention(key), id)
    }
  })

  it('list --ready les nomme sur la sortie d’erreur et juge les autres [FEAT-152 AC-23]', () => {
    const { status, stdout, stderr, output } = atelierRun(directory, 'list', '--ready', '--json')
    assert.equal(status, 0, output)
    assert.deepEqual(JSON.parse(stdout).drafts.map((draft) => draft.id), ['TEC-15'])
    for (const [id, , key] of UNREADABLE) {
      assertLine(stderr, namesKey(id, key), id)
    }
  })

  it('list --ready dit de retirer la clé de chacun, par une entrée d’amendement puisque sa spec est signée ou close [FEAT-152 AC-23]', () => {
    const { stderr } = atelierRun(directory, 'list', '--ready')
    for (const [id, , key] of UNREADABLE) {
      assertLine(stderr, [...namesKey(id, key), /retir/i, /amendement/i], id)
    }
  })

  it('status nomme la spec et la clé du chantier actif, sans échouer [FEAT-152 AC-23]', () => {
    pointTo(directory, 'EPIC-20')
    const { unreadable } = JSON.parse(atelierOk(directory, 'status', '--json')).workItem
    assert.deepEqual([unreadable?.file, unreadable?.key], [specFile('EPIC-20'), 'integration_branch'])
    assertLine(atelierOk(directory, 'status'), namesKey('EPIC-20', 'integration_branch'))
  })
})

describe('EPIC with an unknown delivery', () => {
  it('list --json le donne illisible, avec le fichier, la clé et la valeur, et lit les autres [FEAT-152 AC-16, AC-23]', () => {
    const directory = makeWorkItemsRepository({
      main: [
        { id: 'EPIC-20', relations: { epic_delivery: 'yes' } },
        { id: 'EPIC-21', relations: { epic_delivery: 'by_lot' } },
        { id: 'FEAT-22', relations: { rel_parent: 'EPIC-20' } },
      ],
    })
    const causes = listed(directory, '--all').map(({ id, unreadable = null }) => [id, unreadable])
    assert.deepEqual(causes, [
      ['EPIC-20', { file: specFile('EPIC-20'), key: 'epic_delivery', value: 'yes' }],
      ['EPIC-21', null],
      ['FEAT-22', null],
    ])
  })
})

describe('active work item with an unknown header key', () => {
  // FEAT-20 in slice 2, tests frozen and code committed: only its unknown key is at fault.
  function sliceWithUnknownKey() {
    const { directory } = tracedSlice({ slice: 2 })
    setHeader(directory, 'FEAT-20', { integration_branch: 'no' })
    return directory
  }

  for (const [command, cliArguments] of [['check-spec', [specFile('FEAT-20')]], ['close-check', []]]) {
    it(`${command} refuse sans rien écrire, en nommant la spec et la clé [FEAT-152 AC-23]`, () => {
      const directory = sliceWithUnknownKey()
      const before = specFileText(directory, 'FEAT-20')
      const { status, output } = atelierRun(directory, command, ...cliArguments)
      assert.equal(status, 2, output)
      assertLine(output, namesKey('FEAT-20', 'integration_branch'))
      assert.equal(specFileText(directory, 'FEAT-20'), before)
    })
  }

  it('la fin de tour nomme la spec et la clé, sans la bloquer [FEAT-152 AC-23]', () => {
    const directory = sliceWithUnknownKey()
    writeFileSync(join(directory, 'src', 'now.mjs'), 'export const now = 2\n')
    const { status, stdout, stderr } = hookIn(directory, configDirectory(), 'hook-gate')
    assert.equal(status, 0, stderr)
    const { systemMessage = '' } = JSON.parse(stdout.trim() || '{}')
    assertLine(systemMessage, namesKey('FEAT-20', 'integration_branch'), 'message de fin de tour')
  })
})

describe('next step of an active work item with several unknown header keys', () => {
  const KEYS = ['integration_branch', 'tdd', 'supervision']

  // The next step that status gives to FEAT-20, `status` in its header.
  function nextStepOf(status) {
    const directory = makeWorkItemsRepository({
      main: [{ id: 'FEAT-20', status, relations: { integration_branch: 'no', tdd: 'yes', supervision: '' } }],
    })
    pointTo(directory, 'FEAT-20')
    return JSON.parse(atelierOk(directory, 'status', '--json')).nextStep
  }

  it('status les nomme toutes et dit de les retirer, par une entrée d’amendement si la spec est signée ou close [FEAT-152 AC-23]', () => {
    for (const [status, isAmended] of [['draft', false], ['signed', true], ['done', true]]) {
      const nextStep = nextStepOf(status)
      for (const pattern of [/FEAT-20-x\/spec\.md/, ...KEYS.map((key) => new RegExp(`« ${key} »`)), /retir/i]) {
        assert.match(nextStep, pattern, status)
      }
      assert.equal(/amendement/i.test(nextStep), isAmended, `${status} : ${nextStep}`)
    }
  })
})
