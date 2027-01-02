import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { withAdditionalDirectory, withExcludeLine } from '../lib/companion.mjs'
import { commit, git, makeRepository, pointTo, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import {
  clientWithDecoys, companionRepository, configDirectory, excludeFileOf, hookIn, inClient, statusOf, writeRegistry,
} from './helpers-companion.mjs'
import { clientWithCompanionInside, PLACES, worktreeOf } from './helpers-companion.mjs'

// The working copy of a project with a companion (FEAT-52, slice 4): `atelier companion setup`, and the
// exclusion of `.atelier/` laid before any creation of the folder, from a worktree too.

const KEY = 'github.com/client/app'
const ATELIER_FORMS = ['.atelier/', '/.atelier/', '.atelier', '/.atelier']

// A client repository with decoys, its registered companion (`config` added to its configuration,
// work items FEAT-1 and FEAT-2) and a working copy never configured.
function companionClient(config = {}) {
  const configDir = configDirectory()
  const companion = companionRepository(['FEAT-1', 'FEAT-2'], config)
  const project = clientWithDecoys()
  writeRegistry(configDir, { [KEY]: companion })
  return { configDir, companion, project }
}

function readOrNull(path) {
  return existsSync(path) ? readFileSync(path, 'utf8') : null
}

// The lines of the exclude file of `directory` equal to `line` (any form of `.atelier/` for '.atelier/').
function exclusionLines(directory, line) {
  const forms = line === '.atelier/' ? ATELIER_FORMS : [line]
  return (readOrNull(excludeFileOf(directory)) ?? '').split('\n').filter((text) => forms.includes(text.trim()))
}

function settingsPathOf(directory) {
  return join(directory, '.claude', 'settings.local.json')
}

function writeLocalSettings(directory, content) {
  mkdirSync(join(directory, '.claude'), { recursive: true })
  writeFileSync(settingsPathOf(directory), typeof content === 'string' ? content : JSON.stringify(content, null, 2))
}

function readLocalSettings(directory) {
  return JSON.parse(readFileSync(settingsPathOf(directory), 'utf8'))
}

function gitStatus(directory) {
  return git(directory, 'status', '--porcelain', '--untracked-files=all')
}

// The exclude file and the local settings of `directory`, as text, to prove that nothing was written.
function snapshot(directory) {
  return { exclude: readOrNull(excludeFileOf(directory)), settings: readOrNull(settingsPathOf(directory)) }
}

function setup(directory, configDir) {
  return inClient(directory, configDir, 'companion', 'setup')
}

describe('the configuration of the working copy, pure functions', () => {
  it('ajoute une ligne d’exclusion une seule fois, sans toucher au reste [FEAT-52 AC-9]', () => {
    assert.equal(withExcludeLine(null, '.atelier/'), '.atelier/\n')
    assert.equal(withExcludeLine('# exclusions', '.atelier/'), '# exclusions\n.atelier/\n')
    assert.equal(withExcludeLine('# exclusions\n', '.atelier/'), '# exclusions\n.atelier/\n')
    assert.equal(withExcludeLine('# exclusions\n.atelier/\n', '.atelier/'), '# exclusions\n.atelier/\n')
  })

  it('ajoute le compagnon aux dossiers additionnels en gardant les autres réglages [FEAT-52 AC-9]', () => {
    const settings = { model: 'opus', permissions: { allow: ['Bash(npm test)'], additionalDirectories: ['/ailleurs'] } }
    assert.deepEqual(withAdditionalDirectory(settings, '/w/app-atelier'), {
      model: 'opus', permissions: { allow: ['Bash(npm test)'], additionalDirectories: ['/ailleurs', '/w/app-atelier'] },
    })
    assert.deepEqual(withAdditionalDirectory({}, '/w/app-atelier'), { permissions: { additionalDirectories: ['/w/app-atelier'] } })
    const configured = { permissions: { additionalDirectories: ['/w/app-atelier'] } }
    assert.deepEqual(withAdditionalDirectory(configured, '/w/app-atelier'), configured)
  })
})

describe('atelier companion setup', () => {
  it('exclut .atelier/ et les réglages locaux, donne l’accès au compagnon, sans rien montrer à git [FEAT-52 AC-9]', () => {
    const { configDir, companion, project } = companionClient()
    writeLocalSettings(project, { model: 'opus', permissions: { allow: ['Bash(npm test)'] } })
    assert.equal(statusOf(project, configDir).copyConfigured, false, 'copie neuve')

    const run = setup(project, configDir)
    assert.equal(run.status, 0, run.output)
    assert.equal(exclusionLines(project, '.atelier/').length, 1, '.atelier/ exclu')
    assert.equal(exclusionLines(project, '.claude/settings.local.json').length, 1, 'réglages locaux exclus')
    assert.deepEqual(readLocalSettings(project), { model: 'opus', permissions: { allow: ['Bash(npm test)'], additionalDirectories: [companion] } })
    assert.equal(gitStatus(project), '')
    assert.equal(statusOf(project, configDir).copyConfigured, true, 'copie configurée')
  })

  it('crée les réglages locaux et le fichier d’exclusion absents [FEAT-52 AC-9]', () => {
    const { configDir, companion, project } = companionClient()
    rmSync(excludeFileOf(project), { force: true })
    const run = setup(project, configDir)
    assert.equal(run.status, 0, run.output)
    assert.equal(exclusionLines(project, '.atelier/').length, 1)
    assert.deepEqual(readLocalSettings(project), { permissions: { additionalDirectories: [companion] } })
    assert.equal(gitStatus(project), '')
  })

  it('n’exclut pas les réglages locaux que le dépôt ignore déjà [FEAT-52 AC-9]', () => {
    const { configDir, project } = companionClient()
    writeFileSync(join(project, '.gitignore'), '.claude/settings.local.json\n')
    git(project, 'add', '.gitignore')
    commit(project, 'chore: ignore')
    const run = setup(project, configDir)
    assert.equal(run.status, 0, run.output)
    assert.equal(exclusionLines(project, '.atelier/').length, 1)
    assert.equal(exclusionLines(project, '.claude/settings.local.json').length, 0)
    assert.equal(gitStatus(project), '')
  })

  it('relancée, ne change aucun fichier [FEAT-52 AC-9]', () => {
    const { configDir, project } = companionClient()
    assert.equal(setup(project, configDir).status, 0)
    const before = snapshot(project)
    const run = setup(project, configDir)
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(snapshot(project), before)
  })

  it('reconnaît une configuration déjà écrite sous une autre forme, sans rien changer [FEAT-52 AC-9]', () => {
    const { configDir, companion, project } = companionClient()
    writeFileSync(excludeFileOf(project), '# exclusions\n/.atelier/\n.claude/settings.local.json\n')
    writeLocalSettings(project, { permissions: { additionalDirectories: [`${companion}/`] } })
    const before = snapshot(project)
    const run = setup(project, configDir)
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(snapshot(project), before)
  })

  it('configure un worktree : exclusion dans le fichier commun, réglages dans le worktree [FEAT-52 AC-9]', () => {
    const { configDir, companion, project } = companionClient()
    const worktree = join(temporaryDirectory('atelier-worktrees-'), 'app-wt')
    git(project, 'worktree', 'add', '-q', '-b', 'feat/login', worktree)
    const run = setup(worktree, configDir)
    assert.equal(run.status, 0, run.output)
    assert.equal(excludeFileOf(worktree), excludeFileOf(project), 'fichier d’exclusion commun')
    assert.equal(exclusionLines(worktree, '.atelier/').length, 1)
    assert.deepEqual(readLocalSettings(worktree), { permissions: { additionalDirectories: [companion] } })
    assert.equal(existsSync(settingsPathOf(project)), false, 'la copie principale n’est pas touchée')
    assert.equal(gitStatus(worktree), '')
    assert.equal(statusOf(worktree, configDir).copyConfigured, true)
  })

  it('refuse des réglages locaux versionnés, sans rien écrire [FEAT-52 AC-9]', () => {
    const { configDir, project } = companionClient()
    writeLocalSettings(project, { permissions: { allow: ['Bash(npm test)'] } })
    git(project, 'add', '.claude/settings.local.json')
    commit(project, 'chore: réglages partagés')
    const before = snapshot(project)
    const run = setup(project, configDir)
    assert.equal(run.status, 1, run.output)
    assert.match(run.stderr, /settings\.local\.json/)
    assert.match(run.stderr, /versionné/)
    assert.deepEqual(snapshot(project), before)
  })

  it('refuse des réglages locaux illisibles, sans rien écrire [FEAT-52 AC-9]', () => {
    for (const content of ['{ "permissions": ', '[]', '{ "permissions": { "additionalDirectories": "/ailleurs" } }']) {
      const { configDir, project } = companionClient()
      writeLocalSettings(project, content)
      const before = snapshot(project)
      const run = setup(project, configDir)
      assert.equal(run.status, 1, `${content}\n${run.output}`)
      assert.match(run.stderr, /settings\.local\.json/, content)
      assert.deepEqual(snapshot(project), before, content)
    }
  })

  it('refuse hors d’un compagnon utilisable, sans rien écrire [FEAT-52 AC-9]', () => {
    const configDir = configDirectory()
    const project = makeRepository()
    const projectBefore = snapshot(project)
    assert.equal(setup(project, configDir).status, 1, 'projet atelier')
    assert.deepEqual(snapshot(project), projectBefore)

    const unusable = clientWithDecoys()
    writeRegistry(configDir, { [KEY]: join(temporaryDirectory('atelier-gone-'), 'absent') })
    const unusableBefore = snapshot(unusable)
    const run = setup(unusable, configDir)
    assert.equal(run.status, 1, run.output)
    assert.match(run.stderr, /introuvable/)
    assert.deepEqual(snapshot(unusable), unusableBefore)
  })
})

// The four creations of `.atelier/` (pointer, bypass, gate state of the checks and of the stop hook).
const CREATIONS = {
  'atelier use': (project, configDir) => inClient(project, configDir, 'use', 'FEAT-1'),
  'le débrayage': (project, configDir) => inClient(project, configDir, 'bypass', 'on', 'urgence de production'),
  'atelier checks': (project, configDir) => inClient(project, configDir, 'checks'),
  'le hook d’arrêt': (project, configDir) => hookIn(project, configDir, 'hook-gate'),
}
const CHECKS = { checks: [{ name: 'vert', command: 'node -e ""' }] }

describe('creating .atelier/ with a companion', () => {
  for (const [name, create] of Object.entries(CREATIONS)) {
    it(`exclut .atelier/ une seule fois quand ${name} le crée dans une copie jamais configurée [FEAT-52 AC-10]`, () => {
      const { configDir, project } = companionClient(CHECKS)
      git(project, 'switch', '-q', '-c', 'feature/login')
      for (const round of ['premier', 'second']) {
        const run = create(project, configDir)
        assert.equal(run.status, 0, `${round} : ${run.stdout}${run.stderr}`)
        assert.equal(existsSync(join(project, '.atelier')), true, `${round} : .atelier/ créé`)
        assert.equal(exclusionLines(project, '.atelier/').length, 1, `${round} : une seule exclusion`)
        assert.doesNotMatch(gitStatus(project), /\.atelier/, round)
      }
    })
  }

  it('pose l’exclusion dans le fichier commun depuis un worktree [FEAT-52 AC-10]', () => {
    const { configDir, project } = companionClient(CHECKS)
    const worktree = join(temporaryDirectory('atelier-worktrees-'), 'app-wt')
    git(project, 'worktree', 'add', '-q', '-b', 'feat/login', worktree)
    for (const [name, create] of Object.entries(CREATIONS)) {
      const run = create(worktree, configDir)
      assert.equal(run.status, 0, `${name} : ${run.stdout}${run.stderr}`)
      assert.equal(exclusionLines(project, '.atelier/').length, 1, name)
      assert.doesNotMatch(gitStatus(worktree), /\.atelier/, name)
    }
    assert.equal(existsSync(join(project, '.atelier')), false, 'la copie principale n’a pas de .atelier/')
  })

  it('n’écrit rien dans le fichier d’exclusion d’un projet atelier [FEAT-52 AC-10]', () => {
    const configDir = configDirectory()
    const project = makeRepository()
    writeFileSync(join(project, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...CHECKS }))
    writeWorkItem(project, { id: 'FEAT-1', tdd: 'yes' })
    git(project, 'add', '.')
    commit(project, 'docs(work-items): [FEAT-1] spec')
    git(project, 'switch', '-q', '-c', 'feature/login')
    const before = readOrNull(excludeFileOf(project))
    for (const [name, create] of Object.entries(CREATIONS)) {
      const run = create(project, configDir)
      assert.equal(run.status, 0, `${name} : ${run.stdout}${run.stderr}`)
      assert.equal(readOrNull(excludeFileOf(project)), before, name)
    }
    assert.equal(existsSync(join(project, '.atelier')), true)
  })
})

