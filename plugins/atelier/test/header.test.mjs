import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { describe, it } from 'node:test'
import { parseFrontMatter } from '../lib/common.mjs'
import { headerProblem, headerProblemMessage } from '../lib/header.mjs'
import { RELATION_FIELDS } from '../lib/relations.mjs'
import { COMMAND_SPEC_FIELDS } from '../lib/spec-fields.mjs'

// The keys of a spec header: an unknown one makes the spec unreadable, so every key that atelier writes,
// proposes or reads has to be known.

const templatesDirectory = new URL('../templates/', import.meta.url)
const workItemsDirectory = new URL('../../../docs/work-items/', import.meta.url)

const headerIn = (file) => parseFrontMatter(readFileSync(file, 'utf8')).data

const specTemplatesIn = (directory) => readdirSync(directory).filter((name) => name.startsWith('spec-')).map((name) => new URL(name, directory))

const workItemSpecs = () => readdirSync(workItemsDirectory, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => new URL(`${entry.name}/spec.md`, workItemsDirectory))

// « <path> : <key> » for each file whose header has a problem.
function headerProblemsOf(files) {
  assert.ok(files.length > 0, 'aucun fichier lu')
  return files.flatMap((file) => {
    const problem = headerProblem(headerIn(file))
    return problem ? [`${file.pathname} : ${problem.key}`] : []
  })
}

describe('keys of a spec header', () => {
  it('une clé inconnue est un problème qui la nomme, même sans valeur [FEAT-152 AC-23]', () => {
    for (const [key, value] of [['integration_branch', 'no'], ['integration_branch', ''], ['rel_parents', 'EPIC-1']]) {
      const problem = headerProblem({ id: 'EPIC-2', type: 'EPIC', [key]: value })
      assert.deepEqual([problem?.key, problem?.value], [key, value], `${key}: ${value}`)
    }
  })

  it('toute clé des templates de spec est connue, dans chaque langue [FEAT-152 AC-23]', () => {
    const templates = [...specTemplatesIn(templatesDirectory), ...specTemplatesIn(new URL('en/', templatesDirectory))]
    assert.deepEqual(headerProblemsOf(templates), [])
  })

  it('toute clé qu’écrit la commande atelier, ou qui relie des chantiers, est connue [FEAT-152 AC-23]', () => {
    for (const key of [...COMMAND_SPEC_FIELDS, ...Object.values(RELATION_FIELDS)]) {
      assert.equal(headerProblem({ [key]: '' }), null, key)
    }
  })

  it('l’en-tête de chaque spec de ce dépôt est lisible [FEAT-152 AC-23]', () => {
    assert.deepEqual(headerProblemsOf(workItemSpecs()), [])
  })
})

describe('delivery of an EPIC in a spec header', () => {
  // The former values, kept by someone who only renames the key, are among the refused ones.
  it('sur un EPIC, une valeur d’epic_delivery non admise est un problème, dont le message nomme la spec, la clé, la valeur et celles admises [FEAT-152 AC-16, AC-23]', () => {
    for (const value of ['yes', 'no', 'WHOLE']) {
      const problem = headerProblem({ id: 'EPIC-1', type: 'EPIC', epic_delivery: value })
      assert.deepEqual(problem, { key: 'epic_delivery', value })

      const message = headerProblemMessage('EPIC-1-x/spec.md', problem)
      for (const named of [/EPIC-1-x\/spec\.md/, /\bepic_delivery\b/, new RegExp(`["«]\\s*${value}\\s*["»]`), /\bwhole\b/, /\bby_lot\b/]) {
        assert.match(message, named)
      }
    }
  })

  it('sur un EPIC, whole, by_lot, une valeur vide ou l’absence d’epic_delivery n’est pas un problème [FEAT-152 AC-16]', () => {
    for (const delivery of [{ epic_delivery: 'whole' }, { epic_delivery: 'by_lot' }, { epic_delivery: '' }, {}]) {
      assert.equal(headerProblem({ id: 'EPIC-1', type: 'EPIC', ...delivery }), null, JSON.stringify(delivery))
    }
  })

  // Only check-spec refuses the field there: nothing reads it, so the documents stay readable.
  it('sur un chantier qui n’est pas un EPIC, epic_delivery ne rend pas la spec illisible, quelle que soit sa valeur [FEAT-152 AC-16]', () => {
    for (const value of ['whole', 'yes']) {
      assert.equal(headerProblem({ id: 'FEAT-2', type: 'FEAT', epic_delivery: value }), null, value)
    }
  })
})
