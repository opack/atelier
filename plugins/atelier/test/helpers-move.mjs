import assert from 'node:assert/strict'
import { atelierRun, git, headOf } from './helpers.mjs'
import { assertRefused, decisionsOf, pointerOf, specOf } from './helpers-pointer.mjs'

// Shared by the tests of `atelier move` (FEAT-119): the current branch, the entries of decisions.md written today,
// and a move expected to be refused without writing anything.

// The current branch of `directory`.
const currentOf = (directory) => git(directory, 'rev-parse', '--abbrev-ref', 'HEAD').trim()

// The entries of decisions.md dated today (UTC), outside comments: each heading with its body.
function entriesOfToday(text) {
  const day = new Date().toISOString().slice(0, 10)
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/^(?=## )/m)
    .filter((block) => block.startsWith(`## ${day} `))
}

// Runs `atelier move <id> <args> --json` and asserts it is refused without writing anything (pointer, spec,
// decisions.md, HEAD, current branch, no git action given); → the run.
function refusedMove(directory, id, ...args) {
  const before = { head: headOf(directory), branch: currentOf(directory), pointer: pointerOf(directory), spec: specOf(directory, id), decisions: decisionsOf(directory, id) }
  const run = atelierRun(directory, 'move', id, ...args, '--json')
  assertRefused(directory, id, run, { pointer: before.pointer, spec: before.spec })
  assert.equal(decisionsOf(directory, id), before.decisions, 'decisions.md intact')
  assert.equal(headOf(directory), before.head, 'HEAD intacte')
  assert.equal(currentOf(directory), before.branch, 'aucune bascule')
  assert.doesNotMatch(run.stdout, /switch|--ff-only/)
  return run
}

export { currentOf, entriesOfToday, refusedMove }
