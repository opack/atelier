import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { FIXED_NAMES, escapeRegExp } from '../lib/common.mjs'

// Commits of documents in the skills and agents (FEAT-52, AC-19): a document of a work item is only
// committed by `atelier commit-docs`, which knows where the documents live (project or companion).
// Neither `atelier conventions commit docs …` nor `git add` / `git commit` on a document. Only code
// is read (fenced blocks and inline code spans), so that a sentence forbidding it in prose passes.

const pluginDirectory = join(dirname(fileURLToPath(import.meta.url)), '..')

// Every Markdown file of the skills (any depth) and of the agents.
function markdownFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return markdownFiles(path)
    return entry.name.endsWith('.md') ? [path] : []
  })
}

// The code of a Markdown text, as { line, text }: each command of a fenced block (lines ending with
// `\` joined to the next), and each inline code span outside the blocks.
function codeFragments(markdown) {
  const fragments = []
  let fence = null
  let pending = null
  markdown.split(/\r?\n/).forEach((text, index) => {
    const line = index + 1
    const opening = /^\s*(`{3,}|~{3,})/.exec(text)
    if (fence) {
      if (opening && opening[1][0] === fence[0] && opening[1].length >= fence.length && text.trim() === opening[1]) {
        fence = null
        return
      }
      const command = pending ? { line: pending.line, text: `${pending.text} ${text.trim()}` } : { line, text }
      pending = /\\\s*$/.test(text) ? { line: command.line, text: command.text.replace(/\\\s*$/, '') } : null
      if (!pending) fragments.push(command)
      return
    }
    if (opening) {
      fence = opening[1]
      return
    }
    for (const span of text.matchAll(/(`+)(.+?)\1(?!`)/g)) fragments.push({ line, text: span[2] })
  })
  return fragments
}

const DOCUMENT_NAMES = [FIXED_NAMES.spec, FIXED_NAMES.plan, FIXED_NAMES.review, FIXED_NAMES.report, FIXED_NAMES.decisions, FIXED_NAMES.workItemsDir, FIXED_NAMES.commitScope, 'dossier du chantier']
const DOCUMENT = new RegExp(DOCUMENT_NAMES.map(escapeRegExp).join('|'), 'i')
const CONVENTIONS_DOCS = new RegExp(`\\batelier\\s+conventions\\s+commit\\s+${escapeRegExp(FIXED_NAMES.commitPrefix)}\\b`)
// `git add` or `git commit`, global options (`-C <dir>`, `-c <key=value>`) allowed before the command.
const GIT_ADD_OR_COMMIT = /\bgit\s+(?:-[cC]\s+(?:"[^"]*"|'[^']*'|\S+)\s+)*(?:add|commit)\b/

// Markdown text → the problems of its code: a document of a work item committed otherwise than by
// `atelier commit-docs`.
function documentCommitProblems(markdown) {
  const problems = []
  for (const { line, text } of codeFragments(markdown)) {
    if (CONVENTIONS_DOCS.test(text)) {
      problems.push(`ligne ${line} : sujet de commit de documents construit par « atelier conventions commit ${FIXED_NAMES.commitPrefix} » (${text.trim()})`)
    } else if (GIT_ADD_OR_COMMIT.test(text) && DOCUMENT.test(text)) {
      problems.push(`ligne ${line} : document du chantier commité par git (${text.trim()})`)
    }
  }
  return problems
}

describe('commits of documents in the skills and agents', () => {
  it('attrape une skill qui commiterait un document par git ou par le sujet de conventions [FEAT-52 AC-19]', () => {
    const offending = [
      '```bash\ngit add docs/work-items/FEAT-1-x/spec.md\n```',
      '```\ngit add <dossier du chantier>/review.md\n```',
      'Commite : `atelier conventions commit docs work-items <ID> \'sign spec\' | git commit -F -`.',
      'Commite : `git commit -F - -- <dossier du chantier>/plan.md`.',
      'Commite : `git -C "<compagnon>" commit -m x -- <dossier du chantier>/report.md`.',
      '```sh\ngit commit -F - \\\n  -- <dossier du chantier>/decisions.md\n```',
      '~~~\natelier conventions commit docs work-items FEAT-1 close | git commit -F -\n~~~',
    ]
    for (const text of offending) {
      assert.equal(documentCommitProblems(`# Skill\n\n${text}\n`).length, 1, text)
    }
  })

  it('laisse passer une skill conforme et une interdiction écrite en prose [FEAT-52 AC-19]', () => {
    const compliant = [
      'Commite la spec : `atelier commit-docs <ID> \'sign spec\' <dossier du chantier>/spec.md`.',
      '```\natelier commit-docs <ID> \'review 1\' <dossier du chantier>/spec.md <dossier du chantier>/review.md\n```',
      'Code : `atelier conventions commit feat <scope> <ID> \'<description>\' | git commit -F -`.',
      'Ne commite jamais la spec par git add ou git commit sur spec.md ni par atelier conventions commit docs work-items.',
      'Jamais `git add` ni `git commit` sur `spec.md` : seulement `atelier commit-docs`.',
      'Corrige le dernier commit : `git commit --amend -F -`.',
    ]
    for (const text of compliant) {
      assert.deepEqual(documentCommitProblems(`# Skill\n\n${text}\n`), [], text)
    }
  })

  it('aucune skill ni aucun agent ne commite un document du chantier autrement que par atelier commit-docs [FEAT-52 AC-19]', () => {
    const files = [...markdownFiles(join(pluginDirectory, 'skills')), ...markdownFiles(join(pluginDirectory, 'agents'))]
    assert.ok(files.some((file) => file.endsWith('SKILL.md')), 'aucune skill lue')
    const problems = files.flatMap((file) => documentCommitProblems(readFileSync(file, 'utf8'))
      .map((problem) => `${relative(pluginDirectory, file).replaceAll('\\', '/')} ${problem}`))
    assert.deepEqual(problems, [], problems.join('\n'))
  })
})
