import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { explorerFor } from '../lib/list-open.mjs'
import { atelierBin, git, makeRepository, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { headOf, makeWorkItemsRepository } from './helpers.mjs'
import { excludeFileOf } from './helpers-companion.mjs'
import { clientWithDecoys, configDirectory, writeRegistry } from './helpers-companion.mjs'
import { CLIENT, UNKNOWN_COMMIT, develop, followed, reviewedAt } from './helpers-delivery.mjs'
import { commitAll } from './helpers-overview.mjs'
import { embeddedModel } from './helpers-overview-page.mjs'

// `atelier overview --html [path]` and `--open [path]` (FEAT-87 slice 4): where the page is written,
// what is printed, and the refusals of the arguments. No test opens a browser.

const linuxOnly = { skip: process.platform !== 'linux' && 'ouverture testée sous Linux seulement' }

// A repository on main with two work items, `.atelier/` excluded by git as /atelier:init sets it.
function pageWorld() {
  const directory = makeRepository('main')
  writeWorkItem(directory, { id: 'FEAT-1', status: 'signed' })
  writeWorkItem(directory, { id: 'FIX-2', status: 'draft' })
  commitAll(directory)
  appendFileSync(excludeFileOf(directory), '\n.atelier/\n')
  return directory
}

// A run of `atelier <arguments>` in `cwd`, `env` added to the environment (a key set to `undefined` is removed).
function runIn(cwd, env, ...cliArguments) {
  const fullEnv = { ...process.env, ...env }
  for (const [key, value] of Object.entries(fullEnv)) if (value === undefined) delete fullEnv[key]
  const result = spawnSync(process.execPath, [atelierBin, ...cliArguments], { cwd, encoding: 'utf8', env: fullEnv })
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '', output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

const inProject = (directory, ...cliArguments) => runIn(directory, { CLAUDE_PROJECT_DIR: directory }, ...cliArguments)
const status = (directory) => git(directory, 'status', '--porcelain', '--untracked-files=all')
const defaultPage = (directory) => join(directory, '.atelier', 'overview.html')

// Whether `output` names the absolute path `path` (as written, or with its links resolved).
function namesPath(output, path) {
  const spellings = [path]
  if (existsSync(path)) spellings.push(realpathSync(path))
  return spellings.some((spelling) => output.includes(spelling))
}

// The identifiers of the work items of the model embedded in the page at `path`.
const pageIds = (path) => JSON.parse(embeddedModel(readFileSync(path, 'utf8'))).workItems.map((item) => item.id)

describe('atelier overview --html', () => {
  it('sans chemin : page écrite dans .atelier/overview.html à la racine (dossier créé), chemin absolu affiché, code 0, git status inchangé [FEAT-87 AC-9]', () => {
    const directory = pageWorld()
    const before = status(directory)
    const result = inProject(directory, 'overview', '--html')
    assert.equal(result.status, 0, result.output)
    const page = defaultPage(directory)
    assert.ok(existsSync(page), `page absente : ${page}\n${result.output}`)
    assert.ok(namesPath(result.stdout, page), `chemin absolu absent de la sortie :\n${result.stdout}`)
    assert.deepEqual(pageIds(page).sort(), ['FEAT-1', 'FIX-2'])
    assert.equal(status(directory), before)
  })

  it('une page existante est remplacée [FEAT-87 AC-9]', () => {
    const directory = pageWorld()
    mkdirSync(join(directory, '.atelier'))
    writeFileSync(defaultPage(directory), 'ancienne page')
    const result = inProject(directory, 'overview', '--html')
    assert.equal(result.status, 0, result.output)
    const text = readFileSync(defaultPage(directory), 'utf8')
    assert.ok(!text.includes('ancienne page'), 'page existante non remplacée')
    assert.deepEqual(pageIds(defaultPage(directory)).sort(), ['FEAT-1', 'FIX-2'])
  })

  it('avec un chemin : relatif au dossier courant, dossiers créés, chemin absolu affiché, rien dans .atelier/ [FEAT-87 AC-9]', () => {
    const directory = pageWorld()
    const cwd = join(directory, 'docs')
    const result = runIn(cwd, { CLAUDE_PROJECT_DIR: directory }, 'overview', '--html', join('out', 'deep', 'page.html'))
    assert.equal(result.status, 0, result.output)
    const page = join(cwd, 'out', 'deep', 'page.html')
    assert.ok(existsSync(page), `page absente : ${page}\n${result.output}`)
    assert.ok(namesPath(result.stdout, page), `chemin absolu absent de la sortie :\n${result.stdout}`)
    assert.deepEqual(pageIds(page).sort(), ['FEAT-1', 'FIX-2'])
    assert.ok(!existsSync(defaultPage(directory)), 'page aussi écrite dans .atelier/')
  })

  it('dans un worktree : page écrite à la racine du worktree, pas dans celle du dépôt principal [FEAT-87 AC-9]', () => {
    const directory = pageWorld()
    const worktree = join(temporaryDirectory('atelier-feat87-worktree-'), 'wt')
    git(directory, 'worktree', 'add', '-q', '-b', 'feat/FEAT-1-x', worktree)
    const before = status(worktree)
    const result = runIn(worktree, { CLAUDE_PROJECT_DIR: undefined }, 'overview', '--html')
    assert.equal(result.status, 0, result.output)
    assert.ok(existsSync(defaultPage(worktree)), `page absente du worktree\n${result.output}`)
    assert.ok(!existsSync(defaultPage(directory)), 'page écrite dans le dépôt principal')
    assert.ok(namesPath(result.stdout, defaultPage(worktree)), result.stdout)
    assert.equal(status(worktree), before)
  })

  it('chemin qui est un dossier existant : message qui le dit, code 1 [FEAT-87 AC-11]', () => {
    const directory = pageWorld()
    const result = inProject(directory, 'overview', '--html', 'docs')
    assert.equal(result.status, 1, result.output)
    assert.match(result.stderr, /dossier/i)
    assert.ok(result.stderr.includes('docs'), result.stderr)
    assert.ok(!existsSync(defaultPage(directory)), 'page écrite ailleurs')
  })
})

describe('atelier overview: refused arguments', () => {
  const directory = pageWorld()
  const before = status(directory)
  // [arguments, what the message must name (outside the usage line)]
  const REFUSED = [
    [[], /option/i],
    [['--json', '--html'], '--html'],
    [['--html', '--json'], '--json'],
    [['--html', 'a.html', '--open'], '--open'],
    [['--json', '--json'], '--json'],
    [['--open', 'a.html', '--open', 'b.html'], '--open'],
    [['--all'], '--all'],
    [['--json', 'page.html'], 'page.html'],
    [['--html', 'a.html', 'b.html'], 'b.html'],
  ]

  for (const [cliArguments, named] of REFUSED) {
    it(`refuse « ${cliArguments.join(' ') || '(aucun argument)'} » : message d’usage qui nomme la cause, code 1, rien d’écrit [FEAT-87 AC-11]`, () => {
      const result = inProject(directory, 'overview', ...cliArguments)
      assert.equal(result.status, 1, result.output)
      assert.equal(result.stdout, '', 'rien sur la sortie standard')
      const lines = result.stderr.split(/\r?\n/)
      const usage = lines.find((line) => line.startsWith('Usage'))
      assert.ok(usage, `message d’usage absent :\n${result.stderr}`)
      for (const option of ['--json', '--html', '--open']) {
        assert.ok(usage.includes(option), `usage sans ${option} : ${usage}`)
      }
      const message = lines.filter((line) => !line.startsWith('Usage')).join('\n')
      if (typeof named === 'string') {
        assert.ok(message.includes(named), `« ${named} » absent du message :\n${message}`)
      } else {
        assert.match(message, named)
      }
      for (const written of ['a.html', 'b.html', 'page.html', join('.atelier', 'overview.html')]) {
        assert.ok(!existsSync(join(directory, written)), `${written} écrit malgré le refus`)
      }
      assert.equal(status(directory), before)
    })
  }
})

// A PATH holding only git and a fake xdg-open that writes its argument to `record` and ends with code 0.
function fakeOpenerPath(record) {
  const bin = temporaryDirectory('atelier-feat87-opener-')
  const gitPath = spawnSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim()
  symlinkSync(gitPath, join(bin, 'git'))
  const script = join(bin, 'xdg-open')
  writeFileSync(script, `#!/bin/sh\nprintf '%s' "$1" > '${record}'\nexit 0\n`)
  chmodSync(script, 0o755)
  return bin
}

describe('atelier overview --open', linuxOnly, () => {
  it('sans affichage graphique : page écrite comme par --html, la sortie dit qu’elle n’a pas été ouverte et pourquoi, donne le chemin, code 0 [FEAT-87 AC-10]', () => {
    const directory = pageWorld()
    const before = status(directory)
    const result = runIn(directory, { CLAUDE_PROJECT_DIR: directory, DISPLAY: undefined, WAYLAND_DISPLAY: undefined }, 'overview', '--open')
    assert.equal(result.status, 0, result.output)
    const page = defaultPage(directory)
    assert.ok(existsSync(page), `page absente\n${result.output}`)
    assert.deepEqual(pageIds(page).sort(), ['FEAT-1', 'FIX-2'])
    assert.ok(namesPath(result.output, page), result.output)
    assert.match(result.output, /pas été ouverte/)
    assert.ok(result.output.includes(explorerFor('linux', {}).reason), `raison absente :\n${result.output}`)
    assert.equal(status(directory), before)
  })

  it('avec un affichage : la page écrite au chemin donné est passée à la commande d’ouverture, code 0 [FEAT-87 AC-10]', () => {
    const directory = pageWorld()
    const record = join(temporaryDirectory('atelier-feat87-record-'), 'opened')
    const env = { CLAUDE_PROJECT_DIR: directory, DISPLAY: ':0', WAYLAND_DISPLAY: undefined, PATH: fakeOpenerPath(record) }
    const result = runIn(directory, env, 'overview', '--open', join('out', 'page.html'))
    assert.equal(result.status, 0, result.output)
    const page = join(directory, 'out', 'page.html')
    assert.ok(existsSync(page), `page absente\n${result.output}`)
    assert.ok(existsSync(record), `commande d’ouverture non lancée\n${result.output}`)
    assert.ok(namesPath(readFileSync(record, 'utf8'), page), `ouvert : ${readFileSync(record, 'utf8')}`)
    assert.doesNotMatch(result.output, /pas été ouverte/)
  })
})

// What a line of the output says of the deliveries that it names, the first pattern that it matches.
const DELIVERY_CASES = [['non vérifiable', /non vérifiable/], ['non prouvée', /non prouvée/], ['à enregistrer', /enregistr/]]

// The case of each work item named by `lines`: [[id, case]], sorted.
function deliveriesSaid(lines) {
  const said = lines.flatMap((line) => {
    const [name] = DELIVERY_CASES.find(([, pattern]) => pattern.test(line)) ?? [`cas absent : ${line}`]
    return (line.match(/\b[A-Z]+-\d+\b/g) ?? []).map((id) => [id, name])
  })
  return said.sort(([a], [b]) => (a < b ? -1 : 1))
}

const linesOf = ({ stdout }) => stdout.trimEnd().split(/\r?\n/)

// Work items of a companion whose delivery calls for nothing: recorded, nothing to deliver, not closed.
const NOTHING_TO_SAY = [
  { id: 'FEAT-4', status: 'done', relations: { delivered_at: '2026-12-20' } },
  { id: 'SPIKE-5', status: 'done' },
  { id: 'FEAT-6', status: 'signed' },
]

describe('deliveries named after the path of the page', () => {
  // A client project whose companion holds two proven deliveries, one not proven and one that git cannot verify,
  // with the variables that lead to that companion. Built once, never changed by a test.
  let built = null
  function deliveriesWorld() {
    if (!built) {
      const project = clientWithDecoys()
      const waiting = develop(project, 'waiting', { 'src/waiting.js': 'pas fusionné\n' })
      const { companion } = followed(project, [reviewedAt('FEAT-1', headOf(project)), reviewedAt('FEAT-2', waiting), reviewedAt('FEAT-3', UNKNOWN_COMMIT), reviewedAt('FEAT-7', headOf(project)), ...NOTHING_TO_SAY])
      const configDir = configDirectory()
      writeRegistry(configDir, { [CLIENT]: companion })
      built = { project, env: { CLAUDE_PROJECT_DIR: project, CLAUDE_CONFIG_DIR: configDir } }
    }
    return built
  }
  const SAID = [['FEAT-1', 'à enregistrer'], ['FEAT-2', 'non prouvée'], ['FEAT-3', 'non vérifiable'], ['FEAT-7', 'à enregistrer']]

  it('--html en compagnon : le chemin de la page, puis chaque livraison à enregistrer, non prouvée ou non vérifiable, avec son cas [FEAT-146 AC-14]', () => {
    const { project, env } = deliveriesWorld()
    const result = runIn(project, env, 'overview', '--html')
    assert.equal(result.status, 0, result.output)
    const [path, ...lines] = linesOf(result)
    assert.equal(path, defaultPage(project))
    assert.deepEqual(deliveriesSaid(lines), SAID)
  })

  it('--open en compagnon, page ouverte ou non : les mêmes livraisons après le chemin [FEAT-146 AC-14]', linuxOnly, () => {
    const { project, env } = deliveriesWorld()
    const record = join(temporaryDirectory('atelier-record-'), 'opened')
    const displays = {
      'sans affichage': { DISPLAY: undefined, WAYLAND_DISPLAY: undefined },
      'avec un affichage': { DISPLAY: ':0', WAYLAND_DISPLAY: undefined, PATH: fakeOpenerPath(record) },
    }
    for (const [name, display] of Object.entries(displays)) {
      const result = runIn(project, { ...env, ...display }, 'overview', '--open')
      assert.equal(result.status, 0, result.output)
      const [first, ...lines] = linesOf(result)
      assert.ok(first.includes(defaultPage(project)), `${name} : ${result.stdout}`)
      assert.deepEqual(deliveriesSaid(lines), SAID, name)
    }
    assert.ok(existsSync(record), 'commande d’ouverture non lancée')
  })

  it('--html en compagnon sans rien à signaler : le chemin de la page, rien d’autre [FEAT-146 AC-14]', () => {
    const { project, run } = followed(clientWithDecoys(), NOTHING_TO_SAY)
    const result = run('overview', '--html')
    assert.equal(result.status, 0, result.output)
    assert.deepEqual(linesOf(result), [defaultPage(project)])
  })

  it('--html en compagnon avec un chantier clos dont la base a disparu : le chemin de la page, rien sur sa livraison [FEAT-152 AC-29]', () => {
    const client = clientWithDecoys()
    const orphan = { id: 'FIX-9', status: 'done', relations: { reviewed_commit: headOf(client), branch_base: 'release/2.x' } }
    const { project, run } = followed(client, [orphan])
    const result = run('overview', '--html')
    assert.equal(result.status, 0, result.output)
    assert.deepEqual(linesOf(result), [defaultPage(project)])
  })

  it('--html en projet, même avec un chantier clos pas encore dans la branche de référence : le chemin de la page, rien d’autre [FEAT-146 AC-14]', () => {
    const directory = makeWorkItemsRepository({ main: [reviewedAt('FEAT-1', UNKNOWN_COMMIT)], branches: { 'feat/FEAT-2-x': [reviewedAt('FEAT-2', UNKNOWN_COMMIT)] } })
    const result = inProject(directory, 'overview', '--html')
    assert.equal(result.status, 0, result.output)
    assert.deepEqual(linesOf(result), [defaultPage(directory)])
  })
})
