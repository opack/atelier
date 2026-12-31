// Companion repository (FEAT-52): the key of a git remote and the registry that maps keys to companion paths.
// Pure functions; reading the registry and resolving the roots live in cli/companion-roots.mjs, the commands in cli/companion.mjs.

import { isAbsolute, join, relative, sep } from 'node:path'

const URL_SCHEME = /^([a-z][a-z0-9+.-]*):\/\//i
const SCP_LIKE = /^(?:[^@/\s]+@)?([^/:\s]+):(.+)$/

// Lowercases and strips the trailing slashes and `.git` of a repository path; null when nothing is left.
function normalizeRepositoryPath(path) {
  const cleaned = path.replace(/^\/+/, '').replace(/\/+$/, '').replace(/\.git$/i, '').replace(/\/+$/, '').toLowerCase()
  return cleaned === '' ? null : cleaned
}

// `host/path` of a remote URL, in lowercase, without scheme, credentials, port, `.git` nor trailing slash;
// null when the remote is a local path (no key) or not understood.
export function remoteKey(url) {
  const text = String(url ?? '').trim()
  if (text === '' || /^[a-z]:[\\/]/i.test(text) || /^[\\/]{2}/.test(text) || /^[\\/.]/.test(text) || text.startsWith('~')) {
    return null
  }
  let host
  let path
  const scheme = URL_SCHEME.exec(text)
  if (scheme) {
    if (scheme[1].toLowerCase() === 'file') {
      return null
    }
    const rest = text.slice(scheme[0].length)
    const slash = rest.indexOf('/')
    if (slash === -1) {
      return null
    }
    const authority = rest.slice(0, slash)
    host = authority.slice(authority.lastIndexOf('@') + 1).replace(/:\d*$/, '')
    path = rest.slice(slash)
  } else {
    const scp = SCP_LIKE.exec(text)
    if (!scp) {
      return null
    }
    ;[, host, path] = scp
  }
  const repositoryPath = normalizeRepositoryPath(path)
  // A host or path still holding credentials (malformed URL) must never leak into a key.
  if (host === '' || /[@:]/.test(host) || repositoryPath === null || /[@:]/.test(repositoryPath)) {
    return null
  }
  return `${host.toLowerCase()}/${repositoryPath}`
}

// Parses the registry text: a flat JSON object { key: absolute path }. An absent registry (null) is empty.
// Throws on invalid JSON or on any other shape: a broken registry is never read as empty.
export function parseRegistry(text) {
  if (text === null || text === undefined) {
    return {}
  }
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('le registre des compagnons n’est pas du JSON valide')
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data) || !Object.values(data).every((value) => typeof value === 'string')) {
    throw new Error('le registre des compagnons doit être un objet associant des clés de remote à des chemins')
  }
  return data
}

// Registry with each of `keys` pointing to `path`; the other entries are kept.
export function mergeRegistry(entries, keys, path) {
  const merged = { ...entries }
  for (const key of keys) {
    merged[key] = path
  }
  return merged
}

// ---------- The two roots ----------

// True when `inner` is `outer` or lies inside it (paths already canonical); `ignoreCase` where the
// file system usually ignores it.
export function isWithin(outer, inner, ignoreCase = false) {
  const normalize = (path) => (ignoreCase ? path.toLowerCase() : path)
  const path = relative(normalize(outer), normalize(inner))
  const within = path === '' || (path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path))
  // `relative` ignores case on Windows: the prefix must also match exactly when case counts.
  return within && (ignoreCase || inner.slice(0, outer.length) === outer)
}

// True when `path` lies strictly inside the project's tree `root` (both canonical): inside it, and not the root
// itself. The single rule shared by registration, root collection and resolution (FEAT-111).
export function insideTree(root, path, ignoreCase = false) {
  return isWithin(root, path, ignoreCase) && !isWithin(path, root, ignoreCase)
}

// Which root holds a file: { root: 'code' | 'atelier', relativePath } (forward slashes), or null outside
// both. `roots` = { codeRoot, atelierRoot }; the paths are absolute and canonical (links resolved).
export function locateFile({ codeRoot, atelierRoot }, filePath, ignoreCase = false) {
  // A companion inside the project's tree is tested first: its files are atelier documents, not code (FEAT-111).
  const nested = typeof codeRoot === 'string' && typeof atelierRoot === 'string' && insideTree(codeRoot, atelierRoot, ignoreCase)
  const order = nested ? [['atelier', atelierRoot], ['code', codeRoot]] : [['code', codeRoot], ['atelier', atelierRoot]]
  for (const [root, base] of order) {
    if (typeof base === 'string' && isWithin(base, filePath, ignoreCase)) {
      const rest = filePath.slice(base.length).replace(/^[\\/]+/, '')
      return { root, relativePath: rest.split(sep).join('/') }
    }
  }
  return null
}

// The configuration file of a root (project or companion).
export function configFile(root) {
  return join(root, '.claude', 'atelier.json')
}

