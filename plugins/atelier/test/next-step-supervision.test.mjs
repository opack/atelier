import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import * as specModule from '../lib/spec.mjs'
import { atelierOk, makeWorkItemsRepository } from './helpers.mjs'
import { planNotAccepted } from './helpers.mjs'

const ALLOWED = ['full', 'light', 'minimal']
const { SUPERVISION_LABELS } = specModule
const LEVEL_NAMES = Object.values(SUPERVISION_LABELS ?? {})

// A repository on the branch of work item `id` (header fields `header`),
// its configuration holding `config` (written as JSON, so `null` stays `null`).
function repositoryOf(id, header = {}, config = {}) {
  const branch = `${id.split('-')[0].toLowerCase()}/${id}-x`
  const directory = makeWorkItemsRepository({ branches: { [branch]: [{ id, relations: header }] }, checkout: branch })
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...config }))
  return directory
}

const statusJson = (directory) => JSON.parse(atelierOk(directory, 'status', '--json'))
const statusText = (directory) => atelierOk(directory, 'status')
const sessionStart = (directory) => atelierOk(directory, 'hook-session-start')
const firstBandLine = (directory) => JSON.parse(atelierOk(directory, 'status', '--band')).lines[0]
const linesOf = (text) => text.split(/\r?\n/)
const bandSegment = (line, text) => line.find((segment) => segment.text === text)
const showsALevel = (text) => LEVEL_NAMES.some((name) => text.includes(name))

// The line of `text` that holds the whole `problem`, with the allowed values.
function assertProblemLine(text, problem, label = problem) {
  const line = linesOf(text).find((candidate) => candidate.includes(problem))
  assert.ok(line, `${label} : aucune ligne ne donne le problème dans\n${text}`)
  ALLOWED.forEach((allowed) => assert.ok(line.includes(allowed), `${label} : ${allowed} absent de ${line}`))
}

describe('supervision level exposed by status', () => {
  it('une configuration invalide : le niveau en vigueur est gardé, le problème du défaut nomme le fichier relatif ; "" vaut non déclaré [FEAT-74 AC-3]', () => {
    for (const value of ['Light', 'max', 1, null, ['full']]) {
      const directory = repositoryOf('TEC-40', {}, { supervision: value })
      const { workItem } = statusJson(directory)
      assert.equal(workItem.supervision, 'full', JSON.stringify(value))
      assert.ok(workItem.supervisionDefaultProblem?.includes('.claude/atelier.json'), `${JSON.stringify(value)} : ${workItem.supervisionDefaultProblem}`)
      assert.ok(!workItem.supervisionDefaultProblem.includes(directory) && !workItem.supervisionDefaultProblem.includes(directory.replaceAll('\\', '/')),
        `chemin relatif attendu : ${workItem.supervisionDefaultProblem}`)
      ALLOWED.forEach((allowed) => assert.ok(workItem.supervisionDefaultProblem.includes(allowed), JSON.stringify(value)))
    }
    const { workItem } = statusJson(repositoryOf('TEC-40', {}, { supervision: '' }))
    assert.equal(workItem.supervision, 'full')
    assert.equal(workItem.supervisionDefaultProblem, null)
  })

  it('un EPIC n’a pas de niveau, même déclaré par le projet ; avec une configuration invalide, son problème est exposé [FEAT-74 AC-4]', () => {
    const declared = statusJson(repositoryOf('EPIC-5', {}, { supervision: 'full' })).workItem
    assert.equal(declared.supervision, null)
    assert.equal(declared.supervisionProblem, null)
    const invalid = statusJson(repositoryOf('EPIC-5', {}, { supervision: 'max' })).workItem
    assert.equal(invalid.supervision, null)
    assert.ok(invalid.supervisionDefaultProblem?.includes('.claude/atelier.json'), invalid.supervisionDefaultProblem)
  })

  it('sans chantier actif, même avec une configuration invalide, aucun niveau ni problème [FEAT-74 AC-4]', () => {
    const directory = makeWorkItemsRepository({})
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', supervision: 'max' }))
    const status = statusJson(directory)
    assert.equal(status.workItem, null)
    assert.ok(!showsALevel(statusText(directory)))
    assert.ok(!JSON.parse(atelierOk(directory, 'status', '--band')).lines.flat().some((segment) => segment.text.includes('supervision')))
  })
})

