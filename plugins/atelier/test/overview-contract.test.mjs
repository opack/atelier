import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { git, writeWorkItem } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { beforeNow, commitAt, historyOf, historyRepository } from './helpers-history.mjs'
import { commitAll, overviewOf, overviewWorld } from './helpers-overview.mjs'
import { shownVersions } from '../lib/list-versions.mjs'
import { overviewModel } from '../lib/overview.mjs'
import { buildWorkItemIndex } from '../lib/relations.mjs'
import { VOCABULARY } from '../lib/vocabulary.mjs'
import { versionFacts } from '../lib/work-item-facts.mjs'

// The contract of `atelier overview --json` (FEAT-87 slice 1, ADR 0024): every key of the model is
// declared in plugins/atelier/types/overview.d.ts, in the type of its level; the model carries no
// mail address, no absolute path of the machine and no displayed label.

const typesPath = fileURLToPath(new URL('../types/overview.d.ts', import.meta.url))

// Body of the declaration of type `name` in `text`: from `type <name>` or `interface <name>` to the
// next top-level declaration. Fails when the type is not declared.
function declarationOf(text, name) {
  const start = text.search(new RegExp(`^(export\\s+)?(type|interface)\\s+${name}\\b`, 'm'))
  assert.ok(start >= 0, `type ${name} absent de types/overview.d.ts`)
  const rest = text.slice(start + 1)
  const next = rest.search(/^(export\s+)?(type|interface)\s+\w+/m)
  return next >= 0 ? rest.slice(0, next) : rest
}

// Asserts that each key of `object` is declared as a property (`key:` or `key?:`) in the type `name`.
function assertDeclared(text, name, object) {
  const body = declarationOf(text, name)
  for (const key of Object.keys(object)) {
    assert.match(body, new RegExp(`(^|[\\s{;,|&(])${key}\\??\\s*:`, 'm'), `clé ${key} non déclarée dans le type ${name}`)
  }
}

// Name of the type that the declaration of type `name` gives to `key` (`key: Type` or `key: Type[]`).
function typeOfKey(text, name, key) {
  const found = declarationOf(text, name).match(new RegExp(`(?:^|[\\s{;,|&(])${key}\\??\\s*:\\s*([A-Z]\\w*)`, 'm'))
  assert.ok(found, `clé ${key} sans type nommé dans le type ${name}`)
  return found[1]
}

