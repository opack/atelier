import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { embedJson, escapeHtml, renderOverviewPage } from '../lib/overview-page.mjs'
import { decodeEntities, embeddedModel, modelOf, readyItemOf, visibleText, workItemOf } from './helpers-overview-page.mjs'
import { elementWith, sectionTitled, svgsOf } from './helpers-overview-page.mjs'

// Escaping in the page of the overview (FEAT-87 slice 2): every datum of the model goes through one
// HTML escaping utility (text and attributes), the embedded model through one JSON escaping utility.

// A text that breaks out of a script, a tag, an attribute or a JavaScript string if written as is.
const TRAP = `</script><img src=x onerror=alert(1)>"'&\u2028fin`
const trapped = (label) => `${label} ${TRAP}`

// Literal characters that must not remain in the embedded model.
const FORBIDDEN_IN_JSON = ['<', '>', '&', '\u2028', '\u2029']

// A bare `&` (not the start of a character reference).
const BARE_AMPERSAND = /&(?!(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);)/

// A start tag whose attributes are all well formed (name, name="…", name='…' or a plain value):
// an unescaped quote or `<` in an attribute value breaks this form.
const WELL_FORMED_TAG = /^<[a-zA-Z][a-zA-Z0-9-]*(\s+[a-zA-Z_:][a-zA-Z0-9_:.-]*(\s*=\s*("[^"<>]*"|'[^'<>]*'|[^\s"'<>=`]+))?)*\s*\/?>$/

// `html` without the content of the embedded model (between its start tag and its `</script>`).
function withoutEmbeddedModel(html) {
  const content = embeddedModel(html)
  const start = html.indexOf(content)
  return withoutPageScripts(html.slice(0, start) + html.slice(start + content.length))
}

// `html` without the content of its executable scripts (checked apart: the module of the page, no datum of the model).
function withoutPageScripts(html) {
  return html.replace(/(<script\b(?![^>]*application\/json)[^>]*>)[\s\S]*?(<\/script>)/gi, '$1$2')
}

// A model whose title, branch, location, warning, cause, relation target and unavailable reason are trapped.
function trappedModel() {
  return modelOf({
    referenceBranch: trapped('ref'),
    workItems: [
      // With a branch, the location is read in an attribute.
      workItemOf('FEAT-20', { title: trapped('titre'), branch: trapped('branche'), location: trapped('survol'), dependsOn: [trapped('cible')] }),
      workItemOf('FIX-23', { title: trapped('clos'), status: 'done', step: 'done', closed: true, awaitingDelivery: true }),
      // Without a branch, its location is shown.
      workItemOf('FEAT-50', { title: trapped('prêt'), step: 'plan', state: 'ready', location: trapped('emplacement') }),
      workItemOf('FEAT-51', { step: 'plan', state: 'blocked', causes: [{ cause: 'not-found', dependency: trapped('dépendance') }] }),
    ],
    relations: [{ source: 'FEAT-20', relation: 'depends-on', target: trapped('cible'), targetKnown: false }],
    ready: {
      ready: [readyItemOf('FEAT-50', { title: trapped('prêt') })],
      blocked: [readyItemOf('FEAT-51', { causes: [{ cause: 'not-found', dependency: trapped('dépendance') }] })],
      drafts: [],
      wip: { limit: null, count: 0, reached: false },
      warnings: [{ code: 'invalid-wip-limit', value: trapped('avertissement') }, { code: 'unknown-epic', id: trapped('epic') }],
    },
  })
}

describe('escaping utilities of the page', () => {
  it('escapeHtml : ni <, ni >, ni guillemet, ni apostrophe, ni & nu, et le texte décodé est celui donné [FEAT-87 AC-7]', () => {
    for (const text of [TRAP, 'a & b', '&amp;', '"\'<>', '', 'é\u2028\u2029']) {
      const escaped = escapeHtml(text)
      for (const character of ['<', '>', '"', "'"]) {
        assert.ok(!escaped.includes(character), `${JSON.stringify(character)} non échappé dans ${JSON.stringify(escaped)}`)
      }
      assert.doesNotMatch(escaped, BARE_AMPERSAND)
      assert.equal(decodeEntities(escaped), text)
    }
  })

  it('embedJson : ni <, ni >, ni &, ni U+2028, ni U+2029 littéraux, et relu à l’identique par JSON.parse [FEAT-87 AC-7]', () => {
    const value = { title: TRAP, list: ['\u2029', '<!--', '-->', '&amp;'], number: 1, flag: null }
    const embedded = embedJson(value)
    for (const character of FORBIDDEN_IN_JSON) {
      assert.ok(!embedded.includes(character), `${JSON.stringify(character)} littéral dans le JSON embarqué`)
    }
    assert.deepEqual(JSON.parse(embedded), value)
  })
})

describe('page of the overview with trapped texts', () => {
  const model = trappedModel()
  const html = renderOverviewPage(model)

  it('aucun texte piégé n’apparaît non échappé dans le HTML : ni balise injectée, ni script refermé, ni attribut rompu, ni & nu [FEAT-87 AC-7]', () => {
    assert.ok(!html.includes(TRAP))
    assert.doesNotMatch(html, /<img\b/i)
    assert.equal(html.split('</script>').length - 1, 2, 'deux </script> : celui du modèle embarqué et celui du script de la page')
    const markup = withoutEmbeddedModel(html)
    for (const tag of markup.match(/<[a-zA-Z][^>]*>/g) ?? []) {
      assert.match(tag, WELL_FORMED_TAG, `balise rompue : ${tag}`)
    }
    assert.doesNotMatch(markup.replace(/<style\b[\s\S]*?<\/style>/gi, ''), BARE_AMPERSAND)
  })

  it('le modèle embarqué ne contient ni <, ni >, ni &, ni U+2028, ni U+2029 littéraux et se relit à l’identique [FEAT-87 AC-7]', () => {
    const embedded = embeddedModel(html)
    for (const character of FORBIDDEN_IN_JSON) {
      assert.ok(!embedded.includes(character), `${JSON.stringify(character)} littéral dans le modèle embarqué`)
    }
    assert.deepEqual(JSON.parse(embedded), model)
  })

  it('la page affichée montre les textes piégés tels qu’écrits [FEAT-87 AC-7]', () => {
    const text = visibleText(html)
    for (const label of ['titre', 'clos', 'branche', 'emplacement', 'ref', 'prêt', 'dépendance', 'avertissement', 'epic']) {
      assert.ok(text.includes(trapped(label)), `texte « ${label} » absent ou altéré`)
    }
  })

  it('une raison de section non disponible piégée est échappée et montrée telle qu’écrite [FEAT-87 AC-7]', () => {
    const page = renderOverviewPage(modelOf({ unavailable: [{ section: 'ready', reason: trapped('raison') }] }))
    assert.ok(!page.includes(TRAP))
    assert.doesNotMatch(page, /<img\b/i)
    assert.ok(visibleText(page).includes(trapped('raison')))
  })
})

// Keys whose value is a code of the contract (kept as is in the « codes kept » variant).
const CODE_KEYS = new Set(['step', 'state', 'mode', 'relation', 'cause', 'code', 'reason', 'section', 'generatedAt'])

// `value` with every string trapped, codes included unless `keepCodes`.
function deepTrapped(value, keepCodes, key = null) {
  if (typeof value === 'string') {
    return keepCodes && CODE_KEYS.has(key) ? value : trapped(value)
  }
  if (Array.isArray(value)) {
    return value.map((item) => deepTrapped(item, keepCodes))
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, deepTrapped(item, keepCodes, name)]))
  }
  return value
}

