import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { pathToFileURL } from 'node:url'
import { git, headOf, template, temporaryDirectory, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { attachedSubjects, beforeNow, commitAt, gitAt, historyOf, historyRepository, unattachedSubjects } from './helpers-history.mjs'
import { setProjectLanguage } from './helpers-language.mjs'

// `atelier overview --json`, section `history`, on real repositories: the signatures and the verdicts,
// read in the documents at the first commit that carries them.

const SIGNED_AT = '2026-12-01'

// Writes the spec of `id` signed by `signedBy` on `signedAt`; `spec`: other fields of writeWorkItem.
function writeSigned(directory, id, { signedBy = 'Ada Lovelace', signedAt = SIGNED_AT, ...spec } = {}) {
  writeWorkItem(directory, { id, relations: { signed_by: signedBy, signed_at: signedAt }, ...spec })
}

// Commits the signature of `id` made `days` days before NOW; returns the hash.
function signAt(directory, id, days, fields) {
  writeSigned(directory, id, fields)
  return commitAt(directory, `docs(work-items): [${id}] sign spec`, { at: beforeNow(days) })
}

// Commits the signed spec of `id` with another body; returns the hash.
function amendAt(directory, id, at) {
  writeSigned(directory, id, { body: 'Texte amendé.\n' })
  return commitAt(directory, `docs(work-items): [${id}] amend`, { at })
}

// The report template, its lines « Verdict » and « Date » replaced by the given ones.
function reportWith({ verdict = '- Verdict :', date = '- Date :' } = {}) {
  const empty = template('report')
  const filled = empty.replace(/^- Verdict :$/m, verdict).replace(/^- Date :$/m, date)
  assert.match(empty, /^- Verdict :$/m, 'le template de bilan doit porter une ligne « Verdict » vide')
  assert.match(empty, /^- Date :$/m, 'le template de bilan doit porter une ligne « Date » vide')
  return { 'report.md': filled }
}

const decisionsOf = (history, id) => history.workItems.find((workItem) => workItem.id === id)?.decisions ?? []

// The decisions of `id` as [kind, hash of the commit].
const kindsOf = (history, id) => decisionsOf(history, id).map(({ kind, commit }) => [kind, commit.hash])

describe('signatures of the history', () => {
  it('spec qui passe à signed : signature montrée avec signed_by, la date signed_at et son commit, qui n’est ni répété parmi les autres commits ni compté non rattaché [FEAT-90 AC-4]', () => {
    const directory = historyRepository()
    writeSigned(directory, 'FEAT-1')
    const subject = 'docs(work-items): [FEAT-1] sign spec'
    const hash = commitAt(directory, subject, { at: beforeNow(10), author: 'Machine' })
    const { history } = historyOf(directory)
    assert.deepEqual(history.workItems, [{
      id: 'FEAT-1',
      decisions: [{
        kind: 'signature',
        date: SIGNED_AT,
        dateFromCommit: false,
        signedBy: 'Ada Lovelace',
        commit: { repository: 'project', hash, committedAt: beforeNow(10), author: 'Machine', subject },
      }],
      bypasses: [],
      commits: [],
    }])
    assert.deepEqual(unattachedSubjects(history), [])
  })

  it('ni une spec draft qui porte signed_by et signed_at, ni une spec signed sans signataire ne sont une signature : elle est au commit qui réunit les trois [FEAT-90 AC-4]', () => {
    const directory = historyRepository()
    signAt(directory, 'FEAT-1', 12, { status: 'draft' })
    signAt(directory, 'FEAT-1', 11, { signedBy: '' })
    const signed = signAt(directory, 'FEAT-1', 10)
    const { history } = historyOf(directory)
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['signature', signed]])
  })

  it('signataire corrigé et verdict remplacé dans un commit suivant : chaque décision garde la valeur et le commit d’origine [FEAT-90 AC-4, AC-6]', () => {
    const directory = historyRepository()
    const signed = signAt(directory, 'FEAT-1', 12, { signedBy: 'Machine' })
    signAt(directory, 'FEAT-1', 11)
    writeSigned(directory, 'FEAT-1', { files: reportWith({ verdict: '- Verdict : refusé', date: '- Date : 2026-12-10' }) })
    const refused = commitAt(directory, 'docs(work-items): [FEAT-1] refusé', { at: beforeNow(6) })
    writeSigned(directory, 'FEAT-1', { files: reportWith({ verdict: '- Verdict : accepté', date: '- Date : 2026-12-15' }) })
    commitAt(directory, 'docs(work-items): [FEAT-1] accepté', { at: beforeNow(5) })
    const { history } = historyOf(directory)
    assert.deepEqual(decisionsOf(history, 'FEAT-1').map(({ kind, date, signedBy, verdict, commit }) => ({ kind, date, value: signedBy ?? verdict, hash: commit.hash })), [
      { kind: 'verdict', date: '2026-12-10', value: 'refusé', hash: refused },
      { kind: 'signature', date: SIGNED_AT, value: 'Machine', hash: signed },
    ])
  })

  it('un chantier dont la seule action est une décision est rangé à la date de commit de cette décision [FEAT-90 AC-4]', () => {
    const directory = historyRepository()
    // Subjects without identifier: only the decision places FEAT-1 and FEAT-3.
    writeSigned(directory, 'FEAT-3')
    commitAt(directory, 'signature ancienne', { at: beforeNow(12) })
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft' })
    commitAt(directory, 'docs(work-items): [FEAT-2] brouillon', { at: beforeNow(8) })
    writeSigned(directory, 'FEAT-1')
    commitAt(directory, 'signature récente', { at: beforeNow(3) })
    const { history } = historyOf(directory)
    assert.deepEqual(history.workItems.map(({ id }) => id), ['FEAT-1', 'FEAT-2', 'FEAT-3'])
    assert.deepEqual(unattachedSubjects(history), [])
  })

  it('chantiers qui ont une décision et des commits : rangés à la date de commit de leur action la plus récente, quelle que soit sa nature [FEAT-90 AC-4]', () => {
    const directory = historyRepository()
    // Signatures in subjects without identifier: only the decision dates them.
    writeSigned(directory, 'FEAT-3')
    commitAt(directory, 'signature ancienne', { at: beforeNow(12) })
    commitAt(directory, 'docs(work-items): [FEAT-1] suite', { at: beforeNow(10) })
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft' })
    commitAt(directory, 'docs(work-items): [FEAT-2] brouillon', { at: beforeNow(5) })
    writeSigned(directory, 'FEAT-1')
    commitAt(directory, 'signature récente', { at: beforeNow(2) })
    commitAt(directory, 'docs(work-items): [FEAT-3] suite', { at: beforeNow(1) })
    const { history } = historyOf(directory)
    assert.deepEqual(history.workItems.map(({ id, decisions, commits }) => [id, decisions.length, commits.length]), [
      ['FEAT-3', 1, 1],
      ['FEAT-1', 1, 1],
      ['FEAT-2', 0, 1],
    ])
  })

  it('signature dans un commit dont le sujet nomme un autre chantier : montrée sous le chantier signé, commit ni rattaché à l’autre ni compté non rattaché [FEAT-90 AC-4, AC-10]', () => {
    const directory = historyRepository()
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft' })
    commitAt(directory, 'chore: brouillon', { at: beforeNow(100) })
    writeSigned(directory, 'FEAT-1')
    const signed = commitAt(directory, 'docs(work-items): [FEAT-2] suite', { at: beforeNow(10) })
    const { history, model } = historyOf(directory)
    assert.ok(model.workItems.some(({ id }) => id === 'FEAT-2'), 'la fixture doit porter FEAT-2 parmi les chantiers connus')
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['signature', signed]])
    assert.deepEqual(attachedSubjects(history), [])
    assert.deepEqual(unattachedSubjects(history), [])
  })

  it('la décision d’un chantier supprimé de toutes les branches n’est pas montrée, son commit compte dans les non rattachés [FEAT-90 AC-4, AC-10]', () => {
    const directory = historyRepository()
    const known = signAt(directory, 'FEAT-1', 12)
    signAt(directory, 'FEAT-2', 10)
    rmSync(workItemDirectoryOf(directory, 'FEAT-2'), { recursive: true })
    commitAt(directory, 'chore: retire un dossier', { at: beforeNow(5) })
    const { history } = historyOf(directory)
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['signature', known]])
    assert.deepEqual(history.workItems.map(({ id }) => id), ['FEAT-1'])
    assert.deepEqual(unattachedSubjects(history), ['chore: retire un dossier', 'docs(work-items): [FEAT-2] sign spec'])
  })
})

