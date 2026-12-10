// `atelier epic-lot`: lists the lots of the parent EPIC of a child (text or `--json`), or writes the
// « Chantier » column of the « Lots » table of its plan, in the current tree: puts the child in a lot,
// or adds a lot for it. Nothing is written when it refuses.

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, FIXED_NAMES } from '../common.mjs'
import { epicLotListing, epicPlanProblems, isWorkItemId, lotAt, lotCiting, missingLotWarning, readLotsTable, replacedIn, withAddedLot, withWorkItemInLot } from '../epic-lots.mjs'
import { shownVersions } from '../list-versions.mjs'
import { childrenOf, describeRelation, isClosedHere, knownLinks, parentsOf, parseRelations } from '../relations.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { currentBranch, requireActiveWorkItem } from './identifiers.mjs'
import { readWorkItemIndex } from './relations.mjs'

const USAGE = 'Usage : atelier epic-lot [--json] [<ID>]\n        atelier epic-lot <ordre> [<ID>]\n        atelier epic-lot --add \'<objectif>\' [<ID>]'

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

// The child, its parent EPIC and the plan of the EPIC, or a refusal (exit 1). `writing` words the
// refusals about a closed EPIC and an EPIC absent from the tree.
// `planAction(childId)` ends the message about a plan with problems.
function resolveEpicPlan(cliId, writing, planAction) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const childId = (cliId ?? requireActiveWorkItem(projectRoot, config).id).toUpperCase()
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
    refuse(`${parentId} est clos : ses lots ne se ${writing ? 'modifient' : 'choisissent'} plus.`)
  }
  if (!entry.herePath) {
    refuse(`${parentId} est absent de l’arbre courant : son plan ne peut pas être ${writing ? 'modifié' : 'lu'} ici.`)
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
    refuse(`Le plan de ${parentId} a des problèmes (corrige-les avant ${planAction(childId)}) :\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
  }
  return { index, child, childId, parentId, planPath, planText, table: readLotsTable(planText) }
}

// The listing mode: no argument, `--json`, or a single work item identifier.
function isListing(cliArguments) {
  const rest = cliArguments.filter((argument) => argument !== '--json')
  return rest.length === 0 || (rest.length === 1 && isWorkItemId(rest[0]))
}

function listingText({ epic, workItem, lots, inLot, replacedLots, elsewhere }) {
  const lines = [`Lots de ${epic}, pour ${workItem} :`]
  for (const lot of lots) {
    lines.push(`  ${lot.order}  ${lot.text}${lot.workItems.length ? `  (${lot.workItems.join(', ')})` : ''}`)
  }
  if (inLot !== null) {
    lines.push(`${workItem} est déjà inscrit dans le lot ${inLot}.`)
  }
  for (const { id, order } of replacedLots) {
    lines.push(`${workItem} remplace ${id}, cité par le lot ${order}.`)
  }
  for (const { id, branches } of elsewhere) {
    lines.push(`${id} en cours ailleurs, absent du plan : ${branches.join(' ')}`)
  }
  return lines.join('\n')
}

function listLots(cliArguments) {
  const json = cliArguments.includes('--json')
  const [id] = cliArguments.filter((argument) => argument !== '--json')
  const { index, childId, parentId, table } = resolveEpicPlan(id, false, () => 'de lister les lots')
  const listing = epicLotListing({
    epic: parentId,
    workItem: childId,
    table,
    replaces: knownLinks(index, childId, 'replaces'),
    children: childrenOf(index, parentId).map((entry) => describeRelation(index, entry.id)),
  })
  console.log(json ? JSON.stringify(listing, null, 2) : listingText(listing))
}

export function commandEpicLot(cliArguments) {
  if (isListing(cliArguments)) {
    listLots(cliArguments)
    return
  }
  const adding = cliArguments[0] === '--add'
  const [first, id] = adding ? [cliArguments[1], cliArguments[2]] : [cliArguments[0], cliArguments[1]]
  const tooMany = cliArguments.length > (adding ? 3 : 2)
  // Writing takes a lot order first: an identifier or an option there is a misuse. Wider than
  // WORK_ITEM_ID on purpose: also catches a malformed or unknown-type id.
  const notAnOrder = !adding && first !== undefined && (/^[a-z]+-\d+$/i.test(first) || first.startsWith('-'))
  // `--json` only goes with the listing.
  const jsonInWrite = first === '--json' || id === '--json'
  if (first === undefined || tooMany || notAnOrder || jsonInWrite) {
    refuse(USAGE)
  }
  const objective = adding ? first.trim() : null
  if (adding) {
    const problem = objectiveProblem(first)
    if (problem) {
      refuse(problem)
    }
  }
  const { index, child, childId, parentId, planPath, planText, table } = resolveEpicPlan(id, true, (childId) => `d’inscrire ${childId}`)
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
    const replaces = knownLinks(index, childId, 'replaces')
    text = withWorkItemInLot(planText, lot.order, childId, replaces)
    const replaced = replacedIn(lot.identifiers, childId, replaces)
    const place = replaced ? `, à la place de ${replaced}` : ''
    message = `${childId} ${citing ? 'est déjà inscrit dans' : 'inscrit dans'} le lot ${lot.order} de ${parentId}${place}.`
  }
  if (text !== planText) {
    writeFileSync(planPath, text)
  }
  console.log(message)
}

// The `check-spec` warning about a child of an EPIC missing from the « Chantier » column of the
// plan of its parent, or null. Only the plan of the current tree counts; no parent, a parent that is
// not an EPIC or absent from the tree, or no plan: nothing to say.
export function lotWarningFor(data, { branch, index }) {
  const id = String(data.id ?? '').toUpperCase()
  // The parent declared by any version counts, as for commit-docs and epic-lot (ADR 0025).
  const [parentId] = parentsOf(index, id, parseRelations(data).parent)
  if (!parentId) {
    return null
  }
  const parent = shownVersions(index, branch).find((version) => version.id === parentId)
  const herePath = index.get(parentId)?.herePath
  if (parent?.data.type !== 'EPIC' || !herePath) {
    return null
  }
  let planText
  try {
    planText = readFileSync(join(herePath, FIXED_NAMES.plan), 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null
    }
    throw error
  }
  return missingLotWarning({ epic: parentId, id, planText })
}
