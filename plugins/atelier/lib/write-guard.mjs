// Write guard: which writes to the spec and the code the process allows at each phase.
// Pure functions: no access to the disk, git or the environment.

import { ADR_CREATION_RECIPE, isProtectedAdrPath } from './adr.mjs'
import { basename, isAbsolute, join, normalize } from 'node:path'
import { matchesAny, specStatus, FIXED_NAMES } from './common.mjs'
import { nonCodePaths } from './common-code-paths.mjs'
import { configFile } from './companion.mjs'
import { headerProblem, headerProblemMessage, headerProblemMessages, unknownKeyProblem } from './header.mjs'
import { EPIC_DELIVERY_FIELD } from './integration.mjs'
import { workItemVocabulary } from './language.mjs'
import { noActiveWorkItemMessage } from './pointer.mjs'
import { needsPlan, sliceProblem } from './slices.mjs'
import { COMMAND_SPEC_FIELDS, isKnownField, REVIEW_TRACE_FIELDS, unknownFields } from './spec-fields.mjs'
import { parseAmendments } from './spec.mjs'
import { testDrivenPhase } from './tdd.mjs'
import { VOCABULARY } from './vocabulary.mjs'

// ---------- Write guard ----------

// Start of the line of a commit message that records a bypass: `Atelier-Bypass: <reason>`.
export const BYPASS_TRAILER = 'Atelier-Bypass'

// Fields that cannot change through the edit tool once the spec is no longer a draft, besides
// the command fields: `id` and `type` are bound to the directory and the next step; `epic_delivery` decides
// the base of the EPIC's children; `language` is the one the signed documents are written in.
const FROZEN_AFTER_SIGNATURE_FIELDS = ['id', 'type', EPIC_DELIVERY_FIELD, 'language']

// A document of the atelier root as the messages name it: absolute with a companion.
function shownDocumentPath(config, path) {
  return config.mode === 'companion' && config.atelierRoot ? join(config.atelierRoot, path) : path
}

// Refusal for a signed spec with a header key or value atelier does not know (see headerProblem): it cannot be
// read. The agent may only take an unknown key out; the rest is the user's. Null when the header is readable.
function unreadableRefusal(data, shownPath) {
  const problem = headerProblem(data)
  if (!problem) {
    return null
  }
  if (!isKnownField(problem.key)) {
    return `atelier : ${headerProblemMessages(shownPath, data).join(' ')} Toute autre correction, renommage compris, revient à l’utilisateur.`
  }
  return `atelier : ${headerProblemMessage(shownPath, problem)} La spec est signée : seul l’utilisateur peut corriger « ${problem.key} », à la main dans ce fichier. Signale-le-lui.`
}

// Whether the edit only takes out of the header keys that atelier does not know, the other lines being kept: the
// one correction of an unreadable signed spec left to the agent, as nothing that atelier reads changes.
function onlyRemovesUnknownKeys(before, after) {
  const removed = Object.keys(before).filter((key) => !Object.hasOwn(after, key))
  const kept = Object.entries(after).every(([key, value]) => before[key] === value)
  return kept && removed.length > 0 && removed.every((key) => !isKnownField(key))
}

// Whether the edit only adds entries at the end of the amendments of a spec whose sole problem is unknown keys:
// the trace that may come in an edit before the one that removes them.
function onlyTracesUnknownKeys(before, after) {
  const known = Object.entries(before.data).filter(([key]) => isKnownField(key))
  const sameHeader = Object.keys({ ...before.data, ...after.data }).every((key) => before.data[key] === after.data[key])
  if (!unknownKeyProblem(before.data) || headerProblem(Object.fromEntries(known)) || !sameHeader) {
    return false
  }
  const vocabulary = workItemVocabulary(before.data)
  const [was, is] = [before, after].map((spec) => parseAmendments(spec.body ?? '', vocabulary))
  return is.rest === was.rest && is.entries.length > was.entries.length && was.entries.every((entry, index) => is.entries[index] === entry)
}

