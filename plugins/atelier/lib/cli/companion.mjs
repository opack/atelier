// Companion repository (FEAT-52): registry file and `atelier companion` commands.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { isWithin, mergeRegistry } from '../companion.mjs'
import { canonicalPath, ignoresCase, readRegistry, registryPath, repositoryKeys } from './companion-roots.mjs'
import { findProjectRoot, gitOutput } from './common.mjs'

const USAGE = 'Usage : atelier companion register <chemin-du-compagnon>'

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
    const base = isWithin(canonicalRoot, canonicalDirectory, ignoresCase()) ? resolve(root, relative(canonicalRoot, canonicalDirectory)) : directory
    companion = resolve(base, companionArgument)
    projectRoot = canonicalPath(toplevel)
    canonicalCompanion = canonicalPath(companion)
  } catch (error) {
    fail(`Impossible de résoudre le chemin (${companionArgument}) : ${error.message} ; rien n’a été écrit.`)
  }
  if (isWithin(projectRoot, canonicalCompanion, ignoresCase()) || isWithin(canonicalCompanion, projectRoot, ignoresCase())) {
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
