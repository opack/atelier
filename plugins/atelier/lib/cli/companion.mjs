// Companion repository (FEAT-52): registry file and `atelier companion` commands.

import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { mergeRegistry, parseRegistry, remoteKey } from '../companion.mjs'
import { findProjectRoot, gitOutput } from './common.mjs'

const USAGE = 'Usage : atelier companion register <chemin-du-compagnon>'

// $CLAUDE_CONFIG_DIR, else ~/.claude, then atelier/companions.json.
export function registryPath() {
  const configDirectory = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude')
  return join(configDirectory, 'atelier', 'companions.json')
}

// The registry read from disk; absent means empty, a broken one throws.
export function readRegistry(path = registryPath()) {
  return parseRegistry(existsSync(path) ? readFileSync(path, 'utf8') : null)
}

// Keys of every remote of the repository; local remotes have no key and are ignored.
function repositoryKeys(directory) {
  const output = gitOutput(directory, ['config', '--get-regexp', '^remote\\..*\\.url$']) ?? ''
  const keys = output
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => remoteKey(line.slice(line.indexOf(' ') + 1)))
    .filter((key) => key !== null)
  return [...new Set(keys)]
}

// True when `inner` is `outer` or lies inside it; case ignored where the file system usually ignores it.
function isWithin(outer, inner) {
  const ignoreCase = ['win32', 'darwin'].includes(process.platform)
  const normalize = (path) => (ignoreCase ? path.toLowerCase() : path)
  const path = relative(normalize(outer), normalize(inner))
  return path === '' || (path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path))
}

// Absolute path with symbolic links resolved. The path may not exist: the nearest existing ancestor
// is resolved and the rest of the path is appended. Throws on any error other than ENOENT / ENOTDIR.
export function canonicalPath(path) {
  const absolute = resolve(path)
  const missing = []
  let current = absolute
  for (;;) {
    try {
      return join(realpathSync.native(current), ...missing.reverse())
    } catch (error) {
      if (!['ENOENT', 'ENOTDIR'].includes(error.code)) {
        throw error
      }
      const parent = dirname(current)
      if (parent === current) {
        return absolute
      }
      missing.push(basename(current))
      current = parent
    }
  }
}

function fail(message) {
  console.error(message)
  process.exit(1)
}

function commandRegister(rest) {
  const [companionArgument] = rest
  if (!companionArgument) {
    fail(USAGE)
  }
  const directory = process.cwd()
  const root = findProjectRoot(directory)
  const toplevel = gitOutput(root, ['rev-parse', '--show-toplevel'])
  if (toplevel === null) {
    fail(`Le dossier du projet (${root}) n’est pas un dépôt git : lance la commande depuis le dépôt du projet.`)
  }
  const keys = repositoryKeys(toplevel)
  if (keys.length === 0) {
    fail('Le dépôt n’a aucun remote exploitable (les remotes locaux ne comptent pas) : ajoute-en un avec `git remote add origin <url>`, puis relance.')
  }
  // The path is stored as given, made absolute; its canonical form is only for the comparison.
  let companion
  let projectRoot
  let canonicalCompanion
  try {
    // process.cwd() is physical (e.g. /private/var on macOS): inside the project, resolve from its logical root.
    const canonicalRoot = canonicalPath(root)
    const canonicalDirectory = canonicalPath(directory)
    const base = isWithin(canonicalRoot, canonicalDirectory) ? resolve(root, relative(canonicalRoot, canonicalDirectory)) : directory
    companion = resolve(base, companionArgument)
    projectRoot = canonicalPath(toplevel)
    canonicalCompanion = canonicalPath(companion)
  } catch (error) {
    fail(`Impossible de résoudre le chemin (${companionArgument}) : ${error.message} ; rien n’a été écrit.`)
  }
  if (isWithin(projectRoot, canonicalCompanion) || isWithin(canonicalCompanion, projectRoot)) {
    fail(`Le compagnon (${companion}) doit être un dépôt distinct du projet (${toplevel}) : ni le même dossier, ni dans son arbre, ni un dossier qui le contient.`)
  }
  const path = registryPath()
  let entries
  try {
    entries = readRegistry(path)
  } catch (error) {
    fail(`Registre illisible (${path}) : ${error.message}. Corrige-le ou supprime-le, rien n’a été écrit.`)
  }
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(mergeRegistry(entries, keys, companion), null, 2)}\n`)
  console.log(`Compagnon enregistré : ${keys.join(', ')} → ${companion} (registre : ${path}).`)
}

const subcommands = { register: commandRegister }

export function commandCompanion(rest) {
  const [name, ...subcommandArguments] = rest
  const subcommand = Object.hasOwn(subcommands, name ?? '') ? subcommands[name] : null
  if (!subcommand) {
    fail(USAGE)
  }
  return subcommand(subcommandArguments)
}
