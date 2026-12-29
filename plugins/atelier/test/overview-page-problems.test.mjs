import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import * as script from '../lib/overview-script.mjs'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { problemsWarningMessage } from '../lib/problems.mjs'
import { modelOf, pageScripts, readyItemOf, sectionTitled, visibleText, workItemOf } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'

// The section « Incohérences » of the page of the overview (FEAT-89 slice 5), families 1 to 3
// (duplicates, stale work items, bypasses): rendered from a given model (`problems` of the contract),
// without a repository.

const TITLE = 'Incohérences'

// A section `problems` of the contract; `fields` replaces the empty defaults.
const problemsOf = (fields = {}) => ({ duplicates: [], stale: [], bypasses: [], epicPlans: [], staleDays: 14, warnings: [], ...fields })

// One inconsistency of each kind of families 1 to 3.
const DUPLICATES = [
  { kind: 'same-tree', id: 'FEAT-30', directories: ['docs/work-items/FEAT-30-a', 'docs/work-items/FEAT-30-b'], locations: [null, 'feat/FEAT-30-a'] },
  {
    kind: 'number',
    number: 80,
    workItems: [
      { id: 'FEAT-80', versions: [{ location: null, directory: 'docs/work-items/FEAT-80-x' }] },
      { id: 'TEC-80', versions: [{ location: 'tec/TEC-80-y', directory: 'docs/work-items/TEC-80-y' }] },
    ],
  },
  { kind: 'branch', id: 'FIX-42', branches: ['fix/FIX-42-old', 'fix/FIX-42-new'] },
]
const STALE = [
  { id: 'FEAT-40', lastCommitAt: '2026-11-20T10:00:00.000Z', stale: true },
  { id: 'FEAT-41', lastCommitAt: '2026-12-05T10:00:00.000Z', stale: false },
  { id: 'FEAT-42', code: 'branch-not-found' },
]
const BYPASSES = [
  { worktree: '.', branch: 'feat/FEAT-50-x', reason: 'réparation urgente', at: '2026-12-01T09:00:00Z', checkedOut: 'feat/FEAT-50-x', workItems: ['FEAT-50'], forgotten: null },
  { worktree: '../wt-orphan', branch: 'feat/gone', reason: 'essai', at: '2026-11-02T09:00:00Z', checkedOut: null, workItems: [], forgotten: 'branch-not-found' },
  { worktree: '../wt-closed', branch: 'fix/FIX-51-z', reason: 'hotfix', at: '2026-11-03T09:00:00Z', checkedOut: 'main', workItems: ['FIX-51', 'FEAT-52'], forgotten: 'work-item-closed' },
  { worktree: '../wt-broken', code: 'unreadable' },
]
const EVERY_FAMILY = problemsOf({ duplicates: DUPLICATES, stale: STALE, bypasses: BYPASSES })

// A ready section with a ready work item: the page has every section filled.
const FILLED_READY = { ready: [readyItemOf('FEAT-60')], blocked: [], drafts: [], wip: { limit: null, count: 0, reached: false }, warnings: [] }

const pageOf = (problems, fields = {}) => renderOverviewPage(modelOf({ ready: FILLED_READY, workItems: [workItemOf('FEAT-20')], problems, ...fields }))
const sectionOf = (problems, fields) => sectionTitled(pageOf(problems, fields), TITLE)
const sectionText = (problems, fields) => visibleText(sectionOf(problems, fields))

// The `<h2>` texts of `html`, in order.
const headings = (html) => [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((match) => visibleText(match[1]))
// The `<h3>` texts of `html`, in order.
const subheadings = (html) => [...html.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi)].map((match) => visibleText(match[1]))

// Fails unless every text of `expected` is in `text`.
function assertShows(text, expected, what) {
  for (const part of expected) {
    assert.ok(text.includes(part), `« ${part} » absent (${what}) : ${text}`)
  }
}

