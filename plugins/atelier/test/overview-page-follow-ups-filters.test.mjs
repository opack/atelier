import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ALL_IDS, assertShown, displayOf, followUpsInStates, followUpsOf, openFollowUp, openFollowUps } from './helpers-overview-follow-ups.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage } from './helpers-overview-table.mjs'

// Filters and search of the table of the open follow-ups: the script of the page is run on the generated
// page, then the reader chooses and types.

describe('page of the overview: filters of the follow-ups', () => {
  it('les listes proposent les origines et les EPIC présents par numéro, et les deux états, après un choix qui ne filtre pas [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const choicesOf = (label) => table.choices(label).slice(1)

    assert.deepEqual(table.suggestions('Chantier d’origine').map(([id]) => id), ['TEC-1', 'FEAT-9', 'FEAT-14', 'FIX-22', 'SPIKE-30'])
    assert.deepEqual(choicesOf('EPIC'), ['EPIC-5', 'EPIC-12'])
    assert.deepEqual(choicesOf('État').sort(), ['En cours', 'Ouverte'])

    table.choose('État', 'En cours')
    assertShown(table, ['TEC-1/F2', 'FIX-22/F2'])
    table.release('État')
    assertShown(table, ALL_IDS)
  })

  it('la liste des états ne propose que ceux du tableau, chacun une fois [FEAT-151 AC-17]', () => {
    const table = followUpsOf(openPage(modelOf({ followUps: followUpsInStates(['draft', 'ready', 'draft']) })))
    assert.deepEqual(table.choices('État').slice(1).sort(), ['Brouillon', 'Prêt'])

    table.choose('État', 'Brouillon')
    assert.deepEqual(table.shownIds(), ['FIX-1/F1', 'FIX-3/F1'])
  })

  it('origine, EPIC, état et recherche se cumulent, avec le nombre de lignes sur le total [FEAT-143 AC-12]', () => {
    const byOrigin = (table) => table.typeIn('Chantier d’origine', 'FIX-22')
    const byEpic = (table) => table.choose('EPIC', 'EPIC-12')
    const byState = (table) => table.choose('État', 'Ouverte')
    const byWords = (table) => table.search('recherche')
    // Each filter of a group is left out in turn: every one of them counts.
    const EXAMPLES = [
      { filters: [byOrigin, byState, byWords], ids: ['FIX-22/F10'] },
      { filters: [byState, byWords], ids: ['FIX-22/F10', 'FEAT-9/F1', 'FEAT-14/F1'] },
      { filters: [byOrigin, byWords], ids: ['FIX-22/F10', 'FIX-22/F2'] },
      { filters: [byOrigin, byState], ids: ['FIX-22/F10', 'FIX-22/F3'] },
      { filters: [byEpic, byState, byWords], ids: ['FIX-22/F10', 'FEAT-14/F1'] },
      { filters: [byEpic, byWords], ids: ['FIX-22/F10', 'FIX-22/F2', 'FEAT-14/F1'] },
      { filters: [byEpic, byState], ids: ['FIX-22/F10', 'FEAT-14/F1', 'FIX-22/F3'] },
      { filters: [byOrigin, byEpic], ids: ['FIX-22/F10', 'FIX-22/F2', 'FIX-22/F3'] },
    ]

    for (const [index, { filters, ids }] of EXAMPLES.entries()) {
      const table = openFollowUps()
      for (const apply of filters) {
        apply(table)
      }
      assertShown(table, ids, `exemple ${index + 1}`)
    }
  })

  it('la recherche porte sur la référence et le texte, pas sur l’EPIC, l’état, les chantiers qui traitent la suite ni la date [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const EXAMPLES = [
      ['tec-1/f2', ['TEC-1/F2']],
      ['22', ['FIX-22/F10', 'FIX-22/F2', 'FIX-22/F3']],
      ['elargir', ['FEAT-14/F1']],
      ['recherche date', ['FEAT-9/F1']],
      ['epic-12', []],
      ['ouverte', []],
      ['cours', []],
      ['feat-41', []],
      ['origin', []],
      ['2026', []],
      ['inconnue', []],
    ]

    for (const [query, ids] of EXAMPLES) {
      table.search(query)
      assertShown(table, ids, `recherche « ${query} »`)
    }
  })

  it('sans aucune ligne, un texte le dit, sans parler de clos masqués, et disparaît dès qu’une ligne revient [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    assert.equal(table.saysNoResult(), false)

    table.typeIn('Chantier d’origine', 'FIX-22')
    table.choose('EPIC', 'EPIC-5')
    assertShown(table, [])
    assert.equal(table.saysNoResult(), true)
    assert.doesNotMatch(table.section.textContent, /Montrer les clos/)

    table.release('EPIC')
    assert.equal(table.saysNoResult(), false)
  })

  it('la remise à zéro rend l’affichage d’ouverture : filtres, recherche et tri [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const atOpening = displayOf(table)

    table.sortBy('Suite', 'N°')
    table.choose('État', 'Ouverte')
    assertShown(table, ['FEAT-9/F1', 'FEAT-14/F1', 'FIX-22/F3', 'FIX-22/F10', 'SPIKE-30/F1'])
    table.typeIn('Chantier d’origine', 'FIX-22')
    table.choose('EPIC', 'EPIC-12')
    table.search('zone')
    assertShown(table, ['FIX-22/F10'])

    table.reset()
    assert.deepEqual(displayOf(table), atOpening)
  })
})

