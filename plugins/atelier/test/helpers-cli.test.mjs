import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { commands, main } from '../lib/cli.mjs'
import { atelierBinaryRun, refusedCommands, runInProcess } from './helpers-cli.mjs'
import { commit, git, makeRepository, temporaryDirectory, writeWorkItem } from './helpers.mjs'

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

// A fake `main`: records each call, then runs `body`.
function fakeMain(body = () => {}) {
  const calls = []
  const fake = (cliArguments) => {
    calls.push(cliArguments)
    return body(cliArguments)
  }
  return { fake, calls }
}

// What a call may leave behind.
function globalState() {
  return {
    exitCode: process.exitCode,
    cwd: process.cwd(),
    projectDir: process.env.CLAUDE_PROJECT_DIR,
    added: process.env.ATELIER_TEC83_ADDED,
    removedPresent: 'ATELIER_TEC83_REMOVED' in process.env,
    removed: process.env.ATELIER_TEC83_REMOVED,
    exit: process.exit,
    stdoutWrite: process.stdout.write,
    stderrWrite: process.stderr.write,
  }
}

// Runs `call` with ATELIER_TEC83_REMOVED set, then checks that nothing leaked.
function assertNoLeak(call) {
  process.env.ATELIER_TEC83_REMOVED = 'avant'
  try {
    const before = globalState()
    let outcome
    try {
      outcome = { value: call() }
    } catch (error) {
      outcome = { error }
    }
    const after = globalState()
    assert.ok(!after.exitCode, `process.exitCode resté à ${after.exitCode}`)
    assert.deepEqual({ ...after, exitCode: undefined }, { ...before, exitCode: undefined })
    return outcome
  } finally {
    delete process.env.ATELIER_TEC83_REMOVED
  }
}

const leakOptions = { env: { ATELIER_TEC83_ADDED: 'pendant', ATELIER_TEC83_REMOVED: undefined } }

describe('harness: no state leaks from one call to the next', () => {
  it('pose pendant l’appel le dossier courant, CLAUDE_PROJECT_DIR et les variables données [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    let seen = null
    const { fake } = fakeMain(() => {
      seen = globalState()
    })
    assertNoLeak(() => runInProcess(fake, directory, [], leakOptions))
    assert.equal(seen.cwd, directory)
    assert.equal(seen.projectDir, directory)
    assert.equal(seen.added, 'pendant')
    assert.equal(seen.removedPresent, false)
  })

  it('un appel qui fixe process.exitCode rend ce code, puis l’appel suivant rend 0 [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const { fake } = fakeMain(() => {
      console.log('problèmes')
      process.exitCode = 2
    })
    const { value } = assertNoLeak(() => runInProcess(fake, directory, ['check'], leakOptions))
    assert.deepEqual(value, { status: 2, output: 'problèmes\n', stdout: 'problèmes\n', stderr: '' })
    const next = assertNoLeak(() => runInProcess(fakeMain(() => console.log('ok')).fake, directory, ['check'], leakOptions))
    assert.equal(next.value.status, 0)
  })

  it('une sortie par process.exit depuis un catch rend son code et ne laisse rien derrière elle [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const { fake } = fakeMain(() => {
      try {
        throw new Error('lecture impossible')
      } catch (error) {
        console.error(`atelier : ${error.message}`)
        process.exit(3)
      }
    })
    const { value } = assertNoLeak(() => runInProcess(fake, directory, [], leakOptions))
    assert.deepEqual(value, { status: 3, output: 'atelier : lecture impossible\n', stdout: '', stderr: 'atelier : lecture impossible\n' })
  })

  it('après une sortie simulée, la capture est figée et le premier code est gardé [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const { fake } = fakeMain(() => {
      try {
        console.log('avant')
        process.exit(4)
      } catch {
        console.log('après la sortie')
        console.error('après la sortie')
        process.exit(1)
      }
    })
    const { value } = assertNoLeak(() => runInProcess(fake, directory, [], leakOptions))
    assert.deepEqual(value, { status: 4, output: 'avant\n', stdout: 'avant\n', stderr: '' })
  })

  it('une exception rend son message et le code 1 sans rien laisser derrière elle [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const { fake } = fakeMain(() => {
      console.log('début')
      process.exitCode = 2
      throw new Error('boum')
    })
    const { value } = assertNoLeak(() => runInProcess(fake, directory, [], leakOptions))
    assert.deepEqual(value, { status: 1, output: 'début\nboum\n', stdout: 'début\n', stderr: 'boum\n' })
  })

  it('échoue quand main rend la main après une sortie simulée, sans rien laisser derrière lui [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const { fake } = fakeMain(() => {
      try {
        process.exit(2)
      } catch {
        // swallowed: the binary would have stopped here
      }
      console.log('suite')
    })
    const { error } = assertNoLeak(() => runInProcess(fake, directory, [], leakOptions))
    assert.ok(error instanceof Error, 'le harnais doit échouer')
  })

  it('échoue quand main rend une promesse, sans rien laisser derrière lui [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const { fake } = fakeMain(async () => {
      console.log('plus tard')
    })
    const { error } = assertNoLeak(() => runInProcess(fake, directory, [], leakOptions))
    assert.ok(error instanceof Error, 'le harnais doit échouer')
  })

  it('refuse un appel réentrant [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const inner = fakeMain()
    let innerError = null
    const outer = fakeMain(() => {
      try {
        runInProcess(inner.fake, directory, [])
      } catch (error) {
        innerError = error
      }
    })
    assertNoLeak(() => runInProcess(outer.fake, directory, [], leakOptions))
    assert.ok(innerError instanceof Error, 'l’appel réentrant doit lever une erreur')
    assert.equal(inner.calls.length, 0)
  })
})

