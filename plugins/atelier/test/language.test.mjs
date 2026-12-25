import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DEFAULT_CONFIG, parseFrontMatter } from '../lib/common.mjs'
import { projectLanguage, workItemLanguage } from '../lib/language.mjs'
import { atelierRun, makeRepository, makeSlicedRepository, setHeader } from './helpers.mjs'
import { clientOf } from './helpers-companion.mjs'
import { frenchToEnglishTerms, setProjectLanguage, wholeTerm } from './helpers-language.mjs'
import { branchWith } from './helpers-pointer.mjs'

describe('language of a work item and of the project', () => {
  const headerOf = (line) => parseFrontMatter(`---\nid: FEAT-1\ntype: FEAT\n${line}status: draft\n---\n\n# FEAT-1 Budget\n`).data

  it('un chantier dont la spec ne porte pas language est en français, sinon dans la langue qu’elle porte [FEAT-62 AC-1]', () => {
    assert.equal(workItemLanguage(headerOf('')), 'fr')
    assert.equal(workItemLanguage(headerOf('language: fr\n')), 'fr')
    assert.equal(workItemLanguage(headerOf('language: en\n')), 'en')
  })

  it('un projet dont la configuration ne porte pas language est en français, sinon dans la langue qu’elle porte [FEAT-62 AC-1]', () => {
    assert.equal(projectLanguage(DEFAULT_CONFIG), 'fr')
    assert.equal(projectLanguage({ ...DEFAULT_CONFIG, language: 'fr' }), 'fr')
    assert.equal(projectLanguage({ ...DEFAULT_CONFIG, language: 'en' }), 'en')
  })
})

// The language instruction given to the agent: which language to write in and, for an English work item, what the
// French titles and keywords cited by the skills become. Only its content is checked, not its wording.

