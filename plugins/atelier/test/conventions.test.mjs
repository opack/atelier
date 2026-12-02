import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierBin, commit, git, makeRepository } from './helpers.mjs'

// Branch and commit conventions declared in .claude/atelier.json (FEAT-47): `branchFormat` and
// `commitFormat`, their defaults, `null`, the refused templates, and the names and subjects built
// by `atelier conventions branch|commit`, and whether `atelier conventions reserves-id` says an
// identifier is reserved.

const DEFAULT_BRANCH = '<type>/<ID>-<slug>'
const DEFAULT_COMMIT = '<prefix>(<scope>): [<ID>] <description>'
const BRANCH_VARIABLES = ['<type>', '<ID>', '<slug>']
const COMMIT_VARIABLES = ['<prefix>', '<scope>', '<ID>', '<description>']

// Rewrites the configuration of the repository: `conventions` holds the declared keys only (an absent
// key is not written, `null` is written as null).
function configure(directory, conventions = {}) {
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...conventions }))
}

// Runs atelier and keeps stdout and stderr apart: a built name or subject is read on stdout alone.
function run(directory, ...cliArguments) {
  const result = spawnSync(process.execPath, [atelierBin, ...cliArguments], {
    cwd: directory,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
  })
  return { status: result.status, stdout: result.stdout ?? '', output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

// The single line printed by a successful `atelier conventions …`.
function built(directory, ...cliArguments) {
  const result = run(directory, 'conventions', ...cliArguments)
  assert.equal(result.status, 0, result.output)
  return result.stdout.replace(/\r?\n$/, '')
}

function conventionsOf(directory) {
  const result = run(directory, 'status', '--json')
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout).conventions
}

// The guard's decision for a Write of `relativePath`: '' when allowed, else the reason of the refusal.
function guardOn(directory, relativePath, content) {
  const output = execFileSync(process.execPath, [atelierBin, 'hook-guard'], {
    cwd: directory,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
    stdio: ['pipe', 'pipe', 'pipe'],
    input: JSON.stringify({ cwd: directory, tool_name: 'Write', tool_input: { file_path: join(directory, relativePath), content } }),
  })
  return output.trim() ? JSON.parse(output).hookSpecificOutput.permissionDecisionReason : ''
}

describe('conventions exposed by atelier status --json', () => {
  it('donne les conventions par défaut sans clé déclarée et sans chantier actif [FEAT-47 AC-1]', () => {
    const directory = makeRepository()
    const result = run(directory, 'status', '--json')
    assert.equal(result.status, 0, result.output)
    const status = JSON.parse(result.stdout)
    assert.equal(status.installed, true)
    assert.equal(status.workItem ?? null, null)
    assert.deepEqual(status.conventions, { branch: DEFAULT_BRANCH, commit: DEFAULT_COMMIT })
  })

  it('donne les modèles déclarés, et null pour une clé à null [FEAT-47 AC-2]', () => {
    const directory = makeRepository()
    configure(directory, { branchFormat: 'feature/<ID>-<slug>', commitFormat: '<ID>: <description>' })
    assert.deepEqual(conventionsOf(directory), { branch: 'feature/<ID>-<slug>', commit: '<ID>: <description>' })
    configure(directory, { branchFormat: null, commitFormat: '<ID>: <description>' })
    assert.deepEqual(conventionsOf(directory), { branch: null, commit: '<ID>: <description>' })
    configure(directory, { branchFormat: 'feature/<ID>-<slug>', commitFormat: null })
    assert.deepEqual(conventionsOf(directory), { branch: 'feature/<ID>-<slug>', commit: null })
  })

  it('donne, pour un modèle refusé, le message d’erreur qui nomme la clé à la place du modèle', () => {
    const directory = makeRepository()
    configure(directory, { branchFormat: 'feature/<ticket>' })
    const conventions = conventionsOf(directory)
    assert.notEqual(conventions.branch, 'feature/<ticket>')
    assert.match(JSON.stringify(conventions.branch), /branchFormat/)
    assert.equal(conventions.commit, DEFAULT_COMMIT)
  })
})

describe('refused templates', () => {
  // [key, template, pattern of the broken rule in the message]
  const refused = [
    ['branchFormat', 42, /chaîne/i],
    ['commitFormat', 42, /chaîne/i],
    ['branchFormat', '', /vide/i],
    ['commitFormat', '', /vide/i],
    ['branchFormat', 'feature/<ticket>-<slug>', /<ticket>/],
    ['commitFormat', '<prefix>: <ticket> <description>', /<ticket>/],
    ['commitFormat', '<prefix>: <ID><description>', /<ID><description>/],
    ['branchFormat', 'feature/<ID><slug>', /<ID><slug>/],
    ['commitFormat', '<prefix>(<scope>): [<ID>]', /<description>/],
    ['commitFormat', '<ID>: $<description>', /\$/],
    ['commitFormat', '<ID>: "<description>"', /"/],
    ['commitFormat', '<ID>: `<description>`', /`/],
    ['commitFormat', '<ID>:\n<description>', /ligne/i],
    ['commitFormat', '<ID: <description>', /isolé/i],
    ['commitFormat', '<ID>> <description>', /isolé/i],
    ['branchFormat', 'feature/<type>', /<ID>.*<slug>|<slug>.*<ID>/],
    ['branchFormat', 'feature <ID>-<slug>', /espace|caractère/i],
    ['branchFormat', 'feature/<ID>..<slug>', /\.\./],
    ['branchFormat', 'feature//<ID>-<slug>', /\/\//],
    ['branchFormat', 'feature/<ID>-<slug>/', /fin|termin/i],
    ['branchFormat', '/feature/<ID>-<slug>', /commence|début/i],
    ['branchFormat', '.feature/<ID>-<slug>', /commence|début/i],
    ['branchFormat', 'feature/<ID>-<slug>.', /fin|termin/i],
    ['branchFormat', 'feature/<ID>-<slug>.lock', /\.lock/],
  ]

  it('atelier conventions refuse chaque modèle fautif en nommant la clé, la règle et les variables possibles [FEAT-47 AC-3]', () => {
    const directory = makeRepository()
    for (const [key, template, rule] of refused) {
      configure(directory, { [key]: template })
      const cliArguments = key === 'branchFormat' ? ['branch', 'FEAT', 'FEAT-12', 'export'] : ['commit', 'docs', 'work-items', 'FEAT-12', 'spec draft']
      const result = run(directory, 'conventions', ...cliArguments)
      const label = `${key} = ${JSON.stringify(template)}`
      assert.equal(result.status, 1, `${label} : ${result.output}`)
      assert.match(result.output, new RegExp(key), label)
      assert.match(result.output, rule, label)
      for (const variable of key === 'branchFormat' ? BRANCH_VARIABLES : COMMIT_VARIABLES) assert.ok(result.output.includes(variable), `${label} : ${variable} absent de « ${result.output} »`)
    }
  })

  it('accepte un modèle sans <ID> [FEAT-47 AC-3]', () => {
    const directory = makeRepository()
    configure(directory, { branchFormat: 'feature/<slug>', commitFormat: '<prefix>: <description>' })
    assert.equal(built(directory, 'branch', 'FEAT', 'FEAT-12', 'export'), 'feature/export')
    assert.equal(built(directory, 'commit', 'docs', 'work-items', 'FEAT-12', 'spec draft'), 'docs: spec draft')
  })
})

describe('write guard with a refused template', () => {
  it('ne refuse ni l’écriture de .claude/atelier.json ni celle d’un fichier libre à cause d’un modèle fautif [FEAT-47 AC-4]', () => {
    const directory = makeRepository()
    configure(directory, { branchFormat: 'feature/<ticket>', commitFormat: 42 })
    // .claude/atelier.json stays the user's (state of atelier): only a refusal for the template would be wrong.
    assert.doesNotMatch(guardOn(directory, '.claude/atelier.json', JSON.stringify({ workItemsDir: 'docs/work-items' })), /branchFormat|commitFormat|<ticket>|impossible de vérifier/)
    assert.equal(guardOn(directory, 'README.md', '# Projet\n'), '')
  })
})

describe('atelier conventions branch', () => {
  it('construit le nom de branche selon branchFormat, ou le défaut [FEAT-47 AC-5]', () => {
    const directory = makeRepository()
    configure(directory, { branchFormat: 'feature/<ID>-<slug>' })
    assert.equal(built(directory, 'branch', 'FEAT', 'FEAT-12', 'export-csv'), 'feature/FEAT-12-export-csv')
    configure(directory)
    assert.equal(built(directory, 'branch', 'FIX', 'FIX-3', 'crash'), 'fix/FIX-3-crash')
  })

  it('sort en erreur sans convention de branche [FEAT-47 AC-5]', () => {
    const directory = makeRepository()
    configure(directory, { branchFormat: null })
    const result = run(directory, 'conventions', 'branch', 'FEAT', 'FEAT-12', 'export')
    assert.equal(result.status, 1, result.output)
    assert.equal(result.stdout, '')
    assert.match(result.output, /aucune convention de branche/i)
  })

  it('refuse un slug vide ou qui contient une espace [FEAT-47 AC-5]', () => {
    const directory = makeRepository()
    for (const slug of ['', 'export csv']) {
      const result = run(directory, 'conventions', 'branch', 'FEAT', 'FEAT-12', slug)
      assert.equal(result.status, 1, `slug ${JSON.stringify(slug)} : ${result.output}`)
      assert.equal(result.stdout, '')
      assert.match(result.output, /slug/)
    }
  })
})

describe('atelier conventions commit', () => {
  it('construit le sujet selon commitFormat, le défaut, ou la description seule avec null [FEAT-47 AC-6]', () => {
    const directory = makeRepository()
    configure(directory, { commitFormat: '<ID>: <description>' })
    assert.equal(built(directory, 'commit', 'docs', 'work-items', 'FEAT-12', 'spec draft'), 'FEAT-12: spec draft')
    configure(directory)
    assert.equal(built(directory, 'commit', 'docs', 'work-items', 'FEAT-12', 'spec draft'), 'docs(work-items): [FEAT-12] spec draft')
    configure(directory, { commitFormat: null })
    assert.equal(built(directory, 'commit', 'docs', 'work-items', 'FEAT-12', 'spec draft'), 'spec draft')
  })

  it('refuse une description vide ou sur deux lignes [FEAT-47 AC-6]', () => {
    const directory = makeRepository()
    for (const description of ['', 'spec\ndraft']) {
      const result = run(directory, 'conventions', 'commit', 'docs', 'work-items', 'FEAT-12', description)
      assert.equal(result.status, 1, `description ${JSON.stringify(description)} : ${result.output}`)
      assert.equal(result.stdout, '')
      assert.match(result.output, /description/)
    }
  })

  it('imprime telle quelle une description qui contient `, $ ou " [FEAT-47 AC-6]', () => {
    const directory = makeRepository()
    const description = 'use `x` for $HOME and "y"'
    assert.equal(built(directory, 'commit', 'docs', 'work-items', 'FEAT-12', description), `docs(work-items): [FEAT-12] ${description}`)
  })
})

// Answer of `atelier conventions reserves-id`: true for « oui », false for « non » (first word printed).
function reserves(directory, ...cliArguments) {
  const result = run(directory, 'conventions', 'reserves-id', ...cliArguments)
  assert.equal(result.status, 0, result.output)
  assert.match(result.stdout, /^(oui|non)\b/, result.output)
  return result.stdout.startsWith('oui')
}

describe('atelier conventions reserves-id', () => {
  it('répond oui pour une branche qui porte l’identifiant, quel que soit le format de commit [FEAT-47 AC-17]', () => {
    const directory = makeRepository()
    for (const commitFormat of [undefined, '<ID>: <description>', '<prefix>: <description>', null]) {
      configure(directory, commitFormat === undefined ? {} : { commitFormat })
      assert.equal(reserves(directory, 'FEAT-12', 'feature/FEAT-12-export'), true, String(commitFormat))
    }
  })

  it('juge une branche sans identifiant d’après le format de commit [FEAT-47 AC-17]', () => {
    const directory = makeRepository()
    const cases = [[undefined, true], ['<ID>: <description>', true], ['<prefix>: <description>', false], [null, false]]
    for (const [commitFormat, expected] of cases) {
      configure(directory, commitFormat === undefined ? {} : { commitFormat })
      assert.equal(reserves(directory, 'FEAT-12', 'wip'), expected, String(commitFormat))
    }
  })

  it('répond non pour une branche où l’identifiant n’ouvre pas un segment, sans convention de commit [FEAT-47 AC-17]', () => {
    const directory = makeRepository()
    configure(directory, { commitFormat: null })
    assert.equal(reserves(directory, 'FEAT-12', 'feature/export-FEAT-12'), false)
  })

  it('juge la branche courante sans branche donnée [FEAT-47 AC-17]', () => {
    const directory = makeRepository()
    configure(directory, { commitFormat: null })
    git(directory, 'switch', '-q', '-c', 'wip')
    assert.equal(reserves(directory, 'FEAT-12'), false)
    git(directory, 'switch', '-q', '-c', 'feature/FEAT-12-export')
    assert.equal(reserves(directory, 'FEAT-12'), true)
  })

  it('répond comme next-id compte : un sujet construit par conventions commit fait avancer le compteur si et seulement si oui [FEAT-47 AC-17]', () => {
    for (const commitFormat of ['<ID>: <description>', '<prefix>: <description>']) {
      const directory = makeRepository()
      configure(directory, { commitFormat })
      git(directory, 'switch', '-q', '-c', 'wip')
      commit(directory, built(directory, 'commit', 'docs', 'work-items', 'FEAT-12', 'spec draft'))
      const next = run(directory, 'next-id', 'FEAT').stdout.trim()
      assert.equal(next === 'FEAT-13', reserves(directory, 'FEAT-12'), commitFormat)
    }
  })
})
