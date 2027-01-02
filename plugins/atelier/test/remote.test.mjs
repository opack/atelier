import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { defaultBranchCandidates, remoteChoice } from '../lib/remote.mjs'
import { remoteRefusalMessage } from '../lib/remote.mjs'
import { pushPlan } from '../lib/remote.mjs'
import { defaultBranchAmong } from '../lib/remote.mjs'
import { remoteEnvironment } from '../lib/remote.mjs'
import * as remote from '../lib/remote.mjs'

// The rule of the remote (ADR 0028): one pure function chooses the remote of a branch, another the
// refs that may designate the default branch on it. The commands that apply it: remote-git.test.mjs.

describe('remote chosen by the rule', () => {
  it('le remote suivi s’il existe encore, sinon origin, sinon l’unique remote [TEC-96 AC-2]', () => {
    assert.deepEqual(remoteChoice({ tracked: 'fork', remotes: ['origin', 'fork'] }), { remote: 'fork', remotes: ['origin', 'fork'] })
    assert.equal(remoteChoice({ tracked: 'disparu', remotes: ['origin', 'fork'] }).remote, 'origin')
    assert.equal(remoteChoice({ tracked: null, remotes: ['fork', 'origin'] }).remote, 'origin')
    assert.equal(remoteChoice({ tracked: null, remotes: ['upstream'] }).remote, 'upstream')
  })

  it('plusieurs remotes sans suivi ni origin : aucun choix, la liste des remotes rendue, sans erreur levée [TEC-96 AC-2]', () => {
    assert.deepEqual(remoteChoice({ tracked: null, remotes: ['alpha', 'beta'] }), { remote: null, remotes: ['alpha', 'beta'] })
    assert.deepEqual(remoteChoice({ tracked: 'disparu', remotes: ['alpha', 'beta'] }), { remote: null, remotes: ['alpha', 'beta'] })
  })

  it('aucun remote : aucun choix [TEC-96 AC-2]', () => {
    assert.deepEqual(remoteChoice({ tracked: null, remotes: [] }), { remote: null, remotes: [] })
  })
})

describe('candidates of the default branch', () => {
  it('sur le remote retenu : <R>/HEAD, puis <R>/main, puis <R>/master, jamais une branche locale [TEC-96 AC-2]', () => {
    assert.deepEqual(
      defaultBranchCandidates({ remote: 'upstream', remotes: ['upstream'] }),
      ['refs/remotes/upstream/HEAD', 'refs/remotes/upstream/main', 'refs/remotes/upstream/master'],
    )
  })

  it('sans aucun remote : les branches locales main, puis master [TEC-96 AC-2]', () => {
    assert.deepEqual(defaultBranchCandidates({ remote: null, remotes: [] }), ['refs/heads/main', 'refs/heads/master'])
  })

  it('plusieurs remotes sans choix : aucun candidat, la branche par défaut est inconnue [TEC-96 AC-2]', () => {
    assert.deepEqual(defaultBranchCandidates({ remote: null, remotes: ['alpha', 'beta'] }), [])
  })
})

describe('refusal when several remotes remain without a choice', () => {
  it('branche par défaut : seul le renommage d’un remote en origin est proposé, jamais le suivi, qu’elle ignore [TEC-96 AC-2]', () => {
    const message = remoteRefusalMessage(['alpha', 'beta'], 'default')
    assert.match(message, /alpha, beta/)
    assert.match(message, /git remote rename <remote> origin/)
    assert.doesNotMatch(message, /set-upstream|suivi/)
  })

  it('branche lue ou poussée : renommage d’un remote en origin, ou suivi de la branche [TEC-96 AC-2]', () => {
    const message = remoteRefusalMessage(['alpha', 'beta'], 'branch')
    assert.match(message, /alpha, beta/)
    assert.match(message, /git remote rename <remote> origin/)
    assert.match(message, /git branch --set-upstream-to=<remote>\/<branche>/)
  })
})

