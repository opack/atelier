import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isOff, renderTitle, stepWord } from '../lib/title.mjs'
import { REMEMBERED_SESSIONS, rememberTitle, shouldWriteTitle, titleHookAnswer } from '../lib/title.mjs'

// The summary the title is rendered from: a child of EPIC-55, lot 6, in slice 2 of 4.
const summary = (overrides = {}) => ({
  id: 'TEC-80',
  title: 'Retirer les tests de chantier restants',
  type: 'TEC',
  epicId: 'EPIC-55',
  lot: 6,
  slice: 2,
  sliceCount: 4,
  step: 'tests',
  branch: 'tec/TEC-80-retirer-tests-chantier',
  ...overrides,
})

// The default value of the option.
const DEFAULT_FORMAT = '{?[E{epic}{? L{lot}}] }{id} {progress} · {title}'

const titleOf = (format, values) => {
  const rendered = renderTitle(format, summary(values))
  assert.equal(rendered.error, null, `format ${format} : ${rendered.error}`)
  return rendered.title
}

describe('title placeholders', () => {
  it('chaque placeholder seul vaut la donnée du résumé [FEAT-107 AC-3]', () => {
    const expected = {
      '{id}': 'TEC-80',
      '{title}': 'Retirer les tests de chantier restants',
      '{type}': 'TEC',
      '{epic}': '55',
      '{epic_id}': 'EPIC-55',
      '{lot}': '6',
      '{slice}': '2',
      '{slices}': '4',
      '{progress}': '2/4',
      '{step}': 'tests',
      '{branch}': 'tec/TEC-80-retirer-tests-chantier',
    }
    for (const [format, value] of Object.entries(expected)) {
      assert.equal(titleOf(format), value, format)
    }
  })

  it('chaque placeholder vaut une chaîne vide quand sa donnée manque [FEAT-107 AC-3]', () => {
    const missing = {
      '{title}': { title: null },
      '{type}': { type: null },
      '{epic}': { epicId: null },
      '{epic_id}': { epicId: null },
      '{lot}': { lot: null },
      '{slice}': { slice: null, sliceCount: null },
      '{slices}': { slice: null, sliceCount: null },
      '{step}': { step: '' },
      '{branch}': { branch: null },
      '{id}': { id: null },
      '{progress}': { slice: null, sliceCount: null, step: '' },
    }
    for (const [format, values] of Object.entries(missing)) {
      assert.equal(titleOf(`a${format}b`, values), 'ab', format)
    }
  })

  it('un chantier clos en cours de tranche a {slice} et {slices} vides [FEAT-107 AC-3]', () => {
    for (const step of ['done', 'abandoned']) {
      assert.equal(titleOf('a{slice}b{slices}c', { slice: 2, sliceCount: 4, step }), 'abc', step)
    }
  })

  it('le texte hors placeholders est rendu tel quel, accents et « · » compris [FEAT-107 AC-3]', () => {
    assert.equal(titleOf('Chantier {id} · étape {step} — [{type}]'), 'Chantier TEC-80 · étape tests — [TEC]')
  })

  it('une donnée absente du résumé (undefined) vaut aussi une chaîne vide [FEAT-107 AC-3]', () => {
    const rendered = renderTitle('a{lot}b{branch}c', { id: 'FEAT-1', title: 'T', type: 'FEAT', step: 'spec' })
    assert.deepEqual(rendered, { title: 'abc', error: null })
  })
})