// Companion paths without aliases (several keys, or several spellings of one folder lead to the same
// companion): the first path of each canonical path (`states[path].canonical`, the path itself when unknown).
export function distinctCompanions(paths, states = {}) {
  const distinct = []
  for (const path of paths) {
    const identity = states[path]?.canonical ?? path
    if (!distinct.some((other) => (states[other]?.canonical ?? other) === identity)) distinct.push(path)
  }
  return distinct
}

// The roots of a command, from what the disk and git said (all gathered by cli/companion-roots.mjs):
// - `hasProjectConfig`: the project holds `.claude/atelier.json` (mode `project`, roots merged; the
//   registry only serves `ignoredCompanion`, and a registry that cannot be read blocks nothing);
// - `keys`: the keys of every remote of the code repository; none, and atelier stays silent (mode null);
// - `registry` (key → path) or `registryError` (message), read only when keys exist;
// - `states`: path → { exists, isGit, hasConfig, canonical } of each candidate companion
//   (`canonical`: the path with links resolved, or null when it cannot be; `placementProblem`: why its place is
//   forbidden, from companion-place.mjs; `registerProposal`: the folder to register when it is not found);
// - `repository`: { codeCanonical, rootCanonical, rootLogical } the code root and the git root of the
//   code repository (canonical), and the git root written as the code root is (null when unknown);
// - `ignoreCase`: paths compare without case.
// Returns { mode: 'project' | 'companion' | null, atelierRoot, problem, ignoredCompanion, companionPaths }; a problem is
// a message for the user that names the paths involved (mode `companion`, atelierRoot null). `companionPaths`
// (mode `companion` only) are the companion paths the registry gives for the remotes, usable or not.
// `registryError` is also returned in project mode (the session start reports it, nothing is blocked).
export function decideRoots({ codeRoot, hasProjectConfig, keys = [], registry = {}, registryError = null, states = {}, repository = null, ignoreCase = false }) {
  const found = registryError ? [] : [...new Set(keys.filter((key) => Object.hasOwn(registry, key)).map((key) => registry[key]))]
  if (hasProjectConfig) {
    return { mode: 'project', atelierRoot: codeRoot, problem: null, ignoredCompanion: found[0] ?? null, registryError }
  }
  if (keys.length === 0) {
    return { mode: null, atelierRoot: null, problem: null, ignoredCompanion: null, registryError: null }
  }
  const outcome = (problem, atelierRoot = null) => ({ mode: 'companion', atelierRoot, problem, ignoredCompanion: null, registryError, companionPaths: found })
  if (registryError) {
    return outcome(`Registre des compagnons illisible : ${registryError}`)
  }
  if (found.length === 0) {
    return { mode: null, atelierRoot: null, problem: null, ignoredCompanion: null, registryError: null }
  }
  const relative = found.find((path) => !isAbsolute(path))
  if (relative !== undefined) {
    return outcome(`Chemin non absolu dans le registre des compagnons : ${relative}. Écris un chemin absolu.`)
  }
  const distinct = distinctCompanions(found, states)
  if (distinct.length > 1) {
    return outcome(`Les remotes du dépôt mènent à des compagnons différents : ${distinct.join(' et ')}. Garde une seule entrée dans le registre des compagnons.`)
  }
  const [path] = distinct
  const state = states[path] ?? {}
  // The settings of the working copy are read where Claude is launched: it must be the git root.
  if (repository && !(isWithin(repository.rootCanonical, repository.codeCanonical, ignoreCase) && isWithin(repository.codeCanonical, repository.rootCanonical, ignoreCase))) {
    return outcome(`Claude est lancé dans un sous-dossier (${codeRoot}) : lance-le à la racine du dépôt (${repository.rootLogical}) pour utiliser le compagnon.`)
  }
  // Where the companion may live (FEAT-111): judged by cli/companion-place.mjs on the facts of git and the disk.
  if (state.placementProblem) {
    return outcome(state.placementProblem)
  }
  if (!state.exists) {
    const proposal = state.registerProposal ? ` Si c’est le compagnon de ce projet, enregistre-le : \`atelier companion register "${state.registerProposal}"\`.` : ''
    return outcome(`Le compagnon ${path} est introuvable : le dossier n’existe pas. Clone-le ou corrige le registre des compagnons.${proposal}`)
  }
  if (!state.isGit) {
    return outcome(`Le compagnon ${path} n’est pas un dépôt git. Corrige le registre des compagnons.`)
  }
  if (!state.hasConfig) {
    return outcome(`Le compagnon ${path} n’a pas de .claude/atelier.json : crée-le (l’agent ne peut pas l’écrire) ou retire son entrée du registre des compagnons, puis lance /atelier:init.`)
  }
  return { mode: 'companion', atelierRoot: path, problem: null, ignoredCompanion: null, registryError: null, companionPaths: found }
}

// The spellings of the git exclusion of `.atelier/` that mean the same thing.
const ATELIER_EXCLUDE_FORMS = ['.atelier/', '/.atelier/', '.atelier', '/.atelier']

