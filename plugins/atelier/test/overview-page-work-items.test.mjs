import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { renderOverviewPage, TEXTS } from '../lib/overview-page.mjs'
import { modelOf, readyItemOf, rowsNaming, sectionTitled, visibleText, workItemCell, workItemOf, workItemsTable } from './helpers-overview-page.mjs'

// The section « Chantiers » of the page of the overview: the single table of the work items and, above
// it, the work in progress and the warnings; rendered from a given model, without a repository.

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

// The codes of the union of the key `key` of OverviewWorkItem (`step` or `state`).
function workItemCodes(key) {
  const declaration = readFileSync(typesPath, 'utf8').match(/^export type OverviewWorkItem = \{[\s\S]*?^\}/m)[0]
  const union = declaration.match(new RegExp(`^\\s*${key}:\\s*([^\\n]+)$`, 'm'))
  assert.ok(union, `union de ${key} absente de OverviewWorkItem`)
  return [...union[1].matchAll(/'([^']+)'/g)].map((match) => match[1])
}

const STATE_LABELS = {
  draft: 'Brouillon',
  ready: 'Prêt',
  blocked: 'Bloqué',
  signed: 'Signé',
  'in-progress': 'En cours',
  done: 'Clos',
  delivered: 'Livré',
  abandoned: 'Abandonné',
}

const CAUSE = { cause: 'not-found', dependency: 'FEAT-900' }
const UNREADABLE = { file: 'docs/work-items/FEAT-30-x/spec.md', key: 'slice', value: 'chantier' }

// The other keys of a work item in each state.
const FIELDS_OF_STATE = {
  draft: { status: 'draft', step: 'draft' },
  ready: { step: 'plan' },
  blocked: { step: 'plan', causes: [CAUSE] },
  signed: { step: 'plan' },
  'in-progress': { step: 'build' },
  done: { status: 'done', step: 'done', closed: true },
  delivered: { status: 'done', step: 'done', closed: true },
  abandoned: { status: 'abandoned', step: 'abandoned', closed: true },
}

const inState = (state, id, fields = {}) => workItemOf(id, { state, ...FIELDS_OF_STATE[state], ...fields })

// A ready section of the model; `fields` replaces the empty defaults.
const readySectionOf = (fields = {}) => ({ ready: [], blocked: [], drafts: [], wip: { limit: null, count: 0, reached: false }, warnings: [], ...fields })

const pageOf = (workItems, fields = {}) => renderOverviewPage(modelOf({ workItems, ...fields }))
const idsShown = (html) => workItemsTable(html).rows.map((row) => row.id)

// A model with open, closed and awaiting work items.
const MIXED = [
  workItemOf('FEAT-20', { step: 'build', slice: { current: 2, count: 4 }, branch: 'feat/FEAT-20-x' }),
  workItemOf('FEAT-21', { step: 'tests', location: 'origin/feat/FEAT-21-y', branch: 'feat/FEAT-21-y' }),
  inState('delivered', 'FIX-23'),
  inState('done', 'FIX-26', { awaitingDelivery: true, location: 'fix/FIX-26-x', branch: 'fix/FIX-26-x' }),
  inState('abandoned', 'TEC-27'),
]

