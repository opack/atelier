// `atelier commit-docs <ID> '<description>' <file>…` (FEAT-52): commits the named documents of a work
// item in the repository that holds them, and in a companion pushes the current branch without ever
// waiting for credentials. Reads the disk and git.

import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { atelierRootOf, DEFAULT_CONFIG, FIXED_NAMES, parseFrontMatter } from '../common.mjs'
import { isWithin } from '../companion.mjs'
import { buildCommitSubject, resolveTemplate } from '../conventions.mjs'
import { lengthWarnings, WORD_LIMITS } from '../document-length.mjs'
import { parentsOf, parseRelations } from '../relations.mjs'
import { pushPlan } from '../remote.mjs'
import { remoteOfBranch, remotesOf } from './remote.mjs'
import { canonicalPath, ignoresCase } from './companion-roots.mjs'
import { findProjectRoot, PUSH_LIMIT_MS, remoteEnv, requireConfig, runGit } from './common.mjs'
import { currentBranch, findWorkItemDirectory } from './identifiers.mjs'
import { workItemIndex } from './relations.mjs'

const USAGE = 'Usage : atelier commit-docs <ID> <description> <fichier-du-chantier-ou-adr>…'

function fail(message) {
  console.error(message)
  process.exit(1)
}

function isInIndex(directory, path) {
  return Boolean(runGit(directory, ['ls-files', '-z', '--', path]).stdout)
}

// Whether `path` is in the index, in HEAD (a committed file moved away, or a deletion already staged).
function isKnownToGit(directory, path) {
  return isInIndex(directory, path) || Boolean(runGit(directory, ['ls-tree', '-r', '--name-only', '-z', 'HEAD', '--', path]).stdout)
}

function pushCompanion(atelierRoot) {
  const head = currentBranch(atelierRoot)
  const branch = head && head !== 'HEAD' ? head : null
  const remotes = remotesOf(atelierRoot)
  const { remote } = remoteOfBranch(atelierRoot, branch, remotes)
  const plan = pushPlan({ branch, remotes, remote, companion: true })
  if (!plan.args) {
    if (plan.reason === 'detached') console.warn('Avertissement : le compagnon est en HEAD détaché : rien n’a été poussé.')
    else if (plan.reason === 'remote-unchosen') console.warn(`Avertissement : dans le dépôt compagnon, ${plan.message}. Rien n’a été poussé.`)
    return
  }
  const env = remoteEnv(atelierRoot)
  const result = runGit(atelierRoot, plan.args, { env, timeout: PUSH_LIMIT_MS })
  if (result.status === 0) return
  const reason = result.error ? `délai de ${PUSH_LIMIT_MS / 1000} s dépassé ou git indisponible` : (result.stderr || '').trim()
  console.warn(`Avertissement : le push de ${branch} vers ${remote} a échoué, le commit reste local (${reason}).`)
}

// Header of the spec of the work item in `directory`, empty when it has no spec.
function specDataOf(directory) {
  const specPath = join(directory, FIXED_NAMES.spec)
  return existsSync(specPath) ? parseFrontMatter(readFileSync(specPath, 'utf8')).data : {}
}

// The `plan.md` of the parent EPIC of the work item `id` (FEAT-108), the only file of another work item
// that is accepted: the lot written by `atelier epic-lot` goes in the commit of the child. Null when the
// child has no parent or the parent has no folder here.
function parentPlanPath(projectRoot, config, id, directory) {
  const own = parseRelations(specDataOf(directory)).parent
  const [parentId] = parentsOf(workItemIndex(projectRoot, config), id, own)
  const parentDirectory = parentId ? findWorkItemDirectory(projectRoot, config, parentId) : null
  return parentDirectory ? join(parentDirectory, FIXED_NAMES.plan) : null
}

