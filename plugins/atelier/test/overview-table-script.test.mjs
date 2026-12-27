import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

// Sort and search of the tables of the overview page: the rules that the page applies when a header is
// clicked or words are typed, tested under node.

// Without the module, each test fails on the function that it calls. An error inside the module is
// reported by architecture-embedded-scripts.test.mjs, which loads it without a catch.
const { matchesWords, nextSort, normalize, sortRows } = await import('../lib/overview-table-script.mjs').catch(() => ({}))

// The rows of a table whose default order is the one of `valuesOfRows`.
const rowsOf = (valuesOfRows) => valuesOfRows.map((values, position) => ({ position, values }))
const positionsOf = (rows) => rows.map((row) => row.position)

// Clicks on the headers of `columns` in turn, as the page does: each click sorts the rows as the previous
// one left them. Returns the positions of the rows after each click.
function ordersAfterClicks(rows, columns) {
  const orders = []
  let sort = null
  let shownRows = rows

  for (const column of columns) {
    sort = nextSort(sort, column)
    shownRows = sortRows(shownRows, sort)
    orders.push(positionsOf(shownRows))
  }

  return orders
}

describe('sort of a table by its headers', () => {
  // Default order: FEAT-86 (no lot), FEAT-9 (lot 10), TEC-10 (lot 2).
  const IDS = ['FEAT-86', 'FEAT-9', 'TEC-10']
  const rows = rowsOf([{ id: 86, lot: null }, { id: 9, lot: 10 }, { id: 10, lot: 2 }])
  const idsAfterClicks = (columns) => ordersAfterClicks(rows, columns).map((positions) => positions.map((position) => IDS[position]))

  it('par Identifiant : ordre des numéros, puis inverse, puis ordre par défaut, puis de nouveau croissant [FEAT-143 AC-8]', () => {
    assert.deepEqual(idsAfterClicks(['id', 'id', 'id', 'id']), [
      ['FEAT-9', 'TEC-10', 'FEAT-86'],
      ['FEAT-86', 'TEC-10', 'FEAT-9'],
      ['FEAT-86', 'FEAT-9', 'TEC-10'],
      ['FEAT-9', 'TEC-10', 'FEAT-86'],
    ])
  })

  it('par Lot : ordre des numéros, les vides à la fin dans les deux sens, puis ordre par défaut [FEAT-143 AC-8]', () => {
    assert.deepEqual(idsAfterClicks(['lot', 'lot', 'lot']), [
      ['TEC-10', 'FEAT-9', 'FEAT-86'],
      ['FEAT-9', 'TEC-10', 'FEAT-86'],
      ['FEAT-86', 'FEAT-9', 'TEC-10'],
    ])
  })

  it('une autre colonne repart en croissant, quel que soit le sens de la précédente [FEAT-143 AC-8]', () => {
    assert.deepEqual(idsAfterClicks(['id', 'lot', 'lot', 'id']), [
      ['FEAT-9', 'TEC-10', 'FEAT-86'],
      ['TEC-10', 'FEAT-9', 'FEAT-86'],
      ['FEAT-9', 'TEC-10', 'FEAT-86'],
      ['FEAT-9', 'TEC-10', 'FEAT-86'],
    ])
  })

  it('le tri qui rend l’ordre par défaut vaut null, comme à l’ouverture de la page [FEAT-143 AC-8]', () => {
    const ascending = nextSort(null, 'id')
    const descending = nextSort(ascending, 'id')

    assert.equal(nextSort(descending, 'id'), null)
  })

  it('les textes se trient sans tenir compte de la casse ni des accents [FEAT-143 AC-8]', () => {
    const titles = ['Zone', 'Écran', null, 'aide', 'éclair', 'Eau']
    const titleRows = rowsOf(titles.map((title) => ({ title })))
    const [ascending, descending] = ordersAfterClicks(titleRows, ['title', 'title'])
      .map((positions) => positions.map((position) => titles[position]))

    assert.deepEqual(ascending, ['aide', 'Eau', 'éclair', 'Écran', 'Zone', null])
    assert.deepEqual(descending, ['Zone', 'Écran', 'éclair', 'Eau', 'aide', null])
  })

  it('à égalité, les lignes gardent l’ordre par défaut dans les deux sens [FEAT-143 AC-8]', () => {
    const numberRows = rowsOf([{ rank: 1 }, { rank: null }, { rank: 0 }, { rank: 1 }, { rank: null }, { rank: 0 }])
    const textRows = rowsOf([{ title: 'Été' }, { title: 'ete' }, { title: 'ETE' }])
    // Sorted by id first, which breaks the default order: a stable sort alone does not restore it.
    const resortedRows = rowsOf([{ id: 3, rank: 1 }, { id: 1, rank: 1 }, { id: 2, rank: null }, { id: 0, rank: null }])

    assert.deepEqual(ordersAfterClicks(numberRows, ['rank', 'rank']), [[2, 5, 0, 3, 1, 4], [0, 3, 2, 5, 1, 4]])
    assert.deepEqual(ordersAfterClicks(textRows, ['title', 'title']), [[0, 1, 2], [0, 1, 2]])
    assert.deepEqual(ordersAfterClicks(resortedRows, ['id', 'rank', 'rank']), [[3, 1, 2, 0], [0, 1, 2, 3], [0, 1, 2, 3]])
  })

  it('trier rend une nouvelle liste et laisse la liste d’origine intacte [FEAT-143 AC-8]', () => {
    const shownRows = [rows[2], rows[0], rows[1]]

    for (const sort of [nextSort(null, 'id'), null]) {
      const sortedRows = sortRows(shownRows, sort)

      assert.notEqual(sortedRows, shownRows)
      assert.deepEqual(positionsOf(shownRows), [2, 0, 1])
    }
  })
})

