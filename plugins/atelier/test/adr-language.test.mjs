import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { acceptedAdrText, appendAdrTrace, checkAdrForm, checkReplacement, replacedNumber, supersededAdrText } from '../lib/adr.mjs'
import { DEFAULT_CONFIG, escapeRegExp } from '../lib/common.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { assertLine, atelierOk, atelierRun, setHeader, specData } from './helpers.mjs'
import { adrRoot, adrText, changedPaths, proposedFolder, reviewedAdrRepository, today } from './helpers-adr.mjs'
import { pseudoVocabulary } from './helpers-language.mjs'

// ADRs in the language of their work item while proposed, in the one of their section titles once accepted.
// The terms are written in full, never taken from the vocabulary under test.
const DATE = '2026-12-23'
const decisionsPath = 'docs/work-items/FEAT-20-x/decisions.md'
const read = (directory, path) => readFileSync(join(directory, path), 'utf8')
const englishTemplate = (name) => readFileSync(fileURLToPath(new URL(`../templates/en/${name}`, import.meta.url)), 'utf8')

const FRENCH_FIELDS = ['- Date :', "- Chantiers d'origine : FEAT-20"]
const ENGLISH_FIELDS = ['- Date :', '- Originating work items : FEAT-20']
const englishAdrText = (number, fields = ENGLISH_FIELDS) => `# ${number}. Rule ${number}

${fields.join('\n')}

## Context
What calls for the decision.

## Decision
- It must be done this way.

## Rejected alternatives
- Status quo : costly.

## Consequences
- An accepted cost.
`
// An ADR with the section titles of no known language.
const foreignAdrText = (number) => `# ${number}. Regel ${number}\n\n- Datum : 2026-11-01\n\n## Kontext\nEin Grund.\n\n## Entscheidung\n- So.\n\n## Folgen\n- Kosten.\n`
// A French ADR whose section titles are written without accents: `Contexte` is French, `Decision` is English.
const mixedAdrText = (number) => adrText(number).replace(/^## .+$/gm, (heading) => heading.normalize('NFD').replace(/\p{M}/gu, ''))

// A repository of `adrRepository` whose active work item FEAT-20 is in `language`.
function repositoryIn(language, options) {
  const directory = reviewedAdrRepository(options)
  setHeader(directory, 'FEAT-20', { language })
  return directory
}

// The command is refused and writes nothing; returns its output.
function refusedOutput(directory, ...command) {
  const before = changedPaths(directory)
  const { status, output } = atelierRun(directory, 'adr', ...command)
  assert.notEqual(status, 0, `${command.join(' ')} accepté : ${output}`)
  assert.deepEqual(changedPaths(directory), before, `${command.join(' ')} : rien écrit`)
  return output
}

describe('text of an ADR read and written in its language', () => {
  // The ways of writing the space before a colon, applied to a text written with an ordinary space.
  const COLONS = [' :', ':', '\u00a0:']
  const withColon = (text, colon) => text.replaceAll(' :', colon)

  it('les champs se lisent avec ou sans espace avant les deux-points et la date s’écrit avec l’espace, en anglais comme en français [FEAT-62 AC-5]', () => {
    for (const [vocabulary, adr] of [
      [VOCABULARIES.en, englishAdrText('0014', [...ENGLISH_FIELDS, '- Supersedes : 0003'])],
      [VOCABULARIES.fr, adrText('0014', { fields: [...FRENCH_FIELDS, '- Remplace : 0003'] })],
    ]) {
      for (const colon of COLONS) {
        const label = `${vocabulary.adr.fields.supersedes}, ${JSON.stringify(colon)}`
        const text = withColon(adr, colon)
        assert.deepEqual(checkAdrForm(text, '0014', vocabulary), [], label)
        assert.equal(replacedNumber(text, vocabulary).number, '0003', label)
        assert.equal(acceptedAdrText(text, DATE, vocabulary), text.replace(`- Date${colon}`, `- Date : ${DATE}`), label)
      }
    }
  })

  it('un refus de forme ou de remplacement cite les termes anglais dans un ADR anglais [FEAT-62 AC-5]', () => {
    const formOf = (text) => checkAdrForm(text, '0014', VOCABULARIES.en)
    const replacementOf = (value) => checkReplacement(englishAdrText('0014', [...ENGLISH_FIELDS, `- Supersedes : ${value}`]), ['0003-three.md'], DEFAULT_CONFIG, VOCABULARIES.en)
    for (const [problems, expected] of [
      [formOf(englishAdrText('0014', ['- Date :'])), '« Originating work items »'],
      [formOf(englishAdrText('0014', [...ENGLISH_FIELDS, '- Status : proposed'])), '« Status »'],
      [formOf(englishAdrText('0014').replace('- An accepted cost.', '<!-- to write -->')), '« Consequences »'],
      [replacementOf('0099'), '« Supersedes : 0099 »'],
      [replacementOf('three'), '« Supersedes : three »'],
    ]) {
      assert.equal(problems.length, 1, `${expected}\n${problems.join('\n')}`)
      assert.ok(problems[0].includes(expected), `${expected} attendu dans : ${problems[0]}`)
    }
  })
})

describe('proposed ADR of an English work item', () => {
  it('adr new crée l’ADR depuis le modèle anglais ; rempli en gardant ses commentaires, il est accepté et sa date écrite [FEAT-62 AC-5]', () => {
    const directory = repositoryIn('en')
    const path = atelierOk(directory, 'adr', 'new', 'naming-rule', 'A naming rule').trim()
    const values = { NUMBER: '0001', TITLE: 'A naming rule', ID: 'FEAT-20' }
    assert.equal(read(directory, path), englishTemplate('adr.md').replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]))

    const filled = read(directory, path).replace(/^## .+$/gm, '$&\nSome content.')
    writeFileSync(join(directory, path), filled)
    atelierOk(directory, 'record-review', 'spec-critic', '--adr', '0001')
    atelierOk(directory, 'adr', 'accept', '0001')
    assert.equal(read(directory, `${adrRoot}/0001-naming-rule.md`), filled.replace(/^- Date :$/m, `- Date : ${today()}`))
  })

  it('adr accept et adr reject tracent la décision en anglais, dans un decisions.md créé depuis le modèle anglais [FEAT-62 AC-5]', () => {
    for (const [command, trace] of [['accept', 'accepted by'], ['reject', 'declined by']]) {
      const directory = repositoryIn('en', { proposed: { '0014-rule.md': englishAdrText('0014') } })
      atelierOk(directory, 'adr', command, '0014')
      const values = { ID: 'FEAT-20', TITLE: specData(directory, 'FEAT-20').title }
      const log = englishTemplate('decisions.md').replace(/\{\{(\w+)\}\}/g, (_, key) => values[key]).trimEnd()
      assert.equal(read(directory, decisionsPath), `${log}\n\n## ${today()} : ADR 0014 ${trace} Opack\n`, command)
    }
  })

  it('un titre ou un champ français est refusé sans rien écrire, en citant le terme anglais attendu [FEAT-62 AC-6]', () => {
    const text = englishAdrText('0014', [...ENGLISH_FIELDS, '- Supersedes : 0003'])
    const directory = repositoryIn('en', { main: { 'docs/adr/0003-trois.md': adrText('0003') }, proposed: { '0014-rule.md': text } })
    atelierOk(directory, 'adr', 'accept', '0014', '--check') // so that each refusal below comes from its French term
    for (const [english, french, expected] of [
      ['## Context', '## Contexte', '« Context »'],
      ['## Decision', '## Décision', '« Decision »'],
      ['## Rejected alternatives', '## Alternatives rejetées', '« Rejected alternatives »'],
      ['## Consequences', '## Conséquences', '« Consequences »'],
      ['- Originating work items', "- Chantiers d'origine", 'Originating work items'],
      ['- Supersedes', '- Remplace', 'Supersedes'],
    ]) {
      assert.ok(text.includes(english), english)
      writeFileSync(join(directory, proposedFolder, '0014-rule.md'), text.replace(english, french))
      for (const options of [['--check'], []]) {
        const output = refusedOutput(directory, 'accept', '0014', ...options)
        assert.ok(output.includes(expected), `${french} : ${expected} attendu dans\n${output}`)
      }
    }
  })
})

