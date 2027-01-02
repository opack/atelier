import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierBin, atelierOk, commitFiles, git, makeWorkItemsRepository, workItemDirectoryOf } from './helpers.mjs'
import { DECLARED_BASES, followBranch, namesBranch, PROTECTED_BRANCHES, repositoryWithProtectedBranches } from './helpers-base.mjs'

// The `atelier close-follow-up <ID>/Fn <done|dismissed>` command: the closing text read on the standard
// input, the dated closing line written in the report of origin, without commit; refusals leave every file as is.

const report = (suites) => `# Bilan : essai\n\n## 6. Dette assumée\n- une limite.\n\n## 7. Suites\n${suites}\n\n## 8. Verdict de revue\nok\n`
const done = (id, doneAt, suites, relations = {}) => ({ id, status: 'done', relations: { done_at: doneAt, ...relations }, files: { 'report.md': report(suites) } })
const citing = (id, status, origin) => ({ id, status, relations: { rel_origin: origin } })

const FIX_22_SUITES = [
  '- F1 : relire les messages',
  '  - écartée le 2026-11-21 : déjà fait à la main',
  '- F2 : nettoyer la branche',
  '- F3 : signaler un commentaire non refermé',
  '- F4 : factoriser la lecture des diffs',
  '- F5 : vérifier au prochain bump',
  '- F6 : dernière suite',
].join('\n')

// main: FIX-22 (done; F1 closed by a closing line, F2 cited by the abandoned FEAT-53, F4 closed by the
// done TEC-51, F5 worked on here by FEAT-52), FEAT-54 (signed, with a report), TEC-9 (done, report
// removed later when needed); FEAT-60 works on FIX-22/F3 on its branch; `chore/tri` is checked out.
function repository({ checkout = 'chore/tri' } = {}) {
  return makeWorkItemsRepository({
    main: [
      done('FIX-22', '2026-11-20', FIX_22_SUITES),
      done('TEC-51', '2026-11-25', 'Aucune.', { rel_origin: 'FIX-22/F4' }),
      done('TEC-9', '2026-11-20', '- F1 : corriger next-id'),
      citing('FEAT-52', 'signed', 'FIX-22/F5'),
      citing('FEAT-53', 'abandoned', 'FIX-22/F2'),
      { id: 'FEAT-54', status: 'signed', files: { 'report.md': report('- F1 : pas encore close') } },
    ],
    branches: { 'feat/FEAT-60-x': [citing('FEAT-60', 'signed', 'FIX-22/F3')], 'chore/tri': [] },
    checkout,
  })
}

const reportPath = (directory, id = 'FIX-22') => join(workItemDirectoryOf(directory, id), 'report.md')
const reportOf = (directory, id) => readFileSync(reportPath(directory, id), 'utf8')
const workingTree = (directory) => git(directory, 'status', '--porcelain', '--untracked-files=all')
const today = () => new Date().toISOString().slice(0, 10)

