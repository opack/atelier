import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { readChangedFiles, selectTests } from '../../../scripts/affected-tests.mjs'
import { temporaryDirectory } from './helpers.mjs'
import { spawnSync } from 'node:child_process'
import { symlinkSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const lib = 'plugins/atelier/lib'
const test = 'plugins/atelier/test'

// The test files of the repository as the script sees them: paths from the repository root.
const testFiles = [
  'architecture.test.mjs',
  'architecture-names.test.mjs',
  'architecture-vocabulary.test.mjs',
  'close.test.mjs',
  'close-adr.test.mjs',
  'closet.test.mjs',
  'list-open.test.mjs',
  'list-output.test.mjs',
  'next-step.test.mjs',
  'next-step-command.test.mjs',
  'stop-hook.test.mjs',
  'stop-hook-reduced.test.mjs',
  'vocabulary.test.mjs',
].map((name) => `${test}/${name}`)

const architecture = [
  `${test}/architecture.test.mjs`,
  `${test}/architecture-names.test.mjs`,
  `${test}/architecture-vocabulary.test.mjs`,
]

const sorted = (selection) => (Array.isArray(selection) ? [...selection].sort() : selection)

describe('affected-tests : choix des tests', () => {
  it('un module de lib/ retient les tests de son domaine et les tests d\'architecture [FEAT-98 AC-12]', () => {
    assert.deepEqual(
      sorted(selectTests([`${lib}/close.mjs`], testFiles)),
      [...architecture, `${test}/close.test.mjs`, `${test}/close-adr.test.mjs`].sort(),
    )
  })

  it('un module de lib/cli/ retient les tests de son domaine et les tests d\'architecture [FEAT-98 AC-12]', () => {
    assert.deepEqual(
      sorted(selectTests([`${lib}/cli/stop-hook.mjs`], testFiles)),
      [...architecture, `${test}/stop-hook.test.mjs`, `${test}/stop-hook-reduced.test.mjs`].sort(),
    )
  })

  it('un module <domaine>-<sous-domaine> retient les tests de son domaine [FEAT-98 AC-12]', () => {
    assert.deepEqual(
      sorted(selectTests([`${lib}/list-open.mjs`], testFiles)),
      [...architecture, `${test}/list-open.test.mjs`, `${test}/list-output.test.mjs`].sort(),
    )
  })

  it('le domaine s\'arrête au premier segment : closet n\'est pas du domaine close [FEAT-98 AC-12]', () => {
    assert.ok(!selectTests([`${lib}/close.mjs`], testFiles).includes(`${test}/closet.test.mjs`))
  })

  it('un fichier de test modifié est retenu lui-même, sans test d\'architecture [FEAT-98 AC-12]', () => {
    assert.deepEqual(selectTests([`${test}/close-adr.test.mjs`], testFiles), [`${test}/close-adr.test.mjs`])
  })

  it('un fichier de test supprimé n\'est pas lancé [FEAT-98 AC-12]', () => {
    assert.deepEqual(
      sorted(selectTests([`${test}/removed.test.mjs`, `${test}/vocabulary.test.mjs`], testFiles)),
      [`${test}/vocabulary.test.mjs`],
    )
  })

  it('plusieurs fichiers touchés : chaque test n\'est retenu qu\'une fois [FEAT-98 AC-12]', () => {
    assert.deepEqual(
      sorted(selectTests([`${lib}/next-step.mjs`, `${lib}/cli/next-step.mjs`, `${test}/next-step.test.mjs`], testFiles)),
      [...architecture, `${test}/next-step.test.mjs`, `${test}/next-step-command.test.mjs`].sort(),
    )
  })

  it('un module de code sans fichier de test lance toute la suite [FEAT-98 AC-12]', () => {
    assert.equal(selectTests([`${lib}/work-item-facts.mjs`], testFiles), 'all')
  })

  it('une liste absente lance toute la suite [FEAT-98 AC-12]', () => {
    assert.equal(selectTests(null, testFiles), 'all')
  })

  for (const shared of [
    `${lib}/common.mjs`,
    `${lib}/vocabulary.mjs`,
    `${lib}/cli/common.mjs`,
    `${lib}/cli.mjs`,
    'plugins/atelier/bin/atelier',
    `${test}/helpers.mjs`,
    `${test}/helpers-adr.mjs`,
    'scripts/git-test-env.mjs',
    'scripts/git-test-env.gitconfig',
    'package.json',
    'plugins/atelier/hooks/hooks.json',
    'plugins/atelier/hooks/band.mjs',
    'plugins/atelier/types/index.d.ts',
  ]) {
    it(`un fichier partagé lance toute la suite : ${shared} [FEAT-98 AC-12]`, () => {
      assert.equal(selectTests([`${test}/close-adr.test.mjs`, shared], testFiles), 'all')
    })
  }
})

describe('affected-tests : lecture de la liste', () => {
  it('lit un chemin par ligne dans le fichier nommé par ATELIER_CHANGED_FILES [FEAT-98 AC-12]', () => {
    const directory = temporaryDirectory('atelier-affected-')
    const list = join(directory, 'changed-files')
    writeFileSync(list, `${lib}/close.mjs\n${test}/un fichier é.test.mjs\n`, 'utf8')
    assert.deepEqual(readChangedFiles({ ATELIER_CHANGED_FILES: list }), [`${lib}/close.mjs`, `${test}/un fichier é.test.mjs`])
  })

  it('sans ATELIER_CHANGED_FILES, la liste est absente [FEAT-98 AC-12]', () => {
    assert.equal(readChangedFiles({}), null)
  })

  it('un fichier de liste illisible donne une liste absente [FEAT-98 AC-12]', () => {
    const directory = temporaryDirectory('atelier-affected-')
    assert.equal(readChangedFiles({ ATELIER_CHANGED_FILES: join(directory, 'missing') }), null)
  })
})

describe('affected-tests : lancement', () => {
  it('lancé par un chemin qui passe par une jonction, le script choisit et annonce ses tests [FEAT-98 AC-12]', () => {
    const root = fileURLToPath(new URL('../../../', import.meta.url))
    const directory = temporaryDirectory('atelier-affected-')
    const link = join(directory, 'depot')
    symlinkSync(root, link, 'junction')
    const list = join(directory, 'changed-files')
    writeFileSync(list, `${test}/supprime-depuis-le-vert.test.mjs\n`, 'utf8')
    const result = spawnSync(process.execPath, [join(link, 'scripts', 'affected-tests.mjs')], {
      env: { ...process.env, ATELIER_CHANGED_FILES: list },
      encoding: 'utf8',
    })
    assert.equal(result.status, 0)
    assert.match(result.stderr, /Aucun test à lancer/)
  })
})
