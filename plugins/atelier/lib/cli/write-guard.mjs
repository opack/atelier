// Write guard hook (PreToolUse) and its bypass command.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { applyToolEdit, matchesAny, parseFrontMatter, toProjectRelativePath, FIXED_NAMES } from '../common.mjs'
import { locateFile } from '../companion.mjs'
import { decideWrite, stateFileRefusal } from '../write-guard.mjs'
import { canonicalPath, configFile, ignoresCase, registryPath, repositoryRoots, resolveRoots } from './companion-roots.mjs'
import {
  committedFileText,
  configPath,
  findProjectRoot,
  resolveConfig,
  readStandardInput,
  requireConfig,
} from './common.mjs'
import { activeWorkItem } from './identifiers.mjs'

// ---------- Bypass and write guard hook ----------

function bypassPath(projectRoot) {
  return join(projectRoot, '.atelier', 'bypass.json')
}

export function readBypass(projectRoot, branch) {
  const path = bypassPath(projectRoot)
  if (!existsSync(path)) {
    return null
  }
  const bypass = JSON.parse(readFileSync(path, 'utf8'))
  return bypass.branch === branch ? bypass : null
}

export function commandBypass([mode, ...reasonWords]) {
  const projectRoot = findProjectRoot()
  requireConfig(projectRoot)
  const path = bypassPath(projectRoot)
  if (mode === 'off') {
    rmSync(path, { force: true })
    console.log('Débrayage levé.')
    return
  }
  const reason = reasonWords.join(' ').trim()
  if (mode !== 'on' || !reason) {
    console.error('Usage : atelier bypass on <raison> | atelier bypass off')
    process.exit(1)
  }
  mkdirSync(dirname(path), { recursive: true })
  const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: projectRoot, encoding: 'utf8' }).trim()
  writeFileSync(path, JSON.stringify({ branch, reason, at: new Date().toISOString() }, null, 2))
  console.log(`Débrayage actif sur ${branch}. Ajoute « Atelier-Bypass: ${reason} » à chaque commit.`)
}

function denyWrite(reason) {
  console.log(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: reason,
    },
  }))
}

// PreToolUse hook. A failure must not let the write through: in a project using atelier,
// the write is refused with the error.
export function hookGuard() {
  const input = readStandardInput()
  const projectRoot = input.cwd ? findProjectRoot(input.cwd) : findProjectRoot()
  try {
    guardWrite(input, projectRoot)
  } catch (error) {
    const roots = existsSync(configPath(projectRoot)) ? null : resolveRoots(projectRoot)
    if (roots === null || roots.mode === 'companion') {
      // With a companion the configuration is the companion's, when it is known.
      const configName = roots?.atelierRoot ? configFile(roots.atelierRoot) : '.claude/atelier.json'
      denyWrite(`atelier : impossible de vérifier cette écriture (${error.message}). Vérifie ${configName} et .atelier/, ou signale-le à l’utilisateur.`)
    }
  }
}

// Where the file lies: { root, relativePath } (relativePath null outside the roots). With a companion the
// file is located by its canonical path first, so that a link never moves a file from one root to the
// other and the registry and the tool may spell a folder differently. Only when the target lies outside both
// roots is it located as written: a link of the project that leaves the repository is checked as code.
function locate(projectRoot, config, filePath) {
  if (config.mode !== 'companion') {
    return { root: 'code', relativePath: toProjectRelativePath(projectRoot, filePath) }
  }
  const ignoreCase = config.ignoreCase
  const canonical = locateFile({ codeRoot: canonicalPath(projectRoot), atelierRoot: canonicalPath(config.atelierRoot) }, canonicalPath(filePath), ignoreCase)
  if (canonical) return canonical
  const written = locateFile({ codeRoot: resolve(projectRoot), atelierRoot: resolve(config.atelierRoot) }, resolve(filePath), ignoreCase)
  return written ?? { root: 'code', relativePath: null }
}

