import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { documentOf } from './helpers-overview-dom.mjs'
import { modelOf, readyItemOf, rowText, visibleText, workItemOf } from './helpers-overview-page.mjs'
import { tableReader } from './helpers-overview-table.mjs'

// The section « Suites ouvertes » of the page of the overview (FEAT-88 slice 3): rendered from a
// given model (`followUps` of the contract), without a repository.

const TITLE = 'Suites ouvertes'

// A ready section with a ready work item: the page has every section filled.
const FILLED_READY = { ready: [readyItemOf('FEAT-50')], blocked: [], drafts: [], wip: { limit: null, count: 0, reached: false }, warnings: [] }

// Three follow-ups: one open, one in progress cited on branches, one in progress cited in the
// reference branch only, the last with an unknown closing date.
const FOLLOW_UPS = [
  { id: 'REF-20/F1', origin: 'REF-20', text: 'isoler les dépôts jetables', state: 'open', closedAt: '2026-11-10', by: [] },
  {
    id: 'FIX-10/F2',
    origin: 'FIX-10',
    text: 'alléger les assistants',
    state: 'in-progress',
    closedAt: '2026-11-20',
    by: [
      { id: 'FEAT-14', state: 'in-progress', branches: ['feat/FEAT-14-x', 'origin/feat/FEAT-14-x'] },
      { id: 'FEAT-15', state: 'in-progress', branches: ['feat/FEAT-15-y'] },
    ],
  },
  { id: 'TEC-30/F3', origin: 'TEC-30', text: 'mesurer la suite', state: 'in-progress', closedAt: '', by: [{ id: 'FEAT-11', state: 'in-progress', branches: [] }] },
]

const pageOf = (fields) => renderOverviewPage(modelOf({ ready: FILLED_READY, workItems: [workItemOf('FEAT-20'), workItemOf('FEAT-50', { step: 'plan', state: 'ready' })], ...fields }))

// The `<h2>` texts of `html`, in order.
const headings = (html) => [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((match) => visibleText(match[1]))

// The `<section>` of `html` whose `<h2>` starts with « Suites ouvertes » (fails when there is none or more than one).
function followUpsSection(html) {
  const sections = (html.match(/<section\b[\s\S]*?<\/section>/gi) ?? []).filter((section) => {
    const heading = section.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)
    return heading && visibleText(heading[1]).startsWith(TITLE)
  })
  assert.equal(sections.length, 1, `une section « ${TITLE} » attendue, ${sections.length} trouvée(s)`)
  return sections[0]
}

// The visible text of the single row of the follow-up `id` in the table of the section.
const itemText = (html, id) => rowText(followUpsSection(html), id)