// The vocabulary of the documents the active work item writes, a new ADR included: French without an
// active work item or with an unknown language, so that a refusal never depends on it.
function writingVocabulary(workItem) {
  try {
    return workItemVocabulary(workItem?.spec?.data ?? {})
  } catch {
    return workItemVocabulary({})
  }
}

// Why a write to a spec file is refused, or null. `existingSpec` and `proposedSpec` are the
// parsed spec before and after the write (null when absent or unknown); `committedSpec` is the
// parsed spec in HEAD (null when absent from HEAD) and `committedSpecError` the git error met
// while reading it, if any. A signed spec is read in the language of the file on disk (`existingSpec`),
// its committed version included; `shownPath` names it.
function specWriteRefusal(toolName, existingSpec, proposedSpec, committedSpec, committedSpecError, shownPath) {
  if (committedSpecError) {
    return `atelier : impossible de lire la version commitée de la spec (${committedSpecError}), donc de vérifier cette écriture, même pour une spec en brouillon. Signale-le à l’utilisateur.`
  }
  const guarded = specStatus(existingSpec) !== 'draft' || (committedSpec && specStatus(committedSpec) !== 'draft')
  const onDiskSpec = existingSpec ?? committedSpec
  const onDisk = onDiskSpec?.data ?? {}
  const isCorrected = toolName !== 'Write' && proposedSpec
    && (onlyRemovesUnknownKeys(onDisk, proposedSpec.data) || (onDiskSpec && onlyTracesUnknownKeys(onDiskSpec, proposedSpec)))
  const headerRefusal = guarded && !isCorrected ? unreadableRefusal(onDisk, shownPath) : null
  if (headerRefusal) {
    return headerRefusal
  }
  const vocabulary = guarded ? workItemVocabulary(onDisk) : null
  if (toolName === 'Write' && guarded) {
    return `atelier : cette spec n’est plus en brouillon, elle ne se réécrit pas. Modifie-la avec des éditions ciblées et ajoute une entrée datée dans la section « ${vocabulary.amendments} » (/atelier:amend).`
  }
  if (!proposedSpec) {
    // An edit that cannot be replayed exactly cannot be checked: refuse rather than trust it.
    return (existingSpec || guarded) && ['Edit', 'MultiEdit'].includes(toolName)
      ? 'atelier : impossible de vérifier cette édition de la spec (texte introuvable tel quel). Relis le fichier et refais une édition exacte.'
      : null
  }
  const before = existingSpec?.data ?? {}
  const after = proposedSpec.data
  const valueOf = (data, field) => {
    if (field === 'status') return data.status || 'draft'
    // An empty `language` line is not an absent one: it declares an unknown language.
    if (field === 'language') return Object.hasOwn(data, field) ? data[field] : null
    return data[field] ?? ''
  }
  const changedFields = COMMAND_SPEC_FIELDS.filter((field) => valueOf(before, field) !== valueOf(after, field))
  if (changedFields.length) {
    return `atelier : ${changedFields.map((field) => `« ${field} »`).join(', ')} ne se modifie(nt) que par la commande atelier (la signature passe par /atelier:sign, sur accord explicite de l’utilisateur${changedFields.some((field) => REVIEW_TRACE_FIELDS.includes(field)) ? ' ; trace de relecture : écrite par la skill de l’étape, après le passage du relecteur' : ''}).`
  }
  if (!guarded) {
    return null
  }
  // An unknown key that the spec on disk does not have comes from this edit, which the agent can still fix.
  const addedKey = unknownFields(after).find((key) => !Object.hasOwn(before, key))
  if (addedKey !== undefined) {
    return `atelier : ${headerProblemMessage(shownPath, { key: addedKey })} Cette édition rendrait la spec signée illisible : corrige-la (orthographe de « ${addedKey} » ?) avant de la refaire.`
  }
  const status = specStatus(existingSpec)
  const frozenChanges = FROZEN_AFTER_SIGNATURE_FIELDS.filter((field) => valueOf(before, field) !== valueOf(after, field))
  if (frozenChanges.includes(EPIC_DELIVERY_FIELD)) {
    return `atelier : la spec n’est plus en brouillon (statut : ${status}) ; « ${EPIC_DELIVERY_FIELD} » ne change plus après la signature (les enfants de l’EPIC en dépendent). Si c’est vraiment nécessaire, abandonne cet EPIC et ouvre-en un nouveau.`
  }
  if (frozenChanges.includes('language')) {
    return `atelier : la spec n’est plus en brouillon (statut : ${status}) ; « language » ne s’ajoute, ne change ni ne se retire après la signature (les documents du chantier sont écrits dans cette langue). Si c’est vraiment nécessaire, abandonne ce chantier et ouvre-en un nouveau.`
  }
  if (frozenChanges.length) {
    return `atelier : la spec n’est plus en brouillon (statut : ${status}) ; ${frozenChanges.map((field) => `« ${field} »`).join(' et ')} ne change(nt) plus (liés au dossier du chantier). Si c’est vraiment nécessaire, abandonne ce chantier et ouvre-en un nouveau.`
  }
  return amendmentRefusal(committedSpec && specStatus(committedSpec) !== 'draft' ? committedSpec : existingSpec, proposedSpec, vocabulary)
}

