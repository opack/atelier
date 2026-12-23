import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { foldedBlocks, modelOf, sectionTitled, unfolded, visibleText, workItemOf } from './helpers-overview-page.mjs'

// The section « Historique » of the page of the overview (FEAT-90): rendered from a given model
// (`history` of the contract), without a repository.

const TITLE = 'Historique'
const UNATTACHED = 'Sans chantier'

let commitCount = 0
// A commit of the contract, committed at `committedAt`; `fields` replaces the defaults.
const commitOf = (committedAt, fields = {}) => ({ repository: 'project', hash: String(++commitCount).padStart(40, 'a'), committedAt, author: 'Zoé', subject: 'chore: sujet', ...fields })
const signatureOf = (date, commit, fields = {}) => ({ kind: 'signature', date, dateFromCommit: false, signedBy: 'Opack', commit, ...fields })
const verdictOf = (date, commit, fields = {}) => ({ kind: 'verdict', date, dateFromCommit: false, verdict: 'livré conforme', commit, ...fields })
// A merge, or a closure with `kind`: always dated by its commit, `dateFromCommit` false.
const mergeOf = (commit, kind = 'merge') => ({ kind, date: commit.committedAt, dateFromCommit: false, commit })
const bypassOf = (commit, ...reasons) => ({ commit, reasons })
// A work item of `history.workItems`; `fields` replaces the empty defaults.
const activityOf = (id, fields = {}) => ({ id, decisions: [], bypasses: [], commits: [], ...fields })

// The page of a model whose `history` has `fields` in place of the defaults (30 days before 2026-12-08 18:30 UTC, no action).
const pageOf = (fields = {}, modelFields = {}) => {
  const { history } = modelOf()
  return renderOverviewPage(modelOf({ workItems: [workItemOf('FEAT-20')], history: { ...history, ...fields }, ...modelFields }))
}
const sectionOf = (fields, modelFields) => sectionTitled(pageOf(fields, modelFields), TITLE)

// The blocks of the section, in order: [{ heading (visible text of its <h3>), body (HTML up to the next <h3>) }].
const blocksOf = (section) => section.split(/(?=<h3\b)/i).slice(1).map((block) => {
  const [whole, heading] = block.match(/^<h3\b[^>]*>([\s\S]*?)<\/h3>/i)
  return { heading: visibleText(heading), body: block.slice(whole.length) }
})

// The body of the single block whose heading starts with `start` (an identifier or « Sans chantier »).
function blockOf(section, start) {
  const blocks = blocksOf(section)
  const found = blocks.filter(({ heading }) => heading.split(/[\s:]/)[0] === start || heading === start)
  assert.equal(found.length, 1, `un bloc attendu pour ${start} : ${blocks.map(({ heading }) => heading).join(' | ')}`)
  return found[0].body
}

// What the block of FEAT-20 shows without unfolding, when `decision` is its only action.
const decisionText = (decision) => visibleText(unfolded(blockOf(sectionOf({ workItems: [activityOf('FEAT-20', { decisions: [decision] })] }), 'FEAT-20')))

// Fails unless the texts of `expected` are all in `text`, in this order.
function assertInOrder(text, expected) {
  const positions = expected.map((part) => text.toLowerCase().indexOf(part.toLowerCase()))
  expected.forEach((part, index) => assert.ok(positions[index] >= 0, `« ${part} » absent : ${text}`))
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b), `ordre attendu ${expected.join(' > ')} : ${text}`)
}

const occurrences = (text, part) => text.split(part).length - 1

