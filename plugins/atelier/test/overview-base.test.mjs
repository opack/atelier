import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelierRun, commitFiles, git, planNotAccepted } from './helpers.mjs'
import { advanceRemoteBranch, namesBranch, repositoryWithBases } from './helpers-base.mjs'
import { clientWithDecoys } from './helpers-companion.mjs'
import { CLIENT, followed } from './helpers-delivery.mjs'

// `atelier overview` when the base that the configuration declares (`branchBase`) cannot be read: the whole overview
// depends on it, so it is said on the error output, whatever the work items. Each world below knows dev on every one
// of its `remotes`, main on the first one at least, and gives `run`, the CLI in the project.

function projectDeclaring(branchBase, { remotes = ['origin'], workItems = [] } = {}) {
  const [first, ...others] = remotes
  const directory = repositoryWithBases({ remote: first, config: { branchBase }, workItems })
  for (const remote of others) {
    git(directory, 'remote', 'add', remote, directory)
    advanceRemoteBranch(directory, remote, 'dev')
  }
  return { run: (...cliArguments) => atelierRun(directory, ...cliArguments) }
}

function companionDeclaring(branchBase, { remotes = ['origin'], workItems = [] } = {}) {
  const project = clientWithDecoys(Object.fromEntries(remotes.map((remote) => [remote, `https://${CLIENT}.git`])))
  remotes.forEach((remote) => advanceRemoteBranch(project, remote, 'dev'))

  const world = followed(project, workItems)
  commitFiles(world.companion, { '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', branchBase }) })
  return world
}

function overviewOf({ run }, format = '--json') {
  const result = run('overview', format)
  assert.equal(result.status, 0, result.output)
  return result
}

// Checks that one line of the error output, and no other, names the key and its value, and returns it.
function reportOf({ stderr }, branchBase) {
  const reports = stderr.split(/\r?\n/).filter((line) => /\bbranchBase\b/.test(line))
  assert.equal(reports.length, 1, `une ligne attendue sur branchBase, dans : ${JSON.stringify(stderr)}`)
  assert.match(reports[0], namesBranch(branchBase))
  return reports[0]
}

const MODES = [
  { mode: 'dans un projet', declaring: projectDeclaring },
  { mode: 'en compagnon', declaring: companionDeclaring },
]

for (const { mode, declaring } of MODES) {
  describe(`overview with an unavailable branchBase, ${mode}`, () => {
    for (const format of ['--json', '--html']) {
      it(`overview ${format} signale une branchBase absente des refs, avec le git fetch à lancer, même sans aucun chantier [FEAT-152 AC-3]`, () => {
        assert.match(reportOf(overviewOf(declaring('develop'), format), 'develop'), /git fetch origin\b/)
      })
    }

    it('elle n’est signalée qu’une fois quand des chantiers ouverts et clos en dépendent [FEAT-152 AC-3]', () => {
      const dependents = [
        { id: 'FEAT-3', relations: planNotAccepted },
        { id: 'TEC-4', status: 'draft' },
        { id: 'FEAT-5', status: 'done' },
        { id: 'FEAT-6', status: 'done' },
      ]
      reportOf(overviewOf(declaring('develop', { workItems: dependents })), 'develop')
    })

    it('une valeur qui n’est pas un nom de branche est signalée sans git fetch à lancer [FEAT-152 AC-3]', () => {
      assert.doesNotMatch(reportOf(overviewOf(declaring('dev..x')), 'dev..x'), /git fetch/)
    })

    it('avec plusieurs remotes sans origin, le message demande de choisir le remote et ne dit pas la branche absente [FEAT-152 AC-3]', () => {
      const report = reportOf(overviewOf(declaring('dev', { remotes: ['upstream', 'fork'] })), 'dev')
      assert.match(report, /\bupstream\b/)
      assert.match(report, /\bfork\b/)
      assert.match(report, /git remote rename\b/)
      assert.doesNotMatch(report, /absente|introuvable|git fetch/)
    })

    it('sans EPIC dont vérifier le plan, le JSON n’en porte aucun avertissement [FEAT-152 AC-3]', () => {
      const { ready, problems } = JSON.parse(overviewOf(declaring('develop')).stdout)
      assert.deepEqual([ready.warnings, problems.warnings], [[], []])
    })
  })
}

describe('repository where overview looks for branchBase, in a companion', () => {
  it('une branche du même nom dans le compagnon ne remplace pas celle qui manque au dépôt du projet [FEAT-152 AC-3, AC-4]', () => {
    const world = companionDeclaring('develop')
    git(world.companion, 'branch', 'develop')
    reportOf(overviewOf(world), 'develop')
  })
})
