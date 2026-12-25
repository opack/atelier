// Next step of the process for the active work item, shown by status and the session start hook.
// Pure functions: no access to the disk, git or the environment.

import { FIXED_NAMES } from './common.mjs'
import { isReviewExempt } from './close.mjs'
import { hasIntegrationBranch } from './integration.mjs'
import { noActiveWorkItemMessage } from './pointer.mjs'
import { hasTrace, reviewTraceRefusal } from './review-traces.mjs'
import { sliceLabel, sliceState, WORK_ITEM_REVIEW } from './slices.mjs'
import { declaredSliceTdd, effectiveTdd, numberedSlice, testDrivenPhase } from './tdd.mjs'

// ---------- Next step ----------

// The commands of the steps of the process; labels name the commands through these constants,
// and each branch gives its command explicitly.
export const STEP_COMMANDS = {
  sign: '/atelier:sign',
  plan: '/atelier:plan',
  writeTests: '/atelier:write-tests',
  build: '/atelier:build',
  review: '/atelier:review',
  close: '/atelier:close',
  new: '/atelier:new',
  init: '/atelier:init',
}

// A next step: its label and the step command it proposes (null when it is not a step command).
const action = (step, command = null) => ({ step, command })

// Whether a signed work item of this type still lacks its plan: FEAT, REF and EPIC are designed
// before being built.
export function needsPlan(type, files) {
  return ['FEAT', 'REF', 'EPIC'].includes(String(type ?? '').toUpperCase()) && !files.includes(FIXED_NAMES.plan)
}

// `review` is the state of the review ('none', 'current' or 'stale'), computed by the command.
// `children` are the direct children of an EPIC, as { id, closed } (see describeRelation).
// `codeCommitted` is true when files outside the work item folder were committed in the
// current slice (what atelier writes for another work item left out, see withoutAtelierWrites;
// in TDD: tests excluded, since the freeze of its tests until the slice is validated), false when not, null when
// unknown (see codeCommittedMatters). It is also true for a slice declared without code deliverable
// that delivered a document of its work item folder.
// `candidates` are the work items declaring the branch when none is active (see resolveActiveWorkItem).
// Returns { step, command }: the label of the next step and the step command it proposes, or null
// when the next step is not a step command.
// Every new branch (`return`) here and in phaseStep needs its case in the `CASES` table of
// test/next-step-command.test.mjs.
export function nextAction(workItem, review = 'none', children = [], codeCommitted = null, candidates = [], branch = undefined) {
  if (!workItem) {
    return action(noActiveWorkItemMessage(candidates, branch))
  }
  if (!workItem.directory || !workItem.spec) {
    return action(`Pas de spec pour ${workItem.id}. Ouvrir le chantier : ${STEP_COMMANDS.new}`, STEP_COMMANDS.new)
  }
  const status = workItem.spec.data.status ?? 'draft'
  const type = (workItem.spec.data.type ?? '').toUpperCase()
  if (status === 'done') {
    return action('Chantier clôturé. Ouvrir la PR si ce n’est pas fait.')
  }
  if (status === 'abandoned') {
    return action('Chantier abandonné.')
  }
  if (status !== 'signed') {
    return action(hasTrace(workItem.spec.data, 'spec-critic')
      ? `Compléter la spec puis la signer : ${STEP_COMMANDS.sign}`
      : `Compléter la spec, la faire relire par spec-critic puis la signer : ${STEP_COMMANDS.sign}`, STEP_COMMANDS.sign)
  }
  if (needsPlan(type, workItem.files)) {
    return action(`${type === 'EPIC' ? 'Concevoir le découpage en chantiers' : 'Concevoir'} : ${STEP_COMMANDS.plan}`, STEP_COMMANDS.plan)
  }
  if (type === 'EPIC') {
    const open = children.filter((child) => !child.closed)
    if (!children.length) {
      return action(`Ouvrir les chantiers prévus au plan, rattachés par « rel_parent: ${workItem.id} » : ${STEP_COMMANDS.new}`, STEP_COMMANDS.new)
    }
    if (open.length) {
      return action(`${open.length} enfant(s) encore ouvert(s) : ${open.map((child) => child.id).join(', ')}. Les mener à terme (et ouvrir les lots restants du plan : ${STEP_COMMANDS.new}), puis clôturer l’EPIC.`)
    }
    if (!children.some((child) => child.status === 'done')) {
      return action('Tous les enfants sont clos, aucun n’est done : la vision n’a pas été réalisée. Abandonner l’EPIC : atelier set-status abandoned')
    }
    if (hasIntegrationBranch(workItem.spec.data) && review !== 'current') {
      return action(review === 'stale'
        ? `Tous les enfants sont clos, mais l’EPIC a changé depuis la revue d’ensemble (code ou spec) : la refaire : ${STEP_COMMANDS.review}`
        : `Tous les enfants sont clos : revue d’ensemble de l’EPIC (cohérence entre lots, AC globaux, résolutions de conflits) : ${STEP_COMMANDS.review}`, STEP_COMMANDS.review)
    }
    return action(`Tous les enfants sont clos : clôturer l’EPIC (bilan prévu / réalisé) : ${STEP_COMMANDS.close}`, STEP_COMMANDS.close)
  }
  const { model, slice, sliceCount } = sliceState(workItem)
  const implemented = review === 'none' && codeCommitted === true
  if (model === 'sliced' && slice !== WORK_ITEM_REVIEW) {
    const inSlice = phaseStep(workItem, 'none', implemented)
    return action(`${sliceLabel(slice, sliceCount)} : ${inSlice.step}`, inSlice.command)
  }
  if (model === 'sliced' && review === 'none' && testDrivenPhase(workItem) !== 'writing-tests') {
    return action(`Revue du chantier : faire relire l’ensemble : ${STEP_COMMANDS.review}`, STEP_COMMANDS.review)
  }
  return phaseStep(workItem, review, implemented)
}

