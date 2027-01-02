import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { WORD_LIMITS, countWords } from '../lib/document-length.mjs'
import { git, headOf, makeWorkItemsRepository, pointTo, setHeader, temporaryDirectory, workItemDirectoryOf } from './helpers.mjs'
import { GIT_ENV, atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, writeRegistry } from './helpers-companion.mjs'

// `atelier commit-docs` warns on the standard error, without ever failing, about each named document of the
// work item longer than its word limit. The limits are read from WORD_LIMITS, never written here.

const DOCUMENTS = ['spec.md', 'plan.md', 'decisions.md', 'review.md', 'report.md']

const pathOf = (directory, id, name) => join(workItemDirectoryOf(directory, id), name)

// `count` words, ten per line.
function wordsOf(count) {
  return Array.from({ length: count }, (_, index) => `mot${index % 10 === 9 ? '\n' : ' '}`).join('')
}

// Writes `name` with a body of exactly `count` words, followed by `rest`; the header of a spec is kept.
function writeWords(directory, id, name, count, rest = '') {
  const path = pathOf(directory, id, name)
  const header = existsSync(path) ? (/^---\n[\s\S]*?\n---\n/.exec(readFileSync(path, 'utf8'))?.[0] ?? '') : ''
  writeFileSync(path, `${header}\n${wordsOf(count)}\n${rest}`)
}

function writeTooLong(directory, id, ...names) {
  for (const name of names) writeWords(directory, id, name, WORD_LIMITS[name] + 1)
}

function commitDocs(directory, id, paths, configDir = configDirectory()) {
  return atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDir, ...GIT_ENV }, 'commit-docs', id, 'documents', ...paths)
}

// Commits the documents `names` of `id`; the command must succeed and make one commit.
function commitNamed(directory, id, names) {
  const head = headOf(directory)
  const run = commitDocs(directory, id, names.map((name) => pathOf(directory, id, name)))
  assert.equal(run.status, 0, run.output)
  assert.equal(git(directory, 'rev-parse', 'HEAD^').trim(), head, 'un commit fait')
  return run
}

// The lines of the standard error that warn about a length.
function lengthWarnings(run) {
  return run.stderr.split(/\r?\n/).filter((line) => /^Avertissement\b.*\bseuil\b/.test(line))
}

// The file names given by those lines, sorted, one per warning.
function warnedNames(run) {
  return lengthWarnings(run).map((line) => /[\w-]+\.md/.exec(line)?.[0] ?? line).sort()
}

const project = (...specs) => makeWorkItemsRepository({ main: specs })

describe('compte des mots d’un document', () => {
  it('ne compte pas la ponctuation isolée, et donne 0 à un document qui n’a qu’elle [FIX-163 AC-1]', () => {
    assert.equal(countWords('| a | b |\n|---|---|\n- mot : « oui »'), 4)
    assert.equal(countWords('## Titre ;\n\n- mot : oui'), 3)
    assert.equal(countWords('| | |\n|---|---|\n## - : ; « »\n'), 0)
    assert.equal(countWords('— → = + * … ✅'), 0)
  })

  it('compte une lettre accentuée ou non latine et un nombre seuls [FIX-163 AC-1]', () => {
    assert.equal(countWords('- é : ß ; 日 | 2027 |'), 4)
  })

  it('compte pour un seul mot un élément dont la ponctuation n’est pas isolée [FIX-163 AC-1]', () => {
    assert.equal(countWords("- l'arrondi : docs/adr/0070.md ; a|b"), 3)
  })
})

