// `atelier companion prepare [<place>]` (FEAT-111): creates the place of a companion and, when it lies in the
// project's tree and no exclusion that does not depend on the branch covers it, lays one anchored line in the exclude
// file shared by the working copies. Prints the prepared path as the last line of its output.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { insideTree, withExcludeLine } from '../companion.mjs'
import { anchoredExcludeLine, defaultCompanionPlace, mainCopyOf } from '../companion-place.mjs'
import { gitText, ignoredByGit, placementOf, repositoryLayout } from './companion-place.mjs'
import { canonicalPath, ignoresCase } from './companion-roots.mjs'
import { findProjectRoot } from './common.mjs'

const USAGE = 'Usage : atelier companion prepare [<emplacement>]'

function fail(message) {
  console.error(message)
  process.exit(1)
}

// The folder as a git pathspec relative to the root, forward slashes.
function relativeFolder(rootCanonical, canonical) {
  return relative(rootCanonical, canonical).split(sep).join('/')
}

// Whether the folder is ignored by a source that does not depend on the branch: the exclude file shared by the working
// copies or the global exclusion. A `.gitignore` of the project (a file of its tree, outside the common git folder, the
// nested ones included) does not count. null when git could not say.
function excludedOutsideProject(rootCanonical, canonical, layout) {
  let output
  try {
    // `--stdin -z`: `<source> NUL <line> NUL <pattern> NUL <path> NUL`, paths never quoted; nothing when no pattern matches.
    output = execFileSync('git', ['check-ignore', '-v', '-z', '--stdin'], { cwd: rootCanonical, input: `./${relativeFolder(rootCanonical, canonical)}/\0`, encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] })
  } catch (error) {
    return error.status === 1 ? false : null
  }
  if (output === '') return false
  const [source, , pattern] = output.split('\0')
  if (pattern === undefined) return null
  if (pattern.startsWith('!')) return false
  let resolved
  try {
    resolved = canonicalPath(resolve(rootCanonical, source))
  } catch {
    return null
  }
  const ignoreCase = ignoresCase()
  const inProject = insideTree(rootCanonical, resolved, ignoreCase) && !insideTree(layout.commonDirectory, resolved, ignoreCase)
  return !inProject
}

// Lays `line` in the shared exclude file of `rootCanonical`, then checks that the folder is ignored. Returns
// { problem } (nothing is left laid) or { undo, laid } (`undo` puts the file back as it was; `laid`: the line was
// written, not already there).
function layExclusion(rootCanonical, canonical, line) {
  const output = gitText(rootCanonical, ['rev-parse', '--git-path', 'info/exclude'])
  if (!output) return { problem: 'Git n’a pas pu dire où est son fichier d’exclusion ; rien n’a été écrit.' }
  const file = resolve(rootCanonical, output)
  const before = existsSync(file) ? readFileSync(file, 'utf8') : null
  const after = withExcludeLine(before, line)
  const undo = () => {
    if (before === null) rmSync(file, { force: true })
    else writeFileSync(file, before)
  }
  if (after !== before) {
    try {
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, after)
    } catch (error) {
      try {
        undo()
      } catch {
        // Best effort.
      }
      return { problem: `Impossible d’écrire la ligne d’exclusion (${error.message}) ; rien n’a été écrit.` }
    }
  }
  const held = ignoredByGit(rootCanonical, canonical)
  if (held === true) return { undo, laid: after !== before }
  undo()
  if (held === null) return { problem: 'Git n’a pas répondu quand il a fallu vérifier l’exclusion posée ; rien n’a été écrit.' }
  return { problem: `La ligne d’exclusion de ${canonical} n’exclurait pas le dossier (une règle « !… » du projet le réinclut, ou son nom contient un caractère que la ligne ne peut pas exclure) : choisis un autre emplacement ; rien n’a été écrit.` }
}

// The project the command runs from: { toplevel, layout, main } (`main`: the main working copy, null for a bare
// repository; the project is the main working copy, from a linked worktree too). `toplevel` is null outside a git
// repository; `layout` is null when git cannot describe it.
export function projectOfCommand() {
  const toplevel = gitText(findProjectRoot(), ['rev-parse', '--show-toplevel'])
  if (!toplevel) return { toplevel: null, layout: null, main: null }
  const layout = repositoryLayout(canonicalPath(toplevel))
  return { toplevel, layout, main: layout ? mainCopyOf(layout) : null }
}

export function commandPrepare(rest) {
  if (rest.length > 1) fail(USAGE)
  const { toplevel, layout, main } = projectOfCommand()
  if (!toplevel) fail('Le dossier du projet n’est pas un dépôt git : lance la commande depuis le dépôt du projet.')
  if (!layout) fail('Git n’a pas pu décrire le dépôt du projet ; corrige-le puis relance.')
  if (rest.length === 0 && main === null) {
    fail('Aucun emplacement par défaut : le dépôt n’a pas de copie principale (dépôt nu). Donne un emplacement : `atelier companion prepare <emplacement>`.')
  }
  const rootCanonical = canonicalPath(main ?? toplevel)
  const written = rest.length === 0 ? defaultCompanionPlace(main) : resolve(process.cwd(), rest[0])
  let canonical
  try {
    canonical = canonicalPath(written)
  } catch (error) {
    fail(`Impossible de résoudre le chemin (${written}) : ${error.message} ; rien n’a été écrit.`)
  }
  // A place that exists without being a folder is refused before anything is written.
  let existing = null
  try {
    existing = statSync(written)
  } catch {
    // Missing (or not reachable): the creation below tells.
  }
  if (existing !== null && !existing.isDirectory()) fail(`${written} existe et n’est pas un dossier ; rien n’a été écrit.`)
  const problem = placementOf({ rootCanonical, rootLogical: main ?? toplevel }, written, canonical, layout, { assumeIgnored: true })
  if (problem !== null) fail(`${problem} Rien n’a été écrit.`)
  let laid = null
  if (insideTree(rootCanonical, canonical, ignoresCase())) {
    if (/[*?[\\]/.test(relativeFolder(rootCanonical, canonical))) {
      fail(`Le chemin ${canonical} contient un caractère de motif (* ? [ \\) que la ligne d’exclusion ne peut pas protéger : choisis un emplacement sans caractère spécial ; rien n’a été écrit.`)
    }
    const covered = excludedOutsideProject(rootCanonical, canonical, layout)
    if (covered === null) fail('Git n’a pas pu dire si l’emplacement est exclu ; rien n’a été écrit.')
    if (!covered) {
      laid = layExclusion(rootCanonical, canonical, anchoredExcludeLine(rootCanonical, canonical))
      if (laid.problem) fail(laid.problem)
    }
  }
  try {
    mkdirSync(written, { recursive: true })
  } catch (error) {
    try {
      laid?.undo()
    } catch {
      // Best effort.
    }
    fail(`Impossible de créer ${written} (${error.message}) ; ${laid?.laid ? 'la ligne d’exclusion posée a été retirée' : 'rien n’a été écrit'}.`)
  }
  console.log(written)
}
