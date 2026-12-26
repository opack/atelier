import assert from 'node:assert/strict'
import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { git, makeRepository, pointTo, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, statusOf, writeRegistry } from './helpers-companion.mjs'
import { companionDirectory, hookIn, inClient, registryPathOf } from './helpers-companion.mjs'
import { VOCABULARY } from '../lib/vocabulary.mjs'
import { commit } from './helpers.mjs'
import { existsSync } from 'node:fs'
import { clientWithCompanionInside, excludeInProject, PLACES, worktreeOf } from './helpers-companion.mjs'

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
    assert.equal(status.workItem.directory, join(project, 'docs', 'work-items', 'FEAT-4-x').replaceAll('\\', '/'))
  })

  it('donne le dossier des chantiers déclaré par workItemsDir, absolu et écrit avec des / [FEAT-52 AC-2]', () => {
    const configDir = configDirectory()
    const project = makeRepository()
    writeFileSync(join(project, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'suivi/items' }))
    const status = statusOf(project, configDir)
    assert.equal(status.workItemsDirectory, join(project, 'suivi', 'items').replaceAll('\\', '/'))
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

// ---------- Slice 5: the session start ----------

// The context injected by the session start hook in `directory`, with the registry under `configDir`.
function sessionStart(directory, configDir) {
  const run = hookIn(directory, configDir, 'hook-session-start')
  assert.equal(run.status, 0, run.stderr)
  return run.stdout
}

// A client repository with decoys and its registered companion (`config` added to its configuration).
function registeredClient(config = {}) {
  const configDir = configDirectory()
  const companion = companionRepository(['FEAT-1', 'FEAT-2'], config)
  const project = clientWithDecoys()
  writeRegistry(configDir, { [KEY]: companion })
  return { configDir, companion, project }
}

describe('session start in a companion: the working copy', () => {
  it('nomme le compagnon et demande /atelier:init dans une copie neuve, plus après companion setup [FEAT-52 AC-9]', () => {
    const { configDir, companion, project } = registeredClient()
    const fresh = sessionStart(project, configDir)
    assert.ok(fresh.includes(companion), fresh)
    assert.match(fresh, /\/atelier:init/)

    const setup = inClient(project, configDir, 'companion', 'setup')
    assert.equal(setup.status, 0, setup.output)
    const configured = sessionStart(project, configDir)
    assert.ok(configured.includes(companion), configured)
    assert.doesNotMatch(configured, /\/atelier:init/)
  })

  it('avec des réglages locaux versionnés, compte la copie configurée dès que .atelier/ est exclu et rappelle /add-dir [FEAT-52 AC-9]', () => {
    const { configDir, companion, project } = registeredClient()
    writeLocalSettings(project, { permissions: { allow: ['Bash(npm test)'] } })
    git(project, 'add', '.claude/settings.local.json')
    git(project, 'commit', '-q', '-m', 'chore: réglages partagés')
    assert.equal(statusOf(project, configDir).copyConfigured, false, 'sans exclusion')
    const beforeExclusion = sessionStart(project, configDir)
    assert.match(beforeExclusion, /\/add-dir/, 'sans exclusion (5D1)')
    assert.doesNotMatch(beforeExclusion, /\/atelier:init/, 'sans exclusion (5D1)')

    writeFileSync(excludeFile(project), '.atelier/\n', { flag: 'a' })
    assert.equal(statusOf(project, configDir).copyConfigured, true, 'exclusion posée')
    const start = sessionStart(project, configDir)
    assert.ok(start.includes(companion), start)
    assert.match(start, /\/add-dir/)
    assert.doesNotMatch(start, /\/atelier:init/)
  })
})

describe('session start in a companion: the process section', () => {
  it('injecte la section Process rendue pour le compagnon, avant l’état du chantier actif [FEAT-52 AC-20]', () => {
    const { configDir, companion, project } = registeredClient({ branchFormat: null, commitFormat: '<ID>: <description>' })
    pointTo(project, 'FEAT-1')
    const start = sessionStart(project, configDir)
    assert.ok(start.includes('## Process (atelier)'), start)
    assert.ok(start.includes(`\`${join(companion, 'docs', 'work-items')}/<ID>-<slug>/\``), start)
    assert.ok(!start.includes('`docs/work-items/<ID>-<slug>/`'), start)
    assert.ok(start.includes(VOCABULARY.process.anyBranch), start)
    assert.ok(start.includes('`<ID>: <description>`'), start)
    assert.match(start, /atelier commit-docs/)
    assert.ok(start.indexOf('## Process (atelier)') < start.indexOf('Chantier : FEAT-1'), start)
  })

  it('ne l’injecte pas dans un projet atelier [FEAT-52 AC-20]', () => {
    const project = makeRepository()
    writeWorkItem(project, { id: 'FEAT-4', tdd: 'yes' })
    pointTo(project, 'FEAT-4')
    const start = sessionStart(project, configDirectory())
    assert.ok(start.includes('Chantier : FEAT-4'), start)
    assert.ok(!start.includes('## Process (atelier)'), start)
  })
})

describe('session start in an atelier project with a registered companion', () => {
  it('signale le compagnon enregistré pour son remote, qu’il ignore [FEAT-52 AC-4]', () => {
    const configDir = configDirectory()
    const companion = companionRepository()
    const project = makeRepository()
    git(project, 'remote', 'add', 'origin', 'https://github.com/client/app.git')
    assert.doesNotMatch(sessionStart(project, configDir), /compagnon/i, 'aucun compagnon enregistré')

    writeRegistry(configDir, { [KEY]: companion })
    const start = sessionStart(project, configDir)
    assert.ok(start.includes(companion), start)
    assert.match(start, /ignoré/)
  })

  it('signale un registre illisible, seulement au démarrage [FEAT-52 AC-7]', () => {
    const configDir = configDirectory()
    const project = makeRepository()
    git(project, 'remote', 'add', 'origin', 'https://github.com/client/app.git')
    writeRegistry(configDir, '{ pas du JSON')
    const start = sessionStart(project, configDir)
    assert.ok(start.includes(registryPathOf(configDir)), start)
    assert.match(start, /illisible/)
    assert.equal(statusOf(project, configDir).mode, 'project')
  })
})

describe('session start with an unusable companion', () => {
  const CASES = {
    'dossier absent': () => join(temporaryDirectory('atelier-gone-'), 'absent'),
    'pas un dépôt git': () => companionDirectory(),
    'sans .claude/atelier.json': () => {
      const directory = companionDirectory()
      git(directory, 'init', '-q', '-b', 'main')
      git(directory, 'commit', '-q', '--allow-empty', '-m', 'chore: init')
      return directory
    },
  }

  for (const [label, makeCompanion] of Object.entries(CASES)) {
    it(`donne le motif et propose /atelier:init : ${label} [FEAT-52 AC-7]`, () => {
      const configDir = configDirectory()
      const project = clientWithDecoys()
      writeRegistry(configDir, { [KEY]: makeCompanion() })
      const reason = statusOf(project, configDir).companionProblem
      assert.ok(reason, 'motif attendu')
      const start = sessionStart(project, configDir)
      assert.ok(start.includes(reason), start)
      assert.match(start, /\/atelier:init/)
    })
  }

  it('donne le motif et propose /atelier:init : registre illisible [FEAT-52 AC-7]', () => {
    const configDir = configDirectory()
    const project = clientWithDecoys()
    writeRegistry(configDir, '{ pas du JSON')
    const start = sessionStart(project, configDir)
    assert.ok(start.includes(registryPathOf(configDir)), start)
    assert.match(start, /\/atelier:init/)
  })
})

describe('session start in a folder registered as a companion', () => {
  it('dit de lancer Claude dans le dossier du projet, le compagnon écrit tel quel ou par un lien [FEAT-52 AC-8]', () => {
    const configDir = configDirectory()
    const companion = companionRepository()
    const link = join(temporaryDirectory('atelier-links-'), 'lien-compagnon')
    symlinkSync(companion, link)
    for (const [label, registered] of [['tel quel', companion], ['par un lien', link]]) {
      writeRegistry(configDir, { [KEY]: registered })
      assert.match(sessionStart(companion, configDir), /dossier du projet/, label)
    }
    git(companion, 'remote', 'add', 'origin', 'https://github.com/moi/compagnon.git')
    assert.match(sessionStart(companion, configDir), /dossier du projet/, 'compagnon avec son propre remote')
  })

  it('ne le dit pas d’un projet atelier absent du registre [FEAT-52 AC-8]', () => {
    const configDir = configDirectory()
    writeRegistry(configDir, { [KEY]: companionRepository() })
    assert.doesNotMatch(sessionStart(companionRepository(), configDir), /dossier du projet/)
  })
})

// ---------- Slice 5: overfit check (OB4, OD29, OD31) ----------

// The context injected before the process section (the whole context when there is none).
function beforeProcessSection(start) {
  const index = start.indexOf('## Process (atelier)')
  return index === -1 ? start : start.slice(0, index)
}

describe('session start in a companion: companion name, configuration path, refused convention', () => {
  it('nomme le compagnon hors de la section Process [FEAT-52 AC-9]', () => {
    const { configDir, companion, project } = registeredClient()
    const start = sessionStart(project, configDir)
    assert.ok(beforeProcessSection(start).includes(companion), start)
  })

  it('donne le chemin absolu de la configuration du compagnon dans la section Process [FEAT-52 AC-20]', () => {
    const { configDir, companion, project } = registeredClient()
    const start = sessionStart(project, configDir)
    assert.ok(start.includes(join(companion, '.claude', 'atelier.json')), start)
    assert.ok(!start.includes('`.claude/atelier.json`'), start)
  })

  it('avec une convention refusée, cite l’erreur et donne le reste du contexte, sans sortir en erreur [FEAT-52 AC-9, AC-20]', () => {
    const { configDir, companion, project } = registeredClient({ commitFormat: 'no-variables-here' })
    pointTo(project, 'FEAT-1')
    const start = sessionStart(project, configDir)
    assert.ok(beforeProcessSection(start).includes(companion), start)
    assert.match(start, /commitFormat/)
    assert.ok(start.includes('Chantier : FEAT-1'), start)
  })
})

describe('session start with a companion inside the project', () => {
  it('compte configurée la copie dont l’arbre contient le compagnon dès que .atelier/ est exclu, sans demander /atelier:init ni /add-dir [FEAT-111 AC-7]', () => {
    for (const place of PLACES) {
      const { configDir, companion, project } = clientWithCompanionInside({ relativePath: place })
      excludeInProject(project, '.atelier/')
      assert.equal(statusOf(project, configDir).copyConfigured, true, place)
      const start = sessionStart(project, configDir)
      assert.ok(start.includes(companion), `${place} : ${start}`)
      assert.doesNotMatch(start, /\/atelier:init|\/add-dir/, place)
    }
  })

  it('ne compte pas configurée une copie qui n’exclut pas .atelier/ par info/exclude, même ignoré par le .gitignore [FEAT-111 AC-7]', () => {
    const { configDir, project } = clientWithCompanionInside({ relativePath: 'notes/companion' })
    assert.equal(statusOf(project, configDir).copyConfigured, false, 'sans exclusion de .atelier/')
    writeFileSync(join(project, '.gitignore'), '.atelier/\n')
    git(project, 'add', '.gitignore')
    commit(project, 'chore: ignore .atelier/')
    assert.equal(statusOf(project, configDir).copyConfigured, false, '.atelier/ ignoré par le seul .gitignore')
    excludeInProject(project, '.atelier/')
    assert.equal(statusOf(project, configDir).copyConfigured, true, '.atelier/ exclu par info/exclude')
  })

  it('avec des réglages locaux versionnés, compte la copie configurée sans rappeler /add-dir [FEAT-111 AC-7]', () => {
    for (const place of PLACES) {
      const { configDir, project } = clientWithCompanionInside({ relativePath: place })
      excludeInProject(project, '.atelier/')
      writeLocalSettings(project, { permissions: { allow: ['Bash(npm test)'] } })
      git(project, 'add', '.claude/settings.local.json')
      commit(project, 'chore: réglages partagés')
      assert.equal(statusOf(project, configDir).copyConfigured, true, place)
      const start = sessionStart(project, configDir)
      assert.doesNotMatch(start, /\/atelier:init|\/add-dir/, place)
    }
  })

  it('compte configurée une copie dont le compagnon de l’arbre n’est ignoré que par le .gitignore du projet [FEAT-111 AC-7]', () => {
    const { configDir, companion, project } = clientWithCompanionInside({ relativePath: 'notes/companion' })
    writeFileSync(join(project, '.gitignore'), '/notes/companion/\n')
    git(project, 'add', '.gitignore')
    commit(project, 'chore: ignore notes/companion')
    writeFileSync(excludeFile(project), '.atelier/\n')
    assert.equal(statusOf(project, configDir).copyConfigured, true)
    const start = sessionStart(project, configDir)
    assert.ok(start.includes(companion), start)
    assert.doesNotMatch(start, /\/atelier:init|\/add-dir/)
    const setup = inClient(project, configDir, 'companion', 'setup')
    assert.equal(setup.status, 0, setup.output)
    assert.equal(existsSync(join(project, '.claude', 'settings.local.json')), false)
  })

  it('avec des réglages locaux versionnés et .atelier/ pas encore exclu, ne rappelle pas /add-dir pour un compagnon de l’arbre [FEAT-111 AC-7]', () => {
    const { configDir, project } = clientWithCompanionInside({ relativePath: 'notes/companion' })
    writeLocalSettings(project, { permissions: { allow: ['Bash(npm test)'] } })
    git(project, 'add', '.claude/settings.local.json')
    commit(project, 'chore: réglages partagés')
    assert.equal(statusOf(project, configDir).copyConfigured, false)
    assert.doesNotMatch(sessionStart(project, configDir), /\/add-dir/)
  })

  it('dans un worktree lié, rend le compagnon de la copie principale et ne demande plus /atelier:init après companion setup [FEAT-111 AC-8]', () => {
    const { configDir, companion, project } = clientWithCompanionInside()
    const worktree = worktreeOf(project)
    const status = statusOf(worktree, configDir)
    assert.equal(status.mode, 'companion')
    assert.equal(status.atelierRoot, companion)
    assert.equal(status.companionProblem, null)
    assert.match(sessionStart(worktree, configDir), /\/atelier:init/, 'worktree neuf')
    const setup = inClient(worktree, configDir, 'companion', 'setup')
    assert.equal(setup.status, 0, setup.output)
    assert.equal(statusOf(worktree, configDir).atelierRoot, companion)
    const start = sessionStart(worktree, configDir)
    assert.ok(start.includes(companion), start)
    assert.doesNotMatch(start, /\/atelier:init|\/add-dir/)
  })
})
