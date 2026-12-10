// Verdict on the local branches (`atelier branches`): pure functions over facts given as data, no
// access to the disk or git. The facts are read by lib/cli/branches.mjs.

import { WORK_ITEM_TYPES, shortRefName, specStatus } from './common.mjs'
import { branchNameIdentifiers } from './identifiers.mjs'

export const BRANCH_VERDICTS = ['deletable', 'manual', 'kept']

// Closed list of reason codes: one per outcome of a rule, in the order of the rules.
export const BRANCH_REASON_CODES = [
  'reference-branch',
  'default-branch',
  'current-branch',
  'worktree',
  'worktree-prunable',
  'ambiguous-work-item',
  'no-work-item-contained',
  'no-work-item',
  'work-item-absent',
  'work-item-abandoned',
  'work-item-open',
  'history-incomplete',
  'content-differs',
  'delivered-upstream',
  'delivered',
]

// Candidate work items of a branch: those whose `branch:` names it, otherwise those whose identifier
// is read in its name (work item types of atelier only). referenceWorkItems: [{ id, branch }].
export function workItemOfBranch(name, referenceWorkItems) {
  const named = referenceWorkItems.filter((item) => item.branch === name).map((item) => item.id)
  if (named.length > 0) return { candidates: [...new Set(named)] }
  const read = identifiersInName(name).filter((id) => WORK_ITEM_TYPES.includes(id.split('-')[0]))
  return { candidates: [...new Set(read)] }
}

// branchNameIdentifiers reads an identifier at the start of the name or after a `/` (case-insensitive).
// Each segment after a `-` is read too, so that `feat/FEAT-4-FIX-9-x` yields both identifiers, but only
// when the whole type is in capitals as atelier writes it (`FIX-9`, not `Fix-9`): a word of the slug is
// never a work item.
function identifiersInName(name) {
  const afterDash = [...name.matchAll(/-/g)]
    .map((match) => name.slice(match.index + 1))
    .filter((segment) => /^[A-Z]{2,6}-\d+(?:-|$)/.test(segment))
    .flatMap((segment) => branchNameIdentifiers(segment))
    .filter((id, i, all) => all.indexOf(id) === i)
  return [...branchNameIdentifiers(name), ...afterDash]
}

const verdictOf = (branch, verdict, reason, text) => ({ name: branch.name, verdict, reason, text })

// branch = { name, worktree, candidates, status, contained, delivery, upstream, upstreamDelivery }
// (`upstream`: { name, gone, ahead } or null; `upstreamDelivery`: the content comparison applied to the
// remote branch, { commit, base, differingFiles } or null when not computed), context = { reference,
// defaultBranch, currentBranch } → { name, verdict, reason, text }. The first rule that applies wins.
export function judgeBranch(branch, context) {
  const kept = (reason, text) => verdictOf(branch, 'kept', reason, text)

  // Rule 1: protected branches.
  if (branch.name === context.reference) return kept('reference-branch', 'branche de référence')
  if (branch.name === context.defaultBranch) return kept('default-branch', 'branche par défaut')
  if (branch.name === context.currentBranch) return kept('current-branch', 'branche courante')

  // Rule 2: checked out in a worktree.
  if (branch.worktree) {
    const { path, prunable } = branch.worktree
    return prunable
      ? kept('worktree-prunable', `extraite dans le worktree ${path}, prunable (dossier disparu)`)
      : kept('worktree', `extraite dans le worktree ${path}`)
  }

  // Rule 3: ambiguous work item.
  if (branch.candidates.length > 1) {
    return kept('ambiguous-work-item', `chantier ambigu, candidats : ${branch.candidates.join(', ')}`)
  }

  // Rule 4: no recognizable work item.
  if (branch.candidates.length === 0) {
    return branch.contained
      ? verdictOf(branch, 'deletable', 'no-work-item-contained', 'sans chantier, dernier commit contenu dans la branche de référence')
      : kept('no-work-item', 'sans chantier, dernier commit absent de la branche de référence')
  }

  // Rule 5: work item absent from the reference branch.
  if (branch.status == null) return kept('work-item-absent', 'chantier absent de la branche de référence')

  // Rule 6: abandoned work item.
  if (branch.status === 'abandoned') {
    return verdictOf(branch, 'manual', 'work-item-abandoned', 'chantier abandonné : la branche garde la trace du chantier écarté')
  }

  // Rule 7: open work item.
  if (branch.status !== 'done') return kept('work-item-open', `chantier ${branch.status} sur la branche de référence`)

  // Rule 8: merge commit or common base not found.
  const delivery = branch.delivery
  if (!delivery?.commit || !delivery?.base) {
    return kept('history-incomplete', 'historique incomplet : commit de fusion ou base commune introuvable')
  }

  // Rule 9: a file differs from the merge commit, unless the branch is only behind its remote branch
  // (its last commit is an ancestor of it) and that remote branch passes the comparison itself (ADR 0029).
  if (delivery.differingFiles.length > 0) {
    const { upstream, upstreamDelivery } = branch
    if (upstream && !upstream.gone && upstream.ahead === 0 && upstreamDelivery?.commit && upstreamDelivery.base && upstreamDelivery.differingFiles?.length === 0) {
      return verdictOf(branch, 'deletable', 'delivered-upstream', `livrée par sa distante ${upstream.name} dans ${upstreamDelivery.commit}`)
    }
    return kept('content-differs', `fichiers différents du commit de fusion : ${delivery.differingFiles.join(', ')}`)
  }

  // Rule 10: delivered.
  return verdictOf(branch, 'deletable', 'delivered', `livrée dans ${delivery.commit}`)
}

