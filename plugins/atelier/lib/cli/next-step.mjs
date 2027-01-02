// status command and session start hook: where the active work item stands and its next step.

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { bandFooter, bandLines } from '../band.mjs'
import { FIXED_NAMES } from '../common.mjs'
import { LOCAL_SETTINGS } from '../common-code-paths.mjs'
import { companionFolderNotice, copyNotice, copyState, excludesAtelier, ignoredCompanionNotice } from '../companion.mjs'
import { excludeFilePath, localSettingsVersioned } from './companion.mjs'
import { comparablePath, companionInTree, registeredAsCompanion } from './companion-roots.mjs'
import { conventionsOf } from '../conventions.mjs'
import { codeCommittedMatters, companionProblemStep, nextAction, unreadableStep } from '../next-step.mjs'
import { forkOf, isOnBranch, unattachedWorkItems } from '../pointer.mjs'
import { hasTrace, reviewTraces } from '../review-traces.mjs'
import { CLOSED_STATUSES } from '../relations.mjs'
import { needsPlan, sliceCriteria, sliceLabel } from '../slices.mjs'
import { reducedCommandProblems } from '../checks.mjs'
import { checkSpecInHeaderLanguage } from '../spec.mjs'
import { configSupervisionProblem, supervisionInForce, supervisionLabel } from '../supervision.mjs'
import { effectiveTdd, testDrivenPhase } from '../tdd.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import { findProjectRoot, gitOutput, isAncestorOfHead, resolveConfig } from './common.mjs'
import { renderProcessResult } from './docs.mjs'
import { activeWorkItem } from './identifiers.mjs'
import { baseProblemOf, declaredEpicBranches, shownBaseOf, workItemBaseOf } from './integration.mjs'
import { readPointer, readSpecHeaders } from './pointer.mjs'
import { workItemIndex, formatRelations, needsIndex, relationsSummary } from './relations.mjs'
import { reviewSummary } from './review.mjs'
import { resumedSliceFact, sliceDeliveredFiles, slicePosition } from './slices.mjs'
import { activeLanguageInstruction, activeUnreadable, configFileLabel, configLanguageProblem, unreadableText } from './language.mjs'
import { userName } from './user.mjs'
import { versionKeyWarnings } from './version-bump.mjs'
import { readBypass } from './write-guard.mjs'

// ---------- Status and session start ----------

// The exclude file text of the working copy, or null (none to locate, or no such file).
function excludeText(projectRoot) {
  try {
    const path = excludeFilePath(projectRoot)
    return existsSync(path) ? readFileSync(path, 'utf8') : null
  } catch {
    // No exclude file to locate: nothing is excluded.
    return null
  }
}

// Whether the working copy is set up for the companion (see copyState); null outside companion mode.
// `known`: exclude text and versioned flag already read, if any.
function copyConfigured(projectRoot, roots, known = {}) {
  if (roots.mode !== 'companion') return null
  const exclude = 'exclude' in known ? known.exclude : excludeText(projectRoot)
  const settingsVersioned = known.settingsVersioned ?? localSettingsVersioned(projectRoot)
  const settingsPath = join(projectRoot, LOCAL_SETTINGS)
  let settings = null
  try {
    settings = JSON.parse(readFileSync(settingsPath, 'utf8'))
  } catch {
    // No settings, or unreadable ones: nothing is configured.
  }
  const directories = settings?.permissions?.additionalDirectories
  const normalized = { permissions: { additionalDirectories: Array.isArray(directories) ? directories.filter((path) => typeof path === 'string').map(comparablePath) : [] } }
  return copyState(exclude, normalized, comparablePath(roots.atelierRoot), settingsVersioned, companionInTree(roots))
}

// Summary of a project whose companion cannot be used: the reason, no work item.
function companionProblemSummary(projectRoot, roots, options) {
  const next = companionProblemStep()
  return {
    installed: true,
    mode: roots.mode,
    codeRoot: projectRoot,
    atelierRoot: null,
    copyConfigured: null,
    companionProblem: roots.problem,
    ignoredCompanion: null,
    branch: gitOutput(projectRoot, ['rev-parse', '--abbrev-ref', 'HEAD']),
    head: options.includes('--json') ? gitOutput(projectRoot, ['rev-parse', 'HEAD']) : null,
    workItem: null,
    nextStep: next.step,
    nextCommand: next.command,
  }
}

