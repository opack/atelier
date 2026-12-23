// Conventions of branch name and commit subject declared in .claude/atelier.json (FEAT-47):
// templates with variables and their validation, resolution from the configuration, construction of a
// branch name or a commit subject, test of a subject against a template, extraction of the identifier
// a subject carries, and whether an identifier is read by next-id (reserves-id).
// Pure functions: no access to the disk or git.

import { escapeRegExp, FIXED_NAMES, WORK_ITEM_TYPES } from './common.mjs'
import { branchNameIdentifiers, commitSubjectIdentifiers } from './identifiers.mjs'

const BRANCH_VARIABLES = ['type', 'ID', 'slug']
const COMMIT_VARIABLES = ['prefix', 'scope', 'ID', 'description']

const VARIABLES = { branchFormat: BRANCH_VARIABLES, commitFormat: COMMIT_VARIABLES }
const TOKEN = /<[^<>]*>/g
const BRANCH_CHARACTERS = /^[A-Za-z0-9._/-]*$/

function listVariables(key) {
  return VARIABLES[key].map((name) => `<${name}>`).join(', ')
}

function refusal(key, rule) {
  return `${key} refusé : ${rule}. Variables possibles : ${listVariables(key)}.`
}

// Rules on the shape of a branch name (a template with its variables replaced, or a built name);
// returns the broken rule, or null.
function branchShapeProblem(name) {
  if (name.includes('..')) return 'le nom ne doit pas contenir « .. »'
  if (name.includes('//')) return 'le nom ne doit pas contenir « // »'
  if (/^[/.]/.test(name)) return 'le nom ne doit pas commencer par « / » ou « . »'
  if (/[/.]$/.test(name)) return 'le nom ne doit pas se terminer par « / » ou « . »'
  if (name.endsWith('.lock')) return 'le nom ne doit pas se terminer par « .lock »'
  return null
}

