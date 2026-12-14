// The rule of the remote and of the default branch (ADR 0028). Pure functions: no access to the disk or git.
// Every command, skill or agent that needs a remote goes through this rule; reads of git are in cli/remote.mjs.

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
// In a companion the branch is always pushed under its own name, even the default one (commit-docs).
// → { args, reason, message }: `args` null with a `reason` among no-remote, detached, remote-unchosen,
// default-branch-unknown, default-branch; `defaultRemote` is the remote of the rule for the default branch
// (null when none is chosen; required outside a companion); `message` explains remote-unchosen,
// default-branch-unknown, and detached when no remote is chosen.
export function pushPlan({ branch, remotes, remote, companion, defaultBranch, defaultBranchDetail, trackedMerge, defaultRemote }) {
  const none = (reason, message = null) => ({ args: null, reason, message })
  if (remotes.length === 0) return none('no-remote')
  // Detached HEAD: the remote of the rule is that of no branch; several remotes without a choice are named.
  if (!branch) return none('detached', remote === null ? remoteRefusalMessage(remotes, 'default') : null)
  if (remote === null) return none('remote-unchosen', remoteRefusalMessage(remotes, 'branch', branch))
  if (companion) return { args: ['push', remote, branch], reason: null, message: null }
  if (defaultBranch === null) {
    const unknown = `branche par défaut inconnue (${defaultBranchDetail}) : atelier ne peut pas savoir si ${branch} en est une, rien n’est poussé`
    // `defaultRemote` null: no remote is chosen for the default branch, only renaming a remote helps (the detail says it).
    if (typeof defaultRemote !== 'string' && defaultRemote !== null) throw new Error('pushPlan: defaultRemote is required outside a companion')
    if (defaultRemote === null) return none('default-branch-unknown', unknown)
    return none('default-branch-unknown', `${unknown}. Pousse d’abord la branche par défaut sur ${defaultRemote}, ou lance ${defaultBranchUnknownAdvice(defaultRemote)}`)
  }
  if (branch === defaultBranch) return none('default-branch')
  // A branch tracking a remote branch other than the default one keeps the explicit form: a bare push is
  // refused when the local and remote names differ.
  const args = trackedMerge && trackedMerge !== defaultBranch
    ? ['push', remote, `HEAD:${trackedMerge}`]
    : ['push', '-u', remote, branch]
  return { args, reason: null, message: null }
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
