// adr command: `new` (a proposed ADR in the adr folder of the active work item), `list` (the ADRs in
// force), `accept` and `reject`. Reads the disk and git.

import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { atelierRootOf, FIXED_NAMES, parseTreeEntries, toProjectRelativePath } from '../common.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import {
  acceptedAdrText, appendAdrTrace, checkAdrForm, checkReplacement, conflictingAdrPaths, formatAdrList, isAdrFileName,
  isValidAdrSlug, nextAdrNumber, parseAdrHeader, renderAdr, renderDecisionsLog, replacedNumber, sortAdrs, supersededAdrText,
} from '../adr.mjs'
import { acceptedAdrVocabulary, workItemLanguage, workItemVocabulary } from '../language.mjs'
import { CLOSED_STATUSES } from '../relations.mjs'
import { adrTraceRefusal } from '../review-traces.mjs'
import { catFileBatch, findProjectRoot, gitOutput, gitRaw, gitUserName, readTemplate, requireConfig, today } from './common.mjs'
import { currentBranch, requireActiveWorkItem } from './identifiers.mjs'
import { requireWorkItemVocabulary } from './language.mjs'

const NAME = FIXED_NAMES.adr
const USAGE = `Usage : atelier ${NAME} new <slug> <titre> | atelier ${NAME} list [--json] | atelier ${NAME} accept <NNNN> [--check] | atelier ${NAME} reject <NNNN>`

// Path as shown to the user: relative to the atelier root, or absolute in a companion so that it can be handed as is to
// `atelier commit-docs` run from the project.
function shownPath(root, config, relativePath) {
  return config.mode === 'companion' ? join(root, relativePath) : relativePath
}

function fail(message) {
  console.error(message)
  process.exit(1)
}

// ---------- Inventory ----------

// Files (atelier-root-relative posix paths) under a folder of the current tree, sub-folders included.
function filesUnder(atelierRoot, relativeDirectory) {
  const root = join(atelierRoot, relativeDirectory)
  if (!existsSync(root)) {
    return []
  }
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = `${relativeDirectory}/${entry.name}`
    return entry.isDirectory() ? filesUnder(atelierRoot, path) : [path]
  })
}

// ADR files of the current tree, uncommitted ones included.
export function currentTreePaths(atelierRoot, config) {
  const workItemsRoot = join(atelierRoot, config.workItemsDir)
  const workItemFolders = existsSync(workItemsRoot) ? readdirSync(workItemsRoot) : []
  return [
    ...filesUnder(atelierRoot, config.adrDir),
    ...workItemFolders.flatMap((name) => filesUnder(atelierRoot, `${config.workItemsDir}/${name}/${NAME}`)),
  ]
}

