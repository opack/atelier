import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierRun, commit, git, headOf, makeRepository, temporaryDirectory } from './helpers.mjs'
import { assertRefused, bareRepository, branchWith, clonedRepository, fetchWitness, knowsRef, onRemoteOnly, pointerOf, tracedRun } from './helpers-pointer.mjs'
import { decideUse } from '../lib/pointer.mjs'
import { fetchFailure } from '../lib/remote.mjs'

// `atelier use` fetches the remote once on the path where the work item or its official branch is not found, then
// reads the refs again (FIX-123): never on the path where both are found, never without a remote chosen by the rule.

const use = (directory, ...args) => atelierRun(directory, 'use', ...args)

// A `use --json` expected to give actions: exit 0, nothing written; → the parsed output.
function actionsOf(directory, id, ...args) {
  const run = use(directory, id, ...args, '--json')
  assert.equal(run.status, 0, run.output)
  assert.equal(pointerOf(directory), null, 'pointeur intact')
  return JSON.parse(run.stdout)
}

describe('atelier use: work item on a branch of the remote not yet fetched', () => {
  it('X seulement sur une branche du remote pas encore récupérée : récupère le remote et rend la création de b qui suit origin/b, sans refus [FIX-123 AC-1]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    onRemoteOnly(directory, 'feat/x')

    assert.deepEqual(actionsOf(directory, 'FEAT-1'), { id: 'FEAT-1', actions: [['switch', '-c', 'feat/x', '--track', 'origin/feat/x']] })
    assert.ok(knowsRef(directory, 'origin/feat/x'), 'origin récupéré')
  })

  it('récupère le remote de la branche par défaut : l’unique remote quel que soit son nom, origin plutôt que le remote suivi par la branche courante [FIX-123 AC-1]', () => {
    const upstream = clonedRepository('upstream')
    branchWith(upstream, 'feat/x', [{ id: 'FEAT-1' }])
    git(upstream, 'switch', '-q', '-c', 'autre', 'main')
    onRemoteOnly(upstream, 'feat/x', 'upstream')
    assert.deepEqual(actionsOf(upstream, 'FEAT-1'), { id: 'FEAT-1', actions: [['switch', '-c', 'feat/x', '--track', 'upstream/feat/x']] })

    const tracking = clonedRepository()
    git(tracking, 'remote', 'add', 'fork', bareRepository())
    branchWith(tracking, 'feat/x', [{ id: 'FEAT-1' }])
    git(tracking, 'switch', '-q', '-c', 'autre', 'main')
    git(tracking, 'config', 'branch.autre.remote', 'fork')
    onRemoteOnly(tracking, 'feat/x')
    assert.deepEqual(actionsOf(tracking, 'FEAT-1'), { id: 'FEAT-1', actions: [['switch', '-c', 'feat/x', '--track', 'origin/feat/x']] })
  })
})

describe('atelier use --here: official version on a branch of the remote not yet fetched', () => {
  it('HEAD ancêtre de la version officielle : récupère le remote et rend la fusion en avance rapide sur origin/b [FIX-123 AC-2]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'claude/session', 'main')
    onRemoteOnly(directory, 'feat/x')
    const head = headOf(directory)

    assert.deepEqual(actionsOf(directory, 'FEAT-1', '--here'), { id: 'FEAT-1', actions: [['merge', '--ff-only', 'origin/feat/x']] })
    assert.equal(headOf(directory), head, 'aucune action lancée par la CLI')
  })

  it('HEAD qui n’est pas ancêtre de la version officielle : récupère le remote puis refuse comme si origin/b avait été connue [FIX-123 AC-2]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'claude/session', 'main')
    writeFileSync(join(directory, 'app.js'), 'export const a = 1\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')
    onRemoteOnly(directory, 'feat/x')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', run)
    assert.match(run.output, /ne contient pas la version officielle de FEAT-1/)
    assert.match(run.output, /origin\/feat\/x/)
  })

  it('branche par défaut connue seulement après la récupération : use X --here y refuse, sans avance rapide [FIX-123 AC-2]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', 'main')
    onRemoteOnly(directory, 'feat/x')
    git(directory, 'symbolic-ref', '-d', 'refs/remotes/origin/HEAD')
    git(directory, 'update-ref', '-d', 'refs/remotes/origin/main')
    const head = headOf(directory)

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', run)
    assert.match(run.output, /main est la branche par défaut/)
    assert.equal(headOf(directory), head, 'HEAD intacte')
  })
})

describe('atelier use: official branch found only after the fetch', () => {
  it('X connu seulement par une version qui ne se déclare pas, sa branche sur le remote pas encore récupérée : récupère le remote et rend la bascule vers b, sans conseiller move [FIX-123 AC-3]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/a', [{ id: 'FEAT-1', relations: { branch: 'feat/x' } }])
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }], 'main')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    onRemoteOnly(directory, 'feat/x')

    assert.deepEqual(actionsOf(directory, 'FEAT-1'), { id: 'FEAT-1', actions: [['switch', '-c', 'feat/x', '--track', 'origin/feat/x']] })
  })
})

