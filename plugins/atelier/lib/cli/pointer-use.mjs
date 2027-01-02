// `atelier use`: attaches a work item to the current branch (pointer entry; `branch:` only written when empty),
// or gives the git actions that switch to its official branch, writing nothing. With --here (a fork), it attaches
// without writing `branch:` nor switching, or gives `merge --ff-only` towards the official ref.

import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { atelierRootOf, FIXED_NAMES, toProjectRelativePath } from '../common.mjs'
import { workItemIdFromDirectoryName } from '../identifiers.mjs'
import { parseWorktrees } from '../common.mjs'
import { actionsText, decideUse, officialRuleApplies } from '../pointer.mjs'
import { specCommitDecision, withBranchHeader } from '../pointer-spec.mjs'
import { committedFileText, findProjectRoot, gitOutput, requireConfig, uncommittedFiles } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { activeLanguageInstruction } from './language.mjs'
import { defaultBranchOf } from './integration.mjs'
import { protectionOfBranch } from './protected-branches.mjs'
import { workItemIndex } from './relations.mjs'
import { ancestryFacts, readCompanionOfficial, readOfficialBranch, tipOf } from './pointer-official.mjs'
import { decideWithFetch, isShallow } from './pointer-fetch.mjs'
import { readPointer, readSpecHeaders, writeBranchAndPointer } from './pointer.mjs'

// Hash of the blob git would store for the spec (its filters applied: `core.autocrlf`, attributes), of the
// file on disk or, with `text`, of that text as if it were the file.
function filteredHash(root, relativePath, specPath, text = null) {
  const input = text === null ? {} : { input: text }
  return execFileSync('git', ['hash-object', `--path=${relativePath}`, ...(text === null ? ['--', specPath] : ['--stdin'])], { cwd: root, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...input }).trim()
}

// The spec compared with HEAD of its own repository (the companion's in companion mode), judged by git
// (see specCommitDecision).
export function specCommitOf(atelierRoot, specPath, branch) {
  const relativePath = toProjectRelativePath(atelierRoot, specPath)
  const headText = committedFileText(atelierRoot, relativePath)
  if (headText === null) {
    return specCommitDecision({ inHead: false })
  }
  const onDisk = filteredHash(atelierRoot, relativePath, specPath)
  const withBranch = withBranchHeader(headText, branch)
  return specCommitDecision({
    inHead: true,
    unchanged: onDisk === filteredHash(atelierRoot, relativePath, specPath, headText),
    branchOnly: withBranch !== null && onDisk === filteredHash(atelierRoot, relativePath, specPath, withBranch),
  })
}

// Facts of git for `use --here`: HEAD contains the version commit of the official branch, HEAD is an ancestor
// of the tip of the ref that holds it.
function forkFactsOf(projectRoot, official) {
  const prefix = official.ref === official.branch ? 'refs/heads/' : 'refs/remotes/'
  const { holds, behind } = ancestryFacts(projectRoot, official.commit, 'HEAD', tipOf(projectRoot, `${prefix}${official.ref}`))
  return { holds, behind: !holds && behind }
}

// `atelier use <ID>`: attaches the work item to the current branch (the `branch:` header is written only when
// empty), or gives the git actions that switch to its official branch, without writing anything. With --here (a
// fork) it attaches without writing `branch:` nor switching, or gives `merge --ff-only` towards the official ref.
export function commandUse(args) {
  const json = args.includes('--json')
  const hereFlag = args.includes('--here')
  const [typedId] = args.filter((argument) => argument !== '--json' && argument !== '--here')
  const fail = (message) => {
    console.error(`atelier : ${message}`)
    process.exit(1)
  }
  if (!typedId) {
    fail('Usage : atelier use <ID> [--here] [--json]')
  }
  // Any case, as `atelier path` and `open`; a trailing slug (a folder name) is also accepted.
  const id = workItemIdFromDirectoryName(typedId) ?? typedId
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const branch = currentBranch(projectRoot)
  const { entries, warning } = readPointer(projectRoot)
  if (warning) {
    console.error(warning)
  }
  const headers = readSpecHeaders(projectRoot, config)
  const target = headers.find((header) => header.id === id)
  const companion = config.mode === 'companion'
  const applies = officialRuleApplies({ branch, header: target?.data })
  const shallow = isShallow(projectRoot)
  // The facts of git are read again after a fetch (see decideWithFetch).
  const decision = decideWithFetch(projectRoot, (fetched) => {
    const index = workItemIndex(projectRoot, config)
    const official = applies ? (companion ? readCompanionOfficial(projectRoot, target?.data) : readOfficialBranch(projectRoot, config, id, branch, index)) : null
    // A fork keeps the current branch: whether HEAD holds the official version, or is behind it (to fast-forward).
    // In a companion the documents are not in the code: HEAD holds them, there is never a fast-forward.
    const forkFacts = hereFlag && official?.kind === 'found' && official.branch !== branch ? (companion ? { holds: true, behind: false } : forkFactsOf(projectRoot, official)) : null
    return decideUse({
      id,
      branch,
      headers,
      entries,
      changedFiles: uncommittedFiles(projectRoot),
      freePaths: config.freePaths,
      workItemsDir: config.workItemsDir,
      mode: config.mode,
      ignoreCase: config.ignoreCase,
      official,
      here: hereFlag,
      defaultBranch: defaultBranchOf(projectRoot),
      protection: protectionOfBranch(projectRoot, config, branch, index),
      forkFacts,
      worktrees: official ? parseWorktrees(gitOutput(projectRoot, ['worktree', 'list', '--porcelain', '-z']) ?? '') : [],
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
  const specPath = join(target.directory, FIXED_NAMES.spec)
  writeBranchAndPointer({ projectRoot, config, id, branch, entries, specPath, writeBranch: decision.write, fail })
  const instruction = activeLanguageInstruction(config, { spec: target })
  if (json) {
    const spec = { path: specPath, ...specCommitOf(atelierRootOf(projectRoot, config), specPath, branch) }
    console.log(JSON.stringify({ id, branch, spec, languageInstruction: instruction }, null, 2))
    return
  }
  if (decision.write) {
    console.log(`branch: ${branch} (ajouté) : commite la spec.`)
  }
  console.log(`${id} est le chantier actif de la branche ${branch}.`)
  if (instruction) {
    console.log(instruction)
  }
}
