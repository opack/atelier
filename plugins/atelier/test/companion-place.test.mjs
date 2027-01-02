import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { mainCopyOf, placementProblem } from '../lib/companion-place.mjs'

// The placement rule of a companion (FEAT-111), on facts already gathered: canonical paths, whether git ignores
// the folder, the git directory, the linked worktrees, tracked files inside it, a link between the root and it.

const ROOT = resolve('/projet')
const inRoot = (...parts) => join(ROOT, ...parts)

// The facts of a companion `companion` of the project ROOT, ignored by git unless `facts` says otherwise.
function placement(companion, facts = {}) {
  return placementProblem({ root: ROOT, companion, ignored: true, gitDirectory: inRoot('.git'), linkedWorktrees: [], tracked: false, throughLink: false, ignoreCase: false, ...facts })
}

describe('placementProblem', () => {
  it('accepte un dossier ignoré de l’arbre du projet, et un dossier hors du projet même non ignoré [FEAT-111 AC-2]', () => {
    for (const companion of [inRoot('.atelier', 'companion'), inRoot('notes', 'companion')]) {
      assert.equal(placement(companion), null, companion)
    }
    assert.equal(placement(resolve('/ailleurs/compagnon'), { ignored: false }), null)
  })

  it('refuse un dossier de l’arbre que git n’ignore pas, avec « distinct » et la ligne ancrée à poser [FEAT-111 AC-2, AC-3]', () => {
    const companion = inRoot('notes', 'companion')
    const problem = placement(companion, { ignored: false })
    assert.equal(typeof problem, 'string')
    assert.ok(problem.includes(companion), problem)
    assert.match(problem, /distinct/)
    assert.ok(problem.includes('/notes/companion/'), problem)
  })

  it('refuse, même ignorés, .atelier lui-même, le dossier git, des fichiers suivis, un lien et un worktree lié, sans conseiller d’exclusion [FEAT-111 AC-2, AC-3]', () => {
    const worktree = resolve('/worktrees/app-2')
    const cases = {
      '.atelier lui-même': [inRoot('.atelier'), {}],
      'sous le dossier git': [inRoot('.git', 'companion'), {}],
      'fichiers suivis du projet': [inRoot('docs'), { tracked: true }],
      'atteint par un lien': [inRoot('alias', 'companion'), { throughLink: true }],
      'dans un worktree lié': [join(worktree, '.atelier', 'companion'), { linkedWorktrees: [worktree] }],
    }
    for (const [label, [companion, facts]] of Object.entries(cases)) {
      const problem = placement(companion, facts)
      assert.equal(typeof problem, 'string', label)
      assert.ok(problem.includes(companion), `${label} : ${problem}`)
      assert.ok(!problem.includes('info/exclude'), `${label} : ${problem}`)
    }
  })

  it('juge un chemin d’une autre casse comme le chemin réel quand le système ignore la casse [FEAT-111 AC-2]', () => {
    const worktree = resolve('/worktrees/app-2')
    const cases = {
      '.Atelier': [inRoot('.Atelier'), {}],
      '.GIT/companion': [inRoot('.GIT', 'companion'), {}],
      'worktree lié': [resolve('/Worktrees/App-2/.atelier/companion'), { linkedWorktrees: [worktree] }],
    }
    for (const [label, [companion, facts]] of Object.entries(cases)) {
      assert.equal(typeof placement(companion, { ...facts, ignoreCase: true }), 'string', label)
    }
  })
})

describe('mainCopyOf', () => {
  it('rend la copie principale, racine qui porte le dossier git commun [FEAT-111 AC-3]', () => {
    assert.equal(mainCopyOf({ commonDirectory: inRoot('.git'), bare: false }), ROOT)
  })

  it('ne rend aucune copie principale pour un dépôt nu ou un dossier git séparé de toute racine de travail [FEAT-111 AC-3]', () => {
    for (const facts of [
      { commonDirectory: resolve('/depots/app.git'), bare: true },
      { commonDirectory: inRoot('.git'), bare: true },
      { commonDirectory: resolve('/depots/app.git'), bare: false },
    ]) {
      assert.equal(mainCopyOf(facts), null, JSON.stringify(facts))
    }
  })
})

describe('placementProblem, facts git could not establish', () => {
  it('refuse un emplacement dont un fait est inconnu, jamais l’accepter [FEAT-111 AC-2]', () => {
    const inside = inRoot('.atelier', 'companion')
    const outside = resolve('/ailleurs/compagnon')
    const cases = {
      'ignoré inconnu': [inside, { ignored: null }],
      'fichiers suivis inconnus': [inside, { tracked: null }],
      'worktrees inconnus, dans l’arbre': [inside, { linkedWorktrees: null }],
      'dossier git inconnu, dans l’arbre': [inside, { gitDirectory: null }],
      'worktrees inconnus, hors du projet': [outside, { linkedWorktrees: null }],
      'lien inconnu': [inside, { throughLink: null }],
    }
    for (const [label, [companion, facts]] of Object.entries(cases)) {
      const problem = placement(companion, facts)
      assert.equal(typeof problem, 'string', label)
      assert.ok(problem.includes(companion), `${label} : ${problem}`)
    }
  })
})
