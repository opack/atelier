import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { bandFooter, bandLines } from '../lib/band.mjs'
import * as specModule from '../lib/spec.mjs'
import { atelier, atSliceTwo, git, temporaryDirectory, commit, makeRepository } from './helpers.mjs'
import { makeSlicedRepository, planNotAccepted, setHeader } from './helpers.mjs'

const { SUPERVISION_LABELS } = specModule

// A `atelier status --json` summary, as `commandStatus` builds it, with only what the band reads.
function summaryOf({ workItem = {}, ...rest } = {}) {
  return {
    installed: true,
    branch: 'feat/FEAT-35-lister',
    workItemSource: 'branch',
    workItem: workItem === null ? null : {
      id: 'FEAT-35',
      title: 'Lister les chantiers',
      type: 'FEAT',
      status: 'signed',
      testDrivenPhase: 'writing-tests',
      slice: 2,
      sliceCount: 5,
      sliceTdd: 'yes',
      reviewState: 'none',
      files: ['spec.md', 'plan.md'],
      ...workItem,
    },
    bypass: null,
    nextStep: 'Tranche 2/5 : Tests d’abord : écrire les tests : /atelier:write-tests',
    ...rest,
  }
}

const texts = (line) => line.map((segment) => segment.text)
const firstLine = (summary) => bandLines(summary)[0]
const textsOfFirstLine = (summary) => texts(firstLine(summary))
const PHASES = ['pas de spec', 'à planifier', 'brouillon', 'clos', 'abandonné', 'signé', 'tests d’abord', 'implémentation', 'implémentation sans TDD']
const phaseOf = (summary) => textsOfFirstLine(summary).filter((text) => PHASES.includes(text))

