// `atelier companion create <place>` (FEAT-111): writes the whole skeleton of a new companion in `place`: git
// repository, configuration read on the standard input, folders of the work items and the ADRs with a `.gitkeep`,
// initial commit by explicit paths. A failure leaves the folder empty. Never resolves the active companion.

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { DEFAULT_CONFIG } from '../common.mjs'
import { configFile, skeletonFolders } from '../companion.mjs'
import { placementOf } from './companion-place.mjs'
import { projectOfCommand } from './companion-prepare.mjs'
import { canonicalPath } from './companion-roots.mjs'

const USAGE = 'Usage : atelier companion create <emplacement>  (configuration JSON sur l’entrée standard)'
const INITIAL_SUBJECT = 'chore(atelier): install atelier'

function fail(message) {
  console.error(message)
  process.exit(1)
}

function runGit(directory, gitArguments) {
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
  const hint = onlyExclusion ? ' Si l’emplacement est dans l’arbre du projet, `atelier companion prepare <emplacement>` le rend ignoré.' : ''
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
  if (existed && readdirSync(place).length > 0) fail(`Le dossier ${place} n’est pas vide : la création d’un compagnon exige un dossier vide ; rien n’a été écrit.`)
  refuseForbiddenPlace(place)
  try {
    mkdirSync(place, { recursive: true })
    const files = [configFile(place), ...folders.map((folder) => join(place, ...folder.split('/'), '.gitkeep'))]
    runGit(place, ['init', '-q'])
    mkdirSync(dirname(configFile(place)), { recursive: true })
    writeFileSync(configFile(place), text)
    for (const file of files.slice(1)) {
      mkdirSync(join(file, '..'), { recursive: true })
      writeFileSync(file, '')
    }
    const paths = files.map((file) => relative(place, file).split(/[\\/]/).join('/'))
    runGit(place, ['add', '--', ...paths])
    runGit(place, ['commit', '-q', '-m', INITIAL_SUBJECT, '--only', '--', ...paths])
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
