import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { subjectConforms, subjectIdentifier } from '../lib/conventions.mjs'
import { atelierRun, commit, epicPlan, git, makeRepository, pointTo, writeWorkItem } from './helpers.mjs'
import { followUpClosingId } from '../lib/conventions.mjs'

// Commit subjects checked against `commitFormat` (FEAT-47): a subject tested against a template,
// and `atelier check-commits` on the commits of the active work item.

const DEFAULT_COMMIT = '<prefix>(<scope>): [<ID>] <description>'
const COMMIT_VARIABLES = ['<prefix>', '<scope>', '<ID>', '<description>']

// Rewrites the configuration of the repository with the declared keys only.
function configure(directory, conventions = {}) {
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...conventions }))
}

// Commits the spec of `id` (written on the current branch, `branch:` set to it) with `subject`.
function commitSpec(directory, spec, subject) {
  writeWorkItem(directory, spec)
  git(directory, 'add', '-A')
  commit(directory, subject)
}

function shortHash(directory, ref = 'HEAD') {
  return git(directory, 'log', '-1', '--format=%h', ref).trim()
}

function checkCommits(directory) {
  return atelierRun(directory, 'check-commits')
}

describe('a subject tested against a commit template', () => {
  it('ne juge conformes que les sujets au format, Revert et fixup! compris, avec l’identifiant exact [FEAT-47 AC-7]', () => {
    const conforming = [
      'feat(cli): [FEAT-12] add export',
      'Revert "feat(cli): [FEAT-12] add export"',
      'fixup! feat(cli): [FEAT-12] add export',
    ]
    const notConforming = [
      'feat(cli): [FEAT-13] add export',
      'feat: [FEAT-12] add export',
      'feat(cli): [FEAT-12] ',
      'feat(cli): [FEAT-120] add export',
      'feat(): [FEAT-12] add export',
      'Revert "feat: [FEAT-12] add export"',
      'fixup! feat(cli): [FEAT-13] add export',
    ]
    for (const subject of conforming) assert.equal(subjectConforms(DEFAULT_COMMIT, subject, ['FEAT-12']), true, subject)
    for (const subject of notConforming) assert.equal(subjectConforms(DEFAULT_COMMIT, subject, ['FEAT-12']), false, subject)
  })

  it('lit tel quel le texte littéral du modèle, crochets et parenthèses compris [FEAT-47 AC-7]', () => {
    const template = '[<ID>] (<scope>) <description>'
    assert.equal(subjectConforms(template, '[FEAT-12] (cli) add export', ['FEAT-12']), true)
    assert.equal(subjectConforms(template, '[FEAT-12] cli add export', ['FEAT-12']), false)
    assert.equal(subjectConforms(template, 'F (cli) add export', ['FEAT-12']), false)
  })

  it('compare le sujet au modèle sans les espaces finales du modèle (git les retire du sujet)', () => {
    assert.equal(subjectConforms('<description> (<ID>) ', 'add export (FEAT-12)', ['FEAT-12']), true)
  })

  it('accepte l’identifiant de chacun des chantiers donnés [FEAT-47 AC-10]', () => {
    assert.equal(subjectConforms('<ID>: <description>', 'FEAT-13: add export', ['FEAT-12', 'FEAT-13']), true)
    assert.equal(subjectConforms('<ID>: <description>', 'FIX-5: add export', ['FEAT-12', 'FEAT-13']), false)
  })
})

describe('the identifier read in a commit subject', () => {
  it('sujet qui contient deux fois le motif : le premier identifiant, dans un Revert aussi [FEAT-90 AC-10]', () => {
    const subject = 'fix(page): [FIX-5] annule feat(y): [FEAT-3] z'
    assert.equal(subjectIdentifier(DEFAULT_COMMIT, subject), 'FIX-5')
    assert.equal(subjectIdentifier(DEFAULT_COMMIT, `Revert "${subject}"`), 'FIX-5')
  })

  it('identifiant cité dans la description : celui de la place de <ID>, en tête ou en fin de sujet selon le format [FEAT-90 AC-10]', () => {
    assert.equal(subjectIdentifier(DEFAULT_COMMIT, 'feat(page): [FEAT-1] cite [FEAT-2] ici'), 'FEAT-1')
    assert.equal(subjectIdentifier('<description> (<ID>)', 'annule la page (FEAT-3) (FIX-5)'), 'FIX-5')
    assert.equal(subjectIdentifier('<description> <ID>', 'annule FEAT-3 pour FIX-5'), 'FIX-5')
  })
})

