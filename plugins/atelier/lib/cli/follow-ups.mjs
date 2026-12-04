// `atelier follow-ups`: open and in-progress follow-ups of the work items done in the current tree.
// `atelier close-follow-up`: closes one by writing its closing line in the report of origin.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { FIXED_NAMES, toProjectRelativePath } from '../common.mjs'
import { closeFollowUp, closeRefusal, followUpJson, followUpLines, openFollowUps, parseFollowUps } from '../follow-ups.mjs'
import { followUpCiters, followUpReference, statusHere } from '../relations.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import { findProjectRoot, requireConfig, samePath, today, uncommittedFiles } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { defaultBranchOf } from './integration.mjs'
import { workItemIndex } from './relations.mjs'

export function commandFollowUps(argumentList) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const index = workItemIndex(projectRoot, config)
  const origins = []
  for (const entry of index.values()) {
    if (statusHere(entry) === 'done' && entry.herePath) {
      const reportPath = join(entry.herePath, FIXED_NAMES.report)
      if (existsSync(reportPath)) {
        origins.push({ id: entry.id, doneAt: String(entry.here.done_at ?? ''), reportText: readFileSync(reportPath, 'utf8') })
      }
    }
  }
  const followUps = openFollowUps(origins, followUpCiters(index))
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
  if (process.stdin.isTTY) {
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
  const branch = currentBranch(projectRoot)
  if (!branch || branch === 'HEAD') {
    refuse(`${name} : aucune branche courante (HEAD détachée) : crée d’abord une branche, puis ferme la suite.`)
  }
  if (branch === defaultBranchOf(projectRoot)) {
    refuse(`${name} : la branche courante est la branche par défaut (${branch}) : crée d’abord une branche, puis ferme la suite.`)
  }
  const index = workItemIndex(projectRoot, config)
  const origin = index.get(originId)
  if (!origin) {
    refuse(`${name} : chantier ${originId} inconnu.`)
  }
  if (statusHere(origin) !== 'done' || !origin.herePath) {
    refuse(`${name} : le chantier ${originId} n’est pas done dans l’arbre courant (statut ${statusHere(origin) ?? 'absent'}) : sa suite ne peut pas être fermée ici.`)
  }
  const reportPath = join(origin.herePath, FIXED_NAMES.report)
  const relativePath = toProjectRelativePath(projectRoot, reportPath)
  if (!existsSync(reportPath)) {
    refuse(`${name} : bilan ${relativePath} absent.`)
  }
  if (uncommittedFiles(projectRoot).some((file) => samePath(config, file, relativePath))) {
    refuse(`${name} : le bilan ${relativePath} a des modifications non commitées : commite-les ou annule-les d’abord.`)
  }
  const reportText = readFileSync(reportPath, 'utf8')
  const followUp = parseFollowUps(reportText).find(({ id }) => id === followUpId)
  if (!followUp) {
    refuse(`${name} : suite ${followUpId} introuvable dans le bilan ${relativePath}.`)
  }
  const citing = followUpCiters(index)
    .filter(({ references }) => references.some(([id, number]) => id === originId && number === followUpId))
    .map(({ id, status, branches }) => ({ id, status, branches, doneAt: String(index.get(id)?.here?.done_at ?? '') }))
  const refusal = closeRefusal({ id: name, closure: followUp.closure }, citing)
  if (refusal) {
    refuse(refusal)
  }
  const closed = closeFollowUp(reportText, followUpId, { kind, date: today(), text })
  if (closed.error) {
    refuse(`${name} : ${closed.error}`)
  }
  writeFileSync(reportPath, closed.report)
  console.log(`${name}\n${relativePath}\n${closed.line}`)
}