describe('page of the overview: table of the work items', () => {
  // By group, in the default order; the ready, blocked and draft ones in the order of the ready section.
  const ORDERED = {
    'in-progress': ['FEAT-9', 'TEC-10', 'FEAT-86', 'FEAT-100'],
    ready: ['FEAT-70', 'FEAT-5', 'FEAT-12'],
    blocked: ['FIX-40', 'FEAT-8'],
    signed: ['FEAT-14', 'FEAT-112'],
    draft: ['TEC-30', 'FEAT-7', 'FEAT-113'],
  }
  const OPEN_EPICS = [inState('draft', 'EPIC-3'), inState('in-progress', 'EPIC-20', { step: 'epic-children' }), inState('ready', 'EPIC-101')]
  const CLOSED = { done: ['EPIC-61', 'FEAT-111'], delivered: ['FEAT-45', 'EPIC-50', 'FIX-110'], abandoned: ['FEAT-1', 'EPIC-33'] }

  const itemsOf = (groups) => Object.entries(groups).flatMap(([state, ids]) => ids.map((id) => inState(state, id)))
  const inDefaultOrder = [...itemsOf(ORDERED), ...OPEN_EPICS, ...itemsOf(CLOSED)]
  const inTextOrder = [...inDefaultOrder].sort((a, b) => (a.id < b.id ? -1 : 1))
  const ready = readySectionOf({
    ready: ORDERED.ready.map((id) => readyItemOf(id)),
    blocked: ORDERED.blocked.map((id) => readyItemOf(id, { causes: [CAUSE] })),
    drafts: ORDERED.draft.map((id) => readyItemOf(id, { causes: [] })),
  })

  it('un seul tableau, une ligne par chantier, dans l’ordre par défaut : en cours, prêts, bloqués, signés, brouillons, EPIC pas clos, clos, livrés, abandonnés ; par priorité pour les prêts, bloqués et brouillons, par numéro sinon [FEAT-143 AC-4]', () => {
    const html = pageOf(inTextOrder, { ready })

    assert.deepEqual(idsShown(html), inDefaultOrder.map((item) => item.id))
  })

  it('les colonnes Identifiant, Titre, EPIC, Lot, État, Historique, Avancement, Causes et Branche, remplies par le modèle ; EPIC, lot et causes vides quand il n’en donne pas [FEAT-143 AC-4]', () => {
    const child = inState('blocked', 'FEAT-20', { title: 'Un enfant', parent: ['EPIC-1'], lot: 10, branch: 'feat/FEAT-20-x' })
    const html = pageOf([child, workItemOf('FEAT-21')])
    const { columns, rows } = workItemsTable(html)

    assert.deepEqual(columns, ['Identifiant', 'Titre', 'EPIC', 'Lot', 'État', 'Historique', 'Avancement', 'Causes', 'Branche'])
    const [alone, withParent] = rows
    assert.deepEqual(withParent.cells, {
      Identifiant: 'FEAT-20',
      Titre: 'Un enfant',
      EPIC: 'EPIC-1',
      Lot: '10',
      État: 'Bloqué',
      Avancement: '',
      Causes: TEXTS.causes['not-found'](CAUSE),
      Branche: 'feat/FEAT-20-x',
      Historique: '',
    })
    assert.deepEqual([alone.cells.EPIC, alone.cells.Lot, alone.cells.Causes], ['', '', ''])
  })

  it('l’état fait foi, jamais le statut : un chantier livré que la version montrée dit encore signé est « Livré », rangé avec les livrés, sans avancement [FEAT-143 AC-4]', () => {
    const shownSigned = workItemOf('FEAT-45', { state: 'delivered', status: 'signed', closed: false, step: 'build', slice: { current: 2, count: 5 } })
    const html = pageOf([inState('delivered', 'FEAT-2'), inState('draft', 'FEAT-95'), shownSigned, inState('delivered', 'FEAT-90')])

    assert.deepEqual(idsShown(html), ['FEAT-95', 'FEAT-2', 'FEAT-45', 'FEAT-90'])
    assert.equal(workItemCell(html, 'FEAT-45', 'État'), 'Livré')
    assert.equal(workItemCell(html, 'FEAT-45', 'Avancement'), '')
    assert.ok(workItemsTable(html).rows[2].classes.includes('state-delivered'))
  })

  it('un brouillon, un FEAT et un EPIC signés, chacun avec une dépendance pas livrée : « Brouillon », « Bloqué » et « Bloqué », tous trois avec leurs causes [FEAT-143 AC-5]', () => {
    const causeOf = (dependency) => ({ cause: 'not-done', dependency, status: 'signed' })
    const waitingFor = (dependency) => ({ causes: [causeOf(dependency)] })
    const html = pageOf([
      inState('draft', 'FEAT-1', waitingFor('FEAT-91')),
      inState('blocked', 'FEAT-2', waitingFor('FEAT-92')),
      inState('blocked', 'EPIC-3', { step: 'epic-children', ...waitingFor('FEAT-93') }),
    ])

    for (const [id, state, dependency] of [['FEAT-1', 'Brouillon', 'FEAT-91'], ['FEAT-2', 'Bloqué', 'FEAT-92'], ['EPIC-3', 'Bloqué', 'FEAT-93']]) {
      assert.equal(workItemCell(html, id, 'État'), state, id)
      assert.equal(workItemCell(html, id, 'Causes'), TEXTS.causes['not-done'](causeOf(dependency)), id)
    }
  })

  it('l’avancement donne l’étape et la tranche des seuls chantiers en cours, et la mention d’un chantier illisible quel que soit son état [FEAT-143 AC-5]', () => {
    const notInProgress = Object.keys(STATE_LABELS)
      .filter((state) => state !== 'in-progress')
      .map((state, position) => inState(state, `FEAT-${position + 30}`))
    const unreadable = ['draft', 'signed', 'in-progress', 'delivered']
      .map((state, position) => inState(state, `TEC-${position + 50}`, { step: 'unreadable', unreadable: UNREADABLE }))
    const html = pageOf([
      workItemOf('FEAT-20', { step: 'build', slice: { current: 2, count: 5 } }),
      workItemOf('EPIC-21', { step: 'epic-children' }),
      inState('blocked', 'EPIC-22', { step: 'epic-children' }),
      ...notInProgress,
      ...unreadable,
    ])
    const progressOf = (id) => workItemCell(html, id, 'Avancement')

    assert.ok(progressOf('FEAT-20').includes(TEXTS.steps.build), progressOf('FEAT-20'))
    assert.match(progressOf('FEAT-20'), /\b2\/5\b/)
    assert.equal(progressOf('EPIC-21'), TEXTS.steps['epic-children'])
    assert.equal(progressOf('EPIC-22'), '')
    for (const { id, state } of notInProgress) {
      assert.equal(progressOf(id), '', state)
    }

    for (const { id, state } of unreadable) {
      assert.match(progressOf(id), /illisible \(slice : .*\bchantier\b/, state)
      assert.equal(workItemCell(html, id, 'État'), STATE_LABELS[state])
    }
  })

  it('chaque état du contrat écrit en toutes lettres sur sa ligne, qui porte la classe state-<code> et elle seule, avec une règle de style qui donne une couleur pour chacune [FEAT-143 AC-6]', () => {
    const states = workItemCodes('state')
    assert.deepEqual([...states].sort(), Object.keys(STATE_LABELS).sort())
    const html = pageOf(states.map((state, position) => inState(state, `FEAT-${position + 1}`)))
    const style = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((match) => match[1]).join('\n')
    const { rows } = workItemsTable(html)

    // A background or text color, given directly or through a CSS variable; no shade is imposed.
    const color = '(?<![\\w-])(?:background(?:-color)?|color|--[\\w-]+)\\s*:\\s*[^\\s;{}]'
    states.forEach((state, position) => {
      const id = `FEAT-${position + 1}`
      assert.equal(workItemCell(html, id, 'État'), STATE_LABELS[state], state)

      const stateClasses = rows.find((row) => row.id === id).classes.filter((name) => name.startsWith('state-'))
      assert.deepEqual(stateClasses, [`state-${state}`])
      assert.match(style, new RegExp(`\\.state-${state}(?![\\w-])[^{}]*\\{[^{}]*${color}`), `pas de couleur (fond ou texte) dans la règle de style de l’état ${state}`)
    })
  })

  it('chaque chantier avec son titre, son état, le libellé de son étape, sa tranche et sa branche, suivie de son emplacement hors de l’arbre courant [FEAT-87 AC-5]', () => {
    const html = pageOf(MIXED)
    const cell = (id, column) => workItemCell(html, id, column)

    assert.equal(cell('FEAT-20', 'Titre'), 'Titre de FEAT-20')
    assert.equal(cell('FEAT-20', 'État'), 'En cours')
    assert.ok(cell('FEAT-20', 'Avancement').includes(TEXTS.steps.build), cell('FEAT-20', 'Avancement'))
    assert.ok(cell('FEAT-20', 'Avancement').includes('2/4'), cell('FEAT-20', 'Avancement'))
    assert.equal(cell('FEAT-20', 'Branche'), 'feat/FEAT-20-x', 'emplacement montré dans l’arbre courant')

    assert.ok(cell('FEAT-21', 'Avancement').includes(TEXTS.steps.tests), cell('FEAT-21', 'Avancement'))
    assert.match(cell('FEAT-21', 'Branche'), /^feat\/FEAT-21-y\b.*\borigin\/feat\/FEAT-21-y\b/)
    assert.ok(cell('FIX-26', 'Branche').includes('fix/FIX-26-x'))
  })

  it('un texte de TEXTS par code d’étape, de cause et d’avertissement du contrat, et chaque étape d’un chantier en cours affichée par son libellé [FEAT-87 AC-5]', () => {
    const steps = workItemCodes('step')
    assert.ok(steps.length >= 11, `codes d’étape lus : ${steps.join(', ')}`)
    const neverInProgress = ['draft', 'plan', 'done', 'abandoned']
    for (const step of steps) {
      assert.equal(typeof TEXTS.steps[step], 'string', `pas de libellé pour l’étape ${step}`)
      assert.notEqual(TEXTS.steps[step].trim(), '', step)
      if (neverInProgress.includes(step)) {
        continue
      }
      const html = pageOf([workItemOf('FEAT-9', { step, ...(step === 'unreadable' && { unreadable: UNREADABLE }) })])
      assert.ok(workItemCell(html, 'FEAT-9', 'Avancement').includes(TEXTS.steps[step]), `libellé de ${step} absent de la ligne`)
    }
    for (const cause of declaredCodes(/cause:\s*'([^']+)'/g)) {
      assert.ok(['string', 'function'].includes(typeof TEXTS.causes[cause]), `pas de texte pour la cause ${cause}`)
    }
    for (const code of warningCodes()) {
      assert.ok(['string', 'function'].includes(typeof TEXTS.warnings[code]), `pas de texte pour l’avertissement ${code}`)
    }
  })

  it('les chantiers clos dans le même tableau que les autres, après eux [FEAT-87 AC-5]', () => {
    const ids = idsShown(pageOf([...MIXED].reverse()))

    assert.deepEqual(ids.slice(0, 2), ['FEAT-20', 'FEAT-21'])
    assert.deepEqual(ids.slice(2).sort(), ['FIX-23', 'FIX-26', 'TEC-27'])
  })

  it('la mention « Clos (en attente de livraison) » pour le seul chantier en attente de livraison [FEAT-87 AC-5]', () => {
    const html = pageOf([...MIXED, inState('done', 'FEAT-28')])

    assert.equal(workItemCell(html, 'FIX-26', 'État'), 'Clos (en attente de livraison)')
    assert.equal(workItemCell(html, 'FEAT-28', 'État'), 'Clos')
    for (const id of ['FIX-23', 'TEC-27', 'FEAT-20']) {
      assert.ok(!workItemCell(html, id, 'État').includes('en attente de livraison'), id)
    }
  })

  it('sans chantier, « Aucun chantier » à la place du tableau, avec les travaux en cours et les avertissements ; avec des chantiers, même tous clos, le tableau sans cette phrase [FEAT-87 AC-5]', () => {
    const saysNone = (html) => [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].some((match) => /^Aucun chantier\.?$/.test(visibleText(match[1])))
    for (const workItem of [workItemOf('FEAT-20'), inState('delivered', 'FIX-23')]) {
      const html = pageOf([workItem])
      assert.deepEqual(idsShown(html), [workItem.id])
      assert.ok(!saysNone(html), workItem.id)
    }

    const ready = readySectionOf({ wip: { limit: 3, count: 0, reached: false }, warnings: [{ code: 'no-reference-branch' }] })
    for (const fields of [{}, { ready }]) {
      const empty = sectionTitled(pageOf([], fields), TEXTS.sections.workItems)
      assert.ok(saysNone(empty), visibleText(empty))
      assert.doesNotMatch(empty, /<table\b/i)
    }

    const text = visibleText(sectionTitled(pageOf([], { ready }), TEXTS.sections.workItems))
    assert.match(text, /Travaux en cours \(hors EPIC\)\D*\b0\b.*limite\D*\b3\b/)
    assert.ok(text.includes(TEXTS.warnings['no-reference-branch']), text)
  })

  it('libellé générique « en attente de ses enfants » pour un EPIC à l’étape epic-children, « (absente du plan) » pour une tranche au-delà du plan [FEAT-87 AC-5]', () => {
    const html = pageOf([
      workItemOf('EPIC-1', { step: 'epic-children' }),
      workItemOf('FEAT-24', { step: 'build', slice: { current: 5, count: 4 } }),
      workItemOf('FEAT-20', { step: 'build', slice: { current: 2, count: 4 } }),
    ])

    assert.ok(workItemCell(html, 'EPIC-1', 'Avancement').includes('en attente de ses enfants'))
    assert.ok(workItemCell(html, 'FEAT-24', 'Avancement').includes('5/4 (absente du plan)'))
    assert.ok(!workItemCell(html, 'FEAT-20', 'Avancement').includes('absente du plan'))
  })

  it('chaque cause en phrase dans la ligne du chantier bloqué, sans code de cause ni de raison [FEAT-87 AC-5]', () => {
    const causes = [
      { cause: 'not-found', dependency: 'FEAT-90' },
      { cause: 'abandoned', dependency: 'FEAT-91', status: 'abandoned' },
      { cause: 'not-done', dependency: 'FEAT-92', status: 'signed' },
      { cause: 'not-in-base', dependency: 'FEAT-93', status: 'done', branches: ['feat/FEAT-93-z'], uncommitted: true },
      { cause: 'base-unavailable', branch: 'epic/EPIC-7-w', reason: 'missing' },
      { cause: 'base-unavailable', branch: 'epic/EPIC-8-v', reason: 'diverged' },
    ]
    const html = pageOf([inState('ready', 'FEAT-50'), inState('blocked', 'FEAT-51', { causes })])

    assert.equal(workItemCell(html, 'FEAT-50', 'Causes'), '')
    const text = workItemCell(html, 'FEAT-51', 'Causes')
    for (const expected of ['FEAT-90', 'FEAT-91', 'FEAT-92', 'FEAT-93', 'feat/FEAT-93-z', 'epic/EPIC-7-w', 'epic/EPIC-8-v']) {
      assert.ok(text.includes(expected), `« ${expected} » absent des causes : ${text}`)
    }
    for (const code of ['not-found', 'not-done', 'not-in-base', 'base-unavailable', 'missing', 'diverged', 'uncommitted']) {
      assert.ok(!text.includes(code), `code « ${code} » affiché au lieu d’une phrase`)
    }
  })
})

