import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { newTests } from '../lib/new-tests.mjs'
import { testsStartOf } from '../lib/new-tests.mjs'
import { refreezeTestsEntry, reopenTestsEntry } from '../lib/tdd.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { pseudoVocabulary } from './helpers-language.mjs'

// newTests({ start, base, current }) → { tests: [{ file, name }], wholeFiles: [{ file, reasons }] }.
// start, base, current: the test files (already filtered by testPaths) at the starting point, at the
// merge-base of HEAD with the review base, and in the working tree: { [path relative to codeRoot]: source }.
// tests: the new tests, in file order then source order; name: the full path as written, "describe > it".
// wholeFiles: the files to review in full, sorted by file; reasons: sorted, without duplicates.

const group = (name, ...tests) => `describe('${name}', () => {\n${tests.map((test) => `  it('${test}', () => {})\n`).join('')}})\n`
const run = (start, current, base = start) => newTests({ start, base, current })

describe('tests nouveaux depuis le point de départ', () => {
  it('rend les seuls tests dont le chemin complet n’existait pas au point de départ, avec le fichier et le nom tel qu’il est écrit [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'ancien') }
    const current = { 'test/a.test.mjs': group('groupe', 'ancien', 'nouveau [TEC-95 AC-2]') }
    assert.deepEqual(run(start, current), { tests: [{ file: 'test/a.test.mjs', name: 'groupe > nouveau [TEC-95 AC-2]' }], wholeFiles: [] })
  })

  it('une liste vide quand rien n’est nouveau [TEC-95 AC-2]', () => {
    const files = { 'test/a.test.mjs': group('groupe', 'ancien') }
    assert.deepEqual(run(files, { ...files }), { tests: [], wholeFiles: [] })
  })

  it('un test auquel on ajoute ou change l’étiquette, au test ou à son describe, n’est pas nouveau [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'cas', 'autre [FEAT-12 AC-1]') }
    const current = { 'test/a.test.mjs': group('groupe [TEC-95 AC-2]', 'cas [TEC-95 AC-2, AC-3]', 'autre [FEAT-12 AC-4]') }
    assert.deepEqual(run(start, current), { tests: [], wholeFiles: [] })
  })

  it('un test existant dont le corps change n’est pas nouveau et ne met pas son fichier à relire [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': "describe('groupe', () => {\n  it('cas', () => {\n    assert.ok(true)\n  })\n})\n" }
    const current = { 'test/a.test.mjs': "describe('groupe', () => {\n  it('cas', () => {\n    assert.equal(1, 1)\n  })\n})\n" }
    assert.deepEqual(run(start, current), { tests: [], wholeFiles: [] })
  })

  it('un test déplacé d’un fichier à un autre, ou dont le fichier est renommé ou scindé, n’est pas nouveau [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'un', 'deux', 'trois'), 'test/b.test.mjs': group('autre', 'quatre') }
    const current = {
      'test/a-un.test.mjs': group('groupe', 'un'),
      'test/a-deux.test.mjs': group('groupe', 'deux', 'trois'),
      'test/c.test.mjs': group('autre', 'quatre'),
    }
    assert.deepEqual(run(start, current), { tests: [], wholeFiles: [] })
  })

  it('un test déplacé sous un describe d’un autre nom n’est pas nouveau mais son fichier est à relire en entier [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('ancien groupe', 'cas [TEC-95 AC-2]') }
    const current = { 'test/a.test.mjs': group('nouveau groupe', 'cas') }
    assert.deepEqual(run(start, current), { tests: [], wholeFiles: [{ file: 'test/a.test.mjs', reasons: ['moved'] }] })
  })

  it('un test ajouté dans un fichier absent du point de départ (non suivi ou nouveau) est nouveau [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'ancien') }
    const current = { 'test/a.test.mjs': group('groupe', 'ancien'), 'test/b.test.mjs': group('neuf', 'premier', 'second') }
    assert.deepEqual(run(start, current).tests, [
      { file: 'test/b.test.mjs', name: 'neuf > premier' },
      { file: 'test/b.test.mjs', name: 'neuf > second' },
    ])
  })

  it('les tests nouveaux sont rendus par fichier trié, puis dans l’ordre de la source [TEC-95 AC-2]', () => {
    const current = { 'test/b.test.mjs': group('b', 'z', 'a'), 'test/a.test.mjs': group('a', 'y', 'b') }
    assert.deepEqual(run({}, current).tests.map(({ file, name }) => `${file} : ${name}`), [
      'test/a.test.mjs : a > y', 'test/a.test.mjs : a > b', 'test/b.test.mjs : b > z', 'test/b.test.mjs : b > a',
    ])
  })

  it('un describe seul n’est pas un test nouveau [TEC-95 AC-2]', () => {
    const current = { 'test/a.test.mjs': "describe('vide', () => {})\n" }
    assert.deepEqual(run({}, current), { tests: [], wholeFiles: [] })
  })

  it('un test figé renommé est compté nouveau : écart connu consigné dans decisions.md [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'ancien nom') }
    const current = { 'test/a.test.mjs': group('groupe', 'nouveau nom') }
    assert.deepEqual(run(start, current), { tests: [{ file: 'test/a.test.mjs', name: 'groupe > nouveau nom' }], wholeFiles: [] })
  })
})

