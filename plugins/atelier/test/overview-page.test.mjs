import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { renderOverviewPage, TEXTS } from '../lib/overview-page.mjs'
import { embeddedModel, foldedBlocks, modelOf, readyItemOf, rowText, rowsNaming, unfolded, visibleText, workItemOf } from './helpers-overview-page.mjs'
import { sectionTitled, svgsOf } from './helpers-overview-page.mjs'
import { headerText, NOT_FETCHED_WARNING } from './helpers-overview-page.mjs'

// The page of the overview (FEAT-87 slice 2): `renderOverviewPage(model)` renders a given model,
// without a repository; every displayed text comes from `TEXTS`.

const typesPath = fileURLToPath(new URL('../types/overview.d.ts', import.meta.url))

// The string literals of `pattern` (one capture group) in types/overview.d.ts.
function declaredCodes(pattern) {
  const text = readFileSync(typesPath, 'utf8')
  return [...new Set([...text.matchAll(pattern)].map((match) => match[1]))]
}

// The codes of the warnings: the `code: '…'` of the types whose name ends with `Warning` (other
// codes of the model, such as a stale work item whose branch is not found, are not warnings).
function warningCodes() {
  const text = readFileSync(typesPath, 'utf8')
  const declarations = [...text.matchAll(/^export type \w+Warning\b[\s\S]*?(?=^export type |(?![\s\S]))/gm)].map((match) => match[0])
  assert.ok(declarations.length > 0, 'aucun type d’avertissement dans types/overview.d.ts')
  return [...new Set(declarations.flatMap((declaration) => [...declaration.matchAll(/code:\s*'([^']+)'/g)].map((match) => match[1])))]
}

// The codes of the steps (union of `step:` of OverviewWorkItem), of the causes and of the warnings.
function stepCodes() {
  const text = readFileSync(typesPath, 'utf8')
  const union = text.match(/^\s*step:\s*([^\n]+)$/m)
  assert.ok(union, 'union des étapes absente de types/overview.d.ts')
  return [...union[1].matchAll(/'([^']+)'/g)].map((match) => match[1])
}

// A ready section with a ready and a blocked work item: no phrase of an empty section in the page.
const FILLED_READY = {
  ready: [readyItemOf('FEAT-50')],
  blocked: [readyItemOf('FEAT-51', { causes: [{ cause: 'not-found', dependency: 'FEAT-90' }] })],
  wip: { limit: null, count: 0, reached: false },
  warnings: [],
}

// The `<details>` blocks of `html` whose title (`<summary>`) speaks of closed work items.
const closedBlocks = (html) => foldedBlocks(html).filter((block) => /<summary\b[^>]*>[\s\S]*?Clos[\s\S]*?<\/summary>/i.test(block))

// A model with open, closed and awaiting work items (all the columns filled).
const MIXED = modelOf({
  ready: FILLED_READY,
  workItems: [
    workItemOf('FEAT-20', { step: 'build', slice: { current: 2, count: 4 }, branch: 'feat/FEAT-20-x' }),
    workItemOf('FEAT-21', { step: 'tests', location: 'origin/feat/FEAT-21-y', branch: 'feat/FEAT-21-y' }),
    workItemOf('FIX-23', { status: 'done', step: 'done', closed: true }),
    workItemOf('FIX-26', { status: 'done', step: 'done', closed: true, awaitingDelivery: true, location: 'fix/FIX-26-x', branch: 'fix/FIX-26-x' }),
    workItemOf('TEC-27', { status: 'abandoned', step: 'abandoned', closed: true }),
  ],
})

describe('page of the overview: work items', () => {
  it('chaque chantier avec son statut, le libellé de son étape, sa tranche, sa branche et son emplacement (« ici » dans l’arbre courant) [FEAT-87 AC-5]', () => {
    const html = renderOverviewPage(MIXED)
    const feat20 = rowText(html, 'FEAT-20')
    for (const expected of ['signed', TEXTS.steps.build, '2/4', 'feat/FEAT-20-x', 'ici', 'Titre de FEAT-20']) {
      assert.ok(feat20.includes(expected), `« ${expected} » absent de la ligne de FEAT-20 : ${feat20}`)
    }
    const feat21 = rowText(html, 'FEAT-21')
    for (const expected of [TEXTS.steps.tests, 'feat/FEAT-21-y', 'origin/feat/FEAT-21-y']) {
      assert.ok(feat21.includes(expected), `« ${expected} » absent de la ligne de FEAT-21 : ${feat21}`)
    }
    assert.ok(!/\bici\b/.test(feat21), `FEAT-21 n’est pas dans l’arbre courant : ${feat21}`)
    assert.ok(rowText(html, 'FIX-26').includes('fix/FIX-26-x'))
  })

  it('un texte de TEXTS par code d’étape, de cause et d’avertissement du contrat, et chaque étape affichée par son libellé [FEAT-87 AC-5]', () => {
    const steps = stepCodes()
    assert.ok(steps.length >= 11, `codes d’étape lus : ${steps.join(', ')}`)
    for (const step of steps) {
      assert.equal(typeof TEXTS.steps[step], 'string', `pas de libellé pour l’étape ${step}`)
      assert.notEqual(TEXTS.steps[step].trim(), '', step)
      const closed = ['done', 'abandoned'].includes(step)
      const html = renderOverviewPage(modelOf({ workItems: [workItemOf('FEAT-9', { step, closed })] }))
      assert.ok(rowText(html, 'FEAT-9').includes(TEXTS.steps[step]), `libellé de ${step} absent de la ligne`)
    }
    for (const cause of declaredCodes(/cause:\s*'([^']+)'/g)) {
      assert.ok(['string', 'function'].includes(typeof TEXTS.causes[cause]), `pas de texte pour la cause ${cause}`)
    }
    for (const code of warningCodes()) {
      assert.ok(['string', 'function'].includes(typeof TEXTS.warnings[code]), `pas de texte pour l’avertissement ${code}`)
    }
  })

  it('les chantiers pas clos dans le tableau « Ouverts » visible, les clos dans un bloc replié dont le titre donne leur nombre et celui des clos en attente de livraison [FEAT-87 AC-5]', () => {
    const html = renderOverviewPage(MIXED)
    const blocks = closedBlocks(html)
    assert.equal(blocks.length, 1, 'un seul bloc replié des clos')
    const [block] = blocks
    assert.ok(!/<details\b[^>]*\bopen\b/i.test(block), 'le bloc des clos est replié par défaut')
    const summary = block.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)
    assert.ok(summary, 'bloc des clos sans titre (<summary>)')
    const title = visibleText(summary[1])
    assert.match(title, /Clos\b/)
    assert.match(title, /\b3\b/, `nombre de clos absent du titre : ${title}`)
    assert.match(title, /\b1 en attente de livraison\b/, `nombre de clos en attente de livraison absent du titre : ${title}`)
    for (const id of ['FIX-23', 'FIX-26', 'TEC-27']) {
      assert.equal(rowsNaming(block, id).length, 1, `${id} absent du bloc des clos`)
      assert.equal(rowsNaming(unfolded(html), id).length, 0, `${id} visible hors du bloc des clos`)
    }
    const open = unfolded(html)
    assert.ok(visibleText(open).includes('Ouverts'), 'tableau des chantiers pas clos non intitulé « Ouverts »')
    for (const id of ['FEAT-20', 'FEAT-21']) {
      assert.equal(rowsNaming(open, id).length, 1, `${id} absent du tableau visible`)
      assert.equal(rowsNaming(block, id).length, 0, `${id} dans le bloc des clos`)
    }
  })

  it('la mention « Clos (en attente de livraison) » pour le seul chantier en attente de livraison [FEAT-87 AC-5]', () => {
    const html = renderOverviewPage(MIXED)
    assert.ok(rowText(html, 'FIX-26').includes('Clos (en attente de livraison)'))
    for (const id of ['FIX-23', 'TEC-27', 'FEAT-20']) {
      assert.ok(!rowText(html, id).includes('en attente de livraison'), id)
    }
  })

  it('sans chantier clos, pas de bloc des clos ; sans chantier pas clos, « Aucun chantier ouvert » à la place du tableau ; sans chantier, « Aucun chantier » à la place de la section [FEAT-87 AC-5]', () => {
    const openOnly = renderOverviewPage(modelOf({ ready: FILLED_READY, workItems: [workItemOf('FEAT-20')] }))
    assert.equal(closedBlocks(openOnly).length, 0)
    assert.ok(!visibleText(openOnly).includes('Aucun chantier'))

    const closedOnly = renderOverviewPage(modelOf({ ready: FILLED_READY, workItems: [workItemOf('FIX-23', { status: 'done', step: 'done', closed: true })] }))
    assert.ok(visibleText(closedOnly).includes('Aucun chantier ouvert'))
    assert.ok(!visibleText(unfolded(closedOnly)).includes('Ouverts'), 'tableau « Ouverts » montré sans chantier pas clos')
    assert.equal(closedBlocks(closedOnly).length, 1)

    const empty = renderOverviewPage(modelOf({ ready: FILLED_READY }))
    const text = visibleText(empty)
    assert.ok(text.includes('Aucun chantier'))
    assert.ok(!text.includes('Aucun chantier ouvert'), 'la section entière est remplacée, pas seulement le tableau')
    assert.ok(!text.includes('Ouverts'))
    assert.equal(closedBlocks(empty).length, 0)
  })

  it('libellé générique « en attente de ses enfants » pour un EPIC à l’étape epic-children, « (absente du plan) » pour une tranche au-delà du plan [FEAT-87 AC-5]', () => {
    const html = renderOverviewPage(modelOf({
      workItems: [
        workItemOf('EPIC-1', { step: 'epic-children' }),
        workItemOf('FEAT-24', { step: 'build', slice: { current: 5, count: 4 } }),
        workItemOf('FEAT-20', { step: 'build', slice: { current: 2, count: 4 } }),
      ],
    }))
    assert.ok(rowText(html, 'EPIC-1').includes('en attente de ses enfants'))
    assert.ok(rowText(html, 'FEAT-24').includes('5/4 (absente du plan)'))
    assert.ok(!rowText(html, 'FEAT-20').includes('absente du plan'))
  })
})

// Visible text of the page of `model`, rendered with the given ready section.
const readyText = (ready) => visibleText(renderOverviewPage(modelOf({ ready: { ready: [], blocked: [], wip: { limit: null, count: 0, reached: false }, warnings: [], ...ready } })))

describe('page of the overview: ready and blocked', () => {
  it('les prêts, les bloqués et chaque cause en phrase, sans code de cause ni de raison [FEAT-87 AC-5]', () => {
    const text = readyText({
      ready: [readyItemOf('FEAT-50')],
      blocked: [readyItemOf('FEAT-51', {
        causes: [
          { cause: 'not-found', dependency: 'FEAT-90' },
          { cause: 'abandoned', dependency: 'FEAT-91', status: 'abandoned' },
          { cause: 'not-done', dependency: 'FEAT-92', status: 'signed' },
          { cause: 'not-in-base', dependency: 'FEAT-93', status: 'done', branches: ['feat/FEAT-93-z'], uncommitted: true },
          { cause: 'base-unavailable', branch: 'epic/EPIC-7-w', reason: 'missing' },
          { cause: 'base-unavailable', branch: 'epic/EPIC-8-v', reason: 'diverged' },
        ],
      })],
    })
    for (const expected of ['FEAT-50', 'FEAT-51', 'FEAT-90', 'FEAT-91', 'FEAT-92', 'FEAT-93', 'feat/FEAT-93-z', 'epic/EPIC-7-w', 'epic/EPIC-8-v']) {
      assert.ok(text.includes(expected), `« ${expected} » absent de la section des prêts et bloqués`)
    }
    for (const code of ['not-found', 'not-done', 'not-in-base', 'base-unavailable', 'missing', 'diverged', 'uncommitted']) {
      assert.ok(!text.includes(code), `code « ${code} » affiché au lieu d’une phrase`)
    }
  })

  it('les travaux en cours, et la limite seulement quand elle existe [FEAT-87 AC-5]', () => {
    const withLimit = readyText({ wip: { limit: 3, count: 2, reached: false } })
    assert.match(withLimit, /travaux en cours/i)
    assert.match(withLimit, /\b2\b/)
    assert.match(withLimit, /\b3\b/)
    assert.match(withLimit, /limite/i)
    const withoutLimit = readyText({ wip: { limit: null, count: 4, reached: false } })
    assert.match(withoutLimit, /travaux en cours/i)
    assert.match(withoutLimit, /\b4\b/)
    assert.doesNotMatch(withoutLimit, /limite/i)
  })

  it('chaque avertissement en phrase, avec ses valeurs, sans son code [FEAT-87 AC-5]', () => {
    const warnings = [
      { code: 'no-reference-branch' },
      { code: 'base-fallback', id: 'FEAT-60', reason: 'parent-not-found', parent: 'EPIC-61' },
      { code: 'base-fallback', id: 'FEAT-62', reason: 'parent-cycle', parent: 'EPIC-63' },
      { code: 'base-fallback', id: 'FEAT-64', reason: 'epic-directory-not-found', parent: 'EPIC-65' },
      { code: 'invalid-wip-limit', value: 'trois' },
      { code: 'invalid-epic-priority', value: 42 },
      { code: 'unknown-epic', id: 'EPIC-77' },
    ]
    const text = readyText({ warnings })
    for (const expected of ['FEAT-60', 'EPIC-61', 'FEAT-62', 'EPIC-63', 'FEAT-64', 'EPIC-65', 'trois', '42', 'EPIC-77']) {
      assert.ok(text.includes(expected), `« ${expected} » absent des avertissements`)
    }
    for (const code of ['no-reference-branch', 'base-fallback', 'parent-not-found', 'parent-cycle', 'epic-directory-not-found', 'invalid-wip-limit', 'invalid-epic-priority', 'unknown-epic']) {
      assert.ok(!text.includes(code), `code « ${code} » affiché au lieu d’une phrase`)
    }
    const alone = readyText({ warnings: [{ code: 'no-reference-branch' }] })
    assert.notEqual(alone, readyText({}), 'absence de branche de référence non dite')
  })
})

describe('page of the overview: header, unavailable sections, embedded model', () => {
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

  it('une section non disponible remplacée par « non disponible » et sa raison, sans son contenu [FEAT-87 AC-5]', () => {
    const html = renderOverviewPage(modelOf({
      workItems: [workItemOf('FEAT-20')],
      ready: { ready: [readyItemOf('FEAT-50')], blocked: [], wip: { limit: 3, count: 1, reached: false }, warnings: [] },
      unavailable: [{ section: 'ready', reason: 'refs-unreadable' }],
    }))
    const text = visibleText(html)
    assert.match(text, /non disponible/)
    assert.ok(text.includes('refs-unreadable'), 'raison absente (sans texte connu pour elle, écrite telle quelle)')
    assert.ok(!text.includes('FEAT-50'), 'contenu de la section non disponible montré')
    assert.ok(text.includes('FEAT-20'), 'les autres sections restent montrées')
    const available = visibleText(renderOverviewPage(modelOf({ workItems: [workItemOf('FEAT-20')] })))
    assert.doesNotMatch(available, /non disponible/)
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

describe('page of the overview: phrases of the ready section and unavailable sections', () => {
  it('sans prêt ni bloqué : « Aucun chantier jugé » sans branche de référence, « Aucun chantier non commencé » sinon, jamais les deux [FEAT-87 AC-5]', () => {
    const unjudged = readyText({ warnings: [{ code: 'no-reference-branch' }] })
    assert.ok(unjudged.includes('Aucun chantier jugé'), unjudged)
    assert.ok(!unjudged.includes('Aucun chantier non commencé'), unjudged)
    const judged = readyText({})
    assert.ok(judged.includes('Aucun chantier non commencé'), judged)
    assert.ok(!judged.includes('Aucun chantier jugé'), judged)
  })

  it('« limite atteinte » seulement quand la limite des travaux en cours est atteinte [FEAT-87 AC-5]', () => {
    assert.match(readyText({ wip: { limit: 2, count: 2, reached: true } }), /limite atteinte/i)
    assert.doesNotMatch(readyText({ wip: { limit: 3, count: 2, reached: false } }), /limite atteinte/i)
  })

  it('la section des chantiers non disponible : son titre suivi de « non disponible » et de sa raison, sans ses lignes [FEAT-87 AC-5]', () => {
    const html = renderOverviewPage(modelOf({ ready: FILLED_READY, workItems: [workItemOf('FEAT-20')], unavailable: [{ section: 'workItems', reason: 'index-unreadable' }] }))
    const section = sectionTitled(html, TEXTS.sections.workItems)
    assert.match(visibleText(section), /non disponible/)
    assert.ok(visibleText(section).includes('index-unreadable'))
    assert.equal(rowsNaming(html, 'FEAT-20').length, 0, 'ligne d’un chantier d’une section non disponible')
    assert.ok(visibleText(html).includes('FEAT-50'), 'les autres sections restent montrées')
  })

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
    const html = renderOverviewPage(modelOf({ ready: FILLED_READY, workItems: [workItemOf('FEAT-20')], unavailable: [{ section: 'deliveries', reason: 'refs-unreadable' }] }))
    const text = visibleText(html)
    const mention = text.indexOf('deliveries')
    assert.ok(mention >= 0, 'section inconnue non listée')
    assert.ok(text.indexOf('refs-unreadable', mention) >= 0, 'raison absente')
    assert.ok(mention > text.indexOf('FEAT-51'), 'section inconnue listée avant la fin des sections')
  })
})

describe('ordre des sections de la page', () => {
  it('les sections dans l’ordre de la spec : chantiers, puis prêts et bloqués, puis relations [FEAT-87 AC-5, AC-6]', () => {
    const html = renderOverviewPage(modelOf({
      ready: FILLED_READY,
      workItems: [workItemOf('FEAT-20', { dependsOn: ['FEAT-21'] }), workItemOf('FEAT-21')],
      relations: [{ source: 'FEAT-20', relation: 'depends-on', target: 'FEAT-21', targetKnown: true }],
    }))
    const headings = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((match) => visibleText(match[1]))
    const expected = [TEXTS.sections.workItems, TEXTS.sections.ready, TEXTS.sections.relations]
    assert.deepEqual(headings.filter((heading) => expected.includes(heading)), expected)
  })
})

describe('valeur d’un avertissement de la section des prêts', () => {
  it('une valeur de réglage écrite comme la CLI : chaîne entre guillemets, nombre et liste en JSON (wipLimit "14") [FEAT-89 AC-12]', () => {
    const warningsText = (warnings) => visibleText(sectionTitled(renderOverviewPage(modelOf({ ready: { ...FILLED_READY, warnings } })), TEXTS.sections.ready))
    const text = warningsText([
      { code: 'invalid-wip-limit', value: '14' },
      { code: 'invalid-epic-priority', value: 'EPIC-1' },
    ])
    assert.ok(text.includes('wipLimit "14" ignoré'), text)
    assert.ok(text.includes('epicPriority "EPIC-1" ignoré'), text)
    const others = warningsText([{ code: 'invalid-wip-limit', value: 0 }, { code: 'invalid-epic-priority', value: ['EPIC-1', 2] }])
    assert.ok(others.includes('wipLimit 0 ignoré'), others)
    assert.ok(others.includes('epicPriority ["EPIC-1",2] ignoré'), others)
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
