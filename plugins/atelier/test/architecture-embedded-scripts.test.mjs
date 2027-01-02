import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { describe, it } from 'node:test'
import vm from 'node:vm'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { modelOf, pageScripts } from './helpers-overview-page.mjs'
import { workItemOf } from './helpers-overview-page.mjs'
import { activityOf, commitOf, historyModelOf, historyReader } from './helpers-overview-history.mjs'
import { click, clickWithMouse, isShown } from './helpers-overview-dom.mjs'
import { focusOn, hover, popupContent, popupOf, pressKey } from './helpers-overview-popup.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'
import { tabsReader } from './helpers-overview-tabs.mjs'
import { browserStorage, goBack } from './helpers-overview-window.mjs'
import { readSource } from './helpers.mjs'

// Rules of the JavaScript embedded in the overview page (ADR 0034): it comes from the modules
// `lib/*-script.mjs` only, embedded function by function; such a module imports nothing, and each function
// that it exports runs alone, in a browser. The checks are plain functions, shown failing on fabricated examples.

const libDirectory = new URL('../lib/', import.meta.url)
const embeddedModules = new Map()

for (const file of readdirSync(libDirectory).filter((name) => name.endsWith('-script.mjs'))) {
  const url = new URL(file, libDirectory)
  embeddedModules.set(file, { source: readFileSync(url, 'utf8'), exported: await import(url) })
}

