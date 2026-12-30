import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { INTEGRATION_FIELD } from '../lib/integration.mjs'
import { RELATION_FIELDS } from '../lib/relations.mjs'
import { COMMAND_SPEC_FIELDS } from '../lib/spec-fields.mjs'
import { checkSpec } from '../lib/spec.mjs'
import { assertLine, atelierOk, atelierRun, makeWorkItemsRepository, mjsFiles, specData, specFileText, specText, workItemDirectoryOf } from './helpers.mjs'

// The keys of a spec header: atelier knows a closed list of them and reports any other in a work item still open.

const UPDATES_PAGE = /https:\/\/opack\.github\.io\/atelier\/(reference\/mises-a-jour)(?=[\s).,;]|$)/

// The work item `id` checked out on its branch, `header` in its header; the project default of supervision is `projectDefault`.
function repositoryOf(id, { header = {}, status = 'draft', projectDefault } = {}) {
  const branch = `${id.split('-')[0].toLowerCase()}/${id}-x`
  const relations = { ...(status === 'draft' ? { spec_reviewed_at: '2026-12-10' } : {}), ...header }
  const directory = makeWorkItemsRepository({ branches: { [branch]: [{ id, status, relations }] }, checkout: branch })
  if (projectDefault) {
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', supervision: projectDefault }))
  }
  return directory
}

const checkSpecOf = (directory, id) => atelierRun(directory, 'check-spec', join(workItemDirectoryOf(directory, id), 'spec.md'))
const reportsUnknown = (problems) => problems.filter((problem) => UPDATES_PAGE.test(problem))

describe('spec without conduct settings', () => {
  it('check-spec puis sign acceptent une spec sans TDD ni supervision, même avec un défaut du projet invalide, et n’écrivent ni l’un ni l’autre [FEAT-147 AC-13]', () => {
    for (const id of ['TEC-40', 'EPIC-40']) {
      const directory = repositoryOf(id, { projectDefault: 'max' })
      const checked = checkSpecOf(directory, id)
      assert.equal(checked.status, 0, `${id}\n${checked.output}`)
      atelierOk(directory, 'sign')
      const data = specData(directory, id)
      assert.equal(data.status, 'signed', id)
      assert.deepEqual(['tdd', 'supervision'].filter((key) => key in data), [], id)
    }
  })
})

describe('header keys atelier does not know', () => {
  it('check-spec signale chaque clé inconnue et sign refuse la spec, EPIC compris [FEAT-147 AC-14]', () => {
    for (const id of ['TEC-40', 'EPIC-40']) {
      const directory = repositoryOf(id, { header: { tdd: 'no', supervision: '' } })
      const checked = checkSpecOf(directory, id)
      assert.equal(checked.status, 2, `${id}\n${checked.output}`)
      const before = specFileText(directory, id)
      const signed = atelierRun(directory, 'sign')
      assert.equal(signed.status, 2, `${id}\n${signed.output}`)
      for (const output of [checked.output, signed.output]) {
        for (const key of [/« tdd »/, /« supervision »/]) {
          assertLine(output, [key, UPDATES_PAGE], `${id} ${key}`)
        }
      }
      assert.equal(specFileText(directory, id), before, id)
    }
  })

  it('status signale la clé dans un brouillon comme dans un chantier signé, en texte comme en --json ; ni status ni check-spec dans un chantier clos [FEAT-147 AC-14]', () => {
    for (const [id, status] of [['TEC-40', 'draft'], ['TEC-40', 'signed'], ['EPIC-40', 'signed']]) {
      const directory = repositoryOf(id, { status, header: { tdd: 'no' } })
      assertLine(atelierOk(directory, 'status'), [/« tdd »/, UPDATES_PAGE], `${id} ${status}`)
      const { specProblems } = JSON.parse(atelierOk(directory, 'status', '--json')).workItem
      assert.equal(reportsUnknown(specProblems).length, 1, `${id} ${status}\n${specProblems.join('\n')}`)
    }
    for (const status of ['done', 'abandoned']) {
      const directory = repositoryOf('TEC-40', { status, header: { tdd: 'no' } })
      for (const output of [checkSpecOf(directory, 'TEC-40').output, atelierOk(directory, 'status'), atelierOk(directory, 'status', '--json')]) {
        assert.doesNotMatch(output, UPDATES_PAGE, status)
      }
    }
  })

  it('la page vers laquelle le signalement renvoie existe sur le site [FEAT-147 AC-14]', () => {
    const [problem] = reportsUnknown(checkSpec(specText({ id: 'TEC-40', status: 'draft', relations: { colour: 'red' } })))
    assert.ok(problem, 'clé inconnue pas signalée')
    assert.ok(existsSync(fileURLToPath(new URL(`../../../site/${UPDATES_PAGE.exec(problem)[1]}.md`, import.meta.url))), problem)
  })
})

describe('header keys atelier knows', () => {
  const unknownAmong = (keys) => keys.filter((key) => reportsUnknown(checkSpec(`---\n${key}: x\n---\n`)).length)

  it('toute clé d’en-tête que lib/ lit ou écrit est connue, « source » et « notion » aussi [FEAT-147 AC-14]', () => {
    const libDirectory = fileURLToPath(new URL('../lib/', import.meta.url))
    const read = mjsFiles(libDirectory).flatMap((path) => [...readFileSync(path, 'utf8').matchAll(/\bdata\??\.([a-z_]+)/g)].map(([, key]) => key))
    assert.ok(read.includes('slice_base') && read.includes('created_at'), 'la lecture des modules ne trouve plus les clés')
    const keys = new Set([...read, ...COMMAND_SPEC_FIELDS, ...Object.values(RELATION_FIELDS), INTEGRATION_FIELD, 'language', 'source', 'notion'])
    assert.deepEqual(unknownAmong(['colour']), ['colour'])
    assert.deepEqual(unknownAmong([...keys]), [])
  })

  it('toute clé d’en-tête d’un template de spec est connue, dans chaque langue [FEAT-147 AC-13, AC-14]', () => {
    assert.deepEqual(unknownAmong(['tdd', 'supervision']), ['tdd', 'supervision'])
    for (const folder of ['../templates/', '../templates/en/']) {
      const directory = fileURLToPath(new URL(folder, import.meta.url))
      const names = readdirSync(directory).filter((name) => /^spec-.+\.md$/.test(name))
      assert.ok(names.length >= 6, names.join(', '))
      for (const name of names) {
        assert.deepEqual(reportsUnknown(checkSpec(readFileSync(join(directory, name), 'utf8'))), [], `${folder}${name}`)
      }
    }
  })
})
