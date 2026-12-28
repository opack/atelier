import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { planSliceCount, sliceState } from '../lib/slices.mjs'
import { planOf, threeSlices, slicedWorkItem, makeSlicedRepository, atelierOk } from './helpers.mjs'
import { atelierRun, commitFiles, git, headOf, setHeader, specFileText, writeReview } from './helpers.mjs'
import { sliceResumed } from '../lib/slices.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setFrontMatterValues } from '../lib/common.mjs'
import { commit, makeRepository, pointTo, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, GIT_ENV, writeRegistry } from './helpers-companion.mjs'

describe('plan and current slice', () => {
  it('compte les entrées numérotées de premier niveau de « Tranches » (sous-listes, commentaires et autres sections ignorés) [FEAT-7 AC-1]', () => {
    assert.equal(planSliceCount(threeSlices), 3)
    assert.equal(planSliceCount(threeSlices.replace(/\n/g, '\r\n')), 3, 'plan en CRLF')
  })

  it('le nombre de tranches est le plus grand numéro [FEAT-7 AC-1]', () => {
    assert.equal(planSliceCount(planOf([1, 2, 4])), 4)
  })

  it('sans plan, sans section « Tranches » ou avec une seule entrée, une tranche unique [FEAT-7 AC-2]', () => {
    for (const plan of [null, '# Plan\n\n## Approche\nTexte.\n', planOf([1])]) {
      assert.equal(sliceState(slicedWorkItem({}, { plan })).model, 'single', String(plan))
    }
  })

  it('status --json donne slice et sliceCount null, et ne parle de tranche ni en texte ni dans la prochaine étape [FEAT-7 AC-2]', () => {
    for (const plan of [null, planOf([1])]) {
      const directory = makeSlicedRepository({ plan })
      const summary = JSON.parse(atelierOk(directory, 'status', '--json'))
      assert.equal(summary.workItem.slice, null)
      assert.equal(summary.workItem.sliceCount, null)
      assert.doesNotMatch(summary.nextStep, /tranche/i)
      assert.doesNotMatch(atelierOk(directory, 'status'), /tranche/i)
    }
  })

  it('sans champ slice, la tranche en cours est la 1 [FEAT-7 AC-3]', () => {
    assert.deepEqual(sliceState(slicedWorkItem()), { model: 'sliced', slice: 1, sliceCount: 3 })
    const summary = JSON.parse(atelierOk(makeSlicedRepository(), 'status', '--json'))
    assert.equal(summary.workItem.slice, 1)
    assert.equal(summary.workItem.sliceCount, 3)
  })

  it('avec slice: 2, la tranche en cours est la 2 [FEAT-7 AC-3]', () => {
    assert.deepEqual(sliceState(slicedWorkItem({ slice: '2' })), { model: 'sliced', slice: 2, sliceCount: 3 })
    const summary = JSON.parse(atelierOk(makeSlicedRepository({ header: { slice: 2 } }), 'status', '--json'))
    assert.equal(summary.workItem.slice, 2)
    assert.equal(summary.workItem.sliceCount, 3)
  })
})

