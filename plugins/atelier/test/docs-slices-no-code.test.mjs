import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

// The declaration of a slice without code deliverable in the plan template, the skills and agent
// that write or review a plan, and the site: the segment, the rule of set-reviewed and check-plan,
// and its limit in a companion.

const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url))
const text = (relativePath) => readFileSync(join(repositoryRoot, relativePath), 'utf8').replace(/\r\n/g, '\n')
const declaration = /sans livrable de code/i
const paragraphs = (content) => content.split(/\n\s*\n/)
const paragraphsMatching = (content, ...patterns) => paragraphs(content).filter((paragraph) => patterns.every((pattern) => pattern.test(paragraph)))
const lineMatching = (content, ...patterns) => content.split('\n').find((line) => patterns.every((pattern) => pattern.test(line)))

describe('slice without code deliverable in the plan template and the instructions', () => {
  it('le template du plan donne en exemple une entrée de tranche terminée par « — sans livrable de code » [TEC-64 AC-11]', () => {
    const plan = text('plugins/atelier/templates/plan.md')
    const slices = plan.split(/^## Tranches\s*$/m)[1]?.split(/^## /m)[0] ?? ''
    assert.match(slices, /^\d+\. .*— sans livrable de code\s*(-->)?\s*$/m, slices)
  })

  it('la skill plan et l’agent planner expliquent quand déclarer une tranche sans livrable de code [TEC-64 AC-11]', () => {
    for (const file of ['plugins/atelier/skills/plan/SKILL.md', 'plugins/atelier/agents/planner.md']) {
      assert.ok(lineMatching(text(file), declaration, /TDD : non|tranche/i), file)
    }
  })

  it('la skill review décrit l’exception de la tranche vide pour une tranche déclarée [TEC-64 AC-11]', () => {
    const review = text('plugins/atelier/skills/review/SKILL.md')
    assert.ok(paragraphsMatching(review, /tranche vide/i, declaration).length, 'paragraphe « tranche vide » qui cite la déclaration')
  })
})

describe('slice without code deliverable on the site', () => {
  it('la conception décrit la déclaration et la règle : un document du dossier autre que spec.md et review.md [TEC-64 AC-11]', () => {
    const conception = text('site/cycle/conception.md')
    assert.ok(paragraphsMatching(conception, declaration, /spec\.md/, /review\.md/).length, 'paragraphe de la règle dans site/cycle/conception.md')
  })

  it('la revue décrit l’exception de la tranche vide pour une tranche déclarée [TEC-64 AC-11]', () => {
    const reviewPage = text('site/cycle/revue.md')
    assert.ok(paragraphsMatching(reviewPage, /tranche vide/i, declaration).length, 'paragraphe « tranche vide » de site/cycle/revue.md')
  })

  it('la référence des commandes cite la déclaration pour set-reviewed et check-plan [TEC-64 AC-11]', () => {
    const commands = text('site/reference/commandes.md')
    assert.ok(lineMatching(commands, /^\| `atelier set-reviewed`/, declaration), 'ligne de set-reviewed')
    assert.ok(lineMatching(commands, /^\| `atelier check-plan/, declaration), 'ligne de check-plan')
  })

  it('le site dit que la déclaration est ignorée en compagnon [TEC-64 AC-11]', () => {
    const found = ['site/projet/compagnon.md', 'site/reference/limites.md']
      .flatMap((file) => paragraphsMatching(text(file), declaration, /compagnon/i))
    assert.ok(found.length, 'paragraphe de la limite en compagnon')
  })
})
