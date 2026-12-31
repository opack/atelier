// Spec of a work item: required sections and their completeness, and the amendments section.
// Pure functions: no access to the disk, git or the environment.

import { DEFAULT_CONFIG, WORK_ITEM_TYPES, escapeRegExp, parseFrontMatter } from './common.mjs'
import { BRANCH_BASE_FIELD, headerDeclaredBase, integrationOptionProblems, isEpicHeader, wholeAncestor } from './integration.mjs'
import { ledBranches } from './protected-branches.mjs'
import { CLOSED_STATUSES, parseRelations } from './relations.mjs'
import { CRITERION_EXAMPLE, CRITERION_ID } from './criteria.mjs'
import { VOCABULARY, perVocabulary } from './vocabulary.mjs'
import { workItemVocabulary } from './language.mjs'

// ---------- Spec completeness and amendments ----------

// Recommended answer to "should this work item follow TDD?", per type. Only a suggestion:
// the human always decides, in the `tdd` field of the spec header. An EPIC implements nothing:
// it is always `tdd: no`. A SPIKE is `tdd: no` by default, `yes` on request. Neither is asked the question.
export const TDD_RECOMMENDATION = { FEAT: 'yes', FIX: 'yes', REF: 'yes', TEC: 'no', SPIKE: 'no', EPIC: 'no' }

// What the spec checks read with a vocabulary:
// - `required`: the sections required before signature, per work item type;
// - `criteria`: per type, the section that must contain a numbered acceptance criterion (AC-1, AC-2...);
// - `amendmentsHeading`: the heading of the amendments section.
const termsOf = perVocabulary((vocabulary) => ({
  required: Object.fromEntries(Object.entries(vocabulary.sections).map(([type, titles]) => [type, Object.values(titles)])),
  criteria: Object.fromEntries(Object.entries(vocabulary.criteria).map(([type, key]) => [type, vocabulary.sections[type][key]])),
  amendmentsHeading: new RegExp(`^## ${escapeRegExp(vocabulary.amendments)}[ \\t]*$`),
}))

// The required sections in French.
export const REQUIRED_SECTIONS = termsOf(workItemVocabulary({})).required

// A section matches when its heading (without its number) starts with the whole words of the title:
// the case does not count, the accents do (they tell « Verification » from « Vérification »), written
// composed or decomposed.
function headingMatches(heading, title) {
  const fold = (text) => text.normalize('NFC').toLowerCase()
  const [written, expected] = [fold(heading), fold(title)]
  return written.startsWith(expected) && !/^[\p{L}\p{M}\p{N}]/u.test(written.slice(expected.length))
}

