// adr command: `new` (a proposed ADR in the adr folder of the active work item) and `list` (the ADRs
// in force). Reads the disk and git.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { FIXED_NAMES, parseTreeEntries, toProjectRelativePath } from '../common.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import { formatAdrList, isAdrFileName, isValidAdrSlug, nextAdrNumber, parseAdrHeader, renderAdr, sortAdrs } from '../adr.mjs'
import { CLOSED_STATUSES } from '../relations.mjs'
import { catFileBatch, findProjectRoot, gitOutput, gitRaw, pluginRoot, requireConfig } from './common.mjs'
import { currentBranch, requireActiveWorkItem } from './identifiers.mjs'

const NAME = FIXED_NAMES.adr
const USAGE = `Usage : atelier ${NAME} new <slug> <titre> | atelier ${NAME} list [--json]`

function fail(message) {
  console.error(message)
  process.exit(1)
}

// ---------- Inventory ----------

// Files (project-relative posix paths) under a folder of the current tree, sub-folders included.
function filesUnder(projectRoot, relativeDirectory) {
  const root = join(projectRoot, relativeDirectory)
  if (!existsSync(root)) {
    return []
  }
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = `${relativeDirectory}/${entry.name}`
    return entry.isDirectory() ? filesUnder(projectRoot, path) : [path]
  })
}

// ADR files of the current tree, uncommitted ones included.
function currentTreePaths(projectRoot, config) {
  const workItemsRoot = join(projectRoot, config.workItemsDir)
  const workItemFolders = existsSync(workItemsRoot) ? readdirSync(workItemsRoot) : []
  return [
    ...filesUnder(projectRoot, config.adrDir),
    ...workItemFolders.flatMap((name) => filesUnder(projectRoot, `${config.workItemsDir}/${name}/${NAME}`)),
  ]
}

// Files of the ADR folders of every other branch (local and remote), with a number of git calls that
// depends on the depth of the folders, not on the number of branches: the refs, then each level of trees
// read in one `git cat-file --batch`.
function otherBranchesPaths(projectRoot, config, current) {
  if (gitOutput(projectRoot, ['rev-parse', '--git-dir']) === null) {
    return []
  }
  const refs = gitRaw(projectRoot, ['for-each-ref', '--format=%(refname)%00%(symref)', 'refs/heads', 'refs/remotes'])
    .split('\n')
    .map((line) => line.split('\0'))
    .filter(([ref, symref]) => ref && !symref && (current === null || ref !== `refs/heads/${current}`))
    .map(([ref]) => ref)
  const trees = new Map() // tree id → entries
  const load = (requests) => {
    const objects = catFileBatch(projectRoot, requests)
    return objects.map((object) => {
      if (object?.type !== 'tree') {
        return null
      }
      const id = object.id
      if (!trees.has(id)) {
        trees.set(id, parseTreeEntries(object.content, id.length / 2))
      }
      return id
    })
  }
  const isDirectory = (entry) => entry.mode === '40000'
  // Level 1: the ADR folder and the work items folder of each ref.
  const adrRoots = load(refs.map((ref) => `${ref}:${config.adrDir}`))
  const itemsRoots = load(refs.map((ref) => `${ref}:${config.workItemsDir}`))
  // Level 2: the adr folder of each work item folder.
  const workItemFolders = [...new Set(itemsRoots.filter(Boolean))].flatMap((id) => trees.get(id).filter(isDirectory).map((entry) => entry.id))
  const adrFolders = load([...new Set(workItemFolders)].map((id) => `${id}:${NAME}`))
  const itemFolderOf = new Map() // work item folder tree id → adr folder tree id
  ;[...new Set(workItemFolders)].forEach((id, index) => itemFolderOf.set(id, adrFolders[index]))
  const walk = (id, path) => {
    const entries = trees.get(id) ?? []
    return entries.flatMap((entry) => (isDirectory(entry) ? (trees.has(entry.id) ? walk(entry.id, `${path}/${entry.name}`) : []) : [`${path}/${entry.name}`]))
  }
  // Following levels: sub-folders of the ADR folders, one batch per level.
  let pending = [...new Set([...adrRoots, ...adrFolders].filter(Boolean))]
  while (pending.length) {
    const subFolders = pending.flatMap((id) => trees.get(id).filter(isDirectory).map((entry) => entry.id)).filter((id) => !trees.has(id))
    const unique = [...new Set(subFolders)]
    load(unique)
    pending = unique.filter((id) => trees.has(id))
  }
  return refs.flatMap((ref, index) => {
    const adrRoot = adrRoots[index]
    const paths = adrRoot ? walk(adrRoot, config.adrDir) : []
    const itemsRoot = itemsRoots[index]
    const itemPaths = itemsRoot
      ? trees.get(itemsRoot).filter(isDirectory).flatMap((entry) => (itemFolderOf.get(entry.id) ? walk(itemFolderOf.get(entry.id), `${config.workItemsDir}/${entry.name}/${NAME}`) : []))
      : []
    return [...paths, ...itemPaths]
  })
}