// Label of nextAction (same arguments).
export function nextStep(...args) {
  return nextAction(...args).step
}

// Whether the code committed in the current slice can change the next step, so whether the
// command has to compute it: a signed work item (not an EPIC), tests frozen if in TDD, a slice in
// progress (not the review of the whole work item) and no review recorded.
export function codeCommittedMatters(workItem, review) {
  const data = workItem?.spec?.data
  if (!data || data.status !== 'signed' || (data.type ?? '').toUpperCase() === 'EPIC') {
    return false
  }
  return review === 'none' && testDrivenPhase(workItem) !== 'writing-tests' && sliceState(workItem).slice !== WORK_ITEM_REVIEW
}

// Whether the current numbered slice of a work item with several slices is declared without TDD.
function sliceWithoutTdd(workItem) {
  return numberedSlice(workItem) !== null && declaredSliceTdd(workItem.spec.data.slice_tdd) === 'no'
}

// Next step of the current phase (tests, build, review, close), for a slice or the work item.
// Every new branch needs its case in `CASES` (test/next-step-command.test.mjs).
// `implemented`: code was committed in the slice and no review covers it.
function phaseStep(workItem, review = 'none', implemented = false) {
  const phase = testDrivenPhase(workItem)
  if (phase === 'writing-tests') {
    const testReviewHint = hasTrace(workItem.spec.data, 'test-reviewer') ? '' : ', les faire relire par test-reviewer'
    return action(`Tests d’abord : écrire les tests, vérifier qu’ils échouent${testReviewHint}, les commiter (aucune implémentation) : ${STEP_COMMANDS.writeTests}`, STEP_COMMANDS.writeTests)
  }
  const buildBase = phase === 'implementing'
    ? 'Implémenter jusqu’à ce que tous les tests passent, sans modifier les tests'
    : `Implémenter (sans TDD pour ${sliceWithoutTdd(workItem) ? 'cette tranche' : 'ce chantier'})`
  const buildLabel = (overfitHint) => `${buildBase}${overfitHint}, puis commiter : ${STEP_COMMANDS.build}`
  const build = buildLabel('')
  const resume = `(ou reprendre ${STEP_COMMANDS.build} si elle n’est pas finie)`
  // In TDD, the slice (not the review of the whole work item) needs the overfit-checker pass before its review,
  // under the same rule as set-reviewed (effective TDD of the slice).
  const overfitMissing = reviewTraceRefusal(workItem, effectiveTdd(workItem) === 'yes') !== null
  if (isReviewExempt(workItem)) {
    return implemented
      ? action(`Implémentation commitée : clôturer : ${STEP_COMMANDS.close} ${resume}`, STEP_COMMANDS.close)
      : action(`${build} ; ensuite clôturer : ${STEP_COMMANDS.close}`, STEP_COMMANDS.build)
  }
  if (review === 'current') {
    return action(`Revue à jour : clôturer (bilan, verdict) : ${STEP_COMMANDS.close}`, STEP_COMMANDS.close)
  }
  if (review === 'stale') {
    if (overfitMissing) {
      return action(`Le code ou la spec a changé depuis la revue : faire vérifier l’implémentation par overfit-checker (${STEP_COMMANDS.build}), puis refaire relire : ${STEP_COMMANDS.review}`, STEP_COMMANDS.build)
    }
    return action(`Le code ou la spec a changé depuis la revue : refaire relire : ${STEP_COMMANDS.review}`, STEP_COMMANDS.review)
  }
  if (implemented && overfitMissing) {
    return action(`Implémentation commitée : faire vérifier par overfit-checker (${STEP_COMMANDS.build}), puis faire relire : ${STEP_COMMANDS.review}`, STEP_COMMANDS.build)
  }
  if (implemented) {
    return action(`Implémentation commitée : faire relire : ${STEP_COMMANDS.review} ${resume}`, STEP_COMMANDS.review)
  }
  // In the implementing phase, the overfit-checker pass is named before the commit.
  const reviewBuild = phase === 'implementing' && overfitMissing ? buildLabel(', faire vérifier par overfit-checker') : build
  return action(`${reviewBuild} ; ensuite faire relire : ${STEP_COMMANDS.review}`, STEP_COMMANDS.build)
}

// Next step when the documents of the active work item cannot be read: `cause` says what to correct.
export function unreadableStep(cause) {
  return action(cause)
}

// Next step when the companion repository of the project is unusable (see decideRoots).
export function companionProblemStep() {
  return action(`Compagnon inutilisable : le corriger ou le configurer : ${STEP_COMMANDS.init}`, STEP_COMMANDS.init)
}
