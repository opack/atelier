import assert from 'node:assert/strict'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { FIXED_NAMES } from '../lib/common.mjs'
import { pointTo, workItemDirectoryOf } from './helpers.mjs'
import { clientWithDecoys, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { UNREADABLE_CAUSES, mixedLanguagesRepository } from './helpers-language.mjs'
import { escapeRegExp } from '../lib/common.mjs'
import { assertLine, template } from './helpers.mjs'
import { clientOf, configurationOf } from './helpers-companion.mjs'

// Work items of unknown language in a companion: the data give the path of the spec from the root of the
// companion, the messages its full path, since the user reads them from the project.

describe('work items of unknown language in a companion', () => {
  const configDir = configDirectory()
  const companion = mixedLanguagesRepository()
  const project = clientWithDecoys()
  writeRegistry(configDir, { 'github.com/client/app': companion })
  pointTo(project, 'FEAT-30')

  // The outputs { stdout, stderr } of a command run in the project, which succeeds.
  function run(...cliArguments) {
    const { status, stdout, stderr, output } = inClient(project, configDir, ...cliArguments)
    assert.equal(status, 0, `${cliArguments.join(' ')}\n${output}`)
    return { stdout, stderr }
  }

  it('list --json et overview --json donnent la spec relative à la racine du compagnon, y compris pour un chantier d’une autre de ses branches [FEAT-62 AC-4]', () => {
    const listed = JSON.parse(run('list', '--json', '--all').stdout)
    const { workItems } = JSON.parse(run('overview', '--json').stdout)
    for (const [command, items] of [['list', listed], ['overview', workItems]]) {
      const unreadable = items.filter((item) => item.step === 'unreadable')
      assert.deepEqual(unreadable.map((item) => [item.id, item.unreadable]), UNREADABLE_CAUSES, command)
    }
  })

  it('follow-ups, list --ready, status et le démarrage de session nomment la spec par son chemin absolu dans le compagnon [FEAT-62 AC-4]', () => {
    const messages = [
      ['FEAT-32', 'follow-ups', run('follow-ups').stderr],
      ['FEAT-30', 'list --ready', run('list', '--ready').stderr],
      ['FEAT-30', 'status', run('status').stdout],
      ['FEAT-30', 'hook-session-start', run('hook-session-start').stdout],
    ]
    for (const [id, command, message] of messages) {
      const spec = join(workItemDirectoryOf(companion, id), FIXED_NAMES.spec).replaceAll('\\', '/')
      const lines = message.replaceAll('\\', '/').split(/\r?\n/)
      const named = lines.some((line) => line.includes(spec) && /language/.test(line) && /["«]\s*de\s*["»]/.test(line))
      assert.ok(named, `${command} : aucune ligne ne nomme ${spec}, la clé et la valeur dans\n${message}`)
    }
  })
})

// The session start in a companion follows the language of its configuration: the process section is injected in
// that language, and an unknown one is reported.

describe('session start in a companion, by language of its configuration', () => {
  const escaped = (text) => new RegExp(escapeRegExp(text))

  it('le démarrage de session signale une langue inconnue du compagnon sans échouer [FEAT-62 AC-3]', () => {
    const { companion, atelier } = clientOf('de')
    const { status, stdout, output } = atelier('hook-session-start')
    assert.equal(status, 0, output)
    assertLine(stdout, [/^Compagnon atelier :/])
    assertLine(stdout.replaceAll('\\', '/'), [escaped(configurationOf(companion)), /language/, /"de"/])
  })

  it('le démarrage de session injecte la section Process dans la langue du projet [FEAT-62 AC-19]', () => {
    const { atelier, run } = clientOf('en')
    const { status, stdout, output } = atelier('hook-session-start')
    assert.equal(status, 0, output)
    assert.ok(stdout.includes(run('process').stdout.trimEnd()), `section d’atelier template process attendue :\n${stdout}`)
    // The lines that hold no path of the companion are those of the template.
    const linesOf = (name) => template(name).split(/\r?\n/).filter((line) => line.startsWith('- ') && !/docs\/|\.claude\//.test(line))
    for (const line of linesOf('en/process')) assert.ok(stdout.includes(line), `ligne anglaise attendue : ${line}\n${stdout}`)
    for (const line of linesOf('process')) assert.ok(!stdout.includes(line), `ligne française injectée : ${line}`)
  })

  it('le démarrage de session ne rend la section Process dans aucune langue quand celle du projet est inconnue, et en donne la raison [FEAT-62 AC-19]', () => {
    const { companion, atelier } = clientOf('de')
    const { status, stdout, output } = atelier('hook-session-start')
    assert.equal(status, 0, output)
    assertLine(stdout.replaceAll('\\', '/'), [/^Section Process non rendue : /, escaped(configurationOf(companion)), /"de"/, /\bfr\b.{1,6}\ben\b/])
    assert.ok(!stdout.includes('## Process (atelier)'), stdout)
  })
})