// Problem of a template (a message naming the key, the broken rule and the possible variables), or
// null when it is valid. `null` itself (no convention) is valid.
function templateProblem(key, template) {
  if (template === null) return null
  if (typeof template !== 'string') return refusal(key, 'la valeur doit être une chaîne non vide ou null')
  if (template === '') return refusal(key, 'la valeur est vide (une chaîne non vide ou null est attendue)')
  const isBranch = key === 'branchFormat'
  if (!isBranch && /[\r\n]/.test(template)) return refusal(key, 'le modèle ne doit pas tenir sur plusieurs lignes')
  const tokens = template.match(TOKEN) ?? []
  const unknown = tokens.find((token) => !VARIABLES[key].includes(token.slice(1, -1)))
  if (unknown) return refusal(key, `variable inconnue ${unknown}`)
  const glued = template.match(/<[^<>]*><[^<>]*>/)
  if (glued) return refusal(key, `variables collées sans texte entre elles (${glued[0]})`)
  if (isBranch) {
    if (!tokens.includes('<ID>') && !tokens.includes('<slug>')) return refusal(key, 'le modèle doit contenir <ID> ou <slug>')
    const literal = template.replace(TOKEN, '')
    const forbidden = literal.match(/[^A-Za-z0-9._/-]/)
    if (forbidden) return refusal(key, `caractère « ${forbidden[0]} » interdit hors des variables (seuls A-Z a-z 0-9 . _ / - sont admis)`)
    const shape = branchShapeProblem(template.replace(TOKEN, 'x'))
    return shape ? refusal(key, shape) : null
  }
  const stray = template.replace(TOKEN, '').match(/[<>]/)
  if (stray) return refusal(key, `« ${stray[0]} » isolé hors des variables`)
  if (!tokens.includes('<description>')) return refusal(key, 'le modèle doit contenir <description>')
  const forbidden = template.match(/["`$]/)
  return forbidden ? refusal(key, `le modèle ne doit pas contenir « ${forbidden[0]} »`) : null
}

// Template of `key` resolved from the configuration: { template } (declared, default or null) or
// { error } (message of the refusal). A key absent from the configuration takes its default.
export function resolveTemplate(config, key) {
  const template = config[key]
  const error = templateProblem(key, template)
  return error ? { error } : { template }
}

// The conventions as `atelier status --json` shows them: the template, null, or the error message.
export function conventionsOf(config) {
  const shown = (key) => {
    const resolved = resolveTemplate(config, key)
    return resolved.error ?? resolved.template
  }
  return { branch: shown('branchFormat'), commit: shown('commitFormat') }
}

// Value problem of a variable: empty or on several lines.
function valueProblem(name, value) {
  if (typeof value !== 'string' || value.trim() === '') return `la valeur de <${name}> est vide`
  if (/[\r\n]/.test(value)) return `la valeur de <${name}> ne doit pas tenir sur plusieurs lignes`
  return null
}

// Replaces the variables of a template (function replacer: `$` in a value stays literal).
function substitute(template, values) {
  return template.replace(TOKEN, (token) => values[token.slice(1, -1)])
}

// Checks the values of the variables present in the template; returns the first problem, or null.
function valuesProblem(template, names, values, extra = () => null) {
  for (const name of names) {
    if (!template.includes(`<${name}>`)) continue
    const problem = valueProblem(name, values[name]) ?? extra(name, values[name])
    if (problem) return problem
  }
  return null
}

// Name of the branch of a work item: { value } or { error }. `template` is valid and not null.
export function buildBranchName(template, { type, id, slug }) {
  const values = { type: String(type ?? '').toLowerCase(), ID: id, slug }
  const problem = valuesProblem(template, BRANCH_VARIABLES, values, (name, value) => {
    const forbidden = value.match(/[^A-Za-z0-9._/-]/)
    return forbidden ? `la valeur de <${name}> (« ${value} ») contient le caractère « ${forbidden[0]} » hors de A-Z a-z 0-9 . _ / -` : null
  })
  if (problem) return { error: `branchFormat : ${problem}.` }
  const value = substitute(template, values)
  const shape = branchShapeProblem(value)
  return shape ? { error: `branchFormat : le nom construit « ${value} » est refusé : ${shape}.` } : { value }
}

// Subject of a commit: { value } or { error }. `template` is valid, or null (no convention: the
// description alone).
export function buildCommitSubject(template, { prefix, scope, id, description }) {
  const values = { prefix, scope, ID: id, description }
  if (template === null) {
    const problem = valueProblem('description', description)
    return problem ? { error: `commitFormat : ${problem}.` } : { value: description }
  }
  const problem = valuesProblem(template, COMMIT_VARIABLES, values)
  return problem ? { error: `commitFormat : ${problem}.` } : { value: substitute(template, values) }
}

// Regular expression of the subjects following the template: the literal text as written, a variable
// other than <ID> standing for a non-empty text on one line, <ID> for `idPattern`. `Revert "<subject>"`
// and `fixup! <subject>` follow it too. Trailing spaces of the template are ignored (git strips those
// of a subject). `template` is valid and not null.
function subjectPattern(template, idPattern) {
  const pieces = template.trimEnd().split(TOKEN)
  const names = template.trimEnd().match(TOKEN) ?? []
  const core = pieces.map((literal, index) => {
    const name = names[index]
    const variable = name === undefined ? '' : name === '<ID>' ? idPattern : '.+'
    return escapeRegExp(literal) + variable
  }).join('')
  return new RegExp(`^(?:${core}|Revert "${core}"|fixup! ${core})$`)
}

// Whether a commit subject follows the template, <ID> standing for one of `ids`.
export function subjectConforms(template, subject, ids) {
  const alternatives = ids.length ? ids.map(escapeRegExp).join('|') : '(?!)'
  return subjectPattern(template, `(?:${alternatives})`).test(subject)
}

// Identifier of an atelier work item type that a subject following the template carries in place of
// <ID> (`FEAT-60: draft` with `<ID>: <description>` → FEAT-60), or null: subject not following the
// template, template without <ID>, other type.
export function subjectIdentifier(template, subject) {
  if (!template.includes('<ID>')) return null
  const match = subjectPattern(template, '([A-Za-z]+-\\d+)').exec(subject)
  const found = match?.slice(1).find((group) => group !== undefined)
  return found && WORK_ITEM_TYPES.includes(found.split('-')[0].toUpperCase()) ? found.toUpperCase() : null
}

// Whether a subject closes a follow-up of a work item (FEAT-45): the documents commit of that work item
// with `close <ID>/F<n>` for description (`docs(work-items): [FIX-22] close FIX-22/F1` with the
// default). `template` is valid and not null.
export function closesFollowUp(template, subject) {
  const id = subjectIdentifier(template, subject)
  const number = id && subject.match(new RegExp(`close ${escapeRegExp(id)}/F(\\d+)`))?.[1]
  if (!number) return false
  const built = buildCommitSubject(template, { prefix: FIXED_NAMES.commitPrefix, scope: FIXED_NAMES.commitScope, id, description: `close ${id}/F${number}` })
  return built.value === subject
}

// Identifier of the work item whose follow-up a commit subject closes, or whose closing it reverts
// (`Revert "<subject>"`), or null (FIX-130). The subject must be the one built from the template,
// `close <ID>/Fn` alone without one: unlike closesFollowUp, the template needs no <ID>.
// `template` is valid, or null.
export function followUpClosingId(template, subject) {
  const closing = /^Revert "(.*)"$/.exec(subject)?.[1] ?? subject
  const [description, id] = /close ([A-Za-z]+-\d+)\/F\d+/.exec(closing) ?? []
  if (!id) return null
  const built = buildCommitSubject(template, { prefix: FIXED_NAMES.commitPrefix, scope: FIXED_NAMES.commitScope, id, description })
  // Git drops the trailing spaces of a subject.
  return built.value?.trimEnd() === closing ? id : null
}

// Whether a work item identifier is read by `atelier next-id` for a branch and a commit template
// (`template` is valid, or null): the branch carries it, or the subject built from the template does.
// The same functions as next-id decide.
// In a companion, next-id reads the companion only: its folders are the source, whatever the
// conventions, so every identifier is reserved (`companion`).
export function reservesIdentifier(id, branch, template, companion = false) {
  if (companion) return true
  const wanted = id.toUpperCase()
  if (branchNameIdentifiers(branch ?? '').includes(wanted)) return true
  if (template === null) return false
  const built = buildCommitSubject(template, { prefix: FIXED_NAMES.commitPrefix, scope: FIXED_NAMES.commitScope, id: wanted, description: 'description' })
  if (built.error) return false
  return commitSubjectIdentifiers(built.value).includes(wanted) || subjectIdentifier(template, built.value) === wanted
}
