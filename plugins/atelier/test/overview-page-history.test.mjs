import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { documentOf, shownText } from './helpers-overview-dom.mjs'
import { activityOf, assertInOrder, bypassOf, commitOf, commitsTableOf, historyModelOf, inTimeZone, mergeOf, signatureOf, verdictOf } from './helpers-overview-history.mjs'
import { elementWith, foldedBlocks, sectionTitled, unfolded, visibleText, workItemOf, workItemsTable } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'
import { tabsReader } from './helpers-overview-tabs.mjs'

// The history in the page of the overview (FEAT-90): its window in the header of its column, the block of
// each work item, and what has no work item, at the end of « Incohérences ». Rendered from a given model
// (`history` of the contract), without a repository. The column and the panel that show a block:
// overview-page-history-panel.test.mjs.

const PROBLEMS = 'Incohérences'
const UNATTACHED = 'Sans chantier (90 derniers jours)'

const TOOLING_COMMIT = commitOf('2026-12-03T10:00:00.000Z', { subject: 'chore: outillage', kind: 'other' })

const pageOf = (fields, modelFields) => renderOverviewPage(historyModelOf(fields, modelFields))

// The work items that have a block, in order, and the block of one of them.
const blockIds = (html) => [...html.matchAll(/ data-history-of="([^"]*)"/g)].map(([, id]) => id)
const blockOf = (html, id) => elementWith(html, `data-history-of="${id}"`)

// The titles of the parts of « Incohérences », in order.
const problemTitles = (html) => [...sectionTitled(html, PROBLEMS).matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>/gi)].map(([, title]) => visibleText(title))

// What the end of « Incohérences » shows, without unfolding, under the title of what has no work item.
function unattachedText(html) {
  const text = visibleText(unfolded(sectionTitled(html, PROBLEMS)))
  const [, ...afterTitle] = text.split(UNATTACHED)
  assert.equal(afterTitle.length, 1, `« ${UNATTACHED} » attendu une fois : ${text}`)
  return afterTitle[0]
}

// What the page says above the table of the work items, without unfolding.
const textAboveTable = (html) => workItemsTable(unfolded(html)).textAbove

// The window in the header of the column « Historique »: what it shows, and what its title adds on hover.
function windowInHeader(fields) {
  const header = tableReader(openPage(historyModelOf(fields)), 'Identifiant').headers.get('Historique')
  const titled = header.querySelector('[title]')
  assert.ok(titled, `aucun titre au survol dans l’en-tête : ${shownText(header)}`)

  return { shown: shownText(header), onHover: titled.getAttribute('title') }
}

// What the block of FEAT-20 shows without unfolding, when `decision` is its only action.
const decisionText = (decision) => visibleText(unfolded(blockOf(pageOf({ workItems: [activityOf('FEAT-20', { decisions: [decision] })] }), 'FEAT-20')))

const occurrences = (text, part) => text.split(part).length - 1