// Prints the status of a project whose companion cannot be used.
function printCompanionProblem(summary, options) {
  if (options.includes('--json')) {
    console.log(JSON.stringify(summary, null, 2))
  } else if (options.includes('--band')) {
    const lines = bandLines(summary)
    console.log(JSON.stringify({ lines, footer: bandFooter(lines) }))
  } else {
    console.log(`${summary.companionProblem}\nProchaine étape : ${summary.nextStep}`)
  }
}

// The folders of the JSON status (`workItem.directory`, `workItemsDirectory`, `codeReferencesDirectory`)
// are written with `/` on every system; the roots keep the form of their source (AC-2).
function slashed(path) {
  return path.replaceAll('\\', '/')
}

// The folder of the reference files at the atelier root, for the agents to read; null when absent or empty.
function codeReferencesDirectory(atelierRoot) {
  const directory = resolve(atelierRoot, FIXED_NAMES.codeReferencesDir)
  return existsSync(directory) && readdirSync(directory).length > 0 ? slashed(directory) : null
}

// Supervision of the work item for the summaries: the level in force and, apart, the problem of the
// default of the project (`supervisionDefaultProblem`); all null without a spec.
function supervisionFacts(projectRoot, config, workItem) {
  if (!workItem?.spec) {
    return { supervision: null, supervisionProblem: null, supervisionDefaultProblem: null }
  }
  const inForce = supervisionInForce(workItem.spec.data)
  return { ...inForce, supervisionDefaultProblem: configSupervisionProblem(config, configFileLabel(projectRoot, config)) }
}

const specProblemsOf = (workItem) => checkSpecInHeaderLanguage(readFileSync(join(workItem.directory, FIXED_NAMES.spec), 'utf8'))

// The slices of the work item as the summaries show them: none read for an unreadable one, and no
// slice in progress for an abandoned one, whose plan may no longer be readable.
function shownSlicePosition(workItem, unreadable) {
  if (unreadable) {
    return { slice: null, sliceCount: null, sliceTdd: null }
  }
  const position = slicePosition(workItem)
  return workItem.spec?.data.status === 'abandoned' ? { ...position, slice: null, sliceCount: null } : position
}

// The active work item and the facts its next step comes from. `indexNeeded(workItem)` says whether the
// index of all work items (every branch, the costly part) is built: the status needs it for any work item
// with relations, the session title only for an EPIC (its children give the next step). The parameter only
// sets the index built up front: the base of a child (`baseOfParent`, through the code-committed fact and the
// review facts) may still build it for a work item that has a `rel_parent`, whatever the callback says.
export function activeState(projectRoot, config, indexNeeded) {
  const { branch, workItem, source, candidates } = activeWorkItem(projectRoot, config)
  const index = workItem?.spec && indexNeeded(workItem) ? workItemIndex(projectRoot, config) : null
  const relations = index ? relationsSummary(projectRoot, config, workItem, index) : null
  // Nothing is derived from the documents of an unreadable work item: what to correct is its next step.
  const unreadable = activeUnreadable(config, workItem)
  if (unreadable) {
    const review = { reviewedCommit: null, reviewState: 'none', reviewProblems: [] }
    const next = unreadableStep(unreadableText(projectRoot, config, workItem.id, unreadable, workItem.spec.data))
    return { branch, workItem, source, candidates, index, review, relations, codeCommitted: null, next, unreadable }
  }
  const review = reviewSummary(projectRoot, config, workItem, index, shownBaseOf)
  const codeCommitted = codeCommittedFact(projectRoot, config, workItem, review.reviewState, index)
  const next = nextAction(workItem, review.reviewState, relations?.children, codeCommitted, candidates, branch)
  return { branch, workItem, source, candidates, index, review, relations, codeCommitted, next, unreadable }
}