describe('step word', () => {
  const state = (overrides = {}) => ({ status: 'signed', type: 'FEAT', hasPlan: true, nextCommand: null, ...overrides })

  it('un chantier clos donne done ou abandoned, quelle que soit la prochaine commande [FEAT-107 AC-4]', () => {
    assert.equal(stepWord(state({ status: 'done' })), 'done')
    assert.equal(stepWord(state({ status: 'abandoned' })), 'abandoned')
    assert.equal(stepWord(state({ status: 'done', type: 'EPIC' })), 'done')
    assert.equal(stepWord(state({ status: 'abandoned', nextCommand: '/atelier:build' })), 'abandoned')
  })

  it('chaque commande d’étape donne son mot [FEAT-107 AC-4]', () => {
    const words = {
      '/atelier:new': 'spec',
      '/atelier:sign': 'spec',
      '/atelier:plan': 'plan',
      '/atelier:write-tests': 'tests',
      '/atelier:build': 'build',
      '/atelier:review': 'review',
      '/atelier:close': 'bilan',
    }
    for (const [nextCommand, word] of Object.entries(words)) {
      assert.equal(stepWord(state({ nextCommand })), word, nextCommand)
    }
    assert.equal(stepWord(state({ status: 'draft', hasPlan: false, nextCommand: '/atelier:sign' })), 'spec', 'spec en brouillon')
    assert.equal(stepWord(state({ status: null, hasPlan: false, nextCommand: '/atelier:new' })), 'spec', 'pas de spec')
  })

  it('un EPIC signé et planifié donne lots, sauf en revue et en clôture [FEAT-107 AC-4]', () => {
    const epic = (nextCommand) => stepWord(state({ type: 'EPIC', nextCommand }))
    assert.equal(epic('/atelier:new'), 'lots', 'enfants à ouvrir')
    assert.equal(epic(null), 'lots', 'enfants en cours')
    assert.equal(epic('/atelier:review'), 'review')
    assert.equal(epic('/atelier:close'), 'bilan')
    assert.equal(stepWord(state({ type: 'epic', nextCommand: null })), 'lots', 'type en minuscules')
  })

  it('un EPIC sans plan ou non signé suit la table des commandes [FEAT-107 AC-4]', () => {
    assert.equal(stepWord(state({ type: 'EPIC', hasPlan: false, nextCommand: '/atelier:plan' })), 'plan')
    assert.equal(stepWord(state({ type: 'EPIC', status: 'draft', hasPlan: false, nextCommand: '/atelier:sign' })), 'spec')
  })

  it('hors de ces cas, spec pour une spec en brouillon, sinon vide [FEAT-107 AC-4]', () => {
    assert.equal(stepWord(state({ status: 'draft', hasPlan: false, nextCommand: null })), 'spec')
    assert.equal(stepWord(state({ nextCommand: null })), '')
    assert.equal(stepWord(state({ nextCommand: '/atelier:init' })), '')
  })
})

