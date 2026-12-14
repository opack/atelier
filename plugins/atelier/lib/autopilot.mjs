// Decision of the autopilot: run the step command the CLI designates, or stop with a stable reason
// and the command the user runs. Pure functions: no access to the disk, git or the environment.

import { FIXED_NAMES } from './common.mjs'
import { STEP_COMMANDS } from './next-step.mjs'
import { isSpikeWithoutTdd } from './slices.mjs'

// The only step commands the autopilot runs. Everything else (sign, close, adr, amend, new, init...)
// is the user's: a closed list, never derived.
const RUNNABLE_COMMANDS = [STEP_COMMANDS.plan, STEP_COMMANDS.writeTests, STEP_COMMANDS.build, STEP_COMMANDS.review]

// Encodes the facts that change when a step succeeds: canonical JSON (fixed key order), base64url.
const encodeFingerprint = (facts) => Buffer.from(JSON.stringify(facts), 'utf8').toString('base64url')

export function fingerprintOf(workItem, nextCommand) {
  return encodeFingerprint({
    id: workItem.id ?? null,
    status: workItem.status ?? null,
    plan: (workItem.files ?? []).includes(FIXED_NAMES.plan),
    slice: workItem.slice ?? null,
    testDrivenPhase: workItem.testDrivenPhase ?? null,
    testsCommit: workItem.testsCommit ?? null,
    reviewState: workItem.reviewState ?? null,
    codeCommitted: workItem.codeCommitted ?? null,
    nextCommand: nextCommand ?? null,
  })
}

const FINGERPRINT_KEYS = Object.keys(JSON.parse(Buffer.from(fingerprintOf({}, null), 'base64url').toString('utf8'))).sort()

// Opaque fingerprint check. Throws on a string that is not the canonical encoding of an object with
// exactly the fingerprint keys (truncated, malformed, foreign or incomplete), never a fallback.
// Values are not checked: a value altered in a copy reads as another state, which costs at most one
// more run of the step.
export function assertReadableFingerprint(after) {
  const unreadable = () => new Error('Empreinte illisible : repasse telle quelle l’empreinte rendue par le dernier appel de atelier autopilot --json.')
  if (typeof after !== 'string' || !/^[A-Za-z0-9_-]+$/.test(after)) throw unreadable()
  let value
  try {
    value = JSON.parse(Buffer.from(after, 'base64url').toString('utf8'))
  } catch {
    throw unreadable()
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) throw unreadable()
  if (Object.keys(value).sort().join() !== FINGERPRINT_KEYS.join()) throw unreadable()
  // Canonical form only: the decoder ignores trailing bits, so other strings would decode to the same JSON.
  if (encodeFingerprint(value) !== after) throw unreadable()
}

const decision = (action, command, reason, message, fingerprint = null, mode = null) => ({ action, command, reason, message, fingerprint, mode })

// Nesting depth Claude Code allows for subagents when the variable is absent.
const DEFAULT_SPAWN_DEPTH = 3

// Mode of a step: `direct` (the autopilot invokes the step skill in its own session) when the nesting depth is
// below 2, `step-runner` otherwise. `rawDepth`: the raw value of `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`
// (undefined when absent); anything but an integer without spaces counts as absent.
export function stepMode(rawDepth) {
  const depth = typeof rawDepth === 'string' && /^-?\d+$/.test(rawDepth) ? Number(rawDepth) : DEFAULT_SPAWN_DEPTH
  return depth < 2 ? 'direct' : 'step-runner'
}

