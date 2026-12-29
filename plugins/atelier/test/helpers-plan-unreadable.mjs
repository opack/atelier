import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { workItemDirectoryOf } from './helpers.mjs'

// Shared by the tests of an unreadable plan: `plan` with one faulty row, in its slice 2, and what a message says of it.
const withUnknownField = (plan) => plan.replace('| AC couverts | AC-2 |', '| Priorité | haute |  |\n$&')
const UNKNOWN_FIELD = [/tranche 2/i, /Priorité/]

function writePlan(directory, id, plan) {
  writeFileSync(join(workItemDirectoryOf(directory, id), 'plan.md'), plan)
}

// Checks that `message` names the plan, then what each pattern of `fault` matches: the slice and the faulty element.
function assertNamesPlan(message, fault, label = 'message') {
  for (const pattern of [/plan\.md/, ...fault]) {
    assert.match(message, pattern, `${label} : ${pattern} attendu dans\n${message}`)
  }
}

export { assertNamesPlan, UNKNOWN_FIELD, withUnknownField, writePlan }
