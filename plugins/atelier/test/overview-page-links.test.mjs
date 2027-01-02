import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { isShown } from './helpers-overview-dom.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { linksIn, openPage, rowNameOf, tableReader } from './helpers-overview-table.mjs'
import { followLink, takeEffects } from './helpers-overview-window.mjs'

// The links of the page of the overview: which identifiers lead to a row of its tables, and where in the page.
// `linksIn` gives each link by its text and the name of the row it leads to, and fails without a target.

const DELIVERED = { status: 'done', step: 'done', closed: true }
const FOLLOW_UPS_UNAVAILABLE = { unavailable: [{ section: 'followUps', reason: 'no-reference-branch' }] }

const followUpOf = (id, text, by = []) => ({ id, origin: id.split('/')[0], text, state: by.length ? 'in-progress' : 'open', closedAt: '2026-11-20', by })
const bypassOf = (reason, workItems = []) => ({ worktree: '.', branch: 'main', reason, at: '2026-12-01T09:00:00Z', checkedOut: 'main', workItems, forgotten: null })
const commitOf = (subject) => ({ repository: 'project', hash: 'a'.repeat(40), committedAt: '2026-12-02T10:00:00.000Z', author: 'Zoé', subject })
const problemsOf = (fields) => ({ ...modelOf().problems, ...fields })
const historyOf = (fields) => ({ ...modelOf().history, ...fields })

const workItemsOf = (document) => tableReader(document, 'Identifiant')
const followUpsOf = (document) => tableReader(document, 'Suite')

function sectionOf(document, title) {
  const heading = [...document.querySelectorAll('h2')].find((candidate) => candidate.textContent === title)
  return heading.closest('section')
}

// FEAT-900 and EPIC-99 are absent from the model; the branch of FEAT-20 bears the name of a work item.
const WORK_ITEMS = [
  workItemOf('FEAT-20', {
    title: 'Reprise de FEAT-86',
    parent: ['EPIC-7', 'EPIC-99'],
    branch: 'FEAT-86',
    state: 'blocked',
    step: 'plan',
    causes: [{ cause: 'not-done', dependency: 'FEAT-8', status: 'signed' }, { cause: 'not-found', dependency: 'FEAT-900' }],
  }),
  workItemOf('FEAT-8', { title: 'Couleurs' }),
  workItemOf('FEAT-86', { title: 'Compteurs' }),
  workItemOf('EPIC-7', { title: 'Vue exploitable', step: 'epic-children' }),
  workItemOf('FIX-5', { ...DELIVERED, title: 'Affichage', parent: ['EPIC-7'] }),
  workItemOf('TEC-1', { ...DELIVERED, title: 'Durée des tests' }),
]
const FOLLOW_UPS = [
  followUpOf('FIX-5/F1', 'comparer avec FEAT-86 et TEC-1/F2'),
  followUpOf('TEC-1/F2', 'mesurer', [{ id: 'FEAT-20', state: 'blocked', branches: ['FEAT-86'] }, { id: 'FEAT-900', state: 'in-progress', branches: [] }]),
]

// A page with links everywhere: tables, warnings, inconsistencies, history and relations.
const COMPLETE = modelOf({
  workItems: WORK_ITEMS,
  followUps: FOLLOW_UPS,
  relations: [
    { source: 'FEAT-20', relation: 'parent', target: 'EPIC-7', targetKnown: true },
    { source: 'FEAT-20', relation: 'depends-on', target: 'FEAT-900', targetKnown: false },
    { source: 'FEAT-20', relation: 'origin', target: 'TEC-1', followUp: 'F2', targetKnown: true },
  ],
  ready: {
    ...modelOf().ready,
    warnings: [{ code: 'base-fallback', id: 'FEAT-8', reason: 'parent-not-found', parent: 'EPIC-99' }],
  },
  problems: problemsOf({
    duplicates: [{ kind: 'same-tree', id: 'FEAT-86', directories: ['docs/work-items/FEAT-86-a', 'docs/work-items/FEAT-86-b'], locations: [null] }],
    stale: [{ id: 'FEAT-8', lastCommitAt: '2026-11-20T10:00:00.000Z', stale: true }, { id: 'FEAT-20', code: 'branch-not-found' }],
    bypasses: [bypassOf('urgence', ['FEAT-86', 'FEAT-900'])],
    epicPlans: [{ epic: 'EPIC-7', code: 'cited-twice', workItem: 'FEAT-20', orders: [1, 3] }],
  }),
  history: historyOf({
    workItems: [{
      id: 'FEAT-20',
      decisions: [],
      bypasses: [{ commit: commitOf('fix: essai'), reasons: ['attente de FEAT-8'] }],
      commits: [commitOf('feat(page): [FEAT-20] suite TEC-1/F2')],
    }],
    unattachedBypasses: [{ commit: commitOf('chore: essai'), reasons: ['voir FIX-5'] }],
  }),
})

