import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelier, atelierRun, makeRepository } from './helpers.mjs'

// `atelier switch-after-new [--user <value of the plugin option>] [--switch] [--no-switch]`
// gives { mode, warnings } as JSON, mode being 'stay' | 'return' | 'ask'.

const UNSET = '${user_config.switch_after_new}'
const VALUES = ['rester', 'revenir', 'demander']

function resolved(directory, ...cliArguments) {
  return JSON.parse(atelier(directory, 'switch-after-new', ...cliArguments))
}

describe('switch after new: user option', () => {
  it('une option non réglée (texte ${user_config…} littéral, vide ou absente) laisse sur la branche créée, sans avertissement [FEAT-69 AC-1]', () => {
    const directory = makeRepository('main')
    for (const cliArguments of [['--user', UNSET], ['--user', ''], []]) {
      const { mode, warnings } = resolved(directory, ...cliArguments)
      assert.equal(mode, 'stay', cliArguments.join(' '))
      assert.deepEqual(warnings, [], cliArguments.join(' '))
    }
  })

  it('chaque valeur de l’option donne son mode, sans tenir compte de la casse ni des espaces autour [FEAT-69 AC-2]', () => {
    const directory = makeRepository('main')
    const expected = { rester: 'stay', revenir: 'return', demander: 'ask', Rester: 'stay', ' REVENIR ': 'return', '  Demander': 'ask' }
    for (const [value, expectedMode] of Object.entries(expected)) {
      const { mode, warnings } = resolved(directory, '--user', value)
      assert.equal(mode, expectedMode, `« ${value} »`)
      assert.deepEqual(warnings, [], `« ${value} »`)
    }
  })

  // « recommandé (…) » means « not set » for the options of the subagents only.
  it('une valeur inconnue est ignorée, avec un avertissement qui nomme l’option, la valeur et les valeurs possibles [FEAT-69 AC-3]', () => {
    const directory = makeRepository('main')
    for (const value of ['oui', 'yes', 'recommandé (rester)']) {
      const { mode, warnings } = resolved(directory, '--user', value)
      assert.equal(mode, 'stay', value)
      assert.equal(warnings.length, 1, value)
      for (const expected of ['switch_after_new', value, ...VALUES]) {
        assert.ok(warnings[0].includes(expected), `« ${expected} » absent de : ${warnings[0]}`)
      }
    }
  })
})

describe('switch after new: command parameters', () => {
  it('--switch et --no-switch l’emportent sur l’option, quelle que soit sa valeur [FEAT-69 AC-4]', () => {
    const directory = makeRepository('main')
    const options = [[], ...[UNSET, ...VALUES, 'oui'].map((value) => ['--user', value])]
    for (const option of options) {
      assert.equal(resolved(directory, ...option, '--switch').mode, 'stay', `${option.join(' ')} --switch`)
      assert.equal(resolved(directory, ...option, '--no-switch').mode, 'return', `${option.join(' ')} --no-switch`)
    }
  })

  // Code 2 is the refusal; code 1 would be a usage error, whose text may name the parameters too.
  it('--switch et --no-switch ensemble sont refusés, en nommant les deux paramètres [FEAT-69 AC-5]', () => {
    const directory = makeRepository('main')
    for (const parameters of [['--switch', '--no-switch'], ['--no-switch', '--switch'], ['--user', 'revenir', '--switch', '--no-switch']]) {
      const refused = atelierRun(directory, 'switch-after-new', ...parameters)
      assert.equal(refused.status, 2, refused.output)
      assert.equal(refused.stdout, '', parameters.join(' '))
      assert.match(refused.stderr, /--switch/)
      assert.match(refused.stderr, /--no-switch/)
    }
  })
})