// Whether the slice in progress is resumed (FEAT-77): sliceResumed(startSpecText, specText) compares
// the amendment entries of the spec at the start of the slice (null when unreadable) and now.
describe('resumed slice', () => {
  const specWith = (...entries) => `---\nid: FEAT-20\nstatus: signed\n---\n\n# FEAT-20\n\n## Amendements\n<!-- consigne -->\n${entries.map((entry) => `- ${entry}\n`).join('')}`
  const amendment = '2026-12-09 : AC-2 précisé, cas vide'
  const reopened = '2026-12-10 : tests rouverts (gel quitté : abc1234) : test faux'
  const reopenedByAi = '2026-12-10 : tests rouverts (gel quitté : abc1234) (Claude) : RD3 cas oublié'
  const refrozen = '2026-12-10 : tests regelés : def5678'
  const tdd = '2026-12-10 : TDD de la tranche désactivé : rendu visuel'

  it('une entrée décidée par l’utilisateur depuis le début de la tranche (amendement, TDD, réouverture non marquée) : la tranche est reprise [FEAT-77 AC-12]', () => {
    for (const [label, entry] of [['amendement', amendment], ['TDD', tdd], ['réouverture', reopened]]) {
      assert.equal(sliceResumed(specWith(), specWith(entry)), true, label)
      assert.equal(sliceResumed(specWith(amendment), specWith(amendment, entry, refrozen)), true, `${label} après une entrée ancienne`)
    }
  })

  it('aucune entrée nouvelle, ou seulement des regels et des réouvertures marquées (Claude) : la tranche n’est pas reprise [FEAT-77 AC-12]', () => {
    assert.equal(sliceResumed(specWith(amendment, reopened), specWith(amendment, reopened)), false, 'aucune entrée nouvelle')
    assert.equal(sliceResumed(specWith(amendment), specWith(amendment, reopenedByAi, refrozen)), false, 'réouverture marquée puis regel')
    assert.equal(sliceResumed('', specWith(refrozen)), false, 'spec absente au début de la tranche, regel seul')
  })

  it('un début de tranche illisible, ou des entrées anciennes changées : la tranche est reprise, l’utilisateur valide [FEAT-77 AC-12]', () => {
    assert.equal(sliceResumed(null, specWith()), true, 'début illisible')
    assert.equal(sliceResumed(specWith(amendment), specWith('2026-12-09 : autre texte')), true, 'entrée ancienne changée')
  })
})

describe('resumed slice in atelier status --json', () => {
  const ownFolder = 'docs/work-items/FEAT-20-x'
  const resumedSlice = (directory) => JSON.parse(atelierOk(directory, 'status', '--json')).workItem.resumedSlice
  const amend = (directory, entry) => {
    const text = specFileText(directory, 'FEAT-20')
    commitFiles(directory, { [`${ownFolder}/spec.md`]: `${text.replace(/\s*$/, '')}\n\n## Amendements\n- ${entry}\n` }, 'docs(work-items): [FEAT-20] amend spec')
  }

  it('tranche 2 : faux sans entrée, puis faux après une réouverture --ai et son regel, vrai après un amendement [FEAT-77 AC-12]', () => {
    const directory = makeSlicedRepository({ tdd: 'no' })
    commitFiles(directory, { 'src/one.mjs': 'export const one = 1\n' }, 'feat: one')
    setHeader(directory, 'FEAT-20', { slice: '2', slice_base: headOf(directory) })
    assert.equal(resumedSlice(directory), false, 'aucune entrée')
    amend(directory, '2026-12-10 : tests rouverts (gel quitté : abc1234) (Claude) : RD3 cas oublié')
    assert.equal(resumedSlice(directory), false, 'réouverture marquée')
    const text = specFileText(directory, 'FEAT-20')
    commitFiles(directory, { [`${ownFolder}/spec.md`]: `${text.replace(/\s*$/, '')}\n- 2026-12-10 : AC-2 précisé\n` }, 'docs(work-items): [FEAT-20] amend spec')
    assert.equal(resumedSlice(directory), true, 'amendement')
  })

  it('tranche 1 : le début est le commit qui a ajouté plan.md ; un amendement d’avant ne compte pas, un amendement d’après compte [FEAT-77 AC-12]', () => {
    const directory = makeSlicedRepository({ plan: null })
    amend(directory, '2026-12-08 : AC-1 précisé pendant la conception')
    commitFiles(directory, { [`${ownFolder}/plan.md`]: threeSlices }, 'docs(work-items): [FEAT-20] plan')
    assert.equal(resumedSlice(directory), false, 'amendement de conception')
    const text = specFileText(directory, 'FEAT-20')
    commitFiles(directory, { [`${ownFolder}/spec.md`]: `${text.replace(/\s*$/, '')}\n- 2026-12-10 : AC-2 précisé\n` }, 'docs(work-items): [FEAT-20] amend spec')
    assert.equal(resumedSlice(directory), true, 'amendement pendant la tranche')
  })

  it('sans plan ni slice_base (chantier à tranche unique sur sa branche) : faux sans entrée, vrai après un amendement ; null pour un EPIC [FEAT-77 AC-12]', () => {
    const directory = makeSlicedRepository({ id: 'FIX-20', tdd: 'no', plan: null })
    const resumed = (path) => JSON.parse(atelierOk(path, 'status', '--json')).workItem.resumedSlice
    assert.equal(resumed(directory), false, 'aucune entrée')
    const text = specFileText(directory, 'FIX-20')
    commitFiles(directory, { 'docs/work-items/FIX-20-x/spec.md': `${text.replace(/\s*$/, '')}\n\n## Amendements\n- 2026-12-10 : AC-1 précisé\n` }, 'docs(work-items): [FIX-20] amend spec')
    assert.equal(resumed(directory), true, 'amendement')
    const epic = makeSlicedRepository({ id: 'EPIC-20', tdd: 'no', plan: null })
    assert.equal(resumed(epic), null, 'EPIC')
  })

  it('slice_base qui n’est pas un ancêtre de HEAD : la tranche est reprise [FEAT-77 AC-12]', () => {
    const directory = makeSlicedRepository({ tdd: 'no' })
    setHeader(directory, 'FEAT-20', { slice: '2', slice_base: 'f'.repeat(40) })
    assert.equal(resumedSlice(directory), true)
  })
})