// What `atelier autopilot --json [--after <fingerprint>]` returns. `facts`: the summary of `atelier status --json`
// plus `proposedAdrs`, the names of the ADR files proposed in the `adr/` folder of the active work item.
// `after`: the fingerprint of the previous call; a `run` whose fingerprint equals it did not move the state:
// stop `no-progress`. An unreadable `after` throws, whatever the decision.
// Returns { action: 'run' | 'stop', command, reason, message, fingerprint, mode }.
// `mode`: `step-runner` or `direct` for a run (from `facts.subagentSpawnDepth`), null for every stop. It is not in the fingerprint.
// `fingerprint` is null for the stops not-installed, companion, no-work-item and no-spec (no readable work item).
// Order of the stops: not-installed, companion, no-work-item, no-spec, closed, epic, spike-without-tdd,
// supervision-invalid, adr-to-accept, no-progress (replaces a run only), reserved-command.
export function autopilotDecision(facts, after) {
  if (after !== undefined) assertReadableFingerprint(after)
  if (!facts.installed) {
    return decision('stop', STEP_COMMANDS.init, 'not-installed', `atelier n’est pas installé dans ce projet : lance ${STEP_COMMANDS.init}.`)
  }
  if (facts.companionProblem) {
    return decision('stop', STEP_COMMANDS.init, 'companion', `${facts.companionProblem} Corrige ou configure le compagnon : ${STEP_COMMANDS.init}.`)
  }
  const workItem = facts.workItem
  if (!workItem) {
    return decision('stop', null, 'no-work-item', facts.nextStep || 'Aucun chantier actif : désigne celui à mener (/atelier:use <ID>).')
  }
  if (!workItem.directory || workItem.testDrivenPhase == null) {
    return decision('stop', STEP_COMMANDS.new, 'no-spec', `Pas de spec pour ${workItem.id} : ouvre le chantier avec ${STEP_COMMANDS.new}.`)
  }
  const { nextCommand = null } = facts
  const fingerprint = fingerprintOf(workItem, nextCommand)
  const stop = (command, reason, message) => decision('stop', command, reason, message, fingerprint)
  if (workItem.status === 'done' || workItem.status === 'abandoned') {
    return stop(null, 'closed', `${workItem.id} est ${workItem.status === 'done' ? 'clôturé' : 'abandonné'} : rien à enchaîner.`)
  }
  const type = String(workItem.type ?? '').toUpperCase()
  if (type === 'EPIC') {
    return stop(null, 'epic', `${workItem.id} est un EPIC : l’autopilot ne mène pas les EPIC, mène ses chantiers un par un.`)
  }
  // `workItem.tdd` is the `tdd` of the spec header, not the effective TDD of the current slice.
  if (isSpikeWithoutTdd({ type, tdd: workItem.tdd })) {
    return stop(null, 'spike-without-tdd', `${workItem.id} est un SPIKE sans TDD : l’autopilot ne le mène pas.`)
  }
  if (workItem.supervisionProblem) {
    return stop(null, 'supervision-invalid', `Supervision illisible : ${workItem.supervisionProblem} Corrige-la avant de relancer l’autopilot.`)
  }
  const proposed = [...(facts.proposedAdrs ?? [])].sort()
  if (proposed.length > 0) {
    const command = `/atelier:${FIXED_NAMES.adr} ${proposed[0].slice(0, 4)}`
    return stop(command, 'adr-to-accept', `Un ADR est proposé et attend ton accord : lance ${command}.`)
  }
  if (RUNNABLE_COMMANDS.includes(nextCommand)) {
    if (fingerprint === after) {
      return stop(nextCommand, 'no-progress', `L’étape ${nextCommand} n’a rien changé à l’état du chantier : lance-la toi-même pour voir ce qui bloque.`)
    }
    return decision('run', nextCommand, null, `Prochaine étape : ${nextCommand}.`, fingerprint, stepMode(facts.subagentSpawnDepth))
  }
  if (typeof nextCommand !== 'string' || nextCommand === '') {
    // Readable work item without a designated command: the next step is the user's.
    return stop(null, 'reserved-command', facts.nextStep || 'Aucune commande d’étape n’est désignée : la suite te revient.')
  }
  return stop(nextCommand, 'reserved-command', `La prochaine commande te revient : lance ${nextCommand}.`)
}