describe('atelier companion setup with a companion inside the project', () => {
  it('configure la copie dont l’arbre contient le compagnon sans l’ajouter aux dossiers additionnels [FEAT-111 AC-7]', () => {
    for (const place of PLACES) {
      const { configDir, project } = clientWithCompanionInside({ relativePath: place })
      writeLocalSettings(project, { model: 'opus', permissions: { allow: ['Bash(npm test)'] } })
      const run = setup(project, configDir)
      assert.equal(run.status, 0, `${place} : ${run.output}`)
      assert.deepEqual(readLocalSettings(project), { model: 'opus', permissions: { allow: ['Bash(npm test)'] } }, place)
      assert.doesNotMatch(run.output, /ajouté aux dossiers additionnels/, place)
      assert.equal(exclusionLines(project, '.atelier/').length, 1, `${place} : .atelier/ exclu`)
      assert.equal(gitStatus(project), '', place)
      assert.equal(statusOf(project, configDir).copyConfigured, true, place)
    }
  })

  it('sans réglages locaux, n’en crée pas pour un compagnon de l’arbre [FEAT-111 AC-7]', () => {
    for (const place of PLACES) {
      const { configDir, project } = clientWithCompanionInside({ relativePath: place })
      const run = setup(project, configDir)
      assert.equal(run.status, 0, `${place} : ${run.output}`)
      assert.equal(existsSync(settingsPathOf(project)), false, place)
      assert.equal(exclusionLines(project, '.atelier/').length, 1, place)
      assert.equal(setup(project, configDir).status, 0, `${place} : relancée`)
      assert.equal(exclusionLines(project, '.atelier/').length, 1, `${place} : relancée`)
    }
  })

  it('ne refuse pas des réglages locaux versionnés, sans les toucher, et compte la copie configurée [FEAT-111 AC-7]', () => {
    for (const place of PLACES) {
      const { configDir, project } = clientWithCompanionInside({ relativePath: place })
      writeLocalSettings(project, { permissions: { allow: ['Bash(npm test)'] } })
      git(project, 'add', '.claude/settings.local.json')
      commit(project, 'chore: réglages partagés')
      const settingsBefore = readOrNull(settingsPathOf(project))
      const run = setup(project, configDir)
      assert.equal(run.status, 0, `${place} : ${run.output}`)
      assert.doesNotMatch(run.output, /versionné|add-dir/, place)
      assert.equal(readOrNull(settingsPathOf(project)), settingsBefore, place)
      assert.equal(exclusionLines(project, '.atelier/').length, 1, place)
      assert.equal(gitStatus(project), '', place)
      assert.equal(statusOf(project, configDir).copyConfigured, true, place)
    }
  })

  it('configure un worktree lié avec le compagnon de la copie principale dans ses dossiers additionnels [FEAT-111 AC-8]', () => {
    const { configDir, companion, project } = clientWithCompanionInside()
    const worktree = worktreeOf(project)
    assert.equal(statusOf(worktree, configDir).copyConfigured, false, 'worktree neuf')
    const run = setup(worktree, configDir)
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(readLocalSettings(worktree), { permissions: { additionalDirectories: [companion] } })
    assert.equal(existsSync(settingsPathOf(project)), false, 'la copie principale n’est pas touchée')
    assert.equal(gitStatus(worktree), '')
    assert.equal(statusOf(worktree, configDir).copyConfigured, true)
  })

  it('n’exclut pas des réglages locaux versionnés et ne les annonce pas exclus de git, pour un compagnon de l’arbre [FEAT-111 AC-7]', () => {
    for (const place of PLACES) {
      const { configDir, project } = clientWithCompanionInside({ relativePath: place })
      writeLocalSettings(project, { permissions: { allow: ['Bash(npm test)'] } })
      git(project, 'add', '.claude/settings.local.json')
      commit(project, 'chore: réglages partagés')
      const run = setup(project, configDir)
      assert.equal(run.status, 0, `${place} : ${run.output}`)
      assert.equal(exclusionLines(project, '.claude/settings.local.json').length, 0, place)
      assert.doesNotMatch(readOrNull(excludeFileOf(project)) ?? '', /settings\.local\.json/, place)
      assert.doesNotMatch(run.output, /settings\.local\.json/, place)
    }
  })

  it('sans réglages locaux, n’exclut ni n’annonce `.claude/settings.local.json` pour un compagnon de l’arbre [FEAT-111 AC-7]', () => {
    for (const place of PLACES) {
      const { configDir, project } = clientWithCompanionInside({ relativePath: place })
      const run = setup(project, configDir)
      assert.equal(run.status, 0, `${place} : ${run.output}`)
      assert.doesNotMatch(readOrNull(excludeFileOf(project)) ?? '', /settings\.local\.json/, place)
      assert.doesNotMatch(run.output, /settings\.local\.json/, place)
      assert.equal(exclusionLines(project, '.atelier/').length, 1, place)
    }
  })
})