describe('tracking advice of the refusal: existing or missing local branch', () => {
  it('branche nommée : suivi de la branche locale existante, ou création de la branche locale qui suit la distante [TEC-96 AC-2]', () => {
    const message = remoteRefusalMessage(['alpha', 'beta'], 'branch', 'epic/EPIC-1-x')
    assert.match(message, /alpha, beta/)
    assert.match(message, /la branche epic\/EPIC-1-x/)
    assert.ok(message.includes('git branch --set-upstream-to=<remote>/epic/EPIC-1-x epic/EPIC-1-x'), message)
    assert.ok(message.includes('git branch --track epic/EPIC-1-x <remote>/epic/EPIC-1-x'), message)
  })

  it('branche non nommée : les deux commandes de suivi, avec des emplacements à remplir [TEC-96 AC-2]', () => {
    const message = remoteRefusalMessage(['alpha', 'beta'], 'branch')
    assert.ok(message.includes('git branch --set-upstream-to=<remote>/<branche>'), message)
    assert.ok(message.includes('git branch --track <branche> <remote>/<branche>'), message)
  })
})

describe('form of the push (pushPlan)', () => {
  const plan = (overrides) => pushPlan({ branch: 'feat/FEAT-1-x', remotes: ['origin'], remote: 'origin', companion: false, defaultBranch: 'main', defaultBranchDetail: null, trackedMerge: null, ...overrides })

  it('suivi d’une branche distante autre que la branche par défaut : HEAD:<distante> ; suivi de la branche par défaut ou aucun suivi : -u sous son propre nom [TEC-96 AC-2]', () => {
    assert.deepEqual(plan({ trackedMerge: 'session-distante' }).args, ['push', 'origin', 'HEAD:session-distante'])
    assert.deepEqual(plan({ trackedMerge: 'main' }).args, ['push', '-u', 'origin', 'feat/FEAT-1-x'])
    assert.deepEqual(plan({}).args, ['push', '-u', 'origin', 'feat/FEAT-1-x'])
  })

  it('compagnon : la branche sous son nom, même la branche par défaut, et même quand celle-ci est inconnue [TEC-96 AC-2]', () => {
    assert.deepEqual(plan({ companion: true, branch: 'main' }), { args: ['push', 'origin', 'main'], reason: null, message: null })
    assert.deepEqual(plan({ companion: true, branch: 'main', defaultBranch: null }).args, ['push', 'origin', 'main'])
  })

  it('branche courante = branche par défaut, hors compagnon : pas de push [TEC-96 AC-2]', () => {
    assert.deepEqual(plan({ branch: 'main' }), { args: null, reason: 'protected-branch', message: null })
  })
})

describe('form of the push (pushPlan): unknown default branch', () => {
  const unknown = (overrides) => pushPlan({ branch: 'feat/FEAT-1-x', remotes: ['origin', 'fork'], remote: 'fork', companion: false, defaultBranch: null, defaultBranchDetail: 'ni origin/HEAD, ni origin/main, ni origin/master', trackedMerge: null, ...overrides })

  it('le conseil nomme le remote de la branche par défaut, pas celui de la branche courante [TEC-96 AC-2]', () => {
    const { args, reason, message } = unknown({ defaultRemote: 'origin' })
    assert.equal(args, null)
    assert.equal(reason, 'default-branch-unknown')
    assert.ok(message.includes('git fetch origin'), message)
    assert.ok(message.includes('git remote set-head origin --auto'), message)
    assert.doesNotMatch(message, /fork/)
  })

  it('hors compagnon, le remote de la branche par défaut est obligatoire : son absence lève une erreur, null voulant dire « aucun remote choisi » [TEC-96 AC-2]', () => {
    assert.throws(() => unknown({}))
    assert.doesNotMatch(unknown({ defaultRemote: null }).message, /git fetch|set-head/)
  })
})

// The default branch among the refs already read (`atelier list --problems`, FEAT-89 slice 7): the
// same rule as resolving the candidates with git, without a call.

