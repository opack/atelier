// Documentation that atelier installs in a project: the process section of its CLAUDE.md.
// Pure functions: no access to the disk, git or the environment.

import { DEFAULT_CONFIG, escapeRegExp } from './common.mjs'
import { buildCommitSubject } from './conventions.mjs'
import { VOCABULARY } from './vocabulary.mjs'

// ---------- Process section of CLAUDE.md ----------

// Lines of the process section template missing from that section of the project's CLAUDE.md
// (null when the file does not exist), compared trimmed: all of them when the section is absent.
// The section runs from its heading (the template's first line) to the next heading of the same
// level or above. Lines added by the project are not a problem. The template names the default
// work items directory etc.: `templateText` is the section rendered for the project.
export function checkProcessProblems(templateText, claudeText) {
  const expected = templateText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const lines = (claudeText ?? '').split(/\r?\n/).map((line) => line.trim())
  const start = lines.indexOf(expected[0])
  if (start < 0) {
    return expected
  }
  const end = lines.findIndex((line, index) => index > start && /^#{1,2}\s/.test(line))
  const present = new Set(lines.slice(start, end < 0 ? lines.length : end))
  return expected.filter((line) => !present.has(line))
}

// ---------- Rendering of the section ----------

// The process section template rendered for a project: `workItemsDir` (trailing `/` ignored) and the
// declared conventions `branchFormat` and `commitFormat` (valid templates, or null for none). The
// template keeps the default values in clear; only the branch line and the commits line change, and
// only for a convention that differs from the default one. A declared commit template also sets the
// pull request title: the subject it builds with the title as description. Without a declared
// convention the result is the template itself.
export function renderProcessSection(templateText, { workItemsDir = DEFAULT_CONFIG.workItemsDir, branchFormat = DEFAULT_CONFIG.branchFormat, commitFormat = DEFAULT_CONFIG.commitFormat } = {}) {
  const quoted = (text) => `\`${text}\``
  const replaceOnce = (text, from, to) => text.replace(from, () => to)
  let text = templateText.replaceAll(`${DEFAULT_CONFIG.workItemsDir}/`, `${workItemsDir.replace(/[\\/]+$/, '')}/`)
  if (branchFormat !== DEFAULT_CONFIG.branchFormat) {
    // Without a convention, the line no longer recommends one: "branche `<format>` (convention recommandée : X)" becomes "<anyBranch> (X)".
    const recommended = new RegExp(`branche ${escapeRegExp(quoted(DEFAULT_CONFIG.branchFormat))} \\(convention recommandée : `)
    text = branchFormat === null
      ? replaceOnce(text, recommended, `${VOCABULARY.process.anyBranch} (`)
      : replaceOnce(text, quoted(DEFAULT_CONFIG.branchFormat), quoted(branchFormat))
  }
  if (commitFormat !== DEFAULT_CONFIG.commitFormat) {
    // The pull request title of the template, `[<ID>] <titre>`: the title alone, or the declared subject around it.
    const [, title] = /`\[<ID>\] ([^`]+)`/.exec(text)
    const subject = commitFormat === null
      ? title
      : buildCommitSubject(commitFormat, { prefix: '<prefix>', scope: '<scope>', id: '<ID>', description: title }).value
    text = replaceOnce(text, quoted(DEFAULT_CONFIG.commitFormat), commitFormat === null ? VOCABULARY.process.freeCommits : quoted(commitFormat))
    text = replaceOnce(text, quoted(`[<ID>] ${title}`), quoted(subject))
  }
  return text
}

// The section as the session start injects it in a companion, in place of the project's CLAUDE.md
// section: `workItemsDir` is the absolute folder of the work items in the companion, and a last line
// says that the documents are committed in the companion by the CLI.
export function renderCompanionProcessSection(templateText, conventions) {
  const { configFile, ...rest } = conventions
  const text = renderProcessSection(templateText, rest)
    .replace('contrôles de `.claude/atelier.json` verts', `contrôles de \`${configFile}\` verts`)
    .replace(/\n*$/, '\n')
  return `${text}- Les documents du chantier se commitent dans le compagnon par la CLI : \`atelier commit-docs <ID> '<description>' <fichier du chantier>…\`, jamais par git dans le code du client.\n`
}
