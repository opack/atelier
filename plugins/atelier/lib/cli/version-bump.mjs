// Version bump read from the project: problems of the `version` key and commits that only bump the version.

import { execFileSync } from 'node:child_process'
import { versionBumpOf, versionFilesOf, versionProblems } from '../version-bump.mjs'
import { samePath } from './common.mjs'
import { codeCommitsWithFilesSince } from './slices.mjs'
import { configFileLabel } from './spec.mjs'

// ---------- Problems of the `version` key ----------

// The problems of the `version` key, one line each, as `status` and `close-check` show them.
export function versionKeyWarnings(projectRoot, config) {
  return versionProblems(config).map((problem) => `${configFileLabel(projectRoot, config)} : ${problem} Tant que la clé est invalide, aucune montée de version n’est reconnue par la revue.`)
}

// ---------- Neutral commits ----------

// The patch of a commit against its parent. Read byte for byte (latin1), so that two different bytes
// never read as the same character.
function patchOf(projectRoot, hash) {
  const gitArguments = ['diff-tree', '-p', '-U0', '--no-commit-id', '--no-renames', '--no-ext-diff', '--no-textconv', hash]
  return execFileSync('git', gitArguments, { cwd: projectRoot, encoding: 'latin1', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 })
}

// `files` (code committed since `from`, read with `baseRefs` as codeFilesSince does) without those
// changed only by neutral commits: not a merge, only version files, and a patch that only bumps the
// version (see versionBumpOf). Reads no more git when no file is a version file.
export function withoutVersionBumps(projectRoot, config, from, baseRefs, files) {
  const versionFiles = versionFilesOf(config)
  const isVersionFile = (file) => versionFiles.some((declared) => samePath(config, declared, file))
  if (!files.some(isVersionFile)) return files
  const isNeutral = (commit) => commit.parents.length === 1 && commit.files.every(isVersionFile) && !versionBumpOf(patchOf(projectRoot, commit.hash)).refusal
  const commits = codeCommitsWithFilesSince(projectRoot, from, 'first-parent', baseRefs)
  const changed = new Set(commits.filter((commit) => commit.files.length && !isNeutral(commit)).flatMap((commit) => commit.files))
  return files.filter((file) => changed.has(file))
}
