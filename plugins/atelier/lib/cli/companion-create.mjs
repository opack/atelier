// `atelier companion create <place>` and `clone <address> <place>` (FEAT-111): writes the whole skeleton of a new companion in `place`: git
// repository, configuration read on the standard input, folders of the work items and the ADRs with a `.gitkeep`,
// initial commit by explicit paths. A failure leaves the folder empty. Never resolves the active companion.

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { DEFAULT_CONFIG } from '../common.mjs'
import { configFile, skeletonFolders } from '../companion.mjs'
import { maskedAddress } from '../companion-place.mjs'
import { remoteEnv, runGit } from './common.mjs'
import { placementOf } from './companion-place.mjs'
import { projectOfCommand } from './companion-prepare.mjs'
import { canonicalPath } from './companion-roots.mjs'

const USAGE = 'Usage : atelier companion create <emplacement>  (configuration JSON sur l’entrée standard)'
export const CLONE_LIMIT_MS = 60000
const CLONE_USAGE = 'Usage : atelier companion clone <adresse> <emplacement>'
const INITIAL_SUBJECT = 'chore(atelier): install atelier'

function fail(message) {
  console.error(message)
  process.exit(1)
}

function gitOrThrow(directory, gitArguments) {
  const run = spawnSync('git', gitArguments, { cwd: directory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  if (run.status !== 0) throw new Error(`git ${gitArguments[0]} : ${(run.stderr || run.stdout || run.error?.message || '').trim()}`)
}

function emptyOut(place) {
  for (const entry of readdirSync(place)) rmSync(join(place, entry), { recursive: true, force: true, maxRetries: 3 })
}

// A place `atelier companion prepare` would refuse is refused, judged against the main working copy (from a linked
// worktree too), the exclusion included: an unignored place is made ignored by `prepare` first. The hint to run
// `prepare` is given only when the exclusion is the sole obstacle (the place passes once assumed ignored). Outside a
// git repository the place lies outside any project: accepted.
function refuseForbiddenPlace(place) {
  let canonical
  try {
    canonical = canonicalPath(place)
  } catch (error) {
    fail(`Impossible de résoudre le chemin (${place}) : ${error.message} ; rien n’a été écrit.`)
  }
  const { toplevel, layout, main } = projectOfCommand()
  if (!toplevel) return
  if (!layout) fail('Git n’a pas pu décrire le dépôt du projet ; corrige-le puis relance ; rien n’a été écrit.')
  const root = canonicalPath(main ?? toplevel)
  const project = { rootCanonical: root, rootLogical: main ?? toplevel }
  const problem = placementOf(project, place, canonical, layout)
  if (problem === null) return
  const onlyExclusion = placementOf(project, place, canonical, layout, { assumeIgnored: true }) === null
  const hint = onlyExclusion ? ' Lance d’abord `atelier companion prepare <emplacement>`, qui pose l’exclusion.' : ''
  fail(`${problem}${hint} Rien n’a été écrit.`)
}

export function commandCreate(rest) {
  if (rest.length !== 1) fail(USAGE)
  const place = resolve(process.cwd(), rest[0])
  const text = readFileSync(0, 'utf8')
  let config
  try {
    config = JSON.parse(text)
  } catch (error) {
    fail(`La configuration reçue sur l’entrée standard n’est pas du JSON valide (${error.message}) ; rien n’a été écrit.`)
  }
  if (config === null || typeof config !== 'object' || Array.isArray(config)) {
    fail('La configuration reçue doit être un objet JSON ; rien n’a été écrit.')
  }
  const { folders, problem } = skeletonFolders(config, DEFAULT_CONFIG)
  if (problem) fail(`${problem} Rien n’a été écrit.`)
  const existed = existsSync(place)
  if (existed && !statSync(place).isDirectory()) fail(`${place} n’est pas un dossier ; rien n’a été écrit.`)
  refuseForbiddenPlace(place)
  if (existed && readdirSync(place).length > 0) fail(`Le dossier ${place} n’est pas vide : la création d’un compagnon exige un dossier vide ; rien n’a été écrit.`)
  try {
    mkdirSync(place, { recursive: true })
    const files = [configFile(place), ...folders.map((folder) => join(place, ...folder.split('/'), '.gitkeep'))]
    gitOrThrow(place, ['init', '-q'])
    mkdirSync(dirname(configFile(place)), { recursive: true })
    writeFileSync(configFile(place), text)
    for (const file of files.slice(1)) {
      mkdirSync(join(file, '..'), { recursive: true })
      writeFileSync(file, '')
    }
    const paths = files.map((file) => relative(place, file).split(/[\\/]/).join('/'))
    gitOrThrow(place, ['add', '--', ...paths])
    gitOrThrow(place, ['commit', '-q', '-m', INITIAL_SUBJECT, '--only', '--', ...paths])
  } catch (error) {
    let left
    try {
      emptyOut(place)
      left = 'Le dossier a été laissé vide.'
    } catch (cleanup) {
      left = `Le nettoyage a échoué (${cleanup.message}) : des fichiers peuvent rester dans ${place}, à supprimer à la main.`
    }
    fail(`Création du compagnon impossible dans ${place} : ${error.message}. ${left}`)
  }
  console.log(`Compagnon créé : ${place}`)
}

// ---------- Cloning an existing companion ----------

function quoted(text) {
  return /\s/.test(text) ? `"${text}"` : text
}

// Message of a failed clone: the reason, the state of the place and the `git clone` to run by hand, on one line; the
// credentials of the address never appear.
function cloneFailure(address, place, reason, left) {
  const manual = `git clone ${quoted(maskedAddress(address))} ${quoted(place)}`
  return `Clonage du compagnon impossible : ${maskedAddress(reason)}${left ? ` ${left}` : ''} À faire à la main (avec tes identifiants si l’adresse en demande) : ${manual}`
}

// Empties `place`, checked empty (or absent) before the clone; returns the sentence that tells what is left.
function emptyClone(place) {
  try {
    if (existsSync(place)) emptyOut(place)
    return 'Le dossier a été laissé vide.'
  } catch (cleanup) {
    return `Le nettoyage a échoué (${cleanup.message}) : des fichiers peuvent rester dans ${place}, à supprimer à la main.`
  }
}

// Clones `address` into `place` (verified empty or absent by the caller) with no prompt and within `limitMs`; the
// clone must hold `.claude/atelier.json`. Returns null on success, else the message of the failure, the place emptied.
export function cloneCompanion(address, place, { limitMs = CLONE_LIMIT_MS } = {}) {
  const env = remoteEnv(process.cwd(), { bounded: true })
  try {
    mkdirSync(place, { recursive: true })
  } catch (error) {
    return cloneFailure(address, place, `${place} ne peut pas être créé (${error.message}).`, '')
  }
  const result = runGit(process.cwd(), ['clone', '-q', '--', address, place], { env, timeout: limitMs })
  if (result.status === 0) {
    if (existsSync(configFile(place))) return null
    const left = emptyClone(place)
    return cloneFailure(address, place, `le dépôt cloné n’a pas de ${relative(place, configFile(place)).split(/[\\/]/).join('/')} : ce n’est pas un compagnon atelier.`, left)
  }
  let reason
  if (result.error?.code === 'ETIMEDOUT') reason = `délai de ${limitMs / 1000} s dépassé.`
  else if (result.error?.code === 'ENOENT') reason = 'git est introuvable.'
  else if (result.error) reason = result.error.message
  else reason = (result.stderr || result.stdout || 'git a échoué').trim()
  return cloneFailure(address, place, reason.endsWith('.') ? reason : `${reason}.`, emptyClone(place))
}

export function commandClone(rest) {
  if (rest.length !== 2) fail(CLONE_USAGE)
  const [address] = rest
  const place = resolve(process.cwd(), rest[1])
  const existed = existsSync(place)
  if (existed && !statSync(place).isDirectory()) fail(`${place} n’est pas un dossier ; rien n’a été écrit.`)
  refuseForbiddenPlace(place)
  if (existed && readdirSync(place).length > 0) {
    fail(cloneFailure(address, place, `le dossier ${place} n’est pas vide : le clonage exige un dossier vide ; rien n’a été écrit.`, ''))
  }
  const message = cloneCompanion(address, place, { limitMs: CLONE_LIMIT_MS })
  if (message !== null) fail(message)
  console.log(`Compagnon cloné : ${place}. Enregistre-le avec \`atelier companion register ${quoted(place)}\`.`)
}
