// Version bump of the project: the `version` key of the configuration, and the commits that only bump
// the version, which do not make a review stale (ADR 0045).
// Pure functions: no access to the disk, git or the environment.

import { matchesAny } from './common.mjs'

// ---------- The `version` key ----------

const ON_CLOSE_POLICIES = ['patch', 'minor', 'major', 'none']
const LEVEL_PLACEHOLDER = '{level}'

// Why `path` cannot be a version file, or null. Paths are literal, written as git lists them.
function versionFileProblem(path, { workItemsDir, ignoreCase }) {
  if (typeof path !== 'string' || path === '') return 'chaque entrée doit être un chemin non vide'
  if (/[*?]/.test(path)) return 'un motif n’est pas admis'
  if (path.includes('\\') || /^\/|^[A-Za-z]:/.test(path) || path.split('/').some((part) => ['', '.', '..'].includes(part))) {
    return 'le chemin doit être relatif à la racine du dépôt de code, avec des « / », sans « . » ni « .. »'
  }
  const workItems = workItemsDir.replace(/^(\.\/)+|\/+$/g, '')
  if (matchesAny(path, ['.claude/**', `${workItems}/**`], ignoreCase)) return 'le chemin doit être hors de .claude/ et du dossier des chantiers'
  return null
}

// One problem per faulty key of `config.version`; empty when it is valid or absent.
export function versionProblems(config) {
  const { version } = config
  if (version === undefined) return []
  if (version === null || typeof version !== 'object' || Array.isArray(version)) {
    return ['la clé `version` doit être un objet (onClose, command, files).']
  }
  const problems = []
  if (!ON_CLOSE_POLICIES.includes(version.onClose)) {
    problems.push(`\`version.onClose\` doit valoir ${ON_CLOSE_POLICIES.join(', ')}.`)
  }
  if (typeof version.command !== 'string' || !version.command.includes(LEVEL_PLACEHOLDER)) {
    problems.push(`\`version.command\` doit être une commande contenant ${LEVEL_PLACEHOLDER}.`)
  }
  if (!Array.isArray(version.files) || version.files.length === 0) {
    problems.push('`version.files` doit être un tableau non vide de chemins.')
  } else {
    for (const path of version.files) {
      const problem = versionFileProblem(path, config)
      if (problem) {
        problems.push(`\`version.files\`, ${JSON.stringify(path)} : ${problem}.`)
        break
      }
    }
  }
  return problems
}

// ---------- Whether to bump ----------

// The arguments of `bump-version` are the policies of `onClose`: a level, or none.
const NO_BUMP = 'none'
// Types of work item that deliver no code: the policy does not apply to them.
const TYPES_WITHOUT_CODE = ['SPIKE', 'EPIC']
const UNBUMPABLE_STATUSES = ['draft', 'abandoned']

// What `bump-version [argument]` does on a work item: { refusal }, { nothing } (why there is nothing to
// bump) or { level }. `version` is the key of the configuration and `problems` what is wrong with it
// (see versionProblems); `configLabel` names the file that holds it.
export function bumpDecision({ argument, version, problems, configLabel, id, type, status }) {
  // Checked first: the level is inserted into a shell command.
  if (argument !== undefined && !ON_CLOSE_POLICIES.includes(argument)) {
    return { refusal: `Niveau inconnu : ${JSON.stringify(argument)}. Valeurs admises : ${ON_CLOSE_POLICIES.join(', ')}.` }
  }
  if (problems.length) return { refusal: problems.join('\n') }
  if (UNBUMPABLE_STATUSES.includes(status)) return { refusal: `Montée refusée : ${id} est ${status}.` }
  const asked = argument !== undefined && argument !== NO_BUMP
  if (TYPES_WITHOUT_CODE.includes(type)) {
    const why = `un chantier ${type} ne livre pas de code`
    return asked ? { refusal: `Montée refusée : ${why}.` } : { nothing: `Rien à monter : ${why}.` }
  }
  if (version === undefined) {
    return asked
      ? { refusal: `Montée refusée : déclare la clé \`version\` (onClose, command, files) dans ${configLabel}.` }
      : { nothing: `Rien à monter : ${configLabel} ne déclare pas de clé \`version\`.` }
  }
  const level = argument ?? version.onClose
  if (level !== NO_BUMP) return { level }
  return { nothing: `Rien à monter : ${argument === NO_BUMP ? 'argument none' : 'la politique `version.onClose` vaut none'}.` }
}

