import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, makeSlicedRepository, planNotAccepted } from './helpers.mjs'

// What `atelier autopilot --json` does with a supervision it cannot read: the level in force (`slice_supervision`)
// always stops it; the default of the project (`supervision` in `.claude/atelier.json`) only while the plan, whose
// wished level it gives, is still to be written.

// The decision for FEAT-20, in slice 1 of 3, with the header fields `header` and the default `projectDefault`.
function decisionOf(header, projectDefault) {
  const directory = makeSlicedRepository({ header })
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', supervision: projectDefault }))
  return JSON.parse(atelierOk(directory, 'autopilot', '--json'))
}

describe('autopilot and an unreadable supervision', () => {
  it('un défaut du projet invalide ne l’arrête que si le plan reste à faire [FEAT-147 AC-15]', () => {
    const toPlan = decisionOf(planNotAccepted, 'max')
    assert.deepEqual([toPlan.action, toPlan.reason], ['stop', 'supervision-invalid'], 'plan à faire')
    assert.match(toPlan.message, /\.claude\/atelier\.json/)
    const accepted = decisionOf({ slice_supervision: 'light' }, 'max')
    assert.deepEqual([accepted.action, accepted.command], ['run', '/atelier:write-tests'], 'plan accepté')
  })

  it('un niveau en vigueur illisible l’arrête, un niveau pas encore écrit ne l’arrête pas [FEAT-147 AC-15]', () => {
    const unreadable = decisionOf({ slice_supervision: 'Light' }, 'full')
    assert.deepEqual([unreadable.action, unreadable.reason], ['stop', 'supervision-invalid'])
    assert.match(unreadable.message, /Light/)
    const toPlan = decisionOf(planNotAccepted, 'full')
    assert.deepEqual([toPlan.action, toPlan.command], ['run', '/atelier:plan'])
  })
})
