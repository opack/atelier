// record-delivery and record-pr commands: the delivery fields of the specs of a companion. Each prints
// the path of every spec it wrote, for the caller to commit.

import { join } from 'node:path'
import { atelierRootOf, FIXED_NAMES } from '../common.mjs'
import { deliveryRefusal, prLinkRefusal } from '../delivery.mjs'
import { parseOpenArgument } from '../list-open.mjs'
import { findProjectRoot, requireConfig, today } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { requireReadableSpec } from './language.mjs'
import { locateWorkItem } from './list-open.mjs'
import { workItemIndex } from './relations.mjs'
import { writeSpecHeader } from './spec.mjs'

function fail(message) {
  console.error(message)
  process.exit(1)
}

// Writes `values` in the header of the specs of the work items `ids`, all of them or, as soon as
// `refusalOf(id, header)` refuses one, none.
function recordInSpecs(ids, values, refusalOf) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  if (config.mode !== 'companion') {
    fail('La livraison d’un chantier ne s’enregistre qu’avec un compagnon : dans un projet, « Livré » se déduit de la branche de référence.')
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
    const refusal = refusalOf(id, entry.here)
    if (refusal) {
      fail(refusal)
    }
    return specPath
  })
  for (const specPath of specPaths) {
    writeSpecHeader(specPath, values)
    console.log(specPath)
  }
}

export function commandRecordDelivery(argumentList) {
  const ids = argumentList.map((argument) => parseOpenArgument([argument]))
  if (!ids.length || ids.includes(null)) {
    fail('Usage : atelier record-delivery <ID>… (identifiants de chantiers, par exemple FEAT-12)')
  }
  recordInSpecs(ids, { delivered_at: today() }, deliveryRefusal)
}

export function commandRecordPr(argumentList) {
  const [, url] = argumentList
  const id = parseOpenArgument(argumentList.slice(0, 1))
  if (argumentList.length !== 2 || !id) {
    fail('Usage : atelier record-pr <ID> <url> (identifiant d’un chantier et adresse de sa PR)')
  }
  recordInSpecs([id], { pr_url: url }, (workItemId, header) => prLinkRefusal(workItemId, header, url))
}