describe('atelier use: still not found after the fetch', () => {
  it('identifiant absent de l’arbre, des branches connues et du remote : récupère le remote une seule fois puis refuse, sans conseiller git fetch [FIX-123 AC-4]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    fetchWitness(directory)

    const { run, fetches } = tracedRun(directory, ['use', 'FEAT-404', '--json'])
    assertRefused(directory, 'FEAT-404', run)
    assert.match(run.output, /FEAT-404/)
    assert.match(run.output, /introuvable/)
    assert.doesNotMatch(run.output, /git fetch/)
    assert.ok(knowsRef(directory, 'origin/temoin'), 'origin récupéré')
    assert.equal(fetches.length, 1, JSON.stringify(fetches))
  })

  it('sans remote : aucune récupération, refus sans conseiller git fetch [FIX-123 AC-5]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const { run, fetches } = tracedRun(directory, ['use', 'FEAT-404', '--json'])
    assertRefused(directory, 'FEAT-404', run)
    assert.match(run.output, /introuvable/)
    assert.doesNotMatch(run.output, /git fetch/)
    assert.deepEqual(fetches, [])
  })

  it('plusieurs remotes sans choix possible : aucune récupération, le refus porte le message de la règle du remote [FIX-123 AC-5]', () => {
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'alpha', bareRepository())
    git(directory, 'remote', 'add', 'beta', bareRepository())
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const { run, fetches } = tracedRun(directory, ['use', 'FEAT-404', '--json'])
    assertRefused(directory, 'FEAT-404', run)
    assert.match(run.output, /plusieurs remotes sans « origin »/)
    assert.match(run.output, /alpha, beta/)
    assert.deepEqual(fetches, [])
  })
})

describe('atelier use: a fetch that fails', () => {
  it('remote injoignable : refus « introuvable » avec l’erreur de git, rien n’est écrit ; le fetch est lancé sans invite et sans élagage [FIX-123 AC-6]', () => {
    const directory = clonedRepository()
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    git(directory, 'remote', 'set-url', 'origin', join(temporaryDirectory('atelier-gone-'), 'injoignable.git').replaceAll('\\', '/'))

    // An invite allowed by the environment: the CLI must forbid it itself.
    const { run, fetches } = tracedRun(directory, ['use', 'FEAT-404', '--json'], { GIT_TERMINAL_PROMPT: '1' })
    assertRefused(directory, 'FEAT-404', run)
    assert.match(run.output, /introuvable/)
    assert.match(run.output, /injoignable\.git/, 'l’erreur de git est citée')
    assert.deepEqual(fetches, [{ args: ['fetch', '--quiet', '--no-prune', 'origin'], prompt: '0' }])
  })
})

describe('atelier use: no fetch on the path where everything is found', () => {
  it('X sur une branche connue, puis X dans l’arbre courant sur sa branche officielle : aucune récupération [FIX-123 AC-7]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    fetchWitness(directory)

    const switched = tracedRun(directory, ['use', 'FEAT-1', '--json'])
    assert.equal(switched.run.status, 0, switched.run.output)
    assert.equal(pointerOf(directory), null, 'pointeur intact')
    assert.deepEqual(JSON.parse(switched.run.stdout), { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
    assert.deepEqual(switched.fetches, [])
    assert.equal(knowsRef(directory, 'origin/temoin'), false, 'origin récupéré')

    git(directory, 'switch', '-q', 'feat/x')
    const attached = tracedRun(directory, ['use', 'FEAT-1', '--json'])
    assert.equal(attached.run.status, 0, attached.run.output)
    assert.deepEqual(JSON.parse(pointerOf(directory)), { 'feat/x': 'FEAT-1' })
    assert.deepEqual(attached.fetches, [])
    assert.equal(knowsRef(directory, 'origin/temoin'), false, 'origin récupéré')
  })
})

describe('atelier use: the fetch never prunes', () => {
  it('ref distante connue absente du remote et fetch.prune=true : elle existe toujours après la récupération [FIX-123 AC-8]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    onRemoteOnly(directory, 'feat/x')
    git(directory, 'update-ref', 'refs/remotes/origin/z', 'main')
    git(directory, 'config', 'fetch.prune', 'true')

    use(directory, 'FEAT-1', '--json')
    assert.ok(knowsRef(directory, 'origin/feat/x'), 'origin récupéré')
    assert.ok(knowsRef(directory, 'origin/z'), 'origin/z élaguée')

    // Witness: a plain fetch with this setting does prune it.
    git(directory, 'fetch', '-q', 'origin')
    assert.equal(knowsRef(directory, 'origin/z'), false, 'témoin : fetch.prune sans effet, le test ne prouverait rien')
  })
})

