// ADRs: file names, numbering, header reading, rendering of a new one, form checks and rewriting for
// acceptance, replacement and rejection. Pure functions: the disk and git are read by cli/adr.mjs.
// The old `Statut` line of the first ADRs is never read.

import { FIXED_NAMES, escapeRegExp } from './common.mjs'
import { VOCABULARIES, VOCABULARY, perVocabulary } from './vocabulary.mjs'

const ADR_FILE_NAME = /^\d{4}-[a-z0-9]+(-[a-z0-9]+)*\.md$/
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const HEADER_LINE = /^# (\d{4})\. (.+?)\s*$/

// Recipe for creating an ADR (FIX-118), given by every message that advises `atelier adr new`: the
// command alone would number the ADR from a stale tree. One line, no full stop.
export const ADR_CREATION_RECIPE = `recette de /atelier:plan §5 étape 4 : récupérer le remote, atelier ${FIXED_NAMES.adr} new <slug> <titre>, le commiter seul par atelier commit-docs <ID> 'propose ${VOCABULARY.adr.term} NNNN' <chemin>, puis le pousser pour réserver son numéro`

export function isAdrFileName(name) {
  return ADR_FILE_NAME.test(name)
}

export function isValidAdrSlug(slug) {
  return SLUG.test(slug)
}

// Number and title read from the `# NNNN. Title` first line, or null.
export function parseAdrHeader(text) {
  const match = HEADER_LINE.exec(text.split('\n', 1)[0].replace(/\r$/, ''))
  return match ? { number: match[1], title: match[2] } : null
}

// Whether a project-relative posix path is an ADR file: under the ADR folder (any depth), or under
// the adr folder of a work item (any depth).
export function isAdrPath(path, config) {
  const name = path.slice(path.lastIndexOf('/') + 1)
  if (!isAdrFileName(name)) {
    return false
  }
  if (path.startsWith(`${config.adrDir}/`)) {
    return true
  }
  const prefix = `${config.workItemsDir}/`
  if (!path.startsWith(prefix)) {
    return false
  }
  const [workItem, folder, ...rest] = path.slice(prefix.length).split('/')
  return Boolean(workItem) && folder === FIXED_NAMES.adr && rest.length > 0
}

// Whether a project-relative posix path is an ADR file that only /atelier:adr writes: accepted or
// replaced (under the ADR folder, any depth) or rejected (under `adr/rejected/` of a work item). The
// folders and the file name compare without case when the configuration ignores it.
export function isProtectedAdrPath(path, config) {
  const name = path.slice(path.lastIndexOf('/') + 1)
  if (!isAdrFileName(config.ignoreCase ? name.toLowerCase() : name)) {
    return false
  }
  const fold = (text) => (config.ignoreCase ? text.toLowerCase() : text)
  const folded = fold(path)
  if (folded.startsWith(`${fold(config.adrDir)}/`)) {
    return true
  }
  const prefix = `${fold(config.workItemsDir)}/`
  if (!folded.startsWith(prefix)) {
    return false
  }
  const [workItem, folder, rejected, ...rest] = folded.slice(prefix.length).split('/')
  return Boolean(workItem) && folder === FIXED_NAMES.adr && rejected === FIXED_NAMES.rejected && rest.length > 0
}

// Next ADR number (four digits): the highest of the ADR files among `paths`, plus one.
export function nextAdrNumber(paths, config) {
  const highest = Math.max(0, ...paths.filter((path) => isAdrPath(path, config)).map((path) => Number(path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('/') + 5))))
  return String(highest + 1).padStart(4, '0')
}

// Text of a new ADR from the template.
export function renderAdr(template, { number, title, workItemId }) {
  const values = { NUMBER: number, TITLE: title, ID: workItemId }
  return template.replace(/\{\{(NUMBER|TITLE|ID)\}\}/g, (_, key) => values[key])
}

// Entries { number, title, path } by increasing number.
export function sortAdrs(entries) {
  return [...entries].sort((a, b) => a.number.localeCompare(b.number) || a.path.localeCompare(b.path))
}

export function formatAdrList(entries) {
  return entries.map(({ number, title, path }) => `${number}  ${title}  (${path})`).join('\n')
}

// ---------- Acceptance and rejection ----------

const WORD_LIMIT = 1500
const COLON = '[\\s\u00a0\u202f]*:'