// One example for each exported function, by module: it calls the function that it is given and returns what
// is to compare, its result or its effects. `exported`: the exports of the module, for the arguments.
const DAYS = { first: '2026-12-01T12:00:00.000Z', tenth: '2026-12-10T12:00:00.000Z', last: '2026-12-31T12:00:00.000Z' }
const RELATIONS = [
  { source: 'FEAT-20', relation: 'depends-on', target: 'FEAT-9', targetKnown: true },
  { source: 'FEAT-20', relation: 'origin', target: 'FIX-23', followUp: 'F2', targetKnown: true },
  { source: 'FIX-23', relation: 'replaces', target: 'FEAT-9', targetKnown: true },
]
const EXAMPLES = {
  'overview-choices-script.mjs': {
    startChoices: (startChoices) => {
      // The list follows the rule of words of the tables, whose script filters the rows on what the field holds.
      const rowsHelpers = embeddedModules.get('overview-rows-script.mjs').exported
      // The field of the relations is not in the frame of a column, which another module opens.
      const relations = ['FEAT-91', 'FEAT-92', 'TEC-101'].map((source) => ({ source, relation: 'depends-on', target: 'FIX-8', targetKnown: true }))
      const document = openPage(modelOf({ relations }), { withScript: false })
      const table = tableReader(document, 'Chantier')
      embeddedModules.get('overview-table-script.mjs').exported.startTable(table.section.querySelector('[data-table]'), rowsHelpers)
      startChoices(document, rowsHelpers)

      const choices = table.choicesOf('Chantier ou chantier lié')
      const actions = [
        () => choices.pressArrow(),
        () => choices.type('feat-9'),
        () => pressKey(document, 'ArrowDown'),
        () => pressKey(document, 'Enter'),
        () => choices.type('tec'),
        () => pressKey(document, 'Escape'),
        () => choices.pressArrow(),
        () => choices.choose('TEC-101'),
      ]
      return actions.map((act) => {
        act()
        return { choices: choices.shownIds(), active: choices.activeId(), typed: choices.field.value, rows: table.shownIds() }
      })
    },
  },
  'overview-column-filters-script.mjs': {
    startColumnFilters: (startColumnFilters) => {
      const workItems = [workItemOf('FEAT-20', { parent: ['EPIC-1'] })]
      const document = openPage(modelOf({ workItems }), { withScript: false })
      startColumnFilters(document)

      const table = tableReader(document, 'Identifiant')
      const fields = ['Chantier', 'EPIC'].map(table.suggestionField)
      const actions = [
        () => clickWithMouse(table.filterButton('Identifiant')),
        () => clickWithMouse(table.filterButton('EPIC')),
        () => pressKey(document, 'Escape'),
        () => clickWithMouse(table.filterButton('EPIC')),
        () => clickWithMouse(document.querySelector('h2')),
      ]
      return actions.map((act) => {
        act()
        return { shown: fields.map(isShown), focused: fields.indexOf(document.activeElement) }
      })
    },
  },
  'overview-favorites-script.mjs': {
    startFavorites: (startFavorites) => {
      const workItems = ['FEAT-20', 'FEAT-9'].map((id) => workItemOf(id))
      const storage = browserStorage()
      // Starts the stars of the page, presses the one of `id`, and returns the starred work items.
      const starredAfterPressing = (id) => {
        const document = openPage(modelOf({ workItems }), { withScript: false, storage })
        startFavorites(document)
        const table = tableReader(document, 'Identifiant')
        const starOf = (workItemId) => table.cell(workItemId, 'Favoris').querySelector('button[aria-pressed]')

        click(starOf(id))
        return workItems.map((item) => item.id).filter((workItemId) => starOf(workItemId).getAttribute('aria-pressed') === 'true')
      }

      return ['FEAT-20', 'FEAT-9', 'FEAT-20'].map(starredAfterPressing)
    },
  },
  'overview-history-script.mjs': {
    startHistoryPanel: (startHistoryPanel) => {
      const ids = ['FEAT-20', 'FIX-23']
      const activities = ids.map((id) => activityOf(id, { commits: [commitOf(DAYS.first)] }))
      const model = historyModelOf({ workItems: activities }, { workItems: ids.map((id) => workItemOf(id)) })
      const document = openPage(model, { withScript: false })
      startHistoryPanel(document)

      const history = historyReader(document)
      const actions = [
        () => history.pressButtonOf('FEAT-20'),
        () => history.pressButtonOf('FIX-23'),
        () => pressKey(document, 'Escape'),
        () => history.pressButtonOf('FEAT-20'),
        () => history.close(),
      ]
      return actions.map((act) => {
        act()
        return { ids: history.shownIds(), focused: document.activeElement.textContent }
      })
    },
  },
  'overview-popup-script.mjs': {
    relationsOf: (relationsOf) => ['FEAT-20', 'FEAT-9', 'FIX-23', 'TEC-1'].map((id) => relationsOf(RELATIONS, id)),
    startPopup: (startPopup, helpers) => {
      const workItems = ['FEAT-20', 'FEAT-9', 'FIX-23'].map((id) => workItemOf(id))
      const document = openPage(modelOf({ workItems, relations: RELATIONS }), { withScript: false })
      startPopup(document, RELATIONS, helpers)

      const table = tableReader(document, 'Identifiant')
      const [first, second] = ['FEAT-20', 'FEAT-9'].map((id) => table.cell(id, 'Identifiant').querySelector('[aria-describedby]'))
      const actions = [
        () => focusOn(first),
        () => hover(second),
        () => hover(document.querySelector('h2')),
        () => pressKey(document, 'Escape'),
      ]
      return actions.map((act) => {
        act()
        return popupContent(popupOf(first))
      })
    },
  },
  'overview-script.mjs': {
    isStale: (isStale) => [isStale(DAYS.first, DAYS.last, 14), isStale(DAYS.tenth, DAYS.last, 30)],
    haltedWorkItems: (haltedWorkItems) => {
      const stale = [{ id: 'FEAT-1', lastCommitAt: DAYS.tenth }, { id: 'FEAT-2', lastCommitAt: DAYS.first }, { id: 'FEAT-3', code: 'branch-not-found' }]
      return haltedWorkItems(stale, 14, DAYS.last)
    },
    markHalted: (markHalted) => {
      const stale = [{ id: 'FEAT-1', lastCommitAt: DAYS.tenth }, { id: 'FEAT-2', lastCommitAt: DAYS.last }, { id: 'FEAT-3', code: 'branch-not-found' }]
      const document = openPage(modelOf({ problems: { ...modelOf().problems, stale } }), { withScript: false })

      markHalted(document, [{ id: 'FEAT-1', lastCommitAt: DAYS.tenth, age: 21 }], { before: 'arrêt : ', after: ' jours' })
      return tableReader(document, 'Chantier').shownRows()
    },
  },
  'overview-rows-script.mjs': {
    normalize: (normalize) => normalize(' Référence '),
    matchesWords: (matchesWords, { normalize }) => ['revue shell', 'plan', ''].map((query) => matchesWords('Shells et revues', query, normalize)),
    matchesIdentifier: (matchesIdentifier, helpers) => {
      const origins = [['TEC-1', 'Durée des contrôles'], ['TEC-101', 'Mesure de la page']]
      const queries = ['TEC-1', 'tec-1', 'tec-10', '101', 'mesure', '']
      return queries.map((query) => origins.map(([id, title]) => matchesIdentifier(id, title, query, helpers)))
    },
    nextSort: (nextSort) => {
      const ascending = nextSort(null, 'lot')
      const descending = nextSort(ascending, 'lot')
      return [ascending, descending, nextSort(descending, 'lot'), nextSort(descending, 'title')]
    },
    sortRows: (sortRows, { nextSort }) => {
      const rows = [{ lot: 10, title: 'Été' }, { lot: null, title: 'ete' }, { lot: 2, title: null }, { lot: 2, title: 'Aide' }]
        .map((values, position) => ({ position, values }))
      const sorts = ['lot', 'title'].flatMap((column) => [nextSort(null, column), nextSort(nextSort(null, column), column)])
      return [null, ...sorts].map((sort) => sortRows(rows, sort))
    },
    isRowShown: (isRowShown, helpers) => {
      // By name of field: what a row names, and what is typed.
      const epics = [['EPIC-1', 'Vue'], ['EPIC-2', 'Page']]
      const open = { filterValues: { favorite: [], state: ['ready', 'open'], type: ['FEAT'] }, searchedText: 'FEAT-1 Revue', named: { workItem: [['FEAT-1', 'Revue']], epic: epics } }
      const closed = { filterValues: { favorite: ['yes'], state: ['delivered'], type: ['FIX'] }, searchedText: 'FIX-2 Revue', named: { workItem: [['FIX-2', 'Revue']], epic: epics } }
      const noFilter = { filters: { favorite: [], state: [], type: [] }, query: '', typed: { workItem: '', epic: '' } }
      const displays = [
        noFilter,
        { ...noFilter, query: 'revue' },
        ...[{ workItem: 'FIX-2' }, { epic: 'page' }].map((typed) => ({ ...noFilter, typed: { ...noFilter.typed, ...typed } })),
        ...[{ favorite: ['yes'] }, { state: ['open'] }, { state: ['ready', 'delivered'] }, { type: ['FIX'] }].map((filter) => ({ ...noFilter, filters: { ...noFilter.filters, ...filter } })),
      ]
      return displays.map((display) => [open, closed].map((row) => isRowShown(row, display, helpers)))
    },
  },
  'overview-table-script.mjs': {
    startTable: (startTable) => {
      const workItems = [workItemOf('FEAT-20', { parent: ['EPIC-1'], lot: 2 }), workItemOf('FEAT-9'), workItemOf('FIX-23', { status: 'done' })]
      const document = openPage(modelOf({ workItems }), { withScript: false })
      // Opens the frame of the field « EPIC », which filters the rows.
      embeddedModules.get('overview-column-filters-script.mjs').exported.startColumnFilters(document)
      startTable(document.querySelector('[data-table]'), embeddedModules.get('overview-rows-script.mjs').exported)

      const table = tableReader(document, 'Identifiant')
      const actions = [
        () => table.sortBy('Lot'),
        () => table.sortBy('Lot'),
        () => table.clickCounter('Livré'),
        () => table.clickCounter('En cours'),
        () => table.clickCounter('Ouverts'),
        () => table.clickCounter('FEAT'),
        () => table.typeIn('EPIC', 'EPIC-1'),
        () => table.search('zzz'),
        () => table.reset(),
      ]
      return actions.map((act) => {
        act()
        return { ids: table.shownIds(), result: table.result(), sorts: table.sorts(), pressed: table.pressedCounters() }
      })
    },
  },
  'overview-tabs-script.mjs': {
    startTabs: (startTabs) => {
      const document = openPage(modelOf(), { withScript: false })
      startTabs(document)

      const tabs = tabsReader(document)
      const actions = [
        () => tabs.open('Relations'),
        () => pressKey(document, 'ArrowRight'),
        () => tabs.open('Incohérences'),
        () => goBack(document),
      ]
      return actions.map((act) => {
        act()
        return { shown: tabs.shownSections(), selected: tabs.selectedTabs(), focused: tabs.focusedTab() }
      })
    },
  },
}

