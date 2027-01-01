// Delivery in a companion: the record-delivery command, which writes the delivery field of the specs and
// prints the path of every spec it wrote, for the caller to commit; and the reads of git in the project
// that prove a delivery (rule in ../delivery.mjs), with the request to the remote of the reviewed commits
// that the clone lacks.

import { join } from 'node:path'
import { atelierRootOf, FIXED_NAMES, parseBatchCheck } from '../common.mjs'
import { ancestorsOf, awaitsProof, commitsNotCited, commitsWithFiles, deliveryRefusal, isFullHash, mergeBaseOf, newestHeldByAll, parseGraph, proofsFromSimulations, statesToTry, unverifiable } from '../delivery.mjs'
import { parseOpenArgument } from '../list-open.mjs'
import { commitFetchArguments } from '../remote.mjs'
import { findProjectRoot, remoteEnv, requireConfig, runGit, today } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { requireReadableSpec } from './language.mjs'
import { locateWorkItem } from './list-open.mjs'
import { workItemIndex } from './relations.mjs'
import { writeSpecHeader } from './spec.mjs'

function fail(message) {
  console.error(message)
  process.exit(1)
}

// Records the delivery of all the work items named, or, as soon as one is refused, of none.
export function commandRecordDelivery(argumentList) {
  const ids = argumentList.map((argument) => parseOpenArgument([argument]))
  if (!ids.length || ids.includes(null)) {
    fail('Usage : atelier record-delivery <ID>… (identifiants de chantiers, par exemple FEAT-12)')
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  if (config.mode !== 'companion') {
    fail('La livraison d’un chantier ne s’enregistre qu’avec un compagnon : dans un projet, « Livré » se déduit de la branche où le chantier est livré (sa base).')
  }
  const branch = currentBranch(atelierRootOf(projectRoot, config))
  const index = workItemIndex(projectRoot, config, branch)
  const specPaths = ids.map((id) => {
    const { entry, error } = locateWorkItem(index, branch, id)
    if (error) {
      fail(error)
    }
    const specPath = join(entry.herePath, FIXED_NAMES.spec)
    requireReadableSpec(entry.here, specPath)
    const refusal = deliveryRefusal(id, entry.here)
    if (refusal) {
      fail(refusal)
    }
    return specPath
  })
  for (const specPath of specPaths) {
    writeSpecHeader(specPath, { delivered_at: today() })
    console.log(specPath)
  }
}

// ---------- Proof by git ----------

// Time limit of the whole search of the proofs, the request of the absent commits included.
const PROOF_LIMIT_MS = 10000

// Most requests of absent commits to the remote: git may name a single unknown commit per refused request.
const MAX_COMMIT_FETCHES = 8

const inputLines = (lines) => lines.map((line) => `${line}\n`).join('')

// Git in `directory` until the deadline, `limitMs` from now: (arguments, standard input, environment) →
// { output, error, cause }, `cause` being null, 'timeout' or 'git-failed', `output` what git printed even
// then, and `error` its error output.
function gitWithin(directory, limitMs) {
  const deadline = performance.now() + limitMs
  return (gitArguments, input, env) => {
    // Never 0, which would mean no limit.
    const timeout = Math.ceil(deadline - performance.now())
    if (timeout <= 0) {
      return { output: '', error: '', cause: 'timeout' }
    }
    const result = runGit(directory, gitArguments, { env, input, timeout, maxBuffer: 256 * 1024 * 1024 })
    const printed = { output: result.stdout ?? '', error: result.stderr ?? '' }
    if (result.error?.code === 'ETIMEDOUT') {
      return { ...printed, cause: 'timeout' }
    }
    return { ...printed, cause: result.error || result.status !== 0 ? 'git-failed' : null }
  }
}

// A git command, read or request, that stops the search: its cause is the one of the proofs not given yet.
class SearchCut extends Error {
  constructor(cause) {
    super(cause)
    this.proofCause = cause
  }
}

// Simulates the merges of `lots` ([{ id, tree, pair }]): the first state of every work item, then the
// other states of those not proven yet. A state without any history in common with the reviewed commit
// is merged like the others: refused by git, it would stop the simulations of all the work items.
function simulate(run, lots) {
  const merge = (simulations) => run(['merge-tree', '--stdin', '--no-messages', '--allow-unrelated-histories'], inputLines(simulations.map(({ pair }) => pair)))
  const first = lots.map((simulations) => simulations[0])
  let { output, cause } = merge(first)
  const firstProofs = proofsFromSimulations(first, output)
  const others = lots.flatMap((simulations) => simulations.slice(1)).filter(({ id }) => firstProofs.get(id).code !== 'proven')
  if (!cause && others.length) {
    const answer = merge(others)
    output += answer.output
    cause = answer.cause
  }
  return proofsFromSimulations([...first, ...others], output, cause ?? undefined)
}

// The reading of git by `run` that stops the search when it does not end.
const readerOf = (run) => (gitArguments, input) => {
  const { output, cause } = run(gitArguments, input)
  if (cause) {
    throw new SearchCut(cause)
  }
  return output
}

// Asks `remote` for `commits`, absent from the clone, by `run` in the project `projectRoot`. A refusal fails
// the whole request: the commits it cites are left out and the others asked again. Stops the search at the
// deadline; any other failure leaves the commits absent.
function fetchCommits(run, projectRoot, remote, commits) {
  const env = remoteEnv(projectRoot)
  let asked = commits
  for (let request = 0; request < MAX_COMMIT_FETCHES && asked.length; request += 1) {
    const { error, cause } = run(commitFetchArguments(remote, asked), undefined, env)
    if (cause === 'timeout') {
      throw new SearchCut(cause)
    }
    if (!cause) {
      return
    }
    const others = commitsNotCited(asked, error)
    // A failure that cites none of them would only happen again.
    if (others.length === asked.length) {
      return
    }
    asked = others
  }
}

// Asks git for the reference branch and the reviewed commits of `pending`, those it lacks being first given
// to `fetchAbsent` (absent when no remote is to be asked): { tip, present }, `tip` being the present state
// of the branch ({ commit, tree }) and `present` the work items whose commit is found, the others given
// their proof in `proofs`.
function findCommits(read, referenceRef, pending, proofs, fetchAbsent) {
  const commits = [referenceRef, ...pending.map(({ commit }) => commit)].map((name) => `${name}^{commit}`)
  const lookUp = () => parseBatchCheck(read(['cat-file', '--batch-check'], inputLines([`${referenceRef}^{tree}`, ...commits])))
  let [tree, tip, ...found] = lookUp()
  const absent = pending.filter((_, position) => !found[position]).map(({ commit }) => commit)
  if (absent.length && fetchAbsent) {
    fetchAbsent(absent)
    found = lookUp().slice(2)
  }
  const present = []
  pending.forEach(({ id }, position) => {
    if (found[position]) {
      present.push({ id, commit: found[position] })
    } else {
      proofs.set(id, unverifiable('commit-not-found'))
    }
  })
  return { tip: { commit: tip, tree }, present }
}

// Gives in `proofs` the answers that the graph of the commits is enough for, and returns the other work
// items of `present`, each with the merge base of its commit.
function proveByGraph(read, graph, tip, present, proofs) {
  const inReference = ancestorsOf(graph, tip)
  const based = []
  const withoutBase = []
  for (const { id, commit } of present) {
    if (inReference.has(commit)) {
      proofs.set(id, { code: 'proven' })
      continue
    }
    const base = mergeBaseOf(graph, commit, inReference)
    if (base) {
      based.push({ id, commit, base })
    } else {
      withoutBase.push(id)
    }
  }
  if (withoutBase.length) {
    const shallow = read(['rev-parse', '--is-shallow-repository']).trim() === 'true'
    for (const id of withoutBase) {
      proofs.set(id, shallow ? unverifiable('incomplete-history') : { code: 'not-proven' })
    }
  }
  return based
}

// The simulations to run for the work items of `based`, one lot each, `tip`, the present state of the
// reference branch, always being the last one tried.
function lotsToSimulate(read, graph, tip, based) {
  const diffs = read(['diff-tree', '--stdin', '-r', '-z', '--name-only', '--no-renames', '--format=%x00%H'], inputLines(based.map(({ commit, base }) => `${commit} ${base}`)))
  const filesOf = new Map(commitsWithFiles(diffs).map(({ header, files }) => [header, new Set(files)]))
  const allFiles = new Set([...filesOf.values()].flatMap((files) => [...files]))
  const simulated = based.map(({ id, commit }) => ({ id, commit, held: ancestorsOf(graph, commit) }))
  // Every state down from this one is held by all the reviewed commits: none of them is to be tried.
  const bound = newestHeldByAll(graph, tip.commit, simulated.map(({ held }) => held))
  const revisions = bound ? [tip.commit, `^${bound}`] : [tip.commit]
  const log = read(
    ['--literal-pathspecs', 'log', '--first-parent', '--diff-merges=first-parent', '--no-renames', '--no-show-signature', '--name-only', '-z', '--format=%x00%H %T', ...revisions, '--stdin'],
    inputLines(['--', ...allFiles]),
  )
  const history = commitsWithFiles(log).reverse().map(({ header, files }) => {
    const [commit, tree] = header.split(' ')
    return { commit, tree, files }
  })

  return simulated.map(({ id, commit, held }) => {
    const states = statesToTry(history, held, filesOf.get(commit) ?? new Set())
    if (states.at(-1)?.commit !== tip.commit) {
      states.push(tip)
    }
    return states.map((state) => ({ id, tree: state.tree, pair: `${state.commit} ${commit}` }))
  })
}

// Fills `proofs` with the answer of git for every work item of `pending` ([{ id, commit }]), in a number
// of git processes that does not grow with them (ADR 0077), the requests of absent commits being bounded.
// Called once for each ref, with the work items for which it is the branch where it is delivered.
function seekProofs(run, referenceRef, pending, proofs, fetchAbsent) {
  const read = readerOf(run)
  const { tip, present } = findCommits(read, referenceRef, pending, proofs, fetchAbsent)
  if (!present.length) {
    return
  }
  const graph = parseGraph(read(['rev-list', '--parents', '--stdin'], inputLines([tip.commit, ...present.map(({ commit }) => commit)])))
  const based = proveByGraph(read, graph, tip.commit, present, proofs)
  if (!based.length) {
    return
  }
  for (const [id, proof] of simulate(run, lotsToSimulate(read, graph, tip, based))) {
    proofs.set(id, proof)
  }
}

// The proofs of delivery of the work items of `versions` ([{ id, data }]) that await one, sought in the
// project `projectRoot`: Map id → { code: 'proven' | 'not-proven' } or { code: 'unverifiable', cause }.
// `referenceRef` is the full ref of the reference branch, undefined when unknown; `proofRefOf(version)`,
// when given, says for each work item the branch where it is delivered, null when its base is gone; `remote`,
// the one asked for the reviewed commits absent from the clone, null or undefined to ask none. Never throws
// for git: after `limitMs`, or a failure of git, the proofs already given stand and the others are unverifiable.
export function deliveryProofs(projectRoot, versions, { referenceRef, proofRefOf = () => referenceRef, remote, limitMs = PROOF_LIMIT_MS }) {
  const proofs = new Map()
  const pending = []
  for (const version of versions.filter(({ data }) => awaitsProof(data))) {
    const { id, data } = version
    const ref = proofRefOf(version)
    if (ref === null) {
      proofs.set(id, unverifiable('base-not-found'))
    } else if (!isFullHash(data.reviewed_commit)) {
      // Checked before the commit reaches git.
      proofs.set(id, unverifiable('commit-not-found'))
    } else if (!ref) {
      proofs.set(id, unverifiable('no-reference-branch'))
    } else {
      pending.push({ id, commit: data.reviewed_commit, ref })
    }
  }
  if (!pending.length) {
    return proofs
  }
  try {
    const run = gitWithin(projectRoot, limitMs)
    const fetchAbsent = remote ? (commits) => fetchCommits(run, projectRoot, remote, commits) : null
    for (const [ref, lot] of Map.groupBy(pending, ({ ref }) => ref)) {
      seekProofs(run, ref, lot, proofs, fetchAbsent)
    }
  } catch (error) {
    if (!(error instanceof SearchCut)) {
      throw error
    }
    for (const { id } of pending.filter(({ id }) => !proofs.has(id))) {
      proofs.set(id, unverifiable(error.proofCause))
    }
  }
  return proofs
}