// Text without its HTML comments; the line breaks inside them are kept, so that line `n` of the result
// is line `n` of the original.
function hideComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ''))
}

function fieldPattern(label) {
  return new RegExp(`^- ${escapeRegExp(label)}${COLON}(.*)$`)
}

// Header of the ADR: the lines before the first section. Index of the line of the field `label` (comments
// ignored) and its value, or null.
function findField(text, label) {
  const lines = hideComments(text).split('\n')
  const end = lines.findIndex((line) => /^## /.test(line))
  const pattern = fieldPattern(label)
  for (let index = 0; index < (end === -1 ? lines.length : end); index++) {
    const match = pattern.exec(lines[index].replace(/\r$/, ''))
    if (match) {
      return { index, value: match[1].trim() }
    }
  }
  return null
}

// Text of each section (`## Title`), comments hidden.
function readSections(text) {
  const sections = new Map()
  let current = null
  for (const line of hideComments(text).split('\n')) {
    const heading = /^## (.+?)\s*$/.exec(line.replace(/\r$/, ''))
    if (heading) {
      current = []
      sections.set(heading[1], current)
    } else if (current) {
      current.push(line)
    }
  }
  return sections
}

// Titles of the sections of an ADR, comments ignored.
export function adrSectionTitles(text) {
  return [...readSections(text).keys()]
}

// The French header fields that another language writes otherwise, each with the term of that language:
// a proposed ADR that carries one would silently lose it (its replacement, for instance).
const foreignFieldsOf = perVocabulary((vocabulary) =>
  Object.entries(VOCABULARIES.fr.adr.fields)
    .map(([key, french]) => ({ key, french, expected: vocabulary.adr.fields[key] }))
    .filter(({ french, expected }) => french !== expected))

// Problems of form of a proposed ADR file named `<number>-….md`, in the language of `vocabulary` (empty
// when it can be accepted).
export function checkAdrForm(text, number, vocabulary = VOCABULARY) {
  const { fields, sections: titles } = vocabulary.adr
  const problems = []
  const header = parseAdrHeader(text)
  if (!header) {
    problems.push('Titre illisible (attendu : « # NNNN. Titre »).')
  } else if (header.number !== number) {
    problems.push(`Le numéro du titre (${header.number}) diffère de celui du fichier (${number}).`)
  }
  if (!findField(text, fields.origins)?.value) {
    problems.push(`Champ « ${fields.origins} » absent ou vide.`)
  }
  const present = foreignFieldsOf(vocabulary).filter(({ french }) => findField(text, french))
  if (findField(text, fields.status) || present.some(({ key }) => key === 'status')) {
    problems.push(`Ligne « ${fields.status} » à retirer : l'emplacement du fichier dit son état.`)
  }
  for (const { french, expected } of present.filter(({ key }) => key !== 'status')) {
    problems.push(`Champ « ${french} » en français : écris « ${expected} ».`)
  }
  const sections = readSections(text)
  for (const title of Object.values(titles)) {
    if (!(sections.get(title) ?? []).join('\n').trim()) {
      problems.push(`Section « ${title} » absente ou vide (hors commentaires).`)
    }
  }
  const words = hideComments(text).split(/\s+/).filter(Boolean).length
  if (words > WORD_LIMIT) {
    problems.push(`${words} mots : au plus ${WORD_LIMIT.toLocaleString('fr-FR').replace(/[  ]/g, ' ')} (hors commentaires).`)
  }
  return problems
}

// Number named by the replacement field of the ADR: { number } (null when the field is absent) or
// { number: null, invalid: true } when its value is not a four-digit number.
export function replacedNumber(text, vocabulary = VOCABULARY) {
  const field = findField(text, vocabulary.adr.fields.supersedes)
  if (!field) {
    return { number: null }
  }
  return /^\d{4}$/.test(field.value) ? { number: field.value } : { number: null, invalid: true, value: field.value }
}

// Problems of the replacement field: the target must be at the root of the ADR folder (`rootNames`: the
// file names found there).
export function checkReplacement(text, rootNames, config, vocabulary = VOCABULARY) {
  const { term, fields } = vocabulary.adr
  const { number, invalid, value } = replacedNumber(text, vocabulary)
  if (invalid) {
    return [`« ${fields.supersedes} : ${value} » illisible (attendu : un numéro à quatre chiffres).`]
  }
  if (number && !rootNames.some((name) => isAdrFileName(name) && name.startsWith(`${number}-`))) {
    return [`« ${fields.supersedes} : ${number} » vise un ${term} absent de ${config.adrDir}/ (déjà remplacé, rejeté ou seulement proposé).`]
  }
  return []
}

// Paths of ADR files carrying `number` elsewhere than in the file being accepted: in the current tree
// (`currentPaths`, the file itself `ownPath` excepted), or on another branch (`otherPaths`) outside the
// adr folder of the same work item (`ownFolder`).
// The exception for a copy of the same number in the adr folder of the same work item only holds for
// other branches. In the current tree, any other file of the same number is refused, even in the
// rejected folder of the same work item, as close-check will (AC-10).
export function conflictingAdrPaths({ number, currentPaths, otherPaths, ownPath, ownFolder, config }) {
  const carries = (path) => isAdrPath(path, config) && path.slice(path.lastIndexOf('/') + 1).startsWith(`${number}-`)
  const current = currentPaths.filter((path) => path !== ownPath && carries(path))
  const others = otherPaths.filter((path) => !path.startsWith(`${ownFolder}/`) && carries(path))
  return [...new Set([...current, ...others])].sort()
}

// Text of the ADR once accepted: the date of the acceptance written in its Date line.
export function acceptedAdrText(text, date, vocabulary = VOCABULARY) {
  const { fields } = vocabulary.adr
  const line = `- ${fields.date} : ${date}`
  const field = findField(text, fields.date)
  const lines = text.split('\n')
  if (field) {
    lines[field.index] = lines[field.index].endsWith('\r') ? `${line}\r` : line
  } else {
    lines.splice(1, 0, '', line)
  }
  return lines.join('\n')
}

// Text of the ADR once replaced: without its Status line, with the line naming its replacement after
// its last header field. `vocabulary` is the one of the replaced ADR.
export function supersededAdrText(text, replacingNumber, vocabulary = VOCABULARY) {
  const { fields } = vocabulary.adr
  const lines = text.split('\n')
  const status = findField(text, fields.status)
  if (status) {
    lines.splice(status.index, 1)
  }
  const stripped = hideComments(lines.join('\n')).split('\n')
  const end = stripped.findIndex((line) => /^## /.test(line))
  let last = 0
  for (let index = 1; index < (end === -1 ? stripped.length : end); index++) {
    if (/^- [^:]+:/.test(stripped[index])) {
      last = index
    }
  }
  const eol = lines[last].endsWith('\r') ? '\r' : ''
  lines.splice(last + 1, 0, `- ${fields.supersededBy} : ${replacingNumber}${eol}`)
  if (last === 0) {
    lines.splice(1, 0, eol)
  }
  return lines.join('\n')
}

// decisions.md text followed by `entry`, one blank line between them, one final newline.
export function appendEntry(text, entry) {
  return `${text.replace(/\s+$/, '')}\n\n${entry.replace(/\n*$/, '')}\n`
}

// decisions.md with the trace entry of an acceptance (`accepted`) or of a rejection.
export function appendAdrTrace(decisionsText, { accepted, number, date, userName }, vocabulary = VOCABULARY) {
  const { term, trace } = vocabulary.adr
  const verb = accepted ? trace.accepted : trace.rejected
  return appendEntry(decisionsText, `## ${date} : ${term} ${number} ${verb} ${userName}`)
}

// decisions.md of a work item that has none yet, from the template.
export function renderDecisionsLog(template, { id, title }) {
  return template.replace(/\{\{(ID|TITLE)\}\}/g, (_, key) => (key === 'ID' ? id : title))
}

// ---------- Closing ----------

const fileNameOf = (path) => path.slice(path.lastIndexOf('/') + 1)
const numberOfFile = (path) => fileNameOf(path).slice(0, 4)

// What is read with a vocabulary in the scope lines of decisions.md: the line, a value of project
// scope, a cited ADR. No `\b` after a term, which may end with any character. In another language than
// French, `foreign` finds a project scope written in French, wholly or in part (« Scope : projet »),
// which would otherwise be ignored; null in French.
const scopeTermsOf = perVocabulary((vocabulary) => {
  const { scope, term } = vocabulary.adr
  const startsWith = (words) => new RegExp(`^(?:${words.map(escapeRegExp).join('|')})(?![\\p{L}\\p{N}])`, 'iu')
  const french = VOCABULARIES.fr.adr.scope
  return {
    line: fieldPattern(scope.label),
    project: startsWith([scope.project]),
    cited: new RegExp(`${escapeRegExp(term)}\\s+(\\d{4})(?!\\d)`, 'g'),
    foreign: vocabulary === VOCABULARIES.fr ? null : {
      lines: [fieldPattern(scope.label), fieldPattern(french.label)],
      project: startsWith([scope.project, french.project]),
    },
  }
})

// Entries { title, value } of decisions.md that carry a line matching `pattern` (comments ignored).
function scopeLines(decisionsText, pattern) {
  const entries = []
  let title = 'avant toute entrée'
  for (const raw of hideComments(decisionsText).split('\n')) {
    const line = raw.replace(/\r$/, '')
    const heading = /^## (.+?)\s*$/.exec(line)
    if (heading) {
      title = heading[1]
      continue
    }
    const match = pattern.exec(line)
    if (match) {
      entries.push({ title, value: match[1].trim() })
    }
  }
  return entries
}

// Reasons why the work item cannot be closed because of ADRs (empty when none): a proposed ADR left in
// its adr folder (`folder`), an entry of decisions.md of project scope citing no ADR, or one neither
// accepted nor rejected, and several ADR files of the same number among `paths` (the ADR folder and the
// adr folders of every work item of the current tree). The `Statut` line is never read.
// decisions.md is read in the language of `vocabulary`, the one of the work item.
export function adrCloseProblems({ folder, decisionsText, paths, config }, vocabulary = VOCABULARY) {
  const { term, scope } = vocabulary.adr
  const { line, project, cited, foreign } = scopeTermsOf(vocabulary)
  const problems = []
  const command = `/atelier:${FIXED_NAMES.adr}`
  for (const path of paths) {
    if (!path.startsWith(`${folder}/`) || path.slice(folder.length + 1).includes('/')) {
      continue
    }
    if (isAdrFileName(fileNameOf(path))) {
      problems.push(`${term} proposé non traité : ${path} (à accepter ou rejeter avec ${command} avant la clôture).`)
    } else if (/^\d{4}/.test(fileNameOf(path))) {
      problems.push(`Nom de fichier non reconnu : ${path} (attendu : NNNN-<slug>.md ; à renommer ou à retirer).`)
    }
  }
  const decided = new Set(paths.filter((path) => isProtectedAdrPath(path, config)).map(numberOfFile))
  for (const pattern of foreign?.lines ?? []) {
    for (const { title, value } of scopeLines(decisionsText ?? '', pattern)) {
      // The expected line, label and value both in the language of the document, is read below.
      if (foreign.project.test(value) && !(pattern === foreign.lines[0] && project.test(value))) {
        problems.push(`Entrée « ${title} » de ${FIXED_NAMES.decisions} : ligne de portée en français ; écris « ${scope.label} : ${scope.project} ».`)
      }
    }
  }
  for (const { title, value } of scopeLines(decisionsText ?? '', line)) {
    if (!project.test(value)) {
      continue
    }
    const numbers = [...new Set([...value.matchAll(cited)].map((match) => match[1]))]
    if (!numbers.length) {
      problems.push(`Entrée « ${title} » de ${FIXED_NAMES.decisions} : portée « ${scope.project} » sans numéro d'${term} valide (crée l'${term} selon la ${ADR_CREATION_RECIPE}, cite son numéro dans la ligne de portée (${term} NNNN), puis fais-le accepter avec ${command}, ou retire la portée « ${scope.project} »).`)
    }
    for (const number of numbers.filter((candidate) => !decided.has(candidate))) {
      problems.push(`Entrée « ${title} » de ${FIXED_NAMES.decisions} : ${term} ${number} ni accepté ni rejeté (absent de ${config.adrDir}/ et des dossiers rejetés ; à traiter avec ${command}).`)
    }
  }
  const byNumber = new Map()
  for (const path of paths.filter((candidate) => isAdrPath(candidate, config))) {
    byNumber.set(numberOfFile(path), [...(byNumber.get(numberOfFile(path)) ?? []), path])
  }
  for (const [number, files] of byNumber) {
    if (files.length > 1) {
      problems.push(`${term} ${number} en double : ${[...files].sort().join(', ')}.`)
    }
  }
  return problems
}
