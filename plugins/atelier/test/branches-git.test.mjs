import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { git, makeRepository, writeWorkItem } from './helpers.mjs'
import { temporaryDirectory } from './helpers.mjs'
import { clientWithDecoys, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { branchesOf, branchesWorld, commitAll, refsAndWorktrees, run } from './helpers-branches.mjs'

// `atelier branches` in reading (FEAT-100 slice 3): facts read from git (reference branch, work items
// of its tree, worktrees, containment, remote branches, merge commit and content), verdict of each
// local branch, text output and `--json` (schemaVersion: 1, contract in types/branches.d.ts). The
// command changes no ref and no worktree.
//
// --json → { schemaVersion: 1, referenceBranch, remote, prunableWorktrees: [path…], branches: [{ name,
// workItem: null | { id, status }, verdict, reason, text, upstream: null | { name, gone, ahead } }],
// unavailable: null | { reason: 'no-reference' | 'companion', text } }.

const TOP_LEVEL_KEYS = ['branches', 'prunableWorktrees', 'referenceBranch', 'remote', 'schemaVersion', 'unavailable']
const BRANCH_KEYS = ['name', 'reason', 'text', 'upstream', 'verdict', 'workItem']
const VERDICT_ORDER = ['deletable', 'manual', 'kept']

const localBranches = (directory) => git(directory, 'for-each-ref', '--format=%(refname:short)', 'refs/heads').split('\n').filter(Boolean)
const lines = (text) => text.split(/\r?\n/).filter((line) => line.trim() !== '')
const samePath = (a, b) => resolve(a).toLowerCase() === resolve(b).toLowerCase()

describe('atelier branches --json sur un dépôt réel', () => {
  const world = branchesWorld()
  const { directory } = world
  let computed = null
  const resultOf = () => (computed ??= branchesOf(directory))
  const entry = (name) => {
    const found = resultOf().branches.find((branch) => branch.name === name)
    assert.ok(found, `${name} absente du résultat : ${resultOf().branches.map((branch) => branch.name).join(', ')}`)
    return found
  }

  it('sort un seul objet JSON aux clés du contrat, schemaVersion 1, branche de référence origin/main, remote origin, disponible [FEAT-100 AC-12]', () => {
    const result = resultOf()
    assert.deepEqual(Object.keys(result).sort(), TOP_LEVEL_KEYS)
    assert.equal(result.schemaVersion, 1)
    assert.equal(result.referenceBranch, 'origin/main')
    assert.equal(result.remote, 'origin')
    assert.equal(result.unavailable, null)
    for (const branch of result.branches) {
      assert.deepEqual(Object.keys(branch).sort(), BRANCH_KEYS, branch.name)
    }
  })

  it('chaque branche locale une fois, triées par verdict puis par nom, sans toucher aux refs ni aux worktrees [FEAT-100 AC-1]', () => {
    const before = refsAndWorktrees(directory)
    const result = branchesOf(directory)
    assert.deepEqual(result.branches.map((branch) => branch.name).toSorted(), localBranches(directory).toSorted())
    const sorted = result.branches.toSorted((a, b) =>
      VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    assert.deepEqual(result.branches.map((branch) => branch.name), sorted.map((branch) => branch.name))
    assert.deepEqual(refsAndWorktrees(directory), before)
  })

  it('chantier lu par son seul nom de branche, livré par squash : supprimable, livrée dans le commit de fusion, statut done lu sur la branche de référence [FEAT-100 AC-10]', () => {
    const branch = entry('feat/FEAT-4-bilan-suites')
    const merged = git(directory, 'log', '-1', '--format=%h', '--grep=(#4)', 'origin/main').trim()
    assert.deepEqual(branch.workItem, { id: 'FEAT-4', status: 'done' })
    assert.equal(branch.verdict, 'deletable')
    assert.equal(branch.reason, 'delivered')
    assert.match(branch.text, new RegExp(merged))
  })

  it('chantier lu par son seul nom de branche, commit posé après la fusion : gardée, fichier nommé [FEAT-100 AC-10]', () => {
    const branch = entry('feat/FEAT-4-retouche')
    assert.deepEqual(branch.workItem, { id: 'FEAT-4', status: 'done' })
    assert.equal(branch.verdict, 'kept')
    assert.equal(branch.reason, 'content-differs')
    assert.match(branch.text, /src\/b\.txt/)
  })

  it('branche [gone] dont le chantier est signé sur la branche de référence, done sur la branche : gardée avec le statut signé, distante supprimée [FEAT-100 AC-4, AC-12]', () => {
    const branch = entry('feat/FEAT-5-x')
    assert.deepEqual(branch.workItem, { id: 'FEAT-5', status: 'signed' })
    assert.equal(branch.verdict, 'kept')
    assert.equal(branch.reason, 'work-item-open')
    assert.match(branch.text, /signed/)
    assert.deepEqual(branch.upstream, { name: 'origin/feat/FEAT-5-x', gone: true, ahead: null })
  })

  it('branche en avance sur sa distante dont le chantier est en brouillon : gardée, nombre de commits d’avance [FEAT-100 AC-4, AC-6, AC-12]', () => {
    const branch = entry('feat/FEAT-6-x')
    assert.deepEqual(branch.workItem, { id: 'FEAT-6', status: 'draft' })
    assert.equal(branch.verdict, 'kept')
    assert.equal(branch.reason, 'work-item-open')
    assert.deepEqual(branch.upstream, { name: 'origin/feat/FEAT-6-x', gone: false, ahead: 1 })
  })

  it('distante null pour une branche qui n’en a pas de configurée [FEAT-100 AC-12]', () => {
    assert.equal(entry('spike/SPIKE-38-essai').upstream, null)
    assert.equal(entry('opack/Atelier').upstream, null)
  })

  it('chantier absent de la branche de référence : gardée, statut null [FEAT-100 AC-7]', () => {
    const branch = entry('spike/SPIKE-38-essai')
    assert.deepEqual(branch.workItem, { id: 'SPIKE-38', status: null })
    assert.equal(branch.verdict, 'kept')
    assert.equal(branch.reason, 'work-item-absent')
  })

  it('sans chantier : supprimable si contenue dans la branche de référence, gardée sinon, un identifiant d’un autre type ne fait pas un chantier [FEAT-100 AC-8]', () => {
    for (const name of ['opack/feat-new-work-item', 'feature/JIRA-123-x']) {
      const branch = entry(name)
      assert.equal(branch.workItem, null, name)
      assert.equal(branch.verdict, 'deletable', name)
      assert.equal(branch.reason, 'no-work-item-contained', name)
    }
    const own = entry('opack/Atelier')
    assert.equal(own.workItem, null)
    assert.equal(own.verdict, 'kept')
    assert.equal(own.reason, 'no-work-item')
  })

  it('branche par défaut locale non extraite et branche courante : gardées [FEAT-100 AC-9]', () => {
    assert.equal(entry('main').verdict, 'kept')
    assert.equal(entry('main').reason, 'protected-branch')
    assert.equal(entry('travail').verdict, 'kept')
    assert.equal(entry('travail').reason, 'current-branch')
  })

  it('branche extraite dans un autre worktree, présent ou prunable : gardée, worktree nommé, prunable dit ; liste des worktrees prunable [FEAT-100 AC-9, AC-12]', () => {
    const present = entry('feat/FEAT-8-x')
    assert.equal(present.verdict, 'kept')
    assert.equal(present.reason, 'worktree')
    assert.ok(present.text.includes(basename(world.worktree)), present.text)
    const prunable = entry('feat/FEAT-9-x')
    assert.equal(prunable.verdict, 'kept')
    assert.equal(prunable.reason, 'worktree-prunable')
    assert.ok(prunable.text.includes(basename(world.prunableWorktree)), prunable.text)
    assert.match(prunable.text, /prunable/)
    const listed = resultOf().prunableWorktrees
    assert.equal(listed.length, 1, JSON.stringify(listed))
    assert.ok(samePath(listed[0], world.prunableWorktree), `${listed[0]} ≠ ${world.prunableWorktree}`)
  })

  it('sortie texte : une ligne par branche avec son chantier, son statut, son verdict et sa raison, dans l’ordre du JSON, aucun changement [FEAT-100 AC-1]', () => {
    const before = refsAndWorktrees(directory)
    const result = run(directory, 'branches')
    assert.equal(result.status, 0, result.output)
    const output = lines(result.stdout)
    const positions = resultOf().branches.map(({ name, workItem, verdict, text }) => {
      const index = output.findIndex((line) => line.includes(name) && line.includes(text))
      assert.ok(index >= 0, `aucune ligne pour ${name} (${text}) dans\n${result.stdout}`)
      const line = output[index]
      if (workItem) {
        assert.ok(line.includes(workItem.id), `${name} : chantier absent de « ${line} »`)
        if (workItem.status) assert.ok(line.includes(workItem.status), `${name} : statut absent de « ${line} »`)
      }
      if (verdict === 'deletable') assert.match(line, /supprimable/, line)
      if (verdict === 'deletable') assert.doesNotMatch(line, /à la main/, line)
      if (verdict === 'kept') assert.match(line, /gardée/, line)
      return index
    })
    assert.deepEqual(positions, positions.toSorted((a, b) => a - b), 'lignes hors de l’ordre du JSON')
    assert.deepEqual(refsAndWorktrees(directory), before)
  })
})

describe('atelier branches sans remote', () => {
  it('branche de référence locale : remote null, elle-même gardée comme branche de référence, aucun worktree prunable [FEAT-100 AC-12]', () => {
    const directory = makeRepository('main')
    git(directory, 'branch', 'opack/x')
    const result = branchesOf(directory)
    assert.equal(result.referenceBranch, 'main')
    assert.equal(result.remote, null)
    assert.deepEqual(result.prunableWorktrees, [])
    const main = result.branches.find((branch) => branch.name === 'main')
    assert.equal(main.verdict, 'kept')
    assert.equal(main.reason, 'reference-branch')
  })

  it('aucune branche supprimable : la commande le dit et sort en code 0 [FEAT-100 AC-14]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-3' })
    commitAll(directory, 'docs(work-items): [FEAT-3] spec')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-3-x')
    commitAll(directory, 'feat: [FEAT-3] code', { 'src/x.txt': 'x\n' })
    git(directory, 'switch', '-q', 'main')
    const result = run(directory, 'branches')
    assert.equal(result.status, 0, result.output)
    assert.match(result.stdout, /aucune branche supprimable/i)
    assert.deepEqual(branchesOf(directory).branches.filter((branch) => branch.verdict === 'deletable'), [])
  })
})