// main, then the branch of FEAT-12 carrying, in order: a commit of another work item before the spec,
// the commit adding the spec, conforming commits, a non-conforming one, and a merge of main (default
// message of git) bringing commits of main that do not follow the format.
function workItemBranch() {
  const directory = makeRepository('main')
  git(directory, 'switch', '-q', '-c', 'feat/FEAT-12-export')
  commit(directory, 'earlier work of FIX-3')
  commitSpec(directory, { id: 'FEAT-12', tdd: 'no' }, 'docs(work-items): [FEAT-12] spec draft')
  pointTo(directory, 'FEAT-12')
  commit(directory, 'feat(cli): [FEAT-12] add export')
  commit(directory, 'wip export')
  const wrong = shortHash(directory)
  git(directory, 'switch', '-q', 'main')
  commit(directory, 'chore: main stuff')
  git(directory, 'switch', '-q', 'feat/FEAT-12-export')
  git(directory, 'merge', '-q', '--no-ff', '--no-edit', 'main')
  commit(directory, 'Revert "feat(cli): [FEAT-12] add export"')
  return { directory, wrong }
}

describe('the work item whose follow-up a subject closes', () => {
  it('se lit dans la fermeture et dans son annulation, que la description finisse ou non le modèle, espace finale comprise [FIX-130 AC-5]', () => {
    const closings = {
      '<description> [<ID>]': 'close FEAT-9/F1 [FEAT-9]',
      '<description> (<scope>)': 'close FEAT-9/F1 (work-items)',
      // Git drops the trailing space of the subject.
      '<ID>: <description> ': 'FEAT-9: close FEAT-9/F1',
    }
    for (const [template, closing] of Object.entries(closings)) {
      assert.equal(followUpClosingId(template, closing), 'FEAT-9', template)
      assert.equal(followUpClosingId(template, `Revert "${closing}"`), 'FEAT-9', `annulation, ${template}`)
    }
  })
})

describe('atelier check-commits', () => {
  it('liste le seul commit non conforme du chantier, rappelle le format et sort avec le code 2 [FEAT-47 AC-8]', () => {
    const { directory, wrong } = workItemBranch()
    const result = checkCommits(directory)
    assert.equal(result.status, 2, result.output)
    assert.ok(result.output.includes(wrong) && result.output.includes('wip export'), result.output)
    assert.ok(result.output.includes(DEFAULT_COMMIT), result.output)
    assert.doesNotMatch(result.output, /FIX-3|main stuff|Merge branch|add export"/)
  })

  it('ne signale rien et sort avec le code 0 quand tous les commits du chantier sont conformes [FEAT-47 AC-9]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-12-export')
    commit(directory, 'earlier work of FIX-3')
    commitSpec(directory, { id: 'FEAT-12', tdd: 'no' }, 'docs(work-items): [FEAT-12] spec draft')
    pointTo(directory, 'FEAT-12')
    commit(directory, 'feat(cli): [FEAT-12] add export')
    commit(directory, 'fixup! feat(cli): [FEAT-12] add export')
    const result = checkCommits(directory)
    assert.equal(result.status, 0, result.output)
    assert.doesNotMatch(result.output, /earlier|add export/)
  })

  it('ne vérifie rien et sort avec le code 0 sans convention de commit [FEAT-47 AC-9]', () => {
    const { directory } = workItemBranch()
    configure(directory, { commitFormat: null })
    const result = checkCommits(directory)
    assert.equal(result.status, 0, result.output)
    assert.doesNotMatch(result.output, /wip export/)
  })

  it('vérifie le format déclaré, pas le défaut', () => {
    const { directory } = workItemBranch()
    configure(directory, { commitFormat: '<ID>: <description>' })
    const result = checkCommits(directory)
    assert.equal(result.status, 2, result.output)
    assert.match(result.output, /spec draft/)
    assert.ok(result.output.includes('<ID>: <description>'), result.output)
  })

  it('sort en erreur sur un commitFormat refusé, en nommant la clé, la règle et les variables possibles [FEAT-47 AC-3]', () => {
    const { directory } = workItemBranch()
    for (const [template, rule] of [[42, /chaîne/i], ['<prefix>: <ticket> <description>', /<ticket>/], ['<ID>: $<description>', /\$/]]) {
      configure(directory, { commitFormat: template })
      const result = checkCommits(directory)
      const label = `commitFormat = ${JSON.stringify(template)}`
      assert.equal(result.status, 1, `${label} : ${result.output}`)
      assert.match(result.output, /commitFormat/, label)
      assert.match(result.output, rule, label)
      for (const variable of COMMIT_VARIABLES) assert.ok(result.output.includes(variable), `${label} : ${variable} absent`)
    }
  })
})

