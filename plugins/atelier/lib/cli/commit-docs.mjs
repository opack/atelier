// `atelier commit-docs <ID> '<description>' <file>…` (FEAT-52): commits the named documents of a work
// item in the repository that holds them, and in a companion pushes the current branch without ever
// waiting for credentials. Reads the disk and git.

import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { atelierRootOf, DEFAULT_CONFIG, FIXED_NAMES } from '../common.mjs'
import { isWithin } from '../companion.mjs'
import { buildCommitSubject, resolveTemplate } from '../conventions.mjs'
import { pushRemote } from '../commit-docs.mjs'
import { canonicalPath, ignoresCase } from './companion-roots.mjs'
import { findProjectRoot, gitOutput, requireConfig } from './common.mjs'
import { currentBranch, findWorkItemDirectory } from './identifiers.mjs'

const USAGE = 'Usage : atelier commit-docs <ID> <description> <fichier-du-chantier-ou-adr>…'
const PUSH_LIMIT_MS = 8000
// Everything that could make git wait for an answer is switched off.
const NO_PROMPT_ENV = { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_ASKPASS: '', SSH_ASKPASS: '' }

function fail(message) {
  console.error(message)
  process.exit(1)
}

// Runs git without a prompt; stdin ignored.
function runGit(directory, gitArguments, { env = {}, timeout } = {}) {
  return spawnSync('git', gitArguments, { cwd: directory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env }, timeout, killSignal: 'SIGKILL' })
}

// Whether `path` is in the index or in the difference between the index and HEAD (a staged deletion).
function isKnownToGit(directory, path) {
  const inIndex = runGit(directory, ['ls-files', '-z', '--', path]).stdout
  return Boolean(inIndex) || Boolean(runGit(directory, ['diff', '--cached', '--name-only', '-z', '--', path]).stdout)
}

function pushCompanion(atelierRoot) {
  const branch = currentBranch(atelierRoot)
  const remotes = (gitOutput(atelierRoot, ['remote']) ?? '').split('\n').filter(Boolean)
  if (remotes.length === 0) return
  if (!branch || branch === 'HEAD') {
    console.warn('Avertissement : le compagnon est en HEAD détaché : rien n’a été poussé.')
    return
  }
  const tracked = gitOutput(atelierRoot, ['config', '--get', `branch.${branch}.remote`])
  const remote = pushRemote({ tracked, remotes })
  if (remote === null) {
    console.warn(`Avertissement : plusieurs remotes sans « origin » ni remote suivi par ${branch} : rien n’a été poussé.`)
    return
  }
  const env = { ...NO_PROMPT_ENV }
  // The user's own ssh settings win; otherwise keep the companion's core.sshCommand and only add BatchMode.
  if (!process.env.GIT_SSH_COMMAND && !process.env.GIT_SSH) {
    const configured = gitOutput(atelierRoot, ['config', '--get', 'core.sshCommand'])
    env.GIT_SSH_COMMAND = `${configured || 'ssh'} -o BatchMode=yes`
  }
  const result = runGit(atelierRoot, ['push', remote, branch], { env, timeout: PUSH_LIMIT_MS })
  if (result.status === 0) return
  const reason = result.error ? `délai de ${PUSH_LIMIT_MS / 1000} s dépassé ou git indisponible` : (result.stderr || '').trim()
  console.warn(`Avertissement : le push de ${branch} vers ${remote} a échoué, le commit reste local (${reason}).`)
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
  for (const path of paths) {
    if (!bases.some((base) => isWithin(base, canonicalPath(path), ignoresCase()))) {
      fail(`${path} est hors du dossier du chantier ${id} (${directory}) et du dossier des ADR (${adrDirectory}) : seuls les documents du chantier et les ADR se commitent par cette commande.`)
    }
  }
  const companion = config.mode === 'companion'
  // A companion has no convention of its own to follow: its subjects are always the same.
  const resolved = resolveTemplate(companion ? DEFAULT_CONFIG : config, 'commitFormat')
  if (resolved.error) fail(resolved.error)
  const subject = buildCommitSubject(resolved.template, { prefix: FIXED_NAMES.commitPrefix, scope: FIXED_NAMES.commitScope, id, description })
  if (subject.error) fail(subject.error)
  const added = runGit(atelierRoot, ['add', '-A', '--', ...paths])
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
  if (companion) pushCompanion(atelierRoot)
}