// Reads the state of the project and of its active work item, as the JSON status: it is
// `{ installed: false }` without atelier here, and carries `companionProblem` when the companion cannot
// be used. `options`: the options of the status command (`--json` adds what only it shows).
// Shared by status and autopilot: one reading of the state.
export function readStatus(options) {
  const projectRoot = findProjectRoot()
  const { config, roots } = resolveConfig(projectRoot, { withIgnored: options.includes('--json') })
  if (roots.problem) {
    return companionProblemSummary(projectRoot, roots, options)
  }
  if (!config) {
    return { installed: false }
  }
  const { branch, workItem, source, candidates, index, review, relations, codeCommitted, next, unreadable } = activeState(projectRoot, config, needsIndex)
  const languageProblem = configLanguageProblem(projectRoot, config)
  const bypass = readBypass(projectRoot, branch)
  const base = workItem?.spec ? workItemBaseOf(projectRoot, config, workItem, index, declaredEpicBranches) : null
  if (base?.warning) {
    console.error(base.warning)
  }
  // Silent for a closed work item (its base may be deleted, ADR 0081) and an unreadable one (the next step says it).
  const isBaseShown = base && !unreadable && !CLOSED_STATUSES.includes(workItem.spec.data.status)
  const baseProblem = isBaseShown ? baseProblemOf(projectRoot, config, base) : null
  if (baseProblem) {
    console.error(baseProblem)
  }
  const summary = {
    installed: true,
    mode: roots.mode,
    codeRoot: projectRoot,
    atelierRoot: roots.atelierRoot,
    workItemsDirectory: slashed(resolve(config.atelierRoot, config.workItemsDir)),
    codeReferencesDirectory: codeReferencesDirectory(config.atelierRoot),
    // Only the JSON output carries it: neither the band nor the text read git for it.
    copyConfigured: options.includes('--json') ? copyConfigured(projectRoot, roots) : null,
    companionProblem: null,
    ignoredCompanion: roots.ignoredCompanion,
    ...(languageProblem && { languageProblem }),
    languageInstruction: activeLanguageInstruction(config, workItem),
    branch,
    // Only in the JSON output: full hash of HEAD, to write in a review section.
    head: options.includes('--json') ? gitOutput(projectRoot, ['rev-parse', 'HEAD']) : null,
    workItemSource: source,
    candidates,
    conventions: conventionsOf(config),
    workItem: workItem
      ? {
          id: workItem.id,
          directory: workItem.directory ? slashed(resolve(workItem.directory)) : null,
          title: workItem.spec?.data.title ?? null,
          type: workItem.spec?.data.type ?? null,
          status: workItem.spec?.data.status ?? null,
          ...(unreadable && { unreadable }),
          testDrivenPhase: workItem.spec && !unreadable ? testDrivenPhase(workItem) : null,
          testsCommit: workItem.spec?.data.tests_commit || null,
          ...(workItem.spec && { needsPlan: needsPlan(workItem) }),
          ...shownSlicePosition(workItem, unreadable),
          sliceCriteria: unreadable ? null : sliceCriteria(workItem),
          resumedSlice: options.includes('--json') && !unreadable ? resumedSliceFact(projectRoot, config, workItem) : null,
          ...review,
          codeCommitted,
          reviewTraces: workItem.spec ? reviewTraces(workItem.spec.data) : null,
          relations,
          fork: forkOf({ branch, header: workItem.spec?.data }),
          baseBranch: base?.branch ?? null,
          baseEpic: base?.epic ?? null,
          files: workItem.files,
          ...supervisionFacts(projectRoot, config, workItem),
          specProblems: workItem.spec ? specProblemsOf(workItem) : [],
        }
      : null,
    checksProblems: reducedCommandProblems(config),
    versionProblems: versionKeyWarnings(projectRoot, config),
    bypass,
    nextStep: next.step,
    nextCommand: next.command,
  }
  return summary
}