describe('page of the overview: identifiers of a text that become links', () => {
  const CITATION = 'voir FEAT-86, FEAT-999, feat/FEAT-86-slug et TEC-1/F2'
  const CITING = {
    workItems: [workItemOf('FEAT-86'), workItemOf('TEC-1', DELIVERED), workItemOf('FIX-5', DELIVERED)],
    problems: problemsOf({ bypasses: [bypassOf(CITATION)] }),
    history: historyOf({ workItems: [{ id: 'FIX-5', decisions: [], bypasses: [], commits: [commitOf(CITATION)] }] }),
  }
  const citingFollowUp = followUpOf('FIX-5/F1', CITATION)

  it('dans une suite, une incohérence et l’historique, un chantier du modèle et une suite sont des liens vers leur ligne ; un chantier absent et une branche restent du texte [FEAT-143 AC-13]', () => {
    const EXAMPLES = [
      { followUps: [citingFollowUp, followUpOf('TEC-1/F2', 'mesurer')], rowOfFollowUp: 'TEC-1/F2' },
      { followUps: [citingFollowUp], rowOfFollowUp: 'TEC-1' },
    ]

    for (const { followUps, rowOfFollowUp } of EXAMPLES) {
      const document = openPage(modelOf({ ...CITING, followUps }))
      const citingElements = [...document.querySelectorAll('td, li')].filter((element) => element.textContent.includes(CITATION))

      assert.equal(citingElements.length, 3, 'texte cité dans une suite, une incohérence et l’historique')
      for (const element of citingElements) {
        assert.deepEqual(linksIn(element), [['FEAT-86', 'FEAT-86'], ['TEC-1/F2', rowOfFollowUp]], element.textContent)
      }
    }
  })

  // Fails unless each text, given with the links expected in it, is shown as written with these links.
  function assertLinks(examples, workItems) {
    const followUps = examples.map(([text], index) => followUpOf(`FIX-5/F${index + 1}`, text))
    const table = followUpsOf(openPage(modelOf({ workItems, followUps })))

    for (const [index, [text, links]] of examples.entries()) {
      const cell = table.cell(`FIX-5/F${index + 1}`, 'Texte')
      assert.equal(cell.textContent, text)
      assert.deepEqual(linksIn(cell), links, text)
    }
  }

  it('la ponctuation autour d’un identifiant n’empêche pas le lien ; pris dans un nom de fichier ou de branche, un autre mot ou en minuscules, il reste du texte [FEAT-143 AC-13]', () => {
    const toFeat86 = ['FEAT-86', 'FEAT-86']
    const toFeat8 = ['FEAT-8', 'FEAT-8']

    assertLinks([
      ['[FEAT-86] clos', [toFeat86]],
      ['clos (FEAT-86)', [toFeat86]],
      ['Voir FEAT-86. Puis clore.', [toFeat86]],
      ['voir FEAT-86.', [toFeat86]],
      ['"FEAT-86" ou \'FEAT-8\'', [toFeat86, toFeat8]],
      ['FEAT-8 à côté de FEAT-86', [toFeat8, toFeat86]],
      ['FEAT-86, FEAT-8 et encore FEAT-86', [toFeat86, toFeat8, toFeat86]],
      ['FEAT-860', []],
      ['FEAT-86.md', []],
      ['FEAT-86/spec.md', []],
      ['docs/FEAT-86', []],
      ['wip-FEAT-86', []],
      ['wip_FEAT-86', []],
      ['FEAT-86-slug', []],
      ['FEAT-86_essai', []],
      ['feat-86', []],
    ], [workItemOf('FEAT-8'), workItemOf('FEAT-86')])
  })

  it('une référence de suite est un seul lien : vers la suite, sinon vers son chantier d’origine, sinon du texte [FEAT-143 AC-13]', () => {
    assertLinks([
      ['voir (FIX-5/F3).', [['FIX-5/F3', 'FIX-5/F3']]],
      ['voir TEC-1/F2.', [['TEC-1/F2', 'TEC-1']]],
      ['voir SPIKE-30/F1', []],
    ], [workItemOf('TEC-1', DELIVERED)])
  })
})

