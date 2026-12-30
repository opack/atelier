import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import * as script from '../lib/overview-script.mjs'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { problemsWarningMessage } from '../lib/problems.mjs'
import { clickWithMouse, isShownInSection, shownText } from './helpers-overview-dom.mjs'
import { modelOf, pageScripts, readyItemOf, sectionTitled, visibleText, workItemOf } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'
import { HALTED_TAB, problemTabsReader, tabsReader, UNATTACHED_TAB } from './helpers-overview-tabs.mjs'

// The section « Incohérences » of the page of the overview (FEAT-89 slice 5), families 1 to 3
// (duplicates, stale work items, bypasses): rendered from a given model (`problems` of the contract),
// without a repository. The sub-tabs of the section: overview-page-tabs.test.mjs.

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
    for (const family of [/doublons/i, /débrayages/i]) {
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

describe('section « Incohérences » of the page: table of the halted work items', () => {
  const HEADERS = ['Chantier', 'Dernier commit', 'À l’arrêt']
  const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
  const signed = [
    { id: 'FEAT-41', lastCommitAt: daysAgo(3.5), stale: false },
    { id: 'FEAT-74', lastCommitAt: daysAgo(20.5), stale: true },
    { id: 'TEC-42', code: 'branch-not-found' },
    { id: 'FEAT-9', lastCommitAt: daysAgo(30.5), stale: true },
    { id: 'FIX-8', lastCommitAt: daysAgo(100.5), stale: true },
  ]
  const workItems = [
    workItemOf('FEAT-41', { title: 'Mesure des tests' }),
    workItemOf('FEAT-74', { title: 'Mesure de la page' }),
    workItemOf('TEC-42', { title: 'Outillage' }),
    workItemOf('FEAT-9', { title: 'Recherche' }),
    workItemOf('FIX-8', { title: 'Affichage' }),
  ]
  const dayOf = (id) => signed.find((workItem) => workItem.id === id).lastCommitAt.slice(0, 10)
  const openSigned = (withScript) => tableReader(openPage(modelOf({ workItems, problems: problemsOf({ stale: signed }) }), { withScript }), 'Chantier')

  // What the sub-tab of the halted work items shows for the signed work items `stale`.
  function haltedText(stale, staleDays = 14) {
    const document = openPage(modelOf({ problems: problemsOf({ stale, staleDays }) }))
    const subTabs = problemTabsReader(document)
    subTabs.open(HALTED_TAB)

    return shownText(subTabs.sectionOf(HALTED_TAB))
  }

  it('à l’affichage, une ligne par chantier signé à l’arrêt, le plus ancien d’abord, avec le jour de son dernier commit et son nombre de jours, puis ceux de branche introuvable ; ceux qui avancent n’y sont pas [FEAT-151 AC-50]', () => {
    const table = openSigned(true)
    const rows = table.shownRows()
    const halted = rows.slice(0, -1)
    const notFound = rows.at(-1)

    assert.deepEqual([...table.headers.keys()], HEADERS)
    assert.deepEqual(halted, [
      ['FIX-8', dayOf('FIX-8'), 'depuis 100 jours'],
      ['FEAT-9', dayOf('FEAT-9'), 'depuis 30 jours'],
      ['FEAT-74', dayOf('FEAT-74'), 'depuis 20 jours'],
    ])
    assert.deepEqual([notFound[0], notFound[2]], ['TEC-42', 'branche introuvable'])
    assert.deepEqual(table.result(), [4, 4], 'lignes affichées et total')
  })

  it('sans le script, qui juge l’âge à l’affichage, tous les chantiers signés, sans aucun nombre de jours [FEAT-151 AC-50]', () => {
    const rows = openSigned(false).shownRows()

    assert.deepEqual(rows.map(([id]) => id), signed.map(({ id }) => id))
    assert.doesNotMatch(rows.flat().join(' '), /\bjours\b/)
  })

  it('chaque colonne se trie dans les deux sens, « Chantier » par numéro ou par ID, puis rend l’ordre par défaut ; une branche introuvable, sans date, reste après les dates [FEAT-151 AC-50]', () => {
    const BY_DEFAULT = ['FIX-8', 'FEAT-9', 'FEAT-74', 'TEC-42']
    const FROM_LATEST = ['FEAT-74', 'FEAT-9', 'FIX-8', 'TEC-42']
    const EXAMPLES = [
      { sort: ['Chantier', 'N°'], ascending: ['FIX-8', 'FEAT-9', 'TEC-42', 'FEAT-74'], descending: ['FEAT-74', 'TEC-42', 'FEAT-9', 'FIX-8'] },
      { sort: ['Chantier', 'ID'], ascending: ['FEAT-9', 'FEAT-74', 'FIX-8', 'TEC-42'], descending: ['TEC-42', 'FIX-8', 'FEAT-74', 'FEAT-9'] },
      { sort: ['Dernier commit'], ascending: BY_DEFAULT, descending: FROM_LATEST },
      { sort: ['À l’arrêt'], ascending: FROM_LATEST, descending: BY_DEFAULT },
    ]
    const table = openSigned(true)

    for (const { sort, ascending, descending } of EXAMPLES) {
      const orders = [1, 2, 3].map(() => {
        table.sortBy(...sort)
        return table.shownIds()
      })
      assert.deepEqual(orders, [ascending, descending, BY_DEFAULT], sort.join(', '))
    }
  })

  it('dans l’en-tête de « Chantier », « ID » précède « N° » [FEAT-151 AC-10]', () => {
    const buttons = openSigned(true).sortButtons('Chantier')

    assert.deepEqual(buttons.map((button) => button.textContent), ['ID', 'N°'])
  })

  it('le champ de filtre de « Chantier » s’ouvre depuis son en-tête, restreint les lignes par l’identifiant ou le titre et marque son bouton [FEAT-151 AC-50]', () => {
    const table = openSigned(true)
    const button = table.filterButton('Chantier')
    const choices = table.choicesOf('Chantier')

    for (const [typed, ids] of [['feat-9', ['FEAT-9']], ['mesure', ['FEAT-74']]]) {
      choices.type(typed)
      assert.deepEqual(choices.shownIds(), ids, typed)
      assert.deepEqual(table.shownIds(), ids, typed)
      assert.ok(button.hasAttribute('data-filtering'), typed)
    }

    clickWithMouse(choices.cross())
    assert.deepEqual(table.shownIds(), ['FIX-8', 'FEAT-9', 'FEAT-74', 'TEC-42'])
    assert.equal(button.hasAttribute('data-filtering'), false)
  })

  it('quand le champ ne retient aucune ligne, la page le dit sans prétendre qu’aucun chantier n’est à l’arrêt, et le bouton de filtre reste montré [FEAT-151 AC-39, AC-50]', () => {
    const table = openSigned(true)

    table.typeIn('Chantier', 'zzz')
    assert.deepEqual(table.shownIds(), [])
    assert.ok(table.saysNoResult())
    assert.ok(isShownInSection(table.filterButton('Chantier')))
    assert.doesNotMatch(shownText(table.section), /Aucun chantier à l’arrêt/)
  })

  it('une phrase dit ce que montre le tableau, avec le seuil du projet [FEAT-151 AC-50]', () => {
    for (const staleDays of [14, 21]) {
      const text = haltedText(signed, staleDays)
      assert.ok(text.includes(`Chantiers signés sans commit depuis plus de ${staleDays} jours.`), text)
    }
  })

  it('« Aucun chantier à l’arrêt » quand aucun n’est signé ou que tous avancent, pas quand il y en a un, même de branche introuvable [FEAT-151 AC-50]', () => {
    const [advancing, halted, notFound] = signed

    for (const stale of [[], [advancing]]) {
      assert.match(haltedText(stale), /Aucun chantier à l’arrêt/)
    }
    for (const stale of [[advancing, halted], [notFound]]) {
      assert.doesNotMatch(haltedText(stale), /Aucun chantier à l’arrêt/)
    }
  })
})

describe('section « Incohérences » of the page: what is above its sub-tabs, warnings', () => {
  // What « Incohérences » shows above its sub-tabs, once the one named `subTab` is open.
  function textAbove(problems, subTab) {
    const document = openPage(modelOf({ problems }))
    problemTabsReader(document).open(subTab)
    const text = shownText(tabsReader(document).sectionOf(TITLE))

    return text.slice(0, text.indexOf(HALTED_TAB)).trim()
  }

  it('doublons, débrayages des worktrees, écarts de plan et avertissements se lisent au-dessus des deux sous-onglets ; sans eux, rien n’y est montré [FEAT-151 AC-49]', () => {
    const warning = { code: 'invalid-stale-days', value: 0 }
    const everyKind = problemsOf({ duplicates: DUPLICATES, bypasses: BYPASSES, epicPlans: EPIC_PLANS, warnings: [warning] })

    for (const subTab of [HALTED_TAB, UNATTACHED_TAB]) {
      assertShows(textAbove(everyKind, subTab), ['FEAT-30', 'réparation urgente', 'EPIC-13', problemsWarningMessage(warning)], subTab)
      assert.equal(textAbove(problemsOf({ stale: STALE }), subTab), '', subTab)
    }
  })

  it('les avertissements de la section, en phrase de la CLI : staleDays "14" entre guillemets [FEAT-89 AC-2]', () => {
    const warning = { code: 'invalid-stale-days', value: '14' }
    const text = sectionText(problemsOf({ warnings: [warning] }))
    assert.ok(text.includes(problemsWarningMessage(warning)), text)
    assert.ok(text.includes('staleDays "14"'), text)
    assert.doesNotMatch(text, /invalid-stale-days/)
    assert.ok(sectionText(problemsOf({ warnings: [{ code: 'invalid-stale-days', value: 0 }], duplicates: DUPLICATES })).includes('staleDays 0'))
  })

  it('un code d’avertissement inconnu, même nom de propriété d’objet, est montré tel qu’écrit [FEAT-89 AC-2]', () => {
    const text = sectionText(problemsOf({ warnings: [{ code: 'toString' }, { code: 'future-code' }] }))
    assert.doesNotMatch(text, /native code|\[object |function /)
    assertShows(text, ['toString', 'future-code'], 'codes inconnus')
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

  it('sans écart de plan, pas de sous-section des plans d’EPIC [FEAT-89 AC-2]', () => {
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