const EVERY_CAUSE = [
  { cause: 'not-found', dependency: 'FEAT-90' },
  { cause: 'abandoned', dependency: 'FEAT-91', status: 'abandoned' },
  { cause: 'not-done', dependency: 'FEAT-92', status: 'signed' },
  { cause: 'not-in-base', dependency: 'FEAT-93', status: 'done', branches: ['feat/FEAT-93-z'], uncommitted: true },
  { cause: 'base-unavailable', branch: 'epic/EPIC-7-w', reason: 'missing' },
  { cause: 'base-unavailable', branch: 'epic/EPIC-8-v', reason: 'diverged' },
]

// A model that goes through every rendering path: open, closed and awaiting work items, relations of
// the four kinds drawn in the graph (follow-up, unknown target), every cause, every warning, an
// unavailable section unknown to the page.
const FULL = modelOf({
  workItems: [
    workItemOf('EPIC-1', { step: 'epic-children' }),
    workItemOf('FEAT-20', { slice: { current: 2, count: 4 }, branch: 'feat/FEAT-20-x', location: 'origin/feat/FEAT-20-x', parent: ['EPIC-1'], dependsOn: ['FEAT-21'], origin: ['FEAT-45/F1'], replaces: ['FEAT-99'], createdAt: '2026-12-01' }),
    workItemOf('FEAT-21', { step: 'plan', state: 'ready', parent: ['EPIC-1'] }),
    workItemOf('FEAT-45', { status: 'done', step: 'done', closed: true, awaitingDelivery: true, branch: 'feat/FEAT-45-x', location: 'feat/FEAT-45-x' }),
    workItemOf('FEAT-51', { step: 'plan', state: 'blocked', causes: EVERY_CAUSE, location: 'origin/feat/FEAT-51-x', parent: ['EPIC-1'] }),
  ],
  relations: [
    { source: 'FEAT-20', relation: 'parent', target: 'EPIC-1', targetKnown: true },
    { source: 'FEAT-20', relation: 'depends-on', target: 'FEAT-21', targetKnown: true },
    { source: 'FEAT-20', relation: 'origin', target: 'FEAT-45', followUp: 'F1', targetKnown: true },
    { source: 'FEAT-20', relation: 'replaces', target: 'FEAT-99', targetKnown: false },
  ],
  ready: {
    ready: [readyItemOf('FEAT-21', { parent: ['EPIC-1'] })],
    blocked: [readyItemOf('FEAT-51', {
      location: 'origin/feat/FEAT-51-x',
      parent: ['EPIC-1'],
      causes: EVERY_CAUSE,
    })],
    drafts: [],
    wip: { limit: 2, count: 2, reached: true },
    warnings: [
      { code: 'no-reference-branch' },
      { code: 'base-fallback', id: 'FEAT-60', reason: 'parent-not-found', parent: 'EPIC-61' },
      { code: 'invalid-wip-limit', value: 'trois' },
      { code: 'invalid-epic-priority', value: 'EPIC-1' },
      { code: 'unknown-epic', id: 'EPIC-77' },
    ],
  },
  unavailable: [{ section: 'deliveries', reason: 'refs-unreadable' }],
})

