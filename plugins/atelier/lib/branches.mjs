// Verdict on the local branches (`atelier branches`): pure functions over facts given as data, no
// access to the disk or git. The facts are read by lib/cli/branches.mjs.

import { WORK_ITEM_TYPES } from './common.mjs'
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

// branch = { name, worktree, candidates, status, contained, delivery }, context = { reference,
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

  // Rule 9: a file differs from the merge commit.
  if (delivery.differingFiles.length > 0) {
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
  for (const name of names) {
    const judgment = judgments.find((candidate) => candidate.name === name)
    if (!judgment) refused.push({ name, reason: 'unknown', text: 'branche inexistante' })
    else if (judgment.verdict === 'kept') refused.push({ name, reason: judgment.reason, text: judgment.text })
    else targets.push(judgment)
  }
  return { targets, refused }
}
