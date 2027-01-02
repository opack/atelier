import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { setNumberRegistryBeforePush } from '../lib/cli/registry.mjs'
import { atelierBinaryRun } from './helpers-cli.mjs'
import { commitFiles, git, runCli, specText, temporaryDirectory } from './helpers.mjs'
import {
  cloneOf, pendingLines, REGISTRY, refsOf, registryWorld, setRegistry, traceFile, tracedCommands, withRefusingRemote,
  writePendingNumbers,
} from './helpers-registry.mjs'

// The bootstrap of the number registry (ADR 0055): when the remote has no branch `atelier`, the first push on the
// registry fetches every branch of the remote, creates the branch by a commit without parent whose counters are the
// highest numbers of the sources (pending identifiers left aside), reserves the pending numbers above them, then
// what was asked, and says that the branch was created. Reserving on an existing registry: registry-reserve.test.mjs.

// A bare repository whose default branch main shows FEAT-120 and ADR 0053, and whose branch `topic` alone holds the
// folder of FEAT-130 and ADR 0054, without any identifier in its name or in its commit subject.
function bootstrapWorld() {
  const { bare, clone: source } = registryWorld()
  commitFiles(source, { 'docs/work-items/FEAT-120-local/spec.md': specText({ id: 'FEAT-120' }), 'docs/adr/0053-avant.md': '# ADR 0053\n' }, 'chore: main')
  git(source, 'push', '-q', 'origin', 'main')
  git(source, 'checkout', '-q', '-b', 'topic')
  commitFiles(source, { 'docs/work-items/FEAT-130-distant/spec.md': specText({ id: 'FEAT-130' }), 'docs/adr/0054-distant.md': '# ADR 0054\n' }, 'chore: topic')
  git(source, 'push', '-q', 'origin', 'topic')
  return bare
}

// A clone that fetches only the default branch, as a partial clone would.
function defaultBranchOnlyClone(bare) {
  const directory = temporaryDirectory('atelier-registry-clone-')
  git(directory, 'clone', '-q', '--single-branch', '--branch', 'main', bare, '.')
  return directory
}

// The commits of the branch `atelier` of `bare`, the most recent first: their parents, subject and files
// (name → content).
function registryCommits(bare) {
  return git(bare, 'rev-list', '--parents', REGISTRY).trim().split('\n').map((line) => {
    const [commit, ...parents] = line.split(' ')
    const names = git(bare, 'ls-tree', '--name-only', commit).trim().split('\n')
    return {
      commit,
      parents,
      subject: git(bare, 'log', '-1', '--format=%s', commit).trim(),
      files: Object.fromEntries(names.map((name) => [name, git(bare, 'show', `${commit}:${name}`)])),
    }
  })
}

function counters(workItem, adr) {
  return { 'last-adr-id': `${adr}\n`, 'last-work-item-id': `${workItem}\n` }
}

// Whether a line of `stderr` says that the branch `atelier` was created, whatever its wording.
function announcesCreation(stderr) {
  return stderr.split('\n').some((line) => /cré/i.test(line) && line.includes('atelier'))
}

const COLLISION = /collision/i
const BELOW_COUNTER = /sous le compteur sans réservation/

// Push arguments that would force the push or delete a branch.
function forcingOrDeleting(pushArguments) {
  return pushArguments.filter((argument) => /^(-f|--force.*|--delete|-d|--mirror)$/.test(argument) || /^[+:]/.test(argument))
}