describe('start of the slice for the resumed slice (OD8, OD9)', () => {
  const resumedIn = (directory, env = {}) => JSON.parse(atelierWithEnv(directory, env, 'status', '--json').stdout).workItem.resumedSlice

  it('sans plan ni slice_base, sur la branche de base elle-même : un amendement commité rend la tranche reprise [FEAT-77 AC-12]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FIX-21', tdd: 'no' })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FIX-21] spec')
    pointTo(directory, 'FIX-21')
    assert.equal(resumedIn(directory), false, 'aucune entrée')
    const text = specFileText(directory, 'FIX-21')
    commitFiles(directory, { 'docs/work-items/FIX-21-x/spec.md': `${text.replace(/\s*$/, '')}\n\n## Amendements\n- 2026-12-10 : AC-1 précisé\n` }, 'docs(work-items): [FIX-21] amend spec')
    assert.equal(resumedIn(directory), true, 'amendement commité sur main')
  })

  it('en compagnon, le début de la tranche est le commit du compagnon qui a écrit slice_base : faux sans entrée, vrai après un amendement [FEAT-77 AC-12]', () => {
    const configDir = configDirectory()
    const companion = companionRepository([], { branchFormat: null })
    writeWorkItem(companion, { id: 'FEAT-21', tdd: 'no', files: { 'plan.md': planOf([1, 2, 3], { tdd: 'no' }) } })
    git(companion, 'add', '-A')
    commit(companion, 'docs(work-items): [FEAT-21] spec')
    const client = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    git(client, 'switch', '-q', '-c', 'feature/logout')
    const env = { CLAUDE_CONFIG_DIR: configDir, ...GIT_ENV }
    assert.equal(atelierWithEnv(client, env, 'use', 'FEAT-21').status, 0)
    commitFiles(client, { 'src/one.mjs': 'export const one = 1\n' }, 'feat: one')
    const specPath = join(workItemDirectoryOf(companion, 'FEAT-21'), 'spec.md')
    writeFileSync(specPath, setFrontMatterValues(readFileSync(specPath, 'utf8'), { slice: '2', slice_base: headOf(client) }))
    git(companion, 'add', '-A')
    commit(companion, 'docs(work-items): [FEAT-21] review 1')
    assert.equal(resumedIn(client, env), false, 'aucune entrée depuis le début de la tranche')
    writeFileSync(specPath, `${readFileSync(specPath, 'utf8').replace(/\s*$/, '')}\n\n## Amendements\n- 2026-12-10 : AC-2 précisé\n`)
    git(companion, 'add', '-A')
    commit(companion, 'docs(work-items): [FEAT-21] amend spec')
    assert.equal(resumedIn(client, env), true, 'amendement dans le compagnon')
  })
})