export function commandStatus(options) {
  const summary = readStatus(options)
  if (!summary.installed) {
    console.log(options.includes('--band') ? JSON.stringify({ lines: [], footer: '' }) : JSON.stringify(summary))
    return
  }
  if (summary.companionProblem) {
    printCompanionProblem(summary, options)
    return
  }
  if (options.includes('--json')) {
    // Added here, not in readStatus: only the skills need the name.
    console.log(JSON.stringify({ ...summary, userName: userName() }, null, 2))
    return
  }
  if (options.includes('--band')) {
    const lines = bandLines(summary)
    console.log(JSON.stringify({ lines, footer: bandFooter(lines) }))
    return
  }
  console.log(formatStatus(summary))
}

function formatStatus(summary) {
  const lines = [`Branche : ${summary.branch ?? '(aucune)'}`]
  if (summary.workItem) {
    const { id, title, type, status, files, specProblems, supervisionProblem, supervisionDefaultProblem } = summary.workItem
    const bySource = summary.workItemSource === 'header' ? ' (par `branch:`)' : ''
    lines.push(`Chantier : ${id}${title ? ` — ${title}` : ''} (${type ?? '?'}, ${status ?? 'pas de spec'})${bySource}`)
    lines.push(`Documents : ${files.length ? files.join(', ') : 'aucun'}`)
    const level = supervisionLabel(summary.workItem)
    if (level) {
      lines.push(level)
    }
    for (const problem of [supervisionProblem, supervisionDefaultProblem]) {
      if (problem) {
        lines.push(problem)
      }
    }
    if (summary.workItem.fork) {
      lines.push(`Fork : le \`branch:\` de ce chantier est ${summary.workItem.fork.branch}, pas la branche courante.`)
    }
    if (summary.workItem.relations) {
      lines.push(...formatRelations(summary.workItem.relations))
    }
    const phaseLabels = {
      'writing-tests': 'tests d’abord — aucune implémentation tant que les tests ne sont pas commités',
      implementing: 'implémentation — tests figés, ne pas les modifier',
    }
    const { slice, sliceCount, sliceTdd } = summary.workItem
    if (sliceTdd) {
      const tddLabel = `${VOCABULARY.plan.tdd} : ${sliceTdd === 'yes' ? VOCABULARY.plan.yes : VOCABULARY.plan.no}`
      if (typeof slice === 'number') {
        lines.push(`${sliceLabel(slice, sliceCount)} : ${tddLabel}`)
      } else if (slice === null) {
        // A single slice: at the review of the whole work item, `slice` is not null.
        lines.push(tddLabel)
      }
    }
    if (typeof slice === 'number' && slice > sliceCount) {
      lines.push(`Tranche ${slice} absente du plan : la revue de la tranche mène à la revue du chantier.`)
    }
    if (status === 'signed' && phaseLabels[summary.workItem.testDrivenPhase]) {
      lines.push(`Phase TDD : ${phaseLabels[summary.workItem.testDrivenPhase]}`)
    }
    const { reviewedCommit, reviewState: state, reviewProblems: problems = [] } = summary.workItem
    if (reviewedCommit) {
      lines.push(state === 'current'
        ? `Revue : commit ${reviewedCommit.slice(0, 7)}, à jour (aucun code à relire depuis)`
        : `Revue : commit ${reviewedCommit.slice(0, 7)}, obsolète\n${problems.map((problem) => `  - ${problem}`).join('\n')}`)
    }
    if (status !== 'signed' && status !== 'done' && specProblems.length) {
      lines.push(`À compléter dans la spec : ${specProblems.length} point(s)`)
    }
  }
  lines.push(...(summary.checksProblems ?? []), ...(summary.versionProblems ?? []))
  if (summary.languageProblem) {
    lines.push(summary.languageProblem)
  }
  if (summary.bypass) {
    lines.push(`⚠️ Débrayage actif depuis ${summary.bypass.at} : ${summary.bypass.reason}. Chantier à mener après coup (/atelier:new).`)
  }
  lines.push(`Prochaine étape : ${summary.nextStep}`)
  return lines.join('\n')
}