describe('remote de la branche de référence', () => {
  // A bare repository named `remote`, to which `directory` pushes main, then fetches.
  function pushedTo(directory, remote) {
    const bare = temporaryDirectory(`atelier-feat100-${remote}-`)
    git(bare, 'init', '-q', '--bare', '-b', 'main')
    git(directory, 'remote', 'add', remote, bare)
    git(directory, 'push', '-q', remote, 'main')
    git(directory, 'fetch', '-q', remote)
  }

  it('deux remotes, dont un qui précède origin : branche de référence origin/main, remote origin [FEAT-100 AC-12]', () => {
    const directory = makeRepository('main')
    pushedTo(directory, 'aaa')
    pushedTo(directory, 'origin')
    const result = branchesOf(directory)
    assert.equal(result.referenceBranch, 'origin/main')
    assert.equal(result.remote, 'origin')
  })

  // Rule of the remote (ADR 0028, TEC-96): without `origin`, the only remote designates the default branch.
  it('un seul remote, autre qu’origin : branche de référence sur ce remote, remote upstream [FEAT-100 AC-12]', () => {
    const directory = makeRepository('main')
    pushedTo(directory, 'upstream')
    const result = branchesOf(directory)
    assert.equal(result.referenceBranch, 'upstream/main')
    assert.equal(result.remote, 'upstream')
  })

  // Rule of the remote (ADR 0028, TEC-96 RD40): several remotes without `origin`, none chosen.
  it('deux remotes sans origin : indisponible no-reference, message qui nomme les remotes et le renommage, rien supprimé avec --delete [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    pushedTo(directory, 'aaa')
    pushedTo(directory, 'bbb')
    git(directory, 'branch', 'opack/x')
    const before = refsAndWorktrees(directory)
    const json = run(directory, 'branches', '--json')
    assert.equal(json.status, 1, json.output)
    const parsed = JSON.parse(json.stdout)
    assert.equal(parsed.unavailable.reason, 'no-reference')
    assert.equal(parsed.referenceBranch, null)
    assert.deepEqual(parsed.branches, [])
    for (const fragment of ['aaa', 'bbb', 'git remote rename']) assert.ok(parsed.unavailable.text.includes(fragment), parsed.unavailable.text)
    assert.equal(run(directory, 'branches', '--delete').status, 1)
    assert.deepEqual(refsAndWorktrees(directory), before)
  })
})

