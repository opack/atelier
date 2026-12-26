import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { DEFAULT_CONFIG, parseFrontMatter } from '../lib/common.mjs'
import { checkSpec, resolveSupervision } from '../lib/spec.mjs'
import { assertLine, atelierRun, makeWorkItemsRepository, specData, specText, temporaryDirectory } from './helpers.mjs'

const CONFIG_LABEL = '.claude/atelier.json'
const configWith = (supervision) => ({ ...DEFAULT_CONFIG, supervision })
const resolve = (header, config = DEFAULT_CONFIG) => resolveSupervision({ type: 'TEC', ...header }, config, CONFIG_LABEL)
const ALLOWED = [/full/, /light/, /minimal/]
// Configuration values that are not a level: wrong case, unknown, not text.
const INVALID_CONFIG_VALUES = ['Light', 'max', 1, null, ['full']]

// The configuration of a test repository, with `extra` keys (written as JSON, so `null` stays `null`).
function writeConfig(directory, extra) {
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...extra }))
}

// `atelier check-spec` on a spec written in a fresh repository whose configuration holds `config`.
function checkSpecWith(spec, config = {}) {
  const directory = makeWorkItemsRepository({})
  writeConfig(directory, config)
  const path = join(temporaryDirectory('atelier-feat74-spec-'), 'spec.md')
  writeFileSync(path, specText({ status: 'draft', ...spec }))
  return atelierRun(directory, 'check-spec', path)
}

describe('supervision level resolution', () => {
  it('le champ de la spec, sinon la configuration, sinon full [FEAT-74 AC-1]', () => {
    assert.deepEqual(resolve({ supervision: 'minimal' }, configWith('full')), { supervision: 'minimal', problem: null })
    assert.deepEqual(resolve({}, configWith('minimal')), { supervision: 'minimal', problem: null })
    assert.deepEqual(resolve({}), { supervision: 'full', problem: null })
    assert.deepEqual(resolve({ supervision: '' }, configWith('minimal')), { supervision: 'minimal', problem: null }, 'champ vide : défaut du projet')
  })

  it('une valeur de spec hors des trois niveaux est un problème, sans repli [FEAT-74 AC-2]', () => {
    for (const value of ['Light', 'max']) {
      const { supervision, problem } = resolve({ supervision: value }, configWith('full'))
      assert.equal(supervision, null, value)
      ALLOWED.forEach((allowed) => assert.match(problem, allowed, value))
    }
  })

  it('une valeur de configuration invalide est un problème qui nomme le fichier, sans repli ; "" vaut non déclaré [FEAT-74 AC-3]', () => {
    for (const value of INVALID_CONFIG_VALUES) {
      const { supervision, problem } = resolve({}, configWith(value))
      assert.equal(supervision, null, JSON.stringify(value))
      assert.ok(problem.includes(CONFIG_LABEL), JSON.stringify(value))
      ALLOWED.forEach((allowed) => assert.match(problem, allowed, JSON.stringify(value)))
    }
    assert.deepEqual(resolve({}, configWith('')), { supervision: 'full', problem: null })
  })

  it('une spec valide garde son niveau malgré une configuration invalide, dont le problème est signalé [FEAT-74 AC-3]', () => {
    const { supervision, problem } = resolve({ supervision: 'full' }, configWith('max'))
    assert.equal(supervision, 'full')
    assert.ok(problem.includes(CONFIG_LABEL))
  })

  it('spec et configuration invalides : les deux problèmes, spec puis configuration [FEAT-74 AC-3]', () => {
    const specProblem = resolve({ supervision: 'Light' }).problem
    const configProblem = resolve({}, configWith(1)).problem
    const { supervision, problem } = resolve({ supervision: 'Light' }, configWith(1))
    assert.equal(supervision, null)
    assert.ok(problem.includes(specProblem) && problem.includes(configProblem), problem)
    assert.ok(problem.indexOf(specProblem) < problem.indexOf(configProblem), problem)
  })

  it('un EPIC n’a pas de niveau, même déclaré par le projet ; une configuration invalide reste son problème [FEAT-74 AC-4]', () => {
    assert.deepEqual(resolve({ type: 'EPIC' }, configWith('full')), { supervision: null, problem: null })
    const { supervision, problem } = resolve({ type: 'EPIC' }, configWith('max'))
    assert.equal(supervision, null)
    assert.equal(problem, resolve({}, configWith('max')).problem)
  })
})

