import assert from 'node:assert/strict'
import { cpSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { git, makeRepository, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { commitAll, run } from './helpers-overview.mjs'

// `atelier list --problems` (FEAT-89 slice 2): its JSON, the same as the `problems` key of
// `atelier overview --json`, its text, its exit code; and the line of `atelier list` that points to
// it when there are duplicates, in place of the former warning of `warnDuplicates`.

const PROBLEMS_KEYS = ['bypasses', 'duplicates', 'epicPlans', 'stale', 'staleDays', 'warnings']
const FORMER_WARNING = /plusieurs dossiers dans l’arbre courant/
const POINTER = /atelier list --problems/

const typesPath = fileURLToPath(new URL('../types/overview.d.ts', import.meta.url))

// A copy of the directory of `id` under another name, in the current tree (not committed).
function duplicateDirectory(directory, id, suffix = 'autre') {
  cpSync(workItemDirectoryOf(directory, id), join(directory, 'docs', 'work-items', `${id}-${suffix}`), { recursive: true })
}

// A repository on `main` whose work items are drafts (no work item started), with a duplicate of
// each kind: FEAT-3 in two directories of the current tree, FEAT-80 and TEC-80, and FEAT-5 on two
// branches whose versions each declare the branch carrying them.
function duplicatesWorld() {
  const directory = makeRepository('main')
  writeWorkItem(directory, { id: 'FEAT-3', status: 'draft' })
  writeWorkItem(directory, { id: 'FEAT-80', status: 'draft' })
  writeWorkItem(directory, { id: 'TEC-80', status: 'draft' })
  commitAll(directory)
  duplicateDirectory(directory, 'FEAT-3')
  commitAll(directory, 'docs(work-items): doublon')
  for (const branch of ['feat/FEAT-5-a', 'feat/FEAT-5-b']) {
    git(directory, 'switch', '-q', '-c', branch, 'main')
    writeWorkItem(directory, { id: 'FEAT-5', status: 'draft' })
    commitAll(directory)
  }
  git(directory, 'switch', '-q', 'main')
  return directory
}

// A repository on `main` without any inconsistency: two drafts, one directory each.
function cleanWorld() {
  const directory = makeRepository('main')
  writeWorkItem(directory, { id: 'FEAT-3', status: 'draft' })
  writeWorkItem(directory, { id: 'FIX-4', status: 'draft' })
  commitAll(directory)
  return directory
}

// `atelier list --problems --json`, parsed (exit code 0 checked).
function problemsOf(directory) {
  const result = run(directory, 'list', '--problems', '--json')
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout)
}

const lines = (text) => text.split(/\r?\n/).filter((line) => line.trim() !== '')

describe('atelier list --problems --json', () => {
  it('objet aux six clés, doublons signalés, code de sortie 0 malgré les incohérences [FEAT-89 AC-1]', () => {
    const problems = problemsOf(duplicatesWorld())
    assert.deepEqual(Object.keys(problems).sort(), PROBLEMS_KEYS)
    for (const key of ['duplicates', 'stale', 'bypasses', 'epicPlans', 'warnings']) {
      assert.ok(Array.isArray(problems[key]), `${key} n’est pas une liste`)
    }
    assert.equal(problems.staleDays, 14)
    assert.deepEqual(problems.duplicates.map((problem) => problem.kind).sort(), ['branch', 'number', 'same-tree'])
  })

  it('aucune valeur n’est un chemin absolu de la machine [FEAT-89 AC-1]', () => {
    const directory = duplicatesWorld()
    const serialized = JSON.stringify(problemsOf(directory))
    for (const variant of [directory, directory.replaceAll('\\', '/'), directory.replaceAll('\\', '\\\\')]) {
      assert.ok(!serialized.includes(variant), `chemin absolu ${variant} dans la sortie`)
    }
  })

  it('identique à la clé problems de atelier overview --json, dont schemaVersion vaut toujours 1 [FEAT-89 AC-1]', () => {
    const directory = duplicatesWorld()
    const problems = problemsOf(directory)
    const result = run(directory, 'overview', '--json')
    assert.equal(result.status, 0, result.output)
    const model = JSON.parse(result.stdout)
    assert.equal(model.schemaVersion, 1)
    assert.deepEqual(model.problems, problems)
  })

  it('la clé problems et ses doublons sont déclarés dans types/overview.d.ts [FEAT-89 AC-1]', () => {
    const text = readFileSync(typesPath, 'utf8')
    const declarationOf = (name) => {
      const start = text.search(new RegExp(`^(export\\s+)?(type|interface)\\s+${name}\\b`, 'm'))
      assert.ok(start >= 0, `type ${name} absent de types/overview.d.ts`)
      const rest = text.slice(start + 1)
      const next = rest.search(/^(export\s+)?(type|interface)\s+\w+/m)
      return next >= 0 ? rest.slice(0, next) : rest
    }
    const assertDeclared = (name, object) => {
      for (const key of Object.keys(object)) {
        assert.match(declarationOf(name), new RegExp(`(^|[\\s{;,|&(])${key}\\??\\s*:`, 'm'), `clé ${key} non déclarée dans le type ${name}`)
      }
    }
    const problems = problemsOf(duplicatesWorld())
    assertDeclared('OverviewModel', { problems })
    assertDeclared('ProblemsSection', problems)
    for (const duplicate of problems.duplicates) {
      assertDeclared('DuplicateProblem', duplicate)
      for (const workItem of duplicate.workItems ?? []) {
        assertDeclared('DuplicateWorkItem', workItem)
        for (const version of workItem.versions) {
          assertDeclared('DuplicateVersion', version)
        }
      }
    }
  })

  it('--problems avec un mot ou une autre option que --json : refusé, code 1, message qui nomme --problems [FEAT-89 AC-1]', () => {
    const directory = cleanWorld()
    for (const cliArguments of [['--problems', 'page'], ['--problems', '--all'], ['--problems', '--ready', '--json']]) {
      const result = run(directory, 'list', ...cliArguments)
      assert.equal(result.status, 1, `${cliArguments.join(' ')} : ${result.output}`)
      assert.match(result.stderr, /--problems/)
      assert.equal(result.stdout, '')
    }
  })
})

describe('atelier list --problems (text)', () => {
  it('dépôt sans incohérence : la sortie dit qu’aucune incohérence n’est trouvée, code 0 [FEAT-89 AC-2]', () => {
    const result = run(cleanWorld(), 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    assert.match(result.stdout, /aucune incohérence/i)
  })

  it('doublons seuls : ils sont écrits, les familles vides sont omises, code 0 [FEAT-89 AC-2]', () => {
    const result = run(duplicatesWorld(), 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    assert.doesNotMatch(result.stdout, /aucune incohérence/i)
    assert.match(result.stdout, /doublon/i)
    for (const shown of ['FEAT-3-x', 'FEAT-3-autre', 'FEAT-80', 'TEC-80', 'feat/FEAT-5-a', 'feat/FEAT-5-b']) {
      assert.ok(result.stdout.includes(shown), `${shown} absent de la sortie :\n${result.stdout}`)
    }
    assert.doesNotMatch(result.stdout, /arrêt|débrayage|plan d.EPIC/i)
  })
})

describe('the line of atelier list that points to --problems', () => {
  it('doublon dans l’arbre courant : list en texte écrit une seule ligne de renvoi sur la sortie d’erreur, sortie et code inchangés [FEAT-89 AC-7]', () => {
    const directory = cleanWorld()
    const before = run(directory, 'list')
    assert.equal(before.status, 0, before.output)
    assert.equal(before.stderr, '')
    duplicateDirectory(directory, 'FEAT-3')
    duplicateDirectory(directory, 'FIX-4')
    const after = run(directory, 'list')
    assert.equal(after.status, 0, after.output)
    assert.equal(after.stdout, before.stdout)
    const errors = lines(after.stderr)
    assert.equal(errors.length, 1, after.stderr)
    assert.match(errors[0], /doublon/i)
    assert.match(errors[0], POINTER)
    assert.doesNotMatch(after.stderr, FORMER_WARNING)
  })

  it('doublon de numéro : list en texte écrit aussi la ligne de renvoi [FEAT-89 AC-7]', () => {
    const directory = cleanWorld()
    writeWorkItem(directory, { id: 'TEC-3', status: 'draft' })
    const result = run(directory, 'list')
    assert.equal(result.status, 0, result.output)
    assert.equal(lines(result.stderr).length, 1, result.stderr)
    assert.match(result.stderr, POINTER)
  })

  it('list --json, --ready, --ready --json et --problems : ni l’ancien avertissement ni la ligne de renvoi [FEAT-89 AC-7]', () => {
    const directory = cleanWorld()
    duplicateDirectory(directory, 'FEAT-3')
    for (const cliArguments of [['--json'], ['--ready'], ['--ready', '--json'], ['--problems'], ['--problems', '--json']]) {
      const result = run(directory, 'list', ...cliArguments)
      assert.equal(result.status, 0, `${cliArguments.join(' ')} : ${result.output}`)
      assert.doesNotMatch(result.stderr, FORMER_WARNING, cliArguments.join(' '))
      assert.doesNotMatch(result.stderr, POINTER, cliArguments.join(' '))
    }
  })

  it('overview --json et overview --html avec un doublon : rien sur la sortie d’erreur [FEAT-89 AC-7]', () => {
    const directory = cleanWorld()
    duplicateDirectory(directory, 'FEAT-3')
    for (const cliArguments of [['--json'], ['--html']]) {
      const result = run(directory, 'overview', ...cliArguments)
      assert.equal(result.status, 0, `${cliArguments.join(' ')} : ${result.output}`)
      assert.equal(result.stderr, '', cliArguments.join(' '))
    }
  })
})
