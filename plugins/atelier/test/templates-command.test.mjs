import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { WORK_ITEM_TYPES, parseFrontMatter } from '../lib/common.mjs'
import { assertLine, atelierRun, makeRepository, makeSlicedRepository, pointTo, setHeader } from './helpers.mjs'
import { clientRepository, clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { englishPlan, setProjectLanguage } from './helpers-language.mjs'

// `atelier template <name> [--language <language>]`: the language of the template rendered. A spec and the process
// section follow the language of the project, the other templates that of the active work item. The process section
// in English is not covered here.

const templatesDirectory = fileURLToPath(new URL('../templates/', import.meta.url))
const templateText = (language, name) => readFileSync(join(templatesDirectory, language === 'fr' ? '' : language, `${name}.md`), 'utf8')

const SPECS = WORK_ITEM_TYPES.map((type) => `spec-${type.toLowerCase()}`)
const WORK_ITEM_DOCUMENTS = ['plan', 'plan-epic', 'decisions', 'review', 'report', 'adr']

// Asserts that a run of `atelier template <name>` succeeds and prints that template in `language`.
function assertRendered({ status, stdout, output }, language, name, label = '') {
  assert.equal(status, 0, `${name} ${label}\n${output}`)
  assert.ok(stdout === templateText(language, name), `${name} ${label} : « ${language} » attendu, rendu :\n${stdout.slice(0, 200)}`)
}

// Asserts that a run is refused without printing any template, one line of the error matching every pattern.
function assertRefused({ status, stdout, stderr }, patterns, label) {
  assert.notEqual(status, 0, `${label} : accepté`)
  assert.equal(stdout, '', label)
  assertLine(stderr, patterns, label)
}

const escaped = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
const ADMITTED = /\bfr\b.{1,6}\ben\b/
const CONFIG_FILE = /(^|\s)\.claude\/atelier\.json/

// A project in `language` (undefined: no key), without an active work item.
function projectIn(language) {
  const directory = makeRepository()
  setProjectLanguage(directory, language)
  return directory
}

// A project in `language` whose active work item is FEAT-20, with `header` added to its spec.
function projectWithActive(language, header = {}) {
  const directory = makeSlicedRepository({ header, plan: header.language === 'en' ? englishPlan : undefined })
  setProjectLanguage(directory, language)
  return directory
}

describe('atelier template : langue rendue', () => {
  it('une spec est rendue dans la langue du projet, l’anglaise avec language: en dans son en-tête [FEAT-62 AC-2]', () => {
    const directory = projectIn('en')
    for (const name of SPECS) assertRendered(atelierRun(directory, 'template', name), 'en', name)
    const { stdout } = atelierRun(directory, 'template', 'spec-feat')
    assert.equal(parseFrontMatter(stdout).data.language, 'en')
  })

  it('--language choisit une autre langue que celle du projet pour une spec, la française sans la clé language [FEAT-62 AC-2]', () => {
    const french = atelierRun(projectIn('en'), 'template', 'spec-feat', '--language', 'fr')
    assertRendered(french, 'fr', 'spec-feat', 'projet en')
    assert.ok(!('language' in parseFrontMatter(french.stdout).data))
    assertRendered(atelierRun(projectIn(undefined), 'template', 'spec-feat', '--language', 'en'), 'en', 'spec-feat', 'projet fr')
  })

  it('les documents d’un chantier sont rendus dans la langue du chantier actif, une spec dans celle du projet [FEAT-62 AC-8]', () => {
    for (const [project, workItem, header] of [['fr', 'en', { language: 'en' }], ['en', 'fr', {}]]) {
      const directory = projectWithActive(project, header)
      const label = `(projet ${project}, chantier ${workItem})`
      for (const name of WORK_ITEM_DOCUMENTS) assertRendered(atelierRun(directory, 'template', name), workItem, name, label)
      assertRendered(atelierRun(directory, 'template', 'spec-feat'), project, 'spec-feat', label)
    }
  })

  it('sans chantier actif, tous sont rendus dans la langue du projet [FEAT-62 AC-8]', () => {
    for (const language of ['fr', 'en']) {
      const directory = projectIn(language)
      for (const name of [...WORK_ITEM_DOCUMENTS, 'spec-feat']) assertRendered(atelierRun(directory, 'template', name), language, name)
    }
  })

  it('sans atelier installé, les templates sont rendus en français [FEAT-62 AC-8]', () => {
    const directory = clientRepository()
    const configDir = configDirectory()
    for (const name of ['spec-feat', 'review', 'process']) assertRendered(inClient(directory, configDir, 'template', name), 'fr', name)
  })
})

describe('atelier template : arguments refusés', () => {
  it('--language est refusé pour un autre template qu’une spec [FEAT-62 AC-8]', () => {
    const directory = projectWithActive('fr', { language: 'en' })
    for (const name of [...WORK_ITEM_DOCUMENTS, 'process']) {
      assertRefused(atelierRun(directory, 'template', name, '--language', 'en'), [/--language/], name)
    }
  })

  it('--language refuse une langue inconnue ou absente en citant les valeurs admises [FEAT-62 AC-2]', () => {
    const directory = projectIn('fr')
    for (const values of [['de'], ['EN'], []]) {
      assertRefused(atelierRun(directory, 'template', 'spec-feat', '--language', ...values), [ADMITTED, ...values.map(escaped)], `--language ${values}`)
    }
  })

  it('un argument inconnu est refusé et nommé, jamais ignoré [FEAT-62 AC-2]', () => {
    const directory = projectIn('fr')
    for (const extra of [['en'], ['--langue', 'en']]) {
      assertRefused(atelierRun(directory, 'template', 'spec-feat', ...extra), [escaped(extra[0])], extra.join(' '))
    }
  })

  it('un chemin n’est pas un nom de template [FEAT-62 AC-8]', () => {
    const directory = projectIn('fr')
    for (const name of ['en/plan', '../templates/plan']) {
      assertRefused(atelierRun(directory, 'template', name), [/Template inconnu/, escaped(name)], name)
    }
  })
})

describe('atelier template : langue inconnue', () => {
  it('une langue de configuration inconnue est refusée avec le fichier, la valeur et les valeurs admises [FEAT-62 AC-3]', () => {
    const inactive = projectIn('fr')
    const active = projectWithActive('fr')
    for (const language of ['de', 'EN', '', null]) {
      const cause = [CONFIG_FILE, /language/, escaped(JSON.stringify(language)), ADMITTED]
      setProjectLanguage(inactive, language)
      setProjectLanguage(active, language)
      for (const name of ['spec-feat', 'process', 'review']) {
        assertRefused(atelierRun(inactive, 'template', name), cause, `${name}, ${JSON.stringify(language)}, sans chantier actif`)
      }
      // Compares CLAUDE.md to the process section, rendered in the language of the project.
      assertRefused(atelierRun(inactive, 'check-process'), cause, `check-process, ${JSON.stringify(language)}`)
      for (const name of ['spec-feat', 'process']) {
        assertRefused(atelierRun(active, 'template', name), cause, `${name}, ${JSON.stringify(language)}, chantier actif`)
      }
    }
  })

  it('un template qui ne dépend pas de la langue du projet est rendu malgré une configuration invalide [FEAT-62 AC-3]', () => {
    const directory = projectWithActive('de', { language: 'en' })
    assertRendered(atelierRun(directory, 'template', 'review'), 'en', 'review')
    assertRendered(atelierRun(directory, 'template', 'spec-feat', '--language', 'en'), 'en', 'spec-feat')
  })

  it('un chantier actif de langue inconnue fait refuser ses documents en nommant sa spec, jamais une nouvelle spec [FEAT-62 AC-8]', () => {
    const directory = projectWithActive('en')
    setHeader(directory, 'FEAT-20', { language: 'de' })
    const cause = [/docs\/work-items\/FEAT-20-x\/spec\.md/, /language/, /"de"/, ADMITTED]
    for (const name of WORK_ITEM_DOCUMENTS) assertRefused(atelierRun(directory, 'template', name), cause, name)
    assertRendered(atelierRun(directory, 'template', 'spec-feat'), 'en', 'spec-feat')
  })
})

describe('atelier template avec un compagnon', () => {
  // A client project whose companion, in `language`, holds the French FEAT-1, active when `active`: `atelier` runs
  // the CLI in the project, `run` its `template` command.
  function clientOf(language, { active = false } = {}) {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1'], { language })
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    if (active) pointTo(project, 'FEAT-1')
    const atelier = (...cliArguments) => inClient(project, configDir, ...cliArguments)
    return { companion, atelier, run: (...cliArguments) => atelier('template', ...cliArguments) }
  }

  it('la langue du projet est celle de la configuration du compagnon [FEAT-62 AC-2]', () => {
    const { run } = clientOf('en')
    assertRendered(run('spec-feat'), 'en', 'spec-feat')
    assertRendered(run('review'), 'en', 'review', '(sans chantier actif)')
    assertRendered(run('spec-feat', '--language', 'fr'), 'fr', 'spec-feat', '--language fr')
  })

  it('les documents du chantier actif suivent la langue de sa spec, lue dans le compagnon [FEAT-62 AC-8]', () => {
    const { run } = clientOf('en', { active: true })
    assertRendered(run('review'), 'fr', 'review')
    assertRendered(run('spec-feat'), 'en', 'spec-feat')
  })

  // The configuration of a companion, by its absolute path with `/` separators.
  const configurationOf = (companion) => `${companion.replaceAll('\\', '/')}/.claude/atelier.json`

  it('une langue inconnue est refusée en nommant la configuration du compagnon par son chemin absolu [FEAT-62 AC-3]', () => {
    const { companion, run } = clientOf('de')
    const file = configurationOf(companion)
    const refused = run('spec-feat')
    assertRefused({ ...refused, stderr: refused.stderr.replaceAll('\\', '/') }, [escaped(file), /"de"/, ADMITTED], 'spec-feat')
  })

  it('le démarrage de session signale une langue inconnue du compagnon sans échouer [FEAT-62 AC-3]', () => {
    const { companion, atelier } = clientOf('de')
    const { status, stdout, output } = atelier('hook-session-start')
    assert.equal(status, 0, output)
    assertLine(stdout, [/^Compagnon atelier :/])
    assertLine(stdout.replaceAll('\\', '/'), [escaped(configurationOf(companion)), /language/, /"de"/])
  })
})
