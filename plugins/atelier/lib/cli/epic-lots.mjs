// `atelier epic-lot`: writes the « Chantier » column of the « Lots » table of an EPIC plan, in the
// current tree: puts a child in a lot, or adds a lot for it. Nothing is written when it refuses.

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, FIXED_NAMES } from '../common.mjs'
import { epicPlanProblems, lotAt, lotCiting, readLotsTable, withAddedLot, withWorkItemInLot } from '../epic-lots.mjs'
import { shownVersions } from '../list-versions.mjs'
import { isClosedHere, knownLinks, parentsOf, parseRelations } from '../relations.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { currentBranch, requireActiveWorkItem } from './identifiers.mjs'
import { readWorkItemIndex } from './relations.mjs'

const USAGE = 'Usage : atelier epic-lot <ordre> [<ID>]\n        atelier epic-lot --add \'<objectif>\' [<ID>]'

function refuse(message) {
  console.error(message)
  process.exit(1)
}

// Why an objective cannot be written in a table cell, or null.
function objectiveProblem(objective) {
  if (!objective.trim()) {
    return 'L’objectif du lot est vide.'
  }
  if (objective.includes('|')) {
    return 'L’objectif du lot ne peut pas contenir « | » (séparateur des cellules du tableau).'
  }
  if (/[\r\n]/.test(objective)) {
    return 'L’objectif du lot doit tenir sur une seule ligne.'
  }
  return null
}

export function commandEpicLot(cliArguments) {
  const adding = cliArguments[0] === '--add'
  const [first, id] = adding ? [cliArguments[1], cliArguments[2]] : [cliArguments[0], cliArguments[1]]
  if (first === undefined || cliArguments.length > (adding ? 3 : 2)) {
    refuse(USAGE)
  }
  const objective = adding ? first.trim() : null
  if (adding) {
    const problem = objectiveProblem(first)
    if (problem) {
      refuse(problem)
    }
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const childId = (id ?? requireActiveWorkItem(projectRoot, config).id).toUpperCase()
  const branch = currentBranch(atelierRootOf(projectRoot, config))
  const { index } = readWorkItemIndex(projectRoot, config, branch)
  const child = shownVersions(index, branch).find((version) => version.id === childId)
  if (!child) {
    refuse(`Chantier inconnu : ${childId}.`)
  }
  // The links are those of all the versions of the child (ADR 0025): the parent of its shown
  // version, else the first known one.
  const [parentId] = parentsOf(index, childId, parseRelations(child.data).parent)
  if (!parentId) {
    refuse(`${childId} n’a pas de parent (rel_parent) : il n’appartient à aucun EPIC.`)
  }
  const parent = shownVersions(index, branch).find((version) => version.id === parentId)
  if (parent?.data.type !== 'EPIC') {
    refuse(`Le parent de ${childId}, ${parentId}, n’est pas un EPIC${parent ? ` (type ${parent.data.type})` : ' connu'}.`)
  }
  const entry = index.get(parentId)
  if (isClosedHere(entry)) {
    refuse(`${parentId} est clos : ses lots ne se modifient plus.`)
  }
  if (!entry.herePath) {
    refuse(`${parentId} est absent de l’arbre courant : son plan ne peut pas être modifié ici.`)
  }
  const planPath = join(entry.herePath, FIXED_NAMES.plan)
  let planText
  try {
    planText = readFileSync(planPath, 'utf8')
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error
    }
    refuse(`Le plan de ${parentId} est absent de l’arbre courant : ${FIXED_NAMES.plan} introuvable.`)
  }
  const problems = epicPlanProblems(planText)
  if (problems.length) {
    refuse(`Le plan de ${parentId} a des problèmes (corrige-les avant d’inscrire ${childId}) :\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
  }
  const table = readLotsTable(planText)
  const citing = lotCiting(table, childId)
  let text
  let message
  if (adding) {
    const missing = ['lot', 'envisagedType'].filter((key) => table.columns[key] < 0).map((key) => `« ${VOCABULARY.epicPlan.columns[key]} »`)
    if (missing.length) {
      refuse(`Le tableau des lots de ${parentId} n’a pas de colonne ${missing.join(' ni ')} : impossible d’y ajouter un lot.`)
    }
    if (citing && citing.text !== objective) {
      refuse(`${childId} est déjà inscrit dans le lot ${citing.order} de ${parentId} (« ${citing.text} »), pas dans un lot d’objectif « ${objective} ».`)
    }
    text = citing ? planText : withAddedLot(planText, { id: childId, objective, type: child.data.type })
    message = citing ? `${childId} est déjà inscrit dans le lot ${citing.order} de ${parentId}.` : `Lot ajouté à ${parentId} pour ${childId} : « ${objective} ».`
  } else {
    const lot = lotAt(table, first)
    if (!lot) {
      refuse(`${parentId} n’a pas de lot ${first} (lots : ${table.rows.map((row) => row.cells[table.columns.order].text).join(', ')}).`)
    }
    if (citing && citing.order !== lot.order) {
      refuse(`${childId} est déjà cité par le lot ${citing.order} de ${parentId} : un chantier n’est dans qu’un lot.`)
    }
    text = withWorkItemInLot(planText, lot.order, childId, knownLinks(index, childId, 'replaces'))
    // The identifier the child took the place of (rel_replaces), read back from the written cell.
    const written = lotAt(readLotsTable(text), lot.order).identifiers
    const replaced = lot.identifiers.find((identifier) => !written.includes(identifier))
    const place = replaced ? `, à la place de ${replaced}` : ''
    message = `${childId} ${citing ? 'est déjà inscrit dans' : 'inscrit dans'} le lot ${lot.order} de ${parentId}${place}.`
  }
  if (text !== planText) {
    writeFileSync(planPath, text)
  }
  console.log(message)
}