describe('supervision level shown by status, the session start and the band', () => {
  it('n’affiche aucun niveau pour un EPIC [FEAT-74 AC-5]', () => {
    const directory = repositoryOf('EPIC-5', {}, { supervision: 'full' })
    assert.ok(!showsALevel(statusText(directory)), 'status')
    assert.ok(!showsALevel(sessionStart(directory)), 'démarrage de session')
    assert.ok(!firstBandLine(directory).some((segment) => showsALevel(segment.text)), 'bandeau')
  })

  it('un EPIC avec une configuration invalide : la ligne dédiée du texte seule, rien dans le bandeau [FEAT-74 AC-4]', () => {
    const directory = repositoryOf('EPIC-5', {}, { supervision: 'max' })
    const text = statusText(directory)
    assertProblemLine(text, statusJson(directory).workItem.supervisionDefaultProblem)
    assert.ok(!showsALevel(text), text)
    const line = firstBandLine(directory)
    assert.ok(!line.some((segment) => segment.text.includes('supervision')), JSON.stringify(line))
    assert.ok(!line.some((segment) => segment.tone === 'warning'), JSON.stringify(line))
  })

  it('un problème de la configuration seule n’est pas compté comme un manque de la spec [FEAT-74 AC-3]', () => {
    const directory = repositoryOf('TEC-40', { status: 'draft' }, { supervision: 'max' })
    assert.doesNotMatch(statusText(directory), /À compléter dans la spec/)
  })
})

describe('supervision problem kept apart from the spec gaps', () => {
  it('une spec valide et une configuration invalide : le démarrage de session donne le niveau de la spec et le problème de la configuration [FEAT-74 AC-3]', () => {
    const directory = repositoryOf('TEC-40', { supervision: 'minimal' }, { supervision: 'max' })
    const text = sessionStart(directory)
    assert.ok(text.includes(SUPERVISION_LABELS?.minimal), text)
    assert.ok(!text.includes(SUPERVISION_LABELS?.invalid), text)
    assertProblemLine(text, statusJson(directory).workItem.supervisionDefaultProblem)
  })

  it('le problème de la configuration n’est pas dans specProblems, il est signalé à part [FEAT-74 AC-3]', () => {
    const { workItem } = statusJson(repositoryOf('TEC-40', { status: 'draft' }, { supervision: 'max' }))
    assert.ok(workItem.supervisionDefaultProblem?.includes('.claude/atelier.json'), workItem.supervisionDefaultProblem)
    assert.ok(!workItem.specProblems.some((problem) => problem.includes('.claude/atelier.json') || problem.includes('supervision')), workItem.specProblems.join('\n'))
  })

  it('quand tout est valide, le texte de status n’a pas de ligne dédiée au problème de supervision [FEAT-74 AC-5]', () => {
    const directory = repositoryOf('TEC-40', { supervision: 'minimal' }, { supervision: 'full' })
    assert.equal(statusJson(directory).workItem.supervisionProblem, null)
    const lines = linesOf(statusText(directory))
    assert.ok(!lines.some((line) => line.includes('.claude/atelier.json') || ALLOWED.every((allowed) => line.includes(allowed))), lines.join('\n'))
    assert.equal(lines.filter((line) => line.includes('supervision')).length, 1, lines.join('\n'))
  })
})