describe('contract of atelier overview --json', () => {
  it('chaque clé du modèle est déclarée dans le type de son niveau, schemaVersion: 7 [FEAT-87 AC-8]', () => {
    const { model } = overviewOf(overviewWorld())
    const text = readFileSync(typesPath, 'utf8')
    assertDeclared(text, 'OverviewModel', model)
    assert.match(declarationOf(text, 'OverviewModel'), /\bschemaVersion\s*:\s*7\b/)
    for (const workItem of model.workItems) {
      assertDeclared(text, 'OverviewWorkItem', workItem)
      if (workItem.slice) {
        assertDeclared(text, 'OverviewSlice', workItem.slice)
      }
    }
    assert.ok(model.workItems.some((workItem) => workItem.slice), 'la fixture doit porter une tranche')
    for (const relation of model.relations) {
      assertDeclared(text, 'OverviewRelation', relation)
    }
    assert.ok(model.relations.some((relation) => relation.followUp), 'la fixture doit citer une suite')
    assertDeclared(text, 'ReadySection', model.ready)
    for (const ready of model.ready.ready) {
      assertDeclared(text, 'ReadyItem', ready)
    }
    assert.ok(model.ready.blocked.length > 0, 'la fixture doit porter un bloqué')
    for (const { causes, ...blocked } of model.ready.blocked) {
      assertDeclared(text, 'ReadyItem', blocked)
      assertDeclared(text, 'BlockedItem', { causes })
      for (const cause of causes) {
        assertDeclared(text, 'BlockingCause', cause)
      }
    }
    assertDeclared(text, 'WipState', model.ready.wip)
    assert.ok(model.ready.warnings.length > 0, 'la fixture doit porter un avertissement')
    for (const warning of model.ready.warnings) {
      assertDeclared(text, 'ReadyWarning', warning)
    }
    assertDeclared(text, 'Unavailable', { section: 'ready', reason: 'no-reference-branch' })
  })

  it('le groupe des brouillons et les clés de chacun, causes comprises, sont déclarés dans leurs types [FEAT-143 AC-21]', () => {
    const { drafts } = overviewOf(overviewWorld()).model.ready
    const text = readFileSync(typesPath, 'utf8')
    const type = typeOfKey(text, 'ReadySection', 'drafts')
    assert.ok(drafts.some((draft) => draft.causes.length > 0), 'la fixture doit porter un brouillon avec une cause')
    for (const { causes, ...draft } of drafts) {
      assertDeclared(text, 'ReadyItem', draft)
      assertDeclared(text, type, { causes })
      for (const cause of causes) {
        assertDeclared(text, 'BlockingCause', cause)
      }
    }
  })

  it('le modèle ne contient ni adresse mail, ni chemin absolu de la machine, ni libellé d’étape, en projet comme en compagnon [FEAT-87 AC-13]', () => {
    const variants = (path) => [path, path.replaceAll('\\', '/'), path.replaceAll('\\', '\\\\')]
    const assertClean = (serialized, roots) => {
      assert.doesNotMatch(serialized, /[\w.+-]+@[\w-]+\.[\w.-]+/, 'adresse mail dans le modèle')
      assert.doesNotMatch(serialized, /stepLabel/)
      for (const root of roots) {
        for (const variant of variants(root)) {
          assert.ok(!serialized.includes(variant), `chemin absolu ${variant} dans le modèle`)
        }
      }
    }

    const directory = overviewWorld()
    assertClean(JSON.stringify(overviewOf(directory).model), [directory])

    const configDir = configDirectory()
    const companion = companionRepository([], { branchFormat: null })
    writeWorkItem(companion, { id: 'FEAT-3', status: 'draft', relations: { rel_depends_on: 'FIX-4' } })
    writeWorkItem(companion, { id: 'FIX-4', status: 'done' })
    commitAll(companion)
    git(companion, 'switch', '-q', '-c', 'trunk')
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    const result = inClient(project, configDir, 'overview', '--json')
    assert.equal(result.status, 0, result.output)
    const model = JSON.parse(result.stdout)
    assert.deepEqual(model.workItems.map((workItem) => workItem.id).sort(), ['FEAT-3', 'FIX-4'])
    assertClean(result.stdout, [project, companion, configDir])
  })

  it('chaque clé d’une suite et de ses citeurs est déclarée dans son type, followUps déclaré dans le modèle [FEAT-88 AC-1]', () => {
    const header = (id, status, fields = {}) => ({ id, type: 'FEAT', title: `Essai ${id}`, status, ...fields })
    const version = (data) => ({ id: data.id, directory: `${data.id}-x`, data, facts: versionFacts({ data, specBody: '', planText: '', files: ['spec.md'] }) })
    const inMain = [header('FEAT-10', 'done', { done_at: '2026-12-01' }), header('FEAT-12', 'signed', { rel_origin: 'FEAT-10/F1' })].map(version)
    const index = buildWorkItemIndex([], inMain.map((entry) => ({ ...entry, branch: 'main', date: 0, local: true })), [])
    const model = overviewModel({
      index,
      versions: shownVersions(index, 'feat/FEAT-1-x'),
      states: new Map([['FEAT-12', { state: 'in-progress', causes: [] }]]),
      ready: { ready: [], blocked: [], wip: { limit: null, count: 0, reached: false }, warnings: [] },
      referenceBranch: 'main',
      currentBranch: 'feat/FEAT-1-x',
      mode: 'project',
      generatedAt: '2026-12-09T12:00:00.000Z',
      reports: new Map([['FEAT-10', `## ${VOCABULARY.followUps.section}\n\n- F1 : en cours\n- F2 : ouverte\n`]]),
    })
    const text = readFileSync(typesPath, 'utf8')
    assertDeclared(text, 'OverviewModel', model)
    assert.deepEqual(model.followUps.map((entry) => entry.state), ['in-progress', 'open'])
    for (const entry of model.followUps) {
      assertDeclared(text, 'OverviewFollowUp', entry)
      for (const citer of entry.by) {
        assertDeclared(text, 'OverviewFollowUpCiter', citer)
      }
    }
    assertDeclared(text, 'Unavailable', { section: 'followUps', reason: 'no-reference-branch' })
  })

  it('chaque clé de history, de ses chantiers et de leurs commits, décisions et débrayages est déclarée dans le type de son niveau [FEAT-90 AC-1]', () => {
    const directory = historyRepository()
    commitAt(directory, 'docs(work-items): [FEAT-1] essai', { at: beforeNow(1) })
    const { history } = historyOf(directory)
    const text = readFileSync(typesPath, 'utf8')
    const section = typeOfKey(text, 'OverviewModel', 'history')
    assertDeclared(text, section, history)
    const workItemType = typeOfKey(text, section, 'workItems')
    assert.equal(history.workItems.length, 1, 'la fixture doit porter un chantier')
    assertDeclared(text, workItemType, history.workItems[0])
    assert.equal(history.workItems[0].commits.length, 1, 'la fixture doit porter un commit')
    const commit = typeOfKey(text, workItemType, 'commits')
    assertDeclared(text, commit, history.workItems[0].commits[0])
    const decision = typeOfKey(text, workItemType, 'decisions')
    assertDeclared(text, decision, { kind: 'signature', date: '', dateFromCommit: false, signedBy: '', verdict: '', commit: {} })
    const bypass = typeOfKey(text, workItemType, 'bypasses')
    assertDeclared(text, bypass, { commit: {}, reasons: [] })
    assert.equal(typeOfKey(text, section, 'unattachedBypasses'), bypass)
    assert.equal(typeOfKey(text, decision, 'commit'), commit)
    assert.equal(typeOfKey(text, bypass, 'commit'), commit)
    const codes = { [commit]: ['project', 'companion'], [decision]: ['signature', 'verdict', 'merge', 'closure'], [section]: ['no-reference-branch'] }
    for (const [type, expected] of Object.entries(codes)) {
      for (const code of expected) {
        assert.match(declarationOf(text, type), new RegExp(`'${code}'`), `code ${code} absent de ${type}`)
      }
    }
  })

  it('les codes de fetch.outcome sont déclarés dans le contrat [FIX-142 AC-3]', () => {
    const text = readFileSync(typesPath, 'utf8')
    const union = text.match(/\boutcome\s*:\s*([^\n}]+)/)
    assert.ok(union, 'outcome absent de types/overview.d.ts')
    const codes = [...union[1].matchAll(/'([^']+)'/g)].map((match) => match[1])
    assert.deepEqual(codes.sort(), ['done', 'failed', 'no-remote', 'remote-unchosen', 'timeout'])
  })
})