describe('band lines of atelier status', () => {
  it('donne l’identifiant et le titre, la tranche, la phase et la branche, puis la prochaine étape sans son préfixe de tranche [FEAT-44 AC-1]', () => {
    const lines = bandLines(summaryOf())
    assert.equal(lines.length, 2)
    assert.deepEqual(lines[0], [
      { text: 'atelier', tone: 'strong' },
      { text: 'FEAT-35 Lister les chantiers', tone: 'strong' },
      { text: 'tranche 2/5', tone: 'normal' },
      { text: 'tests d’abord', tone: 'normal' },
      { text: 'feat/FEAT-35-lister', tone: 'normal' },
    ])
    assert.deepEqual(lines[1], [{ text: 'Tests d’abord : écrire les tests : /atelier:write-tests', tone: 'dim' }])
  })

  it('atelier status --band imprime ces lignes en JSON pour le chantier de la branche [FEAT-44 AC-1]', () => {
    const { directory } = atSliceTwo()
    const { lines } = JSON.parse(atelier(directory, 'status', '--band'))
    const status = JSON.parse(atelier(directory, 'status', '--json'))
    assert.deepEqual(texts(lines[0]), ['atelier', 'FEAT-20 Essai FEAT-20', 'tranche 2/3', 'tests d’abord', 'supervision complète', 'feat/FEAT-20-x'])
    assert.equal(lines[1][0].text, status.nextStep.replace(/^Tranche 2\/3 : /, ''))
    assert.equal(lines[1][0].tone, 'dim')
  })

  it('n’a pas de segment de tranche pour un chantier à tranche unique [FEAT-44 AC-2]', () => {
    const single = textsOfFirstLine(summaryOf({ workItem: { slice: null, sliceCount: null } }))
    assert.deepEqual(single, ['atelier', 'FEAT-35 Lister les chantiers', 'tests d’abord', 'feat/FEAT-35-lister'])
  })

  it('dit la revue du chantier à la place de la tranche, sans segment de phase [FEAT-44 AC-2]', () => {
    const summary = summaryOf({ workItem: { slice: 'work-item', testDrivenPhase: 'none' }, nextStep: 'Revue du chantier : faire relire l’ensemble : /atelier:review' })
    assert.deepEqual(textsOfFirstLine(summary), ['atelier', 'FEAT-35 Lister les chantiers', 'revue du chantier', 'feat/FEAT-35-lister'])
  })

  it('signale une tranche absente du plan [FEAT-44 AC-2]', () => {
    const summary = summaryOf({ workItem: { slice: 4, sliceCount: 3 }, nextStep: 'Tranche 4 (absente du plan) : Tests d’abord : /atelier:write-tests' })
    assert.ok(textsOfFirstLine(summary).includes('tranche 4 (absente du plan)'))
    assert.equal(bandLines(summary)[1][0].text, 'Tests d’abord : /atelier:write-tests')
  })

  it('donne la phase de chaque situation du tableau [FEAT-44 AC-3]', () => {
    const cases = [
      [{ status: 'draft', testDrivenPhase: 'none' }, ['brouillon']],
      [{ status: 'done', testDrivenPhase: 'none' }, ['clos']],
      [{ status: 'abandoned', testDrivenPhase: 'none' }, ['abandonné']],
      [{ type: 'EPIC', status: 'signed', testDrivenPhase: 'none', slice: null, sliceCount: null }, ['signé']],
      [{ testDrivenPhase: 'writing-tests' }, ['tests d’abord']],
      [{ testDrivenPhase: 'implementing' }, ['implémentation']],
      [{ testDrivenPhase: 'none', sliceTdd: 'no' }, ['implémentation sans TDD']],
      [{ testDrivenPhase: 'none', slice: 'work-item' }, []],
    ]
    for (const [workItem, expected] of cases) {
      assert.deepEqual(phaseOf(summaryOf({ workItem })), expected, JSON.stringify(workItem))
    }
  })

  it('dit « implémentation sans TDD » pour un chantier entier sans TDD, sans tranche déclarée [FEAT-44 AC-3]', () => {
    const cases = [
      { type: 'SPIKE', testDrivenPhase: 'none', slice: null, sliceCount: null, sliceTdd: null },
      { type: 'FEAT', testDrivenPhase: 'none', slice: null, sliceCount: null, sliceTdd: null },
      { testDrivenPhase: 'none', slice: 2, sliceCount: 3, sliceTdd: null },
    ]
    for (const workItem of cases) {
      assert.deepEqual(phaseOf(summaryOf({ workItem })), ['implémentation sans TDD'], JSON.stringify(workItem))
    }
  })

  it('retire le segment de tranche d’un chantier clos ou abandonné, même en revue du chantier [FEAT-44 AC-2]', () => {
    for (const status of ['done', 'abandoned']) {
      for (const slice of ['work-item', 2]) {
        const line = textsOfFirstLine(summaryOf({ workItem: { status, slice, testDrivenPhase: 'none' } }))
        assert.ok(!line.some((text) => text.startsWith('tranche') || text === 'revue du chantier'), `${status} ${slice} : ${line}`)
      }
    }
  })

  it('dit « à planifier » pour un chantier signé dont le plan reste à faire, quels que soient son type et ses fichiers, et sa phase sinon [FEAT-44 AC-3]', () => {
    for (const type of ['FEAT', 'FIX', 'REF', 'TEC', 'SPIKE', 'EPIC']) {
      const [testDrivenPhase, phase] = type === 'EPIC' ? ['none', 'signé'] : ['writing-tests', 'tests d’abord']
      for (const files of [['spec.md'], ['spec.md', 'plan.md']]) {
        const workItem = { type, testDrivenPhase, slice: null, sliceCount: null, files }
        const label = `${type}, ${files.join(' et ')}`
        assert.deepEqual(phaseOf(summaryOf({ workItem: { ...workItem, needsPlan: true } })), ['à planifier'], label)
        assert.deepEqual(phaseOf(summaryOf({ workItem: { ...workItem, needsPlan: false } })), [phase], label)
        assert.deepEqual(phaseOf(summaryOf({ workItem })), [phase], `${label}, sans needsPlan : plan accepté`)
      }
    }
  })

  it('un chantier sans spec n’a ni titre ni statut : « pas de spec » [FEAT-44 AC-3]', () => {
    const summary = summaryOf({ workItem: { title: null, type: null, status: null, testDrivenPhase: null, slice: null, sliceCount: null, sliceTdd: null } })
    assert.deepEqual(textsOfFirstLine(summary), ['atelier', 'FEAT-35', 'pas de spec', 'feat/FEAT-35-lister'])
  })

  it('sans chantier actif : atelier, aucun chantier actif, la branche, puis la prochaine étape [FEAT-44 AC-4]', () => {
    const summary = summaryOf({ workItem: null, workItemSource: null, branch: 'claude/session', nextStep: 'Aucun chantier actif sur cette branche. Ouvrir un chantier : /atelier:new' })
    const lines = bandLines(summary)
    assert.deepEqual(texts(lines[0]), ['atelier', 'aucun chantier actif', 'claude/session'])
    assert.deepEqual(lines[1], [{ text: 'Aucun chantier actif sur cette branche. Ouvrir un chantier : /atelier:new', tone: 'dim' }])
  })

  it('ne mentionne pas la source du chantier actif, pointeur ou branch: [FEAT-46 AC-20]', () => {
    for (const workItemSource of ['pointer', 'header', 'commits']) {
      const summary = summaryOf({ workItemSource, branch: 'claude/session' })
      assert.equal(firstLine(summary)[1].text, 'FEAT-35 Lister les chantiers', workItemSource)
    }
  })

  it('signale plusieurs chantiers candidats en avertissement, puis la prochaine étape [FEAT-46 AC-20]', () => {
    const nextStep = 'Aucun chantier actif sur cette branche : FEAT-12, FIX-13 la déclarent tous. Choisis celui à poursuivre avec /atelier:use <ID> (par exemple /atelier:use FEAT-12).'
    const lines = bandLines(summaryOf({ workItem: null, workItemSource: null, candidates: ['FEAT-12', 'FIX-13'], branch: 'claude/session', nextStep }))
    assert.deepEqual(lines[0], [
      { text: 'atelier', tone: 'strong' },
      { text: 'plusieurs chantiers candidats', tone: 'warning' },
      { text: 'claude/session', tone: 'normal' },
    ])
    assert.deepEqual(lines[1], [{ text: nextStep, tone: 'dim' }])
    for (const candidates of [[], ['FEAT-12'], undefined]) {
      const line = firstLine(summaryOf({ workItem: null, workItemSource: null, candidates, nextStep: 'x' }))
      assert.deepEqual(texts(line), ['atelier', 'aucun chantier actif', 'feat/FEAT-35-lister'], String(candidates))
    }
  })

  it('ajoute débrayage puis revue obsolète en avertissement, avant la branche [FEAT-44 AC-6]', () => {
    const bypass = { at: '2026-11-29T10:00:00Z', reason: 'urgence' }
    const both = firstLine(summaryOf({ bypass, workItem: { reviewState: 'stale', testDrivenPhase: 'implementing' } }))
    const warnings = both.filter((segment) => segment.tone === 'warning').map((segment) => segment.text)
    assert.deepEqual(warnings, ['débrayage', 'revue obsolète'])
    assert.equal(both.at(-1).text, 'feat/FEAT-35-lister')
    const onlyStale = firstLine(summaryOf({ workItem: { reviewState: 'stale' } }))
    assert.deepEqual(onlyStale.filter((segment) => segment.tone === 'warning').map((segment) => segment.text), ['revue obsolète'])
    const current = firstLine(summaryOf({ workItem: { reviewState: 'current' } }))
    assert.equal(current.filter((segment) => segment.tone === 'warning').length, 0)
  })

  it('signale un débrayage même sans chantier actif [FEAT-44 AC-6]', () => {
    const line = firstLine(summaryOf({ workItem: null, workItemSource: null, bypass: { at: 'x', reason: 'y' }, nextStep: 'Ouvrir un chantier : /atelier:new' }))
    assert.deepEqual(line.filter((segment) => segment.tone === 'warning').map((segment) => segment.text), ['débrayage'])
  })

  it('affiche « aucune branche » sur un HEAD détaché ou sans branche [FEAT-44 AC-7]', () => {
    for (const branch of [null, 'HEAD']) {
      assert.equal(firstLine(summaryOf({ branch })).at(-1).text, 'aucune branche', String(branch))
    }
  })

  it('dit le fork et nomme le branch: de l’arbre courant, sans l’appeler branche officielle, et garde la branche courante [FEAT-119 AC-19]', () => {
    const line = textsOfFirstLine(summaryOf({ branch: 'claude/session', workItemSource: 'pointer', workItem: { fork: { branch: 'feat/FEAT-35-lister' } } }))
    const forks = line.filter((text) => /fork/i.test(text))
    assert.equal(forks.length, 1, line.join(' · '))
    assert.ok(forks[0].includes('feat/FEAT-35-lister'), forks[0])
    assert.doesNotMatch(line.join(' · '), /officiel/i)
    assert.ok(line.includes('claude/session'), line.join(' · '))
  })

  it('ne rend rien pour un dépôt sans atelier, y compris par la CLI [FEAT-44 AC-7]', () => {
    assert.deepEqual(bandLines({ installed: false }), [])
    const directory = temporaryDirectory('atelier-band-')
    git(directory, 'init', '-q', '-b', 'main')
    commit(directory, 'chore: init')
    assert.deepEqual(JSON.parse(atelier(directory, 'status', '--band')).lines, [])
  })
})