// ---------- Command and files of the project ----------

// The command of the project that bumps its version by `level` (`version` is valid).
export function bumpCommandOf(version, level) {
  return version.command.replaceAll(LEVEL_PLACEHOLDER, level)
}

// The files a version bump may change: none without a valid `version` key.
export function versionFilesOf(config) {
  return config.version === undefined || versionProblems(config).length ? [] : config.version.files
}

// ---------- Neutral diff ----------

// A version number, captured so that `split` keeps it between the pieces of text around it.
const VERSION_NUMBER = /(\d+(?:\.\d+)+(?:-[0-9A-Za-z.-]+)?)/
const HUNK_HEADER = /^@@ -\d+(?:,(\d+))? \+\d+(?:,(\d+))? @@/

// Whether `added` is `removed` with one or more occurrences of `bump.from` replaced by `bump.to` and
// no other difference. The first replacement found sets `bump`.
function isBumpedLine(removed, added, bump) {
  const before = removed.split(VERSION_NUMBER)
  const after = added.split(VERSION_NUMBER)
  if (before.length !== after.length) return false
  let replaced = false
  for (let index = 0; index < before.length; index += 1) {
    if (before[index] === after[index]) continue
    // Even indexes hold the text around the numbers.
    if (index % 2 === 0) return false
    bump.from ??= before[index]
    bump.to ??= after[index]
    if (before[index] !== bump.from || after[index] !== bump.to) return false
    replaced = true
  }
  return replaced
}

// The version bump made by the patch of one commit (`git diff-tree -p -U0 --no-renames`): { from, to }
// when it does nothing but replace one version number by another, else { refusal } (why it does more).
export function versionBumpOf(patch) {
  const lines = patch.split('\n')
  if (lines.at(-1) === '') lines.pop()
  const bump = {}
  let position = 0
  let file = null
  let hunks = 0
  const refusal = (why) => ({ refusal: `${file ?? 'diff'} : ${why}` })
  // The `count` lines of one side of a hunk, and whether the last one has no final newline.
  const side = (sign, count) => {
    const taken = lines.slice(position, position + count)
    if (taken.length !== count || !taken.every((line) => line.startsWith(sign))) return null
    position += count
    const noNewline = count > 0 && lines[position]?.startsWith('\\') === true
    if (noNewline) position += 1
    return { lines: taken.map((line) => line.slice(1)), noNewline }
  }
  while (position < lines.length) {
    const line = lines[position]
    position += 1
    if (line.startsWith('diff --git ')) {
      if (file && !hunks) return refusal('changement sans ligne de texte')
      file = line.slice('diff --git '.length)
      hunks = 0
      continue
    }
    if (file && !hunks && /^(index|---|\+\+\+) /.test(line)) continue
    // Anything else before a hunk is a change of its own: mode, creation, deletion, binary content.
    const header = file && HUNK_HEADER.exec(line)
    if (!header) return refusal(line)
    hunks += 1
    const removed = side('-', Number(header[1] ?? 1))
    const added = removed && side('+', Number(header[2] ?? 1))
    if (!added) return refusal(line)
    if (removed.lines.length !== added.lines.length) return refusal('des lignes sont ajoutées ou retirées')
    if (removed.noNewline !== added.noNewline) return refusal('le saut de ligne final change')
    const other = added.lines.findIndex((text, index) => !isBumpedLine(removed.lines[index], text, bump))
    if (other >= 0) return refusal(`la ligne change plus que le numéro de version : ${added.lines[other]}`)
  }
  if (file && !hunks) return refusal('changement sans ligne de texte')
  return bump.from === undefined ? refusal('aucun numéro de version ne change') : { from: bump.from, to: bump.to }
}

// `files` without those changed only by neutral commits: in at least one neutral commit and in no
// other one. A file seen in no commit stays. `commits`: { files, neutral }, already judged.
export function filesNotOnlyBumped(files, commits) {
  const filesOf = (neutral) => new Set(commits.filter((commit) => commit.neutral === neutral).flatMap((commit) => commit.files))
  const bumped = filesOf(true)
  const changed = filesOf(false)
  return files.filter((file) => !bumped.has(file) || changed.has(file))
}
