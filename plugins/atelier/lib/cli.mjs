// Command-line entry point of atelier, used by the skills (through `atelier <command>`)
// and by the hooks. Every user-facing message is in French, like the rest of the method.

import { FIXED_NAMES } from './common.mjs'
import { commandAdr } from './cli/adr.mjs'
import { commandAgentSettings } from './cli/agent-settings.mjs'
import { commandAutopilot } from './cli/autopilot.mjs'
import { commandBranches } from './cli/branches.mjs'
import { commandBumpVersion } from './cli/version-bump.mjs'
import { commandCheckMerge } from './cli/check-merge.mjs'
import { commandChecks } from './cli/checks.mjs'
import { hookChecks } from './cli/checks-hook.mjs'
import { commandCompanion } from './cli/companion.mjs'
import { commandCommitDocs } from './cli/commit-docs.mjs'
import { commandCheckCommits, commandConventions } from './cli/conventions.mjs'
import { commandCloseCheck, commandSetStatus } from './cli/close.mjs'
import { commandDecisions } from './cli/decisions.mjs'
import { commandRecordDelivery } from './cli/delivery.mjs'
import { commandCheckProcess, commandTemplate } from './cli/docs.mjs'
import { commandCloseFollowUp, commandFollowUps } from './cli/follow-ups.mjs'
import { commandEpicLot } from './cli/epic-lots.mjs'
import { commandNewTests } from './cli/new-tests.mjs'
import { clearBaseRefCache } from './cli/identifiers.mjs'
import { commandList } from './cli/list.mjs'
import { commandOpen, commandPath } from './cli/list-open.mjs'
import { commandOverview } from './cli/overview.mjs'
import { commandBase } from './cli/integration.mjs'
import { commandMove } from './cli/pointer-move.mjs'
import { commandUse } from './cli/pointer-use.mjs'
import { commandStatus, hookSessionStart } from './cli/next-step.mjs'
import { commandNextId, commandReserve } from './cli/registry-command.mjs'
import { commandRecordReview } from './cli/review-traces.mjs'
import { commandRemote } from './cli/remote-command.mjs'
import { clearRemoteCache } from './cli/remote.mjs'
import { commandRepoState } from './cli/repo-state.mjs'
import { commandReviewMeasures } from './cli/review-measures.mjs'
import { commandReviewIds } from './cli/review-points.mjs'
import { commandSetReviewed } from './cli/review.mjs'
import { commandCheckPlan } from './cli/slices.mjs'
import { commandCheckSpec, commandSign } from './cli/spec.mjs'
import { commandSwitchAfterNew } from './cli/switch-after-new.mjs'
import { hookGate } from './cli/stop-hook.mjs'
import { commandTitle } from './cli/title.mjs'
import { hookTitle } from './cli/title-hook.mjs'
import { commandSetSupervision } from './cli/supervision.mjs'
import { commandFreezeTests, commandReopenTests, commandSetTdd, commandTestsChanged } from './cli/tdd.mjs'
import { commandSetUser } from './cli/user.mjs'
import { commandBypass, hookGuard } from './cli/write-guard.mjs'

export const commands = {
  [FIXED_NAMES.adr]: commandAdr,
  'next-id': commandNextId,
  reserve: commandReserve,
  'new-tests': commandNewTests,
  conventions: commandConventions,
  'check-commits': commandCheckCommits,
  status: commandStatus,
  title: commandTitle,
  autopilot: commandAutopilot,
  use: commandUse,
  move: commandMove,
  branches: commandBranches,
  list: commandList,
  overview: commandOverview,
  path: commandPath,
  open: commandOpen,
  base: commandBase,
  'check-spec': commandCheckSpec,
  'check-plan': commandCheckPlan,
  'epic-lot': commandEpicLot,
  'check-process': commandCheckProcess,
  template: commandTemplate,
  sign: commandSign,
  'set-user': commandSetUser,
  'set-status': commandSetStatus,
  'freeze-tests': commandFreezeTests,
  'reopen-tests': commandReopenTests,
  'set-tdd': commandSetTdd,
  'set-supervision': commandSetSupervision,
  'set-reviewed': commandSetReviewed,
  'record-review': commandRecordReview,
  'record-delivery': commandRecordDelivery,
  'close-check': commandCloseCheck,
  'tests-changed': commandTestsChanged,
  'review-ids': commandReviewIds,
  decisions: commandDecisions,
  'review-measures': commandReviewMeasures,
  bypass: commandBypass,
  checks: commandChecks,
  'bump-version': commandBumpVersion,
  'check-merge': commandCheckMerge,
  companion: commandCompanion,
  'commit-docs': commandCommitDocs,
  remote: commandRemote,
  'repo-state': commandRepoState,
  'follow-ups': commandFollowUps,
  'close-follow-up': commandCloseFollowUp,
  'agent-settings': commandAgentSettings,
  'switch-after-new': commandSwitchAfterNew,
  'hook-guard': hookGuard,
  'hook-gate': hookGate,
  'hook-checks': hookChecks,
  'hook-session-start': hookSessionStart,
  'hook-title': hookTitle,
}

export function main(argumentList) {
  // No state kept from one call to the next (ADR 0033): the caches of git reads start empty.
  clearRemoteCache()
  clearBaseRefCache()
  const [commandName, ...rest] = argumentList
  const command = commands[commandName]
  if (!command) {
    console.error(`Usage : atelier <${Object.keys(commands).join(' | ')}>`)
    process.exit(1)
  }
  return command(rest)
}