// Judgments sorted by verdict (deletable, manual, kept), then by name.
export function sortJudgments(judgments) {
  const rank = (judgment) => BRANCH_VERDICTS.indexOf(judgment.verdict)
  return judgments.toSorted((a, b) => rank(a) - rank(b) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
}

// Branches to delete → { targets, refused }. Without names: the deletable ones only. With names: the
// named branches, deletable or manual; a named branch that is kept or unknown goes to `refused`
// (all-or-nothing refusal and the choice of `-d` or `-D` belong to the deletion itself).
export function deletionTargets(judgments, names) {
  if (names.length === 0) return { targets: judgments.filter(({ verdict }) => verdict === 'deletable'), refused: [] }
  const targets = []
  const refused = []
  for (const name of new Set(names)) {
    const judgment = judgments.find((candidate) => candidate.name === name)
    if (!judgment) refused.push({ name, reason: 'unknown', text: 'branche inexistante' })
    else if (judgment.verdict === 'kept') refused.push({ name, reason: judgment.reason, text: judgment.text })
    else targets.push(judgment)
  }
  return { targets, refused }
}

// ---------- Facts read from git, assembled into the result of `atelier branches` ----------

export const BRANCHES_SCHEMA_VERSION = 1

// Local branches printed by `git for-each-ref --format=%(refname)%00%(upstream:short)%00%(upstream:track)%00%(upstream)
// refs/heads` → [{ name, upstream: null | { name, gone, ahead }, upstreamRef? }]. `ahead` is the number of
// commits not pushed (0 when none), null when the remote branch is gone. `upstreamRef` is the full ref of
// the upstream (`refs/remotes/…` or `refs/heads/…`), internal: never part of the JSON `upstream`.
export function parseLocalBranches(output) {
  return output.split('\n').filter(Boolean).map((line) => {
    const [ref, upstream, track = '', upstreamRef = ''] = line.split('\0')
    const gone = track.includes('gone')
    const ahead = Number(track.match(/ahead (\d+)/)?.[1] ?? 0)
    const parsed = { name: shortRefName(ref), upstream: upstream ? { name: upstream, gone, ahead: gone ? null : ahead } : null }
    return upstream && upstreamRef ? { ...parsed, upstreamRef } : parsed
  })
}

// Worktrees printed by `git worktree list --porcelain` → [{ path, branch (short name or null),
// prunable }].
export function parseWorktrees(output) {
  return output.split(/\r?\n\r?\n/).map((block) => block.split(/\r?\n/)).flatMap((fields) => {
    const path = fields.find((field) => field.startsWith('worktree '))?.slice('worktree '.length)
    if (!path) return []
    const ref = fields.find((field) => field.startsWith('branch '))?.slice('branch '.length)
    return [{ path, branch: ref ? shortRefName(ref) : null, prunable: fields.some((field) => field === 'prunable' || field.startsWith('prunable ')) }]
  })
}

// Remote whose branch the reference branch is: the longest of `remotes` that opens `reference`
// (`origin/main` → `origin`); null when the reference is local (`isRemoteRef` false) or no remote fits.
export function remoteOfReference(reference, remotes, isRemoteRef) {
  if (!isRemoteRef) return null
  return remotes.filter((remote) => reference.startsWith(`${remote}/`)).toSorted((a, b) => b.length - a.length)[0] ?? null
}

// Inputs of the verdict for each local branch: { name, worktree, candidates, status, contained, upstream }.
// `referenceItems`: [{ id, branch, status }] of the work items of the reference branch (status already
// normalized, `draft` when the spec states none); `contained`: names of the branches whose last commit is
// in the reference branch.
export function branchInputs({ locals, worktrees, referenceItems, contained }) {
  const checkedOut = new Map(worktrees.filter(({ branch }) => branch).map(({ branch, path, prunable }) => [branch, { path, prunable }]))
  const statuses = new Map(referenceItems.map(({ id, status }) => [id, status]))
  const containedNames = new Set(contained)
  return locals.map(({ name, upstream, upstreamRef }) => {
    const { candidates } = workItemOfBranch(name, referenceItems)
    const status = candidates.length === 1 ? statuses.get(candidates[0]) ?? null : null
    return { name, upstream, upstreamRef, worktree: checkedOut.get(name) ?? null, candidates, status, contained: containedNames.has(name) }
  })
}

// Status of a work item of the reference branch from its projected entry: normalized (`draft` by
// default), never the raw header status.
export const referenceStatus = (header) => specStatus({ data: header })

// Branches whose verdict needs the merge commit and the content comparison: a single `done` work item
// and none of the protections of rules 1 and 2 (those are judged without it).
export function needsDelivery(input, context) {
  return input.candidates.length === 1 && input.status === 'done' && !input.worktree
    && ![context.reference, context.defaultBranch, context.currentBranch].includes(input.name)
}

// Branches whose remote branch may prove the delivery: the content differs from the merge commit, and the
// remote branch exists and holds the last commit of the branch (`ahead` 0). `deliveries`: Map name →
// delivery of the branch.
export function needsUpstreamDelivery(input, deliveries) {
  const { upstream } = input
  return Boolean(upstream && !upstream.gone && upstream.ahead === 0 && deliveries.get(input.name)?.differingFiles?.length > 0)
}

// Entries of the result, judged and sorted. `deliveries`: Map name → delivery of the branch;
// `upstreamDeliveries`: Map name → delivery of its remote branch (only the branches that need it).
export function branchEntries(inputs, deliveries, context, upstreamDeliveries = new Map()) {
  const entries = inputs.map((input) => {
    const judgment = judgeBranch({ ...input, delivery: deliveries.get(input.name) ?? null, upstreamDelivery: upstreamDeliveries.get(input.name) ?? null }, context)
    return {
      name: input.name,
      workItem: input.candidates.length === 1 ? { id: input.candidates[0], status: input.status } : null,
      verdict: judgment.verdict,
      reason: judgment.reason,
      text: judgment.text,
      upstream: input.upstream,
    }
  })
  return sortJudgments(entries)
}

// Result of `atelier branches --json` (contract in types/branches.d.ts).
export function branchesResult({ referenceBranch = null, remote = null, prunableWorktrees = [], branches = [], unavailable = null }) {
  return { schemaVersion: BRANCHES_SCHEMA_VERSION, referenceBranch, remote, prunableWorktrees, branches, unavailable }
}

// Explanation of an unavailable command; `candidateNames`: the names tried for the reference branch.
export function unavailableText(reason, candidateNames) {
  if (reason === 'no-reference') {
    return `La branche de référence est introuvable (ni ${candidateNames.join(', ni ')}) : les branches ne peuvent pas être jugées.`
  }
  return 'Le projet est suivi par un dépôt compagnon : le commit qui clôt un chantier y vit, sans base commune avec les branches du projet, donc les branches ne peuvent pas être jugées.'
}

const VERDICT_LABELS = { deletable: 'supprimable', manual: 'supprimable à la main', kept: 'gardée' }

// ---------- Deletion (`atelier branches --delete`) ----------

// `git branch` flag of a deletion: `-d` (git checks the merge itself) for a branch without work item
// whose last commit is in the reference branch, `-D` only for rules 6, 9 and 10 (deletable by hand,
// delivered by its remote branch, or delivered). Closed table: any other reason throws, so that no
// new reason gets `-D` by default.
const DELETION_FLAGS = { 'no-work-item-contained': '-d', delivered: '-D', 'delivered-upstream': '-D', 'work-item-abandoned': '-D' }
export function deletionFlag(judgment) {
  const flag = DELETION_FLAGS[judgment.reason]
  if (!flag) throw new Error(`Raison de suppression inconnue : ${judgment.reason}`)
  return flag
}

// First line of the error printed by git, without its `error: ` prefix.
export const gitErrorLine = (stderr) => (stderr ?? '').split(/\r?\n/)[0].replace(/^error: /, '').trim()

// Result of `--delete`: the entries of `result` with `deleted`, `error` and `commit` (short hash of the
// deleted branch, null otherwise), and `refused`.
// outcomes: Map name → { deleted, error, commit }.
export function deletionResult(result, outcomes, refused) {
  const branches = result.branches.map((branch) => ({ ...branch, ...(outcomes.get(branch.name) ?? { deleted: false, error: null, commit: null }) }))
  return { ...result, branches, refused }
}

// Text output of `--delete`: one line per deleted branch (with the commit it pointed to, from `commit`,
// to restore it by `git branch <name> <commit>`), per branch git refused, per refused name.
export function formatDeletion(result) {
  const lines = []
  for (const { name, deleted, error, commit } of result.branches) {
    if (deleted) lines.push(commit ? `supprimée : ${name} (était ${commit})` : `supprimée : ${name}`)
    else if (error) lines.push(`non supprimée : ${name} : ${error}`)
  }
  for (const { name, text } of result.refused) lines.push(`refusée : ${name} : ${text}`)
  if (result.refused.length > 0) lines.push("Rien n'a été supprimé.")
  if (result.refused.length === 0 && lines.length === 0) lines.push('Aucune branche supprimable.')
  return lines.join('\n')
}

function upstreamNote(upstream) {
  if (!upstream) return ''
  if (upstream.gone) return ` [distante ${upstream.name} supprimée]`
  return upstream.ahead > 0 ? ` [${upstream.ahead} commit${upstream.ahead > 1 ? 's' : ''} non poussé${upstream.ahead > 1 ? 's' : ''} sur ${upstream.name}]` : ''
}

// Text output: one line per branch, in the order of the result.
export function formatBranches(result) {
  const lines = [`Branche de référence : ${result.referenceBranch}`]
  for (const { name, workItem, verdict, text, upstream } of result.branches) {
    const item = workItem ? ` ${workItem.id}${workItem.status ? ` (${workItem.status})` : ''}` : ''
    lines.push(`${VERDICT_LABELS[verdict]} : ${name}${item} : ${text}${upstreamNote(upstream)}`)
  }
  if (!result.branches.some(({ verdict }) => verdict === 'deletable')) {
    lines.push('Aucune branche supprimable.')
  }
  if (result.prunableWorktrees.length) {
    lines.push(`Worktrees prunables (dossier disparu) : ${result.prunableWorktrees.join(', ')}`)
  }
  return lines.join('\n')
}