describe('verdicts of the history', () => {
  it('ligne « Verdict » vide puis remplie : verdict montré avec son texte et la ligne « Date » au commit qui la remplit, pas à celui qui crée le bilan [FEAT-90 AC-6]', () => {
    const directory = historyRepository()
    const signed = signAt(directory, 'FEAT-1', 20)
    writeSigned(directory, 'FEAT-1', { files: reportWith() })
    commitAt(directory, 'docs(work-items): [FEAT-1] bilan', { at: beforeNow(10) })
    writeSigned(directory, 'FEAT-1', { files: reportWith({ verdict: '- Verdict : accepté avec exceptions (RD1)', date: '- Date : 2026-12-14' }) })
    const subject = 'docs(work-items): [FEAT-1] verdict'
    const hash = commitAt(directory, subject, { at: beforeNow(5) })
    const { history } = historyOf(directory)
    const [verdict] = decisionsOf(history, 'FEAT-1')
    assert.deepEqual(verdict, {
      kind: 'verdict',
      date: '2026-12-14',
      dateFromCommit: false,
      verdict: 'accepté avec exceptions (RD1)',
      commit: { repository: 'project', hash, committedAt: beforeNow(5), author: 'Test', subject },
    })
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['verdict', hash], ['signature', signed]], 'décisions de la plus récente à la plus ancienne')
    assert.deepEqual(attachedSubjects(history), ['docs(work-items): [FEAT-1] bilan'])
  })

  it('chantiers de langues mêlées : verdict montré dans chaque langue, quelle que soit celle du projet et même si une ancienne version de la spec est illisible ; langue inconnue : signature sans verdict [FEAT-62 AC-4, AC-9]', () => {
    const directory = historyRepository()
    const specOf = (id, header = {}, files = {}) => writeWorkItem(directory, { id, relations: { signed_by: 'Ada', signed_at: SIGNED_AT, ...header }, files })
    const headers = { 'FEAT-1': {}, 'FEAT-2': { language: 'en' }, 'FEAT-3': { language: 'de' }, 'FEAT-4': { language: 'en' }, 'FEAT-5': { slice: 'chantier' } }
    for (const [id, header] of Object.entries(headers)) specOf(id, id === 'FEAT-4' ? { language: 'EN' } : header)
    commitAt(directory, 'docs: signatures', { at: beforeNow(20) })
    specOf('FEAT-4', headers['FEAT-4'])
    commitAt(directory, 'docs: langue corrigée', { at: beforeNow(15) })
    const files = reportWith({ verdict: '- Verdict : ok', date: '- Date : 2026-12-10' })
    for (const [id, header] of Object.entries(headers)) specOf(id, header, files)
    commitAt(directory, 'docs: verdicts', { at: beforeNow(10) })
    specOf('FEAT-5', { slice: 'work-item' }, files)
    commitAt(directory, 'docs: slice corrigé', { at: beforeNow(5) })

    const both = [['verdict', '2026-12-10'], ['signature', SIGNED_AT]]
    const expected = { 'FEAT-1': both, 'FEAT-2': both, 'FEAT-3': [['signature', SIGNED_AT]], 'FEAT-4': both, 'FEAT-5': both }
    for (const language of [undefined, 'en', 'de']) {
      setProjectLanguage(directory, language)
      const { history } = historyOf(directory)
      const shown = Object.keys(headers).map((id) => [id, decisionsOf(history, id).map(({ kind, date }) => [kind, date])])
      assert.deepEqual(Object.fromEntries(shown), expected, `langue du projet : ${language}`)
    }
  })
})