// The registry of the companions, as written and canonical, and the file as written and canonical.
function registryFiles(filePath) {
  const registry = registryPath()
  return { stateFiles: [registry, canonicalPath(registry)], writtenPaths: [resolve(filePath), canonicalPath(filePath)] }
}

// The root of the git repository of the project, canonical (the project itself outside git).
function repositoryRoot(projectRoot) {
  try {
    const toplevel = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: projectRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
    if (toplevel) return canonicalPath(toplevel)
  } catch {
    // Outside git.
  }
  return canonicalPath(projectRoot)
}

// With an unusable companion: no write in the whole repository, none to the configuration of a candidate
// companion (even to create it), none to the registry. Returns the reason or null.
function unusableCompanionRefusal(projectRoot, roots, filePath) {
  const { stateFiles, writtenPaths } = registryFiles(filePath)
  const ignoreCase = ignoresCase()
  const state = stateFileRefusal({ writtenPaths, stateFiles, ignoreCase })
  if (state) return state
  const blocked = `atelier : ${roots.problem} Aucune écriture n’est possible dans le dépôt tant que le compagnon n’est pas réparé : signale-le à l’utilisateur.`
  const configs = (roots.candidates ?? []).flatMap((path) => [configFile(path), canonicalPath(configFile(path))])
  if (stateFileRefusal({ writtenPaths, stateFiles: configs, ignoreCase })) return blocked
  const inRepository = [resolve(projectRoot), repositoryRoot(projectRoot), canonicalPath(projectRoot), repositoryRoots(projectRoot)?.rootLogical].filter(Boolean)
  const inside = writtenPaths.some((path) => inRepository.some((base) => toProjectRelativePath(base, path) !== null))
  return inside ? blocked : null
}

function guardWrite(input, projectRoot) {
  const { config, roots } = resolveConfig(projectRoot)
  const filePath = input.tool_input?.file_path ?? input.tool_input?.notebook_path
  if (!filePath || (!config && !roots.problem)) {
    return
  }
  if (roots.problem) {
    // An unusable companion: nothing of the repository is written until it is repaired.
    const refusal = unusableCompanionRefusal(projectRoot, roots, filePath)
    if (refusal) denyWrite(refusal)
    return
  }
  const { branch, workItem, candidates } = activeWorkItem(projectRoot, config)
  const fileExists = existsSync(filePath)
  const { root, relativePath } = locate(projectRoot, config, filePath)
  // The spec of a companion is read in the companion; in the project of a companion nothing is a spec.
  const specRoot = config.mode === 'companion' ? config.atelierRoot : projectRoot
  const isSpec = root === (config.mode === 'companion' ? 'atelier' : 'code') && basename(filePath).toLowerCase() === FIXED_NAMES.spec
  const currentText = isSpec && fileExists ? readFileSync(filePath, 'utf8') : null
  const proposedText = isSpec ? applyToolEdit(currentText, input.tool_name, input.tool_input) : null
  let committedText = null
  let committedSpecError = null
  if (isSpec && relativePath !== null && matchesAny(relativePath, [`${config.workItemsDir}/**`], config.ignoreCase)) {
    try {
      committedText = committedFileText(specRoot, relativePath)
    } catch (error) {
      committedSpecError = error.message
    }
  }
  const decision = decideWrite({
    relativePath,
    root,
    toolName: input.tool_name,
    config,
    workItem,
    candidates,
    branch,
    bypass: readBypass(projectRoot, branch),
    ...(config.mode === 'companion' ? registryFiles(filePath) : {}),
    fileExists,
    existingSpec: currentText === null ? null : parseFrontMatter(currentText),
    proposedSpec: proposedText === null ? null : parseFrontMatter(proposedText),
    committedSpec: committedText === null ? null : parseFrontMatter(committedText),
    committedSpecError,
  })
  if (!decision.allowed) {
    denyWrite(decision.reason)
  }
}
