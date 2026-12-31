import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderOverviewPage, TEXTS } from '../lib/overview-page.mjs'
import { embeddedModel, modelOf, visibleText, workItemOf } from './helpers-overview-page.mjs'
import { sectionTitled, svgsOf } from './helpers-overview-page.mjs'
import { headerText, NOT_FETCHED_WARNING } from './helpers-overview-page.mjs'

// The page of the overview (FEAT-87 slice 2): `renderOverviewPage(model)` renders a given model,
// without a repository; every displayed text comes from `TEXTS`. The section of the work items is
// tested in overview-page-work-items.test.mjs.

// A model with open, closed and awaiting work items (all the columns filled).
const MIXED = modelOf({
  workItems: [
    workItemOf('FEAT-20', { step: 'build', slice: { current: 2, count: 4 }, branch: 'feat/FEAT-20-x' }),
    workItemOf('FEAT-21', { step: 'tests', location: 'origin/feat/FEAT-21-y', branch: 'feat/FEAT-21-y' }),
    workItemOf('FIX-23', { status: 'done', step: 'done', closed: true }),
    workItemOf('FIX-26', { status: 'done', step: 'done', closed: true, awaitingDelivery: true, location: 'fix/FIX-26-x', branch: 'fix/FIX-26-x' }),
    workItemOf('TEC-27', { status: 'abandoned', step: 'abandoned', closed: true }),
  ],
})

describe('page of the overview: header, embedded model', () => {
  it('date de génération en UTC, dite UTC, quel que soit le fuseau de la machine [FEAT-87 AC-5]', () => {
    const previous = process.env.TZ
    try {
      for (const zone of ['Pacific/Kiritimati', 'America/Los_Angeles']) {
        process.env.TZ = zone
        const text = visibleText(renderOverviewPage(modelOf({ generatedAt: '2026-12-08T23:30:00.000Z' })))
        assert.ok(text.includes('2026-12-08 23:30 UTC'), `date UTC absente (fuseau ${zone}) : ${text.slice(0, 300)}`)
        assert.ok(!text.includes('2026-12-09'), `date du fuseau ${zone} affichée`)
      }
    } finally {
      if (previous === undefined) {
        delete process.env.TZ
      } else {
        process.env.TZ = previous
      }
    }
  })

  it('branche de référence ou son absence, mode projet ou compagnon, sans « null » ni « undefined » affiché [FEAT-87 AC-5]', () => {
    const project = visibleText(renderOverviewPage(modelOf({ workItems: [workItemOf('FEAT-20')] })))
    assert.ok(project.includes('origin/main'))
    assert.match(project, /\bprojet\b/i)
    const companion = visibleText(renderOverviewPage(modelOf({ mode: 'companion', referenceBranch: 'main', workItems: [workItemOf('FEAT-20')] })))
    assert.match(companion, /\bcompagnon\b/i)
    const none = visibleText(renderOverviewPage(modelOf({ referenceBranch: null, workItems: [workItemOf('FEAT-20')] })))
    assert.ok(!none.includes('origin/main'))
    assert.notEqual(none, project, 'absence de branche de référence non dite')
    for (const text of [project, companion, none]) {
      assert.doesNotMatch(text, /\b(null|undefined|NaN)\b|\[object Object\]/)
    }
  })

  it('au plus un script exécutable (celui de la page), sans ressource externe, modèle embarqué relu à l’identique par JSON.parse [FEAT-87 AC-5]', () => {
    const html = renderOverviewPage(MIXED)
    assert.match(html, /^<!DOCTYPE html>/i)
    const executable = (html.match(/<script\b[^>]*>/gi) ?? []).filter((tag) => !/\btype=["']?application\/json["']?/.test(tag))
    assert.ok(executable.length <= 1, `plus d’un script exécutable : ${executable.join(' ')}`)
    assert.doesNotMatch(html, /\bsrc\s*=/i, 'ressource chargée par src')
    for (const href of html.match(/\bhref\s*=\s*["']?[^"'\s>]*/gi) ?? []) {
      assert.match(href, /href\s*=\s*["']?#/i, `lien vers une ressource externe : ${href}`)
    }
    assert.doesNotMatch(html, /<link\b|@import|url\(/i, 'ressource externe dans les styles')
    assert.deepEqual(JSON.parse(embeddedModel(html)), MIXED)
  })
})

describe('page of the overview: unavailable sections', () => {
  it('la section des relations non disponible : son titre suivi de « non disponible », sans liste ni SVG [FEAT-87 AC-6]', () => {
    const html = renderOverviewPage(modelOf({
      workItems: [workItemOf('FEAT-20', { dependsOn: ['FEAT-21'] }), workItemOf('FEAT-21')],
      relations: [{ source: 'FEAT-20', relation: 'depends-on', target: 'FEAT-21', targetKnown: true }],
      unavailable: [{ section: 'relations', reason: 'refs-unreadable' }],
    }))
    const section = sectionTitled(html, TEXTS.sections.relations)
    assert.match(visibleText(section), /non disponible/)
    assert.equal(svgsOf(html).length, 0)
    assert.doesNotMatch(section, /<li\b/i)
  })

  it('une section inconnue de la page, déclarée non disponible, listée après les sections avec sa raison [FEAT-87 AC-5]', () => {
    const html = renderOverviewPage(modelOf({ workItems: [workItemOf('FEAT-20')], unavailable: [{ section: 'deliveries', reason: 'refs-unreadable' }] }))
    const text = visibleText(html)
    const mention = text.indexOf('deliveries')
    assert.ok(mention >= 0, 'section inconnue non listée')
    assert.ok(text.indexOf('refs-unreadable', mention) >= 0, 'raison absente')
    const lastSection = text.lastIndexOf(TEXTS.sections.relations)
    assert.ok(lastSection >= 0 && mention > lastSection, 'section inconnue listée avant la fin des sections')
  })
})

describe('ordre des sections de la page', () => {
  it('les sections dans l’ordre de la spec : chantiers, puis relations [FEAT-87 AC-5, AC-6]', () => {
    const html = renderOverviewPage(modelOf({
      workItems: [workItemOf('FEAT-20', { dependsOn: ['FEAT-21'] }), workItemOf('FEAT-21')],
      relations: [{ source: 'FEAT-20', relation: 'depends-on', target: 'FEAT-21', targetKnown: true }],
    }))
    const headings = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((match) => visibleText(match[1]))
    const expected = [TEXTS.sections.workItems, TEXTS.sections.relations]
    assert.deepEqual(headings.filter((heading) => expected.includes(heading)), expected)
  })
})

describe('en-tête de la page : récupération du remote', () => {
  it('récupération en échec, hors délai ou sans remote choisi : le même avertissement, en projet comme en compagnon [FIX-142 AC-2]', () => {
    for (const mode of ['project', 'companion']) {
      for (const outcome of ['failed', 'timeout', 'remote-unchosen']) {
        assert.match(headerText(renderOverviewPage(modelOf({ mode, fetch: { outcome } }))), NOT_FETCHED_WARNING, `${mode}, ${outcome}`)
      }
    }
  })

  it('remote récupéré ou dépôt sans remote : aucun avertissement [FIX-142 AC-4]', () => {
    for (const outcome of ['done', 'no-remote']) {
      assert.doesNotMatch(headerText(renderOverviewPage(modelOf({ fetch: { outcome } }))), /récupéré|incomplète/, outcome)
    }
  })
})
