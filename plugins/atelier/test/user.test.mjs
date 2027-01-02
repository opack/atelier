import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, it } from 'node:test'
import { commit, git, makeRepository, makeWorkItemsRepository, pointTo, runCli, specData, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { adrText, reviewedAdrRepository, today } from './helpers-adr.mjs'
import { makeProbe } from './helpers-checks.mjs'

// The name of the person who decides: `env.ATELIER_USER` of the user's Claude settings, then the variable
// `ATELIER_USER`. In every repository below, `user.name` of git is the agent's.

// The variables of a run: `settings` is the content of the user's settings (an object, raw text, or null for
// no file), `variable` the value of ATELIER_USER (absent by default).
function userEnv({ settings = null, variable } = {}) {
  const configDir = temporaryDirectory('atelier-user-')
  if (settings !== null) writeFileSync(join(configDir, 'settings.json'), typeof settings === 'string' ? settings : JSON.stringify(settings))
  return { CLAUDE_CONFIG_DIR: configDir, ATELIER_USER: variable }
}

const settingsNaming = (name) => ({ env: { ATELIER_USER: name } })

// TEC-40, a complete and reviewed draft, active: `atelier sign` accepts it.
function signableRepository() {
  const directory = makeWorkItemsRepository({
    branches: { 'tec/TEC-40-x': [{ id: 'TEC-40', status: 'draft', relations: { spec_reviewed_at: '2026-12-10' } }] },
    checkout: 'tec/TEC-40-x',
  })
  git(directory, 'config', 'user.name', 'Claude')
  return directory
}

// FEAT-20 active with the reviewed proposed ADRs 0014 and 0015: both can be accepted or rejected.
function proposedAdrsRepository() {
  return reviewedAdrRepository({ proposed: { '0014-une.md': adrText('0014'), '0015-autre.md': adrText('0015') } })
}

// SPIKE-13, active and ready to close, in a project whose one check leaves a trace when it runs.
function closableRepository() {
  const directory = makeRepository()
  const checks = [{ name: 'tests', command: makeProbe().command('tests', 'full') }]
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', checks }))
  git(directory, 'add', '-A')
  commit(directory, 'chore: checks')
  git(directory, 'switch', '-q', '-c', 'spike/SPIKE-13-x')
  writeWorkItem(directory, { id: 'SPIKE-13' })
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): [SPIKE-13] spec')
  pointTo(directory, 'SPIKE-13')
  git(directory, 'config', 'user.name', 'Claude')
  return directory
}

// Everything a command could change in `directory`: each file with its content (`.atelier/` included, `.git/`
// left out) and the state of the git index.
function snapshot(directory) {
  const files = readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .filter((path) => !relative(directory, path).startsWith(`.git${sep}`))
    .sort()
  return {
    files: Object.fromEntries(files.map((path) => [relative(directory, path), readFileSync(path, 'utf8')])),
    index: git(directory, 'status', '--porcelain', '--untracked-files=all'),
  }
}

describe('name of the person who decides', () => {
  it('signe la spec au nom réglé, quel que soit le user.name du dépôt [FIX-104 AC-1]', () => {
    const directory = signableRepository()
    const { status, output } = runCli(directory, ['sign'], userEnv({ settings: settingsNaming('Ana') }))
    assert.equal(status, 0, output)
    assert.equal(specData(directory, 'TEC-40').signed_by, 'Ana')
  })

  it("trace l'acceptation et le rejet d'un ADR au nom réglé, quel que soit le user.name du dépôt [FIX-104 AC-2]", () => {
    const directory = proposedAdrsRepository()
    const env = userEnv({ settings: settingsNaming('Ana') })
    const accepted = runCli(directory, ['adr', 'accept', '0014'], env)
    assert.equal(accepted.status, 0, accepted.output)
    const rejected = runCli(directory, ['adr', 'reject', '0015'], env)
    assert.equal(rejected.status, 0, rejected.output)
    const decisions = readFileSync(join(directory, 'docs/work-items/FEAT-20-x/decisions.md'), 'utf8')
    assert.match(decisions, new RegExp(`^## ${today()} : ADR 0014 acceptée par Ana$`, 'm'))
    assert.match(decisions, new RegExp(`^## ${today()} : ADR 0015 rejetée par Ana$`, 'm'))
  })
})