describe('atelier check-commits on a shared branch', () => {
  // `dev` declared by FEAT-12 (closed) and FEAT-13 (in progress); FIX-5, merged in main, declares its
  // own branch. A commit of FEAT-12 comes after the spec of FEAT-13.
  function sharedBranch() {
    const directory = makeRepository('main')
    commitSpec(directory, { id: 'FIX-5', status: 'done', relations: { branch: 'fix/FIX-5-x' } }, 'docs(work-items): [FIX-5] spec draft')
    git(directory, 'switch', '-q', '-c', 'dev')
    commitSpec(directory, { id: 'FEAT-12', status: 'done' }, 'docs(work-items): [FEAT-12] spec draft')
    commitSpec(directory, { id: 'FEAT-13' }, 'docs(work-items): [FEAT-13] spec draft')
    pointTo(directory, 'FEAT-13')
    commit(directory, 'feat(cli): [FEAT-12] late fix')
    commit(directory, 'feat(cli): [FEAT-13] add export')
    return directory
  }

  it('juge conforme le commit d’un autre chantier dont branch: porte la branche courante [FEAT-47 AC-10]', () => {
    const directory = sharedBranch()
    const result = checkCommits(directory)
    assert.equal(result.status, 0, result.output)
  })

  it('juge non conforme le commit d’un chantier dont branch: ne porte pas la branche courante [FEAT-47 AC-10]', () => {
    const directory = sharedBranch()
    commit(directory, 'fix(cli): [FIX-5] other')
    const result = checkCommits(directory)
    assert.equal(result.status, 2, result.output)
    assert.match(result.output, /\[FIX-5\] other/)
    assert.doesNotMatch(result.output, /late fix|\[FEAT-13\] add export/)
  })
})