describe('supervision segment of the band', () => {
  const supervisionSegments = (workItem) => firstLine(summaryOf({ workItem })).filter((segment) => segment.text.startsWith('supervision'))

  it('donne le niveau après la phase, avant les avertissements et la branche, en ton normal [FEAT-74 AC-5]', () => {
    for (const level of ['full', 'light', 'minimal']) {
      const line = firstLine(summaryOf({ bypass: { at: 'x', reason: 'y' }, workItem: { supervision: level, supervisionProblem: null } }))
      assert.deepEqual(texts(line), ['atelier', 'FEAT-35 Lister les chantiers', 'tranche 2/5', 'tests d’abord', SUPERVISION_LABELS?.[level], 'débrayage', 'feat/FEAT-35-lister'], level)
      assert.equal(line[4].tone, 'normal', level)
    }
  })

  it('dit « supervision invalide » en avertissement quand le niveau manque à cause d’un problème [FEAT-74 AC-2, AC-3]', () => {
    assert.deepEqual(supervisionSegments({ supervision: null, supervisionProblem: 'problème' }), [{ text: SUPERVISION_LABELS?.invalid, tone: 'warning' }])
  })

  it('garde le nom du niveau, en avertissement, quand seule la configuration a un problème [FEAT-74 AC-3]', () => {
    assert.deepEqual(supervisionSegments({ supervision: 'minimal', supervisionProblem: 'problème' }), [{ text: SUPERVISION_LABELS?.minimal, tone: 'warning' }])
  })

  it('n’affiche rien pour un EPIC, même avec un problème de configuration, ni pour un chantier sans spec [FEAT-74 AC-4, AC-5]', () => {
    const epic = { type: 'EPIC', status: 'signed', testDrivenPhase: 'none', slice: null, sliceCount: null, supervision: null }
    assert.deepEqual(supervisionSegments({ ...epic, supervisionProblem: null }), [])
    assert.deepEqual(supervisionSegments({ ...epic, supervisionProblem: 'problème' }), [])
    const withoutSpec = { title: null, type: null, status: null, testDrivenPhase: null, slice: null, sliceCount: null, sliceTdd: null, supervision: null, supervisionProblem: null }
    assert.deepEqual(supervisionSegments(withoutSpec), [])
  })
})