// Files of the ADR folders of every other branch (local and remote), with a number of git calls that
// depends on the depth of the folders, not on the number of branches: the refs, then each level of trees
// read in one `git cat-file --batch`.
function otherBranchesPaths(atelierRoot, config, current) {
  if (gitOutput(atelierRoot, ['rev-parse', '--git-dir']) === null) {
    return []
  }
  const refs = gitRaw(atelierRoot, ['for-each-ref', '--format=%(refname)%00%(symref)', 'refs/heads', 'refs/remotes'])
    .split('\n')
    .map((line) => line.split('\0'))
    .filter(([ref, symref]) => ref && !symref && (current === null || ref !== `refs/heads/${current}`))
    .map(([ref]) => ref)
  const trees = new Map() // tree id → entries
  const load = (requests) => {
    const objects = catFileBatch(atelierRoot, requests)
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
  const root = atelierRootOf(projectRoot, config)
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
  requireWorkItemVocabulary(projectRoot, config, workItem)
  const current = currentBranch(root)
  const number = nextAdrNumber([...currentTreePaths(root, config), ...otherBranchesPaths(root, config, current)], config)
  const folder = join(workItem.directory, NAME)
  const target = join(folder, `${number}-${slug}.md`)
  if (existsSync(target)) {
    fail(`${shownPath(root, config, toProjectRelativePath(root, target))} existe déjà.`)
  }
  const template = readTemplate(`${NAME}.md`, workItemLanguage(workItem.spec.data))
  mkdirSync(folder, { recursive: true })
  writeFileSync(target, renderAdr(template, { number, title: title.trim(), workItemId: workItem.id }))
  console.log(shownPath(root, config, toProjectRelativePath(root, target)))
}

// ---------- list ----------

const NO_LANGUAGE_CAUSE = "ses titres de section ne sont d'aucune langue connue, ou en mêlent plusieurs"

// ADRs in force: files at the root of the ADR folder of the current tree.
export function listAdrs(atelierRoot, config) {
  const root = join(atelierRoot, config.adrDir)
  if (!existsSync(root)) {
    return []
  }
  const entries = readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isFile() && isAdrFileName(entry.name))
    .flatMap((entry) => {
      const path = `${config.adrDir}/${entry.name}`
      const text = readFileSync(join(root, entry.name), 'utf8')
      const header = parseAdrHeader(text)
      if (!header) {
        console.error(`Avertissement : l'en-tête de ${shownPath(atelierRoot, config, path)} ne se lit pas (attendu : « # NNNN. Titre »), le fichier n'est pas listé.`)
        return []
      }
      if (!acceptedAdrVocabulary(text)) {
        console.error(`Avertissement : la langue de ${shownPath(atelierRoot, config, path)} n'est pas reconnue (${NO_LANGUAGE_CAUSE}) : il est listé, mais ne peut pas être remplacé.`)
      }
      return [{ number: entry.name.slice(0, 4), title: header.title, path }]
    })
  return sortAdrs(entries)
}

function adrList(projectRoot, config, options) {
  const root = atelierRootOf(projectRoot, config)
  const entries = listAdrs(root, config).map((entry) => ({ ...entry, path: shownPath(root, config, entry.path) }))
  if (options.includes('--json')) {
    return console.log(JSON.stringify(entries, null, 2))
  }
  console.log(entries.length ? formatAdrList(entries) : `Aucun ${VOCABULARY.adr.term} en vigueur.`)
}

// ---------- accept and reject ----------

// Names of the files of the proposed ADR `number` at the root of the adr folder of `workItem` (exactly
// one when it is proposed).
export function proposedAdrNames(workItem, number) {
  const folder = join(workItem.directory, NAME)
  return existsSync(folder) ? readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isFile() && isAdrFileName(entry.name) && entry.name.startsWith(`${number}-`)).map((entry) => entry.name) : []
}

// The active work item, open, and the proposed ADR `number` at the root of its adr folder; exits on a
// refusal that stops the other checks. `vocabulary` is the one of the work item, hence of the proposed ADR.
function requireProposedAdr(projectRoot, config, number) {
  const workItem = requireActiveWorkItem(projectRoot, config)
  const status = workItem.spec.data?.status
  if (CLOSED_STATUSES.includes(status)) {
    fail(`Le chantier actif ${workItem.id} est ${status} : un ${VOCABULARY.adr.term} se traite dans un chantier ouvert.`)
  }
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, workItem)
  const folder = join(workItem.directory, NAME)
  const names = proposedAdrNames(workItem, number)
  const relativeFolder = toProjectRelativePath(atelierRootOf(projectRoot, config), folder)
  const shownFolder = shownPath(atelierRootOf(projectRoot, config), config, relativeFolder)
  if (names.length !== 1) {
    fail(names.length ? `Plusieurs fichiers portent le numéro ${number} dans ${shownFolder}/ : ${names.join(', ')}.` : `Aucun ${VOCABULARY.adr.term} ${number} proposé dans ${shownFolder}/ (le fichier ${number}-*.md doit s'y trouver, hors ${FIXED_NAMES.rejected}/).`)
  }
  return { workItem, vocabulary, folder, relativeFolder, name: names[0] }
}