describe('default branch among the refs already read', () => {
  const upstream = ['refs/remotes/upstream/HEAD', 'refs/remotes/upstream/main', 'refs/remotes/upstream/master']
  const refsOf = (...names) => new Set(names)

  it('<R>/HEAD résolu par sa cible, avant <R>/main, nom court rendu [FEAT-89 AC-19]', () => {
    const symrefs = new Map([['refs/remotes/upstream/HEAD', 'refs/remotes/upstream/trunk']])
    assert.equal(defaultBranchAmong(upstream, { refs: refsOf('refs/remotes/upstream/trunk', 'refs/remotes/upstream/main'), symrefs }), 'upstream/trunk')
  })

  it('cible de <R>/HEAD absente des refs lues : le candidat suivant [FEAT-89 AC-19]', () => {
    const symrefs = new Map([['refs/remotes/upstream/HEAD', 'refs/remotes/upstream/disparue']])
    assert.equal(defaultBranchAmong(upstream, { refs: refsOf('refs/remotes/upstream/main'), symrefs }), 'upstream/main')
  })

  it('sans <R>/HEAD : <R>/main, sinon <R>/master, jamais une branche locale du même nom [FEAT-89 AC-19]', () => {
    const symrefs = new Map()
    assert.equal(defaultBranchAmong(upstream, { refs: refsOf('refs/heads/main', 'refs/remotes/upstream/main', 'refs/remotes/upstream/master'), symrefs }), 'upstream/main')
    assert.equal(defaultBranchAmong(upstream, { refs: refsOf('refs/heads/main', 'refs/remotes/upstream/master'), symrefs }), 'upstream/master')
    assert.equal(defaultBranchAmong(upstream, { refs: refsOf('refs/heads/main'), symrefs }), null)
  })

  it('sans remote : la branche locale main, sinon master ; aucun candidat : null [FEAT-89 AC-19]', () => {
    const local = defaultBranchCandidates({ remote: null, remotes: [] })
    assert.equal(defaultBranchAmong(local, { refs: refsOf('refs/heads/master', 'refs/heads/main'), symrefs: new Map() }), 'main')
    assert.equal(defaultBranchAmong(local, { refs: refsOf('refs/heads/master'), symrefs: new Map() }), 'master')
    assert.equal(defaultBranchAmong([], { refs: refsOf('refs/heads/main', 'refs/remotes/origin/main'), symrefs: new Map() }), null)
  })
})

