// Companion repository (FEAT-52): registry file and `atelier companion` commands.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { LOCAL_SETTINGS } from '../common-code-paths.mjs'
import { isWithin, mergeRegistry, settingsProblem, withAdditionalDirectory, withExcludeLine } from '../companion.mjs'
import { commandClone, commandCreate } from './companion-create.mjs'
import { commandPrepare } from './companion-prepare.mjs'
import { registrationProblem, repositoryLayout } from './companion-place.mjs'
import { canonicalPath, comparablePath, companionInTree, ignoresCase, readRegistry, registryPath, repositoryKeys } from './companion-roots.mjs'
import { findProjectRoot, gitOutput, resolveConfig } from './common.mjs'

const USAGE = 'Usage : atelier companion register <chemin-du-compagnon> | setup | prepare [<emplacement>] | create <emplacement> | clone <adresse> <emplacement>'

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
    fail('Le dépôt n’a aucun remote exploitable (les remotes locaux ne comptent pas) : ajoute-en un avec `git remote add <nom> <url>`, puis relance.')
  }
  // The path is stored as given, made absolute; its canonical form is only for the comparison.
  let companion
  let projectRoot
  let canonicalCompanion
  try {
    // process.cwd() is physical (e.g. /private/var on macOS): inside the project, resolve from its logical root.
    const canonicalRoot = canonicalPath(root)
    const canonicalDirectory = canonicalPath(directory)
    const base = isWithin(canonicalRoot, canonicalDirectory, ignoresCase()) ? resolve(root, relative(canonicalRoot, canonicalDirectory)) : directory
    companion = resolve(base, companionArgument)
    projectRoot = canonicalPath(toplevel)
    canonicalCompanion = canonicalPath(companion)
  } catch (error) {
    fail(`Impossible de résoudre le chemin (${companionArgument}) : ${error.message} ; rien n’a été écrit.`)
  }
  const placement = registrationProblem({ rootCanonical: projectRoot, rootLogical: toplevel }, companion, canonicalCompanion, repositoryLayout(projectRoot))
  if (placement !== null) {
    fail(`${placement} Rien n’a été écrit.`)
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

// ---------- The working copy ----------

// The exclude file shared by the working copies of the repository (`info/exclude` of the common git directory).
export function excludeFilePath(projectRoot) {
  const output = gitOutput(projectRoot, ['rev-parse', '--git-path', 'info/exclude'])
  if (!output) {
    throw new Error('fichier d’exclusion de git introuvable')
  }
  return resolve(projectRoot, output)
}

// Adds `line` to the exclude file when it is not there (equivalent spellings count); returns whether it wrote.
function excludeLine(projectRoot, line) {
  const path = excludeFilePath(projectRoot)
  const text = existsSync(path) ? readFileSync(path, 'utf8') : null
  const updated = withExcludeLine(text, line)
  if (updated === text) {
    return false
  }
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, updated)
  return true
}

// Creates `.atelier/` of the working copy. With a companion the exclusion of `.atelier/` is laid first,
// so that git never shows the folder; in a project that holds atelier only the folder is created.
export function ensureAtelierDirectory(projectRoot, config) {
  if (config?.mode === 'companion') {
    excludeLine(projectRoot, '.atelier/')
  }
  mkdirSync(join(projectRoot, '.atelier'), { recursive: true })
}

// Whether the client's repository versions `.claude/settings.local.json` (atelier never writes it then).
export function localSettingsVersioned(projectRoot) {
  return gitOutput(projectRoot, ['ls-files', '--error-unmatch', LOCAL_SETTINGS]) !== null
}

// `atelier companion setup`: configures the working copy for its companion (exclusions, access).
function commandSetup() {
  const projectRoot = findProjectRoot()
  const { roots } = resolveConfig(projectRoot)
  if (roots.mode !== 'companion') {
    fail(roots.mode === 'project'
      ? 'Ce projet porte atelier lui-même (.claude/atelier.json) : il n’a pas de compagnon à configurer.'
      : 'Aucun compagnon n’est enregistré pour ce dépôt : lance d’abord `/atelier:init` pour enregistrer le compagnon.')
  }
  if (roots.problem) {
    fail(roots.problem)
  }
  const settingsPath = join(projectRoot, LOCAL_SETTINGS)
  const nested = companionInTree(roots)
  const versioned = localSettingsVersioned(projectRoot)
  if (!nested && versioned) {
    fail(`${LOCAL_SETTINGS} est versionné par ce dépôt : atelier n’y écrit pas. Donne l’accès au compagnon à chaque session avec \`claude --add-dir "${roots.atelierRoot}"\` ou \`/add-dir "${roots.atelierRoot}"\`.`)
  }
  let settings = {}
  if (!nested && existsSync(settingsPath)) {
    try {
      settings = JSON.parse(readFileSync(settingsPath, 'utf8'))
    } catch (error) {
      fail(`${settingsPath} n’est pas du JSON valide (${error.message}) : corrige-le, rien n’a été écrit.`)
    }
    const problem = settingsProblem(settings)
    if (problem) {
      fail(`${settingsPath} : ${problem} ; corrige-le, rien n’a été écrit.`)
    }
  }
  const written = []
  try {
    if (excludeLine(projectRoot, '.atelier/')) written.push('.atelier/ exclu de git')
    // `check-ignore -q` prints nothing and exits 0 when the file is ignored.
    // Versioned local settings (companion in the tree) are never excluded: excluding a tracked file would be moot.
    // A companion in the tree never writes them: absent, they are neither excluded nor announced (RD8).
    if (!versioned && !(nested && !existsSync(settingsPath)) && gitOutput(projectRoot, ['check-ignore', '-q', LOCAL_SETTINGS]) === null && excludeLine(projectRoot, LOCAL_SETTINGS)) {
      written.push(`${LOCAL_SETTINGS} exclu de git`)
    }
    const wanted = comparablePath(roots.atelierRoot)
    const present = (settings.permissions?.additionalDirectories ?? []).some((path) => comparablePath(path) === wanted)
    if (!nested && !present) {
      mkdirSync(dirname(settingsPath), { recursive: true })
      writeFileSync(settingsPath, `${JSON.stringify(withAdditionalDirectory(settings, roots.atelierRoot), null, 2)}\n`)
      written.push(`compagnon ajouté aux dossiers additionnels de ${LOCAL_SETTINGS}`)
    }
  } catch (error) {
    fail(`Configuration impossible (${error.message}).`)
  }
  console.log(written.length > 0 ? `Copie de travail configurée : ${written.join(', ')}.` : 'Copie de travail déjà configurée : rien à changer.')
}

const subcommands = { register: commandRegister, setup: commandSetup, prepare: commandPrepare, create: commandCreate, clone: commandClone }

export function commandCompanion(rest) {
  const [name, ...subcommandArguments] = rest
  const subcommand = Object.hasOwn(subcommands, name ?? '') ? subcommands[name] : null
  if (!subcommand) {
    fail(USAGE)
  }
  return subcommand(subcommandArguments)
}
