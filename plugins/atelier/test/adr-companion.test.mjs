import assert from 'node:assert/strict'
import { existsSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs'
import { readFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { describe, it } from 'node:test'
import { commit, commitFiles, git, pointTo, setHeader, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { adrText } from './helpers-adr.mjs'
import { GIT_ENV, atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, hookIn, inClient, writeRegistry } from './helpers-companion.mjs'

// ADRs in a companion (FEAT-53, slice 10): the ADR commands, the write guard, the end of turn, the
// close check and the rendered process section work on the companion, never on the client's code,
// even when the client has its own `docs/adr/`.

const KEY = 'github.com/client/app'
const companionAdr = (number, slug = 'regle') => `docs/adr/${number}-${slug}.md`

// A client repository with decoys and its own ADRs (`docs/adr/0009-client.md` committed, `0010` on a
// branch, both well-formed), on `feature/login` pointing at FEAT-1; its companion holds FEAT-1 (signed, TDD `tdd`), the
// accepted ADRs 0001 and 0002 on main and an ADR 0003 on the branch `autre`.
function companionWithAdrs({ tdd = 'yes' } = {}) {
  const configDir = configDirectory()
  const companion = companionRepository([])
  writeWorkItem(companion, { id: 'FEAT-1', tdd })
  git(companion, 'add', '.')
  commit(companion, 'docs(work-items): [FEAT-1] spec')
  commitFiles(companion, { [companionAdr('0001', 'un')]: adrText('0001'), [companionAdr('0002', 'deux')]: adrText('0002') }, 'docs: adr')
  git(companion, 'switch', '-q', '-c', 'autre')
  commitFiles(companion, { [companionAdr('0003', 'trois')]: adrText('0003') }, 'docs: adr de branche')
  git(companion, 'switch', '-q', 'main')
  const project = clientWithDecoys()
  commitFiles(project, { 'docs/adr/0009-client.md': adrText('0009', { title: 'Règle du client' }) }, 'docs: adr du client')
  git(project, 'branch', 'client-adr')
  git(project, 'switch', '-q', 'client-adr')
  commitFiles(project, { 'docs/adr/0010-client.md': adrText('0010', { title: 'Autre règle du client' }) }, 'docs: adr du client')
  git(project, 'switch', '-q', '-c', 'feature/login', 'main')
  writeRegistry(configDir, { [KEY]: companion })
  pointTo(project, 'FEAT-1')
  return { configDir, companion, project }
}

const proposedFolderOf = (companion) => join(workItemDirectoryOf(companion, 'FEAT-1'), 'adr')

// Writes `text` as the proposed ADR `name` of FEAT-1 in the companion, uncommitted (its review is recorded
// in the spec header, committed).
function propose(companion, name, text) {
  setHeader(companion, 'FEAT-1', { adrs_reviewed: name.slice(0, 4) }) // reviewed, as record-review does
  mkdirSync(proposedFolderOf(companion), { recursive: true })
  writeFileSync(join(proposedFolderOf(companion), name), text)
}

const statusOfTree = (directory) => git(directory, 'status', '--porcelain', '--untracked-files=all')
const inside = (path, root) => realpathSync(path).startsWith(`${realpathSync(root)}${sep}`)
const filesOfHead = (directory) => git(directory, 'show', '--name-only', '--no-renames', '--format=', 'HEAD').trim().split('\n').filter(Boolean).sort()

function run(setup, ...cliArguments) {
  return atelierWithEnv(setup.project, { CLAUDE_CONFIG_DIR: setup.configDir, ...GIT_ENV }, ...cliArguments)
}

describe('atelier adr in a companion', () => {
  it("adr new numérote d'après le compagnon et ses branches, crée l'ADR dans le compagnon et rien chez le client [FEAT-53 AC-19]", () => {
    const setup = companionWithAdrs()
    const before = statusOfTree(setup.project)
    const result = run(setup, 'adr', 'new', 'regle-compagnon', 'Une règle du compagnon')
    assert.equal(result.status, 0, result.output)
    const created = resolve(setup.project, result.stdout.trim())
    assert.ok(existsSync(created), `${created} absent :\n${result.output}`)
    assert.ok(inside(created, setup.companion), `${created} hors du compagnon`)
    assert.ok(existsSync(join(proposedFolderOf(setup.companion), '0004-regle-compagnon.md')), result.output)
    assert.equal(statusOfTree(setup.project), before, 'rien d’écrit chez le client')
  })

  it('adr list rend les ADR en vigueur du compagnon, jamais ceux du client [FEAT-53 AC-19]', () => {
    const setup = companionWithAdrs()
    const result = run(setup, 'adr', 'list', '--json')
    assert.equal(result.status, 0, result.output)
    assert.deepEqual(JSON.parse(result.stdout).map((entry) => entry.number), ['0001', '0002'])
    assert.ok(!result.stdout.includes('client'), result.stdout)
  })

  it("adr accept déplace l'ADR dans le dossier des ADR du compagnon, y trace l'acceptation, et ses chemins se commitent par commit-docs [FEAT-53 AC-19, AC-20]", () => {
    const setup = companionWithAdrs()
    propose(setup.companion, '0004-nouvelle.md', adrText('0004'))
    const before = statusOfTree(setup.project)
    const accepted = run(setup, 'adr', 'accept', '0004')
    assert.equal(accepted.status, 0, accepted.output)
    const paths = JSON.parse(accepted.stdout)
    assert.ok(existsSync(join(setup.companion, companionAdr('0004', 'nouvelle'))), accepted.output)
    assert.equal(existsSync(join(proposedFolderOf(setup.companion), '0004-nouvelle.md')), false)
    assert.equal(existsSync(join(setup.project, companionAdr('0004', 'nouvelle'))), false, 'rien dans le dossier des ADR du client')
    assert.equal(statusOfTree(setup.project), before, 'rien d’écrit chez le client')
    const committed = run(setup, 'commit-docs', 'FEAT-1', 'accept ADR 0004', ...paths)
    assert.equal(committed.status, 0, committed.output)
    assert.equal(statusOfTree(setup.companion), '', 'le compagnon est propre après le commit des chemins rendus')
    const files = filesOfHead(setup.companion)
    assert.ok(files.includes(companionAdr('0004', 'nouvelle')), files.join(', '))
    assert.ok(files.includes('docs/work-items/FEAT-1-x/decisions.md'), files.join(', '))
  })

  it("adr reject range l'ADR dans adr/rejected/ du compagnon, et ses chemins se commitent par commit-docs [FEAT-53 AC-19, AC-20]", () => {
    const setup = companionWithAdrs()
    propose(setup.companion, '0004-refusee.md', adrText('0004'))
    const before = statusOfTree(setup.project)
    const rejected = run(setup, 'adr', 'reject', '0004')
    assert.equal(rejected.status, 0, rejected.output)
    assert.ok(existsSync(join(proposedFolderOf(setup.companion), 'rejected', '0004-refusee.md')), rejected.output)
    assert.equal(statusOfTree(setup.project), before, 'rien d’écrit chez le client')
    const committed = run(setup, 'commit-docs', 'FEAT-1', 'reject ADR 0004', ...JSON.parse(rejected.stdout))
    assert.equal(committed.status, 0, committed.output)
    assert.equal(statusOfTree(setup.companion), '', 'le compagnon est propre après le commit des chemins rendus')
  })
})

describe('write guard and end of turn on ADRs in a companion', () => {
  function guard(setup, filePath) {
    const result = hookIn(setup.project, setup.configDir, 'hook-guard', { cwd: setup.project, tool_name: 'Write', tool_input: { file_path: filePath, content: 'x' } })
    assert.equal(result.status, 0, result.stderr)
    const output = result.stdout.trim() === '' ? null : JSON.parse(result.stdout).hookSpecificOutput
    return { allowed: output?.permissionDecision !== 'deny', reason: output?.permissionDecisionReason ?? '' }
  }

  it("la garde laisse le docs/adr/ du client aux règles du code et protège les ADR acceptés du compagnon [FEAT-53 AC-19]", () => {
    const setup = companionWithAdrs({ tdd: 'no' })
    const client = guard(setup, join(setup.project, 'docs/adr/0009-client.md'))
    assert.equal(client.allowed, true, client.reason)
    const companion = guard(setup, join(setup.companion, companionAdr('0001', 'un')))
    assert.equal(companion.allowed, false)
    assert.match(companion.reason, /\/atelier:adr/)
  })

  it("la fin de tour ne signale pas un ADR du client modifié, mais signale un ADR accepté du compagnon modifié [FEAT-53 AC-19]", () => {
    const setup = companionWithAdrs({ tdd: 'no' })
    writeFileSync(join(setup.project, 'docs/adr/0009-client.md'), `${adrText('0009', { title: 'Règle du client' })}\nRetouche.\n`)
    const client = hookIn(setup.project, setup.configDir, 'hook-gate', { cwd: setup.project })
    assert.doesNotMatch(`${client.stdout}${client.stderr}`, /\/atelier:adr/)
    git(setup.project, 'checkout', '--', 'docs/adr/0009-client.md')
    writeFileSync(join(setup.companion, companionAdr('0001', 'un')), `${adrText('0001')}\nRetouche.\n`)
    const companion = hookIn(setup.project, setup.configDir, 'hook-gate', { cwd: setup.project })
    const output = `${companion.stdout}${companion.stderr}`
    assert.equal(companion.status, 2, output)
    assert.ok(output.includes('0001-un.md'), output)
    assert.match(output, /\/atelier:adr/)
  })
})

describe('close check and process section on ADRs in a companion', () => {
  it("close-check refuse un ADR encore proposé dans le compagnon et accepte une ligne de portée vers un ADR accepté du compagnon [FEAT-53 AC-19]", () => {
    const setup = companionWithAdrs()
    commitFiles(setup.companion, { 'docs/work-items/FEAT-1-x/decisions.md': '# Décisions : FEAT-1\n\n## 2026-12-01 : la règle du compagnon\n- Portée : projet, ADR 0001\n' }, 'docs: decisions')
    propose(setup.companion, '0004-proposee.md', adrText('0004'))
    git(setup.companion, 'add', '-A')
    commit(setup.companion, 'docs: adr proposé')
    const result = run(setup, 'close-check')
    assert.notEqual(result.status, 0, result.output)
    assert.ok(result.output.includes('0004-proposee.md'), result.output)
    assert.ok(!result.output.includes('la règle du compagnon'), result.output)
  })

  it('la section Process rendue en compagnon cite le dossier des ADR du compagnon [FEAT-53 AC-19]', () => {
    const setup = companionWithAdrs()
    const result = inClient(setup.project, setup.configDir, 'template', 'process')
    assert.equal(result.status, 0, result.output)
    assert.ok(result.stdout.includes(`${join(setup.companion, 'docs/adr')}/`), result.stdout)
    assert.ok(!result.stdout.includes('`docs/adr/`'), result.stdout)
  })
})

describe('ADRs in a companion: end-of-turn notices, listed paths, acceptance author, replacement', () => {
  const gateOutput = (setup) => {
    const result = hookIn(setup.project, setup.configDir, 'hook-gate', { cwd: setup.project })
    return { status: result.status, output: `${result.stdout}${result.stderr}` }
  }

  it("la fin de tour signale une fois chaque nouvel état des ADR du compagnon, code du client inchangé [FEAT-53 AC-19]", () => {
    const setup = companionWithAdrs({ tdd: 'no' })
    writeFileSync(join(setup.companion, companionAdr('0001', 'un')), `${adrText('0001')}\nRetouche.\n`)
    const first = gateOutput(setup)
    assert.equal(first.status, 2, first.output)
    assert.ok(first.output.includes('0001-un.md'), first.output)
    const again = gateOutput(setup)
    assert.doesNotMatch(again.output, /\/atelier:adr/, 'signalé une seule fois pour un même état')
    writeFileSync(join(setup.companion, companionAdr('0002', 'deux')), `${adrText('0002')}\nRetouche.\n`)
    const second = gateOutput(setup)
    assert.equal(second.status, 2, second.output)
    assert.ok(second.output.includes('0002-deux.md'), second.output)
  })

  it('adr list rend en compagnon des chemins qui désignent les fichiers du compagnon depuis le projet, en texte et en JSON [FEAT-53 AC-19]', () => {
    const setup = companionWithAdrs()
    const json = run(setup, 'adr', 'list', '--json')
    assert.equal(json.status, 0, json.output)
    for (const entry of JSON.parse(json.stdout)) {
      const path = resolve(setup.project, entry.path)
      assert.ok(existsSync(path) && inside(path, setup.companion), `${entry.path} ne désigne pas un fichier du compagnon`)
    }
    const text = run(setup, 'adr', 'list')
    assert.equal(text.status, 0, text.output)
    assert.ok(text.stdout.includes(join(setup.companion, companionAdr('0001', 'un'))), text.stdout)
  })

  it("adr list nomme en compagnon, dans ses avertissements d'en-tête illisible et de langue non reconnue, le fichier du compagnon par le chemin que la liste affiche [FEAT-62 AC-11]", () => {
    const setup = companionWithAdrs()
    const unreadable = companionAdr('0004', 'illisible')
    const foreign = companionAdr('0005', 'fremd')
    const foreignTitles = { Contexte: null, Décision: null, 'Alternatives rejetées': null, Conséquences: null, Kontext: 'Text.', Entscheidung: 'Text.' }
    commitFiles(setup.companion, { [unreadable]: 'Titre sans numéro\n\n## Contexte\nTexte.\n', [foreign]: adrText('0005', { body: foreignTitles }) }, 'docs: adr')
    const result = run(setup, 'adr', 'list')
    assert.equal(result.status, 0, result.output)
    assert.ok(result.stdout.includes(join(setup.companion, foreign)), result.stdout)
    const warnings = result.stderr.split(/\r?\n/).filter(Boolean)
    for (const [path, subject] of [[unreadable, /en-tête/], [foreign, /langue/]]) {
      const warning = warnings.find((line) => line.includes(path.split('/').at(-1)))
      assert.match(warning ?? '', subject, result.stderr)
      assert.ok(warning.includes(join(setup.companion, path)), `${join(setup.companion, path)} attendu dans : ${warning}`)
    }
  })

  it("trace l'acceptation et le rejet au nom réglé, quel que soit le user.name des deux dépôts [FIX-104 AC-2]", () => {
    const setup = companionWithAdrs()
    writeFileSync(join(setup.configDir, 'settings.json'), JSON.stringify({ env: { ATELIER_USER: 'Ana' } }))
    git(setup.project, 'config', 'user.name', 'Claude')
    git(setup.companion, 'config', 'user.name', 'Autre Nom')
    propose(setup.companion, '0004-nouvelle.md', adrText('0004'))
    const accepted = inClient(setup.project, setup.configDir, 'adr', 'accept', '0004')
    assert.equal(accepted.status, 0, accepted.output)
    propose(setup.companion, '0005-refusee.md', adrText('0005'))
    const rejected = inClient(setup.project, setup.configDir, 'adr', 'reject', '0005')
    assert.equal(rejected.status, 0, rejected.output)
    const decisions = readFileSync(join(workItemDirectoryOf(setup.companion, 'FEAT-1'), 'decisions.md'), 'utf8')
    assert.match(decisions, /ADR 0004 acceptée par Ana$/m)
    assert.match(decisions, /ADR 0005 rejetée par Ana$/m)
  })

  it("accepte en compagnon un ADR proposé déjà commité qui en remplace un, et commit-docs emporte suppression, déplacements et remplacement [FEAT-53 AC-19, AC-20]", () => {
    const setup = companionWithAdrs()
    propose(setup.companion, '0004-nouvelle.md', adrText('0004', { fields: ['- Date :', "- Chantiers d'origine : FEAT-1", '- Remplace : 0001'] }))
    git(setup.companion, 'add', '-A')
    commit(setup.companion, 'docs: adr proposé')
    const accepted = run(setup, 'adr', 'accept', '0004')
    assert.equal(accepted.status, 0, accepted.output)
    assert.match(readFileSync(join(setup.companion, 'docs/adr/superseded/0001-un.md'), 'utf8'), /^- Remplacée par : 0004[ \t]*$/m)
    const committed = run(setup, 'commit-docs', 'FEAT-1', 'accept ADR 0004', ...JSON.parse(accepted.stdout))
    assert.equal(committed.status, 0, committed.output)
    assert.equal(statusOfTree(setup.companion), '', 'le compagnon est propre après le commit des chemins rendus')
    const files = git(setup.companion, 'show', '--name-status', '--no-renames', '--format=', 'HEAD').split('\n').filter(Boolean).sort()
    assert.deepEqual(files, [
      `A\t${companionAdr('0004', 'nouvelle')}`, 'A\tdocs/adr/superseded/0001-un.md', 'A\tdocs/work-items/FEAT-1-x/decisions.md',
      `D\t${companionAdr('0001', 'un')}`, 'D\tdocs/work-items/FEAT-1-x/adr/0004-nouvelle.md',
    ].sort())
  })
})

describe('close check reading decisions.md of a companion', () => {
  it("close-check refuse une ligne de portée vers un ADR qui n'existe que dans le docs/adr/ du client, et cite le titre de l'entrée [FEAT-53 AC-19]", () => {
    const setup = companionWithAdrs()
    commitFiles(setup.companion, { 'docs/work-items/FEAT-1-x/decisions.md': '# Décisions : FEAT-1\n\n## 2026-12-01 : la règle du client\n- Portée : projet, ADR 0009\n' }, 'docs: decisions')
    const result = run(setup, 'close-check')
    assert.notEqual(result.status, 0, result.output)
    assert.ok(result.output.includes('la règle du client'), result.output)
  })
})
