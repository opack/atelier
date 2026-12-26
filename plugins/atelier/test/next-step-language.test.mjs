import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertLine, atelierRun, makeRepository, makeSlicedRepository, setHeader, threeSlices } from './helpers.mjs'
import { setProjectLanguage } from './helpers-language.mjs'

// `atelier status`, the session start hook and the autopilot when a language is unknown: the problem is
// reported, never an exit in error.

// The standard output of a command that succeeds.
function outputOf(directory, ...cliArguments) {
  const { status, stdout, output } = atelierRun(directory, ...cliArguments)
  assert.equal(status, 0, `${cliArguments.join(' ')}\n${output}`)
  return stdout
}

describe('active work item of unknown language', () => {
  // FEAT-20 active: signed, in slice 2 of a French plan, or in draft without a plan.
  const signed = makeSlicedRepository({ plan: threeSlices, header: { slice: 2 } })
  const draft = makeSlicedRepository({ plan: null })
  setHeader(signed, 'FEAT-20', { language: 'de' })
  setHeader(draft, 'FEAT-20', { language: 'de', status: 'draft' })
  const specCause = [/docs\/work-items\/FEAT-20-x\/spec\.md/, /language/, /["«]\s*de\s*["»]/]

  it('status et le démarrage de session nomment le chantier, sa spec, la clé et la valeur, sans échouer [FEAT-62 AC-4]', () => {
    for (const [label, directory] of [['signé', signed], ['brouillon', draft]]) {
      for (const command of ['status', 'hook-session-start']) {
        const output = outputOf(directory, command)
        assertLine(output, [/^Chantier : FEAT-20 /], `${command}, ${label}`)
        assertLine(output, specCause, `${command}, ${label}`)
      }
    }
  })

  it('status --json rend l’état du chantier signé et la cause, sans tranche lue dans un plan illisible [FEAT-62 AC-4]', () => {
    const output = outputOf(signed, 'status', '--json')
    const { id, status, sliceCount } = JSON.parse(output).workItem
    assert.deepEqual([id, status], ['FEAT-20', 'signed'])
    assert.notEqual(sliceCount, 3, 'plan lu en français')
    for (const pattern of [specCause[0], specCause[1], /"de\\*"|«\s*de\s*»/]) assert.match(output, pattern)
  })

  it('status --band montre que le chantier signé est illisible [FEAT-62 AC-4]', () => {
    const { lines } = JSON.parse(outputOf(signed, 'status', '--band'))
    const text = lines.flat().map((segment) => segment.text).join(' ')
    assert.match(text, /FEAT-20/)
    assert.match(text, /illisible|language/)
  })

  it('l’autopilot s’arrête sur un chantier signé illisible, en nommant sa spec [FEAT-62 AC-4]', () => {
    const { action, message } = JSON.parse(outputOf(signed, 'autopilot', '--json'))
    assert.equal(action, 'stop')
    assertLine(message, specCause)
  })
})

describe('unknown language in the configuration', () => {
  it('status et le démarrage de session le signalent sans échouer, avec ou sans chantier actif [FEAT-62 AC-3]', () => {
    for (const [label, directory, workItem] of [['chantier actif', makeSlicedRepository(), 'FEAT-20'], ['aucun chantier actif', makeRepository(), null]]) {
      for (const [language, value] of [['de', /"de\\*"|«\s*de\s*»/], [null, /\bnull\b/]]) {
        setProjectLanguage(directory, language)
        for (const command of ['status', 'hook-session-start']) {
          const output = outputOf(directory, command)
          assertLine(output, [/\.claude\/atelier\.json/, /language/, value], `${command}, ${label}, ${language}`)
          if (workItem) assertLine(output, [/^Chantier : FEAT-20 /], command)
        }
        const json = outputOf(directory, 'status', '--json')
        assert.equal(JSON.parse(json).workItem?.id ?? null, workItem)
        for (const pattern of [/\.claude\/atelier\.json/, /language/, value]) assert.match(json, pattern, `status --json, ${label}`)
      }
      setProjectLanguage(directory, 'en')
      for (const command of ['status', 'hook-session-start']) {
        assert.doesNotMatch(outputOf(directory, command), /atelier\.json/, `${command}, ${label}, langue connue`)
      }
    }
  })
})
