// Language of the documents: of a work item (spec header), of the project (configuration file) and of an
// accepted ADR (its section titles), and the instruction that tells the agent which one to write in.
// Pure functions: no access to the disk, git or the environment.

import { adrSectionTitles } from './adr.mjs'
import { FIXED_NAMES } from './common.mjs'
import { VOCABULARIES } from './vocabulary.mjs'

export const LANGUAGES = Object.keys(VOCABULARIES)
const DEFAULT_LANGUAGE = 'fr'

// The `language` key of `source`, French when the key is absent. A declared value that is not a known
// language (empty and null included) is an error, never a fallback.
function declaredLanguage(source, origin) {
  const problem = languageProblem(source)
  if (problem) {
    throw new Error(languageMessage(origin, problem.value))
  }
  return Object.hasOwn(source, 'language') ? source.language : DEFAULT_LANGUAGE
}

// { key, value } when `source` declares a `language` that is not a known one, else null.
export function languageProblem(source) {
  return Object.hasOwn(source, 'language') && !LANGUAGES.includes(source.language) ? { key: 'language', value: source.language } : null
}

// What is said of an unknown language held by `origin` (a spec or the configuration file).
export function languageMessage(origin, value) {
  return `${origin} : « language » vaut ${JSON.stringify(value)} (valeurs admises : ${LANGUAGES.join(', ')}).`
}

// The language of a work item, from the header data of its spec: it never follows the project's.
// `origin` names what holds the header in the error: the spec file when the caller knows it.
export function workItemLanguage(data, origin = 'En-tête') {
  return declaredLanguage(data, origin)
}

// The vocabulary of the documents of a work item, from the header data of its spec.
export function workItemVocabulary(data) {
  return VOCABULARIES[workItemLanguage(data)]
}

// The language of the project: of its new work items and of its process section.
export function projectLanguage(config) {
  return declaredLanguage(config, 'Configuration')
}

// The vocabulary of an accepted ADR, read from its text: the language of which it carries at least one
// section title, when it carries none of another language. Null otherwise: the ADR has no language.
export function acceptedAdrVocabulary(text) {
  const titles = adrSectionTitles(text)
  const found = Object.values(VOCABULARIES).filter(({ adr }) => Object.values(adr.sections).some((title) => titles.includes(title)))
  return found.length === 1 ? found[0] : null
}

const LANGUAGE_NAMES = { fr: 'français', en: 'anglais' }

// The language the skills are written in: the titles, columns and keywords they cite are its terms.
const SKILLS_LANGUAGE = 'fr'

// Parts of the vocabulary left out of the correspondence: `criteria` holds keys, not terms, and only the CLI
// writes the two others.
const NOT_WRITTEN_BY_THE_AGENT = ['criteria', 'decisionEntry', 'process']

// The document under which the terms of each part of the vocabulary are listed: a part not named here is listed
// under its own key.
const DOCUMENTS = {
  sections: `${FIXED_NAMES.spec}, titres de section`,
  amendments: `${FIXED_NAMES.spec}, amendements`,
  amendmentEntries: `${FIXED_NAMES.spec}, amendements`,
  slices: FIXED_NAMES.plan,
  plan: FIXED_NAMES.plan,
  oneOffProofs: FIXED_NAMES.plan,
  epicPlan: `${FIXED_NAMES.plan} d’un EPIC`,
  review: FIXED_NAMES.review,
  followUps: FIXED_NAMES.report,
  adr: `ADR et ${FIXED_NAMES.decisions}`,
}

// The pairs [cited, written] of the terms held under the same keys, those that do not change left out.
function termPairs(cited, written) {
  if (typeof cited === 'string') return cited === written ? [] : [[cited, written]]
  return Object.keys(cited).flatMap((key) => termPairs(cited[key], written[key]))
}

// One line per document: each term of `cited` with the one of `written`, a pair given once.
function correspondence(written, cited) {
  const documents = new Map()
  for (const key of Object.keys(cited).filter((part) => !NOT_WRITTEN_BY_THE_AGENT.includes(part))) {
    const document = DOCUMENTS[key] ?? key
    const pairs = documents.get(document) ?? new Set()
    termPairs(cited[key], written[key]).forEach(([from, to]) => pairs.add(`${from} → ${to}`))
    documents.set(document, pairs)
  }
  return [...documents].filter(([, pairs]) => pairs.size > 0).map(([document, pairs]) => `- ${document} : ${[...pairs].join(' ; ')}`)
}

// The language instruction for the documents of `language`: one line that names it and, when it is not the
// language of the skills, what the terms they cite become.
function instructionIn(language) {
  const announce = `Langue des documents, des commits et de la PR : ${LANGUAGE_NAMES[language]}.`
  if (language === SKILLS_LANGUAGE) return announce
  return [
    announce,
    'Les skills citent les titres, colonnes et mots-clés en français ; dans les documents, écris leur équivalent (français → anglais) :',
    ...correspondence(VOCABULARIES[language], VOCABULARIES[SKILLS_LANGUAGE]),
    `Pour un titre absent de cette liste, reprends celui du template anglais (\`atelier template <nom>\`, avec \`--language ${language}\` pour une spec).`,
    `Tout autre texte français que tu recopies dans un document (donné par les skills, les modèles ou une sortie de la CLI, dont \`validationReason\`) s’y écrit en ${LANGUAGE_NAMES[language]}, sauf un nom de test, un chemin ou une référence (champ \`reference\` d’\`atelier decisions --json\`), recopiés tels quels.`,
  ].join('\n')
}

// The language instruction from `source`, the header data of the spec of the active work item or, without one,
// the configuration. Null for an unknown language: it is reported elsewhere, never replaced by French.
export function languageInstruction(source) {
  return languageProblem(source) ? null : instructionIn(declaredLanguage(source))
}
