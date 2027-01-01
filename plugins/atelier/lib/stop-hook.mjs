// Stop hook: whether the turn may end, given the phase, the changed files and the checks.
// Pure functions: no access to the disk, git or the environment.

import { isProtectedAdrPath } from './adr.mjs'
import { anyGreenOn, checksGreenOn, checksPlan, hasReducedCommands, withGreen } from './checks.mjs'
import { matchesAny, FIXED_NAMES } from './common.mjs'
import { nonCodePaths } from './common-code-paths.mjs'
import { testDrivenPhase } from './tdd.mjs'
import { VOCABULARY } from './vocabulary.mjs'

// ---------- Stop hook ----------

// Decides what happens when the agent wants to stop. Returns { block, message, state }: when
// `block` is true the agent keeps working on `message`; otherwise `message`, if any, is for the user.
// `state` ({ lastGreen, lastAnyGreen, lastBlock, lastMessage, reportedStuck, reportedUnsigned, reportedAdr,
// partialGreen }) is persisted between calls.
// `context` = { config, workItem, unreadable (what to say of an unreadable active work item, else
// undefined), bypass, changedFiles (uncommitted), changedPathsWithSources
// (uncommitted, a rename or copy giving its source and its destination; default []),
// adrRoot (root of the companion that holds the ADRs, null in a project), adrTree (identifies the tree of the ADRs, the companion's in a companion; default tree),
// changedTests (frozen tests modified since tests_commit), tree (identifies the working tree
// content, null when unknown), state (above), codeFilesSince(base) (files
// changed since the tree `base`, null when unknown; called only with a reduced command and a
// green at any level), runChecks(plan, changed) (plan = [{ check, command, level }]; returns the
// first failure as { check, command, output }, or null) }.
export function decideStop(context) {
  const decision = stopDecision(context)
  // The document to correct (spec or plan) is named whatever is decided, without being part of the state.
  if (!context.unreadable) return decision
  return { ...decision, message: [decision.message, context.unreadable].filter(Boolean).join('\n\n') }
}

function stopDecision(context) {
  const { config, workItem, bypass, changedFiles, changedTests, tree, runChecks } = context
  const state = { ...context.state }
  const signed = workItem?.spec?.data?.status === 'signed'
  const phase = signed ? testDrivenPhase(workItem) : 'none'
  // A frozen ADR changed outside /atelier:adr: reported once per state of the tree, whatever the
  // phase, the work item or the bypass; the end of turn then goes on as usual.
  const adrTree = context.adrTree === undefined ? tree : context.adrTree
  const changedAdrs = [...new Set((context.changedPathsWithSources ?? []).filter((path) => isProtectedAdrPath(path, config)))]
  if (changedAdrs.length && adrTree !== null && state.reportedAdr !== adrTree) {
    return {
      block: true,
      message: `atelier : un ${VOCABULARY.adr.term} figé a changé (${changedAdrs.join(', ')}${context.adrRoot ? `, dans le compagnon ${context.adrRoot}` : ''}). Si c’est toi, par une commande shell par exemple, signale-le à l’utilisateur : un ${VOCABULARY.adr.term} figé ne se modifie que par /atelier:${FIXED_NAMES.adr}. Si la modification vient de /atelier:${FIXED_NAMES.adr}, commite les chemins qu’il a rendus. Sinon, ignore ce message. Ne la défais jamais.`,
      state: { ...state, reportedAdr: adrTree },
    }
  }
  if (phase === 'writing-tests') {
    return { block: false, state }
  }
  // Blocking again on an unchanged working tree means the agent is stuck: let it stop, and tell
  // the user once.
  const block = (message) => {
    if (tree !== null && state.lastBlock === tree) {
      if (state.reportedStuck === tree) {
        return { block: false, state }
      }
      return { block: false, message: `atelier : l’agent s’est arrêté sans parvenir à régler ce problème.\n\n${message}`, state: { ...state, reportedStuck: tree } }
    }
    return { block: true, message, state: { ...state, lastBlock: tree, lastMessage: message } }
  }
  const pass = (newState = state) => ({ block: false, state: { ...newState, lastBlock: null } })
  if (phase === 'implementing' && changedTests.length) {
    return block(`atelier : des tests figés ont été modifiés (${changedTests.join(', ')}). Restaure-les (git checkout ${workItem.spec.data.tests_commit} -- <fichier>) et corrige l’implémentation. Si la modification vient d’une fusion de la branche par défaut (résolution de conflit), ne restaure rien : elle effacerait les apports de cette branche ; rouvre les tests (/atelier:write-tests <raison>) puis fige-les à nouveau. Si un test est réellement faux, arrête-toi et signale-le à l’utilisateur au lieu de le modifier.`)
  }
  const ignoredPaths = nonCodePaths(config)
  const codeFiles = changedFiles.filter((file) => !matchesAny(file, ignoredPaths, config.ignoreCase))
  if (codeFiles.length === 0) {
    return pass()
  }
  if (!signed && !bypass && tree !== null && state.reportedUnsigned !== tree) {
    return {
      block: true,
      message: `atelier : du code a changé sans chantier signé (${codeFiles.join(', ')}). Si c’est toi, par une commande shell par exemple, signale-le à l’utilisateur : ce code n’aurait pas dû être écrit avant la signature de la spec. Sinon, ignore ce message.`,
      state: { ...state, reportedUnsigned: tree },
    }
  }
  const reduced = hasReducedCommands(config)
  if (config.checks.length === 0 || checksGreenOn(state, tree) || (reduced && anyGreenOn(state, tree))) {
    return pass()
  }
  if (tree !== null && state.lastBlock === tree) {
    // Already known to fail on this exact tree: no need to run the checks again.
    return block(state.lastMessage)
  }
  let changed = null
  if (reduced && state.lastAnyGreen) {
    const since = context.codeFilesSince(state.lastAnyGreen)
    changed = since === null || since === undefined ? null : since.filter((file) => !matchesAny(file, ignoredPaths, config.ignoreCase))
    if (changed?.length === 0) {
      return pass(withGreen(state, tree, 'reduced'))
    }
  }
  const plan = checksPlan(config, changed)
  const failure = runChecks(plan, changed)
  if (!failure) {
    return pass(withGreen(state, tree, plan.every((entry) => entry.level === 'full') ? 'full' : 'reduced'))
  }
  return block(`atelier : le contrôle « ${failure.check.name} » échoue (${failure.command}). Continue à corriger l’implémentation jusqu’à ce que tout passe, sans modifier les tests.\n\n${failure.output}`)
}