describe('first commit of a decision', () => {
  // FEAT-1 signed on the branch `feat` `days` days before NOW, `main` checked out without the signature.
  function signedOnBranch(days) {
    const directory = historyRepository()
    git(directory, 'switch', '-q', '-c', 'feat')
    const signed = signAt(directory, 'FEAT-1', days)
    git(directory, 'switch', '-q', 'main')
    return { directory, signed }
  }

  it('signature recopiée par cherry-pick : seul le plus ancien par date de commit est retenu, la copie est un commit ordinaire [FEAT-90 AC-8]', () => {
    const { directory, signed } = signedOnBranch(10)
    gitAt(directory, { at: beforeNow(5) }, 'cherry-pick', 'feat')
    const copy = headOf(directory)
    assert.notEqual(copy, signed, 'la fixture doit porter deux commits')
    const { history } = historyOf(directory)
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['signature', signed]])
    assert.deepEqual(history.workItems[0].commits.map(({ hash }) => hash), [copy])
  })

  it('copie plus ancienne que l’original : la date de commit départage, pas l’ordre de création [FEAT-90 AC-8]', () => {
    const { directory } = signedOnBranch(5)
    gitAt(directory, { at: beforeNow(10) }, 'cherry-pick', 'feat')
    const { history } = historyOf(directory)
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['signature', headOf(directory)]])
  })

  // How a signature made before the window comes back in a commit of the window.
  const returns = {
    'recopiée par cherry-pick': (directory) => gitAt(directory, { at: beforeNow(10) }, 'cherry-pick', 'feat'),
    'apportée par un commit de fusion': (directory) => gitAt(directory, { at: beforeNow(10) }, 'merge', '-q', '--no-ff', '-m', 'docs(work-items): [FEAT-1] fusion', 'feat'),
    'dans une spec amendée': (directory) => {
      git(directory, 'switch', '-q', 'feat')
      amendAt(directory, 'FEAT-1', beforeNow(10))
    },
  }
  for (const [label, bringBack] of Object.entries(returns)) {
    it(`signature hors fenêtre ${label} dans la fenêtre : aucune signature montrée pour ce chantier [FEAT-90 AC-8]`, () => {
      const { directory } = signedOnBranch(100)
      bringBack(directory)
      const recent = signAt(directory, 'FEAT-2', 8)
      const { history } = historyOf(directory)
      assert.deepEqual(kindsOf(history, 'FEAT-2'), [['signature', recent]])
      assert.deepEqual(kindsOf(history, 'FEAT-1'), [])
      assert.equal(history.workItems.find(({ id }) => id === 'FEAT-1')?.commits.length, 1, 'le commit de la fenêtre reste un commit ordinaire')
    })
  }

  for (const [label, at] of [['à la même date', beforeNow(10)], ['daté avant lui par l’horloge', beforeNow(12)]]) {
    it(`un descendant ${label} qui porte la même signature : l’ancêtre est retenu [FEAT-90 AC-8]`, () => {
      const directory = historyRepository()
      const signed = signAt(directory, 'FEAT-1', 10)
      amendAt(directory, 'FEAT-1', at)
      const { history } = historyOf(directory)
      assert.deepEqual(kindsOf(history, 'FEAT-1'), [['signature', signed]])
    })
  }

  for (const [label, at] of [['à la même date', beforeNow(10)], ['daté avant elle par l’horloge', beforeNow(12)]]) {
    it(`un descendant ${label}, séparé de la signature par un commit sans document de chantier, qui porte la même signature : le premier commit est retenu [FEAT-90 AC-8]`, () => {
      const directory = historyRepository()
      const signed = signAt(directory, 'FEAT-1', 10)
      commitAt(directory, 'chore: sans document', { at: beforeNow(10) })
      amendAt(directory, 'FEAT-1', at)
      const { history } = historyOf(directory)
      assert.deepEqual(kindsOf(history, 'FEAT-1'), [['signature', signed]])
    })
  }
})