// The environment of a git command that reaches a remote without ever prompting (FEAT-111, OD30, OD31, OD33, OD34):
// git picks its ssh command in the order GIT_SSH_COMMAND, core.sshCommand, GIT_SSH; the clone is also bounded.
describe('environment of a git command that reaches a remote without prompting', () => {
  const NO_PROMPT = { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_ASKPASS: '', SSH_ASKPASS: '' }

  it('coupe toute invite, et donne à ssh le mode sans question quand rien n’est réglé [FEAT-111 AC-9]', () => {
    const env = remoteEnvironment({ env: {}, configuredSshCommand: null })
    for (const [name, value] of Object.entries(NO_PROMPT)) assert.equal(env[name], value, name)
    assert.equal(env.GIT_SSH_COMMAND, 'ssh -o BatchMode=yes')
  })

  it('ajoute le mode sans question à la GIT_SSH_COMMAND de l’utilisateur, qui passe avant core.sshCommand et GIT_SSH [FEAT-111 AC-9]', () => {
    const env = remoteEnvironment({ env: { GIT_SSH_COMMAND: 'ssh -i ~/.ssh/cle', GIT_SSH: '/usr/bin/plink' }, configuredSshCommand: 'ssh -i ~/.ssh/autre' })
    assert.equal(env.GIT_SSH_COMMAND, 'ssh -i ~/.ssh/cle -o BatchMode=yes')
  })

  it('ajoute le mode sans question à core.sshCommand, qui passe avant GIT_SSH [FEAT-111 AC-9]', () => {
    const env = remoteEnvironment({ env: { GIT_SSH: '/usr/bin/plink' }, configuredSshCommand: 'ssh -i ~/.ssh/cle' })
    assert.equal(env.GIT_SSH_COMMAND, 'ssh -i ~/.ssh/cle -o BatchMode=yes')
  })

  it('laisse intact un programme GIT_SSH seul [FEAT-111 AC-9]', () => {
    const env = remoteEnvironment({ env: { GIT_SSH: '/usr/bin/plink' }, configuredSshCommand: null })
    assert.equal('GIT_SSH_COMMAND' in env, false)
    assert.equal('GIT_SSH' in env, false)
  })

  it('borné (clonage) : ssh abandonne une connexion muette et git un transfert bloqué [FEAT-111 AC-9]', () => {
    const env = remoteEnvironment({ env: {}, configuredSshCommand: null, bounded: true })
    assert.equal(env.GIT_SSH_COMMAND, 'ssh -o BatchMode=yes -o ConnectTimeout=30 -o ServerAliveInterval=15')
    assert.equal(env.GIT_HTTP_LOW_SPEED_LIMIT, '1000')
    assert.equal(env.GIT_HTTP_LOW_SPEED_TIME, '60')
    const user = remoteEnvironment({ env: { GIT_SSH_COMMAND: 'ssh -i cle' }, configuredSshCommand: null, bounded: true })
    assert.equal(user.GIT_SSH_COMMAND, 'ssh -i cle -o BatchMode=yes -o ConnectTimeout=30 -o ServerAliveInterval=15')
  })

  it('borné : les réglages de lenteur de l’utilisateur restent les siens [FEAT-111 AC-9]', () => {
    const env = remoteEnvironment({ env: { GIT_HTTP_LOW_SPEED_LIMIT: '10', GIT_HTTP_LOW_SPEED_TIME: '600' }, configuredSshCommand: null, bounded: true })
    assert.equal('GIT_HTTP_LOW_SPEED_LIMIT' in env, false)
    assert.equal('GIT_HTTP_LOW_SPEED_TIME' in env, false)
  })

  it('non borné (push du compagnon) : mode sans question seul, sans borne de temps [FEAT-111 AC-9]', () => {
    const env = remoteEnvironment({ env: { GIT_SSH_COMMAND: 'ssh -i cle' }, configuredSshCommand: null })
    assert.equal(env.GIT_SSH_COMMAND, 'ssh -i cle -o BatchMode=yes')
    assert.doesNotMatch(env.GIT_SSH_COMMAND, /ConnectTimeout|ServerAliveInterval/)
    assert.equal('GIT_HTTP_LOW_SPEED_LIMIT' in env, false)
    assert.equal('GIT_HTTP_LOW_SPEED_TIME' in env, false)
  })

  it('borné : un seul réglage de lenteur de l’utilisateur garde le sien, l’autre reçoit sa borne [FEAT-111 AC-9]', () => {
    const onlyTime = remoteEnvironment({ env: { GIT_HTTP_LOW_SPEED_TIME: '600' }, configuredSshCommand: null, bounded: true })
    assert.equal(onlyTime.GIT_HTTP_LOW_SPEED_LIMIT, '1000')
    assert.equal('GIT_HTTP_LOW_SPEED_TIME' in onlyTime, false)
    const onlyLimit = remoteEnvironment({ env: { GIT_HTTP_LOW_SPEED_LIMIT: '10' }, configuredSshCommand: null, bounded: true })
    assert.equal('GIT_HTTP_LOW_SPEED_LIMIT' in onlyLimit, false)
    assert.equal(onlyLimit.GIT_HTTP_LOW_SPEED_TIME, '60')
  })

  it('borné : core.sshCommand reçoit aussi les bornes de ssh, un programme GIT_SSH seul reste intact mais le transfert reste borné [FEAT-111 AC-9]', () => {
    const configured = remoteEnvironment({ env: { GIT_SSH: '/usr/bin/plink' }, configuredSshCommand: 'ssh -i cle', bounded: true })
    assert.equal(configured.GIT_SSH_COMMAND, 'ssh -i cle -o BatchMode=yes -o ConnectTimeout=30 -o ServerAliveInterval=15')
    const program = remoteEnvironment({ env: { GIT_SSH: '/usr/bin/plink' }, configuredSshCommand: null, bounded: true })
    assert.equal('GIT_SSH_COMMAND' in program, false)
    assert.equal(program.GIT_HTTP_LOW_SPEED_LIMIT, '1000')
    assert.equal(program.GIT_HTTP_LOW_SPEED_TIME, '60')
  })
})

// Credentials no ordinary message would hold, so that finding them proves a leak.
const USER = 'jdupont-x7'
const SECRET = 's3cr3t-Q9'
const LEAK = new RegExp(`${USER}|${SECRET}`)