// The import statements, dynamic imports, `import.meta` and re-exports of `source`, one entry each.
function importsOf(source) {
  const tokens = readSource(source).filter(({ type, text }) => type !== 'comment' && text.trim() !== '')
  return tokens
    .filter(({ type, text }, index) => type === 'code' && (text === 'import' || (text === 'from' && tokens[index + 1]?.type === 'string' && tokens[index - 1]?.text !== '.')))
    .map(({ text, line }) => `${text}, ligne ${line}`)
}

// `fn` declared again from its text, as the page does, in a context with the built-ins of the language only.
function rebuiltAlone(fn) {
  const context = vm.createContext({})
  vm.runInContext(String(fn), context)
  return vm.runInContext(fn.name, context)
}

// What makes `fn` unable to run alone on `example`, or null. The results are compared as JSON: those of
// the rebuilt function belong to another context.
function standaloneProblem(fn, example, exported) {
  const expected = JSON.stringify(example(fn, exported))

  try {
    const observed = JSON.stringify(example(rebuiltAlone(fn), exported))
    return observed === expected ? null : `${fn.name} rend seule ${observed} au lieu de ${expected}`
  } catch (error) {
    return `${fn.name} ne s’exécute pas seule : ${error.message}`
  }
}

// The declarations that `code` makes at its root, once the text of each of `functions` is taken out.
function otherDeclarations(code, functions) {
  const remainder = functions.reduce((text, fn) => text.replaceAll(String(fn), () => ''), code)
  return remainder.match(/^(?:async\s+function|function|class|const|let|var)\s.*$/gm) ?? []
}