describe('history of the page: window and counts', () => {
  it('aucune section n’est consacrée à l’historique, dont les bornes se lisent au survol de l’en-tête de sa colonne [FEAT-90 AC-16]', () => {
    const headings = [...pageOf().matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((match) => visibleText(match[1]))
    const place = headings.indexOf(PROBLEMS)
    assert.deepEqual(headings.slice(place), [PROBLEMS, 'Relations', 'À propos'], headings.join(' | '))
    assertInOrder(windowInHeader({}).onHover, ['2026-09-09', '2026-12-08'])
  })

  it('sans aucune action, ni bloc ni nombre de commits non rattachés [FEAT-90 AC-16]', () => {
    const inactive = pageOf()
    assert.deepEqual([blockIds(inactive), problemTitles(inactive)], [[], []])
    assert.doesNotMatch(visibleText(inactive), /non rattaché/i)
    const active = pageOf({ workItems: [activityOf('FEAT-20', { commits: [commitOf('2026-12-02T10:00:00.000Z')] })] })
    assert.deepEqual([blockIds(active), problemTitles(active)], [['FEAT-20'], []], 'pas de bloc « Sans chantier » vide')
    const isolated = pageOf({ unattachedBypasses: [bypassOf(commitOf('2026-12-02T10:00:00.000Z'), 'essai')] })
    assert.match(unattachedText(isolated), /essai/)
  })

  it('les commits non rattachés, visibles sans déplier, même quand rien d’autre n’est montré ; ni eux ni leur titre quand il n’y en a pas [FEAT-90 AC-16]', () => {
    const workItems = [activityOf('FEAT-20', { commits: [commitOf('2026-12-02T10:00:00.000Z')] })]
    for (const shown of [{ workItems }, {}]) {
      assert.match(unattachedText(pageOf({ ...shown, unattachedCommits: [TOOLING_COMMIT] })), /chore: outillage/)
    }
    assert.deepEqual(problemTitles(pageOf({ workItems, unattachedCommits: [] })), [])
  })
})

describe('history of the page: a window set by the project', () => {
  it('le nombre de jours du modèle se lit dans l’en-tête de la colonne et dans le titre « Sans chantier » [FEAT-151 AC-8, AC-42]', () => {
    const fields = { historyDays: 180, since: '2026-06-11T18:30:00.000Z', unattachedCommits: [TOOLING_COMMIT] }
    const { shown, onHover } = windowInHeader(fields)

    assert.equal(shown, 'Historique 180 jours')
    assertInOrder(onHover, ['2026-06-11', '2026-12-08'])
    assert.deepEqual(problemTitles(pageOf(fields)), ['Sans chantier (180 derniers jours)'])
  })
})

describe('history of the page: blocks', () => {
  it('un bloc par chantier, titré par son identifiant et son titre, du plus récemment actif au plus ancien par date de commit ; ce qui est sans chantier, hors de ces blocs, même plus récent [FEAT-90 AC-16]', () => {
    const html = pageOf({
      workItems: [
        // The most recent commit, but the oldest decision.
        activityOf('FIX-9', { decisions: [signatureOf('2026-11-20', commitOf('2026-11-20T10:00:00.000Z'))], commits: [commitOf('2026-12-07T10:00:00.000Z')] }),
        activityOf('FEAT-20', { bypasses: [bypassOf(commitOf('2026-12-05T10:00:00.000Z'), 'essai')] }),
        activityOf('EPIC-1', { decisions: [verdictOf('2026-12-03', commitOf('2026-12-03T10:00:00.000Z'))] }),
      ],
      unattachedBypasses: [bypassOf(commitOf('2026-12-08T10:00:00.000Z', { author: 'Yann' }), 'réparation du serveur')],
    }, { workItems: ['EPIC-1', 'FEAT-20', 'FIX-9'].map((id) => workItemOf(id)) })
    assert.deepEqual(blockIds(html), ['FIX-9', 'FEAT-20', 'EPIC-1'])
    for (const id of blockIds(html)) {
      const text = visibleText(blockOf(html, id))
      assert.ok(text.startsWith(id) && text.includes(`Titre de ${id}`), `${id} et son titre attendus en tête de leur bloc : ${text}`)
      assert.ok(!text.includes('réparation du serveur'), text)
    }
    assert.deepEqual(problemTitles(html), [UNATTACHED])
    const unattached = unattachedText(html)
    for (const expected of ['réparation du serveur', '2026-12-08', 'Yann']) {
      assert.ok(unattached.includes(expected), `« ${expected} » absent : ${unattached}`)
    }
  })

  it('décisions et débrayages visibles et mêlés, du plus récent au plus ancien par date de commit, quelle que soit la date de la décision ; un débrayage montre toutes ses raisons, sa date et son auteur [FEAT-90 AC-16]', () => {
    const text = visibleText(unfolded(blockOf(pageOf({
      workItems: [activityOf('FEAT-20', {
        decisions: [verdictOf('2026-11-28', commitOf('2026-12-07T10:00:00.000Z')), signatureOf('2026-11-25', commitOf('2026-12-04T10:00:00.000Z'))],
        bypasses: [bypassOf(commitOf('2026-12-06T10:00:00.000Z', { author: 'Yann' }), 'réparation urgente', 'service arrêté'), bypassOf(commitOf('2026-12-02T10:00:00.000Z'), 'essai client')],
      })],
    }), 'FEAT-20')))
    assertInOrder(text, ['livré conforme', 'réparation urgente', 'Opack', 'essai client'])
    assertInOrder(text, ['verdict', 'signature'])
    for (const expected of ['service arrêté', '2026-12-06', 'Yann']) {
      assert.ok(text.includes(expected), `« ${expected} » absent : ${text}`)
    }
  })

  it('les autres commits dans un bloc déplié dont le titre donne leur nombre, chacun avec son sujet, son auteur et sa date ; pas de bloc sans autre commit [FEAT-90 AC-16]', () => {
    const commits = ['2026-12-07', '2026-12-06', '2026-12-05'].map((day, index) => commitOf(`${day}T10:00:00.000Z`, { author: `Auteur${index}`, subject: `feat(x): étape ${index}` }))
    const decisions = [signatureOf('2026-12-04', commitOf('2026-12-04T10:00:00.000Z'))]
    const block = blockOf(pageOf({ workItems: [activityOf('FEAT-20', { decisions, commits })] }), 'FEAT-20')
    const commitsBlocks = foldedBlocks(block)

    assert.equal(commitsBlocks.length, 1, 'un seul repli attendu')
    const [commitsBlock] = commitsBlocks
    assert.match(commitsBlock, /<details\b[^>]*\bopen\b/i, 'déplié par défaut')
    assert.match(visibleText(commitsBlock.match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)?.[1] ?? ''), /\b3\b/, 'nombre de commits absent du titre du repli')

    assertInOrder(visibleText(commitsBlock), commits.map(({ subject }) => subject))
    for (const { author, committedAt } of commits) {
      assert.ok(visibleText(commitsBlock).includes(author), `auteur ${author} absent`)
      assert.ok(visibleText(commitsBlock).includes(committedAt.slice(0, 10)), `date ${committedAt} absente`)
    }

    assert.match(visibleText(unfolded(block)), /Opack/)
    assert.doesNotMatch(visibleText(unfolded(block)), /étape/)

    assert.deepEqual(foldedBlocks(blockOf(pageOf({ workItems: [activityOf('FEAT-20', { decisions })] }), 'FEAT-20')), [])
  })
})