describe('footer of atelier status', () => {
  it('rend un séparateur, la ligne d’état puis la prochaine étape en bloc, chaque ton en Markdown [FEAT-65 AC-1]', () => {
    assert.equal(bandFooter(bandLines(summaryOf())), [
      '\n\n---\n\n',
      '**atelier** · **FEAT-35 Lister les chantiers** · tranche 2/5 · tests d’abord · feat/FEAT-35-lister  \n',
      '*Tests d’abord : écrire les tests : /atelier:write-tests*',
    ].join(''))
  })

  it('met les avertissements en gras, comme les segments forts [FEAT-65 AC-1]', () => {
    const summary = summaryOf({ bypass: { at: 'x', reason: 'y' }, workItem: { reviewState: 'stale', testDrivenPhase: 'implementing' } })
    const footer = bandFooter(bandLines(summary))
    assert.ok(footer.includes('**atelier** · **FEAT-35 Lister les chantiers** · tranche 2/5 · implémentation · **débrayage** · **revue obsolète** · feat/FEAT-35-lister  \n'), footer)
  })

  it('atelier status --band donne les lignes et le pied du chantier de la branche [FEAT-65 AC-1]', () => {
    const { directory } = atSliceTwo()
    const { lines, footer } = JSON.parse(atelier(directory, 'status', '--band'))
    assert.equal(lines.length, 2)
    assert.equal(footer, `\n\n---\n\n**atelier** · **FEAT-20 Essai FEAT-20** · tranche 2/3 · tests d’abord · supervision complète · feat/FEAT-20-x  \n*${lines[1][0].text}*`)
  })

  it('sans chantier actif, reprend « aucun chantier actif » et la prochaine étape [FEAT-65 AC-2]', () => {
    const nextStep = 'Aucun chantier actif sur cette branche. Ouvrir un chantier : /atelier:new'
    const summary = summaryOf({ workItem: null, workItemSource: null, branch: 'claude/session', nextStep })
    assert.equal(bandFooter(bandLines(summary)), `\n\n---\n\n**atelier** · aucun chantier actif · claude/session  \n*${nextStep}*`)
  })

  it('atelier status --band sans chantier actif donne le pied « aucun chantier actif » [FEAT-65 AC-2]', () => {
    const directory = makeRepository('main')
    const { lines, footer } = JSON.parse(atelier(directory, 'status', '--band'))
    assert.deepEqual(texts(lines[0]), ['atelier', 'aucun chantier actif', 'main'])
    assert.equal(footer, `\n\n---\n\n**atelier** · aucun chantier actif · main  \n*${lines[1][0].text}*`)
  })

  it('ne rend aucun pied sans atelier, y compris par la CLI [FEAT-65 AC-3]', () => {
    assert.equal(bandFooter(bandLines({ installed: false })), '')
    const directory = temporaryDirectory('atelier-band-')
    git(directory, 'init', '-q', '-b', 'main')
    commit(directory, 'chore: init')
    assert.deepEqual(JSON.parse(atelier(directory, 'status', '--band')), { lines: [], footer: '' })
  })
})