describe('codes declared in the contract of atelier overview --json', () => {
  it('le type porte les étapes d’un chantier, dont work-item-review, et la cause d’un chantier illisible nomme la clé en cause [FEAT-62 AC-13, AC-14]', () => {
    const text = readFileSync(typesPath, 'utf8')
    const codesOf = (type, key) => [...(declarationOf(text, type).match(new RegExp(`^ {2}${key}: (.*)$`, 'm'))?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1])
    assert.deepEqual(codesOf('OverviewWorkItem', 'step').sort(), [
      'abandoned', 'build', 'done', 'draft', 'epic-abandon', 'epic-children', 'epic-close', 'plan', 'plan-unreadable', 'reviewed', 'tests', 'unreadable', 'work-item-review',
    ])
    assert.match(declarationOf(text, 'OverviewUnreadable'), /^ {2}key: string$/m)
  })

  it('le type porte les états d’un chantier, et ses causes ont la forme de celles d’un chantier bloqué [FEAT-143 AC-1]', () => {
    const text = readFileSync(typesPath, 'utf8')
    const states = declarationOf(text, 'OverviewWorkItem').match(/^ {2}state: (.*)$/m)
    assert.ok(states, 'clé state absente du type OverviewWorkItem')
    assert.deepEqual([...states[1].matchAll(/'([^']+)'/g)].map((match) => match[1]).sort(), [
      'abandoned', 'blocked', 'delivered', 'done', 'draft', 'in-progress', 'ready', 'signed',
    ])
    assert.equal(typeOfKey(text, 'OverviewWorkItem', 'causes'), typeOfKey(text, 'BlockedItem', 'causes'))
  })

  it('le type porte la livraison d’un chantier : ses codes, la date d’un enregistrement et les causes d’une livraison non vérifiable [FEAT-146 AC-1]', () => {
    const text = readFileSync(typesPath, 'utf8')
    const type = typeOfKey(text, 'OverviewWorkItem', 'delivery')
    assertDeclared(text, type, { code: '', at: '', cause: '' })
    const codes = ['recorded', 'proven', 'nothing-to-deliver', 'not-proven', 'unverifiable']
    const causes = ['commit-not-found', 'no-reference-branch', 'incomplete-history', 'timeout', 'git-failed']
    for (const code of [...codes, ...causes]) {
      assert.match(declarationOf(text, type), new RegExp(`'${code}'`), `code ${code} absent de ${type}`)
    }
  })

  it('le type porte la cause d’une livraison non vérifiable parce que la base du chantier a disparu [FEAT-152 AC-29]', () => {
    const contract = readFileSync(typesPath, 'utf8')
    const type = typeOfKey(contract, 'OverviewWorkItem', 'delivery')
    assert.match(declarationOf(contract, type), /code: 'unverifiable'; cause: [^}]*'base-not-found'/)
  })

  it('le type porte la liste des commits sans chantier, de la forme de ceux d’un chantier, avec la sorte de chacun [FEAT-151 AC-8, AC-28]', () => {
    const text = readFileSync(typesPath, 'utf8')
    const section = typeOfKey(text, 'OverviewModel', 'history')
    const commit = typeOfKey(text, typeOfKey(text, section, 'workItems'), 'commits')
    const unattachedCommit = typeOfKey(text, section, 'unattachedCommits')

    assert.match(declarationOf(text, unattachedCommit), new RegExp(`\\b${commit}\\b`), `${unattachedCommit} n’a pas la forme de ${commit}`)
    assertDeclared(text, unattachedCommit, { kind: 'other' })
    for (const kind of ['adr-reservation', 'work-item-reservation', 'merge', 'other']) {
      assert.match(declarationOf(text, unattachedCommit), new RegExp(`'${kind}'`), `sorte ${kind} absente de ${unattachedCommit}`)
    }
  })

  it('le type porte les états d’une suite et ceux des chantiers qui la reprennent [FEAT-151 AC-13]', () => {
    const text = readFileSync(typesPath, 'utf8')
    const statesOf = (type) => [...(declarationOf(text, type).match(/^ {2}state: (.*)$/m)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((match) => match[1]).sort()
    const CITER_STATES = ['blocked', 'delivered', 'done', 'draft', 'in-progress', 'ready', 'signed']

    assert.deepEqual(statesOf('OverviewFollowUpCiter'), CITER_STATES)
    assert.deepEqual(statesOf('OverviewFollowUp'), [...CITER_STATES, 'open'].sort())
  })
})