describe('page of the overview: places of the links', () => {
  // The links of the table `reader`, by column; a column without any link is left out.
  function linksByColumn(reader) {
    const columns = [...reader.headers.keys()]
    const ids = [...reader.section.querySelectorAll('tbody tr')].map(rowNameOf)
    const entries = columns.map((column) => [column, ids.flatMap((id) => linksIn(reader.cell(id, column)).map(([text]) => `${id} > ${text}`))])

    return Object.fromEntries(entries.filter(([, links]) => links.length > 0))
  }

  it('dans les tableaux, les chantiers cités par toute colonne sauf Identifiant et les noms de branches [FEAT-143 AC-13]', () => {
    const document = openPage(COMPLETE)

    assert.deepEqual(linksByColumn(workItemsOf(document)), {
      Titre: ['FEAT-20 > FEAT-86'],
      EPIC: ['FEAT-20 > EPIC-7', 'FIX-5 > EPIC-7'],
      Causes: ['FEAT-20 > FEAT-8'],
    })
    assert.deepEqual(linksByColumn(followUpsOf(document)), {
      Suite: ['FIX-5/F1 > FIX-5', 'TEC-1/F2 > TEC-1'],
      EPIC: ['FIX-5/F1 > EPIC-7'],
      Texte: ['FIX-5/F1 > FEAT-86', 'FIX-5/F1 > TEC-1/F2'],
      'Traitée par': ['TEC-1/F2 > FEAT-20'],
    })
  })

  it('hors des tableaux des chantiers et des suites, les avertissements, les incohérences, l’historique et le tableau des relations, pas les listes des champs ni le graphe [FEAT-143 AC-13]', () => {
    const document = openPage(COMPLETE)
    const textsOfLinksIn = (element) => linksIn(element).map(([text]) => text)
    const textsOfLinks = (title) => textsOfLinksIn(sectionOf(document, title))
    const historyPanel = document.getElementById('atelier-history')
    const warning = [...document.querySelectorAll('li')].find((item) => item.textContent.startsWith('Attention'))

    assert.deepEqual(linksIn(warning), [['FEAT-8', 'FEAT-8']])
    assert.deepEqual(textsOfLinks('Incohérences').sort(), ['EPIC-7', 'FEAT-20', 'FEAT-20', 'FEAT-8', 'FEAT-86', 'FEAT-86', 'FIX-5'])
    assert.ok(historyPanel, 'panneau de l’historique absent')
    assert.deepEqual(textsOfLinksIn(historyPanel), ['FEAT-20', 'FEAT-86', 'FEAT-8', 'FEAT-20', 'TEC-1/F2'])
    // « FEAT-900 (introuvable) » stays a text.
    assert.deepEqual(textsOfLinks('Relations'), ['FEAT-20', 'EPIC-7', 'FEAT-20', 'FEAT-20', 'TEC-1'])
    assert.equal(document.querySelectorAll('svg a, [role="listbox"] a').length, 0)
  })

  it('chaque lien de la page a une cible qui existe, une section non disponible n’en offrant aucune, et aucun id n’est en double [FEAT-143 AC-13]', () => {
    const EXAMPLES = [
      { fields: {}, rowOfFollowUp: 'TEC-1/F2' },
      { fields: FOLLOW_UPS_UNAVAILABLE, rowOfFollowUp: 'TEC-1' },
    ]

    for (const { fields, rowOfFollowUp } of EXAMPLES) {
      const document = openPage({ ...COMPLETE, ...fields })
      const links = [document.querySelector('main'), document.getElementById('atelier-history')].flatMap(linksIn)
      const ids = [...document.querySelectorAll('[id]')].map((element) => element.getAttribute('id'))

      assert.ok(links.some(([text]) => text === 'TEC-1/F2'), 'aucun lien vers la suite')
      assert.ok(links.some(([text]) => text !== 'TEC-1/F2'), 'aucun lien vers un chantier')
      for (const [text, row] of links) {
        const expectedRow = text === 'TEC-1/F2' ? rowOfFollowUp : text
        assert.equal(row, expectedRow, `ligne du lien « ${text} »`)
      }

      assert.deepEqual(ids.filter((id, index) => ids.indexOf(id) !== index), [])
      assert.deepEqual(ids.filter((id) => !id.startsWith('atelier-')), [], 'id sans le préfixe « atelier- »')
    }
  })

  it('sans la section des chantiers, seules les suites montrées ont des liens [FEAT-143 AC-13]', () => {
    const document = openPage({ ...COMPLETE, unavailable: [{ section: 'workItems', reason: 'index-unreadable' }] })
    const rows = linksIn(document.querySelector('main')).map(([, row]) => row)

    assert.deepEqual([...new Set(rows)], ['TEC-1/F2'])
  })
})