describe('band of a work item that cannot be read', () => {
  it('dit « illisible » à la place de la tranche et de la phase, quel que soit le statut [FEAT-62 AC-4, AC-13]', () => {
    for (const [key, value] of [['language', 'de'], ['slice', 'chantier']]) {
      for (const status of ['draft', 'signed', 'done']) {
        const unreadable = { file: 'docs/work-items/FEAT-35-lister/spec.md', key, value }
        const summary = summaryOf({ workItem: { status, unreadable, testDrivenPhase: null, slice: null, sliceCount: null, sliceTdd: null }, nextStep: 'corriger la spec' })
        assert.deepEqual(textsOfFirstLine(summary), ['atelier', 'FEAT-35 Lister les chantiers', 'illisible', 'feat/FEAT-35-lister'], `${key}, ${status}`)
      }
    }
  })
})

describe('band of a signed work item and its plan', () => {
  it('atelier status --band dit « à planifier » tant que le plan n’est pas accepté, plan.md écrit ou non, puis la phase de la tranche [FEAT-147 AC-1]', () => {
    const phaseIn = (directory) => texts(JSON.parse(atelier(directory, 'status', '--band')).lines[0]).filter((text) => PHASES.includes(text))
    for (const id of ['FIX-20', 'SPIKE-20']) {
      assert.deepEqual(phaseIn(makeSlicedRepository({ id, tdd: 'no', plan: null, header: planNotAccepted })), ['à planifier'], `${id} sans plan.md`)
      const directory = makeSlicedRepository({ id, tdd: 'no', header: planNotAccepted })
      assert.deepEqual(phaseIn(directory), ['à planifier'], `${id}, plan.md pas encore accepté`)
      setHeader(directory, id, { slice_tdd: 'yes', slice_supervision: 'full' }) // as `atelier check-plan` writes them
      assert.deepEqual(phaseIn(directory), ['tests d’abord'], `${id}, plan accepté`)
    }
  })
})