describe('date of a decision', () => {
  // The only decision of FEAT-1, committed in the window after `write`.
  function decisionAfter(write) {
    const directory = historyRepository()
    write(directory)
    commitAt(directory, 'docs(work-items): [FEAT-1] décision', { at: beforeNow(10) })
    const decisions = decisionsOf(historyOf(directory).history, 'FEAT-1')
    assert.equal(decisions.length, 1)
    return decisions[0]
  }
  const withReport = (date) => (directory) => writeWorkItem(directory, { id: 'FEAT-1', status: 'draft', files: reportWith({ verdict: '- Verdict : accepté', date }) })

  for (const [label, kind, write] of [
    ['signed_at illisible', 'signature', (directory) => writeSigned(directory, 'FEAT-1', { signedAt: '08/12/2026' })],
    ['ligne « Date » du bilan absente', 'verdict', withReport('')],
    ['ligne « Date » du bilan vide', 'verdict', withReport('- Date :')],
    ['ligne « Date » du bilan illisible', 'verdict', withReport('- Date : 08/12/2026')],
  ]) {
    it(`${label} : décision montrée à la date de son commit, signalée comme telle [FEAT-90 AC-9]`, () => {
      const decision = decisionAfter(write)
      assert.equal(decision.kind, kind)
      assert.equal(decision.date, beforeNow(10))
      assert.equal(decision.dateFromCommit, true)
    })
  }
})