// The decision of `use` asks for the fetch (`fetched: null`) and is called again with its outcome, which never asks
// for it again: one fetch per command at most.
describe('decision of use: the fetch is asked for once', () => {
  const unfound = { kind: 'unfound', branch: null, ref: null, commit: null, candidates: [], data: null, holders: [], closedHolders: [], discarded: [], discardedTracks: [], headHasVersion: false, local: false, localBehind: false, remoteRef: null, header: null }
  const header = { id: 'FEAT-1', type: 'FEAT', status: 'signed', tdd: 'no', branch: 'feat/x' }
  // Each path where the work item or its official branch is not found: `official` and the other arguments of decideUse.
  const situations = {
    unknown: { official: unfound },
    'officielle introuvable': { official: { ...unfound, data: header, header, holders: ['feat/a'] } },
    'seulement sur des refs écartées': { official: { ...unfound, header, discarded: ['fork/feat/x'], discardedTracks: [{ ref: 'fork/feat/x', branch: 'feat/x', local: false }] } },
    'dans l’arbre, feat/x introuvable': { official: { ...unfound, data: header, header, holders: ['autre'] }, headers: [{ id: 'FEAT-1', data: header }] },
    'dans l’arbre, feat/x introuvable, --here': { official: { ...unfound, data: header, header, holders: ['autre'] }, headers: [{ id: 'FEAT-1', data: header }], here: true },
  }
  const outcomes = [
    { outcome: 'done', message: null },
    { outcome: 'failed', message: 'fatal: dépôt injoignable' },
    { outcome: 'timeout', message: 'délai dépassé' },
    { outcome: 'no-remote', message: null },
    { outcome: 'remote-unchosen', message: 'plusieurs remotes' },
  ]
  const decide = (official, fetched, others = {}) => decideUse({ id: 'FEAT-1', branch: 'autre', headers: [], entries: {}, workItemsDir: 'docs/work-items', official, fetched, ...others })

  it('X inconnu ou branche officielle introuvable : demande la récupération au lieu de refuser, puis ne la redemande jamais ; le refus cite l’erreur de git, le délai ou la règle du remote, et ne conseille git fetch ni après une récupération faite ni sans remote [FIX-123 AC-3, AC-4, AC-5, AC-6]', () => {
    for (const [label, { official, ...others }] of Object.entries(situations)) {
      const asked = decide(official, null, others)
      assert.ok(asked.fetch, `${label} : récupération demandée`)
      assert.equal(asked.refusal, undefined, label)
      for (const fetched of outcomes) {
        const decision = decide(official, fetched, others)
        assert.equal(decision.fetch, undefined, `${label}, ${fetched.outcome} : récupération redemandée`)
        assert.ok(decision.refusal, `${label}, ${fetched.outcome}`)
        if (fetched.message) {
          assert.ok(decision.refusal.includes(fetched.message), `${label}, ${fetched.outcome} : ${decision.refusal}`)
        } else {
          assert.doesNotMatch(decision.refusal, /git fetch/, `${label}, ${fetched.outcome}`)
        }
      }
    }
  })

  it('X dans l’arbre avec branch: vide (premier rattachement), branche officielle introuvable : aucune récupération, rattachement qui écrit branch: [FIX-123 AC-7]', () => {
    const blank = { ...header, branch: '' }
    const decision = decide({ ...unfound, data: blank, header: blank, holders: ['autre'] }, null, { headers: [{ id: 'FEAT-1', data: blank }] })
    assert.deepEqual(decision, { attach: true, write: true, warnings: [] })
  })

  it('délai dépassé : le refus « introuvable » le dit [FIX-123 AC-6]', () => {
    const decision = decide(unfound, { outcome: 'timeout', message: 'délai de 60 s dépassé : relance « git fetch origin »' })
    assert.match(decision.refusal, /introuvable/)
    assert.ok(decision.refusal.includes('délai de 60 s dépassé'), decision.refusal)
  })

  it('fetch en échec (erreur de git sur plusieurs lignes) ou délai dépassé : le refus tient sur une ligne, cite chaque ligne de l’erreur et se termine par un point [FIX-123 AC-6]', () => {
    const stderr = "fatal: unable to access 'https://forge.example/equipe/app.git/': Could not resolve host: forge.example\r\nerror: RPC failed\n\n  \nfatal: expected flush after ref listing\n"
    const failures = {
      failed: fetchFailure('origin', { status: 128, stderr, error: undefined }),
      timeout: fetchFailure('origin', { status: null, stderr: '', error: Object.assign(new Error('spawnSync git ETIMEDOUT'), { code: 'ETIMEDOUT' }) }),
    }
    const gitLines = stderr.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
    for (const [label, { official, ...others }] of Object.entries(situations)) {
      for (const [outcome, fetched] of Object.entries(failures)) {
        const { refusal } = decide(official, fetched, others)
        assert.doesNotMatch(refusal, /[\r\n]/, `${label}, ${outcome} : ${JSON.stringify(refusal)}`)
        assert.match(refusal, /\.$/, `${label}, ${outcome} : ${refusal}`)
        if (outcome === 'failed') {
          for (const line of gitLines) {
            assert.ok(refusal.includes(line), `${label} : « ${line} » absent de ${refusal}`)
          }
        } else {
          assert.ok(refusal.includes(fetched.message.replace(/\.$/, '')), `${label} : « ${fetched.message} » absent de ${refusal}`)
        }
      }
    }
  })
})
