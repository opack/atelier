import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { activityOf, assertInOrder, bypassOf, commitOf, historyModelOf, inTimeZone } from './helpers-overview-history.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'
import { problemTabsReader, saysNothingUnattached, UNATTACHED, UNATTACHED_TAB, unattachedText } from './helpers-overview-tabs.mjs'

// What has no work item in the history of the overview page: the table of the sub-tab « Sans chantier » of
// « Incohérences », its counters, its sort and its search. The rest of the history: overview-page-history.test.mjs;
// the frame of the field « Auteur »: overview-page-column-filters.test.mjs.

const TOOLING_COMMIT = commitOf('2026-12-03T10:00:00.000Z', { subject: 'chore: outillage', kind: 'other' })

const pageOf = (fields, modelFields) => renderOverviewPage(historyModelOf(fields, modelFields))

describe('history of the page: what has no work item', () => {
  it('les commits non rattachés, visibles sans déplier, même quand rien d’autre n’est montré ; une phrase quand il n’y en a pas [FEAT-90 AC-16]', () => {
    const workItems = [activityOf('FEAT-20', { commits: [commitOf('2026-12-02T10:00:00.000Z')] })]
    for (const shown of [{ workItems }, {}]) {
      const html = pageOf({ ...shown, unattachedCommits: [TOOLING_COMMIT] })
      assert.match(unattachedText(html), /chore: outillage/)
      assert.equal(saysNothingUnattached(html), false)
    }
    assert.equal(saysNothingUnattached(pageOf({ workItems, unattachedCommits: [] })), true)
  })

  const unattachedBypasses = [bypassOf(commitOf('2026-12-02T10:00:00.000Z', { author: 'Yann' }), 'réparation du serveur')]
  const DUPLICATE = { kind: 'branch', id: 'FIX-42', branches: ['fix/FIX-42-old', 'fix/FIX-42-new'] }
  const withDuplicate = { problems: { ...historyModelOf().problems, duplicates: [DUPLICATE] } }

  it('débrayages et commits se lisent dans leur sous-onglet, sous la phrase qui dit leur période, à part des autres incohérences [FEAT-151 AC-8]', () => {
    const EXAMPLES = [
      { fields: { unattachedBypasses, unattachedCommits: [TOOLING_COMMIT] }, expected: ['chore: outillage', 'réparation du serveur'] },
      { fields: { unattachedBypasses }, expected: ['réparation du serveur'] },
      { fields: { unattachedCommits: [TOOLING_COMMIT] }, expected: ['chore: outillage'] },
    ]

    for (const { fields, expected } of EXAMPLES) {
      for (const html of [pageOf(fields), pageOf(fields, withDuplicate)]) {
        assertInOrder(unattachedText(html), [UNATTACHED, ...expected])
        assert.ok(!unattachedText(html).includes(DUPLICATE.id), unattachedText(html))
      }
    }
  })

  // One line of each type; the bypass comes between two commits of the same day.
  const hashStartingWith = (start) => start.padEnd(40, '0')
  const EVERY_TYPE = {
    unattachedCommits: [
      commitOf('2026-12-07T00:30:00.000Z', { hash: hashStartingWith('e5f6a7b'), subject: 'chore: outillage', author: 'Yann', kind: 'other' }),
      commitOf('2026-12-06T23:30:00.000Z', { hash: hashStartingWith('d4e5f6a'), subject: 'reserve ADR 0086 · Une revue se prouve', author: 'Ada', kind: 'adr-reservation' }),
      commitOf('2026-12-06T00:30:00.000Z', { hash: hashStartingWith('b2c3d4e'), subject: 'reserve FEAT-153 · Titre court', author: 'Ada', kind: 'work-item-reservation' }),
      commitOf('2026-12-04T10:00:00.000Z', { hash: hashStartingWith('a1b2c3d'), subject: 'Merge branch main', author: 'Zoé', kind: 'merge' }),
    ],
    unattachedBypasses: [
      bypassOf(commitOf('2026-12-06T12:00:00.000Z', { hash: hashStartingWith('c3d4e5f'), subject: 'fix: serveur', author: 'Yann' }), 'serveur arrêté', 'essai client'),
    ],
  }
  const OTHER = ['2026-12-07', 'Hors chantier', 'e5f6a7b', 'chore: outillage', 'Yann']
  const ADR_RESERVATION = ['2026-12-06', 'Réservation d’ADR', 'd4e5f6a', 'ADR 0086 : Une revue se prouve', 'Ada']
  const BYPASS = ['2026-12-06', 'Débrayage', 'c3d4e5f', 'serveur arrêté ; essai client', 'Yann']
  const WORK_ITEM_RESERVATION = ['2026-12-06', 'Réservation de chantier', 'b2c3d4e', 'FEAT-153 : Titre court', 'Ada']
  const MERGE = ['2026-12-04', 'Fusion', 'a1b2c3d', 'Merge branch main', 'Zoé']
  const ALL_ROWS = [OTHER, ADR_RESERVATION, BYPASS, WORK_ITEM_RESERVATION, MERGE]
  const openUnattached = () => tableReader(openPage(historyModelOf(EVERY_TYPE)), 'Date')

  it('chacun est une ligne du tableau, avec son jour UTC, son type, l’identifiant court de son commit, sa description et son auteur, débrayages et commits mêlés, du plus récent au plus ancien [FEAT-151 AC-8, AC-28]', () => {
    for (const zone of ['Pacific/Kiritimati', 'America/Los_Angeles']) {
      const table = inTimeZone(zone, openUnattached)

      assert.deepEqual([...table.headers.keys()], ['Date', 'Type', 'Commit', 'Description', 'Auteur'])
      assert.deepEqual(table.shownRows(), ALL_ROWS, zone)
      assert.equal(table.section.querySelectorAll('details').length, 0)
    }
  })

  // The background that the style of the page gives to `pill`: the rules on its classes, in the order of the
  // page; `var(--x)` stands for the value that they give to `--x`.
  function backgroundOf(pill) {
    const style = pill.ownerDocument.querySelector('style').textContent
    const classNames = pill.getAttribute('class').split(' ')
    const isOnPill = (selector) => classNames.some((name) => new RegExp(`\\.${name}(?![\\w-])`).test(selector))

    const rules = [...style.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector]) => isOnPill(selector))
    const declarations = rules.flatMap(([, , body]) => [...body.matchAll(/([\w-]+):([^;]+)/g)])
    const values = new Map(declarations.map(([, property, value]) => [property, value]))

    const background = values.get('background')
    const [, variable] = /^var\((--[\w-]+)\)$/.exec(background) ?? []
    return variable ? values.get(variable) : background
  }

  it('la pastille de chaque type a une couleur qu’aucun autre type n’a [FEAT-151 AC-28]', () => {
    const pills = [...openUnattached().section.querySelectorAll('.pill')]
    const colorByType = new Map(pills.map((pill) => [pill.textContent, backgroundOf(pill)]))
    const colors = [...colorByType.values()]

    assert.deepEqual([...colorByType.keys()], ALL_ROWS.map(([, type]) => type))
    assert.ok(colors.every(Boolean), `type sans couleur : ${JSON.stringify([...colorByType])}`)
    assert.equal(new Set(colors).size, colors.length, `couleur partagée : ${JSON.stringify([...colorByType])}`)
  })

  it('le compteur d’un type ne montre que ses lignes, la recherche celles qui portent les mots, et la date se trie dans les deux sens [FEAT-151 AC-8, AC-28]', () => {
    const table = openUnattached()
    const shownDays = () => table.shownRows().map(([day]) => day)

    for (const row of ALL_ROWS) {
      table.clickCounter(row[1])
      assert.deepEqual(table.shownRows(), [row], row[1])
      table.clickCounter(row[1])
    }
    table.search('revue')
    assert.deepEqual(table.shownRows(), [ADR_RESERVATION])

    table.reset()
    table.sortBy('Date')
    assert.deepEqual(shownDays(), ['2026-12-04', '2026-12-06', '2026-12-06', '2026-12-06', '2026-12-07'])
    table.sortBy('Date')
    assert.deepEqual(shownDays(), ['2026-12-07', '2026-12-06', '2026-12-06', '2026-12-06', '2026-12-04'])
  })

  it('la colonne « Type » se trie dans l’ordre des compteurs, puis dans l’ordre inverse [FEAT-151 AC-57]', () => {
    const table = openUnattached()
    const inCounterOrder = ['Hors chantier', 'Débrayage', 'Réservation de chantier', 'Réservation d’ADR', 'Fusion']
    const shownTypes = () => table.shownRows().map(([, type]) => type)
    assert.deepEqual(table.counters().map(({ label }) => label), inCounterOrder)

    table.sortBy('Type')
    assert.deepEqual(shownTypes(), inCounterOrder)
    table.sortBy('Type')
    assert.deepEqual(shownTypes(), inCounterOrder.toReversed())
  })

  it('un sujet et un auteur de commit qui contiennent du HTML se lisent tels quels, sans rien interpréter [FEAT-151 AC-23]', () => {
    const trap = '</li></ul><img src=x onerror="alert(1)"> & fin'
    const commit = commitOf('2026-12-07T10:00:00.000Z', { subject: `sujet ${trap}`, author: `auteur ${trap}`, kind: 'other' })
    const document = openPage(historyModelOf({ unattachedCommits: [commit] }))
    const text = problemTabsReader(document).sectionOf(UNATTACHED_TAB).textContent

    for (const written of [commit.subject, commit.author]) {
      assert.ok(text.includes(written), `« ${written} » absent ou altéré : ${text}`)
    }
    assert.equal(document.querySelectorAll('img, [onerror]').length, 0)
  })

  it('sans débrayage ni commit sans chantier, une phrase le dit, à côté d’autres incohérences ou non [FEAT-151 AC-8]', () => {
    const workItems = [activityOf('FEAT-20', { commits: [commitOf('2026-12-02T10:00:00.000Z')] })]

    for (const html of [pageOf({ workItems }), pageOf({ workItems }, withDuplicate)]) {
      assert.equal(saysNothingUnattached(html), true, unattachedText(html))
    }
  })
})