describe('search of words in a row', () => {
  // Fails with the text and the query of the example that is judged wrong.
  function assertSearch(examples) {
    for (const { query, text, found } of examples) {
      const verdict = found ? 'trouve' : 'ne trouve pas'
      assert.equal(matchesWords(text, query, normalize), found, `« ${query} » ${verdict} « ${text} »`)
    }
  }

  it('chaque mot tapé doit commencer un mot de la ligne, dans n’importe quel ordre [FEAT-143 AC-11]', () => {
    assertSearch([
      { query: 'revue shell', text: 'Shells lancés par les revues', found: true },
      { query: 'revue shell', text: 'PowerShell et revue', found: false },
      { query: 'revue shell', text: 'Revue du plan', found: false },
    ])
  })

  it('ni la casse ni les accents ne comptent, dans la recherche comme dans la ligne [FEAT-143 AC-11]', () => {
    assertSearch([
      { query: 'reference', text: 'Branche de référence', found: true },
      { query: 'RÉFÉRENCE', text: 'Branche de reference', found: true },
    ])
  })

  it('tout caractère autre qu’une lettre ou un chiffre sépare deux mots de la ligne [FEAT-143 AC-11]', () => {
    assertSearch([
      { query: '143', text: 'FEAT-143 Tableaux exploitables', found: true },
      { query: 'ensemble', text: "Tableaux de la vue d'ensemble", found: true },
      { query: 'ensemble', text: 'Tableaux de la vue d’ensemble', found: true },
      { query: 'commit', text: 'Clé tests_commit', found: true },
      { query: 'uvre', text: 'Mise en œuvre', found: false },
    ])
  })

  it('un numéro cherché ne retient que les lignes qui le portent [FEAT-143 AC-11]', () => {
    assertSearch([
      { query: '143', text: 'FEAT-143 Tableaux exploitables', found: true },
      { query: '143', text: 'FEAT-86 Suites ouvertes', found: false },
      { query: 'FEAT-143', text: 'FEAT-86 Suites ouvertes', found: false },
    ])
  })

  it('la ponctuation de la recherche sépare ses mots et ne se cherche pas [FEAT-143 AC-11]', () => {
    assertSearch([
      { query: 'FEAT-143', text: 'FEAT-143 Tableaux exploitables', found: true },
      { query: 'FEAT-143', text: 'FIX-143 Tableaux exploitables', found: false },
      { query: "d'ensemble", text: 'Tableaux de la vue d’ensemble', found: true },
      { query: '(revue), shell ?', text: 'Revue du shell', found: true },
    ])
  })

  it('une recherche sans aucun mot retient toutes les lignes [FEAT-143 AC-11]', () => {
    assertSearch([
      { query: '', text: 'Revue du plan', found: true },
      { query: '   ', text: 'Revue du plan', found: true },
      { query: ' - ?', text: 'Revue du plan', found: true },
      { query: '', text: '', found: true },
    ])
  })
})