describe('history of the page: other commits of a work item', () => {
  it('ils sont les lignes d’un tableau Date, Description et Auteur, du plus récent au plus ancien, la date étant le jour UTC [FEAT-151 AC-7]', () => {
    const commits = [
      commitOf('2026-12-07T00:30:00.000Z', { subject: 'feat: tri', author: 'Yann' }),
      commitOf('2026-12-06T23:30:00.000Z', { subject: 'test: tri', author: 'Ada' }),
    ]
    const model = historyModelOf({ workItems: [activityOf('FEAT-20', { commits })] })

    for (const zone of ['Pacific/Kiritimati', 'America/Los_Angeles']) {
      const document = inTimeZone(zone, () => documentOf(renderOverviewPage(model)))
      const block = document.querySelector('[data-history-of="FEAT-20"]')

      assert.deepEqual(commitsTableOf(block), {
        titles: ['Date', 'Description', 'Auteur'],
        commits: [['2026-12-07', 'feat: tri', 'Yann'], ['2026-12-06', 'test: tri', 'Ada']],
      }, zone)
    }
  })
})

describe('history of the page: decisions', () => {
  it('les décisions d’un même commit dans l’ordre fusion, verdict, signature ; clôture en tête dans un compagnon, sans le mot fusion [FEAT-90 AC-16]', () => {
    for (const [mode, kind, word] of [['project', 'merge', 'fusion'], ['companion', 'closure', 'clôture']]) {
      const commit = commitOf('2026-12-05T10:00:00.000Z', { repository: mode })
      const workItems = [activityOf('FEAT-20', { decisions: [mergeOf(commit, kind), verdictOf('2026-12-04', commit), signatureOf('2026-12-01', commit)] })]
      const text = visibleText(unfolded(blockOf(pageOf({ workItems }, { mode }), 'FEAT-20')))
      assertInOrder(text, [word, 'verdict', 'signature'])
      if (kind === 'closure') {
        assert.doesNotMatch(text, /fusion/i)
      }
    }
  })

  it('une décision d’un autre jour que son commit montre les deux dates ; du même jour UTC, une seule, quel que soit le fuseau de la machine ; une fusion, le jour de son commit [FEAT-90 AC-16]', () => {
    const previous = process.env.TZ
    try {
      for (const zone of ['Pacific/Kiritimati', 'America/Los_Angeles']) {
        process.env.TZ = zone
        const otherDay = decisionText(signatureOf('2026-11-30', commitOf('2026-12-02T10:00:00.000Z')))
        assert.match(otherDay, /2026-11-30.*commit.*2026-12-02/i, 'date de la décision, puis date du commit, dite telle')
        for (const committedAt of ['2026-12-02T00:30:00.000Z', '2026-12-02T23:30:00.000Z']) {
          for (const decision of [signatureOf('2026-12-02', commitOf(committedAt)), mergeOf(commitOf(committedAt))]) {
            const text = decisionText(decision)
            assert.equal(occurrences(text, '2026-12-02'), 1, `une seule date attendue (${decision.kind}, ${committedAt}, ${zone}) : ${text}`)
            assert.doesNotMatch(text, /2026-12-0[13]/, `jour du fuseau ${zone}`)
          }
        }
      }
    } finally {
      if (previous === undefined) {
        delete process.env.TZ
      } else {
        process.env.TZ = previous
      }
    }
  })

  it('une date venue du commit est dite telle, avec le jour du commit ; ni une date lue dans un document ni celle d’une fusion ne le sont [FEAT-90 AC-16]', () => {
    const commit = commitOf('2026-12-02T10:00:00.000Z')
    const mention = /dat(e|é).*\bcommit\b/i
    for (const decision of [signatureOf(commit.committedAt, commit, { dateFromCommit: true }), verdictOf(commit.committedAt, commit, { dateFromCommit: true })]) {
      const text = decisionText(decision)
      assert.match(text, mention)
      assert.ok(text.includes('2026-12-02'), text)
    }
    for (const decision of [signatureOf('2026-12-02', commit), mergeOf(commit)]) {
      assert.doesNotMatch(decisionText(decision), mention)
    }
  })
})