// Runs the command with `input` on its standard input.
function closeRun(directory, cliArguments, input) {
  const result = spawnSync(process.execPath, [atelierBin, 'close-follow-up', ...cliArguments], {
    cwd: directory,
    encoding: 'utf8',
    input,
    env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
  })
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

// The report expected: `before` with `inserted` added right after the line that ends with `after`.
const insertedAfter = (before, after, inserted) => {
  const at = before.indexOf(after) + after.length
  assert.ok(at >= after.length, `ligne « ${after} » absente`)
  return before.slice(0, at) + inserted + before.slice(at)
}

// Runs the command and asserts a refusal: exit 1, every pattern in the output, no file touched.
function assertRefused(directory, cliArguments, input, patterns, label = `${cliArguments.join(' ')} ${JSON.stringify(input)}`) {
  const reportBefore = reportOf(directory, 'FIX-22')
  const treeBefore = workingTree(directory)
  const result = closeRun(directory, cliArguments, input)
  assert.equal(result.status, 1, `${label}\n${result.output}`)
  patterns.forEach((pattern) => assert.match(result.output, pattern, label))
  assert.doesNotMatch(result.output, /^\s+at /m, `${label} : plantage au lieu d’un refus\n${result.output}`)
  assert.equal(reportOf(directory, 'FIX-22'), reportBefore, label)
  assert.equal(workingTree(directory), treeBefore, label)
}

const lines = (output) => output.split(/\r?\n/).map((line) => line.trim())

describe('atelier close-follow-up : fermeture', () => {
  it('écarte la suite avec la raison lue sur l’entrée standard, telle quelle, affiche la référence normalisée et le chemin relatif, et la suite n’est plus listée [FEAT-67 AC-1]', () => {
    const directory = repository()
    const before = reportOf(directory, 'FIX-22')
    const reason = "plus d'actualité : `rm -rf $HOME` et $(date), 'cité' \\b"
    const result = closeRun(directory, ['fix-22/F2', 'dismissed'], `${reason}\n`)
    assert.equal(result.status, 0, result.output)
    const written = `  - écartée le ${today()} : ${reason}\n`
    assert.equal(reportOf(directory, 'FIX-22'), insertedAfter(before, '- F2 : nettoyer la branche\n', written))
    const output = lines(result.output)
    assert.ok(output.includes('FIX-22/F2'), result.output)
    assert.ok(output.includes('docs/work-items/FIX-22-x/report.md'), result.output)
    assert.ok(output.some((line) => line.includes(`écartée le ${today()} : ${reason}`)), result.output)
    const listed = JSON.parse(atelierOk(directory, 'follow-ups', '--json')).map(({ id }) => id)
    assert.ok(!listed.includes('FIX-22/F2'), listed.join(', '))
    assert.ok(listed.includes('FIX-22/F6'), listed.join(', '))
  })

  it('« done » écrit « faite le <date du jour> : <texte> » [FEAT-67 AC-2]', () => {
    const directory = repository()
    const before = reportOf(directory, 'FIX-22')
    const result = closeRun(directory, ['FIX-22/F6', 'done'], 'fait par la CI du site')
    assert.equal(result.status, 0, result.output)
    assert.equal(reportOf(directory, 'FIX-22'), insertedAfter(before, '- F6 : dernière suite\n', `  - faite le ${today()} : fait par la CI du site\n`))
  })
})

describe('atelier close-follow-up : suite déjà fermée ou en cours', () => {
  it('refuse une suite déjà fermée par une ligne de fermeture, en donnant son genre et sa date [FEAT-67 AC-5]', () => {
    assertRefused(repository(), ['FIX-22/F1', 'done'], 'refait', [/FIX-22\/F1/, /écartée/i, /2026-11-21/])
  })

  it('refuse une suite fermée par un chantier done qui la cite, en le nommant avec son done_at [FEAT-67 AC-5]', () => {
    assertRefused(repository(), ['FIX-22/F4', 'dismissed'], 'inutile', [/FIX-22\/F4/, /TEC-51/, /2026-11-25/])
  })

  it('refuse une suite en cours, en nommant les chantiers qui la citent et leurs branches [FEAT-67 AC-5]', () => {
    const directory = repository()
    assertRefused(directory, ['FIX-22/F3', 'dismissed'], 'inutile', [/FIX-22\/F3/, /FEAT-60/, /feat\/FEAT-60-x/])
    assertRefused(directory, ['FIX-22/F5', 'dismissed'], 'inutile', [/FIX-22\/F5/, /FEAT-52/])
  })
})

describe('atelier close-follow-up : suite reprise par un chantier qui n’existe que sur sa branche', () => {
  const citedOnItsBranch = (status) => makeWorkItemsRepository({
    main: [done('FIX-22', '2026-11-20', '- F1 : relire les messages')],
    branches: { 'feat/FEAT-9-x': [citing('FEAT-9', status, 'FIX-22/F1')], 'chore/tri': [] },
    checkout: 'chore/tri',
  })

  it('ferme une suite que seul un chantier abandonné reprenait [FEAT-151 AC-15]', () => {
    const directory = citedOnItsBranch('abandoned')
    const before = reportOf(directory, 'FIX-22')
    const result = closeRun(directory, ['FIX-22/F1', 'dismissed'], 'plus utile')

    assert.equal(result.status, 0, result.output)
    assert.equal(reportOf(directory, 'FIX-22'), insertedAfter(before, '- F1 : relire les messages\n', `  - écartée le ${today()} : plus utile\n`))
  })

  it('refuse une suite reprise par un brouillon, en donnant cet état et sa branche [FEAT-151 AC-15]', () => {
    assertRefused(citedOnItsBranch('draft'), ['FIX-22/F1', 'dismissed'], 'inutile', [/FIX-22\/F1 est reprise par FEAT-9 \(brouillon\), sur feat\/FEAT-9-x/])
  })
})

describe('atelier close-follow-up : refus', () => {
  it('refuse une référence mal formée ou inconnue [FEAT-67 AC-6]', () => {
    const directory = repository()
    assertRefused(directory, ['FIX-22', 'dismissed'], 'inutile', [/FIX-22/])
    assertRefused(directory, ['FIX-22/F0', 'dismissed'], 'inutile', [/F0/])
    assertRefused(directory, ['FEAT-99/F1', 'dismissed'], 'inutile', [/FEAT-99/])
  })

  it('refuse un chantier qui n’est pas done dans l’arbre courant, un bilan absent, une suite qui n’existe pas [FEAT-67 AC-6]', () => {
    const directory = repository()
    assertRefused(directory, ['FEAT-54/F1', 'dismissed'], 'inutile', [/FEAT-54/])
    assertRefused(directory, ['FEAT-60/F1', 'dismissed'], 'inutile', [/FEAT-60/])
    assertRefused(directory, ['FIX-22/F9', 'dismissed'], 'inutile', [/F9/])
    commitFiles(directory, { 'docs/work-items/TEC-9-x/report.md': null }, 'chore: sans bilan')
    assertRefused(directory, ['TEC-9/F1', 'dismissed'], 'inutile', [/TEC-9/, /bilan|report\.md/i])
  })

  it('refuse un bilan qui a des modifications non commitées, sans y toucher [FEAT-67 AC-6]', () => {
    const directory = repository()
    writeFileSync(reportPath(directory), `${reportOf(directory, 'FIX-22')}\nnote locale\n`)
    assertRefused(directory, ['FIX-22/F2', 'dismissed'], 'inutile', [/bilan|report\.md/i, /commit/i])
  })

  it('refuse un genre autre que done ou dismissed [FEAT-67 AC-6]', () => {
    const directory = repository()
    for (const kind of ['closed', 'faite', 'DONE ']) {
      assertRefused(directory, ['FIX-22/F2', kind], 'inutile', [/done/, /dismissed/])
    }
    assertRefused(directory, ['FIX-22/F2'], 'inutile', [/done/, /dismissed/])
  })

  it('refuse un texte vide ou sur plusieurs lignes [FEAT-67 AC-6]', () => {
    const directory = repository()
    for (const text of ['', '   \n', '\n\n']) {
      assertRefused(directory, ['FIX-22/F2', 'dismissed'], text, [/texte/i])
    }
    for (const text of ['un\ndeux', 'un\r\ndeux', 'un\rdeux', 'un\u2028deux', 'un\u2029deux', 'un\n\ndeux\n']) {
      assertRefused(directory, ['FIX-22/F2', 'dismissed'], text, [/ligne/i])
    }
  })

  it('sur la branche par défaut, ne ferme rien et propose de créer une branche [FEAT-67 AC-6]', () => {
    assertRefused(repository({ checkout: 'main' }), ['FIX-22/F2', 'dismissed'], 'inutile', [/main/, /branche/i])
  })

  it('sur une base déclarée, ou sur une branche locale qui suit une branche protégée, ne ferme rien et la nomme [FEAT-152 AC-17]', () => {
    const directory = repositoryWithProtectedBranches({ workItems: [done('FIX-22', '2026-11-20', FIX_22_SUITES)] })
    const refusedOn = (branch, tracked, patterns) => {
      followBranch(directory, tracked, branch)
      assertRefused(directory, ['FIX-22/F2', 'dismissed'], 'inutile', [namesBranch(tracked), ...patterns], `${branch} suit ${tracked}`)
    }

    for (const base of DECLARED_BASES) {
      refusedOn(base, base, [])
    }
    for (const tracked of PROTECTED_BRANCHES) {
      refusedOn('local-work', tracked, [/git branch --unset-upstream/])
    }
  })

  it('sans branche courante (HEAD détachée), ne ferme rien et propose de créer une branche [FEAT-67 AC-6]', () => {
    const directory = repository()
    git(directory, 'switch', '-q', '--detach')
    assertRefused(directory, ['FIX-22/F2', 'dismissed'], 'inutile', [/FIX-22\/F2/, /branche/i])
  })

  it('refuse un texte passé en argument, sans lire l’entrée standard [FEAT-67 AC-6]', () => {
    assertRefused(repository(), ['FIX-22/F2', 'dismissed', 'plus utile'], 'inutile', [/entrée standard/i, /argument/i])
  })
})