// Warns about the documents of the folder of the work item named among `paths` and longer than their limit,
// changed or not; a deleted one is left out. Never fails the command.
function warnLongDocuments(directory, paths) {
  const named = new Set(paths.map(canonicalPath))
  const documents = Object.keys(WORD_LIMITS)
    .map((name) => ({ name, path: join(directory, name) }))
    .filter(({ path }) => named.has(canonicalPath(path)) && existsSync(path))
    .map(({ name, path }) => ({ name, text: readFileSync(path, 'utf8') }))
  for (const line of lengthWarnings(documents, specDataOf(directory))) console.warn(line)
}

export function commandCommitDocs([id, description, ...files]) {
  if (!id || !description || files.length === 0) fail(USAGE)
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const atelierRoot = atelierRootOf(projectRoot, config)
  const directory = findWorkItemDirectory(projectRoot, config, id)
  if (!directory) fail(`Chantier ${id} introuvable dans ${atelierRoot}.`)
  // Allowed: the folder of the work item and the folder of the ADRs (adrDir, under the atelier root).
  const adrDirectory = resolve(atelierRoot, config.adrDir)
  const bases = [canonicalPath(directory), canonicalPath(adrDirectory)]
  const paths = files.map((file) => resolve(process.cwd(), file))
  let parentPlan
  for (const path of paths) {
    if (bases.some((base) => isWithin(base, canonicalPath(path), ignoresCase()))) continue
    if (parentPlan === undefined) parentPlan = parentPlanPath(projectRoot, config, id, directory)
    if (parentPlan && canonicalPath(path) === canonicalPath(parentPlan)) continue
    fail(`${path} est hors du dossier du chantier ${id} (${directory}) et du dossier des ADR (${adrDirectory}) : seuls les documents du chantier, les ADR et le plan de son EPIC parent se commitent par cette commande.`)
  }
  const companion = config.mode === 'companion'
  // A companion has no convention of its own to follow: its subjects are always the same.
  const resolved = resolveTemplate(companion ? DEFAULT_CONFIG : config, 'commitFormat')
  if (resolved.error) fail(resolved.error)
  const subject = buildCommitSubject(resolved.template, { prefix: FIXED_NAMES.commitPrefix, scope: FIXED_NAMES.commitScope, id, description })
  if (subject.error) fail(subject.error)
  // `git add -A` fails on a path that is neither on the disk nor in the index (already staged away, or moved
  // out of HEAD's place): `git commit --only` below still takes it into account when HEAD has it.
  const present = paths.filter((path) => existsSync(path) || isInIndex(atelierRoot, path))
  const added = present.length === 0 ? { status: 0 } : runGit(atelierRoot, ['add', '-A', '--', ...present])
  // A path known neither to the index nor to HEAD (a never committed file that was moved away) has nothing to
  // commit and would make `git commit -- <path>` fail.
  const known = added.status === 0 ? paths.filter((path) => isKnownToGit(atelierRoot, path)) : paths
  if (added.status === 0 && (known.length === 0 || runGit(atelierRoot, ['diff', '--cached', '--quiet', '--', ...known]).status === 0)) {
    fail(`Rien à commiter : les fichiers nommés n’ont pas changé dans ${atelierRoot}.`)
  }
  const committed = added.status === 0 ? runGit(atelierRoot, ['commit', '-q', '-m', subject.value, '--only', '--', ...known]) : added
  if (committed.status !== 0) {
    const output = (committed.stderr || committed.stdout || committed.error?.message || '').trim()
    // Put our own advice before git's: another session may hold the lock, so removing it blindly is unsafe.
    if (output.includes('index.lock')) {
      fail(`Le dépôt ${atelierRoot} est verrouillé par une autre opération git (index.lock) : réessaie dans un instant ; ne supprime le verrou que si aucune autre session git n’est en cours.\n${output}`)
    }
    fail(`Commit impossible dans ${atelierRoot} : ${output}`)
  }
  console.log(`Commit : ${subject.value}`)
  warnLongDocuments(directory, paths)
  if (companion) pushCompanion(atelierRoot)
}