describe('history of the page: authors of what has no work item', () => {
  const by = (author, day, subject = 'chore: outillage') => commitOf(`${day}T10:00:00.000Z`, { author, subject, kind: 'other' })
  // In the default order of the table, the most recent first; Zoé Martin only writes the name of another author.
  const MODEL = historyModelOf({
    unattachedCommits: [
      by('eve Roux', '2026-12-07'),
      by('Zoé Martin', '2026-12-06', 'chore: merci Lovelace'),
      by('Ada Lovelace', '2026-12-05'),
      by('Ada Lovelace', '2026-12-03'),
    ],
    unattachedBypasses: [bypassOf(by('émile Petit', '2026-12-04'), 'serveur arrêté')],
  })
  const BY_DEFAULT = ['eve Roux', 'Zoé Martin', 'Ada Lovelace', 'émile Petit', 'Ada Lovelace']

  const open = () => tableReader(openPage(MODEL), 'Date')
  const shownAuthors = (table) => table.shownRows().map((cells) => cells.at(-1))

  it('la colonne « Auteur » se trie par ordre alphabétique, sans tenir compte des accents ni de la casse, puis en sens inverse [FEAT-151 AC-57]', () => {
    const table = open()
    assert.deepEqual(shownAuthors(table), BY_DEFAULT)

    table.sortBy('Auteur')
    assert.deepEqual(shownAuthors(table), ['Ada Lovelace', 'Ada Lovelace', 'émile Petit', 'eve Roux', 'Zoé Martin'])
    table.sortBy('Auteur')
    assert.deepEqual(shownAuthors(table), ['Zoé Martin', 'eve Roux', 'émile Petit', 'Ada Lovelace', 'Ada Lovelace'])
  })

  it('le champ « Auteur » ne retient que les lignes dont l’auteur porte les mots écrits, commits et débrayages ; vidé, il ne filtre plus [FEAT-151 AC-57]', () => {
    const table = open()
    const EXAMPLES = [
      ['lovelace', ['Ada Lovelace', 'Ada Lovelace']],
      ['petit EMILE', ['émile Petit']],
      ['e', ['eve Roux', 'émile Petit']],
      // Read in the row, but not in its author.
      ['outillage', []],
      ['', BY_DEFAULT],
    ]

    for (const [typed, authors] of EXAMPLES) {
      table.typeIn('Auteur', typed)
      assert.deepEqual(shownAuthors(table), authors, `saisie « ${typed} »`)
    }
  })

  it('sa liste propose chaque auteur une fois, par ordre alphabétique, et un choix y écrit le nom entier [FEAT-151 AC-57]', () => {
    const table = open()
    const choices = table.choicesOf('Auteur')

    choices.pressArrow()
    assert.deepEqual(choices.shownTexts(), ['Ada Lovelace', 'émile Petit', 'eve Roux', 'Zoé Martin'])

    // A choice is found by its first word.
    choices.choose('Ada')
    assert.equal(choices.field.value, 'Ada Lovelace')
    assert.deepEqual(shownAuthors(table), ['Ada Lovelace', 'Ada Lovelace'])
  })
})
