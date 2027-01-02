import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { FIXED_NAMES } from '../lib/common.mjs'
import { setNumberRegistryBeforePush, setNumberRegistryTimeLimits } from '../lib/cli/registry.mjs'
import { NUMBER_REGISTRY_BUDGET_MS, numberRegistryCallLimit, readNumberRegistryPending } from '../lib/registry.mjs'
import { commitFiles, git, makeRepository, runCli, specText, temporaryDirectory } from './helpers.mjs'
import {
  pendingLines, pendingNumbersPath, REGISTRY, REGISTRY_COUNTERS, refsOf, registrySubjects, registryWorld, setRegistry,
  traceFile, tracedCommands, trackRegistry, writePendingNumbers,
} from './helpers-registry.mjs'

// Numbers given without a reservation (ADR 0055): noted as pending in the clone, above the tracking ref `atelier`
// or the current sources and above the numbers already pending; and `next-id`, which reads them without the network.
// Reserving online: registry-reserve.test.mjs.

// A clone whose tracking ref `atelier` is a registry at 130, and whose remote is a repository that does not exist.
function offlineClone() {
  const { bare, clone } = registryWorld()
  setRegistry(bare, REGISTRY_COUNTERS)
  trackRegistry(clone)
  git(clone, 'remote', 'set-url', 'origin', join(temporaryDirectory('atelier-registry-absent-'), 'absent.git'))
  return clone
}

// A server that accepts connections and never answers.
async function silentServer() {
  const sockets = []
  const server = createServer((socket) => sockets.push(socket))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const close = () => {
    for (const socket of sockets) socket.destroy()
    server.close()
  }
  return { port: server.address().port, close }
}

// Moves the branch `atelier` of `bare` one work item number further, as another clone reserving would.
function advanceRegistry(bare, title) {
  const tip = git(bare, 'rev-parse', REGISTRY).trim()
  const next = Number(git(bare, 'show', `${tip}:last-work-item-id`)) + 1
  setRegistry(bare, { ...REGISTRY_COUNTERS, 'last-work-item-id': `${next}\n` }, { parent: tip, subject: `reserve FEAT-${next} · ${title}` })
}

function addWorkItem(directory, id) {
  commitFiles(directory, { [`docs/work-items/${id}-x/spec.md`]: specText({ id }) }, `docs(work-items): [${id}] spec`)
}

// No proxy between git and the silent server: git must reach it, and wait for its answer.
const WITHOUT_PROXY = Object.fromEntries(
  ['http_proxy', 'HTTP_PROXY', 'https_proxy', 'HTTPS_PROXY', 'all_proxy', 'ALL_PROXY'].map((name) => [name, undefined]))

// What a number given without a reservation says, whatever its wording: it is not reserved.
const NOT_RESERVED = /pas réservé/

describe('strict reading of the file of the pending numbers', () => {
  it('lit une ligne <ID>\\t<titre> par numéro, chantier ou ADR, coupée à la première tabulation, et un fichier vide [FEAT-125 AC-5]', () => {
    const text = 'FEAT-131\tAvant\tAprès\nADR 0056\tUn ADR\nFIX-132\tAutre\n'
    assert.deepEqual(readNumberRegistryPending(text), {
      entries: [{ id: 'FEAT-131', title: 'Avant\tAprès' }, { id: 'ADR 0056', title: 'Un ADR' }, { id: 'FIX-132', title: 'Autre' }],
      problem: null,
    })
    assert.deepEqual(readNumberRegistryPending(''), { entries: [], problem: null })
  })

  it('refuse un fichier dont une ligne n’a pas la forme <ID>\\t<titre>, en nommant la ligne fautive [FEAT-125 AC-26]', () => {
    const faulty = ['FEAT-131 Titre sans tabulation', 'FEAT-131\t', 'FEAT-131\t   ', 'BUG-131\tType inconnu', 'FEAT-x\tPas un numéro', 'ADR 56\tADR sur deux chiffres']
    for (const line of faulty) {
      const result = readNumberRegistryPending(`FEAT-130\tBon\n${line}\n`)
      assert.equal(result.entries, null, JSON.stringify(line))
      assert.ok(result.problem?.includes(line) || /ligne 2\b/.test(result.problem ?? ''), `${JSON.stringify(line)} : ${result.problem}`)
    }
  })
})

