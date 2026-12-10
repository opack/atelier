import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { main } from '../lib/cli.mjs'
import { atelierBinaryRun, runInProcess } from './helpers-cli.mjs'
import { commit, git, makeRepository, writeWorkItem } from './helpers.mjs'
import { temporaryDirectory } from './helpers.mjs'

// A run whose directory is replaced by <dossier>, so that two runs in two directories compare equal.
function withoutDirectory(result, directory) {
  const strip = (text) => text.replaceAll(directory, '<dossier>')
  return { ...result, output: strip(result.output), stdout: strip(result.stdout), stderr: strip(result.stderr) }
}

// Same command, same starting state: once in the process, once by the binary. Each run gets its own
// directory from `makeDirectory`, since a command may change what the next one would read.
function bothWays(makeDirectory, cliArguments, options = {}) {
  const [first, second] = [makeDirectory(), makeDirectory()]
  return {
    inProcess: withoutDirectory(runInProcess(main, first, cliArguments, options), first),
    binary: withoutDirectory(atelierBinaryRun(second, cliArguments, options), second),
  }
}

function assertSameRun({ inProcess, binary }) {
  assert.deepEqual(inProcess, binary)
  assert.equal(binary.output, `${binary.stdout}${binary.stderr}`, 'output = stdout puis stderr')
}

// A repository on branch `dev` holding FEAT-1, committed.
function repositoryWithWorkItem(editSpec = (text) => text) {
  const directory = makeRepository('main')
  git(directory, 'switch', '-q', '-c', 'dev')
  const specPath = writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: 'autre' } })
  writeFileSync(specPath, editSpec(readFileSync(specPath, 'utf8')))
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): FEAT-1')
  return directory
}

describe('harness: in the process like the binary', () => {
  it('une commande qui réussit rend la même sortie et le code 0 [TEC-83 AC-1]', () => {
    const runs = bothWays(() => makeRepository('main'), ['template', 'spec-feat'])
    assertSameRun(runs)
    assert.equal(runs.binary.status, 0)
    assert.match(runs.binary.stdout, /^---\n/)
    assert.equal(runs.binary.stderr, '')
  })

  it('une commande qui sort par process.exit rend son message et son code [TEC-83 AC-1]', () => {
    const runs = bothWays(() => makeRepository('main'), ['template', 'inconnu'])
    assertSameRun(runs)
    assert.equal(runs.binary.status, 1)
    assert.match(runs.binary.stderr, /Template inconnu : inconnu/)
    assert.equal(runs.binary.stdout, '')
  })

  it('une commande inconnue rend l’usage et le code 1 [TEC-83 AC-1]', () => {
    const runs = bothWays(() => makeRepository('main'), ['inexistante'])
    assertSameRun(runs)
    assert.equal(runs.binary.status, 1)
    assert.match(runs.binary.stderr, /^Usage : atelier </)
  })

  it('une commande qui échoue par process.exitCode rend sa sortie et ce code [TEC-83 AC-1]', () => {
    const makeDirectory = () => {
      const directory = makeRepository('main')
      writeFileSync(join(directory, 'incomplete.md'), '---\nid: FEAT-1\ntype: FEAT\nstatus: draft\n---\n\n# FEAT-1\n')
      return directory
    }
    const runs = bothWays(makeDirectory, ['check-spec', 'incomplete.md'])
    assertSameRun(runs)
    assert.equal(runs.binary.status, 2)
    assert.match(runs.binary.stdout, /^- /m)
  })

  it('une exception rend son message sur la sortie d’erreur et le code 1, comme le lanceur [TEC-83 AC-1]', () => {
    const runs = bothWays(() => makeRepository('main'), ['check-spec', 'absente.md'])
    assertSameRun(runs)
    assert.equal(runs.binary.status, 1)
    assert.match(runs.binary.stderr, /ENOENT/)
    assert.equal(runs.binary.stdout, '')
  })

  it('une commande qui écrit sur la sortie d’erreur avant la sortie standard rend stdout puis stderr [TEC-83 AC-1]', () => {
    const makeDirectory = () => {
      const directory = repositoryWithWorkItem()
      mkdirSync(join(directory, '.atelier'), { recursive: true })
      writeFileSync(join(directory, '.atelier', 'pointer.json'), '{illisible')
      return directory
    }
    const runs = bothWays(makeDirectory, ['use', 'FEAT-1'])
    assertSameRun(runs)
    assert.equal(runs.binary.status, 0)
    assert.match(runs.binary.stderr, /illisible/)
    assert.match(runs.binary.stdout, /FEAT-1 est le chantier actif de la branche dev/)
  })

  it('une sortie rattrapée par un catch qui sort à nouveau garde le premier message et le premier code [TEC-83 AC-1]', () => {
    // lib/cli/pointer-use.mjs: the `fail` of a header problem is inside a try whose catch fails again.
    const makeDirectory = () => repositoryWithWorkItem((text) => text.replace('branch: autre\n', 'branch: autre\nbranch: encore\n'))
    const runs = bothWays(makeDirectory, ['use', 'FEAT-1'])
    assertSameRun(runs)
    assert.equal(runs.binary.status, 1)
    assert.match(runs.binary.stderr, /ne se relirait pas/)
    assert.doesNotMatch(runs.binary.stderr, /écriture impossible/)
  })
})

describe('harness: the binary applies env like the process', () => {
  it('une variable ajoutée et une variable retirée par undefined changent la sortie de la même façon [TEC-83 AC-1]', () => {
    // Added: CLAUDE_CONFIG_DIR names a broken registry, read for a repository with a remote and without atelier.
    const configDirectory = temporaryDirectory('atelier-tec83-config-')
    mkdirSync(join(configDirectory, 'atelier'))
    writeFileSync(join(configDirectory, 'atelier', 'companions.json'), '{illisible')
    const withRemote = () => {
      const directory = temporaryDirectory('atelier-tec83-remote-')
      git(directory, 'init', '-q', '-b', 'main')
      git(directory, 'remote', 'add', 'origin', 'https://example.com/equipe/projet.git')
      return directory
    }
    const added = bothWays(withRemote, ['list'], { env: { CLAUDE_CONFIG_DIR: configDirectory } })
    assertSameRun(added)
    assert.equal(added.binary.status, 1)
    assert.ok(added.binary.stderr.includes(join(configDirectory, 'atelier', 'companions.json')), added.binary.stderr)

    // Removed: run from a subfolder, the project is the repository git finds, not CLAUDE_PROJECT_DIR (the subfolder).
    const subfolder = () => {
      const directory = makeRepository('main')
      writeWorkItem(directory, { id: 'FEAT-1' })
      git(directory, 'add', '-A')
      commit(directory, 'docs(work-items): FEAT-1')
      mkdirSync(join(directory, 'src'))
      return join(directory, 'src')
    }
    const removed = bothWays(subfolder, ['list'], { env: { CLAUDE_PROJECT_DIR: undefined } })
    assertSameRun(removed)
    assert.equal(removed.binary.status, 0, removed.binary.output)
    assert.match(removed.binary.stdout, /FEAT-1/)
    const kept = bothWays(subfolder, ['list'])
    assertSameRun(kept)
    assert.notEqual(kept.binary.status, 0, 'avec CLAUDE_PROJECT_DIR, le sous-dossier n’est pas un projet')
  })
})