describe('page of the overview: links in trapped texts', () => {
  it('un titre, une suite, une branche et un en-tête illisible piégés se lisent tels quels, avec leurs liens, et rien n’est interprété [FEAT-143 AC-16]', () => {
    const trap = '</script> "FEAT-86" & <FEAT-86> &amp; <img src=x onerror="FEAT-86">'
    const links = [['FEAT-86', 'FEAT-86'], ['FEAT-86', 'FEAT-86'], ['FEAT-86', 'FEAT-86']]
    const model = modelOf({
      workItems: [
        workItemOf('FEAT-20', { title: trap, branch: trap, step: 'unreadable', unreadable: { file: 'spec.md', key: 'slice', value: trap } }),
        workItemOf('FEAT-86'),
      ],
      followUps: [followUpOf('FIX-5/F1', trap)],
    })
    const document = openPage(model)
    const workItems = workItemsOf(document)
    const followUps = followUpsOf(document)
    const progress = workItems.cell('FEAT-20', 'Avancement')

    for (const cell of [workItems.cell('FEAT-20', 'Titre'), followUps.cell('FIX-5/F1', 'Texte')]) {
      assert.equal(cell.textContent, trap)
      assert.deepEqual(linksIn(cell), links)
    }
    assert.ok(progress.textContent.includes(trap), progress.textContent)
    assert.deepEqual(linksIn(progress), links)
    assert.equal(workItems.cell('FEAT-20', 'Branche').textContent, trap)

    assert.equal(document.querySelectorAll('img, [onerror]').length, 0)
    assert.equal(renderOverviewPage(model).split('</script>').length - 1, 2, 'le modèle embarqué et le script de la page')
  })
})

describe('page of the overview: links beside the script', () => {
  it('sans le script, les liens sont là et chacun mène à une ligne montrée, même close [FEAT-143 AC-17]', () => {
    const document = openPage(COMPLETE, { withScript: false })
    const links = [...document.querySelectorAll('a')].filter(isShown)

    assert.deepEqual(linksIn(document.querySelector('main')), linksIn(openPage(COMPLETE).querySelector('main')))
    assert.ok(links.some((link) => link.textContent === 'FIX-5'), 'aucun lien vers un chantier clos')
    for (const link of links) {
      takeEffects(document)
      followLink(link)
      assert.equal(takeEffects(document).scrolled.length, 1, `cible de « ${link.textContent} » masquée`)
    }
  })

  it('une cellule avec des liens se trie et se cherche comme son texte [FEAT-143 AC-13]', () => {
    const titles = { 'FEAT-1': 'FEAT-100, revue', 'FEAT-2': 'FEAT-86(relecture)', 'FEAT-3': 'FEAT-9 : revue' }
    const cited = ['FEAT-9', 'FEAT-86', 'FEAT-100'].map((id) => workItemOf(id, { title: 'Zone' }))
    const workItems = [...Object.entries(titles).map(([id, title]) => workItemOf(id, { title })), ...cited]
    const table = workItemsOf(openPage(modelOf({ workItems })))
    assert.deepEqual(['FEAT-1', 'FEAT-2', 'FEAT-3'].map((id) => linksIn(table.cell(id, 'Titre')).length), [1, 1, 1])

    table.sortBy('Titre')
    assert.deepEqual(table.shownIds().slice(0, 3), ['FEAT-3', 'FEAT-2', 'FEAT-1'])

    for (const [query, ids] of [['revue', ['FEAT-3', 'FEAT-1']], ['relecture', ['FEAT-2']], ['feat-100', ['FEAT-1', 'FEAT-100']]]) {
      table.search(query)
      assert.deepEqual(table.shownIds(), ids, `recherche « ${query} »`)
    }
  })
})