describe('atelier check-commits without a base', () => {
  const EPIC_BRANCH = 'epic/EPIC-1-x'

  // FEAT-2, child of EPIC-1 (integration branch), on its branch started from the integration branch.
  function childOfIntegration() {
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'origin', directory)
    git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    commitSpec(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' }, files: epicPlan }, 'docs(work-items): [EPIC-1] spec')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-2-x')
    commitSpec(directory, { id: 'FEAT-2', tdd: 'no', relations: { rel_parent: 'EPIC-1' } }, 'docs(work-items): [FEAT-2] spec')
    pointTo(directory, 'FEAT-2')
    commit(directory, 'feat(own): [FEAT-2] own code')
    return directory
  }

  it('sort avec le code 1 quand la branche par défaut est inconnue [FEAT-47 AC-10]', () => {
    const directory = makeRepository('trunk')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-12-export')
    commitSpec(directory, { id: 'FEAT-12', tdd: 'no' }, 'docs(work-items): [FEAT-12] spec draft')
    pointTo(directory, 'FEAT-12')
    const result = checkCommits(directory)
    assert.equal(result.status, 1, result.output)
    assert.match(result.output, /branche par défaut/i)
  })

  it('sort avec le code 1 et le message de la base quand la branche d’intégration est absente [FEAT-47 AC-10]', () => {
    const directory = childOfIntegration()
    git(directory, 'branch', '-q', '-D', EPIC_BRANCH)
    const result = checkCommits(directory)
    assert.equal(result.status, 1, result.output)
    assert.match(result.output, /epic\/EPIC-1-x/)
    assert.match(result.output, /récupère|pousse/i)
  })

  it('sort avec le code 1 et le message de la base quand la branche d’intégration a divergé [FEAT-47 AC-10]', () => {
    const directory = childOfIntegration()
    git(directory, 'switch', '-q', EPIC_BRANCH)
    commit(directory, 'docs(work-items): [EPIC-1] remote side')
    git(directory, 'update-ref', `refs/remotes/origin/${EPIC_BRANCH}`, 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    commit(directory, 'docs(work-items): [EPIC-1] local side')
    git(directory, 'switch', '-q', 'feat/FEAT-2-x')
    const result = checkCommits(directory)
    assert.equal(result.status, 1, result.output)
    assert.match(result.output, /epic\/EPIC-1-x/)
    assert.match(result.output, /diverg/i)
  })
})

describe('atelier check-commits and the commits closing a follow-up of another work item', () => {
  // FEAT-13 on its branch, carrying commits named after FIX-22, which does not declare the branch.
  function branchWithClosings(subjects) {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-13-export')
    commitSpec(directory, { id: 'FEAT-13', tdd: 'no' }, 'docs(work-items): [FEAT-13] spec draft')
    pointTo(directory, 'FEAT-13')
    for (const subject of subjects) commit(directory, subject)
    return directory
  }

  it('ne signale pas la fermeture d’une suite d’un autre chantier, mais ses autres commits et une fermeture au nom d’un autre identifiant [FEAT-47 AC-18]', () => {
    const directory = branchWithClosings([
      'docs(work-items): [FIX-22] close FIX-22/F1',
      'docs(work-items): [FIX-22] spec draft',
      'docs(work-items): [FIX-22] close FIX-23/F1',
    ])
    const result = checkCommits(directory)
    assert.equal(result.status, 2, result.output)
    assert.match(result.output, /\[FIX-22\] spec draft/)
    assert.match(result.output, /\[FIX-22\] close FIX-23\/F1/)
    assert.doesNotMatch(result.output, /close FIX-22\/F1/)
  })

  it('reconnaît la fermeture d’une suite selon le format déclaré [FEAT-47 AC-18]', () => {
    const directory = branchWithClosings(['FIX-22: close FIX-22/F1'])
    configure(directory, { commitFormat: '<ID>: <description>' })
    const result = checkCommits(directory)
    assert.equal(result.status, 2, result.output)
    assert.match(result.output, /\[FEAT-13\] spec draft/)
    assert.doesNotMatch(result.output, /close FIX-22\/F1/)
  })

  it('ne dispense pas une fermeture de suite écrite hors du prefix et du scope des documents', () => {
    const directory = branchWithClosings(['fix(cli): [FIX-22] close FIX-22/F1'])
    const result = checkCommits(directory)
    assert.equal(result.status, 2, result.output)
    assert.match(result.output, /fix\(cli\): \[FIX-22\] close FIX-22\/F1/)
  })

  it('signale l’annulation de la fermeture d’une suite, pas la fermeture elle-même [FIX-130 AC-10]', () => {
    const closing = 'docs(work-items): [FIX-22] close FIX-22/F1'
    const result = checkCommits(branchWithClosings([closing, `Revert "${closing}"`]))
    assert.equal(result.status, 2, result.output)
    const reported = result.output.split(/\r?\n/).filter((line) => line.startsWith('- ')).map((line) => line.replace(/^- \S+ /, ''))
    assert.deepEqual(reported, [`Revert "${closing}"`])
  })
})
