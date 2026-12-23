// Repositories of the tests of the `version` key and of the commits that only bump the version.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierOk, commit, commitFiles, git, makeRepository, pointTo, writeReview, writeWorkItem } from './helpers.mjs'

// Files that carry the version 1.2.3, as committed before the work item starts.
export const versionedFiles = {
  'package.json': '{\n  "name": "a",\n  "version": "1.2.3",\n  "private": true\n}\n',
  '.claude-plugin/plugin.json': '{\n  "version": "1.2.3",\n  "engine": "11.2.3",\n  "port": 8080\n}\n',
}

export const validVersion = {
  onClose: 'patch',
  command: 'node scripts/bump.mjs {level}',
  files: ['package.json', '.claude-plugin/plugin.json'],
}

// The text of .claude/atelier.json declaring `version` (undefined: no such key).
export function configText(version, config = {}) {
  return JSON.stringify({ workItemsDir: 'docs/work-items', ...config, version })
}

export function writeConfig(directory, version, config = {}) {
  writeFileSync(join(directory, '.claude', 'atelier.json'), configText(version, config))
}

// FEAT-20 (single slice, without TDD), signed on its branch, its code reviewed by `set-reviewed` and the
// review committed: nothing else is missing to close it. `files` are committed on main beforehand.
export function reviewedRepository({ version = validVersion, files = versionedFiles } = {}) {
  const directory = makeRepository('main')
  git(directory, 'config', 'core.autocrlf', 'false')
  git(directory, 'config', 'core.fileMode', 'false')
  commitFiles(directory, { ...files, '.claude/atelier.json': configText(version) }, 'chore: version files')
  git(directory, 'switch', '-q', '-c', 'feat/FEAT-20-x')
  writeWorkItem(directory, { id: 'FEAT-20', tdd: 'no' })
  commitFiles(directory, { 'src/a.mjs': 'export const a = 1\n' }, 'feat: a')
  pointTo(directory, 'FEAT-20')
  writeReview(directory, 'FEAT-20', ['chantier'])
  atelierOk(directory, 'set-reviewed')
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): [FEAT-20] review')
  return directory
}

export function workItemStatus(directory) {
  return JSON.parse(atelierOk(directory, 'status', '--json')).workItem
}