describe('harness: commands refused in the process', () => {
  it('refuse les commandes qui lisent l’entrée standard ou dont main rend une promesse, par une erreur qui les nomme, sans appeler main [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    for (const name of ['hook-guard', 'hook-gate', 'close-follow-up', 'open', 'overview']) {
      const { fake, calls } = fakeMain()
      const { error } = assertNoLeak(() => runInProcess(fake, directory, [name, 'x'], leakOptions))
      assert.ok(error instanceof Error, `${name} doit être refusée`)
      assert.match(error.message, new RegExp(name))
      assert.equal(calls.length, 0, `${name} : main ne doit pas être appelée`)
    }
  })

  it('la liste des refus est celle des commandes qui lisent l’entrée standard ou dont main rend une promesse [TEC-83 AC-2]', () => {
    // Functions of lib/cli that read the standard input, directly or through another one of them.
    const cliDirectory = fileURLToPath(new URL('../lib/cli/', import.meta.url))
    const bodies = new Map()
    for (const file of readdirSync(cliDirectory).filter((name) => name.endsWith('.mjs'))) {
      const source = readFileSync(join(cliDirectory, file), 'utf8')
      for (const chunk of source.split(/\n(?:export )?(?:async )?function /).slice(1)) {
        bodies.set(chunk.match(/^[\w$]+/)[0], chunk)
      }
    }
    const readers = new Set([...bodies].filter(([, body]) => /readFileSync\(0\b|process\.stdin/.test(body)).map(([name]) => name))
    for (let grown = true; grown; ) {
      grown = false
      for (const [name, body] of bodies) {
        if (!readers.has(name) && [...readers].some((reader) => body.includes(`${reader}(`))) {
          readers.add(name)
          grown = true
        }
      }
    }
    assert.ok(readers.size > 0, 'aucune lecture de l’entrée standard trouvée : la recherche est à revoir')
    const expected = Object.entries(commands)
      .filter(([, command]) => command.constructor.name === 'AsyncFunction' || readers.has(command.name))
      .map(([name]) => name)
    assert.deepEqual([...refusedCommands].sort(), expected.sort())
  })
})

import { rmSync } from 'node:fs'

