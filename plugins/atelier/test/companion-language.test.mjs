import assert from 'node:assert/strict'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { FIXED_NAMES } from '../lib/common.mjs'
import { pointTo, workItemDirectoryOf } from './helpers.mjs'
import { clientWithDecoys, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { UNREADABLE_CAUSES, mixedLanguagesRepository } from './helpers-language.mjs'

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