describe('atelier branches non disponible', () => {
  // Expected JSON when unavailable: schemaVersion 1, the reason in `unavailable`, no branch.
  function assertUnavailable(result, reason) {
    assert.equal(result.status, 1, result.output)
    const parsed = JSON.parse(result.stdout)
    assert.deepEqual(Object.keys(parsed).sort(), TOP_LEVEL_KEYS)
    assert.equal(parsed.schemaVersion, 1)
    assert.equal(parsed.unavailable.reason, reason)
    assert.equal(typeof parsed.unavailable.text, 'string')
    assert.deepEqual(parsed.branches, [])
  }

  it('branche de référence introuvable : message clair, code 1, unavailable no-reference en JSON, rien supprimé même avec --delete [FEAT-100 AC-13]', () => {
    const directory = makeRepository('trunk')
    git(directory, 'branch', 'opack/x')
    const before = refsAndWorktrees(directory)
    const text = run(directory, 'branches')
    assert.equal(text.status, 1, text.output)
    assert.match(text.output, /branche de référence/)
    assertUnavailable(run(directory, 'branches', '--json'), 'no-reference')
    assert.notEqual(run(directory, 'branches', '--delete').status, 0)
    assert.notEqual(run(directory, 'branches', '--delete', 'opack/x').status, 0)
    assert.deepEqual(refsAndWorktrees(directory), before)
  })

  it('projet suivi par un dépôt compagnon : message clair, code 1, unavailable companion en JSON, rien supprimé même avec --delete [FEAT-100 AC-13]', () => {
    const configDir = configDirectory()
    const companion = makeRepository('main')
    const project = clientWithDecoys()
    git(project, 'branch', 'opack/x')
    writeRegistry(configDir, { 'github.com/client/app': companion })
    const before = refsAndWorktrees(project)
    const text = inClient(project, configDir, 'branches')
    assert.equal(text.status, 1, text.output)
    assert.match(text.output, /compagnon/)
    assertUnavailable(inClient(project, configDir, 'branches', '--json'), 'companion')
    assert.notEqual(inClient(project, configDir, 'branches', '--delete').status, 0)
    assert.notEqual(inClient(project, configDir, 'branches', '--delete', 'opack/x').status, 0)
    assert.deepEqual(refsAndWorktrees(project), before)
  })

  it('avec --delete, en texte : message clair qui dit pourquoi, code 1 ; en JSON : branche de référence et remote null [FEAT-100 AC-13]', () => {
    const directory = makeRepository('trunk')
    git(directory, 'branch', 'opack/x')
    for (const names of [[], ['opack/x']]) {
      const text = run(directory, 'branches', '--delete', ...names)
      assert.equal(text.status, 1, text.output)
      assert.match(text.output, /branche de référence/)
      const json = run(directory, 'branches', '--json', '--delete', ...names)
      assertUnavailable(json, 'no-reference')
      const parsed = JSON.parse(json.stdout)
      assert.equal(parsed.referenceBranch, null)
      assert.equal(parsed.remote, null)
    }
    assert.deepEqual(localBranches(directory), ['opack/x', 'trunk'])
  })

  it('projet compagnon avec --delete, en texte : message clair qui dit pourquoi, code 1 ; en JSON : branche de référence et remote null [FEAT-100 AC-13]', () => {
    const configDir = configDirectory()
    const companion = makeRepository('main')
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    const text = inClient(project, configDir, 'branches', '--delete')
    assert.equal(text.status, 1, text.output)
    assert.match(text.output, /compagnon/)
    const json = inClient(project, configDir, 'branches', '--json', '--delete')
    assertUnavailable(json, 'companion')
    const parsed = JSON.parse(json.stdout)
    assert.equal(parsed.referenceBranch, null)
    assert.equal(parsed.remote, null)
  })
})