describe('section « Incohérences » of the page: place and families', () => {
  it('la section vient après « Chantiers » et « Suites ouvertes », avant « Relations », que les suites soient disponibles ou non [FEAT-89 AC-21]', () => {
    const relations = {
      workItems: [workItemOf('FEAT-20', { dependsOn: ['FEAT-21'] }), workItemOf('FEAT-21')],
      relations: [{ source: 'FEAT-20', relation: 'depends-on', target: 'FEAT-21', targetKnown: true }],
    }
    for (const fields of [relations, { ...relations, unavailable: [{ section: 'followUps', reason: 'no-reference-branch' }] }]) {
      for (const problems of [EVERY_FAMILY, problemsOf()]) {
        const order = headings(pageOf(problems, fields)).map((heading) => (heading.startsWith('Suites ouvertes') ? 'Suites ouvertes' : heading))
        assert.deepEqual(order, ['Chantiers', 'Suites ouvertes', TITLE, 'Relations', 'À propos'], order.join(' | '))
      }
    }
  })

  it('une sous-section par famille présente ; une famille vide est omise [FEAT-89 AC-21, AC-2]', () => {
    const every = subheadings(sectionOf(EVERY_FAMILY))
    for (const family of [/doublons/i, /arrêt/i, /débrayages/i]) {
      assert.equal(every.filter((heading) => family.test(heading)).length, 1, `sous-section ${family} : ${every.join(' | ')}`)
    }
    const duplicatesOnly = subheadings(sectionOf(problemsOf({ duplicates: DUPLICATES })))
    assert.equal(duplicatesOnly.length, 1, duplicatesOnly.join(' | '))
    assert.match(duplicatesOnly[0], /doublons/i)
    const bypassesOnly = subheadings(sectionOf(problemsOf({ bypasses: BYPASSES })))
    assert.equal(bypassesOnly.length, 1, bypassesOnly.join(' | '))
    assert.match(bypassesOnly[0], /débrayages/i)
  })

  it('les doublons avec leurs éléments : identifiants, dossiers, branches ou arbre courant, numéro partagé [FEAT-89 AC-21]', () => {
    const text = sectionText(problemsOf({ duplicates: DUPLICATES }))
    assertShows(text, ['FEAT-30', 'docs/work-items/FEAT-30-a', 'docs/work-items/FEAT-30-b', 'arbre courant', 'feat/FEAT-30-a'], 'même arbre')
    assertShows(text, ['80', 'FEAT-80', 'docs/work-items/FEAT-80-x', 'TEC-80', 'docs/work-items/TEC-80-y', 'tec/TEC-80-y'], 'numéro')
    assertShows(text, ['FIX-42', 'fix/FIX-42-old', 'fix/FIX-42-new'], 'branche')
  })

  it('les débrayages avec leur worktree (chemin du modèle), branche, raison, date, chantiers ou « sans chantier », branche extraite ou « détachée », « oublié » et « illisible » [FEAT-89 AC-21]', () => {
    const items = sectionOf(problemsOf({ bypasses: BYPASSES })).match(/<li\b[\s\S]*?<\/li>/gi) ?? []
    const itemOf = (worktree) => {
      const found = items.map(visibleText).filter((item) => item.includes(worktree))
      assert.equal(found.length, 1, `un élément attendu pour ${worktree} : ${found.join(' | ')}`)
      return found[0]
    }
    const active = itemOf('feat/FEAT-50-x')
    assertShows(active, ['réparation urgente', '2026-12-01', 'FEAT-50'], 'débrayage actif')
    assert.doesNotMatch(active, /oublié|extraite|détachée/i)
    const orphan = itemOf('../wt-orphan')
    assertShows(orphan, ['feat/gone', 'essai', '2026-11-02', 'sans chantier', 'détachée', 'branche introuvable'], 'débrayage oublié, HEAD détaché')
    assert.match(orphan, /oublié/i)
    const closed = itemOf('../wt-closed')
    assertShows(closed, ['fix/FIX-51-z', 'hotfix', 'FIX-51', 'FEAT-52', 'main', 'chantier clos'], 'débrayage oublié, autre branche extraite')
    assert.match(closed, /oublié/i)
    assert.match(itemOf('../wt-broken'), /illisible/i)
  })

  it('un worktree est désigné par son chemin du modèle, jamais rendu absolu par la page [FEAT-89 AC-21]', () => {
    const text = sectionText(problemsOf({ bypasses: BYPASSES }))
    assert.ok(text.includes('../wt-closed'), text)
    assert.doesNotMatch(text, /(^|\s)\/[^\s]*wt-closed|[A-Za-z]:[\\/][^\s]*wt-closed/, 'chemin absolu dans la page')
  })
})

