import assert from 'node:assert/strict'
import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { commit, git, makeRepository, pointTo, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import {
  clientRepository, clientWithDecoys, companionDirectory, companionRepository, configDirectory, hookIn, inClient, statusOf, writeRegistry,
} from './helpers-companion.mjs'

// The two roots (FEAT-52, slice 2): finding the companion from the remotes of the project, what
// stays silent, and what the commands say of an unusable companion.

const KEY = 'github.com/client/app'

// A client repository with decoys, its companion holding FEAT-1 and FEAT-2, and the registry entry.
function registeredClient(remotes) {
  const configDir = configDirectory()
  const companion = companionRepository()
  const project = clientWithDecoys(remotes)
  writeRegistry(configDir, { [KEY]: companion })
  return { configDir, companion, project }
}

describe('finding the companion', () => {
  it('donne les deux racines et lit les chantiers du compagnon [FEAT-52 AC-2]', () => {
    const { configDir, companion, project } = registeredClient()
    pointTo(project, 'FEAT-1')
    const status = statusOf(project, configDir)
    assert.equal(status.installed, true)
    assert.equal(status.mode, 'companion')
    assert.equal(status.codeRoot, project)
    assert.equal(status.atelierRoot, companion)
    assert.equal(status.companionProblem, null)
    assert.equal(status.workItem.id, 'FEAT-1')
    assert.equal(status.workItem.directory, join(companion, 'docs', 'work-items', 'FEAT-1-x').replaceAll('\\', '/'))

    const listed = inClient(project, configDir, 'list', '--json')
    assert.equal(listed.status, 0, listed.output)
    assert.deepEqual(JSON.parse(listed.stdout).map((item) => item.id).sort(), ['FEAT-1', 'FEAT-2'])
  })

  it('trouve le compagnon depuis un autre clone dont le remote est en ssh [FEAT-52 AC-2]', () => {
    const { configDir, companion } = registeredClient()
    const otherClone = clientWithDecoys({ origin: 'git@github.com:client/app.git' })
    const status = statusOf(otherClone, configDir)
    assert.equal(status.mode, 'companion')
    assert.equal(status.codeRoot, otherClone)
    assert.equal(status.atelierRoot, companion)
  })

  it('trouve le compagnon depuis un worktree, dont il est la racine du code [FEAT-52 AC-2]', () => {
    const { configDir, companion, project } = registeredClient()
    const worktree = join(temporaryDirectory('atelier-worktrees-'), 'app-wt')
    git(project, 'worktree', 'add', '-q', '-b', 'feat/login', worktree)
    pointTo(worktree, 'FEAT-2')
    const status = statusOf(worktree, configDir)
    assert.equal(status.mode, 'companion')
    assert.equal(status.codeRoot, worktree)
    assert.equal(status.atelierRoot, companion)
    assert.equal(status.workItem.directory, join(companion, 'docs', 'work-items', 'FEAT-2-x').replaceAll('\\', '/'))
  })

  it('trouve le compagnon par un remote qui n’est pas celui suivi par la branche [FEAT-52 AC-3]', () => {
    const { configDir, companion, project } = registeredClient({
      origin: 'https://github.com/moi/app.git',
      upstream: 'https://github.com/client/app.git',
    })
    git(project, 'config', 'branch.main.remote', 'origin')
    git(project, 'config', 'branch.main.merge', 'refs/heads/main')
    const status = statusOf(project, configDir)
    assert.equal(status.mode, 'companion')
    assert.equal(status.atelierRoot, companion)
  })

  it('accepte deux remotes qui mènent au même compagnon (alias) [FEAT-52 AC-3]', () => {
    const configDir = configDirectory()
    const companion = companionRepository()
    const project = clientWithDecoys({ origin: 'https://github.com/moi/app.git', upstream: 'https://github.com/client/app.git' })
    writeRegistry(configDir, { 'github.com/moi/app': companion, [KEY]: companion })
    const status = statusOf(project, configDir)
    assert.equal(status.companionProblem, null)
    assert.equal(status.atelierRoot, companion)
  })

  it('nomme les deux compagnons quand deux remotes mènent à des compagnons différents [FEAT-52 AC-3]', () => {
    const configDir = configDirectory()
    const first = companionRepository()
    const second = companionRepository()
    const project = clientWithDecoys({ origin: 'https://github.com/moi/app.git', upstream: 'https://github.com/client/app.git' })
    writeRegistry(configDir, { 'github.com/moi/app': first, [KEY]: second })
    const status = statusOf(project, configDir)
    assert.equal(status.mode, 'companion')
    assert.ok(status.companionProblem.includes(first), status.companionProblem)
    assert.ok(status.companionProblem.includes(second), status.companionProblem)

    const nextId = inClient(project, configDir, 'next-id', 'FEAT')
    assert.equal(nextId.status, 1, nextId.output)
    assert.ok(nextId.stderr.includes(first) && nextId.stderr.includes(second), nextId.stderr)
  })

  it('donne le dossier des chantiers du compagnon, absolu et écrit avec des / [FEAT-52 AC-2]', () => {
    const { configDir, companion, project } = registeredClient()
    pointTo(project, 'FEAT-1')
    const status = statusOf(project, configDir)
    assert.equal(status.workItemsDirectory, join(companion, 'docs', 'work-items').replaceAll('\\', '/'))
    assert.ok(!status.workItemsDirectory.includes('\\') && !status.workItem.directory.includes('\\'), JSON.stringify(status))
  })
})

describe('without a companion, atelier stays silent', () => {
  // Every hook and the status of `directory`, with the registry under `configDir`.
  function assertSilent(directory, configDir, label) {
    assert.deepEqual(statusOf(directory, configDir), { installed: false }, label)
    const band = inClient(directory, configDir, 'status', '--band')
    assert.deepEqual(JSON.parse(band.stdout), { lines: [], footer: '' }, label)
    const start = hookIn(directory, configDir, 'hook-session-start')
    assert.deepEqual([start.status, start.stdout, start.stderr], [0, '', ''], label)
    const guard = hookIn(directory, configDir, 'hook-guard', {
      cwd: directory, tool_name: 'Write', tool_input: { file_path: join(directory, 'src', 'app.js'), content: 'x' },
    })
    assert.deepEqual([guard.status, guard.stdout, guard.stderr], [0, '', ''], label)
    const gate = hookIn(directory, configDir, 'hook-gate')
    assert.deepEqual([gate.status, gate.stdout, gate.stderr], [0, '', ''], label)
  }

  it('reste muet sur un dépôt dont aucun remote n’est enregistré [FEAT-52 AC-5]', () => {
    const configDir = configDirectory()
    writeRegistry(configDir, { 'gitlab.com/autre/projet': companionRepository() })
    assertSilent(clientWithDecoys(), configDir, 'remote non enregistré')
    assertSilent(clientWithDecoys(), configDirectory(), 'aucun registre')
  })

  it('reste muet sur un dépôt sans remote, sans lire le registre [FEAT-52 AC-5]', () => {
    const configDir = configDirectory()
    writeRegistry(configDir, '{ pas du JSON')
    assertSilent(clientRepository(), configDir, 'sans remote')
    assertSilent(clientRepository({ origin: '/srv/git/app.git' }), configDir, 'remote local')
  })
})

describe('an unusable companion', () => {
  // Each case: a registry entry for the client and what the reason must name.
  const cases = {
    'dossier absent': () => {
      const companion = join(temporaryDirectory('atelier-gone-'), 'app-atelier')
      return { registry: { [KEY]: companion }, reason: [companion] }
    },
    'pas un dépôt git': () => {
      const companion = companionDirectory()
      mkdirSync(join(companion, '.claude'))
      writeFileSync(join(companion, '.claude', 'atelier.json'), '{}')
      return { registry: { [KEY]: companion }, reason: [companion, /git/i] }
    },
    'sans .claude/atelier.json': () => {
      const companion = companionDirectory()
      git(companion, 'init', '-q', '-b', 'main')
      commit(companion, 'chore: init')
      return { registry: { [KEY]: companion }, reason: [companion, /atelier\.json/] }
    },
    'registre au JSON invalide': () => ({ registry: '{ pas du JSON', reason: [/registre/i] }),
  }

  function assertReason(text, reason, label) {
    for (const part of reason) {
      if (typeof part === 'string') assert.ok(text.includes(part), `${label} : ${part} absent de ${text}`)
      else assert.match(text, part, label)
    }
  }

  it('est rendu par status --json sans erreur, et chaque commande sort en erreur avec ce motif [FEAT-52 AC-7]', () => {
    for (const [label, makeCase] of Object.entries(cases)) {
      const configDir = configDirectory()
      const { registry, reason } = makeCase()
      writeRegistry(configDir, registry)
      const project = clientWithDecoys()
      const status = statusOf(project, configDir)
      assert.equal(status.installed, true, label)
      assert.equal(status.mode, 'companion', label)
      assert.equal(typeof status.companionProblem, 'string', label)
      assertReason(status.companionProblem, reason, label)
      for (const command of [['next-id', 'FEAT'], ['list'], ['conventions', 'commit', 'feat', 'app', 'FEAT-1', 'x']]) {
        const run = inClient(project, configDir, ...command)
        assert.equal(run.status, 1, `${label} / ${command[0]} : ${run.output}`)
        assert.ok(run.stderr.includes(status.companionProblem), `${label} / ${command[0]} : ${run.stderr}`)
      }
    }
  })

  it('est affiché par le bandeau [FEAT-52 AC-7]', () => {
    for (const [label, makeCase] of Object.entries(cases)) {
      const configDir = configDirectory()
      const { registry, reason } = makeCase()
      writeRegistry(configDir, registry)
      const band = inClient(clientWithDecoys(), configDir, 'status', '--band')
      assert.equal(band.status, 0, `${label} : ${band.output}`)
      const segments = JSON.parse(band.stdout).lines.flat()
      const warning = segments.find((segment) => segment.tone === 'warning')
      assert.ok(warning, `${label} : ${band.stdout}`)
      assertReason(segments.map((segment) => segment.text).join(' '), reason, label)
    }
  })

  it('ne bloque aucune commande d’un projet atelier quand le registre est illisible [FEAT-52 AC-7]', () => {
    const configDir = configDirectory()
    writeRegistry(configDir, '{ pas du JSON')
    const project = makeRepository()
    git(project, 'remote', 'add', 'origin', 'https://github.com/client/app.git')
    writeWorkItem(project, { id: 'FEAT-4' })
    const status = statusOf(project, configDir)
    assert.equal(status.mode, 'project')
    assert.equal(status.companionProblem, null)
    const nextId = inClient(project, configDir, 'next-id', 'FEAT')
    assert.equal(nextId.status, 0, nextId.output)
    assert.equal(nextId.stdout.trim(), 'FEAT-5')
    const list = inClient(project, configDir, 'list', '--json')
    assert.equal(list.status, 0, list.output)
  })
})

describe('identifiers in a companion', () => {
  it('next-id ne compte que les chantiers du compagnon, pas les leurres du client [FEAT-52 AC-13]', () => {
    const { configDir, project } = registeredClient()
    const run = inClient(project, configDir, 'next-id', 'FEAT')
    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-3')
  })

  it('next-id lit les sujets de commit du compagnon [FEAT-52 AC-13]', () => {
    const { configDir, companion, project } = registeredClient()
    commit(companion, 'docs(work-items): [FEAT-4] spec')
    const run = inClient(project, configDir, 'next-id', 'FEAT')
    assert.equal(run.stdout.trim(), 'FEAT-5', run.output)
  })
})

describe('safeguards of the roots (overfit check of slice 2)', () => {
  it('rend un motif qui nomme la configuration du compagnon quand elle n’est pas du JSON valide [FEAT-52 AC-7]', () => {
    const configDir = configDirectory()
    const companion = companionRepository()
    writeFileSync(join(companion, '.claude', 'atelier.json'), '{ broken')
    writeRegistry(configDir, { [KEY]: companion })
    const project = clientWithDecoys()
    const status = statusOf(project, configDir)
    assert.equal(status.mode, 'companion')
    assert.ok(status.companionProblem?.includes(join(companion, '.claude', 'atelier.json')), status.companionProblem)
    const nextId = inClient(project, configDir, 'next-id', 'FEAT')
    assert.equal(nextId.status, 1, nextId.output)
    assert.ok(nextId.stderr.includes(status.companionProblem), nextId.stderr)
    const band = JSON.parse(inClient(project, configDir, 'status', '--band').stdout).lines.flat()
    assert.ok(band.some((segment) => segment.tone === 'warning'), JSON.stringify(band))
  })

  it('refuse un chemin non absolu dans le registre, en le nommant [FEAT-52 AC-7]', () => {
    for (const path of ['../app-atelier', '~/missions/app-atelier']) {
      const configDir = configDirectory()
      writeRegistry(configDir, { [KEY]: path })
      const status = statusOf(clientWithDecoys(), configDir)
      assert.equal(status.mode, 'companion', path)
      assert.ok(status.companionProblem?.includes(path), `${path} : ${status.companionProblem}`)
      assert.match(status.companionProblem, /absolu/, path)
    }
  })

  it('check-spec et template process sortent en erreur avec le motif d’un compagnon inutilisable [FEAT-52 AC-7]', () => {
    const configDir = configDirectory()
    const gone = join(temporaryDirectory('atelier-gone-'), 'app-atelier')
    writeRegistry(configDir, { [KEY]: gone })
    const project = clientWithDecoys()
    const problem = statusOf(project, configDir).companionProblem
    const spec = writeWorkItem(temporaryDirectory('atelier-spec-'), { id: 'FEAT-1' })
    for (const command of [['check-spec', spec], ['template', 'process']]) {
      const run = inClient(project, configDir, ...command)
      assert.equal(run.status, 1, `${command[0]} : ${run.output}`)
      assert.ok(run.stderr.includes(problem), `${command[0]} : ${run.stderr}`)
    }
  })

  it('next-id et reserves-id ignorent un commitFormat invalide, qui ne régit pas le compagnon [FEAT-52 AC-13]', () => {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1', 'FEAT-2'], { commitFormat: '<inconnu> x' })
    writeRegistry(configDir, { [KEY]: companion })
    const project = clientWithDecoys()
    const nextId = inClient(project, configDir, 'next-id', 'FEAT')
    assert.equal(nextId.status, 0, nextId.output)
    assert.equal(nextId.stdout.trim(), 'FEAT-3')
    const reserves = inClient(project, configDir, 'conventions', 'reserves-id', 'FEAT-3')
    assert.equal(reserves.status, 0, reserves.output)
    assert.match(reserves.stdout, /^oui/)
  })
})

describe('where the roots may lie (review 1 of slice 2)', () => {
  it('reconnaît un même compagnon écrit de deux façons par deux remotes [FEAT-52 AC-3]', () => {
    const configDir = configDirectory()
    const companion = companionRepository()
    const link = join(temporaryDirectory('atelier-links-'), 'lien-compagnon')
    symlinkSync(companion, link)
    const project = clientWithDecoys({ origin: 'https://github.com/moi/app.git', upstream: 'https://github.com/client/app.git' })
    writeRegistry(configDir, { 'github.com/moi/app': `${companion}/`, [KEY]: link })
    assert.equal(statusOf(project, configDir).companionProblem, null)
  })

  it('demande de lancer Claude à la racine du dépôt quand il l’est dans un sous-dossier [FEAT-52 AC-2, AC-7]', () => {
    const { configDir, project } = registeredClient()
    const subdirectory = join(project, 'web')
    mkdirSync(subdirectory)
    const status = statusOf(subdirectory, configDir)
    assert.equal(status.mode, 'companion')
    assert.ok(status.companionProblem?.includes(project), status.companionProblem)
    assert.match(status.companionProblem, /racine/)
    const nextId = inClient(subdirectory, configDir, 'next-id', 'FEAT')
    assert.equal(nextId.status, 1, nextId.output)
    assert.ok(nextId.stderr.includes(status.companionProblem), nextId.stderr)
  })

  it('refuse un compagnon du registre qui contient le projet, y est contenu ou lui est égal [FEAT-52 AC-7]', () => {
    // A companion holding the project: a client clone made inside the folder of the mission.
    const outer = companionRepository()
    const inside = join(outer, 'app')
    mkdirSync(inside)
    git(inside, 'init', '-q', '-b', 'main')
    commit(inside, 'chore: init')
    git(inside, 'remote', 'add', 'origin', 'https://github.com/client/app.git')
    // A companion inside the project.
    const project = clientWithDecoys()
    const nested = join(project, 'atelier')
    mkdirSync(join(nested, '.claude'), { recursive: true })
    git(nested, 'init', '-q', '-b', 'main')
    writeFileSync(join(nested, '.claude', 'atelier.json'), '{}')
    commit(nested, 'chore: init')
    for (const [label, directory, companion] of [['contient', inside, outer], ['contenu', project, nested], ['égal', project, project]]) {
      const configDir = configDirectory()
      writeRegistry(configDir, { [KEY]: companion })
      const status = statusOf(directory, configDir)
      assert.equal(status.mode, 'companion', label)
      assert.ok(status.companionProblem?.includes(companion), `${label} : ${status.companionProblem}`)
      assert.match(status.companionProblem, /distinct/, label)
      const nextId = inClient(directory, configDir, 'next-id', 'FEAT')
      assert.equal(nextId.status, 1, `${label} : ${nextId.output}`)
    }
  })
})