// Visible text above the table of the work items, in the page of a model with the given ready section.
const textAboveTable = (readyFields, modelFields = {}) => workItemsTable(pageOf([workItemOf('FEAT-20')], { ready: readySectionOf(readyFields), ...modelFields })).textAbove

describe('page of the overview: work in progress and warnings above the table', () => {
  it('les « Travaux en cours (hors EPIC) », leur limite et les avertissements au-dessus du tableau [FEAT-143 AC-5]', () => {
    const text = textAboveTable({ wip: { limit: 3, count: 2, reached: false }, warnings: [{ code: 'unknown-epic', id: 'EPIC-77' }] })

    assert.match(text, /Travaux en cours \(hors EPIC\)\D*\b2\b.*limite\D*\b3\b/)
    assert.ok(text.includes('EPIC-77'), text)
  })

  it('les travaux en cours, et la limite seulement quand elle existe [FEAT-87 AC-5]', () => {
    const withLimit = textAboveTable({ wip: { limit: 3, count: 2, reached: false } })
    assert.match(withLimit, /travaux en cours/i)
    assert.match(withLimit, /\b2\b/)
    assert.match(withLimit, /\b3\b/)
    assert.match(withLimit, /limite/i)
    const withoutLimit = textAboveTable({ wip: { limit: null, count: 4, reached: false } })
    assert.match(withoutLimit, /travaux en cours/i)
    assert.match(withoutLimit, /\b4\b/)
    assert.doesNotMatch(withoutLimit, /limite/i)
  })

  it('« limite atteinte » seulement quand la limite des travaux en cours est atteinte [FEAT-87 AC-5]', () => {
    assert.match(textAboveTable({ wip: { limit: 2, count: 2, reached: true } }), /limite atteinte/i)
    assert.doesNotMatch(textAboveTable({ wip: { limit: 3, count: 2, reached: false } }), /limite atteinte/i)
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
    const text = textAboveTable({ warnings })
    for (const expected of ['FEAT-60', 'EPIC-61', 'FEAT-62', 'EPIC-63', 'FEAT-64', 'EPIC-65', 'trois', '42', 'EPIC-77']) {
      assert.ok(text.includes(expected), `« ${expected} » absent des avertissements`)
    }
    for (const code of ['no-reference-branch', 'base-fallback', 'parent-not-found', 'parent-cycle', 'epic-directory-not-found', 'invalid-wip-limit', 'invalid-epic-priority', 'unknown-epic']) {
      assert.ok(!text.includes(code), `code « ${code} » affiché au lieu d’une phrase`)
    }
    const alone = textAboveTable({ warnings: [{ code: 'no-reference-branch' }] })
    assert.notEqual(alone, textAboveTable({}), 'absence de branche de référence non dite')
  })

  it('une valeur de réglage écrite comme la CLI : chaîne entre guillemets, nombre et liste en JSON (wipLimit "14") [FEAT-89 AC-12]', () => {
    const text = textAboveTable({ warnings: [
      { code: 'invalid-wip-limit', value: '14' },
      { code: 'invalid-epic-priority', value: 'EPIC-1' },
    ] })
    assert.ok(text.includes('wipLimit "14" ignoré'), text)
    assert.ok(text.includes('epicPriority "EPIC-1" ignoré'), text)
    const others = textAboveTable({ warnings: [{ code: 'invalid-wip-limit', value: 0 }, { code: 'invalid-epic-priority', value: ['EPIC-1', 2] }] })
    assert.ok(others.includes('wipLimit 0 ignoré'), others)
    assert.ok(others.includes('epicPriority ["EPIC-1",2] ignoré'), others)
  })
})