describe('a number given without a reservation', () => {
  it('après cinq refus, s’arrête, dit pourquoi, rend avec le code 3 le numéro qui suit le dernier candidat refusé et le note en attente [FEAT-125 AC-4]', () => {
    const { bare, clone } = registryWorld()
    setRegistry(bare, REGISTRY_COUNTERS)
    let calls = 0
    setNumberRegistryBeforePush(() => {
      calls += 1
      advanceRegistry(bare, 'Autre')
    })
    let run
    try {
      run = runCli(clone, ['reserve', 'FEAT', 'Titre'])
    } finally {
      setNumberRegistryBeforePush(null)
    }

    assert.equal(calls, 5, 'cinq tentatives, pas une de plus')
    assert.equal(run.status, 3, run.output)
    // The fifth candidate refused is FEAT-135: a last fetch reads the counter at 135.
    assert.equal(run.stdout.trim(), 'FEAT-136')
    assert.match(run.stderr, NOT_RESERVED)
    assert.match(run.stderr, /refus/i, `la raison est dite : ${run.stderr}`)
    assert.deepEqual(registrySubjects(bare), [135, 134, 133, 132, 131].map((number) => `reserve FEAT-${number} · Autre`).concat('registre'))
    assert.deepEqual(pendingLines(clone), ['FEAT-136\tTitre'])
  })

  it('après cinq refus sur un registre qui avance de deux numéros à chaque tentative, rend avec le code 3 le numéro qui suit le compteur relu, au-delà du dernier candidat refusé, et le note en attente [FEAT-125 AC-4]', () => {
    const { bare, clone } = registryWorld()
    setRegistry(bare, REGISTRY_COUNTERS)
    let calls = 0
    setNumberRegistryBeforePush(() => {
      calls += 1
      advanceRegistry(bare, 'Autre')
      advanceRegistry(bare, 'Autre')
    })
    let run
    try {
      run = runCli(clone, ['reserve', 'FEAT', 'Titre'])
    } finally {
      setNumberRegistryBeforePush(null)
    }

    assert.equal(calls, 5, 'cinq tentatives, pas une de plus')
    assert.equal(run.status, 3, run.output)
    // Candidates 131, 133, 135, 137 then 139 refused; the registry ends at 140, which only a last fetch can see.
    assert.equal(run.stdout.trim(), 'FEAT-141')
    assert.match(run.stderr, NOT_RESERVED)
    assert.equal(registrySubjects(bare)[0], 'reserve FEAT-140 · Autre')
    assert.deepEqual(pendingLines(clone), ['FEAT-141\tTitre'])
  })

  it('un remote qui ne répond pas : chaque appel rend la main dans la durée de la réservation avec le code 3, au-dessus de la ref de suivi puis du numéro en attente, chacun noté avec son titre [FEAT-125 AC-5]', async () => {
    const { bare, clone } = registryWorld()
    setRegistry(bare, REGISTRY_COUNTERS)
    trackRegistry(clone)
    const server = await silentServer()
    const runs = []
    let refs
    try {
      git(clone, 'remote', 'set-url', 'origin', `http://127.0.0.1:${server.port}/depot.git`)
      refs = refsOf(clone)
      // A whole reservation shorter than one call: only the budget can give the hand back in time.
      setNumberRegistryTimeLimits({ perCall: 4000, budget: 1500 })
      for (const title of ['Titre A', 'Titre B']) {
        const started = Date.now()
        const run = runCli(clone, ['reserve', 'FEAT', title], WITHOUT_PROXY)
        runs.push({ run, elapsed: Date.now() - started })
      }
    } finally {
      server.close()
      setNumberRegistryTimeLimits(null)
    }

    for (const { run, elapsed } of runs) {
      assert.equal(run.status, 3, run.output)
      // Waited for the remote until the budget cut it off, and no longer.
      assert.ok(elapsed >= 1000 && elapsed < 4000, `${elapsed} ms`)
      assert.match(run.stderr, NOT_RESERVED)
    }
    assert.deepEqual(runs.map(({ run }) => run.stdout.trim()), ['FEAT-131', 'FEAT-132'])
    assert.equal(refsOf(clone), refs, 'la ref de suivi n’a pas bougé')
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tTitre A', 'FEAT-132\tTitre B'])
  })

  it('borne la réservation entière à 30 secondes, chaque appel au remote à ce qu’il en reste [FEAT-125 AC-5]', () => {
    assert.equal(NUMBER_REGISTRY_BUDGET_MS, 30000)
    assert.equal(numberRegistryCallLimit({ startedAt: 0, now: 1000, perCall: 8000 }), 8000)
    assert.equal(numberRegistryCallLimit({ startedAt: 0, now: 25000, perCall: 8000 }), 5000)
    assert.equal(numberRegistryCallLimit({ startedAt: 0, now: 30000, perCall: 8000 }), 0)
  })

  it('note un titre qui contient une tabulation et le relit entier au numéro suivant [FEAT-125 AC-5]', () => {
    const clone = offlineClone()

    const first = runCli(clone, ['reserve', 'FEAT', 'Avant\tAprès'])
    const second = runCli(clone, ['reserve', 'FEAT', 'Suite'])

    assert.deepEqual([first, second].map((run) => [run.status, run.stdout.trim()]), [[3, 'FEAT-131'], [3, 'FEAT-132']], `${first.output}\n${second.output}`)
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tAvant\tAprès', 'FEAT-132\tSuite'])
  })

  it('hors ligne, rend le numéro qui suit la ref de suivi lisible, même sous un chantier des sources plus haut [FEAT-125 AC-5]', () => {
    const clone = offlineClone()
    addWorkItem(clone, 'FEAT-150')

    const run = runCli(clone, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 3, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-131')
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tTitre'])
  })

  it('un fichier des numéros en attente illisible, hors ligne : rend un numéro non réservé, dit qu’il n’a pas pu être noté, nomme le fichier et l’élément fautif, et laisse le fichier inchangé [FEAT-125 AC-26]', () => {
    const clone = offlineClone()
    const text = 'FEAT-140\tNoté\nn’importe quoi\n'
    writePendingNumbers(clone, text)

    const run = runCli(clone, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 3, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-131', 'le fichier illisible est lu comme vide')
    assert.match(run.stderr, NOT_RESERVED)
    assert.ok(run.stderr.includes(FIXED_NAMES.pendingNumbers), run.output)
    assert.ok(run.stderr.includes('n’importe quoi') || /ligne 2\b/.test(run.stderr), `l’élément fautif est nommé : ${run.output}`)
    assert.match(run.stderr, /(?<!\p{L})(?:pas|ni|non)\s+(?:pu\s+)?(?:(?:être|été|le)\s+)?not(?:é|er)/u, `il n’a pas pu être noté : ${run.output}`)
    assert.equal(readFileSync(pendingNumbersPath(clone), 'utf8'), text)
  })

  it('un fichier des numéros en attente qui ne peut être réécrit, hors ligne : rend le numéro avec le code 3, dit qu’il n’a pas pu être noté, et laisse le fichier inchangé [FEAT-125 AC-26]', () => {
    const clone = offlineClone()
    const text = 'FEAT-140\tNoté\n'
    writePendingNumbers(clone, text)
    // A directory where the temporary file of this process would be written: neither writing nor removing it works.
    mkdirSync(`${pendingNumbersPath(clone)}.${process.pid}.tmp`)

    const run = runCli(clone, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 3, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-141')
    assert.match(run.stderr, NOT_RESERVED)
    assert.match(run.stderr, /(?<!\p{L})(?:pas|ni|non)\s+(?:pu\s+)?(?:(?:être|été|le)\s+)?not(?:é|er)/u, `il n’a pas pu être noté : ${run.output}`)
    assert.equal(readFileSync(pendingNumbersPath(clone), 'utf8'), text)
  })

  it('plusieurs remotes sans origin ni suivi : rend avec le code 3 le numéro qui suit les sources, nomme les remotes, le note en attente, sans accès au réseau [FEAT-125 AC-10]', () => {
    // Two remotes that both hold a registry: choosing one of them would reserve there.
    const { bare } = registryWorld()
    setRegistry(bare, REGISTRY_COUNTERS)
    const { bare: other } = registryWorld()
    setRegistry(other, REGISTRY_COUNTERS)
    const directory = makeRepository('main')
    addWorkItem(directory, 'FEAT-5')
    git(directory, 'remote', 'add', 'upstream', bare)
    git(directory, 'remote', 'add', 'fork', other)
    const trace = traceFile()

    const run = runCli(directory, ['reserve', 'FEAT', 'Titre'], { GIT_TRACE: trace })

    assert.equal(run.status, 3, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-6')
    assert.match(run.stderr, NOT_RESERVED)
    assert.ok(run.stderr.includes('upstream') && run.stderr.includes('fork'), `les remotes sont nommés : ${run.stderr}`)
    assert.deepEqual(pendingLines(directory), ['FEAT-6\tTitre'])
    assert.deepEqual(['fetch', 'push', 'ls-remote'].flatMap((command) => tracedCommands(trace, command)), [], 'aucun accès au remote')
    assert.deepEqual([registrySubjects(bare), registrySubjects(other)], [['registre'], ['registre']])
  })
})

describe('reserve without any remote', () => {
  it('rend le numéro qui suit les sources avec le code 0, sans message ni fichier des numéros en attente ; --json porte reserved à false et la raison no-remote [FEAT-125 AC-10]', () => {
    const directory = makeRepository('main')
    addWorkItem(directory, 'FEAT-5')

    const run = runCli(directory, ['reserve', 'FEAT', 'Titre'])
    const json = runCli(directory, ['reserve', '--json', 'FEAT', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-6')
    assert.equal(run.stderr, '')
    assert.equal(json.status, 0, json.output)
    assert.equal(json.stderr, '')
    const outcome = JSON.parse(json.stdout)
    assert.equal(outcome.reserved, false)
    assert.equal(outcome.reason, 'no-remote')
    assert.ok(Object.values(outcome).includes('FEAT-6'), json.stdout)
    assert.equal(existsSync(pendingNumbersPath(directory)), false)
  })

  it('rend avec le code 0 le numéro qui suit les numéros en attente quand ils dépassent les sources, sans message, sans rien noter [FEAT-125 AC-10]', () => {
    const directory = makeRepository('main')
    addWorkItem(directory, 'FEAT-5')
    const text = 'FEAT-9\tHors ligne\n'
    writePendingNumbers(directory, text)

    const run = runCli(directory, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-10')
    assert.equal(run.stderr, '')
    assert.equal(readFileSync(pendingNumbersPath(directory), 'utf8'), text)
  })

  it('rend avec le code 0 le numéro qui suit les sources quand les numéros en attente sont plus bas, sans message, sans rien noter [FEAT-125 AC-10]', () => {
    const directory = makeRepository('main')
    addWorkItem(directory, 'FEAT-5')
    const text = 'FEAT-3\tHors ligne\n'
    writePendingNumbers(directory, text)

    const run = runCli(directory, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-6')
    assert.equal(run.stderr, '')
    assert.equal(readFileSync(pendingNumbersPath(directory), 'utf8'), text)
  })

  it('compte les numéros de chantier en attente de tout type, sans compter les ADR en attente [FEAT-125 AC-10]', () => {
    const runs = ['FIX-9\tAutre type\n', 'ADR 0300\tUn ADR\n'].map((text) => {
      const directory = makeRepository('main')
      addWorkItem(directory, 'FEAT-5')
      writePendingNumbers(directory, text)
      const run = runCli(directory, ['reserve', 'FEAT', 'Titre'])
      assert.equal(readFileSync(pendingNumbersPath(directory), 'utf8'), text)
      return run
    })

    assert.deepEqual(runs.map((run) => [run.status, run.stdout.trim(), run.stderr]), [[0, 'FEAT-10', ''], [0, 'FEAT-6', '']],
      runs.map((run) => run.output).join('\n'))
  })

  it('un fichier des numéros en attente illisible : rend avec le code 0 le numéro qui suit les sources, avertit en nommant le fichier, et le laisse inchangé [FEAT-125 AC-10]', () => {
    const directory = makeRepository('main')
    addWorkItem(directory, 'FEAT-5')
    const text = 'FEAT-9\tHors ligne\nn’importe quoi\n'
    writePendingNumbers(directory, text)

    const run = runCli(directory, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-6', 'le fichier illisible est lu comme vide')
    assert.ok(run.stderr.includes(FIXED_NAMES.pendingNumbers), `le fichier est nommé : ${run.output}`)
    assert.ok(run.stderr.includes('n’importe quoi') || /ligne 2\b/.test(run.stderr), `l’élément fautif est nommé : ${run.output}`)
    assert.doesNotMatch(run.stderr, NOT_RESERVED)
    assert.doesNotMatch(run.stderr, /(?<!\p{L})(?:pas|ni|non)\s+(?:pu\s+)?(?:(?:être|été|le)\s+)?not(?:é|er)/u, `rien n’est à noter sans remote : ${run.output}`)
    assert.equal(readFileSync(pendingNumbersPath(directory), 'utf8'), text)
  })
})

describe('next-id with the number registry', () => {
  it('rend le numéro qui suit la ref de suivi atelier, même sous un chantier des sources plus haut, sans accès au réseau, sans rien commiter ni pousser [FEAT-125 AC-10]', () => {
    const { bare, clone } = registryWorld()
    setRegistry(bare, REGISTRY_COUNTERS)
    trackRegistry(clone)
    // A work item of the sources above the counter: once the registry exists, it is the only source.
    addWorkItem(clone, 'FEAT-150')
    const refs = { bare: refsOf(bare), clone: refsOf(clone) }
    const trace = traceFile()

    const run = runCli(clone, ['next-id', 'FEAT'], { GIT_TRACE: trace })

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-131')
    assert.deepEqual(['fetch', 'push', 'ls-remote'].flatMap((command) => tracedCommands(trace, command)), [], 'aucun accès au remote')
    assert.deepEqual({ bare: refsOf(bare), clone: refsOf(clone) }, refs, 'rien n’est commité ni poussé')
  })

  it('rend le numéro qui suit les numéros de chantier en attente, de tout type, sans compter les ADR en attente [FEAT-125 AC-10]', () => {
    const { bare, clone } = registryWorld()
    setRegistry(bare, REGISTRY_COUNTERS)
    trackRegistry(clone)
    writePendingNumbers(clone, 'FIX-131\tAutre\nADR 0300\tUn ADR\n')

    const run = runCli(clone, ['next-id', 'FEAT'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-132')
  })

  it('sans ref de suivi, rend le numéro qui suit les sources actuelles, et celui qui suit les numéros en attente quand ils les dépassent [FEAT-125 AC-10]', () => {
    const { clone } = registryWorld()
    addWorkItem(clone, 'FEAT-5')
    assert.equal(runCli(clone, ['next-id', 'FEAT']).stdout.trim(), 'FEAT-6')
    writePendingNumbers(clone, 'FEAT-9\tHors ligne\n')

    const run = runCli(clone, ['next-id', 'FEAT'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-10')
  })
})
