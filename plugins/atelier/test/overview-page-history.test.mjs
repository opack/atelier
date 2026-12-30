import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { documentOf, shownText } from './helpers-overview-dom.mjs'
import { activityOf, assertInOrder, bypassOf, commitOf, commitsTableOf, historyModelOf, inTimeZone, mergeOf, signatureOf, verdictOf } from './helpers-overview-history.mjs'
import { elementWith, foldedBlocks, unfolded, visibleText, workItemOf, workItemsTable } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'
import { saysNothingUnattached, UNATTACHED, unattachedText } from './helpers-overview-tabs.mjs'

// The history in the page of the overview (FEAT-90): its window in the header of its column, the block of
// each work item, and what has no work item, in the sub-tab « Sans chantier » of « Incohérences ». Rendered from a given model
// (`history` of the contract), without a repository. The column and the panel that show a block:
// overview-page-history-panel.test.mjs; the table of what has no work item: overview-page-unattached.test.mjs.

const PROBLEMS = 'Incohérences'

const TOOLING_COMMIT = commitOf('2026-12-03T10:00:00.000Z', { subject: 'chore: outillage', kind: 'other' })

const pageOf = (fields, modelFields) => renderOverviewPage(historyModelOf(fields, modelFields))

// The work items that have a block, in order, and the block of one of them.
const blockIds = (html) => [...html.matchAll(/ data-history-of="([^"]*)"/g)].map(([, id]) => id)
const blockOf = (html, id) => elementWith(html, `data-history-of="${id}"`)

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
    assert.deepEqual([blockIds(inactive), saysNothingUnattached(inactive)], [[], true])
    assert.doesNotMatch(visibleText(inactive), /non rattaché/i)
    const active = pageOf({ workItems: [activityOf('FEAT-20', { commits: [commitOf('2026-12-02T10:00:00.000Z')] })] })
    assert.deepEqual([blockIds(active), saysNothingUnattached(active)], [['FEAT-20'], true])
    const isolated = pageOf({ unattachedBypasses: [bypassOf(commitOf('2026-12-02T10:00:00.000Z'), 'essai')] })
    assert.match(unattachedText(isolated), /essai/)
  })
})

describe('history of the page: a window set by the project', () => {
  it('le nombre de jours du modèle se lit dans l’en-tête de la colonne et dans la phrase de « Sans chantier » [FEAT-151 AC-8, AC-42]', () => {
    const fields = { historyDays: 180, since: '2026-06-11T18:30:00.000Z', unattachedCommits: [TOOLING_COMMIT] }
    const { shown, onHover } = windowInHeader(fields)

    assert.equal(shown, 'Historique (180 derniers jours)')
    assertInOrder(onHover, ['2026-06-11', '2026-12-08'])
    assert.ok(unattachedText(pageOf(fields)).includes(UNATTACHED.replace('90', '180')), unattachedText(pageOf(fields)))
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
      assert.equal(shown, 'Historique (90 derniers jours)')
      assertInOrder(onHover, ['2026-09-09', '2026-12-08'])
    }
    assert.equal(textAboveTable(pageOf()), textAboveTable(pageOf({ workItems })), 'texte différent avec et sans action')
  })
})