// Every check of the acceptance, before any write: problems (empty when it can proceed).
function acceptProblems(atelierRoot, config, { vocabulary, relativeFolder, name }, number, text) {
  const problems = checkAdrForm(text, number, vocabulary)
  const adrRoot = join(atelierRoot, config.adrDir)
  const rootNames = existsSync(adrRoot) ? readdirSync(adrRoot) : []
  problems.push(...checkReplacement(text, rootNames, config, vocabulary))
  const currentPaths = currentTreePaths(atelierRoot, config)
  const conflicts = conflictingAdrPaths({
    number,
    currentPaths,
    otherPaths: otherBranchesPaths(atelierRoot, config, currentBranch(atelierRoot)),
    ownPath: `${relativeFolder}/${name}`,
    ownFolder: relativeFolder,
    config,
  })
  // Only the files of the current tree are on the disk: the others are on another branch.
  problems.push(...conflicts.map((path) => `Le numéro ${number} est déjà porté par ${currentPaths.includes(path) ? shownPath(atelierRoot, config, path) : `${path} (autre branche)`}.`))
  const replaced = replacedNumber(text, vocabulary).number
  const replacedName = replaced ? rootNames.find((entry) => isAdrFileName(entry) && entry.startsWith(`${replaced}-`)) : null
  // The destination at the root of the ADR folder is covered by the conflicts above.
  problems.push(...existingDestinations(atelierRoot, config, replacedName ? [`${config.adrDir}/${FIXED_NAMES.superseded}/${replacedName}`] : []))
  // The line added to the replaced ADR is in its own language.
  const replacedVocabulary = replacedName ? acceptedAdrVocabulary(readFileSync(join(adrRoot, replacedName), 'utf8')) : null
  if (replacedName && !replacedVocabulary) {
    problems.push(`${shownPath(atelierRoot, config, `${config.adrDir}/${replacedName}`)} ne peut pas être remplacé : sa langue n'est pas reconnue (${NO_LANGUAGE_CAUSE}).`)
  }
  return { problems, replacedName, replacedVocabulary }
}

// Problems for the destinations (paths relative to the atelier root) that already exist: a move never overwrites.
function existingDestinations(atelierRoot, config, destinations) {
  return destinations.filter((path) => existsSync(join(atelierRoot, path))).map((path) => `La destination ${shownPath(atelierRoot, config, path)} existe déjà.`)
}

// Moves a file (creating the destination folder); the paths are absolute.
function moveFile(from, to) {
  mkdirSync(dirname(to), { recursive: true })
  renameSync(from, to)
}

// Marks with an intent to add the `paths` (relative to the atelier root) git does not track yet, so that
// `git commit -- <paths>` takes them without a `git add`.
function registerPaths(atelierRoot, paths) {
  if (gitOutput(atelierRoot, ['rev-parse', '--git-dir']) === null) {
    return
  }
  const tracked = new Set(gitRaw(atelierRoot, ['ls-files', '-z', '--', ...paths]).split('\0'))
  const untracked = paths.filter((path) => !tracked.has(path) && existsSync(join(atelierRoot, path)))
  if (untracked.length) {
    gitRaw(atelierRoot, ['add', '--intent-to-add', '--', ...untracked])
  }
}

// decisions.md of a work item that has none yet, from the template of its language.
export function decisionsLogText(id, title, language) {
  return renderDecisionsLog(readTemplate(FIXED_NAMES.decisions, language), { id, title: title ?? '' })
}

// Appends the trace entry to decisions.md of the work item (created from the template when missing).
function writeTrace(atelierRoot, workItem, trace, codeRoot) {
  const path = join(workItem.directory, FIXED_NAMES.decisions)
  const { data } = workItem.spec
  const current = existsSync(path) ? readFileSync(path, 'utf8') : decisionsLogText(workItem.id, data?.title, workItemLanguage(data))
  writeFileSync(path, appendAdrTrace(current, { ...trace, userName: gitUserName(codeRoot) }, workItemVocabulary(data)))
  return toProjectRelativePath(atelierRoot, path)
}

