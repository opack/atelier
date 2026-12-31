import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { SWITCH_MODES } from '../lib/switch-after-new.mjs'

const pluginFile = (relativePath) => readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)), 'utf8')

describe('switch after new: contracts of the plugin files', () => {
  it('le manifeste déclare une option facultative dont les valeurs sont celles du code, « rester » par défaut [FEAT-69 AC-14]', () => {
    const option = JSON.parse(pluginFile('.claude-plugin/plugin.json')).userConfig.switch_after_new
    assert.equal(option.type, 'string')
    assert.notEqual(option.required, true)
    assert.equal(option.default, 'rester')
    assert.deepEqual([...option.options].sort(), Object.keys(SWITCH_MODES).sort())
  })

  it('la skill new résout la bascule par l’appel exact de la commande, valeur entre apostrophes et sans $ARGUMENTS [FEAT-69 AC-13]', () => {
    const expected = "atelier switch-after-new --user '${user_config.switch_after_new}'"
    const line = pluginFile('skills/new/SKILL.md').split(/\r?\n/).find((candidate) => candidate.includes('atelier switch-after-new'))
    assert.ok(line?.includes(expected), `appel attendu « ${expected} »`)
    assert.doesNotMatch(line, /\$ARGUMENTS/)
  })
})
