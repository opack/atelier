// Version bump of the project: problems of the `version` key, commits that only bump the version, and
// the bump-version command, which runs the command of the project and commits what it bumped.

import { copyFileSync, readFileSync, renameSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { buildCommitSubject, resolveTemplate } from '../conventions.mjs'
import { bumpCommandOf, filesNotOnlyBumped, versionBumpOf, versionFilesOf, versionProblems } from '../version-bump.mjs'
import { changedPathsBetween, runProjectCommand, workingTreeId } from './checks.mjs'
import { findProjectRoot, git, gitRaw, requireConfig, runGit, samePath, uncommittedPathsWithSources } from './common.mjs'
import { ensureAtelierDirectory } from './companion.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'
import { codeCommitsWithFilesSince } from './slices.mjs'
import { configFileLabel } from './spec.mjs'

// ---------- Problems of the `version` key ----------

// The problems of the `version` key, one line each, as `status` and `close-check` show them.
export function versionKeyWarnings(projectRoot, config) {
  return versionProblems(config).map((problem) => `${configFileLabel(projectRoot, config)} : ${problem} Tant que la clé est invalide, aucune montée de version n’est reconnue par la revue.`)
}

// ---------- Neutral commits ----------

// The patch of a commit against its parent, or between two trees. Read byte for byte (latin1), so
// that two different bytes never read as the same character.
function patchOf(projectRoot, ...revisions) {
  const gitArguments = ['diff-tree', '-r', '-p', '-U0', '--no-commit-id', '--no-renames', '--no-ext-diff', '--no-textconv', ...revisions]
  return gitRaw(projectRoot, gitArguments, 'latin1')
}

// Whether `file` is one of the version files.
function isVersionFileOf(config) {
  const versionFiles = versionFilesOf(config)
  return (file) => versionFiles.some((declared) => samePath(config, declared, file))
}

// `files` (code committed since `from`, read with `baseRefs` as codeFilesSince does) without those
// changed only by neutral commits: not a merge, only version files, and a patch that only bumps the
// version (see versionBumpOf). Reads no more git when no file is a version file.
export function withoutVersionBumps(projectRoot, config, from, baseRefs, files) {
  const isVersionFile = isVersionFileOf(config)
  if (!files.some(isVersionFile)) return files
  const isNeutral = (commit) => commit.parents.length === 1 && commit.files.every(isVersionFile) && !versionBumpOf(patchOf(projectRoot, commit.hash)).refusal
  const commits = codeCommitsWithFilesSince(projectRoot, from, 'first-parent', baseRefs)
  // A commit without files changes none: no patch to read.
  return filesNotOnlyBumped(files, commits.filter((commit) => commit.files.length).map((commit) => ({ files: commit.files, neutral: isNeutral(commit) })))
}

// ---------- Index and working tree around the command of the project ----------

// The index file as it is now; `restore` writes it back. Its modification time is kept, as git relies
// on it to detect the files changed just after the index was written.
function savedIndex(path) {
  const content = readFileSync(path)
  const { atime, mtime } = statSync(path)
  return {
    restore() {
      const temporary = `${path}.atelier`
      writeFileSync(temporary, content)
      utimesSync(temporary, atime, mtime)
      renameSync(temporary, path)
    },
    copyTo(target) {
      copyFileSync(path, target)
      utimesSync(target, atime, mtime)
    },
  }
}

// Gives back the files of `paths` as they are in `tree` (a created file is removed). `indexFile` is the
// separate index that holds their current state.
function restoreFiles(projectRoot, indexFile, tree, paths) {
  if (!paths.length) return
  const gitArguments = ['--literal-pathspecs', 'restore', `--source=${tree}`, '--worktree', '--', ...paths]
  const result = runGit(projectRoot, gitArguments, { env: { GIT_INDEX_FILE: indexFile } })
  if (result.status !== 0) {
    throw new Error(`Restauration impossible des fichiers ${paths.join(', ')} (état d’avant : arbre git ${tree}) : ${result.stderr || result.error?.message}`)
  }
}

// ---------- bump-version ----------

function fail(message) {
  console.error(message)
  process.exit(1)
}

const withOutput = (message, output) => (output ? `${message}\n${output}` : message)

// Why the changes of the command of the project (`touched`, between the trees `before` and `after`)
// are not a version bump: { refusal }, else the bump { from, to }.
function judgedBump(projectRoot, config, before, after, touched) {
  const isVersionFile = isVersionFileOf(config)
  const undeclared = touched.filter((file) => !isVersionFile(file))
  if (undeclared.length) return { refusal: `fichiers modifiés hors de \`version.files\` : ${undeclared.join(', ')}` }
  const patch = patchOf(projectRoot, before, after)
  const bump = versionBumpOf(patch)
  if (!bump.refusal) return bump
  // Judged byte for byte, but worded from the UTF-8 of the files, to quote their lines as written.
  // That reading may refuse nothing when only bytes that are not UTF-8 differ.
  const decoded = Buffer.from(patch, 'latin1').toString('utf8')
  return { refusal: versionBumpOf(decoded).refusal ?? bump.refusal }
}

// `atelier bump-version <level>`: runs the command of the project, then commits the files it bumped, or
// gives back the working tree and the index as they were. A commit made by the command itself is left
// as it is, with everything else.
export function commandBumpVersion([level]) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const template = resolveTemplate(config, 'commitFormat')
  if (template.error) fail(template.error)
  const modified = uncommittedPathsWithSources(projectRoot).filter(isVersionFileOf(config))
  if (modified.length) fail(`Fichiers de version déjà modifiés : ${modified.join(', ')}. Commite ou annule ces modifications avant la montée.`)

  ensureAtelierDirectory(projectRoot, config)
  const index = savedIndex(resolve(projectRoot, git(projectRoot, ['rev-parse', '--git-path', 'index'])))
  // Seeded from the real index, so that the tracked files that git ignores are seen too. Kept, like
  // gate-index: rewritten on each run.
  const snapshotIndex = join(projectRoot, '.atelier', 'bump-index')
  index.copyTo(snapshotIndex)
  const before = workingTreeId(projectRoot, snapshotIndex)
  const head = git(projectRoot, ['rev-parse', 'HEAD'])
  const run = runProjectCommand(projectRoot, config, bumpCommandOf(config.version, level))
  if (git(projectRoot, ['rev-parse', 'HEAD']) !== head) {
    const commit = git(projectRoot, ['log', '-1', '--format=%h %s'])
    fail(withOutput(`La commande de montée a commité elle-même (${commit}) : atelier ne défait pas ce commit et ne restaure rien. Elle ne doit pas commiter (avec npm version : --no-git-tag-version).`, run.output))
  }
  const after = workingTreeId(projectRoot, snapshotIndex)
  const touched = changedPathsBetween(projectRoot, before, after)
  const giveUp = (message) => {
    restoreFiles(projectRoot, snapshotIndex, before, touched)
    index.restore()
    fail(message)
  }
  if (run.timedOut) giveUp(withOutput(`Délai de ${config.checkTimeoutSeconds} s (checkTimeoutSeconds) dépassé par la commande de montée.`, run.output))
  if (!run.ok) giveUp(withOutput('La commande de montée a échoué.', run.output))
  if (!touched.length) giveUp(withOutput('La commande de montée n’a changé aucun fichier.', run.output))
  const bump = judgedBump(projectRoot, config, before, after, touched)
  if (bump.refusal) giveUp(`Montée refusée, rien n’est commité : ${bump.refusal}`)
  const subject = buildCommitSubject(template.template, { prefix: 'chore', scope: 'release', id: workItem.id, description: bump.to })
  if (subject.error) giveUp(subject.error)
  // What the command staged is forgotten: the commit takes the bumped files only.
  index.restore()
  const committed = runGit(projectRoot, ['--literal-pathspecs', 'commit', '-q', '-m', subject.value, '--only', '--', ...touched])
  if (committed.status !== 0) giveUp(withOutput('Commit de la montée refusé par git.', `${committed.stdout ?? ''}${committed.stderr ?? committed.error?.message ?? ''}`.trim()))
  console.log(`Version montée en ${bump.to} : commit « ${subject.value} ».`)
}
