// autopilot command: `atelier autopilot --json` says whether the autopilot runs the next step command
// or stops, from the same reading of the state as `atelier status --json`.

import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { isAdrFileName } from '../adr.mjs'
import { assertReadableFingerprint, autopilotDecision } from '../autopilot.mjs'
import { FIXED_NAMES } from '../common.mjs'
import { readStatus } from './next-step.mjs'

// Names of the ADR files proposed in the `adr/` folder of the work item (not those of its sub-folders,
// rejected ones included, nor files that are not ADRs).
function proposedAdrNames(workItemDirectory) {
  const folder = join(workItemDirectory, FIXED_NAMES.adr)
  if (!existsSync(folder)) return []
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isFile() && isAdrFileName(entry.name))
    .map((entry) => entry.name)
}

export function commandAutopilot(options) {
  const usage = () => {
    console.error('Usage : atelier autopilot --json [--after <empreinte>]')
    process.exit(2)
  }
  // Only `--json` and `--after <value>` are accepted: anything else is refused before reading the state.
  let json = false
  let after
  for (let index = 0; index < options.length; index++) {
    if (options[index] === '--json') json = true
    else if (options[index] === '--after' && after === undefined && index + 1 < options.length) after = options[++index]
    else usage()
  }
  if (!json) usage()
  if (after !== undefined) {
    try {
      assertReadableFingerprint(after)
    } catch (error) {
      console.error(error.message)
      process.exit(2)
    }
  }
  const { summary, workItem } = readStatus(['--json'])
  const directory = summary.workItem?.directory
  // `tdd` of the spec header, as written (not the effective TDD of the slice).
  const tdd = workItem?.spec?.data.tdd ?? null
  const facts = {
    ...summary,
    workItem: summary.workItem ? { ...summary.workItem, tdd } : null,
    proposedAdrs: directory ? proposedAdrNames(directory) : [],
    // Raw value, undefined when absent: the decision reads it.
    subagentSpawnDepth: process.env.CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH,
  }
  console.log(JSON.stringify(autopilotDecision(facts, after), null, 2))
}