describe('history of the page: incomplete history, merges not available', () => {
  const workItems = [activityOf('FEAT-20', { decisions: [signatureOf('2026-12-02', commitOf('2026-12-02T10:00:00.000Z'))] })]

  it('historique incomplet : la page le dit au-dessus du tableau des chantiers, avec ou sans action ; complet, elle n’en parle pas [FEAT-90 AC-13]', () => {
    for (const shown of [{ workItems }, {}]) {
      assert.match(textAboveTable(pageOf({ ...shown, incomplete: true })), /incomplet/i)
      assert.doesNotMatch(visibleText(pageOf({ ...shown, incomplete: false })), /incomplet/i)
    }
  })

  it('sans branche de référence, les fusions sont dites non disponibles avec la raison en toutes lettres, au-dessus du tableau des chantiers, et le reste de l’historique est là [FEAT-90 AC-14]', () => {
    const withoutMerges = (shown) => pageOf({ ...shown, mergesUnavailable: 'no-reference-branch' }, { referenceBranch: null })
    for (const shown of [{ workItems }, {}]) {
      const text = textAboveTable(withoutMerges(shown))
      assert.match(text, /fusions?\b.*non disponible/i)
      assert.match(text, /branche de référence introuvable/i)
      assert.doesNotMatch(text, /no-reference-branch/)
    }
    assert.match(visibleText(unfolded(blockOf(withoutMerges({ workItems }), 'FEAT-20'))), /Opack/)
    assert.doesNotMatch(visibleText(pageOf({ workItems })), /non disponible/i)
  })

  it('ses mentions se lisent au-dessus du tableau sans rien ouvrir, et rien quand il est complet ; la période se lit toujours dans l’en-tête de la colonne, ses dates au survol [FEAT-151 AC-9]', () => {
    const INCOMPLETE = /historique incomplet/i
    const NO_MERGES = /fusions non disponibles/i
    const ABOUT_HISTORY = /historique|fusions/i
    const EXAMPLES = [
      { fields: {}, mentions: [] },
      { fields: { incomplete: true }, mentions: [INCOMPLETE] },
      { fields: { mergesUnavailable: 'no-reference-branch' }, mentions: [NO_MERGES] },
      { fields: { incomplete: true, mergesUnavailable: 'no-reference-branch' }, mentions: [INCOMPLETE, NO_MERGES] },
    ]

    for (const { fields, mentions } of EXAMPLES) {
      const table = openPage(historyModelOf(fields)).querySelector('[data-table]')
      const [aboveTable] = shownText(table.closest('section')).split(shownText(table))

      assert.deepEqual([INCOMPLETE, NO_MERGES].filter((mention) => mention.test(aboveTable)), mentions, aboveTable)
      assert.equal(ABOUT_HISTORY.test(aboveTable), mentions.length > 0, aboveTable)

      const { shown, onHover } = windowInHeader(fields)
      assert.equal(shown, 'Historique 90 jours')
      assertInOrder(onHover, ['2026-09-09', '2026-12-08'])
    }
    assert.equal(textAboveTable(pageOf()), textAboveTable(pageOf({ workItems })), 'texte différent avec et sans action')
  })
})