function equivalentLines(line) {
  return line === '.atelier/' ? ATELIER_EXCLUDE_FORMS : [line]
}

// Whether the exclude file text (or null) holds `line`, in any equivalent spelling.
function hasExcludeLine(text, line) {
  const forms = equivalentLines(line)
  return (text ?? '').split('\n').some((entry) => forms.includes(entry.trimEnd()))
}

// Whether the exclude file text (or null) excludes `.atelier/`, in any equivalent spelling.
export function excludesAtelier(text) {
  return hasExcludeLine(text, '.atelier/')
}

// The exclude file text with `line` added once (equivalent spellings count); null text is empty.
export function withExcludeLine(text, line) {
  if (hasExcludeLine(text, line)) {
    return text
  }
  const current = text ?? ''
  return `${current}${current === '' || current.endsWith('\n') ? '' : '\n'}${line}\n`
}

// What is wrong with the parsed local settings (null: usable): the root, `permissions` and
// `additionalDirectories` must have the shape Claude Code reads.
export function settingsProblem(settings) {
  const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
  if (!isObject(settings)) return 'la racine doit être un objet'
  if (settings.permissions !== undefined && !isObject(settings.permissions)) return '« permissions » doit être un objet'
  const directories = settings.permissions?.additionalDirectories
  if (directories !== undefined && !(Array.isArray(directories) && directories.every((path) => typeof path === 'string'))) {
    return '« permissions.additionalDirectories » doit être une liste de chemins'
  }
  return null
}

// The settings with `path` among the additional directories, the other settings kept; unchanged
// (same object) when it is already there.
export function withAdditionalDirectory(settings, path) {
  const directories = settings.permissions?.additionalDirectories ?? []
  if (directories.includes(path)) {
    return settings
  }
  return { ...settings, permissions: { ...settings.permissions, additionalDirectories: [...directories, path] } }
}

// Whether the working copy is configured for the companion: `.atelier/` excluded by git and the
// companion among the additional directories of `.claude/settings.local.json` (parsed, or null).
// With settings versioned by the client's repository (`settingsVersioned`) atelier never writes them:
// the exclusion alone makes the copy configured, the access being given by `/add-dir` (RD22).
// A companion inside the project's tree (`nested`) needs no access: the exclusion alone configures the copy.
export function copyState(excludeText, settings, companionPath, settingsVersioned = false, nested = false) {
  if (!excludesAtelier(excludeText)) return false
  if (nested) return true
  if (settingsVersioned) return true
  const directories = settings?.permissions?.additionalDirectories
  return Array.isArray(directories) && directories.includes(companionPath)
}

// The lines the session start adds in a companion about the working copy (`configured`: see copyState).
// With versioned settings (outside a companion in the tree) the access is `/add-dir`, never `/atelier:init` (5D1); otherwise a copy
// not configured asks for `/atelier:init`, and a configured one says nothing.
export function copyNotice({ atelierRoot, configured, settingsVersioned, excluded, nested = false }) {
  if (settingsVersioned && !nested) {
    const exclusion = excluded ? '' : ' L’exclusion de `.atelier/` par git se pose au premier `/atelier:use`.'
    return `Réglages locaux versionnés par ce dépôt : atelier n’y écrit pas. Donne l’accès au compagnon à la session avec \`/add-dir "${atelierRoot}"\`.${exclusion}`
  }
  return configured ? null : 'Copie de travail non configurée pour le compagnon : lance /atelier:init.'
}

// The note of a project that holds atelier itself while a companion is registered for its remote.
export function ignoredCompanionNotice(companionPath) {
  return `Compagnon enregistré pour ce dépôt (${companionPath}) ignoré : le projet porte atelier lui-même.`
}

// The note of a session launched in the folder of a companion (`keys`: the remotes it is registered for).
export function companionFolderNotice(keys) {
  return `Ce dossier est enregistré comme compagnon atelier (${keys.join(', ')}) : lance Claude dans le dossier du projet, pas ici.`
}

// The folders of the skeleton of a new companion for the parsed configuration `config` (work items and ADR folders,
// the defaults of atelier when absent): { folders } or { problem } when a name is not a folder inside the companion.
export function skeletonFolders(config, defaults) {
  const folders = []
  for (const key of ['workItemsDir', 'adrDir']) {
    const value = config?.[key] === undefined ? defaults[key] : config[key]
    const parts = typeof value === 'string' ? value.split(/[\\/]/) : []
    if (parts.length === 0 || isAbsolute(value) || parts.some((part) => part === '' || part === '..' || part === '.') || parts[0].toLowerCase() === '.git') {
      return { problem: `« ${key} » doit être un chemin relatif dans le compagnon, sans « .. » (reçu : ${JSON.stringify(value)}).` }
    }
    if (!folders.includes(parts.join('/'))) folders.push(parts.join('/'))
  }
  return { folders }
}
