// `atelier move`: makes the current branch the official branch of a work item (`branch:` rewritten, a dated entry
// in decisions.md, the pointer written), or gives the git actions that reach the target branch first (or bring the
// branch up to the official version), writing nothing.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, FIXED_NAMES } from '../common.mjs'
import { workItemIdFromDirectoryName } from '../identifiers.mjs'
import { parseWorktrees } from '../common.mjs'
import { actionsText } from '../pointer.mjs'
import { appendEntry } from '../adr.mjs'
import { decideMove, moveEntry, moveRuleApplies, officialSource } from '../pointer-move.mjs'
import { decisionsLogText } from './adr.mjs'
import { decideWithFetch, isShallow } from './pointer-fetch.mjs'
import { workItemLanguage } from '../language.mjs'
import { findProjectRoot, gitOutput, requireConfig, today, uncommittedFiles } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { defaultBranchOf } from './integration.mjs'
import { protectionOfBranch } from './protected-branches.mjs'
import { workItemIndex } from './relations.mjs'
import { ancestryFacts, readCompanionOfficial, readOfficialBranch, tipOf } from './pointer-official.mjs'
import { readPointer, readSpecHeaders, writeBranchAndPointer } from './pointer.mjs'
import { specCommitOf } from './pointer-use.mjs'
import { requireWorkItemVocabulary } from './language.mjs'
import { remoteOfBranchFunction, remotesOf } from './remote.mjs'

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
  const { holds, behind } = ancestryFacts(projectRoot, official.commit, tip, sourceTip)
  return { local: Boolean(localTip), remoteRef, discarded, holds, behind }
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
  // An EPIC without integration branch in the current tree is refused as is: no official branch to read (as `use`).
  const companion = config.mode === 'companion'
  const to = target ?? branch
  const remoteOf = remoteOfBranchFunction(projectRoot)
  const shallow = isShallow(projectRoot)
  // The facts of git are read again after a fetch (see decideWithFetch).
  const decision = decideWithFetch(projectRoot, (fetched) => {
    const index = workItemIndex(projectRoot, config)
    const official = header && !moveRuleApplies({ branch, header }) ? null : (companion ? readCompanionOfficial(projectRoot, header?.data) : readOfficialBranch(projectRoot, config, id, branch, index))
    const destination = official && (official.kind === 'found' || (official.kind === 'unfound' && official.header)) ? destinationOf(projectRoot, official, to, to === branch, remoteOf) : null
    return decideMove({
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
      protection: protectionOfBranch(projectRoot, config, to, index),
      changedFiles: uncommittedFiles(projectRoot),
      worktrees: parseWorktrees(gitOutput(projectRoot, ['worktree', 'list', '--porcelain', '-z']) ?? ''),
      destination,
      fetched,
      shallow,
    })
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
  // Before the first write: the entry of decisions.md needs the language of the spec.
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, { directory: header.directory, spec: { data: header.data } })
  const specPath = join(header.directory, FIXED_NAMES.spec)
  const decisionsPath = join(header.directory, FIXED_NAMES.decisions)
  writeBranchAndPointer({
    projectRoot,
    config,
    id,
    branch,
    entries,
    specPath,
    writeBranch: true,
    fail,
    alsoWrite: () => {
      const current = existsSync(decisionsPath) ? readFileSync(decisionsPath, 'utf8') : decisionsLogText(id, header.data?.title, workItemLanguage(header.data))
      writeFileSync(decisionsPath, appendEntry(current, moveEntry({ date: today(), id, from: decision.from, to: decision.to, reason, fromExists: decision.fromExists, companion }, vocabulary)))
    },
  })
  if (json) {
    const spec = { path: specPath, ...specCommitOf(atelierRootOf(projectRoot, config), specPath, branch) }
    console.log(JSON.stringify({ id, branch, spec, decisions: { path: decisionsPath } }, null, 2))
    return
  }
  console.log(`${id} a pour branche officielle ${branch} (était ${decision.from}) : commite la spec et ${FIXED_NAMES.decisions}.`)
}