describe('page of the overview: section « Suites ouvertes »', () => {
  it('après « Chantiers » et avant « Relations », avec ou sans suites, disponible ou non [FEAT-88 AC-8]', () => {
    const relations = {
      workItems: [workItemOf('FEAT-20', { dependsOn: ['FEAT-21'] }), workItemOf('FEAT-21')],
      relations: [{ source: 'FEAT-20', relation: 'depends-on', target: 'FEAT-21', targetKnown: true }],
    }
    const pages = [
      pageOf({ ...relations, followUps: FOLLOW_UPS }),
      pageOf({ ...relations, followUps: [] }),
      pageOf({ ...relations, followUps: [], unavailable: [{ section: 'followUps', reason: 'no-reference-branch' }] }),
    ]
    for (const html of pages) {
      const order = headings(html).map((heading) => (heading.startsWith(TITLE) ? TITLE : heading))
      const workItems = order.indexOf('Chantiers')
      assert.ok(workItems >= 0, `section des chantiers absente : ${order.join(' | ')}`)
      assert.deepEqual(order.filter((heading) => ['Chantiers', TITLE, 'Relations'].includes(heading)), ['Chantiers', TITLE, 'Relations'], order.join(' | '))
      assert.equal(order[workItems + 1], TITLE, order.join(' | '))
    }
  })

  it('le titre porte le nombre de suites, le tableau une ligne par suite, dans l’ordre du modèle [FEAT-88 AC-8]', () => {
    const html = pageOf({ followUps: FOLLOW_UPS })
    const section = followUpsSection(html)
    const heading = visibleText(section.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)[1])
    assert.match(heading, /\b3\b/, `nombre de suites absent du titre : ${heading}`)
    assert.deepEqual(tableReader(documentOf(html), 'Suite').shownIds(), FOLLOW_UPS.map((followUp) => followUp.id))
    const one = followUpsSection(pageOf({ followUps: [FOLLOW_UPS[0]] }))
    assert.match(visibleText(one.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)[1]), /\b1\b/)
  })

  it('chaque suite montre sa référence, son texte, son état en toutes lettres et la date de clôture de son origine, « date inconnue » quand elle est vide [FEAT-88 AC-8]', () => {
    const html = pageOf({ followUps: FOLLOW_UPS })
    const open = itemText(html, 'REF-20/F1')
    for (const expected of ['REF-20/F1', 'isoler les dépôts jetables', 'Ouverte', '2026-11-10']) {
      assert.ok(open.includes(expected), `« ${expected} » absent de la suite ouverte : ${open}`)
    }
    assert.ok(!open.includes('En cours'), open)
    const inProgress = itemText(html, 'FIX-10/F2')
    for (const expected of ['FIX-10/F2', 'alléger les assistants', 'En cours', '2026-11-20']) {
      assert.ok(inProgress.includes(expected), `« ${expected} » absent de la suite en cours : ${inProgress}`)
    }
    assert.ok(!/\bOuverte\b/.test(inProgress), inProgress)
    const unknownDate = itemText(html, 'TEC-30/F3')
    assert.ok(unknownDate.includes('date inconnue'), unknownDate)
    for (const text of [open, inProgress]) {
      assert.ok(!text.includes('date inconnue'), text)
    }
    const section = visibleText(followUpsSection(html))
    for (const code of ['in-progress', 'closedAt']) {
      assert.ok(!section.includes(code), `code « ${code} » affiché`)
    }
    assert.doesNotMatch(section, /\bopen\b|\b(null|undefined|NaN)\b|\[object Object\]/)
  })

  it('une suite en cours nomme chaque chantier qui la cite avec ses branches, ou « branche de référence » quand elles sont vides ; une suite ouverte n’en nomme aucun [FEAT-88 AC-8]', () => {
    const html = pageOf({ followUps: FOLLOW_UPS })
    const cited = itemText(html, 'FIX-10/F2')
    for (const expected of ['FEAT-14', 'feat/FEAT-14-x', 'origin/feat/FEAT-14-x', 'FEAT-15', 'feat/FEAT-15-y']) {
      assert.ok(cited.includes(expected), `« ${expected} » absent de la suite en cours : ${cited}`)
    }
    assert.ok(!cited.includes('branche de référence'), cited)
    const inReference = itemText(html, 'TEC-30/F3')
    assert.ok(inReference.includes('FEAT-11'), inReference)
    assert.ok(inReference.includes('branche de référence'), inReference)
    const open = itemText(html, 'REF-20/F1')
    assert.ok(!open.includes('branche de référence'), open)
    assert.doesNotMatch(open, /\b(FEAT-1[145])\b/)
  })

  it('sans suite, « Aucune suite ouverte. » à la place de la liste [FEAT-88 AC-5]', () => {
    const section = followUpsSection(pageOf({ followUps: [] }))
    assert.ok(visibleText(section).includes('Aucune suite ouverte.'), visibleText(section))
    assert.doesNotMatch(section, /<li\b/i)
    assert.ok(!visibleText(followUpsSection(pageOf({ followUps: FOLLOW_UPS }))).includes('Aucune suite ouverte'))
  })

  it('section non disponible sans branche de référence : son titre, « non disponible » et la raison « branche de référence introuvable », sans son code ni phrase de vide [FEAT-88 AC-6]', () => {
    const html = pageOf({ followUps: [], unavailable: [{ section: 'followUps', reason: 'no-reference-branch' }] })
    const text = visibleText(followUpsSection(html))
    assert.match(text, /non disponible/)
    assert.ok(text.includes('branche de référence introuvable'), text)
    assert.ok(!text.includes('no-reference-branch'), `code de la raison affiché : ${text}`)
    assert.ok(!text.includes('Aucune suite ouverte'), text)
    assert.ok(visibleText(html).includes('FEAT-50'), 'les autres sections restent montrées')
  })
})