// The same model with each section of the page declared unavailable.
const ALL_UNAVAILABLE = { ...FULL, unavailable: ['workItems', 'relations', 'ready', 'deliveries'].map((section) => ({ section, reason: 'refs-unreadable' })) }

// Fails when a trapped text of `html` is not escaped or when the embedded model is not `model`.
function assertEscaped(html, model) {
  assert.ok(!html.includes(TRAP), 'texte piégé non échappé')
  assert.doesNotMatch(html, /<img\b/i)
  assert.equal(html.split('</script>').length - 1, 2, 'deux </script> : celui du modèle embarqué et celui du script de la page')
  const markup = withoutEmbeddedModel(html)
  for (const tag of markup.match(/<[a-zA-Z][^>]*>/g) ?? []) {
    assert.match(tag, WELL_FORMED_TAG, `balise rompue : ${tag}`)
  }
  assert.doesNotMatch(markup.replace(/<style\b[\s\S]*?<\/style>/gi, ''), BARE_AMPERSAND)
  const embedded = embeddedModel(html)
  for (const character of FORBIDDEN_IN_JSON) {
    assert.ok(!embedded.includes(character), `${JSON.stringify(character)} littéral dans le modèle embarqué`)
  }
  assert.deepEqual(JSON.parse(embedded), model)
}