describe('commands that record a decision, without a name', () => {
  const absences = {
    'nom absent': {},
    'nom vide': { settings: settingsNaming(''), variable: '' },
    "nom fait d'espaces": { settings: settingsNaming('  '), variable: ' \t ' },
  }
  // Each command would succeed in its repository with a name.
  const commands = [
    ['sign', signableRepository],
    ['adr accept 0014', proposedAdrsRepository],
    ['adr accept 0014 --check', proposedAdrsRepository],
    ['adr reject 0014', proposedAdrsRepository],
    ['close-check', closableRepository],
    ['set-status done', closableRepository],
  ]

  for (const [command, repository] of commands) {
    it(`atelier ${command} refuse sans nom réglé, renvoie à /atelier:set-user et ne touche à aucun fichier [FIX-104 AC-3]`, () => {
      const directory = repository()
      const before = snapshot(directory)
      for (const [label, given] of Object.entries(absences)) {
        const { status, output } = runCli(directory, command.split(' '), userEnv(given))
        assert.notEqual(status, 0, `${label} : refus attendu\n${output}`)
        assert.match(output, /\/atelier:set-user\b/, label)
        assert.deepEqual(snapshot(directory), before, `${label} : aucun fichier modifié ni déplacé`)
      }
    })
  }

  it('atelier set-status abandoned aboutit sans nom réglé [FIX-104 AC-3]', () => {
    const directory = closableRepository()
    const { status, output } = runCli(directory, ['set-status', 'abandoned'], userEnv())
    assert.equal(status, 0, output)
    assert.equal(specData(directory, 'SPIKE-13').status, 'abandoned')
  })
})

describe('userName in atelier status --json', () => {
  // Read from the output of a run that must succeed.
  function userNameWith(env) {
    const { status, output, stdout } = runCli(makeRepository(), ['status', '--json'], env)
    assert.equal(status, 0, output)
    return JSON.parse(stdout).userName
  }

  it("rend le nom des réglages de l'utilisateur, sinon celui de la variable, sans les espaces autour, sinon null [FIX-104 AC-4]", () => {
    const cases = [
      ['réglages et variable', { settings: settingsNaming('Ana'), variable: 'Bob' }, 'Ana'],
      ['réglages, espaces autour', { settings: settingsNaming(' Ana ') }, 'Ana'],
      ['variable seule, espaces autour', { variable: ' Bob ' }, 'Bob'],
      ['nom vide dans les réglages', { settings: settingsNaming(' '), variable: 'Bob' }, 'Bob'],
      ['réglages sans env', { settings: { model: 'opus' }, variable: 'Bob' }, 'Bob'],
      ['ni réglages ni variable', {}, null],
      ['variable vide', { variable: '' }, null],
      ["réglages et variable faits d'espaces", { settings: settingsNaming('  '), variable: ' \t ' }, null],
    ]
    for (const [label, given, expected] of cases) assert.equal(userNameWith(userEnv(given)), expected, label)
  })

  it('passe à la variable, sinon à null, quand le fichier de réglages est un JSON invalide [FIX-104 AC-4]', () => {
    assert.equal(userNameWith(userEnv({ settings: '{ "env": ', variable: 'Bob' })), 'Bob')
    assert.equal(userNameWith(userEnv({ settings: '{ "env": ' })), null)
  })

  it('lit ~/.claude/settings.json quand CLAUDE_CONFIG_DIR est absente [FIX-104 AC-4]', () => {
    const home = temporaryDirectory('atelier-home-')
    mkdirSync(join(home, '.claude'))
    writeFileSync(join(home, '.claude', 'settings.json'), JSON.stringify(settingsNaming('Ana')))
    assert.equal(userNameWith({ CLAUDE_CONFIG_DIR: undefined, HOME: home, USERPROFILE: home, ATELIER_USER: 'Bob' }), 'Ana')
  })
})

