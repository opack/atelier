import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { followUpState, parseFollowUps } from '../lib/follow-ups.mjs'

// Follow-ups of a report: the « Suites » section, its F<n> items, their closing lines, and the state
// of a follow-up given the work items that cite it in rel_origin.

const report = (suites) => `# Bilan : FIX-22 Essai

## 6. Dette assumée
- F9 : une limite, pas une suite.

## 7. Suites
${suites}

## 8. Verdict de revue
- F8 : pas une suite non plus.
`

const ids = (followUps) => followUps.map((followUp) => followUp.id)

describe('lecture de la section « Suites » d’un bilan', () => {
  it('lit chaque suite, son texte et ses sous-éléments [FEAT-45 AC-1]', () => {
    const followUps = parseFollowUps(report('- F1 : texte un\n  - détail a\n  - détail b\n- F2 : texte deux'))
    assert.deepEqual(ids(followUps), ['F1', 'F2'])
    assert.equal(followUps[0].text, 'texte un')
    assert.deepEqual(followUps[0].details, ['détail a', 'détail b'])
    assert.equal(followUps[1].text, 'texte deux')
    assert.deepEqual(followUps[1].details, [])
  })

  it('ignore les commentaires HTML refermés, et les autres sections [FEAT-45 AC-1]', () => {
    const followUps = parseFollowUps(report('<!-- Format : - F1 : …\n- F3 : exemple -->\n- F1 : la seule'))
    assert.deepEqual(ids(followUps), ['F1'])
    assert.equal(followUps[0].text, 'la seule')
  })

  it('reconnaît le titre avec ou sans son numéro [FEAT-45 AC-1]', () => {
    const withoutNumber = report('- F1 : texte un').replace('## 7. Suites', '## Suites')
    assert.deepEqual(ids(parseFollowUps(withoutNumber)), ['F1'])
  })

  it('un bilan sans section « Suites » n’a aucune suite [FEAT-45 AC-1]', () => {
    assert.deepEqual(parseFollowUps('# Bilan : FIX-22\n\n## 6. Dette et suites\n- une puce\n'), [])
  })
})

describe('lignes de fermeture', () => {
  const closing = (line) => parseFollowUps(report(`- F1 : texte un\n  - détail\n  ${line}`))[0]

  it('« écartée » et « faite » datées et motivées ferment la suite, hors des sous-éléments [FEAT-45 AC-2]', () => {
    for (const [line, kind] of [['- écartée le 2026-12-01 : pas utile', 'dismissed'], ['- faite le 2026-12-01 : vérifié au bump', 'done']]) {
      const followUp = closing(line)
      assert.deepEqual(followUp.closure, { kind, date: '2026-12-01', text: line.split(' : ')[1] }, line)
      assert.deepEqual(followUp.details, ['détail'], line)
      assert.deepEqual(followUp.malformedClosures, [], line)
      assert.equal(followUpState(followUp, []).state, 'closed', line)
    }
  })

  it('une ligne sans date, avec une date invalide ou sans texte ne ferme rien et est signalée [FEAT-45 AC-2]', () => {
    for (const line of ['- écartée : pas utile', '- faite le 2026-13-01 : vérifié', '- écartée le 2026-12-01 :', '- faite le 2026-12-01']) {
      const followUp = closing(line)
      assert.equal(followUp.closure, null, line)
      assert.equal(followUp.malformedClosures.length, 1, line)
      assert.equal(followUpState(followUp, []).state, 'open', line)
    }
  })
})

