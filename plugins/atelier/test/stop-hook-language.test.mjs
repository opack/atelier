import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { commitFiles, implementedSlice, temporaryDirectory } from './helpers.mjs'
import { hookIn } from './helpers-companion.mjs'
import { setHeader } from './helpers.mjs'
import { atelierOk, commitSpec, threeSlices } from './helpers.mjs'
import { assertNamesPlan, UNKNOWN_FIELD, withUnknownField, writePlan } from './helpers-plan-unreadable.mjs'

// The end of turn when the active work item is signed in an unknown language: the checks of the project do
// not depend on that language, so they run as for a readable work item, and the spec to correct is named.

// FEAT-20 active in `language`, signed, in slice 2 of a plan with its tests frozen, and code changed since
// the last commit. The only check of the project counts its runs outside the repository, and fails when asked to.
function changedCodeIn(language, { fails }) {
  const { directory } = implementedSlice({ slice: 2, extra: { language } })
  const counter = join(temporaryDirectory('atelier-stop-hook-runs-'), 'runs').replace(/\\/g, '/')
  const script = `require('fs').appendFileSync('${counter}', 'x')${fails ? ";console.log('1 failing');process.exit(1)" : ''}`
  const checks = [{ name: 'compteur', command: `node -e "${script}"` }]
  commitFiles(directory, { '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', checks }) })
  writeFileSync(join(directory, 'src', 'now.mjs'), 'export const now = 2\n')
  return { directory, runs: () => (existsSync(counter) ? readFileSync(counter, 'utf8').length : 0) }
}

const endOfTurn = (directory) => hookIn(directory, temporaryDirectory('atelier-stop-hook-config-'), 'hook-gate')

function assertNamesSpec(message) {
  for (const pattern of [/docs\/work-items\/FEAT-20-x\/spec\.md/, /language/, /["«]\s*de\s*["»]/]) assert.match(message, pattern)
}

describe('hook-gate: active work item of unknown language', () => {
  it('un contrôle rouge bloque la fin de tour comme pour un chantier lisible, et le message nomme aussi la spec à corriger [FEAT-62 AC-4]', () => {
    for (const language of ['fr', 'de']) {
      const { directory, runs } = changedCodeIn(language, { fails: true })
      const { status, stdout, stderr } = endOfTurn(directory)
      assert.equal(runs(), 1, `${language} : contrôle lancé\n${stdout}${stderr}`)
      assert.equal(status, 2, `${language}\n${stdout}${stderr}`)
      assert.match(stderr, /« compteur » échoue/, language)
      assert.match(stderr, /1 failing/, language)
      // Of a blocked end of turn, only the error output is read.
      if (language === 'de') assertNamesSpec(stderr)
    }
  })

  it('un contrôle vert laisse finir le tour, et le message nomme la spec à corriger [FEAT-62 AC-4]', () => {
    const { directory, runs } = changedCodeIn('de', { fails: false })
    const { status, stdout, stderr } = endOfTurn(directory)
    assert.equal(runs(), 1, `contrôle lancé\n${stdout}${stderr}`)
    assert.equal(status, 0, stderr)
    assertNamesSpec(JSON.parse(stdout).systemMessage)
  })
})

describe('hook-gate: active work item that cannot be read, tests first', () => {
  it('la fin de tour ne lance aucun contrôle, comme pour un chantier lisible, et le message nomme la spec, la clé et la valeur [FEAT-62 AC-4, AC-13]', () => {
    for (const [key, value] of [['language', 'de'], ['slice', 'chantier']]) {
      const { directory, runs } = changedCodeIn('fr', { fails: true })
      setHeader(directory, 'FEAT-20', { tests_commit: '', [key]: value })
      writeFileSync(join(directory, 'src', 'now.mjs'), 'export const now = 3\n')
      const { status, stdout, stderr } = endOfTurn(directory)
      assert.equal(status, 0, `${key}\n${stdout}${stderr}`)
      assert.equal(runs(), 0, `${key} : aucun contrôle attendu\n${stdout}${stderr}`)
      const { systemMessage } = JSON.parse(stdout)
      assert.doesNotMatch(systemMessage, /impossible/, key)
      for (const pattern of [/docs\/work-items\/FEAT-20-x\/spec\.md/, new RegExp(`\\b${key}\\b`), new RegExp(`["«]\\s*${value}\\s*["»]`)]) assert.match(systemMessage, pattern)
    }
  })
})

describe('hook-gate: active work item whose plan cannot be read', () => {
  it('un contrôle rouge bloque la fin de tour comme pour un plan lisible, et le message nomme aussi le plan à corriger [FEAT-134 AC-7]', () => {
    const { directory, runs } = changedCodeIn('fr', { fails: true })
    writePlan(directory, 'FEAT-20', withUnknownField(threeSlices))
    const { status, stdout, stderr } = endOfTurn(directory)
    assert.equal(runs(), 1, `contrôle lancé\n${stdout}${stderr}`)
    assert.equal(status, 2, `${stdout}${stderr}`)
    assert.match(stderr, /« compteur » échoue/)
    assertNamesPlan(stderr, UNKNOWN_FIELD)
  })

  it('pendant une réouverture des tests en revue du chantier, la fin de tour ne lance aucun contrôle, et le message nomme le plan [FEAT-134 AC-7]', () => {
    const { directory, runs } = changedCodeIn('fr', { fails: true })
    setHeader(directory, 'FEAT-20', { slice: 'work-item', last_slice: '3' })
    atelierOk(directory, 'reopen-tests', 'cas oublié')
    commitSpec(directory)
    writePlan(directory, 'FEAT-20', withUnknownField(threeSlices))
    writeFileSync(join(directory, 'src', 'now.mjs'), 'export const now = 3\n')
    const { status, stdout, stderr } = endOfTurn(directory)
    assert.equal(status, 0, `${stdout}${stderr}`)
    assert.equal(runs(), 0, `aucun contrôle attendu\n${stdout}${stderr}`)
    assertNamesPlan(stdout, UNKNOWN_FIELD)
  })
})
