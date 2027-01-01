// `atelier follow-ups`: follow-ups not closed (open or resumed) of the work items done in the current tree.
// `atelier close-follow-up`: closes one by writing its closing line in the report of origin.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { isatty } from 'node:tty'
import { atelierRootOf, FIXED_NAMES, projectDocumentPath, toProjectRelativePath } from '../common.mjs'
import { citersOf, closeFollowUp, closeRefusal, followUpJson, followUpLines, openFollowUps, parseFollowUps } from '../follow-ups.mjs'
import { followUpCiters, followUpReference, statusHere } from '../relations.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import { protectedRefusal } from '../pointer.mjs'
import { findProjectRoot, requireConfig, samePath, today, uncommittedFiles } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { defaultBranchOf } from './integration.mjs'
import { protectionOfBranch } from './protected-branches.mjs'
import { defaultBranchUnknownDetail } from './remote.mjs'
import { shownVersions } from '../list-versions.mjs'
import { workItemVocabulary } from '../language.mjs'
import { readWorkItemIndex } from './relations.mjs'
import { readyOfIndex } from './ready.mjs'
import { requireWorkItemVocabulary, warnUnreadable } from './language.mjs'

export function commandFollowUps(argumentList) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const branch = currentBranch(atelierRootOf(projectRoot, config))
  const { index, refs } = readWorkItemIndex(projectRoot, config, branch)
  warnUnreadable(projectRoot, config, shownVersions(index, branch))
  const { states } = readyOfIndex(projectRoot, config, branch, index, refs)
  const origins = []
  for (const entry of index.values()) {
    if (statusHere(entry) === 'done' && entry.herePath && !entry.hereFacts.unreadable) {
      const reportPath = join(entry.herePath, FIXED_NAMES.report)
      if (existsSync(reportPath)) {
        origins.push({ id: entry.id, doneAt: String(entry.here.done_at ?? ''), reportText: readFileSync(reportPath, 'utf8'), vocabulary: workItemVocabulary(entry.here) })
      }
    }
  }
  const followUps = openFollowUps(origins, followUpCiters(index, states))
  if (argumentList.includes('--json')) {
    console.log(JSON.stringify(followUps.map(followUpJson), null, 2))
  } else if (!followUps.length) {
    console.log('Aucune suite ouverte.')
  } else {
    followUps.forEach((entry) => followUpLines(entry).forEach((line) => console.log(line)))
  }
}

const CLOSING_KINDS = Object.keys(VOCABULARY.followUps.closures)

function refuse(message) {
  console.error(message)
  process.exit(1)
}

// Standard input as text; an unreadable input counts as empty. Refused on a terminal, where the read would block.
function readRawStandardInput() {
  if (isatty(0)) {
    refuse('texte de fermeture attendu sur l’entrée standard (pas de terminal) : `atelier close-follow-up <ID>/Fn <done|dismissed> < texte`.')
  }
  try {
    return readFileSync(0, 'utf8')
  } catch {
    return ''
  }
}

