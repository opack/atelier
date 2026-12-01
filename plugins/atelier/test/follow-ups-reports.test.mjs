import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { FIXED_NAMES } from '../lib/common.mjs'
import { reportCloseProblems } from '../lib/follow-ups.mjs'

// The reports of this repository, migrated by FEAT-45 to « Dette assumée » and « Suites »: each one
// passes the close check of its follow-ups. A branch opened before FEAT-45 migrates its report when
// it merges the default branch.

const workItemsRoot = fileURLToPath(new URL(`../../../${FIXED_NAMES.workItemsDir}/`, import.meta.url))

describe('bilans du dépôt', () => {
  it('chaque bilan du dépôt passe le contrôle de clôture de ses suites [FEAT-45 AC-9]', () => {
    const reports = readdirSync(workItemsRoot)
      .map((name) => join(workItemsRoot, name, FIXED_NAMES.report))
      .filter((path) => existsSync(path))
    assert.ok(reports.length >= 35, `${reports.length} bilans trouvés`)
    const failing = reports
      .map((path) => ({ path, problems: reportCloseProblems(readFileSync(path, 'utf8')) }))
      .filter(({ problems }) => problems.length)
      .map(({ path, problems }) => `${path.slice(workItemsRoot.length)} : ${problems.join(' ; ')}`)
    assert.deepEqual(failing, [])
  })
})