describe('history of the page: what has no work item', () => {
  const unattachedBypasses = [bypassOf(commitOf('2026-12-02T10:00:00.000Z', { author: 'Yann' }), 'réparation du serveur')]
  const DUPLICATE = { kind: 'branch', id: 'FIX-42', branches: ['fix/FIX-42-old', 'fix/FIX-42-new'] }
  const withDuplicate = { problems: { ...historyModelOf().problems, duplicates: [DUPLICATE] } }

  it('débrayages et commits se lisent à la fin d’« Incohérences », sous leur titre, sans compter comme une incohérence [FEAT-151 AC-8]', () => {
    const EXAMPLES = [
      { fields: { unattachedBypasses, unattachedCommits: [TOOLING_COMMIT] }, expected: ['chore: outillage', 'réparation du serveur'] },
      { fields: { unattachedBypasses }, expected: ['réparation du serveur'] },
      { fields: { unattachedCommits: [TOOLING_COMMIT] }, expected: ['chore: outillage'] },
    ]

    for (const { fields, expected } of EXAMPLES) {
      const alone = pageOf(fields)
      assert.deepEqual(problemTitles(alone), [UNATTACHED])
      assertInOrder(visibleText(sectionTitled(alone, PROBLEMS)), ['Aucune incohérence', UNATTACHED, ...expected])

      const besideDuplicate = pageOf(fields, withDuplicate)
      assert.deepEqual(problemTitles(besideDuplicate), ['Doublons', UNATTACHED])
      assertInOrder(unattachedText(besideDuplicate), expected)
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

  it('un sujet et un auteur de commit qui contiennent du HTML se lisent tels quels, sans rien interpréter [FEAT-151 AC-23]', () => {
    const trap = '</li></ul><img src=x onerror="alert(1)"> & fin'
    const commit = commitOf('2026-12-07T10:00:00.000Z', { subject: `sujet ${trap}`, author: `auteur ${trap}`, kind: 'other' })
    const document = openPage(historyModelOf({ unattachedCommits: [commit] }))
    const text = tabsReader(document).sectionOf(PROBLEMS).textContent

    for (const written of [commit.subject, commit.author]) {
      assert.ok(text.includes(written), `« ${written} » absent ou altéré : ${text}`)
    }
    assert.equal(document.querySelectorAll('img, [onerror]').length, 0)
  })

  it('sans débrayage ni commit sans chantier, leur titre est absent [FEAT-151 AC-8]', () => {
    const workItems = [activityOf('FEAT-20', { commits: [commitOf('2026-12-02T10:00:00.000Z')] })]

    assert.deepEqual(problemTitles(pageOf({ workItems })), [])
    assert.deepEqual(problemTitles(pageOf({ workItems }, withDuplicate)), ['Doublons'])
  })
})