describe('commit-docs et la longueur des documents', () => {
  it('commite chaque document trop long et donne sur la sortie d’erreur sa longueur, son seuil et la conduite à tenir [FEAT-145 AC-1]', () => {
    const directory = project({ id: 'FEAT-1' })
    writeTooLong(directory, 'FEAT-1', ...DOCUMENTS)
    const run = commitNamed(directory, 'FEAT-1', DOCUMENTS)
    assert.deepEqual(warnedNames(run), [...DOCUMENTS].sort(), run.output)
    for (const name of DOCUMENTS) {
      const line = lengthWarnings(run).find((candidate) => candidate.includes(name))
      assert.match(line, new RegExp(`\\b${WORD_LIMITS[name] + 1} mots\\b`), name)
      assert.match(line, new RegExp(`\\bseuil de ${WORD_LIMITS[name]}\\b`), name)
    }
    assert.match(run.stderr, /ne retirer que[^\n]*recopi/, 'seules les recopies se retirent')
    for (const kept of ['décision', 'point de relecture', 'preuve', 'amendement']) {
      assert.match(run.stderr, new RegExp(`jamais[^\\n]*${kept}`), `ne se retire pas : ${kept}`)
    }
    assert.match(run.stderr, /justifi[^\n]*bilan/, 'où justifier un dépassement')
    assert.match(run.stderr, /spec signée ne se (?:raccourcit|coupe) pas[^\n]*justifi/, 'une spec signée se justifie, ne se coupe pas')
  })

  it('commite sans échouer un document trop long quand la spec est supprimée [FEAT-145 AC-1]', () => {
    const directory = project({ id: 'FEAT-1' })
    rmSync(pathOf(directory, 'FEAT-1', 'spec.md'))
    writeTooLong(directory, 'FEAT-1', 'report.md')
    const run = commitNamed(directory, 'FEAT-1', ['spec.md', 'report.md'])
    assert.ok(!warnedNames(run).includes('spec.md'), run.output)
  })

  it('n’avertit pas au seuil exact, sans compter les mots de l’en-tête ni des commentaires, et avertit au mot suivant [FEAT-145 AC-2]', () => {
    const directory = project({ id: 'FEAT-1', relations: { title: wordsOf(50).replaceAll('\n', ' ').trim() } })
    const comments = `<!-- ${wordsOf(5)} -->\n\n<!--\n${wordsOf(200)}\n-->\n`
    for (const name of DOCUMENTS) writeWords(directory, 'FEAT-1', name, WORD_LIMITS[name], comments)
    assert.equal(commitNamed(directory, 'FEAT-1', DOCUMENTS).stderr, '')

    for (const name of DOCUMENTS) writeWords(directory, 'FEAT-1', name, WORD_LIMITS[name], `${comments}mot\n`)
    assert.deepEqual(warnedNames(commitNamed(directory, 'FEAT-1', DOCUMENTS)), [...DOCUMENTS].sort())
  })

  it('n’avertit pas au seuil exact malgré la ponctuation isolée, et donne au mot suivant la longueur sans elle [FIX-163 AC-2]', () => {
    const directory = project({ id: 'FEAT-1' })
    const punctuation = '| | |\n|---|---|\n- : ; « »\n'
    for (const name of DOCUMENTS) {
      writeWords(directory, 'FEAT-1', name, WORD_LIMITS[name], punctuation)
    }
    assert.equal(commitNamed(directory, 'FEAT-1', DOCUMENTS).stderr, '')

    for (const name of DOCUMENTS) {
      writeWords(directory, 'FEAT-1', name, WORD_LIMITS[name] + 1, punctuation)
    }
    const run = commitNamed(directory, 'FEAT-1', DOCUMENTS)
    assert.deepEqual(warnedNames(run), [...DOCUMENTS].sort(), run.output)
    for (const name of DOCUMENTS) {
      const line = lengthWarnings(run).find((candidate) => candidate.includes(name))
      assert.match(line, new RegExp(`\\b${WORD_LIMITS[name] + 1} mots\\b`), name)
    }
  })

  it('signale une fois chaque document nommé trop long, même inchangé, jamais un document non nommé [FEAT-145 AC-3]', () => {
    const directory = project({ id: 'FEAT-1' })
    writeTooLong(directory, 'FEAT-1', 'report.md')
    commitNamed(directory, 'FEAT-1', ['report.md'])
    writeTooLong(directory, 'FEAT-1', 'plan.md', 'decisions.md')
    writeWords(directory, 'FEAT-1', 'review.md', WORD_LIMITS['review.md'])
    const run = commitNamed(directory, 'FEAT-1', ['plan.md', 'review.md', 'report.md'])
    assert.deepEqual(warnedNames(run), ['plan.md', 'report.md'], run.output)
  })

  it('ne signale ni un document supprimé, ni un ADR du chantier ou du projet [FEAT-145 AC-3]', () => {
    const directory = project({ id: 'FEAT-1', files: { 'review.md': wordsOf(WORD_LIMITS['review.md'] + 1) } })
    rmSync(pathOf(directory, 'FEAT-1', 'review.md'))
    writeTooLong(directory, 'FEAT-1', 'decisions.md')
    const longest = Math.max(...Object.values(WORD_LIMITS))
    const adrs = [pathOf(directory, 'FEAT-1', join('adr', '0002-propose.md')), join(directory, 'docs', 'adr', '0001-accepte.md')]
    for (const adr of adrs) {
      mkdirSync(join(adr, '..'), { recursive: true })
      writeFileSync(adr, wordsOf(longest + 1))
    }
    const run = commitDocs(directory, 'FEAT-1', [...['review.md', 'decisions.md'].map((name) => pathOf(directory, 'FEAT-1', name)), ...adrs])
    assert.equal(run.status, 0, run.output)
    assert.equal(git(directory, 'status', '--porcelain').trim(), '', 'tout est commité')
    assert.deepEqual(warnedNames(run), ['decisions.md'], run.output)
  })

  it('ne signale jamais le plan d’un EPIC, commité avec l’EPIC ou avec un de ses enfants [FEAT-145 AC-3]', () => {
    const directory = project({ id: 'EPIC-5' }, { id: 'FEAT-1', relations: { rel_parent: 'EPIC-5' } })
    writeTooLong(directory, 'EPIC-5', 'plan.md', 'decisions.md')
    assert.deepEqual(warnedNames(commitNamed(directory, 'EPIC-5', ['plan.md', 'decisions.md'])), ['decisions.md'])

    writeWords(directory, 'EPIC-5', 'plan.md', WORD_LIMITS['plan.md'] + 2)
    writeTooLong(directory, 'FEAT-1', 'spec.md')
    const run = commitDocs(directory, 'FEAT-1', [pathOf(directory, 'FEAT-1', 'spec.md'), pathOf(directory, 'EPIC-5', 'plan.md')])
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(warnedNames(run), ['spec.md'], run.output)
  })

  it('avertit pour un chantier draft ou signed, jamais pour un chantier done ou abandoned [FEAT-145 AC-3]', () => {
    const directory = project({ id: 'FEAT-1' })
    for (const [status, extra, expected] of [['draft', 1, ['report.md']], ['signed', 2, ['report.md']], ['done', 3, []], ['abandoned', 4, []]]) {
      setHeader(directory, 'FEAT-1', { status })
      writeWords(directory, 'FEAT-1', 'report.md', WORD_LIMITS['report.md'] + extra)
      assert.deepEqual(warnedNames(commitNamed(directory, 'FEAT-1', ['report.md'])), expected, status)
    }
  })

  it('avertit en compagnon comme dans un projet atelier, et pousse le commit [FEAT-145 AC-4]', () => {
    const directory = project({ id: 'FEAT-1' })
    writeTooLong(directory, 'FEAT-1', 'report.md')
    const expected = commitNamed(directory, 'FEAT-1', ['report.md'])
    assert.deepEqual(warnedNames(expected), ['report.md'], expected.output)

    const remote = temporaryDirectory('atelier-remote-')
    git(remote, 'init', '-q', '--bare')
    const companion = companionRepository(['FEAT-1'])
    git(companion, 'remote', 'add', 'origin', remote)
    const configDir = configDirectory()
    const client = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    pointTo(client, 'FEAT-1')
    writeTooLong(companion, 'FEAT-1', 'report.md')
    const run = commitDocs(client, 'FEAT-1', [pathOf(companion, 'FEAT-1', 'report.md')], configDir)
    assert.equal(run.status, 0, run.output)
    assert.equal(run.stderr, expected.stderr)
    assert.equal(git(remote, 'for-each-ref', '--format=%(objectname)', 'refs/heads/main').trim(), headOf(companion), 'le commit est poussé')
  })
})