describe('an address with its credentials masked', () => {
  it('masque l’utilisateur et le secret, ou le seul jeton, d’une adresse, et laisse les autres adresses telles quelles [FEAT-111 AC-9]', () => {
    for (const address of [`https://${USER}:${SECRET}@forge.example/equipe/app-atelier.git`, `https://${SECRET}@github.com/client/app-atelier.git`]) {
      const masked = remote.maskedAddress(address)
      assert.doesNotMatch(masked, LEAK, address)
      assert.ok(masked.startsWith('https://'), masked)
      assert.ok(masked.endsWith(address.slice(address.indexOf('@') + 1)), masked)
    }
    assert.equal(remote.maskedAddress('https://github.com/client/app-atelier.git'), 'https://github.com/client/app-atelier.git')
    assert.equal(remote.maskedAddress('git@github.com:client/app-atelier.git'), 'git@github.com:client/app-atelier.git')
    assert.equal(remote.maskedAddress('/srv/git/app-atelier.git'), '/srv/git/app-atelier.git')
  })

  it('masque tout le secret quand il contient un @ brut, jusqu’au dernier @ avant l’hôte, sans toucher un @ du chemin [FEAT-111 AC-9]', () => {
    const rest = 'forge.example/equipe/app-atelier.git'
    for (const address of [`https://${USER}:p@${SECRET}@${rest}`, `https://p@${SECRET}@${rest}`]) {
      const masked = remote.maskedAddress(address)
      assert.doesNotMatch(masked, LEAK, masked)
      assert.ok(masked.startsWith('https://') && masked.endsWith(`@${rest}`), masked)
    }
    const reason = `fatal: unable to access 'https://${USER}:p@${SECRET}@${rest}/': The requested URL returned error: 403`
    const maskedReason = remote.maskedAddress(reason)
    assert.doesNotMatch(maskedReason, LEAK, maskedReason)
    assert.ok(maskedReason.startsWith('fatal: unable to access \'https://') && maskedReason.endsWith(`@${rest}/': The requested URL returned error: 403`), maskedReason)
    const inPath = 'forge.example/equipe/app@atelier.git'
    assert.equal(remote.maskedAddress(`https://${inPath}`), `https://${inPath}`)
    const maskedInPath = remote.maskedAddress(`https://${USER}:${SECRET}@${inPath}`)
    assert.doesNotMatch(maskedInPath, LEAK, maskedInPath)
    assert.ok(maskedInPath.startsWith('https://') && maskedInPath.endsWith(`@${inPath}`), maskedInPath)
  })
})

// The fetch of `use` and `move` on the path where a work item or its branch is not found (FIX-123): the arguments of git
// and the limit of time, or why there is none; then the cause of a failure, as cited in the refusal.
describe('fetch of the remote (fetchPlan, fetchFailure)', () => {
  it('remote choisi : git fetch --quiet --no-prune <remote>, borné à 60 s [FIX-123 AC-6]', () => {
    assert.equal(remote.FETCH_LIMIT_MS, 60000)
    const plan = remote.fetchPlan({ remote: 'upstream', remotes: ['upstream'], branch: null })
    assert.deepEqual(plan.args, ['fetch', '--quiet', '--no-prune', 'upstream'])
    assert.equal(plan.timeout, remote.FETCH_LIMIT_MS)
  })

  it('aucun remote : pas de fetch ; plusieurs remotes sans choix : pas de fetch, le message de la règle du remote [FIX-123 AC-5]', () => {
    const none = remote.fetchPlan({ remote: null, remotes: [], branch: null })
    assert.deepEqual([none.args, none.reason, none.message], [null, 'no-remote', null])
    const unchosen = remote.fetchPlan({ remote: null, remotes: ['alpha', 'beta'], branch: null })
    assert.deepEqual([unchosen.args, unchosen.reason, unchosen.message], [null, 'remote-unchosen', remoteRefusalMessage(['alpha', 'beta'], 'default')])
    const branch = remote.fetchPlan({ remote: null, remotes: ['alpha', 'beta'], branch: 'feat/x' })
    assert.equal(branch.message, remoteRefusalMessage(['alpha', 'beta'], 'branch', 'feat/x'))
  })

  it('délai dépassé : le dit et garde le remède d’un git fetch à la main ; erreur de git : la cite, identifiants masqués [FIX-123 AC-6]', () => {
    const timeout = remote.fetchFailure('origin', { status: null, stderr: '', error: Object.assign(new Error('spawnSync git ETIMEDOUT'), { code: 'ETIMEDOUT' }) })
    assert.equal(timeout.outcome, 'timeout')
    assert.match(timeout.message, /délai/)
    assert.match(timeout.message, /60 s/)
    assert.match(timeout.message, /git fetch origin/)

    const stderr = `fatal: unable to access 'https://${USER}:${SECRET}@forge.example/equipe/app.git/': Could not resolve host: forge.example\n`
    const failed = remote.fetchFailure('origin', { status: 128, stderr, error: undefined })
    assert.equal(failed.outcome, 'failed')
    assert.match(failed.message, /Could not resolve host: forge\.example/)
    assert.doesNotMatch(failed.message, LEAK)
  })
})