// ---------- new ----------

function adrNew(projectRoot, config, [slug, title]) {
  if (!slug || !isValidAdrSlug(slug)) {
    fail(`Slug invalide « ${slug ?? ''} » : minuscules et chiffres séparés par des tirets simples (a-z, 0-9, -).`)
  }
  if (!title?.trim()) {
    fail(USAGE)
  }
  const workItem = requireActiveWorkItem(projectRoot, config)
  const status = workItem.spec.data?.status
  if (CLOSED_STATUSES.includes(status)) {
    fail(`Le chantier actif ${workItem.id} est ${status} : un ${VOCABULARY.adr.term} se rédige dans un chantier ouvert.`)
  }
  const current = currentBranch(projectRoot)
  const number = nextAdrNumber([...currentTreePaths(projectRoot, config), ...otherBranchesPaths(projectRoot, config, current)], config)
  const folder = join(workItem.directory, NAME)
  const target = join(folder, `${number}-${slug}.md`)
  if (existsSync(target)) {
    fail(`${toProjectRelativePath(projectRoot, target)} existe déjà.`)
  }
  const template = readFileSync(join(pluginRoot, 'templates', `${NAME}.md`), 'utf8')
  mkdirSync(folder, { recursive: true })
  writeFileSync(target, renderAdr(template, { number, title: title.trim(), workItemId: workItem.id }))
  console.log(toProjectRelativePath(projectRoot, target))
}

// ---------- list ----------

// ADRs in force: files at the root of the ADR folder of the current tree.
export function listAdrs(projectRoot, config) {
  const root = join(projectRoot, config.adrDir)
  if (!existsSync(root)) {
    return []
  }
  const entries = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && isAdrFileName(entry.name))
    .flatMap((entry) => {
      const path = `${config.adrDir}/${entry.name}`
      const header = parseAdrHeader(readFileSync(join(root, entry.name), 'utf8'))
      if (!header) {
        console.error(`Avertissement : l'en-tête de ${path} ne se lit pas (attendu : « # NNNN. Titre »), le fichier n'est pas listé.`)
        return []
      }
      return [{ number: entry.name.slice(0, 4), title: header.title, path }]
    })
  return sortAdrs(entries)
}

function adrList(projectRoot, config, options) {
  const entries = listAdrs(projectRoot, config)
  if (options.includes('--json')) {
    return console.log(JSON.stringify(entries, null, 2))
  }
  console.log(entries.length ? formatAdrList(entries) : `Aucun ${VOCABULARY.adr.term} en vigueur.`)
}

export function commandAdr([subcommand, ...values]) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  if (subcommand === 'new' && values.length >= 1 && values.length <= 2) {
    return adrNew(projectRoot, config, values)
  }
  if (subcommand === 'list') {
    return adrList(projectRoot, config, values)
  }
  fail(USAGE)
}