describe('section « Historique » of the page: place, window and counts', () => {
  it('la section vient entre « Incohérences » et « Relations » et affiche les bornes de la fenêtre [FEAT-90 AC-16]', () => {
    const html = pageOf()
    const headings = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/gi)].map((match) => visibleText(match[1]))
    const place = headings.indexOf(TITLE)
    assert.deepEqual(headings.slice(place - 1, place + 2), ['Incohérences', TITLE, 'Relations'], headings.join(' | '))
    assertInOrder(visibleText(sectionTitled(html, TITLE)), ['2026-11-08', '2026-12-08'])
  })

  it('sans aucune action, la section le dit, sans bloc ni nombre de commits non rattachés [FEAT-90 AC-16]', () => {
    const section = sectionOf()
    assert.match(visibleText(section), /aucune action/i)
    assert.deepEqual(blocksOf(section), [])
    assert.doesNotMatch(visibleText(section), /non rattaché/i)
    const active = sectionOf({ workItems: [activityOf('FEAT-20', { commits: [commitOf('2026-12-02T10:00:00.000Z')] })] })
    assert.doesNotMatch(visibleText(active), /aucune action/i)
    assert.equal(blocksOf(active).length, 1, 'pas de bloc « Sans chantier » vide')
    const isolated = sectionOf({ unattachedBypasses: [bypassOf(commitOf('2026-12-02T10:00:00.000Z'), 'essai')] })
    assert.doesNotMatch(visibleText(isolated), /aucune action/i)
    assert.match(visibleText(unfolded(blockOf(isolated, UNATTACHED))), /essai/)
  })

  it('le nombre de commits non rattachés, visible sans déplier, même quand rien d’autre n’est montré ; omis s’il est nul [FEAT-90 AC-16]', () => {
    const workItems = [activityOf('FEAT-20', { commits: [commitOf('2026-12-02T10:00:00.000Z')] })]
    for (const shown of [{ workItems }, {}]) {
      assert.match(visibleText(unfolded(sectionOf({ ...shown, unattachedCount: 12 }))), /\b12 commits non rattachés/)
    }
    assert.doesNotMatch(visibleText(sectionOf({ workItems, unattachedCount: 0 })), /non rattaché/i)
  })
})

