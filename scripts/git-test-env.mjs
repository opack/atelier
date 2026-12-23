// Preloaded by `node --test --import` (see the `test` script): every git run by the tests, directly or through the CLI,
// ignores the git configuration of the machine. Sets process.env only; never runs git, never writes.
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const removed = [
  'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_CONFIG', 'GIT_CONFIG_PARAMETERS', 'GIT_CONFIG_COUNT', 'GIT_OBJECT_DIRECTORY',
  'GIT_DIR', 'GIT_WORK_TREE', 'GIT_IMPLICIT_WORK_TREE', 'GIT_GRAFT_FILE', 'GIT_INDEX_FILE', 'GIT_NO_REPLACE_OBJECTS',
  'GIT_REPLACE_REF_BASE', 'GIT_PREFIX', 'GIT_SHALLOW_FILE', 'GIT_COMMON_DIR',
  'GIT_CONFIG_SYSTEM', 'GIT_TEMPLATE_DIR', 'GIT_NAMESPACE', 'GIT_SSH', 'GIT_SSH_COMMAND',
]
// Environment variable names are case-insensitive on Windows.
const removedPattern = new RegExp(`^(${removed.join('|')}|GIT_CONFIG_(KEY|VALUE)_\\d+)$`, 'i')

for (const name of Object.keys(process.env)) {
  if (removedPattern.test(name)) delete process.env[name]
}

process.env.GIT_CONFIG_NOSYSTEM = '1'
process.env.GIT_CONFIG_GLOBAL = fileURLToPath(new URL('git-test-env.gitconfig', import.meta.url))
// This directory holds no git/ subdirectory, so git finds no XDG configuration or ignore file.
process.env.XDG_CONFIG_HOME = path.dirname(fileURLToPath(import.meta.url))
