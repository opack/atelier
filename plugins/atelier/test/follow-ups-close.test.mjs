import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { closeFollowUp, parseFollowUps } from '../lib/follow-ups.mjs'

// Closing a follow-up: inserting the dated closing line in the text of its report, at its place, without
// touching any other line, then reading the result back. Pure: the report text in, the new text out.

const DATE = '2026-12-03'

const report = (suites, eol = '\n') => [
  '# Bilan : FIX-22 Essai',
  '',
  '## 7. Suites',
  ...suites.split('\n'),
  '',
  '## 8. Verdict de revue',
  '- F8 : pas une suite.',
  '',
].join(eol)

const close = (text, id = 'F1', options = {}) => closeFollowUp(text, id, { kind: 'dismissed', date: DATE, text: 'plus utile', ...options })

// The report expected: `before` with `inserted` added right after the line that ends with `after`.
const insertedAfter = (before, after, inserted) => {
  const at = before.indexOf(after) + after.length
  assert.ok(at >= after.length, `ligne « ${after} » absente`)
  return before.slice(0, at) + inserted + before.slice(at)
}

describe('fermer une suite : ligne écrite', () => {
  it('« done » écrit « faite le <date> : <texte> » et ferme la suite [FEAT-67 AC-2]', () => {
    const before = report('- F1 : texte un\n- F2 : texte deux')
    const result = close(before, 'F1', { kind: 'done', text: 'vérifié au bump' })
    assert.equal(result.error, undefined)
    assert.equal(result.report, insertedAfter(before, '- F1 : texte un\n', `  - faite le ${DATE} : vérifié au bump\n`))
    const [first, second] = parseFollowUps(result.report)
    assert.deepEqual(first.closure, { kind: 'done', date: DATE, text: 'vérifié au bump' })
    assert.equal(second.closure, null)
  })
})

describe('fermer une suite : place et indentation', () => {
  it('se place après les lignes de continuation et les sous-éléments, avant la suite suivante, indentée comme eux [FEAT-67 AC-3]', () => {
    const before = report('- F1 : texte un\n  qui continue\n    - détail a\n    - détail b\n- F2 : texte deux')
    const result = close(before)
    assert.equal(result.report, insertedAfter(before, '    - détail b\n', `    - écartée le ${DATE} : plus utile\n`))
  })

  it('après des lignes de continuation seules, se place sous la dernière, alignée sur le contenu de la puce [FEAT-67 AC-3]', () => {
    const before = report('- F1 : texte un\n  qui continue\net encore\n- F2 : texte deux')
    assert.equal(close(before).report, insertedAfter(before, 'et encore\n', `  - écartée le ${DATE} : plus utile\n`))
  })

  it('suit un sous-élément séparé par une ligne vide, et la dernière suite avant le titre suivant [FEAT-67 AC-3]', () => {
    const before = report('- F1 : texte un\n  - détail a\n\n  - détail b\n- F2 : texte deux')
    assert.equal(close(before).report, insertedAfter(before, '  - détail b\n', `  - écartée le ${DATE} : plus utile\n`))
    assert.equal(close(before, 'F2').report, insertedAfter(before, '- F2 : texte deux\n', `  - écartée le ${DATE} : plus utile\n`))
  })

  it('sans sous-élément, s’aligne sur le contenu de la puce, numérotée ou non [FEAT-67 AC-3]', () => {
    for (const [item, indent] of [['- F1 : texte', '  '], ['* F1 : texte', '  '], ['1. F1 : texte', '   '], ['10. F10 : texte', '    ']]) {
      const id = /F\d+/.exec(item)[0]
      const before = report(`${item}\n- F99 : suivante`)
      assert.equal(close(before, id).report, insertedAfter(before, `${item}\n`, `${indent}- écartée le ${DATE} : plus utile\n`), item)
    }
  })

  it('prend les fins de ligne CRLF d’un bilan CRLF [FEAT-67 AC-3]', () => {
    const before = report('- F1 : texte un\n  - détail\n- F2 : texte deux', '\r\n')
    assert.equal(close(before).report, insertedAfter(before, '  - détail\r\n', `  - écartée le ${DATE} : plus utile\r\n`))
  })

  it('prend la fin de ligne de la ligne qui précède, sans toucher aux autres fins de ligne mélangées [FEAT-67 AC-3]', () => {
    const before = '# Bilan\n\n## 7. Suites\r\n- F1 : texte un\r\n- F2 : texte deux\n\n## 8. Verdict\r\n'
    assert.equal(close(before).report, insertedAfter(before, '- F1 : texte un\r\n', `  - écartée le ${DATE} : plus utile\r\n`))
    assert.equal(close(before, 'F2').report, insertedAfter(before, '- F2 : texte deux\n', `  - écartée le ${DATE} : plus utile\n`))
  })

  it('dans un fichier sans fin de ligne finale, ajoute la fin de ligne du fichier à la ligne précédente et n’en ajoute pas après [FEAT-67 AC-3]', () => {
    for (const eol of ['\n', '\r\n']) {
      const before = `# Bilan${eol}${eol}## 7. Suites${eol}- F1 : texte un${eol}  - détail`
      assert.equal(close(before).report, `${before}${eol}  - écartée le ${DATE} : plus utile`, JSON.stringify(eol))
    }
  })

  it('ne change aucun autre octet du bilan (BOM, espaces de fin, autres sections) [FEAT-67 AC-3]', () => {
    const before = '﻿# Bilan  \n\n## 6. Dette assumée\n- F1 : pas une suite\t\n\n## 7. Suites\n- F1 : texte un   \n- F2 : texte deux\n\n\n## 8. Verdict\n'
    assert.equal(close(before).report, insertedAfter(before, '- F1 : texte un   \n', `  - écartée le ${DATE} : plus utile\n`))
  })
})