describe('tests venus de la base de la revue', () => {
  it('un test présent au merge-base, apporté par une fusion de la base après le point de départ, n’est pas nouveau [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'ancien') }
    const base = { 'test/a.test.mjs': group('groupe', 'ancien', 'venu de la base'), 'test/m.test.mjs': group('base', 'cas') }
    const current = { 'test/a.test.mjs': group('groupe', 'ancien', 'venu de la base', 'du chantier'), 'test/m.test.mjs': group('base', 'cas') }
    assert.deepEqual(run(start, current, base), { tests: [{ file: 'test/a.test.mjs', name: 'groupe > du chantier' }], wholeFiles: [] })
  })

  it('un fichier identique à sa version au point de départ ou au merge-base n’est jamais à relire en entier, même illisible [TEC-95 AC-2]', () => {
    const unreadable = "it(label, () => {})\n"
    const other = "it('cas', () => {})\n"
    const start = { 'test/a.test.mjs': unreadable, 'test/x.test.ts': other }
    const base = { 'test/a.test.mjs': unreadable, 'test/x.test.ts': other, 'test/m.test.mjs': `${unreadable}it(other, () => {})\n` }
    assert.deepEqual(run(start, { ...base }, base), { tests: [], wholeFiles: [] })
  })
})

describe('fichiers à relire en entier', () => {
  it('un fichier modifié ou absent du point de départ qui contient une déclaration illisible est à relire en entier, avec ses motifs [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'cas') }
    const current = {
      'test/a.test.mjs': `${group('groupe', 'cas')}it(label, () => {})\ntest.each([[1]])('cas %s', () => {})\nit(other, () => {})\n`,
      'test/b.test.mjs': "suite('groupe', () => {})\n",
    }
    assert.deepEqual(run(start, current).wholeFiles, [
      { file: 'test/a.test.mjs', reasons: ['each', 'non-literal-name'] },
      { file: 'test/b.test.mjs', reasons: ['suite'] },
    ])
  })

  it('un fichier de test modifié ou nouveau dans un autre langage est à relire en entier [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.ts': "it('cas', () => {})\n", 'test/c.test.mjs': group('c', 'cas') }
    const current = { 'test/a.test.ts': "it('cas', () => {})\nit('autre', () => {})\n", 'test/b.spec.py': 'def test_cas(): pass\n', 'test/c.test.mjs': group('c', 'cas') }
    assert.deepEqual(run(start, current), {
      tests: [],
      wholeFiles: [{ file: 'test/a.test.ts', reasons: ['other-language'] }, { file: 'test/b.spec.py', reasons: ['other-language'] }],
    })
  })

  it('les fichiers .js et .cjs sont lus comme les .mjs [TEC-95 AC-2]', () => {
    const current = { 'test/a.test.js': group('a', 'cas'), 'test/b.test.cjs': group('b', 'cas') }
    assert.deepEqual(run({}, current), {
      tests: [{ file: 'test/a.test.js', name: 'a > cas' }, { file: 'test/b.test.cjs', name: 'b > cas' }],
      wholeFiles: [],
    })
  })

  it('un nom dont le nombre de déclarations dépasse celui du point de départ et celui du merge-base met à relire les fichiers modifiés qui le portent [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'cas'), 'test/b.test.mjs': group('autre', 'cas') }
    const current = {
      'test/a.test.mjs': group('groupe', 'cas'),
      'test/b.test.mjs': `${group('autre', 'cas')}${group('groupe', 'cas [TEC-95 AC-2]')}`,
    }
    assert.deepEqual(run(start, current), { tests: [], wholeFiles: [{ file: 'test/b.test.mjs', reasons: ['homonym'] }] })
  })

  it('un homonyme déjà aussi nombreux au merge-base ne met aucun fichier à relire [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'cas') }
    const base = { 'test/a.test.mjs': group('groupe', 'cas'), 'test/m.test.mjs': group('groupe', 'cas') }
    const current = { 'test/a.test.mjs': `${group('groupe', 'cas')}it('autre', () => {})\n`, 'test/m.test.mjs': group('groupe', 'cas') }
    assert.deepEqual(run(start, current, base), { tests: [{ file: 'test/a.test.mjs', name: 'autre' }], wholeFiles: [] })
  })

  it('un test nouveau d’un fichier à relire en entier figure dans les deux listes [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'cas') }
    const current = { 'test/a.test.mjs': `${group('groupe', 'cas', 'nouveau')}it(label, () => {})\n` }
    assert.deepEqual(run(start, current), {
      tests: [{ file: 'test/a.test.mjs', name: 'groupe > nouveau' }],
      wholeFiles: [{ file: 'test/a.test.mjs', reasons: ['non-literal-name'] }],
    })
  })

  it('une déclaration écrite dans une chaîne ou un commentaire d’un fichier modifié n’est ni un test nouveau ni un motif [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'cas') }
    const current = { 'test/a.test.mjs': `${group('groupe', 'cas')}const fixture = "it('dans une chaîne', () => {})"\n// it('dans un commentaire', () => {})\n` }
    assert.deepEqual(run(start, current), { tests: [], wholeFiles: [] })
  })

  it('un test passé sous un autre describe dont le nom n’existe qu’au merge-base est déplacé, pas nouveau [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('groupe', 'x') }
    const base = { ...start, 'test/m.test.mjs': group('base', 'cas commun') }
    const current = { ...base, 'test/n.test.mjs': group('autre', 'cas commun') }
    assert.deepEqual(run(start, current, base), { tests: [], wholeFiles: [{ file: 'test/n.test.mjs', reasons: ['moved'] }] })
  })

  it('un test nouveau dont le chemin n’est pas établi n’est pas listé, son fichier est à relire en entier [TEC-95 AC-2]', () => {
    const current = { 'test/a.test.mjs': "if (enabled) {\n  it('neuf', () => {})\n}\n" }
    assert.deepEqual(run({}, current), { tests: [], wholeFiles: [{ file: 'test/a.test.mjs', reasons: ['nesting'] }] })
  })

  it('un nom neuf déclaré deux fois n’est pas un homonyme : ses deux déclarations sont nouvelles [TEC-95 AC-2]', () => {
    const current = { 'test/a.test.mjs': group('groupe', 'neuf', 'neuf') }
    assert.deepEqual(run({}, current), {
      tests: [{ file: 'test/a.test.mjs', name: 'groupe > neuf' }, { file: 'test/a.test.mjs', name: 'groupe > neuf' }],
      wholeFiles: [],
    })
  })

  it('un fichier qui ne diffère que par ses fins de ligne (CRLF sur le disque, LF dans git) est identique [TEC-95 AC-2]', () => {
    const lf = "it(label, () => {})\n" + group('groupe', 'cas')
    const start = { 'test/a.test.mjs': lf }
    const current = { 'test/a.test.mjs': lf.replace(/\n/g, '\r\n') }
    assert.deepEqual(run(start, current), { tests: [], wholeFiles: [] })
  })

  it('un nom de describe qui contient « > » ne se confond pas avec des describe imbriqués [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': group('a > b', 'c') }
    const current = { 'test/a.test.mjs': `${group('a > b', 'c')}describe('a', () => {\n  describe('b', () => {\n    it('d', () => {})\n  })\n})\n` }
    const nested = `${group('a > b', 'c')}describe('a', () => {\n  describe('b', () => {\n    it('c', () => {})\n  })\n})\n`
    assert.deepEqual(run(start, current).tests, [{ file: 'test/a.test.mjs', name: 'a > b > d' }])
    assert.deepEqual(run(start, { 'test/a.test.mjs': nested }).wholeFiles, [{ file: 'test/a.test.mjs', reasons: ['moved'] }])
  })

  it('un fichier supprimé n’est ni listé ni à relire [TEC-95 AC-2]', () => {
    const start = { 'test/a.test.mjs': "it(label, () => {})\n", 'test/b.test.mjs': group('b', 'cas') }
    assert.deepEqual(run(start, { 'test/b.test.mjs': group('b', 'cas') }), { tests: [], wholeFiles: [] })
  })
})

