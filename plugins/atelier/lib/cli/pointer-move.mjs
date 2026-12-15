// `atelier move`: makes the current branch the official branch of a work item (`branch:` rewritten, a dated entry
// in decisions.md, the pointer written), or gives the git actions that reach the target branch first (or bring the
// branch up to the official version), writing nothing.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, FIXED_NAMES } from '../common.mjs'
import { workItemIdFromDirectoryName } from '../identifiers.mjs'
import { renderDecisionsLog } from '../adr.mjs'
import { parseWorktrees } from '../branches.mjs'
import { actionsText, branchHeaderProblem, withBranchHeader } from '../pointer.mjs'
import { decideMove, moveEntry, officialSource, withDecisionEntry } from '../pointer-move.mjs'
import { ensureAtelierDirectory } from './companion.mjs'
import { findProjectRoot, gitOutput, isAncestor, isAncestorOfHead, pluginRoot, requireConfig, today, uncommittedFiles } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { defaultBranchOf } from './integration.mjs'
import { readOfficialBranch } from './pointer-official.mjs'
import { pointerPath, readPointer, readSpecHeaders } from './pointer.mjs'
import { specCommitOf } from './pointer-use.mjs'
import { remoteOfBranchFunction, remotesOf } from './remote.mjs'

const tipOf = (projectRoot, ref) => gitOutput(projectRoot, ['rev-parse', '--verify', '-q', `${ref}^{commit}`])

// Facts about the branch to reach (`to`, the current branch when `current`): whether it exists (locally, else
// by its remote ref), contains the official version, and is an ancestor of the official source.
function destinationOf(projectRoot, official, to, current, remoteOf) {
  const sourceTip = official.kind === 'found' ? (tipOf(projectRoot, `refs/heads/${officialSource(official)}`) ?? tipOf(projectRoot, `refs/remotes/${officialSource(official)}`)) : null
  const localTip = current ? 'HEAD' : tipOf(projectRoot, `refs/heads/${to}`)
  const remote = !localTip ? remoteOf(to) : null
  const remoteRef = remote && tipOf(projectRoot, `refs/remotes/${remote}/${to}`) ? `${remote}/${to}` : null
  const tip = localTip ?? (remoteRef ? `refs/remotes/${remoteRef}` : null)
  // Remote refs of the branch on remotes the rule does not designate (only looked for when nothing else holds it).
  const discarded = localTip || remoteRef ? [] : remotesOf(projectRoot).filter((name) => name !== remote && tipOf(projectRoot, `refs/remotes/${name}/${to}`)).map((name) => `${name}/${to}`)
  const holds = Boolean(tip && official.commit) && (current ? isAncestorOfHead(projectRoot, official.commit) : isAncestor(projectRoot, official.commit, tip))
  return { local: Boolean(localTip), remoteRef, discarded, holds, behind: Boolean(tip && sourceTip) && isAncestor(projectRoot, tip, sourceTip) }
}

// `atelier move <ID> [branch] [--reason <text>] [--json]`.
export function commandMove(args) {
  const json = args.includes('--json')
  const reasonAt = args.indexOf('--reason')
  const reason = reasonAt >= 0 ? (args[reasonAt + 1] ?? null) : ''
  const positional = args.filter((argument, position) => argument !== '--json' && argument !== '--reason' && !(reasonAt >= 0 && position === reasonAt + 1))
  const [typedId, target = null] = positional
  const fail = (message) => {
    console.error(`atelier : ${message}`)
    process.exit(1)
  }
  if (!typedId || positional.length > 2) {
    fail('Usage : atelier move <ID> [branche] [--reason <texte>] [--json]')
  }
  // A reason that is missing, looks like an option or spans lines would swallow a flag or forge a log entry.
  if (reason === null || reason.startsWith('--') || /[\r\n]/.test(reason)) {
    fail('--reason attend un texte d’une seule ligne, qui ne commence pas par « -- » : rien n’a été écrit.')
  }
  const id = workItemIdFromDirectoryName(typedId) ?? typedId
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const branch = currentBranch(projectRoot)
  const { entries, warning } = readPointer(projectRoot)
  if (warning) {
    console.error(warning)
  }
  const headers = readSpecHeaders(projectRoot, config)
  const header = headers.find((candidate) => candidate.id === id) ?? null
  const official = readOfficialBranch(projectRoot, config, id, branch)
  const to = target ?? branch
  const destination = official.kind === 'found' ? destinationOf(projectRoot, official, to, to === branch, remoteOfBranchFunction(projectRoot)) : null
  const decision = decideMove({
    headers,
    entries,
    freePaths: config.freePaths,
    workItemsDir: config.workItemsDir,
    mode: config.mode,
    ignoreCase: config.ignoreCase,
    id,
    branch,
    target,
    header,
    official,
    defaultBranch: defaultBranchOf(projectRoot),
    changedFiles: uncommittedFiles(projectRoot),
    worktrees: parseWorktrees(gitOutput(projectRoot, ['worktree', 'list', '--porcelain']) ?? ''),
    destination,
  })
  if (decision.refusal) {
    fail(decision.refusal)
  }
  decision.warnings.forEach((message) => console.error(`atelier : ${message}`))
  if (decision.actions) {
    // Nothing is written: the skill runs the actions, then runs the command again.
    console.log(json ? JSON.stringify({ id, actions: decision.actions }, null, 2) : actionsText(decision.actions))
    return
  }
  const specPath = join(header.directory, FIXED_NAMES.spec)
  const decisionsPath = join(header.directory, FIXED_NAMES.decisions)
  try {
    const specText = withBranchHeader(readFileSync(specPath, 'utf8'), branch)
    if (specText === null) {
      fail(`la spec de ${id} n’a pas d’en-tête : impossible d’y écrire « branch: ».`)
    }
    const problem = branchHeaderProblem(specText, branch)
    if (problem) {
      fail(problem)
    }
    const current = existsSync(decisionsPath)
      ? readFileSync(decisionsPath, 'utf8')
      : renderDecisionsLog(readFileSync(join(pluginRoot, 'templates', FIXED_NAMES.decisions), 'utf8'), { id, title: header.data?.title ?? '' })
    const entry = moveEntry({ date: today(), id, from: decision.from, to: decision.to, reason })
    // The spec first: a failure leaves the other files untouched.
    writeFileSync(specPath, specText)
    writeFileSync(decisionsPath, withDecisionEntry(current, entry))
    ensureAtelierDirectory(projectRoot, config)
    writeFileSync(pointerPath(projectRoot), `${JSON.stringify({ ...entries, [branch]: id }, null, 2)}\n`)
  } catch (error) {
    fail(`écriture impossible (${error.message})`)
  }
  if (json) {
    const spec = { path: specPath, ...specCommitOf(atelierRootOf(projectRoot, config), specPath, branch) }
    console.log(JSON.stringify({ id, branch, spec, decisions: { path: decisionsPath } }, null, 2))
    return
  }
  console.log(`${id} a pour branche officielle ${branch} (était ${decision.from}) : commite la spec et ${FIXED_NAMES.decisions}.`)
}
