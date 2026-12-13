import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { mjsFiles, readSource } from './helpers.mjs'
import { adrRecipeProblems } from './helpers-adr.mjs'

// Messages of lib/ that advise `atelier adr new` (FIX-118, ADR 0047): each one gives the recipe for
// creating an ADR (fetch, `atelier adr new`, commit alone and push), never the command alone. The
// usage text of `atelier adr` describes the syntax and is excepted.

const libDirectory = join(dirname(fileURLToPath(import.meta.url)), '..', 'lib')
const ADR_NEW = /\$\{\s*(?:FIXED_NAMES\.adr|NAME)\s*\}\s+new\b/

// source → the outermost template literals: { text (raw, backticks included), before (source up to it) }.
function templateLiterals(source) {
  const literals = []
  let depth = 0
  let opening = null
  for (const { type, text, start } of readSource(source)) {
    if (type !== 'template') continue
    if (source[start - 1] === '`' && depth++ === 0) opening = start - 1
    if (source[start + text.length] === '`' && --depth === 0) literals.push({ text: source.slice(opening, start + text.length + 1), before: source.slice(0, opening) })
  }
  return literals
}

describe('architecture : messages qui conseillent atelier adr new', () => {
  it("chaque texte de lib/ qui contient atelier adr new, hors usage de atelier adr, donne la recette de création d'un ADR [FIX-118 AC-4]", () => {
    const problems = []
    let found = 0
    for (const file of mjsFiles(libDirectory)) {
      const name = relative(libDirectory, file).split(sep).join('/')
      for (const { text, before } of templateLiterals(readFileSync(file, 'utf8'))) {
        if (!ADR_NEW.test(text) || /\bUSAGE\s*=\s*$/.test(before)) continue
        found++
        const missing = adrRecipeProblems(text)
        if (missing.length) problems.push(`${name} : ${missing.join(', ')} manquent dans ${text.slice(0, 160)}…`)
      }
    }
    assert.ok(found > 0, 'aucun texte de lib/ ne contient atelier adr new')
    assert.deepEqual(problems, [])
  })
})