describe('progress', () => {
  it('vaut tranche/nombre de tranches dans un chantier en tranches [FEAT-107 AC-4]', () => {
    assert.equal(titleOf('{progress}', { slice: 1, sliceCount: 3 }), '1/3')
  })

  it('vaut l’étape pour un chantier à tranche unique, en revue du chantier, à clôturer ou clos [FEAT-107 AC-4]', () => {
    const cases = [
      [{ slice: null, sliceCount: null, step: 'build' }, 'build', 'tranche unique'],
      [{ slice: 'chantier', sliceCount: 4, step: 'review' }, 'review', 'revue du chantier'],
      [{ slice: 'chantier', sliceCount: 4, step: 'bilan' }, 'bilan', 'à clôturer'],
      [{ slice: 'chantier', sliceCount: 4, step: 'done' }, 'done', 'clos'],
      [{ slice: 2, sliceCount: 4, step: 'abandoned' }, 'abandoned', 'abandonné en cours de tranche'],
      [{ slice: null, sliceCount: null, step: 'plan' }, 'plan', 'sans plan'],
    ]
    for (const [values, expected, label] of cases) {
      const title = titleOf('{progress}', values)
      assert.equal(title, expected, label)
      assert.doesNotMatch(title, /\//, label)
    }
  })

  it('{slice} et {slices} sont vides hors d’une tranche numérotée, jamais « chantier » [FEAT-107 AC-4]', () => {
    for (const values of [{ slice: 'chantier', sliceCount: 4, step: 'review' }, { slice: null, sliceCount: null }]) {
      const title = titleOf('[{slice}]', values)
      assert.equal(title, '[]', JSON.stringify(values))
    }
    assert.doesNotMatch(titleOf('{slice} {slices} {progress}', { slice: 'chantier', sliceCount: 4, step: 'review' }), /chantier/)
  })

  it('une tranche au-delà du nombre du plan donne 5/4 [FEAT-107 AC-4]', () => {
    assert.equal(titleOf('{progress}', { slice: 5, sliceCount: 4 }), '5/4')
  })
})

describe('optional groups and spaces', () => {
  it('le format par défaut rend un lot d’EPIC, un enfant sans lot et un chantier sans EPIC [FEAT-107 AC-5]', () => {
    assert.equal(titleOf(DEFAULT_FORMAT), '[E55 L6] TEC-80 2/4 · Retirer les tests de chantier restants')
    assert.equal(titleOf(DEFAULT_FORMAT, { id: 'FEAT-100', epicId: 'EPIC-73', lot: null, slice: null, sliceCount: null, step: 'spec', title: 'Nettoyer' }), '[E73] FEAT-100 spec · Nettoyer')
    assert.equal(titleOf(DEFAULT_FORMAT, { id: 'FEAT-107', epicId: null, lot: null, slice: null, sliceCount: null, step: 'spec', title: 'Titres' }), 'FEAT-107 spec · Titres')
  })

  it('un placeholder vide d’un groupe intérieur ne retire que ce groupe [FEAT-107 AC-5]', () => {
    assert.equal(titleOf('<{?a{id}{?b{lot}c}d}>', { lot: null }), '<aTEC-80d>')
  })

  it('un placeholder propre vide retire le groupe extérieur en entier, groupes imbriqués compris [FEAT-107 AC-5]', () => {
    assert.equal(titleOf('<{?a{epic}{?b{lot}c}d}>', { epicId: null }), '<>')
    assert.equal(titleOf('<{?a{id}{lot}d}>', { lot: null }), '<>', 'un seul placeholder propre vide suffit')
  })

  it('un groupe sans placeholder propre reste, même si ses groupes intérieurs disparaissent [FEAT-107 AC-5]', () => {
    assert.equal(titleOf('<{?a{?b{lot}c}d}>', { lot: null }), '<ad>')
    assert.equal(titleOf('<{?texte fixe}>'), '<texte fixe>')
  })

  it('une valeur faite seulement d’espaces compte comme vide [FEAT-107 AC-5]', () => {
    assert.equal(titleOf('<{?a{title}b}>', { title: '   ' }), '<>')
    assert.equal(titleOf('{id}{? · {branch}}', { branch: ' ' }), 'TEC-80')
  })

  it('les espaces de début, de fin et doublés sont retirés du résultat [FEAT-107 AC-5]', () => {
    assert.equal(titleOf('  {id}   {lot}  {step}  ', { lot: null }), 'TEC-80 tests')
    assert.equal(titleOf('{lot} {id}', { lot: null }), 'TEC-80')
    assert.equal(titleOf('{id} {progress} · {title}', { title: '  Titre   à  espaces ' }), 'TEC-80 2/4 · Titre à espaces')
  })
})

describe('invalid formats', () => {
  const errorOf = (format) => {
    const rendered = renderTitle(format, summary())
    assert.equal(rendered.title, null, format)
    assert.equal(typeof rendered.error, 'string', format)
    assert.notEqual(rendered.error.trim(), '', format)
    return rendered.error
  }

  it('un placeholder inconnu est refusé en le nommant [FEAT-107 AC-6]', () => {
    assert.match(errorOf('{id} {etape}'), /etape/)
    assert.match(errorOf('{?[{chantier}] }{id}'), /chantier/)
    assert.match(errorOf('{ID}'), /ID/, 'les noms sont sensibles à la casse')
  })

  it('un groupe non refermé est refusé en donnant sa position [FEAT-107 AC-6]', () => {
    assert.match(errorOf('{id} {?[E{epic}] '), /\b6\b/)
    assert.match(errorOf('{?a{?b{lot}c}'), /\b1\b/, 'le groupe extérieur reste ouvert')
  })

  it('un placeholder non refermé est refusé en donnant sa position [FEAT-107 AC-6]', () => {
    assert.match(errorOf('{id} {title'), /\b6\b/)
  })

  it('un « } » isolé est refusé en donnant sa position [FEAT-107 AC-6]', () => {
    assert.match(errorOf('{id}} x'), /\b5\b/)
    assert.match(errorOf('a}'), /\b2\b/)
  })

  it('« {} » et « {?} » sont refusés en donnant leur position [FEAT-107 AC-6]', () => {
    assert.match(errorOf('ab{}'), /\b3\b/)
    assert.match(errorOf('{id} {?}'), /\b6\b/)
  })

  it('une accolade ouvrante dans un nom de placeholder est refusée [FEAT-107 AC-6]', () => {
    errorOf('{i{d}')
  })
})

describe('title format turned off', () => {
  it('off, quels que soient la casse et les espaces, ou un format vide ou blanc, coupe le titre ; un autre format non [FEAT-107 AC-7]', () => {
    for (const format of ['off', 'OFF ', ' Off', '', '  ']) assert.equal(isOff(format), true, JSON.stringify(format))
    for (const format of ['{id}', 'offline', 'of f']) assert.equal(isOff(format), false, JSON.stringify(format))
  })
})
