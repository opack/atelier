import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { template, makeRepository, atelierRun } from './helpers.mjs'
import { existsSync } from 'node:fs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'

// The « Process (atelier) » section of CLAUDE.md: its template, `atelier check-process`, and the
// section rendered from the configuration by `atelier template process` (FEAT-47: work items
// directory and declared branch and commit conventions).

describe('process section of CLAUDE.md', () => {
  const processLines = () => template('process').split(/\r?\n/).filter((line) => line.trim())

  it('le template de la section Process existe et parle de l’EPIC et des relations [FEAT-4 AC-12]', () => {
    assert.ok(processLines().includes('## Process (atelier)'))
    assert.ok(processLines().some((line) => /EPIC/.test(line) && /rel_/.test(line)))
  })

  it('liste toutes les lignes quand la section est absente [FEAT-4 AC-12]', () => {
    const directory = makeRepository('main')
    writeFileSync(join(directory, 'CLAUDE.md'), '# Projet\n\nRien sur le process.\n')
    const { status, output } = atelierRun(directory, 'check-process')
    assert.equal(status, 2)
    for (const line of processLines()) {
      assert.ok(output.includes(line.trim()), line)
    }
  })

  it('liste seulement les lignes manquantes ; rien quand tout y est, ajouts du projet compris [FEAT-4 AC-12]', () => {
    const directory = makeRepository('main')
    const lines = processLines()
    const [, missing] = lines.filter((line) => line.startsWith('- '))
    const complete = `# Projet\n\n${lines.join('\n')}\n- Règle propre au projet.\n\n## Autre\nTexte.\n`
    writeFileSync(join(directory, 'CLAUDE.md'), complete)
    const ok = atelierRun(directory, 'check-process')
    assert.equal(ok.status, 0, ok.output)
    writeFileSync(join(directory, 'CLAUDE.md'), complete.replace(`${missing}\n`, ''))
    const partial = atelierRun(directory, 'check-process')
    assert.equal(partial.status, 2)
    assert.ok(partial.output.includes(missing.trim()))
    for (const line of lines.filter((candidate) => candidate !== missing)) {
      assert.ok(!partial.output.includes(line.trim()), `présente, non signalée : ${line}`)
    }
  })

  it('la ligne des chantiers est attendue avec le workItemsDir du projet, sans / final [FEAT-4 AC-12]', () => {
    const directory = makeRepository('main')
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'work/chantiers/' }))
    const lines = processLines()
    const workItemsLine = lines.find((line) => line.includes('docs/work-items/'))
    assert.ok(workItemsLine, 'le template nomme docs/work-items/')
    const adapted = lines.map((line) => line.replaceAll('docs/work-items/', 'work/chantiers/'))
    writeFileSync(join(directory, 'CLAUDE.md'), `# Projet\n\n${adapted.join('\n')}\n`)
    const ok = atelierRun(directory, 'check-process')
    assert.equal(ok.status, 0, ok.output)
    writeFileSync(join(directory, 'CLAUDE.md'), `# Projet\n\n${lines.join('\n')}\n`)
    const stale = atelierRun(directory, 'check-process')
    assert.equal(stale.status, 2)
    assert.ok(stale.output.includes(workItemsLine.replaceAll('docs/work-items/', 'work/chantiers/').trim()), stale.output)
  })
})