describe('bootstrap of the number registry', () => {
  let bare
  before(() => {
    bare = bootstrapWorld()
  })

  // Each test starts without any branch `atelier` on the remote, and with a clone of its own.
  function withoutRegistry() {
    git(bare, 'update-ref', '-d', REGISTRY)
  }

  it('sans branche atelier sur le remote, un clone qui ne voit que la branche par défaut réserve : la branche est créée par un commit sans parent qui pose les compteurs au plus grand numéro de toutes les branches (130, 54), suivi de la réservation, annoncée [FEAT-125 AC-1]', () => {
    withoutRegistry()
    const clone = defaultBranchOnlyClone(bare)
    assert.doesNotMatch(refsOf(clone), /topic/, 'précondition : la branche topic n’est pas récupérée')

    const run = runCli(clone, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-131')
    const commits = registryCommits(bare)
    assert.equal(commits.length, 2, JSON.stringify(commits.map(({ subject }) => subject)))
    const [reservation, root] = commits
    assert.deepEqual(root.parents, [], 'le premier commit n’a pas de parent')
    assert.deepEqual(root.files, counters(130, 54))
    assert.deepEqual(reservation.parents, [root.commit])
    assert.equal(reservation.subject, 'reserve FEAT-131 · Titre')
    assert.deepEqual(reservation.files, counters(131, 54))
    assert.ok(announcesCreation(run.stderr), `la création de la branche est annoncée : ${run.output}`)
  })

  it('sans branche atelier sur le remote, --sync avec FEAT-131 en attente crée la branche de la même façon, rattrape FEAT-131 et annonce la création [FEAT-125 AC-1]', () => {
    withoutRegistry()
    const clone = defaultBranchOnlyClone(bare)
    writePendingNumbers(clone, 'FEAT-131\tHors ligne\n')

    const run = runCli(clone, ['reserve', '--sync'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout, '', 'aucune réservation demandée')
    const commits = registryCommits(bare)
    assert.equal(commits.length, 2, JSON.stringify(commits.map(({ subject }) => subject)))
    const [caughtUp, root] = commits
    assert.deepEqual(root.parents, [])
    assert.deepEqual(root.files, counters(130, 54))
    assert.deepEqual(caughtUp.parents, [root.commit])
    assert.equal(caughtUp.subject, 'reserve FEAT-131 · Hors ligne')
    assert.deepEqual(caughtUp.files, counters(131, 54))
    assert.ok(run.stderr.includes('FEAT-131'), `le numéro rattrapé est cité : ${run.output}`)
    assert.ok(announcesCreation(run.stderr), `la création de la branche est annoncée : ${run.output}`)
    assert.deepEqual(pendingLines(clone), [])
  })

  it('--json d’un amorçage, réservation puis --sync : le contrat de reserve, champ par champ, et la création annoncée sur la sortie d’erreur [FEAT-125 AC-1]', () => {
    withoutRegistry()
    const reserving = runCli(defaultBranchOnlyClone(bare), ['reserve', '--json', 'FEAT', 'Titre'])
    withoutRegistry()
    const syncing = defaultBranchOnlyClone(bare)
    writePendingNumbers(syncing, 'FEAT-131\tHors ligne\n')
    const synced = runCli(syncing, ['reserve', '--json', '--sync'])

    assert.equal(reserving.status, 0, reserving.output)
    const reserved = JSON.parse(reserving.stdout)
    assert.equal(reserved.id, 'FEAT-131')
    assert.equal(reserved.reserved, true)
    assert.equal(reserved.reason, null)
    assert.equal(reserved.message, null)
    assert.deepEqual(reserved.caughtUp, [])
    assert.deepEqual(reserved.collisions, [])
    assert.deepEqual(reserved.belowCounter, [])
    assert.ok(announcesCreation(reserving.stderr), reserving.output)
    assert.equal(synced.status, 0, synced.output)
    const caughtUp = JSON.parse(synced.stdout)
    assert.equal(caughtUp.id, null)
    assert.equal(caughtUp.reserved, false)
    assert.equal(caughtUp.reason, null)
    assert.equal(caughtUp.message, null)
    assert.deepEqual(caughtUp.caughtUp, ['FEAT-131'])
    assert.deepEqual(caughtUp.collisions, [])
    assert.deepEqual(caughtUp.belowCounter, [])
    assert.ok(announcesCreation(synced.stderr), synced.output)
  })

  it('une fois la branche atelier créée, la réservation d’un autre clone part de sa pointe, sans nouveau commit racine et sans annoncer de création [FEAT-125 AC-1]', () => {
    withoutRegistry()
    const bootstrapping = runCli(defaultBranchOnlyClone(bare), ['reserve', 'FEAT', 'Titre A'])
    assert.equal(bootstrapping.status, 0, `précondition : l’amorçage a eu lieu : ${bootstrapping.output}`)

    const run = runCli(defaultBranchOnlyClone(bare), ['reserve', 'FEAT', 'Titre B'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-132')
    const commits = registryCommits(bare)
    assert.equal(commits.length, 3, JSON.stringify(commits.map(({ subject }) => subject)))
    assert.deepEqual(commits.map(({ subject }) => subject).slice(0, 2), ['reserve FEAT-132 · Titre B', 'reserve FEAT-131 · Titre A'])
    assert.deepEqual(commits[0].parents, [commits[1].commit])
    assert.deepEqual(commits[2].parents, [], 'un seul commit racine')
    assert.ok(!announcesCreation(run.stderr), `aucune création annoncée : ${run.output}`)
  })

  it('branche atelier recréée : supprimée du remote alors que le clone en garde une ref de suivi périmée, la réservation l’amorce à partir des sources, sans tenir compte de la ref périmée, et l’annonce [FEAT-125 AC-1]', () => {
    withoutRegistry()
    // A registry whose counters are above every source, and whose subject names no identifier.
    setRegistry(bare, counters(150, 60))
    const clone = cloneOf(bare)
    assert.match(refsOf(clone), /refs\/remotes\/origin\/atelier$/m, 'précondition : le clone a une ref de suivi de la branche atelier')
    withoutRegistry()

    const run = runCli(clone, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-131')
    const commits = registryCommits(bare)
    assert.equal(commits.length, 2, JSON.stringify(commits.map(({ subject }) => subject)))
    const [reservation, root] = commits
    assert.deepEqual(root.parents, [], 'le premier commit n’a pas de parent')
    assert.deepEqual(root.files, counters(130, 54))
    assert.deepEqual(reservation.parents, [root.commit])
    assert.equal(reservation.subject, 'reserve FEAT-131 · Titre')
    assert.deepEqual(reservation.files, counters(131, 54))
    assert.ok(announcesCreation(run.stderr), `la création de la branche est annoncée : ${run.output}`)
  })

  it('deux amorçages simultanés : le second push est refusé, sans force, et son clone recommence sur la branche créée par l’autre [FEAT-125 AC-1]', () => {
    withoutRegistry()
    const [first, second] = [cloneOf(bare), cloneOf(bare)]
    const trace = traceFile()
    let calls = 0
    let secondRun = null
    // The other clone bootstraps in a separate process, untraced, between the reading of the sources and the push.
    setNumberRegistryBeforePush(() => {
      calls += 1
      secondRun ??= atelierBinaryRun(second, ['reserve', 'FEAT', 'Titre B'], { env: { GIT_TRACE: undefined } })
    })
    let firstRun
    try {
      firstRun = runCli(first, ['reserve', 'FEAT', 'Titre A'], { GIT_TRACE: trace })
    } finally {
      setNumberRegistryBeforePush(null)
    }

    assert.equal(calls, 2, 'le point d’injection est appelé avant chacun des deux push')
    assert.equal(secondRun.status, 0, secondRun.output)
    assert.equal(secondRun.stdout.trim(), 'FEAT-131')
    assert.ok(announcesCreation(secondRun.stderr), secondRun.output)
    assert.equal(firstRun.status, 0, firstRun.output)
    assert.equal(firstRun.stdout.trim(), 'FEAT-132')
    assert.ok(!announcesCreation(firstRun.stderr), `le clone dont le push a été refusé n’a rien créé : ${firstRun.output}`)
    const commits = registryCommits(bare)
    assert.deepEqual(commits.map(({ subject }) => subject).slice(0, 2), ['reserve FEAT-132 · Titre A', 'reserve FEAT-131 · Titre B'])
    assert.equal(commits.length, 3, 'un seul commit racine')
    assert.deepEqual(commits[2].parents, [])
    assert.deepEqual(commits[2].files, counters(130, 54))
    assert.equal(tracedCommands(trace, 'push').length, 2, 'un push refusé, puis un push accepté')
    for (const pushArguments of tracedCommands(trace, 'push')) {
      assert.deepEqual(forcingOrDeleting(pushArguments), [], pushArguments.join(' '))
    }
  })

  it('sans branche atelier sur le remote, FEAT-131 en attente, push de l’amorçage refusé : code 3, aucune création ni rattrapage annoncés, rien sous le compteur, la branche reste absente, FEAT-131 reste en attente avec en plus le numéro rendu [FEAT-125 AC-1]', () => {
    withoutRegistry()
    const clone = cloneOf(bare)
    writePendingNumbers(clone, 'FEAT-131\tHors ligne\n')

    const run = withRefusingRemote(bare, () => runCli(clone, ['reserve', 'FEAT', 'Titre']))

    assert.equal(run.status, 3, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-132')
    assert.ok(!announcesCreation(run.stderr), `aucune création annoncée : ${run.output}`)
    assert.doesNotMatch(run.stderr, /rattrapé/i)
    assert.doesNotMatch(run.stderr, /sous le compteur/)
    assert.equal(git(bare, 'for-each-ref', REGISTRY), '', 'la branche atelier reste absente du remote')
    assert.doesNotMatch(refsOf(clone), /refs\/remotes\/origin\/atelier$/m, 'aucune ref de suivi vers une racine jamais poussée')
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tHors ligne', 'FEAT-132\tTitre'])
  })

  it('--json d’un amorçage dont le push est refusé, FEAT-131 en attente : non réservé (push-failed), FEAT-132 rendu, ni rattrapage, ni collision, ni numéro sous le compteur [FEAT-125 AC-1]', () => {
    withoutRegistry()
    const clone = cloneOf(bare)
    writePendingNumbers(clone, 'FEAT-131\tHors ligne\n')

    const run = withRefusingRemote(bare, () => runCli(clone, ['reserve', '--json', 'FEAT', 'Titre']))

    assert.equal(run.status, 3, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.equal(outcome.id, 'FEAT-132')
    assert.equal(outcome.reserved, false)
    assert.equal(outcome.reason, 'push-failed')
    assert.deepEqual(outcome.caughtUp, [])
    assert.deepEqual(outcome.collisions, [])
    assert.deepEqual(outcome.belowCounter, [])
  })

  it('un clone qui a créé FEAT-131 hors ligne (dossier, branche, commit) et l’a noté en attente réserve FIX en ligne : la racine pose 130, puis reserve FEAT-131, puis reserve FIX-132, sans collision [FEAT-125 AC-23]', () => {
    withoutRegistry()
    const clone = cloneOf(bare)
    git(clone, 'checkout', '-q', '-b', 'feat/FEAT-131-hors-ligne')
    commitFiles(clone, { 'docs/work-items/FEAT-131-hors-ligne/spec.md': specText({ id: 'FEAT-131', status: 'draft' }) }, 'docs(work-items): [FEAT-131] spec draft')
    writePendingNumbers(clone, 'FEAT-131\tHors ligne\n')

    const run = runCli(clone, ['reserve', 'FIX', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FIX-132')
    const commits = registryCommits(bare)
    assert.deepEqual(commits.map(({ subject }) => subject).slice(0, 2), ['reserve FIX-132 · Titre', 'reserve FEAT-131 · Hors ligne'])
    assert.equal(commits.length, 3, JSON.stringify(commits.map(({ subject }) => subject)))
    assert.deepEqual(commits.map(({ files }) => files), [counters(132, 54), counters(131, 54), counters(130, 54)])
    assert.deepEqual(commits[2].parents, [])
    assert.doesNotMatch(run.stderr, COLLISION)
    assert.doesNotMatch(run.stderr, BELOW_COUNTER)
    assert.deepEqual(pendingLines(clone), [])
  })

  it('un ADR créé hors ligne et noté en attente, au-dessus des autres ADR : --sync amorce le compteur des ADR sans lui (54), puis le réserve, sans collision [FEAT-125 AC-23]', () => {
    withoutRegistry()
    const clone = cloneOf(bare)
    commitFiles(clone, { 'docs/work-items/FEAT-120-local/adr/0055-hors-ligne.md': '# ADR 0055\n' }, 'docs(work-items): [FEAT-120] ADR 0055')
    writePendingNumbers(clone, 'ADR 0055\tHors ligne\n')

    const run = runCli(clone, ['reserve', '--sync'])

    assert.equal(run.status, 0, run.output)
    const commits = registryCommits(bare)
    assert.deepEqual(commits.map(({ subject }) => subject)[0], 'reserve ADR 0055 · Hors ligne')
    assert.equal(commits.length, 2, JSON.stringify(commits.map(({ subject }) => subject)))
    assert.deepEqual(commits.map(({ files }) => files), [counters(130, 55), counters(130, 54)])
    assert.doesNotMatch(run.stderr, COLLISION)
    assert.ok(announcesCreation(run.stderr), run.output)
    assert.deepEqual(pendingLines(clone), [])
  })

  it('un numéro en attente sous la valeur d’amorçage, sans dossier ni réservation : rien n’est écrit pour lui, il est signalé sous le compteur sans réservation (code 5) et reste en attente ; la réservation demandée a lieu [FEAT-125 AC-23]', () => {
    withoutRegistry()
    const clone = cloneOf(bare)
    writePendingNumbers(clone, 'FEAT-125\tTrou\n')

    const run = runCli(clone, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 5, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-131')
    const commits = registryCommits(bare)
    assert.deepEqual(commits.map(({ subject }) => subject)[0], 'reserve FEAT-131 · Titre')
    assert.deepEqual(commits.map(({ files }) => files), [counters(131, 54), counters(130, 54)])
    assert.match(run.stderr, BELOW_COUNTER)
    assert.doesNotMatch(run.stderr, COLLISION)
    assert.deepEqual(pendingLines(clone), ['FEAT-125\tTrou'])
  })

  it('FEAT-131 en attente sans son dossier, et un dossier FIX-131 dans les sources : le numéro 131 compte pour la racine (131), rien n’est écrit pour FEAT-131, signalé sous le compteur sans réservation (code 5), qui reste en attente [FEAT-125 AC-23]', () => {
    withoutRegistry()
    const clone = cloneOf(bare)
    commitFiles(clone, { 'docs/work-items/FIX-131-ailleurs/spec.md': specText({ id: 'FIX-131' }) }, 'chore: fix')
    writePendingNumbers(clone, 'FEAT-131\tHors ligne\n')

    const run = runCli(clone, ['reserve', '--sync'])

    assert.equal(run.status, 5, run.output)
    assert.equal(run.stdout, '', 'aucune réservation demandée')
    const commits = registryCommits(bare)
    assert.equal(commits.length, 1, JSON.stringify(commits.map(({ subject }) => subject)))
    assert.deepEqual(commits[0].parents, [])
    assert.deepEqual(commits[0].files, counters(131, 54))
    assert.match(run.stderr, BELOW_COUNTER)
    assert.doesNotMatch(run.stderr, COLLISION)
    assert.ok(announcesCreation(run.stderr), run.output)
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tHors ligne'])
  })
})