describe('JavaScript embarqué dans la page', () => {
  it('aucun module embarqué n’importe quoi que ce soit [FEAT-143 AC-18]', () => {
    const problems = [...embeddedModules].flatMap(([file, { source }]) => importsOf(source).map((found) => `${file} : ${found}`))

    assert.deepEqual(problems, [])
  })

  it('chaque fonction exportée a son exemple et rend, seule et sans API de node, le même résultat [FEAT-143 AC-18]', () => {
    const exportedNames = [...embeddedModules].flatMap(([file, { exported }]) => Object.keys(exported).map((name) => `${file} › ${name}`))
    const exampleNames = Object.entries(EXAMPLES).flatMap(([file, examples]) => Object.keys(examples).map((name) => `${file} › ${name}`))
    assert.deepEqual(exportedNames.sort(), exampleNames.sort(), 'fonctions exportées par lib/*-script.mjs, et celles qui ont un exemple dans EXAMPLES')

    const problems = [...embeddedModules].flatMap(([file, { exported }]) => {
      return Object.entries(EXAMPLES[file]).map(([name, example]) => standaloneProblem(exported[name], example, exported))
    })
    assert.deepEqual(problems.filter((problem) => problem !== null), [])
  })

  it('hors des fonctions de ces modules, le script de la page ne déclare rien à sa racine [FEAT-143 AC-18]', () => {
    const code = pageScripts(renderOverviewPage(modelOf())).join('\n')
    const functions = [...embeddedModules.values()].flatMap(({ exported }) => Object.values(exported))

    assert.ok(functions.some((fn) => code.includes(String(fn))), 'aucune fonction de lib/*-script.mjs dans le script de la page')
    assert.deepEqual(otherDeclarations(code, functions), [])
  })
})

describe('contrôles du JavaScript embarqué', () => {
  it('un import, un import dynamique et une réexportation sont signalés, pas un commentaire ni une chaîne [FEAT-143 AC-18]', () => {
    assert.deepEqual(importsOf("import { a } from './a.mjs'"), ['import, ligne 1', 'from, ligne 1'])
    assert.deepEqual(importsOf("function f() {\n  return import('./a.mjs')\n}"), ['import, ligne 2'])
    assert.deepEqual(importsOf("export {\n  a,\n} from './a.mjs'"), ['from, ligne 3'])
    assert.deepEqual(importsOf("// import './a.mjs'\nconst a = \"import './a.mjs'\""), [])
  })

  it('une fonction qui dépend de son module ou d’une API de node, ou qui n’a pas de déclaration, est signalée [FEAT-143 AC-18]', () => {
    const limit = 3
    function belowLimit(value) {
      return value < limit
    }
    function currentDirectory() {
      return process.cwd()
    }
    function double(value) {
      return value * 2
    }
    const triple = (value) => value * 3
    const callWithTwo = (fn) => fn(2)

    assert.match(standaloneProblem(belowLimit, callWithTwo), /limit is not defined/)
    assert.match(standaloneProblem(currentDirectory, callWithTwo), /process is not defined/)
    assert.match(standaloneProblem(triple, callWithTwo), /triple is not defined/)
    assert.equal(standaloneProblem(double, callWithTwo), null)
  })

  it('une déclaration ajoutée au script de la page est signalée [FEAT-143 AC-18]', () => {
    function embedded() {
      return 1
    }
    const start = '(function () {\n  var shown = embedded()\n})()'

    assert.deepEqual(otherDeclarations(`${embedded}\n${start}`, [embedded]), [])
    assert.deepEqual(otherDeclarations(`${embedded}\nfunction added() {}\n${start}`, [embedded]), ['function added() {}'])
  })
})