describe('page of the overview with every string of the model trapped', () => {
  for (const [variant, keepCodes] of [['codes gardés', true], ['codes compris', false]]) {
    it(`toutes les chaînes du modèle piégées (${variant}) : rien de non échappé, dans le texte, les attributs et le SVG, modèle embarqué relu à l’identique [FEAT-87 AC-7]`, () => {
      for (const base of [FULL, ALL_UNAVAILABLE]) {
        const model = deepTrapped(base, keepCodes)
        assertEscaped(renderOverviewPage(model), model)
      }
    })
  }

  it('les textes piégés d’une relation montrés tels qu’écrits dans la liste et dans le SVG [FEAT-87 AC-7]', () => {
    const model = deepTrapped(FULL, true)
    const section = sectionTitled(renderOverviewPage(model), 'Relations')
    const [svg] = svgsOf(section)
    assert.ok(svg, 'graphe absent de la section des relations')
    const list = visibleText(section.replace(/<svg\b[\s\S]*?<\/svg>/gi, ' '))
    for (const text of [trapped('FEAT-20'), trapped('FEAT-99'), trapped('F1')]) {
      assert.ok(list.includes(text), `« ${text} » absent ou altéré dans la liste`)
    }
    for (const text of [trapped('FEAT-20'), trapped('FEAT-99')]) {
      assert.ok(visibleText(svg).includes(text), `« ${text} » absent ou altéré dans le SVG`)
    }
  })

  it('un code qui porte le nom d’une propriété d’objet est montré tel qu’écrit, jamais lu dans le prototype de TEXTS [FEAT-87 AC-7]', () => {
    const model = modelOf({
      mode: 'toString',
      workItems: [workItemOf('FEAT-20', { step: 'constructor', dependsOn: ['FEAT-21'] }), workItemOf('FEAT-21'), workItemOf('FEAT-51', { step: 'plan', state: 'blocked', causes: [{ cause: 'toString', dependency: 'FEAT-90' }] })],
      relations: [{ source: 'FEAT-20', relation: 'valueOf', target: 'FEAT-21', targetKnown: true }],
      ready: {
        ready: [],
        blocked: [readyItemOf('FEAT-51', { causes: [{ cause: 'toString', dependency: 'FEAT-90' }] })],
        drafts: [],
        wip: { limit: null, count: 0, reached: false },
        warnings: [{ code: 'hasOwnProperty' }, { code: 'base-fallback', id: 'FEAT-60', reason: 'constructor', parent: 'EPIC-61' }],
      },
      unavailable: [{ section: '__proto__', reason: 'refs-unreadable' }],
    })
    const text = visibleText(renderOverviewPage(model))
    assert.doesNotMatch(text, /native code|\[object |function /)
    for (const code of ['toString', 'constructor', 'valueOf', 'hasOwnProperty', '__proto__']) {
      assert.ok(text.includes(code), `code « ${code} » non montré tel qu’écrit`)
    }
  })
})

describe('page of the overview with an unknown cause of an unverifiable delivery', () => {
  it('la cause est montrée telle qu’écrite et échappée, jamais lue dans le prototype de TEXTS [FEAT-146 AC-9]', () => {
    for (const cause of [trapped('cause'), 'toString']) {
      const delivery = { code: 'unverifiable', cause }
      const model = modelOf({ mode: 'companion', workItems: [workItemOf('FEAT-20', { status: 'done', step: 'done', closed: true, awaitingDelivery: true, delivery })] })
      const html = renderOverviewPage(model)

      assertEscaped(html, model)
      assert.ok(visibleText(html).includes(cause), `cause « ${cause} » absente ou altérée`)
      assert.doesNotMatch(visibleText(html), /native code|\[object |function /)
    }
  })
})

// Follow-ups of the model (FEAT-88 slice 3) whose texts, references, dates, citers and branches are
// trapped; `state` stays a code of the contract.
const TRAPPED_FOLLOW_UPS = [
  { id: trapped('FIX-10/F1'), origin: trapped('FIX-10'), text: trapped('suite'), state: 'open', closedAt: trapped('date'), by: [] },
  { id: trapped('FIX-10/F2'), origin: trapped('FIX-10'), text: trapped('en cours'), state: 'in-progress', closedAt: '', by: [{ id: trapped('citeur'), state: 'in-progress', branches: [trapped('branche-citeur')] }, { id: trapped('référence'), state: 'in-progress', branches: [] }] },
]

describe('page of the overview with trapped follow-ups', () => {
  it('textes piégés des suites échappés dans la section et dans le modèle embarqué, relu à l’identique, et montrés tels qu’écrits [FEAT-88 AC-8]', () => {
    const model = { ...FULL, followUps: TRAPPED_FOLLOW_UPS }
    const html = renderOverviewPage(model)
    assertEscaped(html, model)
    const text = visibleText(html)
    for (const label of ['FIX-10/F1', 'suite', 'date', 'FIX-10/F2', 'en cours', 'citeur', 'référence']) {
      assert.ok(text.includes(trapped(label)), `texte « ${label} » absent ou altéré`)
    }
  })

  it('toutes les chaînes des suites piégées, état compris, avec la section disponible ou non : rien de non échappé, modèle embarqué relu à l’identique [FEAT-88 AC-8]', () => {
    for (const base of [FULL, ALL_UNAVAILABLE]) {
      for (const unavailable of [base.unavailable, [...base.unavailable, { section: 'followUps', reason: 'no-reference-branch' }]]) {
        const model = { ...base, followUps: deepTrapped(TRAPPED_FOLLOW_UPS, false), unavailable }
        assertEscaped(renderOverviewPage(model), model)
      }
    }
  })

  it('une raison piégée de la section des suites non disponible est échappée et montrée telle qu’écrite [FEAT-88 AC-8]', () => {
    const model = modelOf({ unavailable: [{ section: 'followUps', reason: trapped('raison') }] })
    const html = renderOverviewPage(model)
    assertEscaped(html, model)
    assert.ok(visibleText(html).includes(trapped('raison')))
  })
})

// Inconsistencies of the model (FEAT-89 slice 5) whose identifiers, directories, branches, worktrees,
// reasons and dates are trapped; `kind`, `code` and `forgotten` stay codes of the contract.
const TRAPPED_PROBLEMS = {
  duplicates: [
    { kind: 'same-tree', id: trapped('FEAT-30'), directories: [trapped('dossier-a'), trapped('dossier-b')], locations: [null, trapped('emplacement')] },
    { kind: 'number', number: 80, workItems: [{ id: trapped('FEAT-80'), versions: [{ location: trapped('branche-80'), directory: trapped('dossier-80') }] }, { id: trapped('TEC-80'), versions: [{ location: null, directory: trapped('dossier-tec') }] }] },
    { kind: 'branch', id: trapped('FIX-42'), branches: [trapped('branche-1'), trapped('branche-2')] },
  ],
  stale: [{ id: trapped('FEAT-40'), lastCommitAt: trapped('date'), stale: true }, { id: trapped('FEAT-41'), code: 'branch-not-found' }],
  bypasses: [
    { worktree: trapped('worktree'), branch: trapped('branche-débrayée'), reason: trapped('raison'), at: trapped('depuis'), checkedOut: trapped('extraite'), workItems: [trapped('FEAT-50')], forgotten: 'work-item-closed' },
    { worktree: trapped('illisible'), code: 'unreadable' },
  ],
  epicPlans: [],
  staleDays: 14,
  warnings: [{ code: 'invalid-stale-days', value: trapped('seuil') }],
}

describe('page of the overview with trapped inconsistencies', () => {
  it('identifiants, dossiers, branches, worktrees et raisons piégés échappés dans la section et dans le modèle embarqué, relu à l’identique, et montrés tels qu’écrits [FEAT-89 AC-21]', () => {
    const model = { ...FULL, problems: TRAPPED_PROBLEMS }
    const html = renderOverviewPage(model)
    assertEscaped(html, model)
    const text = visibleText(sectionTitled(html, 'Incohérences'))
    const labels = ['FEAT-30', 'dossier-a', 'dossier-b', 'emplacement', 'FEAT-80', 'branche-80', 'dossier-80', 'TEC-80', 'dossier-tec', 'FIX-42', 'branche-1', 'branche-2', 'FEAT-40', 'FEAT-41', 'worktree', 'branche-débrayée', 'raison', 'extraite', 'FEAT-50', 'illisible']
    for (const label of labels) {
      assert.ok(text.includes(trapped(label)), `texte « ${label} » absent ou altéré`)
    }
  })

  it('toutes les chaînes des incohérences piégées, codes compris, avec la page pleine ou ses sections non disponibles : rien de non échappé, modèle embarqué relu à l’identique [FEAT-89 AC-21]', () => {
    for (const base of [FULL, ALL_UNAVAILABLE]) {
      for (const keepCodes of [true, false]) {
        const model = { ...base, problems: deepTrapped(TRAPPED_PROBLEMS, keepCodes) }
        assertEscaped(renderOverviewPage(model), model)
      }
    }
  })
})

// Inconsistencies of family 4 (FEAT-89 slice 7) whose identifiers are trapped; `code` stays a code of the contract.
const TRAPPED_EPIC_PLANS = [
  { epic: trapped('EPIC-7'), code: 'other-parent', workItem: trapped('FEAT-2'), orders: [1], parents: [trapped('EPIC-8')] },
  { epic: trapped('EPIC-7'), code: 'not-in-plan', workItem: trapped('FEAT-4') },
  { epic: trapped('EPIC-13'), code: 'invalid-plan', problems: [{ code: 'duplicate-order', order: 2, workItems: [trapped('FEAT-6')] }] },
]

describe('page of the overview with trapped EPIC plans', () => {
  it('EPIC, chantiers et parents piégés des plans d’EPIC échappés dans la section et dans le modèle embarqué, relu à l’identique, et montrés tels qu’écrits [FEAT-89 AC-21]', () => {
    const model = { ...FULL, problems: { ...TRAPPED_PROBLEMS, epicPlans: TRAPPED_EPIC_PLANS } }
    const html = renderOverviewPage(model)
    assertEscaped(html, model)
    const text = visibleText(sectionTitled(html, 'Incohérences'))
    for (const label of ['EPIC-7', 'FEAT-2', 'EPIC-8', 'FEAT-4', 'EPIC-13', 'FEAT-6']) {
      assert.ok(text.includes(trapped(label)), `texte « ${label} » absent ou altéré`)
    }
  })

  it('toutes les chaînes des plans d’EPIC piégées, codes compris : rien de non échappé, modèle embarqué relu à l’identique [FEAT-89 AC-21]', () => {
    for (const keepCodes of [true, false]) {
      const model = { ...FULL, problems: { ...TRAPPED_PROBLEMS, epicPlans: deepTrapped(TRAPPED_EPIC_PLANS, keepCodes) } }
      assertEscaped(renderOverviewPage(model), model)
    }
  })
})

// History of the model (FEAT-90) whose identifiers, titles, subjects, authors, signatories, verdicts and
// reasons are trapped; dates, hashes and codes stay those of the contract.
function trappedHistoryModel() {
  const commit = (label) => ({ repository: 'project', hash: 'a'.repeat(40), committedAt: '2026-12-02T10:00:00.000Z', author: trapped(`auteur-${label}`), subject: trapped(`sujet-${label}`) })
  const history = {
    ...modelOf().history,
    workItems: [{
      id: trapped('FEAT-20'),
      decisions: [
        { kind: 'verdict', date: '2026-12-01', dateFromCommit: false, verdict: trapped('verdict-rendu'), commit: commit('verdict') },
        { kind: 'signature', date: '2026-12-02T10:00:00.000Z', dateFromCommit: true, signedBy: trapped('signataire'), commit: commit('signature') },
      ],
      bypasses: [{ commit: commit('débrayage'), reasons: [trapped('raison-1'), trapped('raison-2')] }],
      commits: [commit('ordinaire')],
    }],
    unattachedBypasses: [{ commit: commit('isolé'), reasons: [trapped('raison-isolée')] }],
  }
  return { ...FULL, workItems: [workItemOf(trapped('FEAT-20'), { title: trapped('titre') })], relations: [], history }
}

describe('page of the overview with a trapped history', () => {
  it('chantier, titre, sujet, auteur, signataire, verdict et raisons piégés échappés dans le panneau, dans « Incohérences » et dans le modèle embarqué, relu à l’identique, et montrés tels qu’écrits [FEAT-90 AC-17]', () => {
    const model = trappedHistoryModel()
    const html = renderOverviewPage(model)
    assertEscaped(html, model)
    const panelText = visibleText(elementWith(html, 'id="atelier-history"'))
    for (const label of ['FEAT-20', 'titre', 'verdict-rendu', 'signataire', 'raison-1', 'raison-2', 'auteur-débrayage', 'sujet-ordinaire', 'auteur-ordinaire']) {
      assert.ok(panelText.includes(trapped(label)), `texte « ${label} » absent ou altéré`)
    }
    const problemsText = visibleText(sectionTitled(html, 'Incohérences'))
    for (const label of ['raison-isolée', 'auteur-isolé']) {
      assert.ok(problemsText.includes(trapped(label)), `texte « ${label} » absent ou altéré`)
    }
  })
})
