import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import * as specModule from '../lib/spec.mjs'
import { atelierOk, makeWorkItemsRepository } from './helpers.mjs'

const ALLOWED = ['full', 'light', 'minimal']
const { SUPERVISION_LABELS } = specModule
const LEVEL_NAMES = Object.values(SUPERVISION_LABELS ?? {})

// A repository on the branch of work item `id` (header fields `header`, `main` merged before),
// its configuration holding `config` (written as JSON, so `null` stays `null`).
function repositoryOf(id, header = {}, config = {}, main = []) {
  const branch = `${id.split('-')[0].toLowerCase()}/${id}-x`
  const directory = makeWorkItemsRepository({ main, branches: { [branch]: [{ id, relations: header }] }, checkout: branch })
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
  it('workItem.supervision : le champ de la spec, sinon la configuration, sinon full [FEAT-74 AC-1]', () => {
    for (const [label, header, config, expected] of [
      ['spec minimal, projet full', { supervision: 'minimal' }, { supervision: 'full' }, 'minimal'],
      ['spec sans champ, projet minimal', {}, { supervision: 'minimal' }, 'minimal'],
      ['rien nulle part', {}, {}, 'full'],
      ['champ vide, projet minimal', { supervision: '' }, { supervision: 'minimal' }, 'minimal'],
    ]) {
      const { workItem } = statusJson(repositoryOf('TEC-40', header, config))
      assert.equal(workItem.supervision, expected, label)
      assert.equal(workItem.supervisionProblem, null, label)
    }
  })

  it('une valeur de spec invalide : status répond, sans niveau, avec le problème [FEAT-74 AC-2]', () => {
    for (const value of ['Light', 'max']) {
      const { workItem } = statusJson(repositoryOf('TEC-40', { supervision: value }, { supervision: 'full' }))
      assert.equal(workItem.supervision, null, value)
      assert.equal(typeof workItem.supervisionProblem, 'string', value)
      assert.ok(workItem.supervisionProblem.includes(value), `${value} : ${workItem.supervisionProblem}`)
      ALLOWED.forEach((allowed) => assert.ok(workItem.supervisionProblem.includes(allowed), value))
    }
  })

  it('une configuration invalide sans champ dans la spec : sans niveau, le problème nomme le fichier relatif ; "" vaut non déclaré [FEAT-74 AC-3]', () => {
    for (const value of ['Light', 'max', 1, null, ['full']]) {
      const directory = repositoryOf('TEC-40', {}, { supervision: value })
      const { workItem } = statusJson(directory)
      assert.equal(workItem.supervision, null, JSON.stringify(value))
      assert.ok(workItem.supervisionProblem?.includes('.claude/atelier.json'), `${JSON.stringify(value)} : ${workItem.supervisionProblem}`)
      assert.ok(!workItem.supervisionProblem.includes(directory) && !workItem.supervisionProblem.includes(directory.replaceAll('\\', '/')),
        `chemin relatif attendu : ${workItem.supervisionProblem}`)
      ALLOWED.forEach((allowed) => assert.ok(workItem.supervisionProblem.includes(allowed), JSON.stringify(value)))
    }
    const { workItem } = statusJson(repositoryOf('TEC-40', {}, { supervision: '' }))
    assert.equal(workItem.supervision, 'full')
    assert.equal(workItem.supervisionProblem, null)
  })

  it('une spec valide garde son niveau malgré une configuration invalide, dont le problème est exposé [FEAT-74 AC-3]', () => {
    const { workItem } = statusJson(repositoryOf('TEC-40', { supervision: 'minimal' }, { supervision: 'max' }))
    assert.equal(workItem.supervision, 'minimal')
    assert.ok(workItem.supervisionProblem?.includes('.claude/atelier.json'), workItem.supervisionProblem)
  })

  it('spec et configuration invalides : les deux problèmes, spec puis configuration [FEAT-74 AC-3]', () => {
    const { workItem } = statusJson(repositoryOf('TEC-40', { supervision: 'Light' }, { supervision: 1 }))
    assert.equal(workItem.supervision, null)
    const problem = workItem.supervisionProblem ?? ''
    assert.ok(problem.includes('Light') && problem.includes('.claude/atelier.json'), problem)
    assert.ok(problem.indexOf('Light') < problem.indexOf('.claude/atelier.json'), problem)
  })

  it('un EPIC n’a pas de niveau, même déclaré par le projet ; avec une configuration invalide, son problème est exposé [FEAT-74 AC-4]', () => {
    const declared = statusJson(repositoryOf('EPIC-5', {}, { supervision: 'full' })).workItem
    assert.equal(declared.supervision, null)
    assert.equal(declared.supervisionProblem, null)
    const invalid = statusJson(repositoryOf('EPIC-5', {}, { supervision: 'max' })).workItem
    assert.equal(invalid.supervision, null)
    assert.ok(invalid.supervisionProblem?.includes('.claude/atelier.json'), invalid.supervisionProblem)
  })

  it('un enfant d’EPIC prend le niveau du projet, même quand l’EPIC en déclare un [FEAT-74 AC-4]', () => {
    const directory = repositoryOf('TEC-40', { rel_parent: 'EPIC-5' }, { supervision: 'minimal' }, [{ id: 'EPIC-5', relations: { supervision: 'full' } }])
    assert.equal(statusJson(directory).workItem.supervision, 'minimal')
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
  it('affiche le nom du niveau effectif, défaut compris, venu de SUPERVISION_LABELS [FEAT-74 AC-5]', () => {
    for (const [level, header, config] of [
      ['full', {}, { supervision: 'full' }],
      ['full', {}, {}],
      ['light', { supervision: 'light' }, {}],
      ['minimal', { supervision: 'minimal' }, { supervision: 'full' }],
    ]) {
      const name = SUPERVISION_LABELS?.[level]
      assert.ok(name, `SUPERVISION_LABELS.${level}`)
      const directory = repositoryOf('TEC-40', header, config)
      assert.ok(statusText(directory).includes(name), `${level} : status`)
      assert.ok(sessionStart(directory).includes(name), `${level} : démarrage de session`)
      assert.equal(bandSegment(firstBandLine(directory), name)?.tone, 'normal', `${level} : bandeau`)
    }
  })

  it('n’affiche aucun niveau pour un EPIC [FEAT-74 AC-5]', () => {
    const directory = repositoryOf('EPIC-5', {}, { supervision: 'full' })
    assert.ok(!showsALevel(statusText(directory)), 'status')
    assert.ok(!showsALevel(sessionStart(directory)), 'démarrage de session')
    assert.ok(!firstBandLine(directory).some((segment) => showsALevel(segment.text)), 'bandeau')
  })

  it('une spec invalide : « supervision invalide » partout, la ligne dédiée du texte donne le problème [FEAT-74 AC-2]', () => {
    const directory = repositoryOf('TEC-40', { supervision: 'Light' })
    const invalid = SUPERVISION_LABELS?.invalid
    assert.ok(invalid, 'SUPERVISION_LABELS.invalid')
    const text = statusText(directory)
    assert.ok(text.includes(invalid), text)
    assertProblemLine(text, statusJson(directory).workItem.supervisionProblem)
    assert.ok(sessionStart(directory).includes(invalid), 'démarrage de session')
    assert.equal(bandSegment(firstBandLine(directory), invalid)?.tone, 'warning', 'bandeau')
  })

  it('une configuration invalide sans champ dans la spec : comme une spec invalide [FEAT-74 AC-3]', () => {
    const directory = repositoryOf('TEC-40', {}, { supervision: 'max' })
    const invalid = SUPERVISION_LABELS?.invalid
    const text = statusText(directory)
    assert.ok(text.includes(invalid), text)
    assertProblemLine(text, statusJson(directory).workItem.supervisionProblem)
    assert.ok(sessionStart(directory).includes(invalid), 'démarrage de session')
    assert.equal(bandSegment(firstBandLine(directory), invalid)?.tone, 'warning', 'bandeau')
  })

  it('une spec valide et une configuration invalide : le nom du niveau, en avertissement dans le bandeau, et le problème de la configuration [FEAT-74 AC-3]', () => {
    const directory = repositoryOf('TEC-40', { supervision: 'minimal' }, { supervision: 'max' })
    const name = SUPERVISION_LABELS?.minimal
    const text = statusText(directory)
    assert.ok(text.includes(name), text)
    assert.ok(!text.includes(SUPERVISION_LABELS?.invalid), text)
    assertProblemLine(text, statusJson(directory).workItem.supervisionProblem)
    assert.equal(bandSegment(firstBandLine(directory), name)?.tone, 'warning', 'bandeau')
  })

  it('spec et configuration invalides : la ligne dédiée donne les deux problèmes, spec puis configuration [FEAT-74 AC-3]', () => {
    const directory = repositoryOf('TEC-40', { supervision: 'Light' }, { supervision: 1 })
    const line = linesOf(statusText(directory)).find((candidate) => candidate.includes('Light') && candidate.includes('.claude/atelier.json'))
    assert.ok(line, statusText(directory))
    assert.ok(line.indexOf('Light') < line.indexOf('.claude/atelier.json'), line)
  })

  it('un EPIC avec une configuration invalide : la ligne dédiée du texte seule, rien dans le bandeau [FEAT-74 AC-4]', () => {
    const directory = repositoryOf('EPIC-5', {}, { supervision: 'max' })
    const text = statusText(directory)
    assertProblemLine(text, statusJson(directory).workItem.supervisionProblem)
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
    assertProblemLine(text, statusJson(directory).workItem.supervisionProblem)
  })

  it('le problème de la configuration n’est pas dans specProblems, il est signalé à part [FEAT-74 AC-3]', () => {
    const { workItem } = statusJson(repositoryOf('TEC-40', { status: 'draft' }, { supervision: 'max' }))
    assert.ok(workItem.supervisionProblem?.includes('.claude/atelier.json'), workItem.supervisionProblem)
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
