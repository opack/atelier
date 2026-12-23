import assert from 'node:assert/strict'
import { readdirSync, readFileSync, realpathSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { describe, it } from 'node:test'
import { git, pointTo, temporaryDirectory, workItemDirectoryOf } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import {
  pendingLines, REGISTRY, REGISTRY_COUNTERS, refsOf, registrySubjects, setRegistry, trackRegistry, withUnreachableOrigin,
} from './helpers-registry.mjs'

// The number registry of a project in companion mode (ADR 0055, ADR 0021): the branch `atelier` is read and pushed
// on the remote of the companion, a pending number is noted in the git directory of the companion, and the
// repository of the code receives no branch, no commit and no file.

const KEY = 'github.com/client/app'
const CODE_URL = 'https://github.com/client/app.git'

function bareRepository(prefix) {
  const bare = temporaryDirectory(prefix)
  git(bare, 'init', '-q', '--bare', '-b', 'main')
  return bare
}

// A client project with decoys, on feature/login and active on FEAT-1 of its companion. The companion's remote
// `origin` is a bare repository holding a registry at 130 (work items) and 55 (ADR); the remote of the code keeps its
// address (the key of the companion) and reaches, through `insteadOf`, a bare repository of its own.
function companionWorld() {
  const configDir = configDirectory()
  const companion = companionRepository(['FEAT-1'])
  const companionBare = bareRepository('atelier-registry-companion-origin-')
  git(companion, 'remote', 'add', 'origin', companionBare)
  git(companion, 'push', '-q', 'origin', 'main')
  setRegistry(companionBare, REGISTRY_COUNTERS)
  const project = clientWithDecoys()
  const codeBare = bareRepository('atelier-registry-code-origin-')
  git(project, 'config', `url.${codeBare}.insteadOf`, CODE_URL)
  git(project, 'push', '-q', 'origin', 'main')
  git(project, 'switch', '-q', '-c', 'feature/login')
  writeRegistry(configDir, { [KEY]: companion })
  pointTo(project, 'FEAT-1')
  return { configDir, companion, companionBare, project, codeBare }
}

// What the repository of the code must keep as is: its refs and those of its remote, its working tree, and the
// files of its git directory.
function codeState({ project, codeBare }) {
  return {
    refs: refsOf(project),
    remote: refsOf(codeBare),
    tree: git(project, 'status', '--porcelain', '--untracked-files=all'),
    gitFiles: readdirSync(join(project, '.git')).sort(),
  }
}

const inside = (path, root) => realpathSync(path).startsWith(`${realpathSync(root)}${sep}`)

describe('the number registry in a companion', () => {
  it('reserve lit et pousse la branche atelier sur le remote du compagnon, sans rien écrire dans le dépôt du code [FEAT-125 AC-8]', () => {
    const world = companionWorld()
    const before = codeState(world)

    const run = inClient(world.project, world.configDir, 'reserve', 'FEAT', 'Titre')

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-131')
    assert.deepEqual(registrySubjects(world.companionBare), ['reserve FEAT-131 · Titre', 'registre'])
    assert.equal(git(world.companionBare, 'show', `${REGISTRY}:last-work-item-id`), '131\n')
    assert.deepEqual(codeState(world), before, 'le dépôt du code ne reçoit ni branche, ni commit, ni fichier')
  })

  it('adr new réserve le numéro sur le remote du compagnon et crée l’ADR dans le compagnon, sans rien écrire dans le dépôt du code [FEAT-125 AC-8]', () => {
    const world = companionWorld()
    const before = codeState(world)

    const run = inClient(world.project, world.configDir, 'adr', 'new', 'regle-compagnon', 'Titre')

    assert.equal(run.status, 0, run.output)
    const created = resolve(world.project, run.stdout.trim())
    assert.equal(created, join(workItemDirectoryOf(world.companion, 'FEAT-1'), 'adr', '0056-regle-compagnon.md'))
    assert.ok(inside(created, world.companion), `${created} hors du compagnon`)
    assert.match(readFileSync(created, 'utf8'), /^# 0056\. Titre\n/)
    assert.deepEqual(registrySubjects(world.companionBare), ['reserve ADR 0056 · Titre', 'registre'])
    assert.equal(git(world.companionBare, 'show', `${REGISTRY}:last-adr-id`), '56\n')
    assert.deepEqual(codeState(world), before, 'le dépôt du code ne reçoit ni branche, ni commit, ni fichier')
  })

  it('remote du compagnon injoignable : chantier et ADR notés en attente dans le dossier git du compagnon, rien dans le dépôt du code [FEAT-125 AC-8]', () => {
    const world = companionWorld()
    trackRegistry(world.companion)
    const before = codeState(world)

    const runs = withUnreachableOrigin(world.companion, () => [
      inClient(world.project, world.configDir, 'reserve', 'FEAT', 'Titre'),
      inClient(world.project, world.configDir, 'adr', 'new', 'hors-ligne', 'Règle'),
    ])

    assert.deepEqual(runs.map((run) => run.status), [3, 3], runs.map((run) => run.output).join('\n'))
    assert.equal(runs[0].stdout.trim(), 'FEAT-131')
    assert.equal(resolve(world.project, runs[1].stdout.trim()), join(workItemDirectoryOf(world.companion, 'FEAT-1'), 'adr', '0056-hors-ligne.md'))
    assert.deepEqual(pendingLines(world.companion), ['FEAT-131\tTitre', 'ADR 0056\tRègle'])
    assert.deepEqual(codeState(world), before, 'le dépôt du code ne reçoit ni branche, ni commit, ni fichier')
  })
})