describe('decisions without attachment by the subject', () => {
  for (const [label, commitFormat] of [['null', null], ['sans <ID>', '<prefix>: <description>']]) {
    it(`commitFormat ${label} : signature montrée à son commit, les autres commits comptés non rattachés [FEAT-90 AC-10]`, () => {
      const directory = historyRepository({ commitFormat })
      const signed = signAt(directory, 'FEAT-1', 10)
      commitAt(directory, 'docs: FEAT-1 cité dans la suite', { at: beforeNow(5) })
      const { history } = historyOf(directory)
      assert.deepEqual(kindsOf(history, 'FEAT-1'), [['signature', signed]])
      assert.deepEqual(attachedSubjects(history), [])
      assert.deepEqual(unattachedSubjects(history), ['docs: FEAT-1 cité dans la suite'])
    })
  }
})

describe('decisions of a shallow history', () => {
  // A clone of every branch of `directory`, limited to the last `depth` commits of each.
  function shallowClone(directory, depth) {
    const clone = join(temporaryDirectory('atelier-history-shallow-'), 'clone')
    git(directory, 'clone', '-q', '--depth', String(depth), '--no-single-branch', pathToFileURL(directory).href, clone)
    assert.equal(git(clone, 'rev-parse', '--is-shallow-repository').trim(), 'true', 'la fixture doit être superficielle')
    return clone
  }

  it('historique incomplet ; signature et verdict déjà portés à la limite, puis spec amendée dans la fenêtre : montrés à aucun commit ; une signature prise après la limite est montrée [FEAT-90 AC-13]', () => {
    const directory = historyRepository()
    const files = reportWith({ verdict: '- Verdict : accepté', date: '- Date : 2026-12-02' })
    writeSigned(directory, 'FEAT-1', { files })
    commitAt(directory, 'docs(work-items): [FEAT-1] décisions', { at: beforeNow(20) })
    const boundary = commitAt(directory, 'docs(work-items): [FEAT-1] limite', { at: beforeNow(15) })
    writeSigned(directory, 'FEAT-1', { files, body: 'Texte amendé.\n' })
    commitAt(directory, 'docs(work-items): [FEAT-1] amend', { at: beforeNow(10) })
    const signed = signAt(directory, 'FEAT-2', 5)
    const clone = shallowClone(directory, 3)
    assert.equal(git(clone, 'rev-list', '--max-parents=0', 'HEAD').trim(), boundary, 'la fixture doit avoir sa limite au commit « limite »')
    const { history } = historyOf(clone)
    assert.equal(history.incomplete, true)
    assert.deepEqual(kindsOf(history, 'FEAT-2'), [['signature', signed]])
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [])
    assert.deepEqual(attachedSubjects(history), ['docs(work-items): [FEAT-1] amend', 'docs(work-items): [FEAT-1] limite'])
  })

  it('signature à la limite d’une branche et recopiée plus tard sur une autre : la copie n’est pas montrée comme signature [FEAT-90 AC-13]', () => {
    const directory = historyRepository()
    git(directory, 'switch', '-q', '-c', 'feat')
    const boundary = signAt(directory, 'FEAT-1', 20)
    commitAt(directory, 'docs(work-items): [FEAT-1] suite', { at: beforeNow(15) })
    commitAt(directory, 'docs(work-items): [FEAT-1] fin', { at: beforeNow(14) })
    git(directory, 'switch', '-q', 'main')
    const before = commitAt(directory, 'chore: avant la copie', { at: beforeNow(12) })
    gitAt(directory, { at: beforeNow(10) }, 'cherry-pick', boundary)
    const signed = signAt(directory, 'FEAT-2', 5)
    const clone = shallowClone(directory, 3)
    assert.deepEqual(git(clone, 'rev-list', '--max-parents=0', '--all').trim().split('\n').sort(), [before, boundary].sort(), 'la fixture doit avoir la signature à la limite d’une branche, pas la copie')
    const { history } = historyOf(clone)
    assert.deepEqual(kindsOf(history, 'FEAT-2'), [['signature', signed]])
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [])
  })
})