// testsStartOf({ amendments, sliceBase, mergeBase }) → { commit, origin }: the point from which the new
// tests are counted. amendments: the entries of the « Amendements » section of the spec; sliceBase:
// slice_base of the spec (null when empty); mergeBase: merge-base of HEAD with the review base.
// origin: 'reopening' (hash after « gel quitté : » of a reopening not followed by a refreeze),
// 'slice_base', or 'merge-base'.

const mergeBase = 'c'.repeat(40)
const sliceBase = 'b'.repeat(40)

describe('point de départ des tests nouveaux', () => {
  it('une réouverture des tests non suivie d’un regel donne son hash « gel quitté » [TEC-95 AC-1]', () => {
    const amendments = [reopenTestsEntry('2026-12-08', 'abc1234', 'cas oublié')]
    assert.deepEqual(testsStartOf({ amendments, sliceBase, mergeBase }), { commit: 'abc1234', origin: 'reopening' })
  })

  it('seule la dernière réouverture compte, et elle l’emporte sur slice_base [TEC-95 AC-1]', () => {
    const amendments = [
      reopenTestsEntry('2026-12-07', 'aaa1111', 'premier'),
      refreezeTestsEntry('2026-12-07', 'bbb2222'),
      'Autre amendement : AC-2 précisé',
      reopenTestsEntry('2026-12-08', 'ccc3333', 'second'),
    ]
    assert.deepEqual(testsStartOf({ amendments, sliceBase, mergeBase }), { commit: 'ccc3333', origin: 'reopening' })
  })

  it('une réouverture suivie d’un regel ne compte plus : slice_base [TEC-95 AC-1]', () => {
    const amendments = [reopenTestsEntry('2026-12-08', 'abc1234', 'cas oublié'), refreezeTestsEntry('2026-12-08', 'def5678')]
    assert.deepEqual(testsStartOf({ amendments, sliceBase, mergeBase }), { commit: sliceBase, origin: 'slice_base' })
  })

  it('sans réouverture en cours ni slice_base : le merge-base [TEC-95 AC-1]', () => {
    assert.deepEqual(testsStartOf({ amendments: [], sliceBase: null, mergeBase }), { commit: mergeBase, origin: 'merge-base' })
    const refrozen = [reopenTestsEntry('2026-12-08', 'abc1234', 'x'), refreezeTestsEntry('2026-12-08', 'def5678')]
    assert.deepEqual(testsStartOf({ amendments: refrozen, sliceBase: null, mergeBase }), { commit: mergeBase, origin: 'merge-base' })
  })
})

describe('point de départ lu dans la langue du chantier', () => {
  it('le hash d’une réouverture en cours se lit avec ou sans espace avant les deux-points, en anglais comme en français [FEAT-62 AC-5]', () => {
    for (const [vocabulary, reopened] of [[VOCABULARIES.en, 'tests reopened (previous freeze'], [VOCABULARIES.fr, 'tests rouverts (gel quitté']]) {
      for (const colon of [' :', ':', '\u00a0:']) {
        const amendments = [`- 2026-12-08${colon} ${reopened}${colon} abc1234)${colon} x`]
        assert.deepEqual(testsStartOf({ amendments, sliceBase, mergeBase }, vocabulary), { commit: 'abc1234', origin: 'reopening' }, amendments[0])
      }
    }
  })

  it('le hash d’une réouverture en cours se lit avec un vocabulaire factice [FEAT-62 AC-15]', () => {
    const amendments = ['- 2026-12-08 : [tests rouverts~] ([gel quitté~] : abc1234) : x']
    assert.deepEqual(testsStartOf({ amendments, sliceBase, mergeBase }, pseudoVocabulary), { commit: 'abc1234', origin: 'reopening' })
  })
})