describe('page of the overview: work items or ready section unavailable', () => {
  it('calcul des prêts non disponible : « non disponible » et sa raison, une seule fois, à la place des travaux en cours et des avertissements ; le tableau reste [FEAT-87 AC-5]', () => {
    const html = pageOf([workItemOf('FEAT-20'), inState('ready', 'FEAT-50')], {
      ready: readySectionOf({ wip: { limit: 3, count: 1, reached: false }, warnings: [{ code: 'unknown-epic', id: 'EPIC-77' }] }),
      unavailable: [{ section: 'ready', reason: 'refs-unreadable' }],
    })
    const { textAbove } = workItemsTable(html)

    assert.match(textAbove, /non disponible/)
    assert.ok(textAbove.includes('refs-unreadable'), 'raison absente (sans texte connu pour elle, écrite telle quelle)')
    assert.equal(visibleText(html).split('refs-unreadable').length - 1, 1, 'raison montrée plusieurs fois')
    assert.doesNotMatch(textAbove, /travaux en cours|EPIC-77/i, 'contenu non disponible montré')
    assert.deepEqual(idsShown(html), ['FEAT-20', 'FEAT-50'])

    const available = visibleText(pageOf([workItemOf('FEAT-20')]))
    assert.doesNotMatch(available, /non disponible/)
  })

  it('la section des chantiers non disponible : son titre suivi de « non disponible » et de sa raison, sans ses lignes [FEAT-87 AC-5]', () => {
    const followUps = [{ id: 'TEC-1/F2', origin: 'TEC-1', text: 'mesurer la suite', state: 'open', closedAt: '2026-11-10', by: [] }]
    const html = pageOf([workItemOf('FEAT-20')], { followUps, unavailable: [{ section: 'workItems', reason: 'index-unreadable' }] })
    const section = sectionTitled(html, TEXTS.sections.workItems)
    assert.match(visibleText(section), /non disponible/)
    assert.ok(visibleText(section).includes('index-unreadable'))
    assert.equal(rowsNaming(html, 'FEAT-20').length, 0, 'ligne d’un chantier d’une section non disponible')
    assert.ok(visibleText(html).includes('mesurer la suite'), 'les autres sections restent montrées')
  })
})
