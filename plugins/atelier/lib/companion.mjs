// Companion repository (FEAT-52): the key of a git remote and the registry that maps keys to companion paths.
// Pure functions; reading and writing the registry lives in cli/companion.mjs.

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