// `atelier close-follow-up <ID>/Fn <done|dismissed>`, the text on the standard input: writes the dated
// closing line in the report of origin, without commit. Every check comes before the one write, from the
// cheapest to the dearest. Prints the normalized reference, the report path and the line written.
export function commandCloseFollowUp(argumentList) {
  if (argumentList.length > 2) {
    refuse('arguments en trop : le texte de fermeture se passe sur l’entrée standard, jamais en argument : `atelier close-follow-up <ID>/Fn <done|dismissed> < texte`.')
  }
  const [rawReference, kind] = argumentList
  const reference = followUpReference(rawReference ?? '')
  if (!reference) {
    refuse(`référence « ${rawReference ?? ''} » mal formée : attendu <ID>/Fn (n ≥ 1, sans zéro en tête), par exemple FIX-25/F1.`)
  }
  const [originId, followUpId] = reference
  const name = `${originId}/${followUpId}`
  if (!CLOSING_KINDS.includes(kind)) {
    refuse(`genre de fermeture « ${kind ?? ''} » inconnu : attendu ${CLOSING_KINDS.join(' ou ')}.`)
  }
  const text = readRawStandardInput().trim()
  if (!text) {
    refuse('texte de fermeture vide : passe-le sur l’entrée standard.')
  }
  if (/[\r\n\u2028\u2029]/.test(text)) {
    refuse('texte de fermeture sur plusieurs lignes : une seule ligne.')
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  // The branch, the default branch and the working tree are those of the repository holding the documents.
  const atelierRoot = atelierRootOf(projectRoot, config)
  const branch = currentBranch(atelierRoot)
  if (!branch || branch === 'HEAD') {
    refuse(`${name} : aucune branche courante (HEAD détachée) : crée d’abord une branche, puis ferme la suite.`)
  }
  const { index, refs } = readWorkItemIndex(projectRoot, config, branch)
  // A companion has a single branch, the default one, which is where its commits go: only a project protects branches.
  if (config.mode !== 'companion') {
    const defaultBranch = defaultBranchOf(atelierRoot)
    // Unknown default branch: the guard cannot be applied, so nothing is closed (the message names the remotes).
    if (!defaultBranch) {
      refuse(`${name} : branche par défaut inconnue (${defaultBranchUnknownDetail(atelierRoot)}) : la fermeture ne peut pas être vérifiée.`)
    }
    const protection = protectionOfBranch(projectRoot, config, branch, index)
    if (protection) {
      refuse(`${name} : ${protectedRefusal({ branch, protection, defaultBranch, consequence: 'la suite ne s’y ferme pas', elsewhere: 'Crée d’abord une branche', retry: 'ferme la suite' })}`)
    }
  }
  const origin = index.get(originId)
  if (!origin) {
    refuse(`${name} : chantier ${originId} inconnu.`)
  }
  if (statusHere(origin) !== 'done' || !origin.herePath) {
    refuse(`${name} : le chantier ${originId} n’est pas done dans l’arbre courant (statut ${statusHere(origin) ?? 'absent'}) : sa suite ne peut pas être fermée ici.`)
  }
  // The closing line is written in the language of the work item of origin, never of the active one.
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, { directory: origin.herePath, spec: { data: origin.here } })
  const reportPath = join(origin.herePath, FIXED_NAMES.report)
  // Shown relative to the project when it holds the report, as the full path in companion mode (even for a
  // companion inside the project's tree), which `atelier commit-docs` takes.
  const relativePath = projectDocumentPath(projectRoot, config, reportPath) ?? reportPath.replaceAll('\\', '/')
  if (!existsSync(reportPath)) {
    refuse(`${name} : bilan ${relativePath} absent.`)
  }
  if (uncommittedFiles(atelierRoot).some((file) => samePath(config, file, toProjectRelativePath(atelierRoot, reportPath)))) {
    refuse(`${name} : le bilan ${relativePath} a des modifications non commitées : commite-les ou annule-les d’abord.`)
  }
  const reportText = readFileSync(reportPath, 'utf8')
  const followUp = parseFollowUps(reportText, vocabulary).find(({ id }) => id === followUpId)
  if (!followUp) {
    refuse(`${name} : suite ${followUpId} introuvable dans le bilan ${relativePath}.`)
  }
  const { states } = readyOfIndex(projectRoot, config, branch, index, refs)
  const citing = citersOf(followUpCiters(index, states), originId, followUpId)
    .map((citer) => ({ ...citer, doneAt: String(index.get(citer.id)?.here?.done_at ?? '') }))
  const refusal = closeRefusal({ id: name, closure: followUp.closure }, citing)
  if (refusal) {
    refuse(refusal)
  }
  const closed = closeFollowUp(reportText, followUpId, { kind, date: today(), text }, vocabulary)
  if (closed.error) {
    refuse(`${name} : ${closed.error}`)
  }
  writeFileSync(reportPath, closed.report)
  console.log(`${name}\n${relativePath}\n${closed.line}`)
}