function adrAccept(projectRoot, config, [number, ...options]) {
  const root = atelierRootOf(projectRoot, config)
  const proposed = requireProposedAdr(projectRoot, config, number)
  const { workItem, vocabulary, folder, relativeFolder, name } = proposed
  const text = readFileSync(join(folder, name), 'utf8')
  const { problems, replacedName, replacedVocabulary } = acceptProblems(root, config, proposed, number, text)
  if (problems.length) {
    fail(`${VOCABULARY.adr.term} ${number} non accepté, rien n'a été écrit :\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
  }
  if (options.includes('--check')) {
    return
  }
  // Checked once the form is valid: the review is of no use on an ADR that cannot be accepted anyway.
  const traceRefusal = adrTraceRefusal(workItem, number)
  if (traceRefusal) {
    console.error(traceRefusal)
    process.exit(2)
  }
  const date = today()
  const adrRoot = join(root, config.adrDir)
  const oldPaths = [`${relativeFolder}/${name}`, ...(replacedName ? [`${config.adrDir}/${replacedName}`] : [])]
  const touched = [...oldPaths, `${config.adrDir}/${name}`]
  registerPaths(root, oldPaths)
  if (replacedName) {
    const replacedPath = join(adrRoot, replacedName)
    writeFileSync(replacedPath, supersededAdrText(readFileSync(replacedPath, 'utf8'), number, replacedVocabulary))
    moveFile(replacedPath, join(adrRoot, FIXED_NAMES.superseded, replacedName))
    touched.push(`${config.adrDir}/${FIXED_NAMES.superseded}/${replacedName}`)
  }
  writeFileSync(join(folder, name), acceptedAdrText(text, date, vocabulary))
  moveFile(join(folder, name), join(adrRoot, name))
  touched.push(writeTrace(root, workItem, { accepted: true, number, date }, projectRoot))
  registerPaths(root, touched) // created paths, once written
  console.log(JSON.stringify(touched.map((path) => shownPath(root, config, path))))
}

function adrReject(projectRoot, config, [number]) {
  const root = atelierRootOf(projectRoot, config)
  const { workItem, folder, relativeFolder, name } = requireProposedAdr(projectRoot, config, number)
  const exists = existingDestinations(root, config, [`${relativeFolder}/${FIXED_NAMES.rejected}/${name}`])
  if (exists.length) {
    fail(`${VOCABULARY.adr.term} ${number} non rejeté, rien n'a été écrit :\n${exists.map((problem) => `- ${problem}`).join('\n')}`)
  }
  const origin = `${relativeFolder}/${name}`
  registerPaths(root, [origin])
  moveFile(join(folder, name), join(folder, FIXED_NAMES.rejected, name))
  const trace = writeTrace(root, workItem, { accepted: false, number, date: today() }, projectRoot)
  const touched = [origin, `${relativeFolder}/${FIXED_NAMES.rejected}/${name}`, trace]
  registerPaths(root, touched)
  console.log(JSON.stringify(touched.map((path) => shownPath(root, config, path))))
}

export function commandAdr([subcommand, ...values]) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  if (subcommand === 'new' && values.length >= 1 && values.length <= 2) {
    return adrNew(projectRoot, config, values)
  }
  const [number, ...options] = values
  const isNumber = /^\d{4}$/.test(number ?? '')
  if (subcommand === 'accept' && isNumber && options.every((option) => option === '--check')) {
    return adrAccept(projectRoot, config, values)
  }
  if (subcommand === 'reject' && isNumber && options.length === 0) {
    return adrReject(projectRoot, config, values)
  }
  if (subcommand === 'list') {
    return adrList(projectRoot, config, values)
  }
  fail(USAGE)
}