describe('language instruction', () => {
  // The parts of the vocabulary that only the CLI writes, never an agent.
  const PAIRS = frenchToEnglishTerms({ except: ['decisionEntry', 'process'] })
  // The French term, then the English one, with nothing but punctuation and spaces between them.
  const givesPair = (text, [french, english]) => new RegExp(`${wholeTerm(french)}[^\\p{L}\\p{N}\\n]{1,12}${wholeTerm(english)}`, 'u').test(text)

  // `run(...cliArguments)` runs the CLI in the project under test: the standard output of a command that succeeds.
  const inProject = (directory) => checked((...cliArguments) => atelierRun(directory, ...cliArguments))
  function checked(cli) {
    return (...cliArguments) => {
      const { status, stdout, output } = cli(...cliArguments)
      assert.equal(status, 0, `${cliArguments.join(' ')}\n${output}`)
      return stdout
    }
  }
  const instructionOf = (run) => JSON.parse(run('status', '--json')).languageInstruction

  function assertEnglish(instruction, label) {
    assert.equal(typeof instruction, 'string', `${label} : consigne attendue`)
    const announced = instruction.split('\n').some((line) => [/anglais/i, /documents/i, /commits/i, /\bPR\b/].every((pattern) => pattern.test(line)))
    assert.ok(announced, `${label} : langue des documents, des commits et de la PR attendue dans\n${instruction}`)
    assert.deepEqual(PAIRS.filter((pair) => !givesPair(instruction, pair)), [], `${label} : termes français sans leur équivalent anglais`)
  }

  function assertFrench(instruction, label) {
    assert.equal(typeof instruction, 'string', `${label} : consigne attendue`)
    assert.match(instruction, /français/i, label)
    assert.equal(instruction.trim().split('\n').length, 1, `${label} : une seule ligne attendue\n${instruction}`)
  }

  // Asserts that `output` gives the whole of `instruction`, and no correspondence when it is the French one.
  function assertShown(output, instruction, label) {
    assert.ok(output.includes(instruction.trim()), `${label} : consigne attendue\n${instruction}\ndans\n${output}`)
    if (!PAIRS.some((pair) => givesPair(instruction, pair))) {
      assert.deepEqual(PAIRS.filter((pair) => givesPair(output, pair)), [], `${label} : correspondance donnée pour un chantier français`)
    }
  }

  it('un chantier actif anglais donne la langue des documents, des commits et de la PR, et l’équivalent anglais de chaque terme français du vocabulaire [FEAT-62 AC-12]', () => {
    const instruction = instructionOf(inProject(makeSlicedRepository({ header: { language: 'en' } })))
    assertEnglish(instruction, 'status --json')
    assert.match(instruction, /`atelier template\b[^`]*`/, 'template anglais, pour un titre absent de la correspondance')
  })

  it('un chantier actif anglais demande d’écrire en anglais tout autre texte français recopié dans un document, qu’il vienne des skills, des modèles ou de la CLI, raison de validation comprise [FEAT-62 AC-12]', () => {
    const instruction = instructionOf(inProject(makeSlicedRepository({ header: { language: 'en' } })))
    const rule = [/français/i, /(?:écri|rédige|tradui)(?:[^.]|\.\w)*(?<!documents? )anglais/i, /document/i, /skill/i, /modèle|template/i, /\bCLI\b/, /`validationReason`/]
    const given = instruction.split('\n').some((line) => rule.every((pattern) => pattern.test(line)))
    assert.ok(given, `règle du texte recopié attendue sur une ligne qui réunit ${rule.join(', ')} dans\n${instruction}`)
  })

  it('le démarrage de session donne la même consigne que status --json, dans la langue du chantier actif, quelle que soit celle du projet [FEAT-62 AC-12]', () => {
    for (const [language, assertLanguage] of [['en', assertEnglish], ['fr', assertFrench]]) {
      const directory = makeSlicedRepository({ header: language === 'en' ? { language } : {} })
      for (const project of [undefined, 'en', 'fr', 'de']) {
        setProjectLanguage(directory, project)
        const label = `chantier ${language}, projet ${project}`
        const instruction = instructionOf(inProject(directory))
        assertLanguage(instruction, label)
        assertShown(inProject(directory)('hook-session-start'), instruction, label)
      }
    }
  })

  it('atelier use donne la consigne du chantier qu’il rend actif, y compris en revenant d’un chantier anglais à un chantier français dans un projet anglais [FEAT-62 AC-12]', () => {
    const directory = makeRepository()
    branchWith(directory, 'dev', [{ id: 'FEAT-1', relations: { language: 'en' } }, { id: 'FEAT-2' }])
    const run = inProject(directory)
    for (const project of ['fr', 'en']) {
      setProjectLanguage(directory, project)
      for (const [id, assertLanguage] of [['FEAT-1', assertEnglish], ['FEAT-2', assertFrench]]) {
        const label = `use ${id}, projet ${project}`
        const shown = run('use', id)
        const instruction = instructionOf(run)
        assertLanguage(instruction, label)
        assertShown(shown, instruction, label)
      }
    }
  })

  it('atelier use --json porte la consigne que status --json donne ensuite, null pour un chantier de langue inconnue [FEAT-62 AC-12]', () => {
    const directory = makeRepository()
    branchWith(directory, 'dev', [{ id: 'FEAT-1', relations: { language: 'en' } }, { id: 'FEAT-2' }, { id: 'FEAT-3', relations: { language: 'de' } }])
    const run = inProject(directory)
    const assertNull = (instruction, label) => assert.equal(instruction, null, label)
    for (const project of ['fr', 'en']) {
      setProjectLanguage(directory, project)
      for (const [id, assertLanguage] of [['FEAT-1', assertEnglish], ['FEAT-2', assertFrench], ['FEAT-3', assertNull]]) {
        const label = `use ${id} --json, projet ${project}`
        const { languageInstruction } = JSON.parse(run('use', id, '--json'))
        assertLanguage(languageInstruction, label)
        assert.equal(languageInstruction, instructionOf(run), label)
      }
    }
  })

  it('sans chantier actif, la consigne suit la langue du projet [FEAT-62 AC-12]', () => {
    const directory = makeRepository()
    for (const [project, assertLanguage] of [[undefined, assertFrench], ['fr', assertFrench], ['en', assertEnglish]]) {
      setProjectLanguage(directory, project)
      const instruction = instructionOf(inProject(directory))
      assertLanguage(instruction, `projet ${project}`)
      assertShown(inProject(directory)('hook-session-start'), instruction, `projet ${project}`)
    }
  })

  it('en compagnon, la consigne suit la langue du chantier actif, sinon celle du compagnon [FEAT-62 AC-12]', () => {
    const cases = [
      ['chantier français, compagnon anglais', { active: true }, {}, assertFrench],
      ['chantier anglais, compagnon anglais', { active: true }, { language: 'en' }, assertEnglish],
      ['aucun chantier actif, compagnon anglais', {}, {}, assertEnglish],
    ]
    for (const [label, options, header, assertLanguage] of cases) {
      const { companion, atelier } = clientOf('en', options)
      if (header.language) setHeader(companion, 'FEAT-1', header)
      const run = checked(atelier)
      const instruction = instructionOf(run)
      assertLanguage(instruction, label)
      assertShown(run('hook-session-start'), instruction, label)
    }
  })

  it('une langue inconnue, du chantier actif ou du projet sans chantier actif, ne donne aucune consigne [FEAT-62 AC-12]', () => {
    // Every instruction names its language (see assertEnglish and assertFrench); nothing else in these outputs does.
    const assertNone = (output, label) => {
      assert.doesNotMatch(output, /français|anglais/i, `${label} : aucune consigne attendue\n${output}`)
      assert.doesNotMatch(output, /^(?:null|undefined)$/m, label)
    }
    const directory = makeRepository()
    branchWith(directory, 'dev', [{ id: 'FEAT-1', relations: { language: 'de' } }])
    const run = inProject(directory)
    assertNone(run('use', 'FEAT-1'), 'use')
    assert.equal(instructionOf(run), null, 'chantier actif')
    assertNone(run('hook-session-start'), 'démarrage de session, chantier actif')

    const withoutWorkItem = makeRepository()
    setProjectLanguage(withoutWorkItem, 'de')
    assert.equal(instructionOf(inProject(withoutWorkItem)), null, 'aucun chantier actif')
    assertNone(inProject(withoutWorkItem)('hook-session-start'), 'démarrage de session, aucun chantier actif')
  })
})
