import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { git, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { NOW, attachedCommits, attachedSubjects, beforeNow, commitAt, gitAt, historyOf, historyRepository } from './helpers-history.mjs'
import { historyCallsOf } from './helpers-history.mjs'
import { historyPageOf } from './helpers-history.mjs'
import { unattachedSubjects } from './helpers-history.mjs'
import { elementWith, sectionTitled, visibleText } from './helpers-overview-page.mjs'

// `atelier overview --json`, section `history`, on real repositories: the window, the commits read and
// their attachment to a work item by the identifier of their subject.

const inWindow = { at: beforeNow(10) }

describe('atelier overview --json, history section', () => {
  it('bornes de la fenêtre, chantiers avec leurs commits, débrayages sans chantier, commits non rattachés, historique complet, fusions disponibles, schemaVersion 4 [FEAT-90 AC-1]', () => {
    const directory = historyRepository()
    const hash = commitAt(directory, 'feat(page): [FEAT-1] ajoute la page', { ...inWindow, author: 'Ada Lovelace' })
    const unattachedHash = commitAt(directory, 'sans identifiant', inWindow)
    const { history, model } = historyOf(directory)
    assert.equal(model.schemaVersion, 4)
    assert.equal(history.until, NOW)
    assert.equal(history.since, beforeNow(90))
    const [commit] = attachedCommits(history, 'FEAT-1')
    assert.match(commit?.committedAt ?? '', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    assert.equal(Date.parse(commit.committedAt), Date.parse(inWindow.at))
    assert.deepEqual(history, {
      historyDays: 90,
      since: history.since,
      until: history.until,
      incomplete: false,
      mergesUnavailable: null,
      unattachedCommits: [{ repository: 'project', hash: unattachedHash, committedAt: commit.committedAt, author: 'Test', subject: 'sans identifiant', kind: 'other' }],
      workItems: [{
        id: 'FEAT-1',
        decisions: [],
        bypasses: [],
        commits: [{ repository: 'project', hash, committedAt: commit.committedAt, author: 'Ada Lovelace', subject: 'feat(page): [FEAT-1] ajoute la page' }],
      }],
      unattachedBypasses: [],
    })
  })

  it('seuls les chantiers qui ont une action dans la fenêtre figurent : ni celui dont le dernier commit est plus ancien, ni celui qu’aucun commit ne nomme [FEAT-90 AC-1]', () => {
    const directory = historyRepository()
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft' })
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft' })
    commitAt(directory, 'docs(work-items): [FEAT-2] brouillon', { at: beforeNow(100) })
    commitAt(directory, 'docs(work-items): [FEAT-1] brouillon', inWindow)
    const { history, model } = historyOf(directory)
    assert.deepEqual(model.workItems.map(({ id }) => id).sort(), ['FEAT-1', 'FEAT-2', 'FEAT-3'], 'la fixture doit porter trois chantiers connus')
    assert.deepEqual(history.workItems.map(({ id }) => id), ['FEAT-1'])
  })

  it('chantiers du plus récemment actif au plus ancien, commits du plus récent au plus ancien, l’enfant avant son parent à la même seconde [FEAT-90 AC-1]', () => {
    const directory = historyRepository()
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft' })
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft' })
    commitAt(directory, 'chore: brouillons', { at: beforeNow(100) })
    // Created in an order that is neither the one of the dates nor its reverse.
    commitAt(directory, 'docs(work-items): [FEAT-3] il y a 4 jours', { at: beforeNow(4) })
    commitAt(directory, 'docs(work-items): [FEAT-2] il y a 3 jours', { at: beforeNow(3) })
    commitAt(directory, 'docs(work-items): [FEAT-2] il y a 9 jours', { at: beforeNow(9) })
    commitAt(directory, 'docs(work-items): [FEAT-2] il y a 5 jours, parent', { at: beforeNow(5) })
    commitAt(directory, 'docs(work-items): [FEAT-2] il y a 5 jours, enfant', { at: beforeNow(5) })
    commitAt(directory, 'docs(work-items): [FEAT-1] il y a 8 jours', { at: beforeNow(8) })
    const { history } = historyOf(directory)
    assert.deepEqual(history.workItems.map(({ id, commits }) => [id, commits.map(({ subject }) => subject)]), [
      ['FEAT-2', [
        'docs(work-items): [FEAT-2] il y a 3 jours',
        'docs(work-items): [FEAT-2] il y a 5 jours, enfant',
        'docs(work-items): [FEAT-2] il y a 5 jours, parent',
        'docs(work-items): [FEAT-2] il y a 9 jours',
      ]],
      ['FEAT-3', ['docs(work-items): [FEAT-3] il y a 4 jours']],
      ['FEAT-1', ['docs(work-items): [FEAT-1] il y a 8 jours']],
    ])
  })
})

// The instant `iso` (UTC) written at the offset of `hours` whole hours (one digit), as git writes it.
const withOffset = (iso, hours) => new Date(Date.parse(iso) + hours * 3600 * 1000).toISOString().replace('.000Z', `${hours < 0 ? '-' : '+'}0${Math.abs(hours)}:00`)

describe('window of the history', () => {
  it('90 jours moins une seconde dedans, 90 jours plus une seconde dehors, selon la date de commit et jamais la date d’auteur, même quand le commit trop ancien descend de l’autre [FEAT-90 AC-2]', () => {
    const directory = historyRepository()
    const inside = { at: beforeNow(90, -1), authoredAt: beforeNow(110) }
    const outside = { at: beforeNow(90, 1), authoredAt: beforeNow(5) }
    commitAt(directory, 'docs(work-items): [FEAT-1] dedans', inside)
    commitAt(directory, 'non rattaché, dedans', inside)
    commitAt(directory, 'docs(work-items): [FEAT-1] dehors', outside)
    commitAt(directory, 'non rattaché, dehors', outside)
    const { history } = historyOf(directory)
    assert.deepEqual(attachedSubjects(history), ['docs(work-items): [FEAT-1] dedans'])
    assert.deepEqual(unattachedSubjects(history), ['non rattaché, dedans'])
  })

  it('dates de commit avec un décalage horaire : la fenêtre compare les instants, pas les textes [FEAT-90 AC-2]', () => {
    const directory = historyRepository()
    const inside = { at: withOffset(beforeNow(90, -1), -5) }
    const outside = { at: withOffset(beforeNow(90, 1), 5) }
    assert.ok(inside.at < beforeNow(90) && outside.at > beforeNow(90), 'la fixture doit inverser l’ordre des textes')
    commitAt(directory, 'docs(work-items): [FEAT-1] dedans', inside)
    assert.equal(git(directory, 'log', '-1', '--format=%cI').trim(), inside.at, 'la fixture doit garder le décalage')
    commitAt(directory, 'non rattaché, dedans', inside)
    commitAt(directory, 'docs(work-items): [FEAT-1] dehors', outside)
    commitAt(directory, 'non rattaché, dehors', outside)
    const { history } = historyOf(directory)
    assert.deepEqual(attachedSubjects(history), ['docs(work-items): [FEAT-1] dedans'])
    assert.deepEqual(unattachedSubjects(history), ['non rattaché, dedans'])
  })

  it('un commit daté après la génération du modèle est hors de la fenêtre [FEAT-90 AC-2]', () => {
    const directory = historyRepository()
    commitAt(directory, 'docs(work-items): [FEAT-1] avant', { at: beforeNow(0, 1) })
    commitAt(directory, 'docs(work-items): [FEAT-1] après', { at: beforeNow(0, -60) })
    commitAt(directory, 'non rattaché, après', { at: beforeNow(0, -60) })
    const { history } = historyOf(directory)
    assert.deepEqual(attachedSubjects(history), ['docs(work-items): [FEAT-1] avant'])
    assert.deepEqual(unattachedSubjects(history), [])
  })
})

describe('window of the history set by the project', () => {
  // What the page and the model of a project of configuration `config` say of a work item active 10, 60 and 120 days ago.
  function readHistory(config) {
    const directory = historyRepository(config)
    commitAt(directory, 'chore: outillage', inWindow)
    for (const days of [120, 60, 10]) {
      commitAt(directory, `docs(work-items): [FEAT-1] il y a ${days} jours`, { at: beforeNow(days) })
    }
    const html = historyPageOf(directory)
    const problems = visibleText(sectionTitled(html, 'Incohérences'))

    return {
      historyDays: historyOf(directory).history.historyDays,
      activeDaysAgo: [...visibleText(elementWith(html, 'data-history-of="FEAT-1"')).matchAll(/il y a (\d+) jours/g)].map(([, days]) => Number(days)),
      header: visibleText(elementWith(html, 'data-column="history"')),
      unattachedTitle: /Sans chantier \([^)]*\)/.exec(problems)?.[0],
      ignoredSetting: /historyDays (\S+) ignoré/.exec(problems)?.[1],
    }
  }
  const BY_DEFAULT = { historyDays: 90, activeDaysAgo: [10, 60], header: 'Historique 90 jours', unattachedTitle: 'Sans chantier (90 derniers jours)', ignoredSetting: undefined }

  it('90 jours sans réglage, sinon le nombre de jours de historyDays : actions, en-tête de la colonne et titre « Sans chantier » [FEAT-151 AC-42]', () => {
    assert.deepEqual(readHistory({}), BY_DEFAULT)
    assert.deepEqual(readHistory({ historyDays: 180 }), {
      historyDays: 180,
      activeDaysAgo: [10, 60, 120],
      header: 'Historique 180 jours',
      unattachedTitle: 'Sans chantier (180 derniers jours)',
      ignoredSetting: undefined,
    })
  })

  it('historyDays qui n’est pas un entier strictement positif : 90 jours, et la valeur est signalée dans « Incohérences » [FEAT-151 AC-42]', () => {
    for (const historyDays of [0, -30, 1.5, '180', null]) {
      assert.deepEqual(readHistory({ historyDays }), { ...BY_DEFAULT, ignoredSetting: JSON.stringify(historyDays) })
    }
  })
})

describe('commits read by the history', () => {
  it('un commit porté par une branche locale, sa branche distante et une autre branche figure une seule fois ; ceux d’une seule branche distante et de HEAD détaché figurent ; ceux du stash et d’un tag, non [FEAT-90 AC-3]', () => {
    const directory = historyRepository()
    writeFileSync(join(directory, 'page.txt'), 'une ligne\n')
    commitAt(directory, 'docs(work-items): [FEAT-1] partagé', inWindow)
    commitAt(directory, 'non rattaché, partagé', inWindow)
    git(directory, 'branch', 'autre')
    git(directory, 'switch', '-q', '-c', 'distante')
    commitAt(directory, 'docs(work-items): [FEAT-1] distant', inWindow)
    git(directory, 'switch', '-q', '-c', 'etiquetee', 'main')
    commitAt(directory, 'docs(work-items): [FEAT-1] sous un tag', inWindow)
    git(directory, 'tag', 'essai')
    git(directory, 'switch', '-q', 'main')

    const origin = temporaryDirectory('atelier-history-origin-')
    git(origin, 'init', '-q', '--bare', '-b', 'main')
    git(directory, 'remote', 'add', 'origin', origin)
    git(directory, 'push', '-q', 'origin', 'main', 'distante')
    git(directory, 'fetch', '-q', 'origin')
    git(directory, 'branch', '-q', '-D', 'distante', 'etiquetee')

    writeFileSync(join(directory, 'page.txt'), 'une ligne remisée\n')
    gitAt(directory, inWindow, 'stash', 'push', '-q')
    assert.equal(git(directory, 'stash', 'list').trim().split('\n').length, 1, 'la fixture doit porter un stash')

    git(directory, 'switch', '-q', '--detach')
    commitAt(directory, 'docs(work-items): [FEAT-1] détaché', inWindow)

    const { history } = historyOf(directory)
    assert.deepEqual(attachedSubjects(history), [
      'docs(work-items): [FEAT-1] distant',
      'docs(work-items): [FEAT-1] détaché',
      'docs(work-items): [FEAT-1] partagé',
    ].sort())
    assert.deepEqual(unattachedSubjects(history), ['non rattaché, partagé'], 'seul le commit partagé sans identifiant est non rattaché')
  })
})

describe('commits attached by their subject', () => {
  it('commitFormat personnalisé avec <ID> : commits rattachés à leur chantier, même connu d’une seule branche, avec hash, date, auteur et sujet, comme ceux qui portent « [<ID>] » après leur préfixe ; identifiant inconnu et sujet sans identifiant comptés non rattachés [FEAT-90 AC-10]', () => {
    const directory = historyRepository({ commitFormat: '<ID>: <description>' })
    const first = commitAt(directory, 'FEAT-1: ajoute la page', { at: beforeNow(9), author: 'Ada Lovelace' })
    const bracketed = commitAt(directory, 'docs(work-items): [FEAT-1] format par défaut', inWindow)
    commitAt(directory, 'FEAT-99: chantier inconnu', inWindow)
    commitAt(directory, 'sans identifiant', inWindow)
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-2-x')
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft' })
    const second = commitAt(directory, 'FEAT-2: brouillon', { at: beforeNow(8), author: 'Grace Hopper' })
    git(directory, 'switch', '-q', 'main')

    const { history } = historyOf(directory)
    const comparable = (id) => attachedCommits(history, id).map(({ hash, committedAt, author, subject }) => ({ hash, at: Date.parse(committedAt), author, subject }))
    assert.deepEqual(comparable('FEAT-1'), [
      { hash: first, at: Date.parse(beforeNow(9)), author: 'Ada Lovelace', subject: 'FEAT-1: ajoute la page' },
      { hash: bracketed, at: Date.parse(inWindow.at), author: 'Test', subject: 'docs(work-items): [FEAT-1] format par défaut' },
    ])
    assert.deepEqual(comparable('FEAT-2'), [{ hash: second, at: Date.parse(beforeNow(8)), author: 'Grace Hopper', subject: 'FEAT-2: brouillon' }])
    assert.ok(!history.workItems.some(({ id }) => id === 'FEAT-99'), 'chantier inconnu montré')
    assert.deepEqual(unattachedSubjects(history), ['sans identifiant', 'FEAT-99: chantier inconnu'])
  })

  // One commit with « [FEAT-1] » after its prefix, one that only cites FEAT-1 in its description.
  function historyWithFormat(commitFormat) {
    const directory = historyRepository({ commitFormat })
    commitAt(directory, 'docs(work-items): [FEAT-1] format par défaut', inWindow)
    commitAt(directory, 'docs: FEAT-1 cité dans la description', inWindow)
    return historyOf(directory)
  }

  for (const [label, commitFormat] of [['sans <ID>', '<prefix>: <description>'], ['null', null]]) {
    it(`commitFormat ${label} : seul « [<ID>] » en tête du sujet ou après son préfixe rattache un commit, les autres sont comptés non rattachés, sans avertissement [FEAT-90 AC-10]`, () => {
      const { history, result } = historyWithFormat(commitFormat)
      assert.deepEqual(attachedSubjects(history), ['docs(work-items): [FEAT-1] format par défaut'])
      assert.deepEqual(unattachedSubjects(history), ['docs: FEAT-1 cité dans la description'])
      assert.doesNotMatch(result.stderr, /commitFormat/)
    })
  }

  it('commitFormat invalide : seul « [<ID>] » en tête du sujet ou après son préfixe rattache un commit, avertissement qui nomme la clé et la variable fautive sur la sortie d’erreur, code 0 [FEAT-90 AC-10]', () => {
    const { history, result } = historyWithFormat('[<ID>] <titre>')
    assert.deepEqual(attachedSubjects(history), ['docs(work-items): [FEAT-1] format par défaut'])
    assert.deepEqual(unattachedSubjects(history), ['docs: FEAT-1 cité dans la description'])
    assert.match(result.stderr, /commitFormat.*<titre>/)
  })

  it('hors de commitFormat ou sans lui, « [<ID>] » en tête du sujet ou juste après un préfixe, avec ou sans portée, rattache le commit à un chantier connu ; ailleurs dans le sujet, ou chantier inconnu, le commit reste sans chantier [FEAT-151 AC-31]', () => {
    const ATTACHED = ['[FEAT-1] Titre (#12)', 'docs: [FEAT-1] titre', 'docs(page): [FEAT-1] titre']
    const UNATTACHED = ['[FEAT-99] Titre (#13)', 'docs: [FEAT-99] titre', 'Suite de [FEAT-1]', 'docs: suite de [FEAT-1]', 'Suite du correctif: [FEAT-1] titre']

    for (const config of [{}, { commitFormat: null }]) {
      const directory = historyRepository(config)
      for (const subject of [...ATTACHED, ...UNATTACHED]) {
        commitAt(directory, subject, inWindow)
      }

      const { history } = historyOf(directory)
      assert.deepEqual(attachedCommits(history, 'FEAT-1').map(({ subject }) => subject).sort(), ATTACHED.toSorted(), JSON.stringify(config))
      assert.deepEqual(unattachedSubjects(history).sort(), UNATTACHED.toSorted(), JSON.stringify(config))
    }
  })
})

describe('kinds of the commits without a work item', () => {
  it('chacun porte sa sorte : réservation d’ADR, réservation d’un chantier inconnu, commit de fusion, ou autre, même quand son sujet ressemble à une réservation [FEAT-151 AC-28]', () => {
    const directory = historyRepository()
    commitAt(directory, 'chore: outillage', { at: beforeNow(9) })
    commitAt(directory, 'reserve FEAT-99, à relire', { at: beforeNow(8) })
    commitAt(directory, 'reserve FEAT-99 · Chantier inconnu', { at: beforeNow(7) })
    commitAt(directory, 'reserve ADR 0086 · Une décision', { at: beforeNow(6) })
    git(directory, 'switch', '-q', '-c', 'essai')
    commitAt(directory, 'chore: essai', { at: beforeNow(5) })
    git(directory, 'switch', '-q', 'main')
    gitAt(directory, { at: beforeNow(4) }, 'merge', '-q', '--no-ff', '-m', 'Merge branch essai', 'essai')

    const { history } = historyOf(directory)
    assert.deepEqual(history.unattachedCommits.map(({ subject, kind }) => [subject, kind]), [
      ['Merge branch essai', 'merge'],
      ['chore: essai', 'other'],
      ['reserve ADR 0086 · Une décision', 'adr-reservation'],
      ['reserve FEAT-99 · Chantier inconnu', 'work-item-reservation'],
      ['reserve FEAT-99, à relire', 'other'],
      ['chore: outillage', 'other'],
    ])
  })

  it('la réservation d’un chantier connu est dans les commits de ce chantier, pas parmi ceux sans chantier, quel que soit commitFormat [FEAT-151 AC-29]', () => {
    for (const config of [{}, { commitFormat: null }]) {
      const directory = historyRepository(config)
      commitAt(directory, 'reserve FEAT-1 · Essai', { at: beforeNow(9) })
      commitAt(directory, 'reserve FEAT-99 · Chantier inconnu', { at: beforeNow(8) })

      const { history } = historyOf(directory)
      assert.deepEqual(attachedCommits(history, 'FEAT-1').map(({ subject }) => subject), ['reserve FEAT-1 · Essai'], JSON.stringify(config))
      assert.deepEqual(unattachedSubjects(history), ['reserve FEAT-99 · Chantier inconnu'], JSON.stringify(config))
    }
  })
})

describe('author names of the history', () => {
  it('aucune adresse d’auteur ou de committer dans le modèle ; une adresse dans un nom d’auteur est réduite à sa partie avant « @ » [FEAT-90 AC-12]', () => {
    const directory = historyRepository()
    const names = {
      'jean@x.fr': 'jean',
      'Jean <jean@x.fr>': 'Jean jean',
      'jean@x.fr, paul.b@y.example.org': 'jean, paul.b',
      'jean@société.fr': 'jean',
      'jean@localhost': 'jean',
      'Zoé d’Arc': 'Zoé d’Arc',
    }
    Object.keys(names).forEach((author, index) => commitAt(directory, `docs(work-items): [FEAT-1] commit ${index}`, {
      ...inWindow, author, authorEmail: 'auteur@prive.example', committer: 'committer@prive.example', committerEmail: 'committer@prive.example',
    }))
    const { history, result } = historyOf(directory)
    const authors = Object.fromEntries(attachedCommits(history, 'FEAT-1').map(({ subject, author }) => [subject, author]))
    assert.deepEqual(authors, Object.fromEntries(Object.values(names).map((shown, index) => [`docs(work-items): [FEAT-1] commit ${index}`, shown])))
    assert.doesNotMatch(result.stdout, /@(x\.fr|y\.example|prive\.example|société\.fr|localhost)/)
  })
})

describe('git calls of the history', () => {
  // `count` work items, each signed and closed on its branch with a bypass between the two, then squashed
  // into main; the branches are kept.
  function deliveries(count) {
    const directory = historyRepository()
    for (let number = 1; number <= count; number += 1) {
      const id = `FEAT-${number}`
      const spec = { id, relations: { signed_by: 'Ada Lovelace', signed_at: '2026-12-01' } }
      git(directory, 'switch', '-q', '-c', `feat/${id}-x`, 'main')
      writeWorkItem(directory, spec)
      commitAt(directory, `docs(work-items): [${id}] sign spec`, { at: beforeNow(20) })
      commitAt(directory, 'correctif\n\nAtelier-Bypass: urgence', { at: beforeNow(15) })
      writeWorkItem(directory, { ...spec, status: 'done' })
      commitAt(directory, `docs(work-items): [${id}] close`, { at: beforeNow(10) })
      git(directory, 'switch', '-q', 'main')
      gitAt(directory, { at: beforeNow(5) }, 'merge', '-q', '--squash', `feat/${id}-x`)
      commitAt(directory, `Livraison ${number}`, { at: beforeNow(5) })
    }
    return directory
  }

  it('deux fois plus de branches, de chantiers et de commits : autant d’appels à git [FEAT-90 AC-18]', () => {
    const [single, double] = [2, 4].map((count) => historyCallsOf(deliveries(count)))
    for (const [{ history }, count] of [[single, 2], [double, 4]]) {
      assert.deepEqual(history.workItems.map(({ decisions, bypasses }) => [decisions.length, bypasses.length]), Array(count).fill([2, 1]), 'chaque chantier de la fixture doit avoir une fusion, une signature et un débrayage')
    }
    assert.equal(double.calls, single.calls)
  })
})

describe('atelier overview --html, history section', () => {
  it('auteurs montrés sans adresse : ni celle de l’auteur ou du committer dans la page, ni celle qu’un nom d’auteur contient [FEAT-90 AC-12]', () => {
    const directory = historyRepository()
    const addresses = { authorEmail: 'auteur@prive.example', committer: 'committer@prive.example', committerEmail: 'committer@prive.example' }
    commitAt(directory, 'docs(work-items): [FEAT-1] commit', { ...inWindow, ...addresses, author: 'Jean <jean@x.fr>' })
    commitAt(directory, 'chore: réparation\n\nAtelier-Bypass: panne', { ...inWindow, ...addresses, author: 'paul.b@y.example' })
    const html = historyPageOf(directory)
    const panel = elementWith(html, 'id="atelier-history"')
    for (const [author, place] of [['Jean jean', panel], ['paul.b', sectionTitled(html, 'Incohérences')]]) {
      assert.ok(visibleText(place).includes(author), `auteur « ${author} » absent : ${visibleText(place)}`)
    }
    assert.doesNotMatch(html, /@(x\.fr|y\.example|prive\.example)/)
  })
})
