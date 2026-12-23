// Language of the documents: of a work item (spec header), of the project (configuration file) and of an
// accepted ADR (its section titles).
// Pure functions: no access to the disk, git or the environment.

import { adrSectionTitles } from './adr.mjs'
import { VOCABULARIES } from './vocabulary.mjs'

const LANGUAGES = Object.keys(VOCABULARIES)
const DEFAULT_LANGUAGE = 'fr'

// The `language` key of `source`, French when the key is absent. A declared value that is not a known
// language (empty and null included) is an error, never a fallback.
function declaredLanguage(source, origin) {
  if (!Object.hasOwn(source, 'language')) {
    return DEFAULT_LANGUAGE
  }
  if (!LANGUAGES.includes(source.language)) {
    throw new Error(`${origin} : « language » vaut ${JSON.stringify(source.language)} (valeurs admises : ${LANGUAGES.join(', ')}).`)
  }
  return source.language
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
