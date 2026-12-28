import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { makeRepository } from './helpers.mjs'
import { clientWithCompanionInside, configDirectory, statusOf } from './helpers-companion.mjs'

// `codeReferencesDirectory` of `atelier status --json`: the folder of the reference files, that the
// skills hand to their agents; null when there is nothing to read there.

// Creates docs/code-references/ under `root`, empty, and returns its path as the status writes it.
function createReferencesFolder(root) {
  const folder = join(root, 'docs', 'code-references')
  mkdirSync(folder, { recursive: true })
  return folder.replaceAll('\\', '/')
}

function addReference(root) {
  const folder = createReferencesFolder(root)
  writeFileSync(join(folder, 'list-open.mjs'), 'export const open = []\n')
  return folder
}

describe('status --json: folder of the reference files', () => {
  it('donne dans un projet le chemin absolu du dossier, null s’il est absent ou vide [FEAT-140 AC-9]', () => {
    const configDir = configDirectory()
    const project = makeRepository()
    assert.equal(statusOf(project, configDir).codeReferencesDirectory, null, 'dossier absent')

    createReferencesFolder(project)
    assert.equal(statusOf(project, configDir).codeReferencesDirectory, null, 'dossier vide')

    const folder = addReference(project)
    assert.equal(statusOf(project, configDir).codeReferencesDirectory, folder, 'dossier avec un fichier')
  })

  it('donne avec un compagnon le dossier du compagnon, jamais celui du projet client [FEAT-140 AC-9]', () => {
    const { configDir, companion, project } = clientWithCompanionInside()
    addReference(project)
    assert.equal(statusOf(project, configDir).codeReferencesDirectory, null, 'dossier absent du compagnon')

    createReferencesFolder(companion)
    assert.equal(statusOf(project, configDir).codeReferencesDirectory, null, 'dossier vide dans le compagnon')

    const folder = addReference(companion)
    assert.equal(statusOf(project, configDir).codeReferencesDirectory, folder, 'dossier du compagnon avec un fichier')
  })
})