describe('section « Incohérences » of the page: stale work items', () => {
  it('sans JavaScript, chaque chantier commencé daté avec la date de son dernier commit et le seuil, et les branches introuvables [FEAT-89 AC-13]', () => {
    const section = sectionOf(problemsOf({ stale: STALE }))
    const text = visibleText(section)
    assertShows(text, ['FEAT-40', '2026-11-20', 'FEAT-41', '2026-12-05'], 'chantiers datés, à l’arrêt ou non à la génération')
    assert.match(text, /\b14 jours\b/, 'seuil absent')
    assertShows(text, ['FEAT-42', 'branche introuvable'], 'branche introuvable')
    assert.match(visibleText(sectionOf(problemsOf({ stale: STALE, staleDays: 21 }))), /\b21 jours\b/, 'seuil du modèle non repris')
  })

  it('la page embarque le module overview-script sans import, dans un seul script exécutable, présent même sans incohérence [FEAT-89 AC-13]', () => {
    for (const problems of [problemsOf({ stale: STALE }), problemsOf()]) {
      const scripts = pageScripts(pageOf(problems))
      assert.equal(scripts.length, 1, `un seul script exécutable attendu, ${scripts.length} trouvé(s)`)
      const [code] = scripts
      for (const [name, fn] of Object.entries(script)) {
        assert.ok(code.includes(String(fn)), `${name} n’est pas embarquée telle qu’écrite dans overview-script.mjs`)
      }
      assert.doesNotMatch(code, /^\s*(import|export)\b|\bimport\s*\(/m, 'import ou export dans le script de la page')
      assert.doesNotThrow(() => new Function(code), 'script de la page invalide')
    }
  })

  it('le script de la page ne porte aucune donnée du modèle et n’écrit jamais de HTML ni ne lit le réseau [FEAT-89 AC-13, AC-21]', () => {
    const [code] = pageScripts(pageOf(EVERY_FAMILY))
    assert.ok(code, 'aucun script exécutable dans la page')
    for (const datum of ['FEAT-40', 'FEAT-30', 'réparation urgente', '2026-11-20']) {
      assert.ok(!code.includes(datum), `donnée du modèle « ${datum} » dans le script`)
    }
    assert.doesNotMatch(code, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|\bfetch\s*\(|XMLHttpRequest|WebSocket/, 'écriture de HTML ou accès réseau dans le script')
  })
})

describe('section « Incohérences » of the page: table of the signed work items', () => {
  const HEADERS = ['Chantier', 'Dernier commit', 'À l’arrêt']
  const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
  const signed = [
    { id: 'FEAT-41', lastCommitAt: daysAgo(3.5), stale: false },
    { id: 'FEAT-40', lastCommitAt: daysAgo(20.5), stale: true },
    { id: 'FEAT-42', code: 'branch-not-found' },
    { id: 'FEAT-43', lastCommitAt: daysAgo(30.5), stale: true },
  ]
  const dayOf = (id) => signed.find((workItem) => workItem.id === id).lastCommitAt.slice(0, 10)
  const openSigned = (withScript) => tableReader(openPage(modelOf({ problems: problemsOf({ stale: signed }) }), { withScript }), 'Chantier')

  it('une ligne par chantier signé, avec le jour de son dernier commit ; à l’affichage, ceux à l’arrêt passent en tête, avec leur nombre de jours [FEAT-151 AC-28]', () => {
    const table = openSigned(true)
    const rows = table.shownRows()
    assert.deepEqual([...table.headers.keys()], HEADERS)
    assert.deepEqual(rows.map(([id]) => id), ['FEAT-43', 'FEAT-40', 'FEAT-41', 'FEAT-42'])

    const [oldest, halted, recent, notFound] = rows
    assert.equal(oldest[1], dayOf('FEAT-43'))
    assert.match(oldest[2], /\b30 jours\b/)
    assert.equal(halted[1], dayOf('FEAT-40'))
    assert.match(halted[2], /\b20 jours\b/)
    assert.deepEqual(recent, ['FEAT-41', dayOf('FEAT-41'), ''])
    assert.match(notFound.join(' '), /branche introuvable/)
    assert.doesNotMatch(notFound.join(' '), /\bjours\b/)
  })

  it('sans le script, qui juge l’âge à l’affichage, les mêmes lignes sans aucun nombre de jours [FEAT-151 AC-28]', () => {
    const rows = openSigned(false).shownRows()

    assert.deepEqual(rows.map(([id]) => id), signed.map(({ id }) => id))
    assert.doesNotMatch(rows.flat().join(' '), /\bjours\b/)
  })
})

describe('section « Incohérences » of the page: nothing to report, warnings', () => {
  it('sans incohérence, la section le dit, sans sous-section [FEAT-89 AC-2]', () => {
    const section = sectionOf(problemsOf())
    assert.match(visibleText(section), /aucune incohérence/i)
    assert.deepEqual(subheadings(section), [])
    assert.doesNotMatch(visibleText(sectionOf(EVERY_FAMILY)), /aucune incohérence/i)
  })

  it('les avertissements de la section, en phrase de la CLI : staleDays "14" entre guillemets, à côté de « aucune incohérence » [FEAT-89 AC-2]', () => {
    const warning = { code: 'invalid-stale-days', value: '14' }
    const text = sectionText(problemsOf({ warnings: [warning] }))
    assert.ok(text.includes(problemsWarningMessage(warning)), text)
    assert.ok(text.includes('staleDays "14"'), text)
    assert.doesNotMatch(text, /invalid-stale-days/)
    assert.match(text, /aucune incohérence/i)
    assert.ok(sectionText(problemsOf({ warnings: [{ code: 'invalid-stale-days', value: 0 }], duplicates: DUPLICATES })).includes('staleDays 0'))
  })

  it('un code d’avertissement inconnu, même nom de propriété d’objet, est montré tel qu’écrit [FEAT-89 AC-2]', () => {
    const text = sectionText(problemsOf({ warnings: [{ code: 'toString' }, { code: 'future-code' }] }))
    assert.doesNotMatch(text, /native code|\[object |function /)
    assertShows(text, ['toString', 'future-code'], 'codes inconnus')
  })
})

describe('section « Incohérences » of the page: started work items that are not stale', () => {
  // The `<p>` of the section that says there is no inconsistency, with its attributes.
  const noneLine = (section) => [...section.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi)].find((match) => /aucune incohérence/i.test(visibleText(match[2])))

  it('des chantiers commencés récents, rien d’autre : la section dit qu’aucune incohérence n’est trouvée, sur une ligne que le script peut masquer [FEAT-89 AC-2]', () => {
    const fresh = [
      { id: 'FEAT-41', lastCommitAt: '2026-12-05T10:00:00.000Z', stale: false },
      { id: 'FEAT-43', lastCommitAt: '2026-12-07T10:00:00.000Z', stale: false },
    ]
    const section = sectionOf(problemsOf({ stale: fresh }))
    assert.match(visibleText(section), /aucune incohérence/i)
    assertShows(visibleText(section), ['FEAT-41', '2026-12-05', 'FEAT-43', '2026-12-07'], 'chantiers commencés datés, pour le jugement à l’affichage')
    const line = noneLine(section)
    assert.ok(line, section)
    assert.match(line[1], /\bdata-problems-none\b/, 'ligne « aucune incohérence » sans data-problems-none')
  })

  it('un chantier à l’arrêt à la génération ou une branche introuvable : pas de ligne « aucune incohérence » [FEAT-89 AC-2]', () => {
    const fresh = { id: 'FEAT-41', lastCommitAt: '2026-12-05T10:00:00.000Z', stale: false }
    for (const other of [{ id: 'FEAT-40', lastCommitAt: '2026-11-20T10:00:00.000Z', stale: true }, { id: 'FEAT-42', code: 'branch-not-found' }]) {
      assert.doesNotMatch(sectionText(problemsOf({ stale: [fresh, other] })), /aucune incohérence/i, other.id)
    }
  })
})

// One inconsistency of each code of family 4 (EPIC plans and children), in the order of the contract.
const EPIC_PLANS = [
  { epic: 'EPIC-7', code: 'cited-twice', workItem: 'FEAT-1', orders: [1, 3] },
  { epic: 'EPIC-7', code: 'other-parent', workItem: 'FEAT-2', orders: [1], parents: ['EPIC-8'] },
  { epic: 'EPIC-7', code: 'unknown-work-item', workItem: 'FEAT-3', orders: [2] },
  { epic: 'EPIC-7', code: 'not-in-plan', workItem: 'FEAT-4' },
  { epic: 'EPIC-7', code: 'other-parent', workItem: 'FEAT-5', orders: [4], parents: [] },
  { epic: 'EPIC-13', code: 'invalid-plan', problems: [{ code: 'duplicate-order', order: 2, workItems: ['FEAT-6'] }, { code: 'malformed-cell', order: 5, workItems: [] }] },
]

describe('section « Incohérences » of the page: EPIC plans and children', () => {
  // The visible texts of the `<li>` of the section that show every fragment.
  const itemsShowing = (section, ...fragments) =>
    (section.match(/<li\b[\s\S]*?<\/li>/gi) ?? []).map(visibleText).filter((item) => fragments.every((fragment) => item.includes(fragment)))

  it('une sous-section des plans d’EPIC, chaque écart avec l’EPIC, ses lots et le chantier, sans code brut [FEAT-89 AC-21, AC-17]', () => {
    const section = sectionOf(problemsOf({ epicPlans: EPIC_PLANS }))
    const headings3 = subheadings(section)
    assert.equal(headings3.length, 1, headings3.join(' | '))
    assert.match(headings3[0], /plans? d.EPIC/i)
    const one = (...fragments) => {
      const found = itemsShowing(section, ...fragments)
      assert.equal(found.length, 1, `un élément attendu pour ${fragments.join(' + ')} : ${visibleText(section)}`)
      return found[0]
    }
    assert.match(one('EPIC-7', 'FEAT-1'), /\b1\b.*\b3\b/)
    assert.match(one('EPIC-7', 'FEAT-2'), /\bEPIC-8\b/)
    assert.match(one('EPIC-7', 'FEAT-3'), /inconnu/i)
    assert.match(one('EPIC-7', 'FEAT-4'), /absent/i)
    assert.match(one('EPIC-7', 'FEAT-5'), /\b4\b/)
    assert.doesNotMatch(visibleText(section), /cited-twice|other-parent|unknown-work-item|not-in-plan|invalid-plan/)
  })

  it('un plan invalide avec ses problèmes en phrases [FEAT-89 AC-21, AC-19]', () => {
    const text = sectionText(problemsOf({ epicPlans: EPIC_PLANS }))
    assert.match(text, /EPIC-13/)
    assert.match(text, /plan invalide/i)
    assertShows(text, ['FEAT-6'], 'chantier d’un lot du plan invalide')
    assert.doesNotMatch(text, /duplicate-order|malformed-cell/)
  })

  it('des écarts de plan seuls : pas de ligne « aucune incohérence » [FEAT-89 AC-2]', () => {
    assert.doesNotMatch(sectionText(problemsOf({ epicPlans: EPIC_PLANS })), /aucune incohérence/i)
    assert.equal(subheadings(sectionOf(EVERY_FAMILY)).filter((heading) => /plans? d.EPIC/i.test(heading)).length, 0, 'famille vide affichée')
  })
})

describe('section « Incohérences » of the page: marks for the script', () => {
  it('chaque chantier commencé porte data-stale-id et sa marque data-halted-mark ; une branche introuvable n’en porte pas [FEAT-89 AC-13]', () => {
    const section = sectionOf(problemsOf({ stale: STALE }))
    const items = section.match(/<tr\b[\s\S]*?<\/tr>/gi) ?? []
    for (const id of ['FEAT-40', 'FEAT-41']) {
      const item = items.find((candidate) => candidate.includes(`data-stale-id="${id}"`))
      assert.ok(item, `aucun élément data-stale-id="${id}" : ${section}`)
      assert.match(item, /<[a-z]+\b[^>]*\bdata-halted-mark\b[^>]*>/i, `marque absente pour ${id}`)
    }
    const notFound = items.find((candidate) => visibleText(candidate).includes('FEAT-42'))
    assert.ok(notFound, section)
    assert.doesNotMatch(notFound, /data-stale-id|data-halted-mark/)
  })
})
