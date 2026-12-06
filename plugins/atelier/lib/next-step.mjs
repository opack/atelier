// Next step of the process for the active work item, shown by status and the session start hook.
// Pure functions: no access to the disk, git or the environment.

import { FIXED_NAMES } from './common.mjs'
import { isReviewExempt } from './close.mjs'
import { hasIntegrationBranch } from './integration.mjs'
import { noActiveWorkItemMessage } from './pointer.mjs'
import { sliceLabel, sliceState } from './slices.mjs'
import { declaredSliceTdd, numberedSlice, testDrivenPhase } from './tdd.mjs'

// ---------- Next step ----------

// Whether a signed work item of this type still lacks its plan: FEAT, REF and EPIC are designed
// before being built.
export function needsPlan(type, files) {
  return ['FEAT', 'REF', 'EPIC'].includes(String(type ?? '').toUpperCase()) && !files.includes(FIXED_NAMES.plan)
}

// `review` is the state of the review ('none', 'current' or 'stale'), computed by the command.
// `children` are the direct children of an EPIC, as { id, closed } (see describeRelation).
// `codeCommitted` is true when files outside the work item folder were committed in the
// current slice (in TDD: since the freeze of its tests, tests excluded), false when not, null when
// unknown (see codeCommittedMatters).
// `candidates` are the work items declaring the branch when none is active (see resolveActiveWorkItem).
export function nextStep(workItem, review = 'none', children = [], codeCommitted = null, candidates = [], branch = undefined) {
  if (!workItem) {
    return noActiveWorkItemMessage(candidates, branch)
  }
  if (!workItem.directory || !workItem.spec) {
    return `Pas de spec pour ${workItem.id}. Ouvrir le chantier : /atelier:new`
  }
  const status = workItem.spec.data.status ?? 'draft'
  const type = (workItem.spec.data.type ?? '').toUpperCase()
  if (status === 'done') {
    return 'Chantier clôturé. Ouvrir la PR si ce n’est pas fait.'
  }
  if (status === 'abandoned') {
    return 'Chantier abandonné.'
  }
  if (status !== 'signed') {
    return 'Compléter la spec puis la signer : /atelier:sign'
  }
  if (needsPlan(type, workItem.files)) {
    return type === 'EPIC' ? 'Concevoir le découpage en chantiers : /atelier:plan' : 'Concevoir : /atelier:plan'
  }
  if (type === 'EPIC') {
    const open = children.filter((child) => !child.closed)
    if (!children.length) {
      return `Ouvrir les chantiers prévus au plan, rattachés par « rel_parent: ${workItem.id} » : /atelier:new`
    }
    if (open.length) {
      return `${open.length} enfant(s) encore ouvert(s) : ${open.map((child) => child.id).join(', ')}. Les mener à terme (et ouvrir les lots restants du plan : /atelier:new), puis clôturer l’EPIC.`
    }
    if (!children.some((child) => child.status === 'done')) {
      return 'Tous les enfants sont clos, aucun n’est done : la vision n’a pas été réalisée. Abandonner l’EPIC : atelier set-status abandoned'
    }
    if (hasIntegrationBranch(workItem.spec.data) && review !== 'current') {
      return review === 'stale'
        ? 'Tous les enfants sont clos, mais l’EPIC a changé depuis la revue d’ensemble (code ou spec) : la refaire : /atelier:review'
        : 'Tous les enfants sont clos : revue d’ensemble de l’EPIC (cohérence entre lots, AC globaux, résolutions de conflits) : /atelier:review'
    }
    return 'Tous les enfants sont clos : clôturer l’EPIC (bilan prévu / réalisé) : /atelier:close'
  }
  const { model, slice, sliceCount } = sliceState(workItem)
  const implemented = review === 'none' && codeCommitted === true
  if (model === 'sliced' && slice !== 'chantier') {
    return `${sliceLabel(slice, sliceCount)} : ${phaseStep(workItem, 'none', implemented)}`
  }
  if (model === 'sliced' && review === 'none' && testDrivenPhase(workItem) !== 'writing-tests') {
    return 'Revue du chantier : faire relire l’ensemble : /atelier:review'
  }
  return phaseStep(workItem, review, implemented)
}

// Whether the code committed in the current slice can change the next step, so whether the
// command has to compute it: a signed work item (not an EPIC), tests frozen if in TDD, a slice in
// progress (not the review of the whole work item) and no review recorded.
export function codeCommittedMatters(workItem, review) {
  const data = workItem?.spec?.data
  if (!data || data.status !== 'signed' || (data.type ?? '').toUpperCase() === 'EPIC') {
    return false
  }
  return review === 'none' && testDrivenPhase(workItem) !== 'writing-tests' && sliceState(workItem).slice !== 'chantier'
}

// Whether the current numbered slice of a work item with several slices is declared without TDD.
function sliceWithoutTdd(workItem) {
  return numberedSlice(workItem) !== null && declaredSliceTdd(workItem.spec.data.slice_tdd) === 'no'
}

// Next step of the current phase (tests, build, review, close), for a slice or the work item.
// `implemented`: code was committed in the slice and no review covers it.
function phaseStep(workItem, review = 'none', implemented = false) {
  const phase = testDrivenPhase(workItem)
  if (phase === 'writing-tests') {
    return 'Tests d’abord : écrire les tests, vérifier qu’ils échouent, les commiter (aucune implémentation) : /atelier:write-tests'
  }
  const build = phase === 'implementing'
    ? 'Implémenter jusqu’à ce que tous les tests passent, sans modifier les tests, puis commiter : /atelier:build'
    : `Implémenter (sans TDD pour ${sliceWithoutTdd(workItem) ? 'cette tranche' : 'ce chantier'}), puis commiter : /atelier:build`
  const resume = '(ou reprendre /atelier:build si elle n’est pas finie)'
  if (isReviewExempt(workItem)) {
    return implemented ? `Implémentation commitée : clôturer : /atelier:close ${resume}` : `${build} ; ensuite clôturer : /atelier:close`
  }
  if (review === 'current') {
    return 'Revue à jour : clôturer (bilan, verdict) : /atelier:close'
  }
  if (review === 'stale') {
    return 'Le code ou la spec a changé depuis la revue : refaire relire : /atelier:review'
  }
  if (implemented) {
    return `Implémentation commitée : faire relire : /atelier:review ${resume}`
  }
  return `${build} ; ensuite faire relire : /atelier:review`
}

// Next step when the companion repository of the project is unusable (see decideRoots).
export function companionProblemStep() {
  return 'Compagnon inutilisable : le corriger ou le configurer : /atelier:init'
}
