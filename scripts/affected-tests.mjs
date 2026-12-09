// Runs only the tests affected by the files changed since the last green check.
// Used as the reduced check command of this repository (FEAT-98): the list of
// changed files comes from the file named by ATELIER_CHANGED_FILES.
import { readFileSync, readdirSync, realpathSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const PLUGIN = 'plugins/atelier'
const TEST_DIR = `${PLUGIN}/test`
const SHARED = [
  `${PLUGIN}/lib/common.mjs`,
  `${PLUGIN}/lib/vocabulary.mjs`,
  `${PLUGIN}/lib/cli/common.mjs`,
  `${PLUGIN}/lib/cli.mjs`,
  `${PLUGIN}/bin/atelier`,
  'package.json',
]
const SHARED_PREFIXES = [`${TEST_DIR}/helpers`, `${PLUGIN}/hooks/`, `${PLUGIN}/types/`, 'scripts/git-test-env.']

/** Changed files listed (one path per line) in the file named by env.ATELIER_CHANGED_FILES, or null. */
export function readChangedFiles(env) {
  if (!env.ATELIER_CHANGED_FILES) return null
  try {
    return readFileSync(env.ATELIER_CHANGED_FILES, 'utf8').split(/\r?\n/).filter((line) => line !== '')
  } catch {
    return null
  }
}

/** Tests to run for the changed files: 'all', or a list of test files without duplicates. */
export function selectTests(changed, testFiles) {
  if (!changed) return 'all'
  const selected = new Set()
  for (const file of changed) {
    if (SHARED.includes(file) || SHARED_PREFIXES.some((prefix) => file.startsWith(prefix))) return 'all'
    const module = file.match(new RegExp(`^${PLUGIN}/lib/(?:cli/)?([^/]+)\\.mjs$`))
    if (file.startsWith(`${TEST_DIR}/`) && file.endsWith('.test.mjs')) {
      if (testFiles.includes(file)) selected.add(file)
    } else if (module) {
      const domain = module[1].split('-')[0]
      const own = testFiles.filter((t) => t.startsWith(`${TEST_DIR}/${domain}.test.`) || t.startsWith(`${TEST_DIR}/${domain}-`))
      if (own.length === 0) return 'all'
      for (const t of own) selected.add(t)
      for (const t of testFiles) if (t.startsWith(`${TEST_DIR}/architecture`)) selected.add(t)
    } else {
      // Unrecognised file (skills, agents, templates, site, other scripts): cautious choice, full suite.
      return 'all'
    }
  }
  return [...selected]
}

function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const testFiles = readdirSync(resolve(root, TEST_DIR))
    .filter((name) => name.endsWith('.test.mjs'))
    .sort()
    .map((name) => `${TEST_DIR}/${name}`)
  const selection = selectTests(readChangedFiles(process.env), testFiles)
  const files = selection === 'all' ? testFiles : selection
  if (files.length === 0) {
    console.error('Aucun test à lancer : seuls des fichiers de test supprimés ont changé.')
    process.exit(0)
  }
  console.error(selection === 'all' ? 'Suite complète des tests.' : `Tests ciblés : ${files.length} fichier(s).`)
  const result = spawnSync(process.execPath, ['--import', './scripts/git-test-env.mjs', '--test', ...files], {
    stdio: 'inherit',
    cwd: root,
  })
  process.exit(result.status ?? 1)
}

// Compare real paths so that a symbolic link or junction still runs the script.
// argv[1] is not always a file path (e.g. under --eval): then this is not a direct run.
function isMain() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
  } catch {
    return false
  }
}

if (isMain()) main()