export function splitSections(body) {
  const sections = []
  let current = null
  for (const line of body.split(/\r?\n/)) {
    const heading = line.match(/^##\s+(?:\d+\.\s*)?(.+?)\s*$/)
    if (heading && !line.startsWith('###')) {
      current = { title: heading[1], lines: [] }
      sections.push(current)
    } else if (current) {
      current.lines.push(line)
    }
  }
  return sections
}

// Content that only consists of template guidance, empty list markers or labels alone (with or without
// a space before the colon) counts as empty.
export function meaningfulContent(lines) {
  return lines
    .join('\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .map((line) => line.replace(/^\s*(?:[-*]|\d+\.)\s*(?:\[[ xX]\])?\s*/, '').trim())
    .filter((line) => line.length > 0 && !/^[\p{L}\p{M}' /]+\s?:$/u.test(line))
    .join('\n')
}

// An ellipsis written apart (after a line start, a space or a table bar) stands for missing text.
// Glued to the previous character, it is punctuation.
const UNFINISHED_TEXT = /(?:^|[\s|])…/m

// Hides code from the search for unfinished text. Fenced blocks are removed: opened by ``` or ~~~,
// possibly indented, in a list item or in a quote; closed by a fence of the same character, at
// least as long, preceded only by indentation or quote markers; or running to the end of the text.
// Inline spans (a run of N backticks closed by exactly N on the same line) become a neutral
// character, neither a space nor a `|`, so that an ellipsis glued to a span stays glued.
export function hideCode(text) {
  const kept = []
  let fence = null
  for (const line of text.split('\n')) {
    if (fence) {
      const closing = line.match(/^\s*(?:>\s*)*(`{3,}|~{3,})\s*$/)
      if (closing && closing[1][0] === fence[0] && closing[1].length >= fence.length) {
        fence = null
      }
      continue
    }
    const marker = line.match(/^\s*(?:>\s*)*(?:(?:[-*+]|\d+\.)\s+(?:\[[ xX]\]\s+)?)?(`{3,}|~{3,})(.*)$/)
    if (marker && !(marker[1][0] === '`' && marker[2].includes('`'))) {
      fence = marker[1]
      continue
    }
    kept.push(line.replace(/(?<!`)(`+)(?!`).+?(?<!`)\1(?!`)/g, 'x'))
  }
  return kept.join('\n')
}

// ---------- Supervision level ----------

export const SUPERVISION_LEVELS = ['full', 'light', 'minimal']
export const DEFAULT_SUPERVISION = 'full'

const ALLOWED_LEVELS = `valeurs admises : ${SUPERVISION_LEVELS.join(', ')}`

// An empty or absent value means "not declared".
const declared = (value) => value !== undefined && value !== ''

// Problem of the `supervision` field of the spec header, or null.
export function specSupervisionProblem(value) {
  if (!declared(value) || SUPERVISION_LEVELS.includes(value)) {
    return null
  }
  return `En-tête : « supervision » vaut « ${value} » (${ALLOWED_LEVELS}). Corrige la valeur (par amendement si la spec est signée) ; en brouillon, un champ vide prend le défaut du projet.`
}

// Problem of the `supervision` key of the configuration file (`configLabel`), or null.
// A declared `null` is an error, not an absence: the key is tested with `hasOwn`.
export function configSupervisionProblem(config, configLabel) {
  if (!config || !Object.hasOwn(config, 'supervision') || config.supervision === '') {
    return null
  }
  if (SUPERVISION_LEVELS.includes(config.supervision)) {
    return null
  }
  return `Configuration : « supervision » vaut ${JSON.stringify(config.supervision)} dans ${configLabel} (${ALLOWED_LEVELS}).`
}

// The supervision level of a work item: the spec field, else the project configuration, else the default (`full`).
// { supervision, problem }: an invalid source gives a problem and never a fallback; a valid spec keeps
// its level despite an invalid configuration (whose problem is still reported). An EPIC has no level.
export function resolveSupervision(data, config, configLabel) {
  const specProblem = specSupervisionProblem(data.supervision)
  const configProblem = configSupervisionProblem(config, configLabel)
  const problem = [specProblem, configProblem].filter(Boolean).join(' ') || null
  if (isEpicHeader(data)) {
    return { supervision: null, problem: configProblem }
  }
  if (specProblem) {
    return { supervision: null, problem }
  }
  if (declared(data.supervision)) {
    return { supervision: data.supervision, problem }
  }
  if (configProblem) {
    return { supervision: null, problem }
  }
  return { supervision: declared(config?.supervision) ? config.supervision : DEFAULT_SUPERVISION, problem: null }
}

// Shown names of the supervision levels, and of a level that cannot be resolved: displayed text, the
// same whatever the language of the documents.
export const SUPERVISION_LABELS = Object.freeze({
  full: 'supervision complète',
  light: 'supervision légère',
  minimal: 'supervision minimale',
  invalid: 'supervision invalide',
})

// The shown name of the supervision of a work item summary (`supervision`, `supervisionProblem`, `type`),
// or null: an EPIC and a work item without spec have no level to show, and a level that is missing
// because of a problem is shown as invalid.
export function supervisionLabel({ supervision, supervisionProblem, type }) {
  if (supervision) {
    return SUPERVISION_LABELS[supervision] ?? null
  }
  return supervisionProblem && !isEpicHeader({ type }) ? SUPERVISION_LABELS.invalid : null
}

// The problems of a spec text: { problems, configProblem }. The configuration problem (`configLabel`
// names the file) is kept apart from the gaps of the spec, which are `problems`. The spec is read in the
// language of its header.
export function checkSpecParts(text, config = DEFAULT_CONFIG, configLabel) {
  return specParts(text, config, configLabel, null)
}

// `vocabulary`: the one to read the sections with; without it, the one of the header. An unknown language
// is a problem of the spec, whose sections then cannot be read.
function specParts(text, config, configLabel, vocabulary) {
  const problems = []
  const { data, body } = parseFrontMatter(text)
  for (const key of ['id', 'type', 'title']) {
    if (!data[key]) {
      problems.push(`En-tête : « ${key} » manquant.`)
    }
  }
  if (!['yes', 'no'].includes(data.tdd)) {
    problems.push('En-tête : « tdd » doit valoir yes ou no. C’est une décision humaine : ce chantier suit-il le TDD (tests écrits, commités et figés avant l’implémentation) ?')
  }
  const type = (data.type ?? '').toUpperCase()
  if (type === 'EPIC' && data.tdd === 'yes') {
    problems.push('En-tête : un EPIC n’implémente rien, il est toujours en « tdd: no ».')
  }
  problems.push(...integrationOptionProblems(data))
  const specSupervision = type === 'EPIC' ? null : specSupervisionProblem(data.supervision)
  if (specSupervision) {
    problems.push(specSupervision)
  }
  if (type === 'EPIC' && declared(data.supervision)) {
    problems.push('En-tête : un EPIC n’a pas de niveau de supervision, le champ « supervision » doit rester vide.')
  }
  const configProblem = configSupervisionProblem(config, configLabel)
  if (!WORK_ITEM_TYPES.includes(type)) {
    problems.push(`En-tête : type « ${data.type ?? ''} » inconnu (attendu : ${WORK_ITEM_TYPES.join(', ')}).`)
    return { problems, configProblem }
  }
  let terms
  try {
    terms = termsOf(vocabulary ?? workItemVocabulary(data))
  } catch (error) {
    problems.push(error.message)
    return { problems, configProblem }
  }
  const required = terms.required[type]
  const sections = splitSections(body)
  for (const title of required) {
    const section = sections.find((candidate) => headingMatches(candidate.title, title))
    if (!section) {
      problems.push(`Section « ${title} » absente.`)
      continue
    }
    const content = meaningfulContent(section.lines)
    if (!content) {
      problems.push(`Section « ${title} » vide.`)
      continue
    }
    if (UNFINISHED_TEXT.test(hideCode(section.lines.join('\n').replace(/<!--[\s\S]*?-->/g, 'x')))) {
      problems.push(`Section « ${title} » : texte à compléter (« … » isolé). S'il est voulu, mets-le en code en ligne.`)
    }
    if (terms.criteria[type] === title && !CRITERION_ID.test(content)) {
      problems.push(`Section « ${title} » : aucun critère numéroté (${CRITERION_EXAMPLE}).`)
    }
  }
  return { problems, configProblem }
}

// Problems of the `branch_base` of a spec header against the known work items (`index`, see buildWorkItemIndex):
// a base has no place under an EPIC delivered as a whole, must be readable (`unavailable`, why it is not, or
// null) and must not be the branch of an open work item. Nothing is said of a closed work item, whose base may
// be gone.
export function branchBaseProblems(data, index, unavailable) {
  const declared = headerDeclaredBase(data)
  if (!declared || CLOSED_STATUSES.includes(data.status)) {
    return []
  }
  const epic = wholeAncestor(index, parseRelations(data).parent[0])
  if (epic) {
    return [`En-tête : « ${BRANCH_BASE_FIELD} » n’a pas sa place sous ${epic}, livré d’un bloc : la base est la branche de cet EPIC ; retire « ${BRANCH_BASE_FIELD} ».`]
  }
  if (unavailable) {
    return [unavailable]
  }
  const carrier = ledBranches(index).get(declared.branch)
  if (!carrier) {
    return []
  }
  const parentAdvice = carrier.isEpic ? ` Pour partir de cet EPIC, rattache le chantier par « rel_parent: ${carrier.id} » et retire « ${BRANCH_BASE_FIELD} ».` : ''
  return [`En-tête : « ${BRANCH_BASE_FIELD} » vaut « ${declared.branch} », la branche du chantier ouvert ${carrier.id} : une base est une branche qui reçoit des chantiers clos.${parentAdvice}`]
}

// All the problems of a spec text, the configuration problem last.
export function checkSpec(text, config = DEFAULT_CONFIG, vocabulary) {
  const { problems, configProblem } = specParts(text, config, undefined, vocabulary)
  return configProblem ? [...problems, configProblem] : problems
}

const SECTION_END = /^#{1,2}\s/

// The space before the colon is optional when reading.
export const ENTRY_START = /^- \d{4}-\d{2}-\d{2}\s?: /

// Same, the list dash being optional (an entry with or without the dash that parseAmendments keeps).
export const ENTRY_START_OPTIONAL_DASH = /^(?:- )?\d{4}-\d{2}-\d{2}\s?: /

// Line ranges [start, end) of every amendments section, heading included, in LF lines.
function amendmentSectionRanges(lines, vocabulary) {
  const { amendmentsHeading } = termsOf(vocabulary)
  const ranges = []
  for (let start = 0; start < lines.length; start += 1) {
    if (!amendmentsHeading.test(lines[start])) {
      continue
    }
    let end = start + 1
    while (end < lines.length && !SECTION_END.test(lines[end])) {
      end += 1
    }
    ranges.push([start, end])
  }
  return ranges
}

// Reads the amendments section of a spec (or of its body).
// Returns { sectionCount, entries, rest }: `entries` are the dated first-level list items with
// their indented continuation lines (HTML comments of the section ignored); `rest` is the text
// outside the entries — the rest of the file, plus any other text of the section, which counts
// as spec body. With several sections, only `sectionCount` is meaningful.
export function parseAmendments(text, vocabulary = VOCABULARY) {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const ranges = amendmentSectionRanges(lines, vocabulary)
  if (ranges.length !== 1) {
    return { sectionCount: ranges.length, entries: [], rest: lines.join('\n') }
  }
  const [start, end] = ranges[0]
  const sectionText = lines.slice(start + 1, end).join('\n').replace(/<!--[\s\S]*?-->/g, '')
  const entries = []
  const otherLines = []
  let current = null
  for (const line of sectionText.split('\n').map((candidate) => candidate.trimEnd())) {
    if (ENTRY_START.test(line)) {
      current = [line]
      entries.push(current)
    } else if (!line) {
      continue
    } else if (current && /^\s/.test(line)) {
      current.push(line)
    } else {
      current = null
      otherLines.push(line)
    }
  }
  const rest = [...lines.slice(0, start + 1), ...otherLines, ...lines.slice(end)].join('\n')
  return { sectionCount: 1, entries: entries.map((entryLines) => entryLines.join('\n')), rest }
}

// Adds `- <entry>` at the end of the amendments section, wherever it is, or creates the
// section at the end of the file. Keeps the file's line endings.
export function appendAmendmentEntry(text, entry, vocabulary = VOCABULARY) {
  const lineEnding = text.includes('\r\n') ? '\r\n' : '\n'
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const [range] = amendmentSectionRanges(lines, vocabulary)
  let result
  if (!range) {
    result = `${lines.join('\n').replace(/\s*$/, '')}\n\n## ${vocabulary.amendments}\n- ${entry}\n`
  } else {
    // After the last non-blank line of the section, so that blank lines before the next heading stay.
    let last = range[1] - 1
    while (last > range[0] && !lines[last].trim()) {
      last -= 1
    }
    result = [...lines.slice(0, last + 1), `- ${entry}`, ...lines.slice(last + 1)].join('\n')
  }
  return result.replace(/\n/g, lineEnding)
}

// Whether the amendment entries differ between two versions of the spec text, each read in the language
// of its header.
export function amendmentsDiffer(text, otherText) {
  const entries = (candidate) => {
    const { data, body } = parseFrontMatter(candidate)
    return parseAmendments(body, workItemVocabulary(data))
  }
  const [one, other] = [entries(text), entries(otherText)]
  return one.sectionCount !== other.sectionCount || one.entries.join('\0') !== other.entries.join('\0')
}