describe('section « Historique » of the page: blocks', () => {
  it('un bloc par chantier, titré par son identifiant et son titre, du plus récemment actif au plus ancien par date de commit ; « Sans chantier » en dernier, même plus récent [FEAT-90 AC-16]', () => {
    const section = sectionOf({
      workItems: [
        // The most recent commit, but the oldest decision.
        activityOf('FIX-9', { decisions: [signatureOf('2026-11-20', commitOf('2026-11-20T10:00:00.000Z'))], commits: [commitOf('2026-12-07T10:00:00.000Z')] }),
        activityOf('FEAT-20', { bypasses: [bypassOf(commitOf('2026-12-05T10:00:00.000Z'), 'essai')] }),
        activityOf('EPIC-1', { decisions: [verdictOf('2026-12-03', commitOf('2026-12-03T10:00:00.000Z'))] }),
      ],
      unattachedBypasses: [bypassOf(commitOf('2026-12-08T10:00:00.000Z', { author: 'Yann' }), 'réparation du serveur')],
    }, { workItems: ['EPIC-1', 'FEAT-20', 'FIX-9'].map((id) => workItemOf(id)) })
    const headings = blocksOf(section).map(({ heading }) => heading)
    assert.equal(headings.length, 4, headings.join(' | '))
    for (const [index, id] of ['FIX-9', 'FEAT-20', 'EPIC-1'].entries()) {
      assert.ok(headings[index].startsWith(id) && headings[index].includes(`Titre de ${id}`), `${id} et son titre attendus en position ${index + 1} : ${headings.join(' | ')}`)
    }
    assert.equal(headings[3], UNATTACHED, headings.join(' | '))
    const unattached = visibleText(unfolded(blockOf(section, UNATTACHED)))
    for (const expected of ['réparation du serveur', '2026-12-08', 'Yann']) {
      assert.ok(unattached.includes(expected), `« ${expected} » absent : ${unattached}`)
    }
  })

  it('décisions et débrayages visibles et mêlés, du plus récent au plus ancien par date de commit, quelle que soit la date de la décision ; un débrayage montre toutes ses raisons, sa date et son auteur [FEAT-90 AC-16]', () => {
    const text = visibleText(unfolded(blockOf(sectionOf({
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

  it('les autres commits dans un bloc replié dont le titre donne leur nombre, chacun avec son sujet, son auteur et sa date ; pas de repli sans autre commit [FEAT-90 AC-16]', () => {
    const commits = ['2026-12-07', '2026-12-06', '2026-12-05'].map((day, index) => commitOf(`${day}T10:00:00.000Z`, { author: `Auteur${index}`, subject: `feat(x): étape ${index}` }))
    const decisions = [signatureOf('2026-12-04', commitOf('2026-12-04T10:00:00.000Z'))]
    const block = blockOf(sectionOf({ workItems: [activityOf('FEAT-20', { decisions, commits })] }), 'FEAT-20')
    const folded = foldedBlocks(block)
    assert.equal(folded.length, 1, 'un seul repli attendu')
    assert.doesNotMatch(folded[0], /<details\b[^>]*\bopen\b/i, 'replié par défaut')
    assert.match(visibleText(folded[0].match(/<summary\b[^>]*>([\s\S]*?)<\/summary>/i)?.[1] ?? ''), /\b3\b/, 'nombre de commits absent du titre du repli')
    assertInOrder(visibleText(folded[0]), commits.map(({ subject }) => subject))
    for (const { author, committedAt } of commits) {
      assert.ok(visibleText(folded[0]).includes(author), `auteur ${author} absent`)
      assert.ok(visibleText(folded[0]).includes(committedAt.slice(0, 10)), `date ${committedAt} absente`)
    }
    assert.match(visibleText(unfolded(block)), /Opack/)
    assert.doesNotMatch(visibleText(unfolded(block)), /étape/)
    assert.deepEqual(foldedBlocks(blockOf(sectionOf({ workItems: [activityOf('FEAT-20', { decisions })] }), 'FEAT-20')), [])
  })
})

describe('section « Historique » of the page: decisions', () => {
  it('les décisions d’un même commit dans l’ordre fusion, verdict, signature ; clôture en tête dans un compagnon, sans le mot fusion [FEAT-90 AC-16]', () => {
    for (const [mode, kind, word] of [['project', 'merge', 'fusion'], ['companion', 'closure', 'clôture']]) {
      const commit = commitOf('2026-12-05T10:00:00.000Z', { repository: mode })
      const workItems = [activityOf('FEAT-20', { decisions: [mergeOf(commit, kind), verdictOf('2026-12-04', commit), signatureOf('2026-12-01', commit)] })]
      const text = visibleText(unfolded(blockOf(sectionOf({ workItems }, { mode }), 'FEAT-20')))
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

describe('section « Historique » of the page: incomplete history, merges not available', () => {
  const workItems = [activityOf('FEAT-20', { decisions: [signatureOf('2026-12-02', commitOf('2026-12-02T10:00:00.000Z'))] })]

  it('historique incomplet : la section le dit, avec ou sans action ; complet, elle n’en parle pas [FEAT-90 AC-13]', () => {
    for (const shown of [{ workItems }, {}]) {
      assert.match(visibleText(unfolded(sectionOf({ ...shown, incomplete: true }))), /incomplet/i)
      assert.doesNotMatch(visibleText(sectionOf({ ...shown, incomplete: false })), /incomplet/i)
    }
  })

  it('sans branche de référence, les fusions sont dites non disponibles avec la raison en toutes lettres, et le reste de la section est montré [FEAT-90 AC-14]', () => {
    const textOf = (shown) => visibleText(unfolded(sectionOf({ ...shown, mergesUnavailable: 'no-reference-branch' }, { referenceBranch: null })))
    for (const shown of [{ workItems }, {}]) {
      const text = textOf(shown)
      assert.match(text, /fusions?\b.*non disponible/i)
      assert.match(text, /branche de référence introuvable/i)
      assert.doesNotMatch(text, /no-reference-branch/)
    }
    assert.match(textOf({ workItems }), /Opack/)
    assert.doesNotMatch(visibleText(sectionOf({ workItems })), /non disponible/i)
  })
})
