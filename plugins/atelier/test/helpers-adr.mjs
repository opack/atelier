import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { today } from '../lib/cli/common.mjs'
import { commitFiles, git, makeSlicedRepository, setHeader, workItemDirectoryOf } from './helpers.mjs'

// Shared by the ADR acceptance and rejection tests (FEAT-53).

const sections = { Contexte: 'Ce qui impose la décision.', Décision: '- On doit faire ainsi.', 'Alternatives rejetées': '- Statu quo : coûte.\n- Autre : coûte aussi.', Conséquences: '- Un coût accepté.' }

// Text of an ADR. `fields`: header lines after the title (default: Date empty, Chantiers d'origine
// FEAT-20); `body`: { section: text } replacing the default sections (a null text drops the section).
function adrText(number, { title = `Règle ${number}`, fields = ['- Date :', "- Chantiers d'origine : FEAT-20"], body = {} } = {}) {
  const all = { ...sections, ...body }
  const parts = Object.entries(all).filter(([, text]) => text !== null).map(([name, text]) => `## ${name}\n${text}\n`)
  return `# ${number}. ${title}\n\n${fields.join('\n')}\n\n${parts.join('\n')}`
}

const adrRoot = 'docs/adr'
const proposedFolder = 'docs/work-items/FEAT-20-x/adr'

// FEAT-20 active on feat/FEAT-20-x, git naming the agent (`user.name`: Claude), `main` files committed on main and merged,
// each of `branches` ({ name: files }) a local branch created from main, then `proposed` ({ name:
// text }) written, uncommitted, in the adr/ folder of FEAT-20. With `reviewed`, the spec of FEAT-20 records
// the review of every proposed ADR (`adrs_reviewed`, committed), as `atelier record-review spec-critic --adr` does.
function adrRepository({ main = {}, branches = {}, proposed = {}, reviewed = false } = {}) {
  const directory = makeSlicedRepository()
  git(directory, 'config', 'user.name', 'Claude')
  if (Object.keys(main).length) {
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, main, 'docs: adr')
  }
  for (const [branch, files] of Object.entries(branches)) {
    git(directory, 'switch', '-q', '-c', branch, 'main')
    commitFiles(directory, files, 'docs: adr de branche')
  }
  git(directory, 'switch', '-q', 'feat/FEAT-20-x')
  git(directory, 'merge', '-q', '--no-edit', 'main')
  const numbers = Object.keys(proposed).map((name) => name.slice(0, 4)).join(', ')
  if (reviewed && numbers) setHeader(directory, 'FEAT-20', { adrs_reviewed: numbers })
  const folder = join(workItemDirectoryOf(directory, 'FEAT-20'), 'adr')
  mkdirSync(folder, { recursive: true })
  for (const [name, text] of Object.entries(proposed)) writeFileSync(join(folder, name), text)
  return directory
}

// Paths of the uncommitted changes (untracked files one by one).
function changedPaths(directory) {
  return git(directory, 'status', '--porcelain', '--untracked-files=all', '--no-renames')
    .split('\n')
    .filter(Boolean)
    .map((line) => line.slice(3).replace(/^"|"$/g, ''))
    .sort()
}

// The ADRs 0001 to 0013 of a folder, wherever they are below it (superseded/ included): { name: text }.
function firstAdrsOf(directory) {
  return Object.fromEntries(readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return Object.entries(firstAdrsOf(join(directory, entry.name)))
    return /^00(0[1-9]|1[0-3])-/.test(entry.name) ? [[entry.name, readFileSync(join(directory, entry.name), 'utf8')]] : []
  }))
}

// Commits exactly `paths`, as /atelier:adr does: `git commit -- <paths>`, without `git add`.
function commitPaths(directory, paths) {
  git(directory, 'commit', '-q', '-m', 'docs: adr', '--', ...paths)
}

// The recipe for creating an ADR (FIX-118): a text that points to /atelier:plan §5 step 4 and sums
// it up in three steps, in this order: fetch the remote, `atelier adr new`, commit the ADR alone and
// push it to reserve its number. `text` is a message or, in a source, a template literal (the `adr`
// of `atelier adr new` may then be an interpolation). Returns the missing parts (empty: the recipe).
function adrRecipeProblems(source) {
  const text = source.replace(/\$\{[^}]*\}/g, '${}') // an interpolation (${VOCABULARY.adr.term}) holds dots
  const problems = []
  if (!/\/atelier:plan\b[^.;]*§\s?5[^.;]*étape 4/.test(text)) problems.push('renvoi à /atelier:plan §5 étape 4')
  const fetch = text.search(/r[ée]cup[éè]r\w*[^.;]*remote|\bfetch\b/i)
  const create = text.search(/atelier (?:adr|\$\{\}) new\b/)
  const reserve = text.search(/commit\w*[^.;]*seul/i)
  if (fetch === -1) problems.push('récupération du remote')
  if (create === -1) problems.push('atelier adr new')
  if (reserve === -1) problems.push("commit de l'ADR seul")
  if (!/pouss|\bpush/i.test(text.slice(Math.max(reserve, 0)))) problems.push('push après le commit')
  if (!/réserv/i.test(text)) problems.push('réservation du numéro')
  if (fetch !== -1 && create !== -1 && reserve !== -1 && !(fetch < create && create < reserve)) problems.push('ordre : remote, atelier adr new, commit')
  return problems
}

function assertAdrRecipe(text, label) {
  assert.deepEqual(adrRecipeProblems(text), [], `${label} : recette incomplète dans :\n${text}`)
}

// `adrRepository` whose proposed ADRs are all reviewed (their acceptance is not refused).
const reviewedAdrRepository = (options = {}) => adrRepository({ ...options, reviewed: true })

export { adrText, adrRoot, proposedFolder, adrRepository, reviewedAdrRepository, changedPaths, today, firstAdrsOf, commitPaths, adrRecipeProblems, assertAdrRecipe }