describe('proposed ADR of a work item in an unknown language', () => {
  it('new, accept et reject refusent avant d’écrire, en nommant la spec, la valeur et les valeurs admises [FEAT-62 AC-4]', () => {
    const directory = repositoryIn('de', { proposed: { '0014-rule.md': adrText('0014') } })
    for (const command of [['new', 'next', 'Next rule'], ['accept', '0014', '--check'], ['accept', '0014'], ['reject', '0014']]) {
      const output = refusedOutput(directory, ...command)
      assertLine(output, [/FEAT-20-x\/spec\.md/, /language/, /["«]\s*de\s*["»]/, /\bfr\b.{1,6}\ben\b/], command.join(' '))
    }
  })
})

describe('accepted ADRs in several languages', () => {
  it('adr list liste les ADR de toute langue et ne signale, sur la sortie d’erreur, que les fichiers de ceux dont les titres ne sont d’aucune langue ou en mêlent deux [FEAT-62 AC-11]', () => {
    const main = { 'docs/adr/0001-un.md': adrText('0001'), 'docs/adr/0002-two.md': englishAdrText('0002'), 'docs/adr/0003-drei.md': foreignAdrText('0003'), 'docs/adr/0004-quatre.md': mixedAdrText('0004') }
    const directory = reviewedAdrRepository({ main })
    const listed = [['0001', 'Règle 0001', 'docs/adr/0001-un.md'], ['0002', 'Rule 0002', 'docs/adr/0002-two.md'], ['0003', 'Regel 0003', 'docs/adr/0003-drei.md'], ['0004', 'Règle 0004', 'docs/adr/0004-quatre.md']]
    const json = atelierRun(directory, 'adr', 'list', '--json')
    assert.deepEqual(JSON.parse(json.stdout), listed.map(([number, title, path]) => ({ number, title, path })))
    const text = atelierRun(directory, 'adr', 'list')
    for (const terms of listed) assertLine(text.stdout, terms.map((term) => new RegExp(escapeRegExp(term))))
    for (const { status, stderr } of [json, text]) {
      assert.equal(status, 0, stderr)
      assert.match(stderr, /docs\/adr\/0003-drei\.md/)
      assert.match(stderr, /docs\/adr\/0004-quatre\.md/)
      assert.doesNotMatch(stderr, /0001-un|0002-two/)
    }
  })

  it('l’ADR remplacé reçoit une seule ligne, dans sa propre langue et non dans celle de l’ADR qui le remplace [FEAT-62 AC-11]', () => {
    const french = (number, ...more) => adrText(number, { fields: [...FRENCH_FIELDS, ...more] })
    const english = (number, ...more) => englishAdrText(number, [...ENGLISH_FIELDS, ...more])
    for (const [language, replacing, replaced, line] of [
      ['en', english('0014', '- Supersedes : 0003'), french('0003'), '- Remplacée par : 0014'],
      ['fr', french('0014', '- Remplace : 0003'), english('0003'), '- Superseded by : 0014'],
    ]) {
      const directory = repositoryIn(language, { main: { 'docs/adr/0003-old.md': replaced }, proposed: { '0014-new.md': replacing } })
      atelierOk(directory, 'adr', 'accept', '0014')
      assert.equal(existsSync(join(directory, adrRoot, '0003-old.md')), false, language)
      assert.equal(read(directory, `${adrRoot}/superseded/0003-old.md`), replaced.replace(' : FEAT-20\n', ` : FEAT-20\n${line}\n`), language)
    }
  })

  it('un ADR qui n’a qu’une partie des titres de section de sa langue est listé sans avertissement et reçoit sa ligne de remplacement dans cette langue [FEAT-62 AC-11]', () => {
    const complete = englishAdrText('0003')
    for (const [replaced, titles] of [
      [complete.replace(/^## Rejected alternatives\n[^#]*/m, ''), ['## Context', '## Decision', '## Consequences']],
      [complete.replace('## Context', '## Kontext').replace(/^## Rejected alternatives\n[^]*/m, ''), ['## Kontext', '## Decision']],
    ]) {
      const label = titles.join(', ')
      assert.deepEqual(replaced.match(/^## .+$/gm), titles)
      const directory = reviewedAdrRepository({ main: { 'docs/adr/0003-old.md': replaced }, proposed: { '0014-regle.md': adrText('0014', { fields: [...FRENCH_FIELDS, '- Remplace : 0003'] }) } })
      const list = atelierRun(directory, 'adr', 'list')
      assert.equal(list.status, 0, list.stderr)
      assertLine(list.stdout, [/0003/, /Rule 0003/, /docs\/adr\/0003-old\.md/], label)
      assert.equal(list.stderr, '', label)
      atelierOk(directory, 'adr', 'accept', '0014')
      assert.equal(read(directory, `${adrRoot}/superseded/0003-old.md`), replaced.replace(' : FEAT-20\n', ' : FEAT-20\n- Superseded by : 0014\n'), label)
    }
  })

  it('remplacer un ADR dont les titres ne sont d’aucune langue ou en mêlent deux est refusé avant toute écriture [FEAT-62 AC-11]', () => {
    for (const [name, replaced] of [['0003-drei.md', foreignAdrText('0003')], ['0003-trois.md', mixedAdrText('0003')]]) {
      const directory = reviewedAdrRepository({ main: { [`docs/adr/${name}`]: replaced }, proposed: { '0014-regle.md': adrText('0014', { fields: [...FRENCH_FIELDS, '- Remplace : 0003'] }) } })
      for (const options of [['--check'], []]) {
        const output = refusedOutput(directory, 'accept', '0014', ...options)
        assert.ok(output.includes(name), `${name} attendu dans\n${output}`)
      }
    }
  })
})

describe('ADR in a pseudo-language', () => {
  const pseudoAdr = (fields) => `# 0014. Regla\n\n${fields.join('\n')}\n\n## [Contexte~]\nUno.\n\n## [Décision~]\nDos.\n\n## [Alternatives rejetées~]\nTres.\n\n## [Conséquences~]\nCuatro.\n`
  const FIELDS = ['- [Date~] :', "- [Chantiers d'origine~] : FEAT-20", '- Reemplazó: 0003']

  // What checking, accepting, replacing and tracing an ADR must do with any vocabulary, given the functions that do it.
  function assertAdrInPseudoLanguage(functions) {
    const text = pseudoAdr(FIELDS)
    assert.deepEqual(functions.checkAdrForm(text, '0014', pseudoVocabulary), [])
    assert.equal(functions.checkAdrForm(pseudoAdr([...FIELDS, '- [Statut~] : no']), '0014', pseudoVocabulary).length, 1)
    assert.equal(functions.replacedNumber(text, pseudoVocabulary).number, '0003')
    assert.deepEqual(functions.checkReplacement(text, ['0003-tres.md'], DEFAULT_CONFIG, pseudoVocabulary), [])
    assert.equal(functions.checkReplacement(text, [], DEFAULT_CONFIG, pseudoVocabulary).length, 1)
    assert.equal(functions.acceptedAdrText(text, DATE, pseudoVocabulary), text.replace('- [Date~] :', `- [Date~] : ${DATE}`))
    assert.equal(functions.supersededAdrText(pseudoAdr(['- [Statut~] : no', ...FIELDS]), '0015', pseudoVocabulary), pseudoAdr([...FIELDS, '- [Remplacée par~] : 0015']))
    for (const [accepted, trace] of [[true, '[acceptée par~]'], [false, '[rejetée par~]']]) {
      const decisions = functions.appendAdrTrace('# Log\n', { accepted, number: '0014', date: DATE, userName: 'Opack' }, pseudoVocabulary)
      assert.equal(decisions, `# Log\n\n## ${DATE} : [ADR~] 0014 ${trace} Opack\n`)
    }
  }
  const functions = { checkAdrForm, replacedNumber, checkReplacement, acceptedAdrText, supersededAdrText, appendAdrTrace }

  it('un ADR se contrôle, s’accepte, se remplace et se trace avec un vocabulaire factice [FEAT-62 AC-15]', () => {
    assertAdrInPseudoLanguage(functions)
  })

  it('un terme français en dur ou une frontière de mot sans accents fait échouer un ADR en pseudo-langue [FEAT-62 AC-15]', () => {
    assertAdrInPseudoLanguage(functions) // so that each failure below comes from its fabricated fault
    const { fr } = VOCABULARIES
    const faults = {
      'forme contrôlée en français': { checkAdrForm: (text, number) => checkAdrForm(text, number, fr) },
      'numéro remplacé lu en français': { replacedNumber: (text) => replacedNumber(text, fr) },
      'remplacement contrôlé en français': { checkReplacement: (text, names, config) => checkReplacement(text, names, config, fr) },
      'date écrite en français': { acceptedAdrText: (text, date) => acceptedAdrText(text, date, fr) },
      'ligne de remplacement en français': { supersededAdrText: (text, number) => supersededAdrText(text, number, fr) },
      'trace en français': { appendAdrTrace: (text, trace) => appendAdrTrace(text, trace, fr) },
      'champ suivi de \\b': { replacedNumber: replacedNumberWithWordBoundary },
    }
    for (const [label, fault] of Object.entries(faults)) {
      assert.throws(() => assertAdrInPseudoLanguage({ ...functions, ...fault }), { code: 'ERR_ASSERTION' }, label)
    }
  })

  // The replacement field is recognized only when a `\b` follows its label.
  function replacedNumberWithWordBoundary(text, vocabulary) {
    return new RegExp(`${escapeRegExp(vocabulary.adr.fields.supersedes)}\\b`).test(text) ? replacedNumber(text, vocabulary) : { number: null }
  }
})