// Whether files were delivered (see withoutAtelierWrites and deliveredFiles) for the next step (see
// nextStep): in a slice in TDD (effective TDD, see effectiveTdd), test files excluded, since the
// freeze of its tests, or since `slice_base` once the overfit-checker trace records that the slice is
// validated; otherwise since `slice_base`, tests included. Without `slice_base`, since the merge base
// with the work item's base. null when it cannot change the next step, or cannot be computed (no base, git error,
// start of the slice no longer an ancestor of HEAD).
function codeCommittedFact(projectRoot, config, workItem, review, index = null) {
  if (!codeCommittedMatters(workItem, review)) return null
  try {
    const testDriven = effectiveTdd(workItem) === 'yes'
    const sinceFreeze = testDriven && !hasTrace(workItem.spec.data, 'overfit-checker')
    const start = (sinceFreeze ? workItem.spec.data.tests_commit : workItem.spec.data.slice_base) || null
    if (start && !isAncestorOfHead(projectRoot, start)) return null
    const files = sliceDeliveredFiles(projectRoot, config, workItem, start, testDriven, index, shownBaseOf)
    return files === null ? null : files.length > 0
  } catch {
    return null
  }
}

export function hookSessionStart() {
  const projectRoot = findProjectRoot()
  const { config, roots } = resolveConfig(projectRoot, { withIgnored: true })
  const folderKeys = registeredAsCompanion(projectRoot)
  const notices = folderKeys.length > 0 ? [companionFolderNotice(folderKeys)] : []
  if (roots.problem) {
    notices.push(`${roots.problem}\nProchaine étape : ${companionProblemStep().step}`)
  }
  if (!config) {
    if (notices.length > 0) console.log(notices.join('\n'))
    return
  }
  const { branch, workItem, source, candidates, review, relations, next, unreadable } = activeState(projectRoot, config, needsIndex)
  const summary = {
    branch,
    languageProblem: configLanguageProblem(projectRoot, config),
    workItemSource: source,
    workItem: workItem ? { id: workItem.id, title: workItem.spec?.data.title, type: workItem.spec?.data.type, status: workItem.spec?.data.status, files: workItem.files, ...(unreadable && { unreadable }), ...supervisionFacts(projectRoot, config, workItem), ...(workItem.spec ? shownSlicePosition(workItem, unreadable) : {}), ...review, relations } : null,
    bypass: readBypass(projectRoot, branch),
    nextStep: next.step,
  }
  const statusText = summary.workItem
    ? formatStatus({ ...summary, workItem: { ...summary.workItem, specProblems: [] } })
    : formatStatus(summary)
  const lines = [...notices, 'Projet géré avec atelier (process IA : chantiers, spec signée avant le code, tests d\'abord, bilan).']
  if (roots.mode === 'companion') {
    lines.push(`Compagnon atelier : ${roots.atelierRoot} (chantiers, documents et configuration d'atelier).`)
    const settingsVersioned = localSettingsVersioned(projectRoot)
    const exclude = excludeText(projectRoot)
    const notice = copyNotice({
      atelierRoot: roots.atelierRoot,
      configured: copyConfigured(projectRoot, roots, { exclude, settingsVersioned }),
      settingsVersioned,
      excluded: excludesAtelier(exclude),
      nested: companionInTree(roots),
    })
    if (notice) lines.push(notice)
    const rendered = renderProcessResult(projectRoot, config)
    lines.push(rendered.error ? `Section Process non rendue : ${rendered.error}` : rendered.text.trimEnd())
  } else if (roots.registryError) {
    lines.push(`Registre des compagnons illisible : ${roots.registryError}`)
  } else if (roots.ignoredCompanion) {
    lines.push(ignoredCompanionNotice(roots.ignoredCompanion))
  }
  lines.push(statusText)
  const instruction = activeLanguageInstruction(config, workItem)
  if (instruction) {
    lines.push(instruction)
  }
  const { warning } = readPointer(projectRoot)
  if (warning) {
    lines.push(warning)
  }
  // On a detached HEAD, `atelier use` is refused: nothing to attach.
  if (!workItem && isOnBranch(branch)) {
    const unattached = unattachedWorkItems(readSpecHeaders(projectRoot, config))
    if (unattached.length) {
      lines.push(`Chantiers ouverts sans branche : rattache chacun sur la branche où il se mène avec /atelier:use <ID>.\n${unattached.map((id) => `- /atelier:use ${id}`).join('\n')}`)
    }
  }
  console.log(lines.join('\n'))
}
