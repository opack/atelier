import assert from 'node:assert/strict'
import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { git, makeRepository, pointTo, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, statusOf, writeRegistry } from './helpers-companion.mjs'

// What `atelier status --json` says of the roots and of the working copy (FEAT-52, slice 2).

const KEY = 'github.com/client/app'

// The exclude file of git shared by the working copies of `directory`.
function excludeFile(directory) {
  return resolve(directory, git(directory, 'rev-parse', '--git-path', 'info/exclude').trim())
}

function writeLocalSettings(directory, settings) {
  mkdirSync(join(directory, '.claude'), { recursive: true })
  writeFileSync(join(directory, '.claude', 'settings.local.json'), JSON.stringify(settings, null, 2))
}

describe('status --json in an atelier project', () => {
  it('donne les deux racines confondues et un dossier de chantier absolu [FEAT-52 AC-2]', () => {
    const configDir = configDirectory()
    const project = makeRepository()
    writeWorkItem(project, { id: 'FEAT-4', tdd: 'yes' })
    pointTo(project, 'FEAT-4')
    const status = statusOf(project, configDir)
    assert.equal(status.mode, 'project')
    assert.equal(status.codeRoot, project)
    assert.equal(status.atelierRoot, project)
    assert.equal(status.copyConfigured, null)
    assert.equal(status.companionProblem, null)
    assert.equal(status.ignoredCompanion, null)
    assert.equal(status.workItem.directory, join(project, 'docs', 'work-items', 'FEAT-4-x'))
  })

  it('nomme le compagnon enregistré pour son remote, qu’il ignore [FEAT-52 AC-4]', () => {
    const configDir = configDirectory()
    const companion = companionRepository()
    const project = makeRepository()
    git(project, 'remote', 'add', 'origin', 'https://github.com/client/app.git')
    writeRegistry(configDir, { [KEY]: companion })
    const status = statusOf(project, configDir)
    assert.equal(status.mode, 'project')
    assert.equal(status.atelierRoot, project)
    assert.equal(status.ignoredCompanion, companion)
  })
})

describe('status --json in a companion: the working copy', () => {
  it('dit la copie configurée seulement avec l’exclusion de .atelier/ et l’accès au compagnon [FEAT-52 AC-2]', () => {
    const configDir = configDirectory()
    const companion = companionRepository()
    const project = clientWithDecoys()
    writeRegistry(configDir, { [KEY]: companion })
    assert.equal(statusOf(project, configDir).copyConfigured, false, 'copie neuve')

    writeFileSync(excludeFile(project), '.atelier/\n', { flag: 'a' })
    assert.equal(statusOf(project, configDir).copyConfigured, false, 'exclusion seule')

    writeLocalSettings(project, { permissions: { allow: ['Bash(npm test)'], additionalDirectories: ['/ailleurs', companion] } })
    assert.equal(statusOf(project, configDir).copyConfigured, true, 'exclusion et accès')

    writeFileSync(excludeFile(project), '# rien\n')
    assert.equal(statusOf(project, configDir).copyConfigured, false, 'accès seul')
  })
})

describe('status --json in a companion: equivalent forms of the configuration (overfit check of slice 2)', () => {
  it('reconnaît le compagnon écrit avec un / final ou par un lien, et l’exclusion écrite /.atelier/ ou .atelier [FEAT-52 AC-2]', () => {
    const configDir = configDirectory()
    const companion = companionRepository()
    const project = clientWithDecoys()
    writeRegistry(configDir, { [KEY]: companion })
    const link = join(temporaryDirectory('atelier-links-'), 'lien-compagnon')
    symlinkSync(companion, link)
    for (const [exclusion, directory] of [['/.atelier/', `${companion}/`], ['.atelier', link], ['.atelier/', companion]]) {
      writeFileSync(excludeFile(project), `# exclusions\n${exclusion}\n`)
      writeLocalSettings(project, { permissions: { additionalDirectories: [directory] } })
      assert.equal(statusOf(project, configDir).copyConfigured, true, `${exclusion} / ${directory}`)
    }
  })
})
