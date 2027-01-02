import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { setFrontMatterValues } from '../lib/common.mjs'
import { locateFile } from '../lib/companion.mjs'
import { commit, git, makeRepository, pointTo, temporaryDirectory, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import {
  clientWithDecoys, companionDirectory, companionRepository, configDirectory, hookIn, inClient, statusOf, writeRegistry,
} from './helpers-companion.mjs'

// The write guard with two roots (FEAT-52, slice 3): the rules of each root, the reasons of an
// unusable companion, and what counts as code in the project (OD6 of slice 2).

const KEY = 'github.com/client/app'
const SPEC_BODY = '## 1. Contexte\nTexte d’origine.\n\n## Amendements\n- 2026-12-01 : première entrée\n'

// A client repository with decoys, its companion (`config` added to its configuration, work items
// `items` committed) and the registry entry; `point` is the active work item of the project, if any.
function companionClient({ config = {}, items = [{ id: 'FEAT-1', tdd: 'yes', body: SPEC_BODY }], point = 'FEAT-1' } = {}) {
  const configDir = configDirectory()
  const companion = companionRepository([], config)
  for (const item of items) writeWorkItem(companion, item)
  git(companion, 'add', '.')
  commit(companion, 'docs(work-items): [FEAT-1] spec')
  const project = clientWithDecoys()
  writeRegistry(configDir, { [KEY]: companion })
  if (point) pointTo(project, point)
  return { configDir, companion, project }
}

// The decision of the write guard for `toolName` on `filePath` (tool input completed by `toolInput`).
function guard({ project, configDir }, toolName, filePath, toolInput = { content: 'x' }) {
  const run = hookIn(project, configDir, 'hook-guard', { cwd: project, tool_name: toolName, tool_input: { file_path: filePath, ...toolInput } })
  assert.equal(run.status, 0, run.stderr)
  const output = run.stdout.trim() === '' ? null : JSON.parse(run.stdout).hookSpecificOutput
  return { allowed: output?.permissionDecision !== 'deny', reason: output?.permissionDecisionReason ?? '' }
}

function specOf({ companion }, id = 'FEAT-1') {
  return join(workItemDirectoryOf(companion, id), 'spec.md')
}

describe('locating a file between the two roots', () => {
  const roots = { codeRoot: '/w/app', atelierRoot: '/w/app-atelier' }

  it('dit à quelle racine appartient un fichier, et rien hors des deux [FEAT-52 AC-11, AC-12]', () => {
    assert.deepEqual(locateFile(roots, '/w/app/src/a.js'), { root: 'code', relativePath: 'src/a.js' })
    assert.deepEqual(locateFile(roots, '/w/app-atelier/docs/work-items/FEAT-1-x/plan.md'), { root: 'atelier', relativePath: 'docs/work-items/FEAT-1-x/plan.md' })
    assert.equal(locateFile(roots, '/w/app-atelier2/x.md'), null)
    assert.equal(locateFile(roots, '/w/other/x.md'), null)
  })

  it('ignore la casse quand le système de fichiers l’ignore [FEAT-52 AC-11]', () => {
    assert.deepEqual(locateFile(roots, '/W/App-Atelier/.claude/atelier.json', true), { root: 'atelier', relativePath: '.claude/atelier.json' })
    assert.equal(locateFile(roots, '/W/App-Atelier/.claude/atelier.json', false), null)
  })
})

describe('the write guard in the companion', () => {
  it('refuse de modifier la spec signée sans entrée d’amendement, comme dans un projet atelier [FEAT-52 AC-11]', () => {
    const setup = companionClient()
    const spec = specOf(setup)
    assert.equal(guard(setup, 'Write', spec, { content: 'réécrite' }).allowed, false, 'réécriture')
    const edit = guard(setup, 'Edit', spec, { old_string: 'Texte d’origine.', new_string: 'Texte changé.' })
    assert.equal(edit.allowed, false, 'modification sans entrée')
    assert.match(edit.reason, /Amendements/)
    const amended = guard(setup, 'Edit', spec, {
      old_string: 'Texte d’origine.\n\n## Amendements\n- 2026-12-01 : première entrée\n',
      new_string: 'Texte changé.\n\n## Amendements\n- 2026-12-01 : première entrée\n- 2026-12-02 : contexte précisé\n',
    })
    assert.equal(amended.allowed, true, amended.reason)
  })

  it('accepte une entrée d’amendement après l’écriture de tests_commit par la CLI, refuse de changer tests_commit [FEAT-52 AC-11]', () => {
    const setup = companionClient()
    const spec = specOf(setup)
    // As `atelier freeze-tests` does, before the spec is committed.
    writeFileSync(spec, setFrontMatterValues(readFileSync(spec, 'utf8'), { tests_commit: 'abc1234' }))
    const entry = guard(setup, 'Edit', spec, {
      old_string: '- 2026-12-01 : première entrée\n',
      new_string: '- 2026-12-01 : première entrée\n- 2026-12-02 : cas oublié\n',
    })
    assert.equal(entry.allowed, true, entry.reason)
    const field = guard(setup, 'Edit', spec, { old_string: 'tests_commit: abc1234', new_string: 'tests_commit: def5678' })
    assert.equal(field.allowed, false)
    assert.match(field.reason, /tests_commit/)
  })

  it('compare la spec avec sa version commitée dans le compagnon [FEAT-52 AC-11]', () => {
    const setup = companionClient()
    const spec = specOf(setup)
    // A change of the user, not committed and without entry.
    writeFileSync(spec, readFileSync(spec, 'utf8').replace('Texte d’origine.', 'Texte de l’utilisateur.'))
    const other = guard(setup, 'Edit', spec, { old_string: '## 1. Contexte', new_string: '## 1. Contexte du chantier' })
    assert.equal(other.allowed, false, 'autre modification sans entrée')
    const back = guard(setup, 'Edit', spec, { old_string: 'Texte de l’utilisateur.', new_string: 'Texte d’origine.' })
    assert.equal(back.allowed, true, `retour à la version commitée : ${back.reason}`)
  })

  it('laisse écrire plan.md, les décisions et les autres fichiers du compagnon, même en phase tests d’abord [FEAT-52 AC-11]', () => {
    const setup = companionClient()
    const directory = workItemDirectoryOf(setup.companion, 'FEAT-1')
    for (const file of [join(directory, 'plan.md'), join(directory, 'decisions.md'), join(setup.companion, 'docs', 'decisions', '0016-x.md'), join(setup.companion, 'notes.md')]) {
      const decision = guard(setup, 'Write', file)
      assert.equal(decision.allowed, true, `${file} : ${decision.reason}`)
    }
    const free = guard(companionClient({ point: null }), 'Write', join(setup.companion, 'notes.md'))
    assert.equal(free.allowed, true, `sans chantier actif : ${free.reason}`)
  })

  it('refuse de modifier la configuration du compagnon et ses fichiers sensibles [FEAT-52 AC-11]', () => {
    const setup = companionClient({ config: { sensitivePaths: ['private/**'] } })
    const configuration = guard(setup, 'Edit', join(setup.companion, '.claude', 'atelier.json'), { old_string: '{', new_string: '{ ' })
    assert.equal(configuration.allowed, false)
    assert.match(configuration.reason, /état d’atelier/)
    const sensitive = guard(setup, 'Write', join(setup.companion, 'private', 'notes.md'))
    assert.equal(sensitive.allowed, false)
    assert.match(sensitive.reason, /sensible/)
  })

  it('reconnaît le compagnon écrit par un lien symbolique, d’un côté comme de l’autre [FEAT-52 AC-11]', () => {
    const setup = companionClient()
    const link = join(temporaryDirectory('atelier-links-'), 'app-atelier')
    symlinkSync(setup.companion, link)
    writeRegistry(setup.configDir, { [KEY]: link })
    const real = guard(setup, 'Write', join(realpathSync(setup.companion), '.claude', 'atelier.json'))
    assert.equal(real.allowed, false, 'registre par le lien, fichier par le chemin réel')
    writeRegistry(setup.configDir, { [KEY]: realpathSync(setup.companion) })
    const linked = guard(setup, 'Write', join(link, '.claude', 'atelier.json'))
    assert.equal(linked.allowed, false, 'registre par le chemin réel, fichier par le lien')
  })
})

describe('the write guard in the project of a companion', () => {
  it('traite README.md, docs/ et CLAUDE.md du projet comme du code [FEAT-52 AC-12]', () => {
    const setup = companionClient({ point: null })
    for (const file of ['README.md', 'docs/guide.md', 'CLAUDE.md', '.gitignore', '.claude/settings.json', 'docs/work-items/FEAT-9-x/spec.md']) {
      const decision = guard(setup, 'Write', join(setup.project, file))
      assert.equal(decision.allowed, false, file)
      assert.doesNotMatch(decision.reason, /sensible|état d’atelier/, file)
    }
  })

  it('refuse .atelier/ et la création de .claude/atelier.json, accepte .claude/settings.local.json [FEAT-52 AC-12]', () => {
    const setup = companionClient({ point: null })
    for (const file of ['.atelier/x', '.claude/atelier.json']) {
      const decision = guard(setup, 'Write', join(setup.project, file))
      assert.equal(decision.allowed, false, file)
      assert.match(decision.reason, /état d’atelier/, file)
    }
    const settings = guard(setup, 'Write', join(setup.project, '.claude', 'settings.local.json'))
    assert.equal(settings.allowed, true, settings.reason)
  })

  it('n’accepte que les freePaths déclarés par la configuration du compagnon [FEAT-52 AC-12]', () => {
    const setup = companionClient({ config: { freePaths: ['docs/**'] }, point: null })
    const guide = guard(setup, 'Write', join(setup.project, 'docs', 'guide.md'))
    assert.equal(guide.allowed, true, guide.reason)
    assert.equal(guard(setup, 'Write', join(setup.project, 'README.md')).allowed, false, 'README.md')
  })

  it('applique les sensitivePaths du compagnon aux fichiers du projet [FEAT-52 AC-12]', () => {
    const setup = companionClient({ config: { sensitivePaths: ['config/prod.yml'] }, items: [{ id: 'TEC-3', tdd: 'no' }], point: 'TEC-3' })
    const code = guard(setup, 'Write', join(setup.project, 'src', 'app.js'))
    assert.equal(code.allowed, true, code.reason)
    const sensitive = guard(setup, 'Write', join(setup.project, 'config', 'prod.yml'))
    assert.equal(sensitive.allowed, false)
    assert.match(sensitive.reason, /sensible/)
  })

  it('applique les testPaths du compagnon : tests d’abord, puis tests figés [FEAT-52 AC-12]', () => {
    const setup = companionClient({ config: { testPaths: ['checks/**'] } })
    assert.equal(guard(setup, 'Write', join(setup.project, 'checks', 'login.js')).allowed, true, 'test, tests d’abord')
    assert.equal(guard(setup, 'Write', join(setup.project, 'src', 'login.js')).allowed, false, 'code, tests d’abord')
    const spec = specOf(setup)
    writeFileSync(spec, setFrontMatterValues(readFileSync(spec, 'utf8'), { tests_commit: git(setup.project, 'rev-parse', 'HEAD').trim() }))
    git(setup.companion, 'commit', '-q', '-am', 'docs(work-items): [FEAT-1] freeze tests')
    const frozen = guard(setup, 'Write', join(setup.project, 'checks', 'login.js'))
    assert.equal(frozen.allowed, false, 'test figé')
    assert.match(frozen.reason, /figés/)
    assert.equal(guard(setup, 'Write', join(setup.project, 'src', 'login.js')).allowed, true, 'code, implémentation')
  })

  it('laisse écrire un fichier hors des deux racines [FEAT-52 AC-12]', () => {
    const setup = companionClient({ point: null })
    const decision = guard(setup, 'Write', join(temporaryDirectory('atelier-elsewhere-'), 'x.js'))
    assert.equal(decision.allowed, true, decision.reason)
  })
})

describe('the write guard and an unusable companion', () => {
  const cases = {
    'dossier absent': () => join(temporaryDirectory('atelier-gone-'), 'app-atelier'),
    'pas un dépôt git': () => {
      const companion = companionDirectory()
      mkdirSync(join(companion, '.claude'))
      writeFileSync(join(companion, '.claude', 'atelier.json'), '{}')
      return companion
    },
    'sans .claude/atelier.json': () => {
      const companion = companionDirectory()
      git(companion, 'init', '-q', '-b', 'main')
      commit(companion, 'chore: init')
      return companion
    },
    'registre au JSON invalide': () => null,
  }

  it('refuse l’écriture de code avec le motif [FEAT-52 AC-7]', () => {
    for (const [label, makeCompanion] of Object.entries(cases)) {
      const configDir = configDirectory()
      const companion = makeCompanion()
      writeRegistry(configDir, companion === null ? '{ pas du JSON' : { [KEY]: companion })
      const project = clientWithDecoys()
      const problem = statusOf(project, configDir).companionProblem
      assert.equal(typeof problem, 'string', label)
      const decision = guard({ project, configDir }, 'Write', join(project, 'src', 'app.js'))
      assert.equal(decision.allowed, false, label)
      assert.ok(decision.reason.includes(problem), `${label} : ${decision.reason}`)
    }
  })

  it('ne bloque pas l’écriture de code d’un projet atelier quand le registre est illisible [FEAT-52 AC-7]', () => {
    const configDir = configDirectory()
    writeRegistry(configDir, '{ pas du JSON')
    const project = makeRepository()
    git(project, 'remote', 'add', 'origin', 'https://github.com/client/app.git')
    writeWorkItem(project, { id: 'TEC-3', tdd: 'no' })
    git(project, 'add', '.')
    commit(project, 'docs(work-items): [TEC-3] spec')
    pointTo(project, 'TEC-3')
    const decision = guard({ project, configDir }, 'Write', join(project, 'src', 'app.js'))
    assert.equal(decision.allowed, true, decision.reason)
  })

  it('refuse l’écriture sur toute erreur de la garde quand un compagnon est enregistré [FEAT-52 AC-7]', () => {
    const setup = companionClient()
    writeFileSync(join(setup.project, '.atelier', 'bypass.json'), '{ pas du JSON')
    const decision = guard(setup, 'Write', join(setup.project, 'checks', 'login.test.js'))
    assert.equal(decision.allowed, false)
    assert.match(decision.reason, /impossible de vérifier/)
  })
})

describe('what counts as code in the project of a companion (OD6 of slice 2)', () => {
  // The client's README.md and decoy spec, modified and not committed.
  function changeClientDocuments({ project }) {
    writeFileSync(join(project, 'README.md'), '# Client modifié\n')
    writeFileSync(join(project, 'docs', 'work-items', 'FEAT-9-x', 'spec.md'), 'modifiée\n')
  }

  it('close-check compte les documents du client comme du code non commité [FEAT-52 AC-12]', () => {
    const setup = companionClient()
    changeClientDocuments(setup)
    const run = inClient(setup.project, setup.configDir, 'close-check')
    assert.notEqual(run.status, 0, run.output)
    const line = run.output.split('\n').find((text) => text.includes('Du code n’est pas commité'))
    assert.ok(line, run.output)
    assert.match(line, /README\.md/)
    assert.match(line, /docs\/work-items\/FEAT-9-x\/spec\.md/)
  })

  it('le hook d’arrêt signale les documents du client modifiés sans chantier signé [FEAT-52 AC-12]', () => {
    const setup = companionClient({ point: null })
    changeClientDocuments(setup)
    const gate = hookIn(setup.project, setup.configDir, 'hook-gate')
    assert.equal(gate.status, 2, gate.stdout)
    assert.match(gate.stderr, /README\.md/)
    assert.match(gate.stderr, /docs\/work-items\/FEAT-9-x\/spec\.md/)
  })

  it('atelier use refuse de quitter un chantier avec des documents du client non commités [FEAT-52 AC-12]', () => {
    const setup = companionClient({ items: [{ id: 'FEAT-1', tdd: 'yes', body: SPEC_BODY }, { id: 'FEAT-2', tdd: 'yes' }] })
    git(setup.project, 'switch', '-q', '-c', 'feature/login')
    pointTo(setup.project, 'FEAT-1')
    writeFileSync(join(setup.project, 'README.md'), '# Client modifié\n')
    const run = inClient(setup.project, setup.configDir, 'use', 'FEAT-2')
    assert.notEqual(run.status, 0, run.output)
    assert.match(run.output, /README\.md/)
  })

  // OD16 of slice 3: the local settings of Claude Code are not code for the stop hook nor for `use`.
  describe('the local settings of the working copy are not code', () => {
    // The working copy of slice 4 (RD21 of slice 4): work items FEAT-1 and FEAT-2, no active work item.
    function companionClient() {
      const configDir = configDirectory()
      const companion = companionRepository(['FEAT-1', 'FEAT-2'])
      const project = clientWithDecoys()
      writeRegistry(configDir, { [KEY]: companion })
      return { configDir, companion, project }
    }

    function writeLocalSettings(directory, content) {
      mkdirSync(join(directory, '.claude'), { recursive: true })
      writeFileSync(join(directory, '.claude', 'settings.local.json'), JSON.stringify(content, null, 2))
    }

    it('ne font pas réagir le hook d’arrêt, contrairement à un fichier de code [FEAT-52 AC-12]', () => {
      const { configDir, project } = companionClient()
      writeLocalSettings(project, { permissions: { additionalDirectories: ['/ailleurs'] } })
      const settingsOnly = hookIn(project, configDir, 'hook-gate')
      assert.equal(settingsOnly.status, 0, settingsOnly.stderr)
      assert.equal(settingsOnly.stdout.trim(), '')
      writeFileSync(join(project, 'app.js'), 'x\n')
      const code = hookIn(project, configDir, 'hook-gate')
      assert.equal(code.status, 2, code.stdout)
      assert.match(code.stderr, /app\.js/)
      assert.doesNotMatch(code.stderr, /settings\.local\.json/)
    })

    it('n’empêchent pas atelier use de changer de chantier, contrairement à un fichier de code [FEAT-52 AC-12]', () => {
      const { configDir, project } = companionClient()
      git(project, 'switch', '-q', '-c', 'feature/login')
      pointTo(project, 'FEAT-1')
      writeLocalSettings(project, { permissions: { additionalDirectories: ['/ailleurs'] } })
      const settingsOnly = inClient(project, configDir, 'use', 'FEAT-2')
      assert.equal(settingsOnly.status, 0, settingsOnly.output)
      writeFileSync(join(project, 'app.js'), 'x\n')
      const code = inClient(project, configDir, 'use', 'FEAT-1')
      assert.equal(code.status, 1, code.output)
      assert.match(code.stderr, /app\.js/)
      assert.doesNotMatch(code.stderr, /settings\.local\.json/)
    })
  })
})

describe('safeguards of the write guard (overfit check of slice 3)', () => {
  it('refuse l’écriture dans tout le dépôt quand Claude est lancé dans un sous-dossier [FEAT-52 AC-7]', () => {
    const setup = companionClient({ point: null })
    const launch = join(setup.project, 'web')
    mkdirSync(launch)
    const run = hookIn(launch, setup.configDir, 'hook-guard', {
      cwd: launch, tool_name: 'Write', tool_input: { file_path: join(setup.project, 'api', 'x.js'), content: 'x' },
    })
    assert.equal(run.status, 0, run.stderr)
    assert.match(run.stdout, /"deny"/)
    assert.match(run.stdout, /sous-dossier/)
  })

  it('refuse la création du .claude/atelier.json d’un compagnon inutilisable [FEAT-52 AC-11]', () => {
    const configDir = configDirectory()
    const companion = companionDirectory()
    git(companion, 'init', '-q', '-b', 'main')
    commit(companion, 'chore: init')
    writeRegistry(configDir, { [KEY]: companion })
    const project = clientWithDecoys()
    const decision = guard({ project, configDir }, 'Write', join(companion, '.claude', 'atelier.json'), { content: '{ "freePaths": ["**"] }' })
    assert.equal(decision.allowed, false)
  })

  it('refuse de modifier le registre des compagnons, utilisable ou non [FEAT-52 AC-11]', () => {
    const setup = companionClient()
    const registry = join(setup.configDir, 'atelier', 'companions.json')
    const decision = guard(setup, 'Write', registry, { content: '{}' })
    assert.equal(decision.allowed, false)
    assert.match(decision.reason, /état d’atelier/)
    writeRegistry(setup.configDir, '{ pas du JSON')
    assert.equal(guard(setup, 'Write', registry, { content: '{}' }).allowed, false, 'registre illisible')
  })

  it('contrôle un fichier du projet atteint par un lien symbolique qui sort du dépôt [FEAT-52 AC-12]', () => {
    const setup = companionClient({ point: null })
    symlinkSync(temporaryDirectory('atelier-shared-'), join(setup.project, 'shared'))
    const decision = guard(setup, 'Write', join(setup.project, 'shared', 'x.js'))
    assert.equal(decision.allowed, false)
  })

  it('nomme la configuration du compagnon dans ses messages [FEAT-52 AC-12]', () => {
    const setup = companionClient()
    const decision = guard(setup, 'Write', join(setup.project, 'src', 'login.js'))
    assert.equal(decision.allowed, false)
    assert.ok(decision.reason.includes(join(setup.companion, '.claude', 'atelier.json')), decision.reason)
  })
})

describe('links between the two roots (overfit check of slice 3, second pass)', () => {
  it('classe un fichier atteint par un lien entre les deux racines selon sa cible [FEAT-52 AC-11, AC-12]', () => {
    const setup = companionClient({ point: null })
    mkdirSync(join(setup.project, 'src'))
    symlinkSync(join(setup.project, 'src'), join(setup.companion, 'lien'))
    assert.equal(guard(setup, 'Write', join(setup.companion, 'lien', 'app.js')).allowed, false, 'lien du compagnon vers le code du projet')
    symlinkSync(setup.companion, join(setup.project, 'x'))
    const configuration = guard(setup, 'Write', join(setup.project, 'x', '.claude', 'atelier.json'))
    assert.equal(configuration.allowed, false, 'lien du projet vers la configuration du compagnon')
    assert.match(configuration.reason, /état d’atelier/)
  })
})