describe('état d’une suite selon les chantiers qui la citent', () => {
  const open = () => parseFollowUps(report('- F1 : texte un'))[0]
  const closed = () => parseFollowUps(report('- F1 : texte un\n  - écartée le 2026-12-01 : pas utile'))[0]
  // A citing work item: its status in the current tree (null when it is not there) and its other branches.
  const citing = (id, status, branches = []) => ({ id, status, branches })

  it('sans chantier qui la cite, elle est ouverte [FEAT-45 AC-3]', () => {
    assert.deepEqual(followUpState(open(), []), { state: 'open', by: [] })
  })

  it('un chantier ouvert ici ou seulement sur une autre branche la met en cours, avec où il vit [FEAT-45 AC-3]', () => {
    assert.deepEqual(followUpState(open(), [citing('FEAT-50', 'signed')]), { state: 'in-progress', by: [{ id: 'FEAT-50', branches: [] }] })
    assert.deepEqual(followUpState(open(), [citing('FEAT-51', null, ['feat/FEAT-51-x'])]), {
      state: 'in-progress',
      by: [{ id: 'FEAT-51', branches: ['feat/FEAT-51-x'] }],
    })
  })

  it('un chantier done ici la ferme, un chantier abandoned la laisse ouverte [FEAT-45 AC-3]', () => {
    assert.equal(followUpState(open(), [citing('FEAT-50', 'done')]).state, 'closed')
    assert.deepEqual(followUpState(open(), [citing('FEAT-50', 'abandoned')]), { state: 'open', by: [] })
  })

  it('done sur une autre branche seulement ne la ferme pas : statut jugé dans l’arbre courant [FEAT-45 AC-3]', () => {
    assert.equal(followUpState(open(), [citing('FEAT-51', null, ['feat/FEAT-51-x'])]).state, 'in-progress')
  })

  it('plusieurs citants : fermeture, puis done ici, puis en cours (tous listés), abandoned ignorés [FEAT-45 AC-4]', () => {
    const inProgress = [citing('FEAT-50', 'signed'), citing('FEAT-51', null, ['feat/FEAT-51-x'])]
    assert.equal(followUpState(closed(), inProgress).state, 'closed', 'la ligne de fermeture l’emporte')
    assert.equal(followUpState(open(), [...inProgress, citing('FEAT-52', 'done')]).state, 'closed', 'un citant done ici l’emporte')
    assert.deepEqual(followUpState(open(), [citing('FEAT-53', 'abandoned'), ...inProgress]), {
      state: 'in-progress',
      by: [{ id: 'FEAT-50', branches: [] }, { id: 'FEAT-51', branches: ['feat/FEAT-51-x'] }],
    })
    assert.deepEqual(followUpState(open(), [citing('FEAT-53', 'abandoned'), citing('FEAT-54', 'abandoned')]), { state: 'open', by: [] })
  })
})

describe('lignes à la marge de la section « Suites »', () => {
  it('un élément sans identifiant coupe la suite précédente : sa fermeture ne la ferme pas [FEAT-45 AC-2]', () => {
    const [followUp] = parseFollowUps(report('- F1 : texte un\n- pas d’identifiant\n  - faite le 2026-12-01 : vérifié'))
    assert.equal(followUp.closure, null)
    assert.equal(followUpState(followUp, []).state, 'open')
  })

  it('une fermeture écrite sans retrait ne ferme pas la suite et est signalée [FEAT-45 AC-2]', () => {
    const followUps = parseFollowUps(report('- F1 : texte un\n- faite le 2026-12-01 : vérifié'))
    assert.deepEqual(ids(followUps), ['F1'])
    assert.equal(followUps[0].closure, null)
    assert.equal(followUps[0].malformedClosures.length, 1)
  })

  it('le mot-clé de fermeture est reconnu quelle que soit sa casse [FEAT-45 AC-2]', () => {
    const [followUp] = parseFollowUps(report('- F1 : texte un\n  - Écartée le 2026-12-01 : pas utile'))
    assert.deepEqual(followUp.closure, { kind: 'dismissed', date: '2026-12-01', text: 'pas utile' })
    assert.deepEqual(followUp.details, [])
  })

  it('une fermeture placée avant les sous-éléments ferme la suite et les laisse en détails [FEAT-45 AC-2]', () => {
    const [followUp] = parseFollowUps(report('- F1 : texte un\n  - faite le 2026-12-01 : vérifié\n  - détail'))
    assert.equal(followUp.closure?.kind, 'done')
    assert.deepEqual(followUp.details, ['détail'])
  })

  it('un titre de niveau 1 ferme la section [FEAT-45 AC-1]', () => {
    assert.deepEqual(ids(parseFollowUps(report('- F1 : texte un\n\n# Annexe\n- F2 : hors section'))), ['F1'])
  })
})

describe('formes de liste de la section « Suites »', () => {
  it('lit une suite écrite avec un espace de retrait, `+`, `*`, `1.` ou `1)` en marqueur [FEAT-45 AC-1]', () => {
    for (const line of [' - F1 : texte un', '+ F1 : texte un', '* F1 : texte un', '1. F1 : texte un', '1) F1 : texte un', ' 1. F1 : texte un']) {
      const followUps = parseFollowUps(report(line))
      assert.deepEqual(ids(followUps), ['F1'], line)
      assert.equal(followUps[0].text, 'texte un', line)
    }
  })

  it('lit une liste numérotée de suites, chacune avec ses sous-éléments [FEAT-45 AC-1]', () => {
    const followUps = parseFollowUps(report('1. F1 : texte un\n   - détail\n2. F2 : texte deux'))
    assert.deepEqual(ids(followUps), ['F1', 'F2'])
    assert.deepEqual(followUps[0].details, ['détail'])
  })

  it('une fermeture en sous-élément numéroté ou marqué `+` ferme la suite [FEAT-45 AC-2]', () => {
    for (const line of ['  1. faite le 2026-12-01 : vérifié', '  1) faite le 2026-12-01 : vérifié', '  + faite le 2026-12-01 : vérifié']) {
      const [followUp] = parseFollowUps(report(`- F1 : texte un\n${line}`))
      assert.deepEqual(followUp.closure, { kind: 'done', date: '2026-12-01', text: 'vérifié' }, line)
    }
  })
})