describe('page of the overview: the field of the origin of the follow-ups', () => {
  const ORIGIN = 'Chantier d’origine'
  // The text of TEC-1/F1 has a word of the title of TEC-101.
  const IDS_AND_TEXTS = [['TEC-101/F1', 'zone'], ['FEAT-9/F1', 'aide'], ['TEC-1/F1', 'mesure'], ['TEC-1/F2', 'couleur']]
  const followUps = IDS_AND_TEXTS.map(([id, text]) => openFollowUp(id, text, '2026-11-20'))
  const workItems = [
    workItemOf('TEC-101', { title: 'Mesure de la page' }),
    workItemOf('FEAT-9', { title: 'Recherche par date' }),
    workItemOf('TEC-1', { title: 'Durée des contrôles' }),
  ]
  const openTable = () => followUpsOf(openPage(modelOf({ workItems, followUps })))

  it('un identifiant ne montre que les suites de ce chantier ; un numéro ou des mots, celles des origines qui les portent ; vidé ou remis à zéro, il ne filtre plus [FEAT-151 AC-20]', () => {
    const table = openTable()
    const all = table.shownIds()
    const EXAMPLES = [
      ['TEC-1', ['TEC-1/F1', 'TEC-1/F2']],
      ['tec-1', ['TEC-1/F1', 'TEC-1/F2']],
      ['TEC-10', []],
      ['TEC-101', ['TEC-101/F1']],
      ['101', ['TEC-101/F1']],
      ['mesure', ['TEC-101/F1']],
      ['tec mesure', ['TEC-101/F1']],
      ['controles duree', ['TEC-1/F1', 'TEC-1/F2']],
      ['zone', []],
      ['', all],
    ]

    for (const [typed, ids] of EXAMPLES) {
      table.typeIn(ORIGIN, typed)
      assert.deepEqual(table.shownIds(), ids, `saisie « ${typed} »`)
    }

    table.typeIn(ORIGIN, 'TEC-1')
    table.reset()
    assert.equal(table.suggestionField(ORIGIN).value, '')
    assert.deepEqual(table.shownIds(), all)
  })

  it('un identifiant sans suite n’en montre aucune, même quand il commence celui d’autres chantiers, que la liste du champ propose toujours [FEAT-151 AC-20]', () => {
    const afterTyping = (followUpIds) => {
      // FEAT-9 is a work item of the page even when no follow-up comes from it.
      const model = modelOf({
        workItems: ['FEAT-9', 'FEAT-91', 'FEAT-92'].map((id) => workItemOf(id)),
        followUps: followUpIds.map((id) => openFollowUp(id, 'texte', '2026-11-20')),
      })
      const table = followUpsOf(openPage(model))
      table.typeIn(ORIGIN, 'feat-9')
      return { rows: table.shownIds(), proposed: table.choicesOf(ORIGIN).shownIds() }
    }

    assert.deepEqual(afterTyping(['FEAT-91/F1', 'FIX-9/F1', 'FEAT-92/F1']), { rows: [], proposed: ['FEAT-91', 'FEAT-92'] })
    assert.deepEqual(afterTyping(['FEAT-91/F1', 'FEAT-9/F1', 'FEAT-92/F1']), { rows: ['FEAT-9/F1'], proposed: ['FEAT-9', 'FEAT-91', 'FEAT-92'] })
  })

  it('ses suggestions donnent chaque origine présente une fois, par numéro, avec son titre [FEAT-151 AC-20]', () => {
    assert.deepEqual(openTable().suggestions(ORIGIN), [
      ['TEC-1', 'Durée des contrôles'],
      ['FEAT-9', 'Recherche par date'],
      ['TEC-101', 'Mesure de la page'],
    ])
  })

  it('un titre qui contient du HTML se lit tel quel dans les suggestions, sans lien ni rien d’interprété [FEAT-151 AC-23]', () => {
    const trap = '"></option></datalist><img src=x onerror="FEAT-9"> & FEAT-9'
    const document = openPage(modelOf({ workItems: [workItemOf('TEC-1', { title: trap }), workItemOf('FEAT-9')], followUps: [openFollowUp('TEC-1/F1', 'mesure', '2026-11-20')] }))

    assert.deepEqual(followUpsOf(document).suggestions(ORIGIN), [['TEC-1', trap]])
    assert.equal(document.querySelectorAll('img, [onerror], [role="listbox"] a').length, 0)
  })
})
