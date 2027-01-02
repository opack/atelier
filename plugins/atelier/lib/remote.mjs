// The rules of the remotes, pure functions with no access to the disk or git: the remote and the default branch
// (ADR 0081), the environment of a git command that reaches a remote without prompting, and the credentials masked
// in an address. Every command, skill or agent that needs a remote goes through these rules; the reads of git are in
// cli/remote.mjs, and those of the environment of a remote command (`remoteEnv`) in cli/common.mjs.

import { shortRefName } from './common.mjs'

// The remote taken when a branch tracks none: the only name written here.
export const DEFAULT_REMOTE = 'origin'

// Remote of a branch: the one it tracks (when it still exists), else `origin`, else the only remote.
// → { remote, remotes }: `remote` is null without any remote, or when several remain and nothing tells
// which one to take (never an arbitrary choice); `remotes` is the list given, for the message of a refusal.
export function remoteChoice({ tracked, remotes }) {
  if (tracked && remotes.includes(tracked)) return { remote: tracked, remotes }
  if (remotes.includes(DEFAULT_REMOTE)) return { remote: DEFAULT_REMOTE, remotes }
  return { remote: remotes.length === 1 ? remotes[0] : null, remotes }
}

// Full refs that may designate the default branch, in order of preference: `<R>/HEAD`, `<R>/main`,
// `<R>/master` on the chosen remote, never a local branch; the local `main` and `master` only in a
// repository without any remote; none when several remotes remain without a choice.
export function defaultBranchCandidates({ remote, remotes }) {
  if (remote) return ['HEAD', 'main', 'master'].map((name) => `refs/remotes/${remote}/${name}`)
  return remotes.length === 0 ? ['refs/heads/main', 'refs/heads/master'] : []
}

// Message of the refusal when several remotes remain without a choice. `context` is mandatory:
// 'default' for the default branch, which ignores tracking (only renaming a remote helps), 'branch' for a
// branch read or pushed (renaming a remote, or setting the tracking of the branch). `branch`, optional and
// read only for 'branch', names the local branch concerned (often not the current one, e.g. the integration
// branch of an EPIC) so the tracking command is complete; without it, placeholders stand in.
// No final full stop, nor closing parenthesis: callers close the sentence or wrap it in parentheses.
export function remoteRefusalMessage(remotes, context, branch) {
  const rename = `git remote rename <remote> ${DEFAULT_REMOTE}`
  if (context === 'default') {
    return `plusieurs remotes sans « ${DEFAULT_REMOTE} » : ${remotes.join(', ')} ; atelier ne choisit pas à ta place. Renomme celui à utiliser : ${rename}`
  }
  if (context === 'branch') {
    const tracked = branch ? `la branche ${branch}` : 'la branche'
    const name = branch ?? '<branche>'
    const upstream = `git branch --set-upstream-to=<remote>/${name} ${name}`
    const track = `git branch --track ${name} <remote>/${name}`
    return `plusieurs remotes sans « ${DEFAULT_REMOTE} » ni remote suivi par ${tracked} : ${remotes.join(', ')} ; atelier ne choisit pas à ta place. Renomme celui à utiliser (${rename}) ou règle le suivi de la branche : ${upstream} (branche locale existante) ou ${track} (branche locale à créer)`
  }
  throw new Error(`remoteRefusalMessage: unknown context ${context}`)
}

// The commands that make the default branch known again on `remote`, the remote of the rule for it: null
// when none is chosen (only renaming a remote helps then, see remoteRefusalMessage). Shared by the push
// plan and `atelier base --json`, so both advise the same thing (RD44).
export function defaultBranchUnknownAdvice(remote) {
  return remote ? `\`git fetch ${remote}\` puis \`git remote set-head ${remote} --auto\`` : null
}