describe('supervision checked before signature', () => {
  it('checkSpec signale une valeur invalide de la spec en nommant les valeurs admises [FEAT-74 AC-2]', () => {
    const problems = checkSpec(specText({ id: 'TEC-30', status: 'draft', relations: { supervision: 'Light' } }), DEFAULT_CONFIG)
    const problem = problems.find((candidate) => /supervision/.test(candidate))
    assert.ok(problem, problems.join('\n'))
    ALLOWED.forEach((allowed) => assert.match(problem, allowed))
    assert.deepEqual(checkSpec(specText({ id: 'TEC-30', status: 'draft', relations: { supervision: 'minimal' } }), DEFAULT_CONFIG), [])
  })

  it('check-spec signale une valeur invalide de la spec [FEAT-74 AC-2]', () => {
    const { status, output } = checkSpecWith({ id: 'TEC-30', relations: { supervision: 'Light' } })
    assert.equal(status, 2, output)
    assertLine(output, [/supervision/, ...ALLOWED])
  })

  it('check-spec signale une configuration invalide en nommant le fichier, même avec une spec valide ; "" est accepté [FEAT-74 AC-3]', () => {
    for (const value of INVALID_CONFIG_VALUES) {
      const { status, output } = checkSpecWith({ id: 'TEC-30' }, { supervision: value })
      assert.equal(status, 2, `${JSON.stringify(value)}\n${output}`)
      assertLine(output, [/atelier\.json/, ...ALLOWED], JSON.stringify(value))
    }
    const withValidSpec = checkSpecWith({ id: 'TEC-30', relations: { supervision: 'minimal' } }, { supervision: 'max' })
    assert.equal(withValidSpec.status, 2, withValidSpec.output)
    assertLine(withValidSpec.output, [/atelier\.json/, ...ALLOWED])
    const empty = checkSpecWith({ id: 'TEC-30' }, { supervision: '' })
    assert.equal(empty.status, 0, empty.output)
  })

  it('check-spec signale un EPIC qui déclare un niveau, pas un champ vide, et sa configuration invalide [FEAT-74 AC-4]', () => {
    const declared = checkSpecWith({ id: 'EPIC-30', relations: { supervision: 'light' } })
    assert.equal(declared.status, 2, declared.output)
    assertLine(declared.output, [/supervision/, /EPIC/])
    const empty = checkSpecWith({ id: 'EPIC-30', relations: { supervision: '' } })
    assert.equal(empty.status, 0, empty.output)
    const invalidConfig = checkSpecWith({ id: 'EPIC-30' }, { supervision: 'max' })
    assert.equal(invalidConfig.status, 2, invalidConfig.output)
    assertLine(invalidConfig.output, [/atelier\.json/, ...ALLOWED])
  })
})