describe('atelier set-user', () => {
  // The variables of a run, as userEnv, with a home folder of its own: whatever the command does, the settings
  // of the machine are out of reach.
  function setUserEnv(given) {
    const home = temporaryDirectory('atelier-home-')
    return { ...userEnv(given), HOME: home, USERPROFILE: home }
  }

  const settingsPath = (env) => join(env.CLAUDE_CONFIG_DIR, 'settings.json')
  const readSettings = (path) => JSON.parse(readFileSync(path, 'utf8'))

  function setUserOk(directory, env, name) {
    const result = runCli(directory, ['set-user', name], env)
    assert.equal(result.status, 0, result.output)
    return result
  }

  it("ne change que env.ATELIER_USER dans les réglages de l'utilisateur, et le nom vaut aussitôt [FIX-104 AC-5]", () => {
    const others = { model: 'opus', permissions: { allow: ['Bash(npm test)'] } }
    const cases = [
      ['un autre nom déjà réglé', { ...others, env: { TOKEN: 'abc', ATELIER_USER: 'Bob', DEBUG: '1' } }, { TOKEN: 'abc', DEBUG: '1' }],
      ["d'autres variables, sans nom", { ...others, env: { TOKEN: 'abc' } }, { TOKEN: 'abc' }],
      ['réglages sans env', others, {}],
    ]
    for (const [label, settings, otherVariables] of cases) {
      const directory = makeRepository()
      const before = snapshot(directory)
      const env = setUserEnv({ settings, variable: 'Bob' })
      setUserOk(directory, env, 'Ana')
      assert.deepEqual(readSettings(settingsPath(env)), { ...others, env: { ...otherVariables, ATELIER_USER: 'Ana' } }, label)
      assert.deepEqual(readdirSync(env.HOME), [], `${label} : CLAUDE_CONFIG_DIR respectée`)
      assert.deepEqual(snapshot(directory), before, `${label} : aucun fichier du projet modifié`)
      const { status, output, stdout } = runCli(directory, ['status', '--json'], env)
      assert.equal(status, 0, output)
      assert.equal(JSON.parse(stdout).userName, 'Ana', label)
    }
  })

  it("crée le fichier de réglages quand il manque, même hors d'un projet atelier [FIX-104 AC-5]", () => {
    const env = setUserEnv()
    setUserOk(temporaryDirectory('atelier-elsewhere-'), env, 'Ana Dupont')
    assert.deepEqual(readSettings(settingsPath(env)), settingsNaming('Ana Dupont'))
  })

  it('écrit dans ~/.claude/settings.json quand CLAUDE_CONFIG_DIR est absente [FIX-104 AC-5]', () => {
    const env = { ...setUserEnv(), CLAUDE_CONFIG_DIR: undefined }
    mkdirSync(join(env.HOME, '.claude'))
    setUserOk(makeRepository(), env, 'Ana')
    assert.deepEqual(readSettings(join(env.HOME, '.claude', 'settings.json')), settingsNaming('Ana'))
  })

  it("refuse un nom vide ou plus d'un argument, et garde le nom déjà réglé [FIX-104 AC-6]", () => {
    const directory = makeRepository()
    const env = setUserEnv()
    setUserOk(directory, env, 'Ana')
    const before = readFileSync(settingsPath(env), 'utf8')
    const refusals = { 'sans nom': [], 'nom vide': [''], "nom fait d'espaces": [' \t '], 'deux arguments': ['Bob', 'Dupont'] }
    for (const [label, names] of Object.entries(refusals)) {
      const { status, output } = runCli(directory, ['set-user', ...names], env)
      assert.notEqual(status, 0, `${label} : refus attendu\n${output}`)
      assert.equal(readFileSync(settingsPath(env), 'utf8'), before, `${label} : fichier inchangé`)
    }
  })

  it("refuse un nom qui commence par un tiret, rappelle l'usage et garde le nom déjà réglé [FIX-104 AC-6]", () => {
    const directory = makeRepository()
    const env = setUserEnv()
    setUserOk(directory, env, 'Ana')
    const before = readFileSync(settingsPath(env), 'utf8')
    for (const option of ['--help', '-h', '-Bob']) {
      const { status, output } = runCli(directory, ['set-user', option], env)
      assert.notEqual(status, 0, `${option} : refus attendu\n${output}`)
      assert.match(output, /atelier set-user <nom>/, option)
      assert.equal(readFileSync(settingsPath(env), 'utf8'), before, `${option} : fichier inchangé`)
    }
  })

  it("refuse un fichier de réglages au JSON invalide, qu'elle nomme sans l'écraser ni en afficher le contenu [FIX-104 AC-6]", () => {
    // On this text, the message of JSON.parse quotes the secret.
    const settings = '{ "env": { "TOKEN": abc-secret } }'
    const env = setUserEnv({ settings })
    const { status, output } = runCli(makeRepository(), ['set-user', 'Ana'], env)
    assert.notEqual(status, 0, output)
    assert.match(output, /settings\.json/)
    assert.doesNotMatch(output, /secret/)
    assert.equal(readFileSync(settingsPath(env), 'utf8'), settings)
  })

  it("donne la ligne à ajouter à l'environnement cloud en session cloud, et seulement là [FIX-104 AC-7]", () => {
    const directory = makeRepository()
    const inCloud = setUserOk(directory, { ...setUserEnv(), CLAUDE_CODE_REMOTE: 'true' }, 'Ana')
    assert.match(inCloud.stdout, /^\s*ATELIER_USER=Ana\s*$/m)
    const elsewhere = setUserOk(directory, { ...setUserEnv(), CLAUDE_CODE_REMOTE: undefined }, 'Ana')
    assert.doesNotMatch(elsewhere.output, /ATELIER_USER=/)
  })
})