// The level in force of the current slice is the one the CLI wrote in the header (`slice_supervision`), never the
// default of the project, which only gives the level wished for a plan still to be written.
describe('level in force shown by status, the session start and the band', () => {
  // What each of the three outputs shows, as text.
  const shownTexts = (directory) => [
    ['status', statusText(directory)],
    ['démarrage de session', sessionStart(directory)],
    ['bandeau', firstBandLine(directory).map((segment) => segment.text).join(' · ')],
  ]

  it('les trois donnent le niveau en vigueur, et lui seul, quel que soit le défaut du projet [FEAT-147 AC-15]', () => {
    // `other`: a `supervision` field in the header, which is not read.
    for (const [level, other, config] of [
      ['full', 'minimal', { supervision: 'minimal' }],
      ['light', 'full', {}],
      ['minimal', 'full', { supervision: 'full' }],
    ]) {
      const directory = repositoryOf('TEC-40', { slice_supervision: level, supervision: other }, config)
      const { supervision, supervisionProblem } = statusJson(directory).workItem
      assert.deepEqual({ supervision, supervisionProblem }, { supervision: level, supervisionProblem: null }, level)
      for (const [output, text] of shownTexts(directory)) {
        assert.deepEqual(LEVEL_NAMES.filter((name) => text.includes(name)), [SUPERVISION_LABELS[level]], `${level} : ${output}`)
      }
      assert.equal(bandSegment(firstBandLine(directory), SUPERVISION_LABELS[level]).tone, 'normal', `${level} : ton du bandeau`)
    }
  })

  it('un niveau en vigueur illisible : « supervision invalide » dans les trois, sans repli, et le problème cite la valeur et les valeurs admises [FEAT-147 AC-15]', () => {
    for (const value of ['Light', 'max']) {
      const directory = repositoryOf('TEC-40', { slice_supervision: value }, { supervision: 'full' })
      const { supervision, supervisionProblem } = statusJson(directory).workItem
      assert.equal(supervision, null, value)
      assert.ok(supervisionProblem?.includes(value), `${value} : ${supervisionProblem}`)
      assertProblemLine(statusText(directory), supervisionProblem, value)
      for (const [output, text] of shownTexts(directory)) {
        assert.deepEqual(LEVEL_NAMES.filter((name) => text.includes(name)), [SUPERVISION_LABELS.invalid], `${value} : ${output}`)
      }
      assert.equal(bandSegment(firstBandLine(directory), SUPERVISION_LABELS.invalid).tone, 'warning', `${value} : ton du bandeau`)
    }
  })

  it('avant le plan accepté, aucun niveau n’est affiché, que le défaut du projet soit valide ou non [FEAT-147 AC-15]', () => {
    for (const [label, header] of [
      ['brouillon', { status: 'draft', ...planNotAccepted }],
      ['signé, plan pas encore accepté', planNotAccepted],
      ['signé, avec un champ supervision', { ...planNotAccepted, supervision: 'light' }],
    ]) {
      for (const projectDefault of ['minimal', 'max']) {
        const directory = repositoryOf('TEC-40', header, { supervision: projectDefault })
        const { supervision, supervisionProblem } = statusJson(directory).workItem
        assert.deepEqual({ supervision, supervisionProblem }, { supervision: null, supervisionProblem: null }, `${label}, défaut ${projectDefault}`)
        for (const [output, text] of shownTexts(directory)) {
          assert.ok(!showsALevel(text), `${label}, défaut ${projectDefault}, ${output} :\n${text}`)
        }
      }
    }
  })

  it('un défaut du projet invalide reste signalé par status, avant comme après le plan, sans toucher au niveau en vigueur [FEAT-147 AC-15]', () => {
    for (const [label, id, header, level] of [
      ['plan accepté', 'TEC-40', { slice_supervision: 'light' }, 'light'],
      ['plan pas encore accepté', 'TEC-40', planNotAccepted, null],
      ['EPIC', 'EPIC-5', {}, null],
    ]) {
      const directory = repositoryOf(id, header, { supervision: 'max' })
      const { supervision, supervisionProblem, supervisionDefaultProblem } = statusJson(directory).workItem
      assert.deepEqual({ supervision, supervisionProblem }, { supervision: level, supervisionProblem: null }, label)
      assert.ok(supervisionDefaultProblem?.includes('.claude/atelier.json'), `${label} : ${supervisionDefaultProblem}`)
      assertProblemLine(statusText(directory), supervisionDefaultProblem, label)
    }
    const accepted = repositoryOf('TEC-40', { slice_supervision: 'light' }, { supervision: 'max' })
    assert.equal(bandSegment(firstBandLine(accepted), SUPERVISION_LABELS.light)?.tone, 'normal', 'bandeau')
  })

  it('un niveau en vigueur et un défaut du projet invalides sont deux problèmes distincts [FEAT-147 AC-15]', () => {
    const directory = repositoryOf('TEC-40', { slice_supervision: 'Light' }, { supervision: 'max' })
    const { supervisionProblem, supervisionDefaultProblem } = statusJson(directory).workItem
    assert.ok(supervisionProblem.includes('Light') && !supervisionProblem.includes('atelier.json'), supervisionProblem)
    assert.ok(supervisionDefaultProblem?.includes('atelier.json') && !supervisionDefaultProblem.includes('Light'), supervisionDefaultProblem)
    const text = statusText(directory)
    assertProblemLine(text, supervisionProblem)
    assertProblemLine(text, supervisionDefaultProblem)
  })
})