describe('fermer une suite : suites d’exemple dans un commentaire', () => {
  it('seule la suite visible reçoit la ligne, pas celle du commentaire du modèle (cas de FEAT-47) [FEAT-67 AC-4]', () => {
    const before = report([
      '<!-- Une puce `- F1 : …` par suite.',
      '- F1 : description de la suite.',
      '- F2 : une suite déjà traitée.',
      '  - faite le AAAA-MM-JJ : par quoi.',
      '- F3 : une suite écartée.',
      '  - écartée le AAAA-MM-JJ : pourquoi. -->',
      '- F1 : vraie un.',
      '- F2 : vraie deux.',
      '- F3 : vraie trois.',
      '- F4 : vraie quatre.',
    ].join('\n'))
    const result = close(before, 'F2')
    assert.equal(result.report, insertedAfter(before, '- F2 : vraie deux.\n', `  - écartée le ${DATE} : plus utile\n`))
    assert.deepEqual(parseFollowUps(result.report).map(({ id, closure }) => [id, closure?.kind ?? null]), [['F1', null], ['F2', 'dismissed'], ['F3', null], ['F4', null]])
  })
})

describe('fermer une suite : contre-lecture', () => {
  it('refuse un texte qui, relu, ne fermerait pas exactement la suite visée [FEAT-67 AC-7]', () => {
    const before = report('- F1 : texte un\n- F2 : texte deux')
    for (const text of ['a\n- F9 : b', 'a\n## Autre section', 'a\r\n- F9 : b']) {
      const result = close(before, 'F1', { text })
      assert.equal(result.report, undefined, JSON.stringify(text))
      assert.match(result.error ?? '', /\S/, JSON.stringify(text))
    }
  })

  it('accepte un texte en NFD, relu en NFC [FEAT-67 AC-7]', () => {
    const before = report('- F1 : texte un')
    const text = 'déjà écartée'.normalize('NFD')
    const result = close(before, 'F1', { text })
    assert.equal(result.error, undefined)
    assert.equal(result.report, insertedAfter(before, '- F1 : texte un\n', `  - écartée le ${DATE} : ${text}\n`))
  })
})