// The push of the current branch, as the arguments of git or the reason there is none. `branch` is null
// when HEAD is detached; `remote` comes from remoteChoice; `defaultBranch` is the short name of the default
// branch (null when unknown, then `defaultBranchDetail` ends the message); `trackedMerge` is the branch
// `branch` merges from (`branch.<b>.merge`, without `refs/heads/`) when it tracks `remote`, else null.
// `protectedBranches` (see protectedBranches) are never pushed to. With an unknown default branch, nothing is pushed
// unless the base of the project can be read (`projectBaseReadable`).
// In a companion the branch is always pushed under its own name, even the default one (commit-docs).
// → { args, reason, message }: `args` null with a `reason` among no-remote, detached, remote-unchosen,
// default-branch-unknown, protected-branch; `defaultRemote` is the remote of the rule for the default branch
// (null when none is chosen; required outside a companion); `message` explains remote-unchosen,
// default-branch-unknown, and detached when no remote is chosen.
export function pushPlan({ branch, remotes, remote, companion, defaultBranch, defaultBranchDetail, trackedMerge, defaultRemote, protectedBranches = new Set(), projectBaseReadable = false }) {
  const none = (reason, message = null) => ({ args: null, reason, message })
  if (remotes.length === 0) return none('no-remote')
  // Detached HEAD: the remote of the rule is that of no branch; several remotes without a choice are named.
  if (!branch) return none('detached', remote === null ? remoteRefusalMessage(remotes, 'default') : null)
  if (remote === null) return none('remote-unchosen', remoteRefusalMessage(remotes, 'branch', branch))
  if (companion) return { args: ['push', remote, branch], reason: null, message: null }
  const isProtected = (name) => name === defaultBranch || protectedBranches.has(name)
  if (isProtected(branch)) {
    return none('protected-branch')
  }
  if (defaultBranch === null && !projectBaseReadable) {
    const unknown = `branche par défaut inconnue (${defaultBranchDetail}) : atelier ne peut pas savoir si ${branch} en est une, rien n’est poussé`
    // `defaultRemote` null: no remote is chosen for the default branch, only renaming a remote helps (the detail says it).
    if (typeof defaultRemote !== 'string' && defaultRemote !== null) throw new Error('pushPlan: defaultRemote is required outside a companion')
    if (defaultRemote === null) return none('default-branch-unknown', unknown)
    return none('default-branch-unknown', `${unknown}. Pousse d’abord la branche par défaut sur ${defaultRemote}, ou lance ${defaultBranchUnknownAdvice(defaultRemote)}`)
  }
  // A branch tracking an unprotected remote branch keeps the explicit form: a bare push is
  // refused when the local and remote names differ.
  const args = trackedMerge && !isProtected(trackedMerge)
    ? ['push', remote, `HEAD:${trackedMerge}`]
    : ['push', '-u', remote, branch]
  return { args, reason: null, message: null }
}

// ---------- Fetch of the remote: path where a work item or its branch is not found, and `overview` ----------

// Limit of time of that fetch, longer than the push of `commit-docs`: a first fetch of a cloud clone brings every branch.
export const FETCH_LIMIT_MS = 60000

// The fetch of `remote` as the arguments of git and its limit, or why there is none. `branch` is the local branch whose
// remote is asked (null: the default branch, which ignores tracking), only used to word the refusal of the rule.
// `--no-prune`: a `fetch.prune` setting would erase remote refs that `/atelier:branches` takes as proof.
// → { args, timeout, reason, message }: `args` null with a `reason` among no-remote, remote-unchosen (`message`: the
// rule of the remote).
export function fetchPlan({ remote, remotes, branch }) {
  if (remotes.length === 0) return { args: null, reason: 'no-remote', message: null }
  if (remote === null) return { args: null, reason: 'remote-unchosen', message: remoteRefusalMessage(remotes, branch ? 'branch' : 'default', branch ?? undefined) }
  return { args: ['fetch', '--quiet', '--no-prune', remote], timeout: FETCH_LIMIT_MS, reason: null, message: null }
}