// A change to the body (outside the amendments section) or to a header field compared with the reference
// needs a new dated entry; the reference entries stay an exact prefix of the proposed ones.
function amendmentRefusal(referenceSpec, proposedSpec, vocabulary) {
  const reference = parseAmendments(referenceSpec.body ?? '', vocabulary)
  const proposed = parseAmendments(proposedSpec.body ?? '', vocabulary)
  if (proposed.sectionCount > 1) {
    return `atelier : la spec aurait plusieurs sections « ## ${vocabulary.amendments} ». Garde une seule section et ajoute les entrées à sa fin.`
  }
  const isPrefix = reference.entries.every((entry, index) => proposed.entries[index] === entry)
  if (!isPrefix) {
    return `atelier : les entrées existantes de la section « ${vocabulary.amendments} » ne se modifient ni ne se suppriment, et une nouvelle entrée s’ajoute à la fin de la section.`
  }
  const excluded = new Set([...COMMAND_SPEC_FIELDS, ...FROZEN_AFTER_SIGNATURE_FIELDS])
  const fields = new Set([...Object.keys(referenceSpec.data), ...Object.keys(proposedSpec.data)].filter((field) => !excluded.has(field)))
  const headerChanged = [...fields].some((field) => (referenceSpec.data[field] ?? '') !== (proposedSpec.data[field] ?? ''))
  if ((headerChanged || reference.rest !== proposed.rest) && proposed.entries.length <= reference.entries.length) {
    return `atelier : cette spec est signée ; toute modification doit être tracée. Ajoute d’abord, à la fin de la section « ## ${vocabulary.amendments} », une entrée « - AAAA-MM-JJ : quoi, pourquoi », puis modifie la spec (/atelier:amend). La comparaison se fait avec la version commitée : une modification non commitée sans entrée, même faite par l’utilisateur, bloque les éditions jusqu’à son commit ou l’ajout d’une entrée.`
  }
  return null
}

// The refusal reason for a file that belongs to the atelier state; `path` is how the message names it.
function stateFileReason(path) {
  return `atelier : « ${path} » fait partie de l’état d’atelier ; seuls l’utilisateur et la commande atelier le modifient (débrayage : /atelier:off). Si un changement est nécessaire, demande-le à l’utilisateur.`
}

// Whether the file is one of the absolute `stateFiles` (as written and canonical). `writtenPaths` are the
// file as written and canonical.
export function hitsStateFile({ writtenPaths = [], stateFiles = [], ignoreCase = false }) {
  const normal = (path) => (ignoreCase ? normalize(path).toLowerCase() : normalize(path))
  const states = new Set(stateFiles.filter((path) => isAbsolute(path)).map(normal))
  return writtenPaths.some((path) => isAbsolute(path) && states.has(normal(path)))
}

