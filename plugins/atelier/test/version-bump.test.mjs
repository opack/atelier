import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { assertLine, atelierOk, atelierRun, commitFiles, makeWorkItemsRepository } from './helpers.mjs'
import { reviewedRepository, validVersion, versionedFiles, workItemStatus, writeConfig } from './helpers-version-bump.mjs'

// The `version` key of .claude/atelier.json: which values are refused, which commands report them,
// and what an invalid key does to the review.

const KEYS = ['onClose', 'command', 'files']
// The value `undefined` removes the key.
const withKey = (key, value) => ({ ...validVersion, [key]: value })

// The keys of `version` named by the output of a command.
const keysNamedIn = (output) => KEYS.filter((key) => new RegExp(`\\b${key}\\b`).test(output))

// What `status` says as text, then as JSON (without the list of the documents, also called `files`).
function statusOutputs(directory) {
  const summary = JSON.parse(atelierOk(directory, 'status', '--json'))
  delete summary.workItem?.files
  return [atelierOk(directory, 'status'), JSON.stringify(summary)]
}

const invalidValues = [
  ['onClose', 'hors des quatre valeurs admises', ['build', 'Patch', '', undefined, 1]],
  ['command', 'absente ou sans {level}', [undefined, '', 'node scripts/bump.mjs patch', 42]],
  ['files', 'absent, vide ou qui n’est pas un tableau de chemins', [undefined, [], 'package.json', [42]]],
  ['files', 'avec un motif', [['*.json'], ['package.json', '**/plugin.json']]],
  ['files', 'avec un « .. » ou un chemin absolu', [['../package.json'], ['package.json', 'src/../../package.json'], ['/etc/version']]],
  ['files', 'sous .claude/ ou dans le dossier des chantiers', [['.claude/atelier.json'], ['package.json', 'docs/work-items/FEAT-20-x/version.txt']]],
]

describe('version key of the configuration', () => {
  let directory
  before(() => {
    directory = makeWorkItemsRepository({ branches: { 'feat/FEAT-20-x': [{ id: 'FEAT-20' }] }, checkout: 'feat/FEAT-20-x' })
  })

  for (const [key, label, values] of invalidValues) {
    it(`status signale ${key} ${label}, et cette clé seulement [FEAT-114 AC-1]`, () => {
      for (const value of values) {
        writeConfig(directory, withKey(key, value))
        for (const output of statusOutputs(directory)) {
          assert.match(output, /\bversion\b/, JSON.stringify(value))
          assert.deepEqual(keysNamedIn(output), [key], `${JSON.stringify(value)}\n${output}`)
        }
      }
    })
  }

  it('status nomme chaque clé fautive quand il y en a plusieurs [FEAT-114 AC-1]', () => {
    writeConfig(directory, { onClose: 'build', command: 'npm version', files: [] })
    assert.deepEqual(keysNamedIn(atelierOk(directory, 'status')), KEYS)
  })

  it('status signale une clé version qui n’est pas un objet [FEAT-114 AC-1]', () => {
    writeConfig(directory, 'patch')
    for (const output of statusOutputs(directory)) assert.match(output, /\bversion\b/)
  })

  it('status signale un fichier dans le dossier des chantiers déclaré par workItemsDir [FEAT-114 AC-1]', () => {
    writeConfig(directory, withKey('files', ['suivi/items/version.txt']), { workItemsDir: 'suivi/items' })
    assert.deepEqual(keysNamedIn(atelierOk(directory, 'status')), ['files'])
  })

  it('status signale un fichier dont le chemin n’est pas écrit comme git le liste [FEAT-114 AC-1]', () => {
    for (const path of ['./package.json', 'a//b', 'a\\b']) {
      writeConfig(directory, withKey('files', [path]))
      for (const output of statusOutputs(directory)) assert.deepEqual(keysNamedIn(output), ['files'], `${path}\n${output}`)
    }
  })

  it('status ne signale rien pour une clé valide, quelle que soit la politique, ni sans clé version [FEAT-114 AC-1]', () => {
    for (const version of [undefined, ...['patch', 'minor', 'major', 'none'].map((onClose) => withKey('onClose', onClose))]) {
      writeConfig(directory, version)
      for (const output of statusOutputs(directory)) {
        assert.deepEqual(keysNamedIn(output), [], output)
        assert.doesNotMatch(output, /\bversion\b/)
      }
    }
  })
})

describe('invalid version key and the review', () => {
  const invalidVersions = {
    onClose: withKey('onClose', 'build'),
    command: withKey('command', 'node scripts/bump.mjs patch'),
    files: withKey('files', ['package.json', '../package.json']),
  }

  for (const [key, version] of Object.entries(invalidVersions)) {
    it(`${key} invalide : close-check le signale, qu’il accepte une revue à jour ou refuse une montée de version, qui compte comme du code [FEAT-114 AC-1]`, () => {
      const namesKey = [new RegExp(`\\b${key}\\b`)]
      const directory = reviewedRepository({ version })
      const current = atelierRun(directory, 'close-check')
      assert.equal(current.status, 0, current.output)
      assertLine(current.output, namesKey)

      commitFiles(directory, { 'package.json': versionedFiles['package.json'].replace('1.2.3', '1.2.4') }, 'chore: bump')
      assert.equal(workItemStatus(directory).reviewState, 'stale')
      const stale = atelierRun(directory, 'close-check')
      assert.equal(stale.status, 2, stale.output)
      assertLine(stale.output, [/Revue obsolète/, /package\.json/])
      assertLine(stale.output, namesKey)
    })
  }

  it('close-check ne signale rien pour une clé valide [FEAT-114 AC-1]', () => {
    const { status, output } = atelierRun(reviewedRepository(), 'close-check')
    assert.equal(status, 0, output)
    assert.deepEqual(keysNamedIn(output), [])
  })

  it('le hook de démarrage de session et le bandeau ne signalent pas une clé invalide [FEAT-114 AC-1]', () => {
    const directory = reviewedRepository()
    for (const version of [...Object.values(invalidVersions), withKey('files', undefined), withKey('files', [42]), 'patch']) {
      writeConfig(directory, version)
      const reminder = atelierOk(directory, 'hook-session-start')
      assert.match(reminder, /Chantier : FEAT-20/)
      for (const output of [reminder, atelierOk(directory, 'status', '--band')]) {
        assert.deepEqual(keysNamedIn(output), [], output)
        assert.doesNotMatch(output, /\bversion\b/)
      }
    }
  })
})