describe('process section rendered from the declared conventions', () => {
  const DEFAULT_BRANCH = '<type>/<ID>-<slug>'
  const DEFAULT_COMMIT = '<prefix>(<scope>): [<ID>] <description>'
  const DECLARED = { branchFormat: 'feature/<ID>-<slug>', commitFormat: '<ID>: <description>' }
  const NONE = { branchFormat: null, commitFormat: null }

  // Rewrites the configuration: `conventions` holds the declared keys only (null is written as null).
  function configure(directory, conventions = {}) {
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...conventions }))
  }

  function rendered(directory) {
    const result = atelierRun(directory, 'template', 'process')
    assert.equal(result.status, 0, result.output)
    return result.output
  }

  const nonEmpty = (text) => text.split(/\r?\n/).filter((line) => line.trim())

  // Lines of the rendered section that differ from the plugin's template: those naming a convention.
  function changedLines(renderedText) {
    const templateLines = new Set(nonEmpty(template('process')))
    return nonEmpty(renderedText).filter((line) => !templateLines.has(line))
  }

  it('sans clé déclarée, template process imprime la section d’aujourd’hui, identique au template du plugin [FEAT-47 AC-13]', () => {
    const directory = makeRepository('main')
    const text = rendered(directory)
    assert.equal(text, template('process'))
    assert.ok(text.includes(`\`${DEFAULT_BRANCH}\``))
    assert.ok(text.includes(`\`${DEFAULT_COMMIT}\``))
  })

  it('avec des conventions déclarées, la section cite ces modèles et plus aucun format par défaut ; les autres lignes ne changent pas [FEAT-47 AC-13]', () => {
    const directory = makeRepository('main')
    configure(directory, DECLARED)
    const text = rendered(directory)
    assert.ok(text.includes('`feature/<ID>-<slug>`'), text)
    assert.ok(text.includes('`<ID>: <description>`'), text)
    assert.ok(!text.includes(DEFAULT_BRANCH), text)
    assert.ok(!text.includes(DEFAULT_COMMIT), text)
    assert.ok(!text.includes('[<ID>]'), `titre de PR encore au format par défaut :\n${text}`)
    assert.ok(text.includes('titre de PR : `<ID>: <titre>`'), `titre de PR construit selon commitFormat attendu :\n${text}`)
    assert.equal(nonEmpty(text).length, nonEmpty(template('process')).length)
    assert.equal(changedLines(text).length, 2, changedLines(text).join('\n'))
  })

  it('avec les conventions à null, la section dit « branche au choix » et « sujets de commit libres », sans aucun modèle [FEAT-47 AC-13]', () => {
    const directory = makeRepository('main')
    configure(directory, NONE)
    const text = rendered(directory)
    assert.match(text, /branche au choix/i)
    assert.ok(!text.includes('convention recommandée'), `convention recommandée sans convention de branche :\n${text}`)
    assert.ok(text.includes('titre de PR : `<titre>`'), `titre de PR seul attendu :\n${text}`)
    assert.match(text, /sujets de commit libres/i)
    for (const absent of ['<type>', '<prefix>', '<scope>', '<description>', '[<ID>]']) {
      assert.ok(!text.includes(absent), `${absent} encore cité :\n${text}`)
    }
    assert.equal(nonEmpty(text).length, nonEmpty(template('process')).length)
    assert.equal(changedLines(text).length, 2, changedLines(text).join('\n'))
  })

  it('la section rendue nomme le workItemsDir du projet, sans / final [FEAT-47 AC-13]', () => {
    const directory = makeRepository('main')
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'work/chantiers/' }))
    const text = rendered(directory)
    assert.ok(text.includes('work/chantiers/<ID>-<slug>/'), text)
    assert.ok(!text.includes('docs/work-items/'), text)
  })

  for (const [label, conventions] of [['déclarées', DECLARED], ['à null', NONE]]) {
    it(`check-process ne signale rien sur un CLAUDE.md qui contient la section rendue (conventions ${label}) [FEAT-47 AC-13]`, () => {
      const directory = makeRepository('main')
      configure(directory, conventions)
      writeFileSync(join(directory, 'CLAUDE.md'), `# Projet\n\n${rendered(directory)}\n## Autre\nTexte.\n`)
      const result = atelierRun(directory, 'check-process')
      assert.equal(result.status, 0, result.output)
    })

    it(`check-process signale la ligne de la branche et celle des commits d’un CLAUDE.md resté aux formats par défaut (conventions ${label}) [FEAT-47 AC-13]`, () => {
      const directory = makeRepository('main')
      configure(directory, conventions)
      const text = rendered(directory)
      writeFileSync(join(directory, 'CLAUDE.md'), `# Projet\n\n${template('process')}\n`)
      const result = atelierRun(directory, 'check-process')
      assert.equal(result.status, 2, result.output)
      const changed = changedLines(text)
      assert.ok(changed.some((line) => /branche/i.test(line)), changed.join('\n'))
      assert.ok(changed.some((line) => /commit/i.test(line)), changed.join('\n'))
      for (const line of changed) {
        assert.ok(result.output.includes(line.trim()), `non signalée : ${line}\n${result.output}`)
      }
      for (const line of nonEmpty(text).filter((candidate) => !changed.includes(candidate))) {
        assert.ok(!result.output.includes(line.trim()), `présente, signalée : ${line}`)
      }
    })
  }

  it('check-process sort en erreur (code 1) sur un commitFormat refusé, en nommant la clé [FEAT-47 AC-3]', () => {
    const directory = makeRepository('main')
    configure(directory, { commitFormat: '<ID>: $<description>' })
    writeFileSync(join(directory, 'CLAUDE.md'), `# Projet\n\n${template('process')}\n`)
    const result = atelierRun(directory, 'check-process')
    assert.equal(result.status, 1, result.output)
    assert.match(result.output, /commitFormat/)
  })
})

describe('check-process in a companion', () => {
  it('sort en erreur avec un message, sans CLAUDE.md à vérifier [FEAT-52 AC-20]', () => {
    const configDir = configDirectory()
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companionRepository() })
    const result = inClient(project, configDir, 'check-process')
    assert.equal(result.status, 1, result.output)
    assert.match(result.stderr, /compagnon/)
    assert.equal(existsSync(join(project, 'CLAUDE.md')), false)
  })
})

describe('process section rendered with the ADR directory', () => {
  const configure = (directory) => writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', adrDir: 'notes/adr/' }))

  it('template process nomme l’adrDir déclaré et check-process accepte la section rendue [FEAT-53 AC-16]', () => {
    const directory = makeRepository('main')
    configure(directory)
    const result = atelierRun(directory, 'template', 'process')
    assert.equal(result.status, 0, result.output)
    assert.ok(result.output.includes('notes/adr/'), result.output)
    assert.ok(!result.output.includes('docs/adr/'), result.output)
    writeFileSync(join(directory, 'CLAUDE.md'), `# Projet\n\n${result.output}\n## Autre\nTexte.\n`)
    const check = atelierRun(directory, 'check-process')
    assert.equal(check.status, 0, check.output)
  })
})