describe('signature fixes the supervision level', () => {
  // A draft `id` checked out on its branch, under the configuration `config`; `atelier sign` run.
  function sign(id, header = {}, config = {}, main = []) {
    const branch = `${id.split('-')[0].toLowerCase()}/${id}-x`
    const directory = makeWorkItemsRepository({ main, branches: { [branch]: [{ id, status: 'draft', relations: { spec_reviewed_at: '2026-12-10', ...header } }] }, checkout: branch })
    writeConfig(directory, config)
    return { ...atelierRun(directory, 'sign'), data: specData(directory, id) }
  }

  it('écrit le niveau résolu dans un champ vide ou absent, laisse un champ renseigné [FEAT-74 AC-13]', () => {
    for (const [label, header, config, expected] of [
      ['absent, projet minimal', {}, { supervision: 'minimal' }, 'minimal'],
      ['absent, rien déclaré', {}, {}, 'full'],
      ['vide, projet minimal', { supervision: '' }, { supervision: 'minimal' }, 'minimal'],
      ['renseigné', { supervision: 'minimal' }, { supervision: 'full' }, 'minimal'],
    ]) {
      const { status, output, data } = sign('TEC-40', header, config)
      assert.equal(status, 0, `${label}\n${output}`)
      assert.equal(data.status, 'signed', label)
      assert.equal(data.supervision, expected, label)
    }
  })

  it('un enfant d’EPIC reçoit le niveau du projet, sans tenir compte de l’EPIC [FEAT-74 AC-4, AC-13]', () => {
    const { status, output, data } = sign('TEC-40', { rel_parent: 'EPIC-5' }, { supervision: 'minimal' }, [{ id: 'EPIC-5' }])
    assert.equal(status, 0, output)
    assert.equal(data.supervision, 'minimal')
  })

  it('refuse une valeur invalide dans la spec ou dans la configuration [FEAT-74 AC-3, AC-13]', () => {
    for (const [label, header, config, pattern] of [
      ['spec', { supervision: 'Light' }, {}, /supervision/],
      ['configuration', {}, { supervision: 'max' }, /atelier\.json/],
      ['configuration non textuelle', {}, { supervision: null }, /atelier\.json/],
    ]) {
      const { status, output, data } = sign('TEC-40', header, config)
      assert.notEqual(status, 0, label)
      assertLine(output, [pattern, ...ALLOWED], label)
      assert.equal(data.status, 'draft', label)
    }
  })

  it('un EPIC se signe sans champ supervision, mais pas avec une configuration invalide [FEAT-74 AC-13]', () => {
    const signed = sign('EPIC-5', {}, { supervision: 'full' })
    assert.equal(signed.status, 0, signed.output)
    assert.equal(signed.data.status, 'signed')
    assert.ok(!('supervision' in signed.data), 'aucun champ supervision écrit')
    const refused = sign('EPIC-5', {}, { supervision: 'max' })
    assert.notEqual(refused.status, 0)
    assert.equal(refused.data.status, 'draft')
  })
})

describe('supervision field of the spec templates', () => {
  it('tous les templates de spec portent le champ supervision, sauf spec-epic [FEAT-74 AC-8]', () => {
    const directory = fileURLToPath(new URL('../templates/', import.meta.url))
    const specTemplates = readdirSync(directory).filter((name) => /^spec-.+\.md$/.test(name))
    assert.ok(specTemplates.length >= 6, specTemplates.join(', '))
    for (const name of specTemplates) {
      const { data } = parseFrontMatter(readFileSync(join(directory, name), 'utf8'))
      assert.equal('supervision' in data, name !== 'spec-epic.md', name)
    }
  })

  it('le champ supervision des templates de spec est vide [FEAT-74 AC-8]', () => {
    const directory = fileURLToPath(new URL('../templates/', import.meta.url))
    for (const name of readdirSync(directory).filter((candidate) => /^spec-.+\.md$/.test(candidate) && candidate !== 'spec-epic.md')) {
      const { data } = parseFrontMatter(readFileSync(join(directory, name), 'utf8'))
      assert.equal(data.supervision, '', name)
    }
  })
})

describe('supervision problems reported apart', () => {
  it('check-spec donne le problème de la spec et celui de la configuration en deux points séparés [FEAT-74 AC-3]', () => {
    const { status, output } = checkSpecWith({ id: 'TEC-30', relations: { supervision: 'Light' } }, { supervision: 1 })
    assert.equal(status, 2, output)
    const lines = output.split(/\r?\n/)
    assert.ok(lines.some((line) => line.includes('Light') && !line.includes('atelier.json')), output)
    assert.ok(lines.some((line) => line.includes('atelier.json') && !line.includes('Light')), output)
  })

  it('sign refuse une configuration invalide sans la dire spec incomplète [FEAT-74 AC-3]', () => {
    const directory = makeWorkItemsRepository({ branches: { 'tec/TEC-40-x': [{ id: 'TEC-40', status: 'draft', relations: { spec_reviewed_at: '2026-12-10' } }] }, checkout: 'tec/TEC-40-x' })
    writeConfig(directory, { supervision: 'max' })
    const { status, output } = atelierRun(directory, 'sign')
    assert.notEqual(status, 0, output)
    assertLine(output, [/atelier\.json/, ...ALLOWED])
    assert.doesNotMatch(output, /Spec incomplète/)
    assert.equal(specData(directory, 'TEC-40').status, 'draft')
  })
})
