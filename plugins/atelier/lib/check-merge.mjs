// `atelier check-merge`: whether a pull request may be merged, i.e. whether the code it carries belongs
// to closed work items.
// Pure functions: no access to the disk, git or the environment.

import { specStatus } from './common.mjs'
import { headerProblemMessage, unknownKeyMessages, unknownKeyProblem } from './header.mjs'
import { workItemIdFromDirectoryName } from './identifiers.mjs'
import { epicDeliveryProblem, hasIntegrationBranch, isEpicHeader } from './integration.mjs'

// Names of the work item directories holding one of `files` (paths relative to the repository root).
export function changedWorkItemDirectories(files, workItemsDir) {
  const prefix = `${workItemsDir}/`
  const names = files
    .filter((file) => file.startsWith(prefix))
    .map((file) => file.slice(prefix.length).split('/'))
    .filter((parts) => parts.length > 1 && workItemIdFromDirectoryName(parts[0]))
    .map((parts) => parts[0])
  return [...new Set(names)]
}

// An EPIC is judged only for a pull request that leaves its integration branch out of the base: its
// children write in its directory while it is open. `base` is a branch name, with or without its remote.
function isJudged({ data }, base) {
  if (!isEpicHeader(data)) return true
  return hasIntegrationBranch(data) && base !== data.branch && !base.endsWith(`/${data.branch}`)
}

// A spec the pull request changes with an unknown header key or EPIC delivery cannot be read, so its work
// item cannot be judged: an EPIC kept on a renamed key or a former value would be merged before being closed.
function unreadableSpecRefusal(workItems) {
  const problems = workItems
    .filter(({ specChanged }) => specChanged)
    .flatMap(({ data, specFile }) => {
      if (unknownKeyProblem(data)) {
        return unknownKeyMessages(specFile, data)
      }
      const problem = epicDeliveryProblem(data)
      return problem ? [`${headerProblemMessage(specFile, problem)} Corrige-la à la main.`] : []
    })
  return problems.length ? `Fusion refusée : la PR porte du code et modifie une spec illisible. ${problems.join(' ')} Puis relance la fusion.` : null
}

// Why the pull request cannot be merged, or null. `codeFiles` are the code files of its net diff,
// `workItems` ([{ directory, data (spec header in HEAD), specFile, specChanged }]) those whose
// directory it changes.
export function checkMergeRefusal({ codeFiles, workItems, base }) {
  if (codeFiles.length === 0) return null
  const unreadableRefusal = unreadableSpecRefusal(workItems)
  if (unreadableRefusal) {
    return unreadableRefusal
  }
  const judged = workItems
    .filter((workItem) => isJudged(workItem, base))
    .map((workItem) => ({ id: workItemIdFromDirectoryName(workItem.directory), status: specStatus(workItem) }))
  const listed = (items) => items.map(({ id, status }) => `${id} (${status})`).join(', ')
  if (judged.length === 0) {
    return `Fusion refusée, code sans chantier : la PR change du code (${codeFiles.join(', ')}) sans chantier à juger. Passe ce code par un chantier (par exemple un FIX avec rel_origin) et clôture-le (/atelier:close) avant de fusionner.`
  }
  const signed = judged.filter(({ status }) => status === 'signed')
  if (signed.length) {
    return `Fusion refusée : la PR porte du code et ${listed(signed)} n’est pas clos. Clôture avec /atelier:close avant de fusionner.`
  }
  if (!judged.some(({ status }) => status === 'done')) {
    return `Fusion refusée : la PR porte du code sans aucun chantier done : ${listed(judged)}. Clôture le chantier (/atelier:close) avant de fusionner ; le code d’un chantier abandoned se retire.`
  }
  return null
}