describe('harness: restores everything, whatever happens', () => {
  it('relâche le verrou quand le dossier courant a disparu avant l’appel [TEC-83 AC-2]', { skip: process.platform === 'win32' && 'Windows refuse de supprimer le dossier courant' }, () => {
    const start = process.cwd()
    const gone = temporaryDirectory('atelier-tec83-')
    const directory = temporaryDirectory('atelier-tec83-')
    process.chdir(gone)
    rmSync(gone, { recursive: true, force: true })
    try {
      runInProcess(fakeMain().fake, directory, [])
    } catch {
      // the missing working directory may or may not make this call fail: only the next call matters
    } finally {
      process.chdir(start)
    }
    const { value } = assertNoLeak(() => runInProcess(fakeMain(() => console.log('ok')).fake, directory, [], leakOptions))
    assert.equal(value.status, 0)
  })

  it('un dossier absent fait échouer l’appel sans rien laisser derrière lui, et l’appel suivant réussit [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const { fake, calls } = fakeMain()
    const { error } = assertNoLeak(() => runInProcess(fake, join(directory, 'absent'), [], leakOptions))
    assert.ok(error instanceof Error, 'un dossier absent doit faire échouer l’appel')
    assert.equal(calls.length, 0)
    const { value } = assertNoLeak(() => runInProcess(fakeMain(() => console.log('ok')).fake, directory, [], leakOptions))
    assert.equal(value.status, 0)
  })

  it('une variable impossible à poser après une autre fait échouer l’appel sans rien laisser derrière lui [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const { fake, calls } = fakeMain()
    const options = { env: { ...leakOptions.env, ATELIER_TEC83_BAD: Symbol('pas une chaîne') } }
    const { error } = assertNoLeak(() => runInProcess(fake, directory, [], options))
    assert.ok(error instanceof Error, 'une variable impossible à poser doit faire échouer l’appel')
    assert.equal(calls.length, 0)
    assert.ok(!('ATELIER_TEC83_BAD' in process.env))
  })
})

describe('harness: exit codes and writes as in the binary', () => {
  it('process.exit sans code rend process.exitCode, process.exit(0) rend 0 [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const withoutCode = assertNoLeak(() => runInProcess(fakeMain(() => { process.exitCode = 2; process.exit() }).fake, directory, [], leakOptions))
    assert.equal(withoutCode.value.status, 2)
    const zero = assertNoLeak(() => runInProcess(fakeMain(() => { process.exitCode = 2; process.exit(0) }).fake, directory, [], leakOptions))
    assert.equal(zero.value.status, 0)
  })

  it('un code de sortie qui n’est pas un entier de 0 à 255 fait échouer le harnais par une erreur qui le nomme [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const bodies = [() => process.exit('2'), () => process.exit(256), () => process.exit(-1), () => { process.exitCode = 256 }]
    for (const body of bodies) {
      const { error } = assertNoLeak(() => runInProcess(fakeMain(body).fake, directory, [], leakOptions))
      assert.ok(error instanceof Error, `${body} : le harnais doit échouer`)
      assert.match(error.message, /runInProcess/)
    }
  })

  it('capture les Buffer, les Uint8Array et l’écriture avec un rappel [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    let calledBack = false
    const { fake } = fakeMain(() => {
      process.stdout.write(Buffer.from('été\n'))
      process.stdout.write(new Uint8Array([0x6f, 0x6b, 0x0a]))
      process.stderr.write('rappel\n', () => {
        calledBack = true
      })
    })
    const { value } = assertNoLeak(() => runInProcess(fake, directory, [], leakOptions))
    assert.deepEqual(value, { status: 0, output: 'été\nok\nrappel\n', stdout: 'été\nok\n', stderr: 'rappel\n' })
    assert.ok(calledBack, 'le rappel de l’écriture doit être appelé')
  })

  it('les échecs du harnais (promesse, retour après une sortie simulée) se nomment [TEC-83 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec83-')
    const bodies = [
      async () => {},
      () => {
        try {
          process.exit(2)
        } catch {
          // swallowed
        }
      },
    ]
    for (const body of bodies) {
      const { error } = assertNoLeak(() => runInProcess(fakeMain(body).fake, directory, [], leakOptions))
      assert.match(error?.message ?? '', /runInProcess/)
    }
  })
})