// The fetch of `commits` (full hashes) from `remote`, as the arguments of git: it adds objects only. No ref is
// created, moved or pruned (`--refmap=`: none by the configured refspecs either), FETCH_HEAD is not written, and
// neither tags nor submodules are fetched. `fetch.unpackLimit=1` keeps what is received as a pack, whole or not at
// all: a fetch cut by the deadline never leaves a commit without its files.
export function commitFetchArguments(remote, commits) {
  return ['-c', 'fetch.unpackLimit=1', 'fetch', '--quiet', '--no-prune', '--no-tags', '--no-write-fetch-head', '--no-recurse-submodules', '--refmap=', remote, ...commits]
}

// Why a fetch of `remote` did not end: `result` is { status, stderr, error } of its process. A timeout gives no message
// of git to cite and keeps the remedy of a manual fetch; the error of git is cited, credentials masked.
// → { outcome: 'timeout' | 'failed', message }.
export function fetchFailure(remote, { status, stderr, error }) {
  if (error?.code === 'ETIMEDOUT') {
    return { outcome: 'timeout', message: `délai de ${FETCH_LIMIT_MS / 1000} s dépassé : relance « git fetch ${remote} » à la main` }
  }
  const cause = (stderr || '').trim() || error?.message || `code ${status}`
  return { outcome: 'failed', message: maskedAddress(cause) }
}

// The default branch among `candidates` (full refs, see defaultBranchCandidates) as the refs already
// read know it, short name (`origin/main`), or null: the first candidate that exists, `<R>/HEAD`
// being resolved through `symrefs` (Map full symbolic ref → full target ref). `refs`: Set of the full
// names of the refs read. Same answer as resolving them with git, without a call.
export function defaultBranchAmong(candidates, { refs, symrefs }) {
  for (const candidate of candidates) {
    const target = symrefs.get(candidate) ?? candidate
    if (refs.has(target)) {
      return shortRefName(target)
    }
  }
  return null
}

// ---------- Git commands that reach a remote ----------

// Everything that could make git wait for an answer is switched off.
export const NO_PROMPT_ENV = { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_ASKPASS: '', SSH_ASKPASS: '' }

// Variables to set for a git command that reaches a remote without ever prompting, given the user's environment `env`
// and the `core.sshCommand` of the configuration (null when unset). Git picks its ssh command in the order
// GIT_SSH_COMMAND, core.sshCommand, GIT_SSH: the first of the first two that is set gets BatchMode added, after the
// user's own options (ssh keeps the first value of an option); else a GIT_SSH program is left intact; else plain ssh
// gets it. With `bounded` (the clone), ssh and git also give up on a silent connection or a stalled transfer, unless
// the user set the variable: a setting of the git configuration (http.lowSpeed*) is overridden.
export function remoteEnvironment({ env, configuredSshCommand = null, bounded = false }) {
  const variables = { ...NO_PROMPT_ENV }
  const options = ['-o', 'BatchMode=yes', ...(bounded ? ['-o', 'ConnectTimeout=30', '-o', 'ServerAliveInterval=15'] : [])].join(' ')
  const command = env.GIT_SSH_COMMAND || configuredSshCommand || (env.GIT_SSH ? null : 'ssh')
  if (command) variables.GIT_SSH_COMMAND = `${command} ${options}`
  if (bounded) {
    if (!env.GIT_HTTP_LOW_SPEED_LIMIT) variables.GIT_HTTP_LOW_SPEED_LIMIT = '1000'
    if (!env.GIT_HTTP_LOW_SPEED_TIME) variables.GIT_HTTP_LOW_SPEED_TIME = '60'
  }
  return variables
}

// `text` with the credentials of the addresses it holds masked: `user:secret@` or a lone token before the host of an
// http(s) or ftp address, up to the last `@` before the host (a raw `@` in a secret, as git reads it). The user of an
// ssh address (`ssh://git@host/…`) is no secret and stays.
export function maskedAddress(text) {
  return text.replace(/\b([a-z][a-z0-9+.-]*:\/\/)([^/\s'"?#]*)@/gi, (whole, scheme, userinfo) => (
    userinfo.includes(':') || /^(https?|ftps?):\/\//i.test(scheme) ? `${scheme}***@` : whole
  ))
}