// The refusal reason for the registry of the companions (`stateFiles`), or null. It is the same in every
// mode and never offers the bypass: the registry is changed by the user, or by /atelier:init.
export function registryRefusal(context) {
  if (!hitsStateFile(context)) return null
  return `atelier : le registre des compagnons (« ${context.stateFiles[0]} ») fait partie de l’état d’atelier ; l’agent ne le modifie jamais, quelle que soit la session. L’utilisateur le change à la main, ou par /atelier:init (ou « atelier companion register »). Si un changement est nécessaire, demande-le à l’utilisateur.`
}

// Decides whether the agent may write a file. Returns { allowed, reason }. The rules apply in order.
// `context` = { relativePath (null outside the roots), root ('code' or 'atelier', the root of the file; 'code'
// by default), toolName, config, workItem, candidates, branch, bypass, fileExists, existingSpec, proposedSpec,
// committedSpec, committedSpecError, writtenPaths, stateFiles } where the specs are the parsed spec file before and after the write, and
// in HEAD (see specWriteRefusal). With a companion (`config.mode` 'companion'), a file of the companion follows
// the spec, state, reference files and sensitive rules and is otherwise free; a file of the project follows the sensitive
// and test paths of the companion's configuration, with only the declared free paths (and the Claude local
// settings) free, and the work item rules for the rest. In every mode, `stateFiles` (the registry of the
// companions, absolute, as written and canonical) and `writtenPaths` (the written file, as written and
// canonical) refuse any write to the registry, before every other rule (ADR 0020).
// The CLI (guardWrite) applies `registryRefusal` before resolving the configuration, so it does not pass
// `stateFiles` to `decideWrite`.
export function decideWrite(context) {
  const { relativePath, root = 'code', toolName, config, workItem, candidates = [], branch, bypass, fileExists, existingSpec, proposedSpec, committedSpec, committedSpecError } = context
  const stateRefusal = registryRefusal({ ...context, ignoreCase: config.ignoreCase })
  if (stateRefusal) {
    return { allowed: false, reason: stateRefusal }
  }
  if (relativePath === null) {
    return { allowed: true }
  }
  const companionMode = config.mode === 'companion'
  // How the messages cite the configuration: the companion's, absolute, with a companion.
  const configName = companionMode && config.atelierRoot ? configFile(config.atelierRoot) : '.claude/atelier.json'
  const inCompanion = companionMode && root === 'atelier'
  // Without a companion, the project is its own atelier root.
  const inAtelierRoot = !companionMode || inCompanion
  const matches = (patterns) => matchesAny(relativePath, patterns, config.ignoreCase)
  if (matches(config.sensitivePaths)) {
    return { allowed: false, reason: `atelier : « ${relativePath} » est un fichier sensible, jamais modifié par l’agent.` }
  }
  // The configuration of a companion exists by construction; in the project of a companion, it is never written.
  const stateGuarded = inCompanion ? fileExists && matches(['.claude/atelier.json']) : matches(['.atelier/**']) || ((fileExists || companionMode) && matches(['.claude/atelier.json']))
  if (stateGuarded) {
    return { allowed: false, reason: stateFileReason(relativePath) }
  }
  // Before the free paths and the bypass, which would let it through.
  if (inAtelierRoot && matches([`${FIXED_NAMES.codeReferencesDir}/**`])) {
    return { allowed: false, reason: `atelier : « ${relativePath} » est un fichier de référence : l’utilisateur seul écrit ce dossier. Si un changement est nécessaire, propose-le-lui.` }
  }
  if (inAtelierRoot && isProtectedAdrPath(relativePath, config)) {
    const { supersedes } = writingVocabulary(workItem).adr.fields
    return {
      allowed: false,
      reason: `atelier : « ${relativePath} » est un ${VOCABULARY.adr.term} figé (accepté, remplacé ou rejeté) ; il ne s’écrit que par /atelier:${FIXED_NAMES.adr} (accepter, remplacer, rejeter). Pour le faire évoluer, crée un nouvel ${VOCABULARY.adr.term} (selon la ${ADR_CREATION_RECIPE}) ; l’utilisateur l’accepte par /atelier:${FIXED_NAMES.adr}. Si l’${VOCABULARY.adr.term} visé est accepté (à la racine de ${config.adrDir}/), le nouveau le remplace avec « ${supersedes} : NNNN » ; s’il est rejeté ou déjà remplacé, le nouveau n’a pas de « ${supersedes} ».`,
    }
  }
  if (inAtelierRoot && matches([`${config.workItemsDir}/**`]) && matches([FIXED_NAMES.spec])) {
    const refusal = specWriteRefusal(toolName, existingSpec, proposedSpec, committedSpec ?? null, committedSpecError ?? null, shownDocumentPath(config, relativePath))
    if (refusal) {
      return { allowed: false, reason: refusal }
    }
  }
  if (inCompanion) {
    return { allowed: true }
  }
  if (matches(companionMode ? nonCodePaths(config) : config.freePaths)) {
    return { allowed: true }
  }
  if (bypass) {
    return { allowed: true }
  }
  if (!workItem) {
    return {
      allowed: false,
      reason: `atelier : ${noActiveWorkItemMessage(candidates, branch)} En urgence de production seulement : /atelier:off <raison>.`,
    }
  }
  const status = workItem.spec?.data?.status || 'draft'
  if (['done', 'abandoned'].includes(status)) {
    return {
      allowed: false,
      reason: `atelier : ${workItem.id} est clos (statut : ${status}). Pour modifier le code, ouvre un nouveau chantier avec /atelier:new.`,
    }
  }
  if (status !== 'signed') {
    return {
      allowed: false,
      reason: `atelier : la spec de ${workItem.id} n’est pas signée (statut : ${status}). Termine-la puis signe-la avec /atelier:sign avant de modifier le code.`,
    }
  }
  if ((workItem.spec.data.type ?? '').toUpperCase() === 'EPIC') {
    return {
      allowed: false,
      reason: `atelier : ${workItem.id} est un EPIC : il n’implémente rien, il définit un cadre que d’autres chantiers concrétisent. Seuls les chemins libres (freePaths de ${configName}) s’écrivent ici ; pour coder, ouvre un chantier rattaché (rel_parent: ${workItem.id}) avec /atelier:new.`,
    }
  }
  const isTestFile = matches(config.testPaths)
  const specPath = shownDocumentPath(config, `${config.workItemsDir}/${basename(workItem.directory)}/${FIXED_NAMES.spec}`)
  // An unknown `slice` would be read as a slice and an unknown key ignored; an unknown language only
  // fails when something is read.
  if (sliceProblem(workItem.spec.data) || unknownKeyProblem(workItem.spec.data)) {
    return { allowed: false, reason: unreadableRefusal(workItem.spec.data, specPath) }
  }
  if (needsPlan(workItem)) {
    return {
      allowed: false,
      reason: `atelier : le plan de ${workItem.id} n’est pas accepté : ni code ni test avant « atelier check-plan ». Conçois-le avec /atelier:plan.`,
    }
  }
  let phase
  try {
    // Reads the language only when the slices or a reopening have to be read.
    phase = testDrivenPhase(workItem)
  } catch (error) {
    const refusal = unreadableRefusal(workItem.spec.data, specPath)
    if (!refusal) {
      throw error
    }
    return { allowed: false, reason: refusal }
  }
  if (phase === 'writing-tests' && !isTestFile) {
    return {
      allowed: false,
      reason: `atelier : ${workItem.id} est en phase « tests d’abord » (TDD). N’écris aucune implémentation, même factice : seulement des fichiers de test. Lance les tests, vérifie qu’ils échouent, fais-les relire et commiter (/atelier:write-tests). Si ce fichier est un test, demande à l’utilisateur d’ajouter son motif à « testPaths » dans ${configName}.`,
    }
  }
  if (phase === 'implementing' && isTestFile) {
    return {
      allowed: false,
      reason: `atelier : les tests de ${workItem.id} sont commités et figés. Ne les modifie pas : modifie l’implémentation jusqu’à ce qu’ils passent. Si un test est réellement faux, arrête-toi et signale-le ; le rouvrir se fait avec /atelier:write-tests, raison à l’appui, sur décision de l’utilisateur.`,
    }
  }
  return { allowed: true }
}