describe('contract of atelier branches --json', () => {
  const typesPath = new URL('../types/branches.d.ts', import.meta.url)

  // Body of the declaration of `name`, up to the next top-level declaration.
  function declarationOf(text, name) {
    const start = text.search(new RegExp(`^(export\\s+)?(type|interface)\\s+${name}\\b`, 'm'))
    assert.ok(start >= 0, `type ${name} absent de types/branches.d.ts`)
    const rest = text.slice(start + 1)
    const next = rest.search(/^(export\s+)?(type|interface)\s+\w+/m)
    return next >= 0 ? rest.slice(0, next) : rest
  }

  function assertDeclared(text, name, object) {
    const body = declarationOf(text, name)
    for (const key of Object.keys(object)) {
      assert.match(body, new RegExp(`(^|[\\s{;,|&(])${key}\\??\\s*:`, 'm'), `clé ${key} non déclarée dans le type ${name}`)
    }
  }

  it('chaque clé du résultat est déclarée dans le type de son niveau, schemaVersion: 1, codes d’indisponibilité énumérés [FEAT-100 AC-12, AC-13]', () => {
    const result = branchesOf(branchesWorld().directory)
    const text = readFileSync(typesPath, 'utf8')
    assertDeclared(text, 'BranchesResult', result)
    assert.match(declarationOf(text, 'BranchesResult'), /\bschemaVersion\s*:\s*1\b/)
    for (const branch of result.branches) {
      assertDeclared(text, 'BranchEntry', branch)
      if (branch.workItem) assertDeclared(text, 'BranchWorkItem', branch.workItem)
      if (branch.upstream) assertDeclared(text, 'BranchUpstream', branch.upstream)
    }
    assertDeclared(text, 'BranchesUnavailable', { reason: '', text: '' })
    for (const reason of ['no-reference', 'companion']) {
      assert.match(declarationOf(text, 'BranchesUnavailable'), new RegExp(`'${reason}'`), reason)
    }
  })

  it('avec --delete, deleted, error et refused sont déclarés, et les clés d’un refus dans BranchRefusal [FEAT-100 AC-12]', () => {
    const text = readFileSync(typesPath, 'utf8')
    const directory = branchesWorld().directory
    const deleted = JSON.parse(run(directory, 'branches', '--json', '--delete', 'opack/feat-new-work-item').stdout)
    assertDeclared(text, 'BranchesResult', deleted)
    for (const branch of deleted.branches) assertDeclared(text, 'BranchEntry', branch)
    const refused = JSON.parse(run(directory, 'branches', '--json', '--delete', 'main').stdout)
    assert.equal(refused.refused.length, 1, JSON.stringify(refused.refused))
    assertDeclared(text, 'BranchRefusal', refused.refused[0])
  })
})
