import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { escapeRegExp } from '../lib/common.mjs'
import { assertLine, atelierOk, atelierRun, git, planNotAccepted } from './helpers.mjs'
import { advanceRemoteBranch, baseOf, jsonOf, repositoryWithBases, startWork, unavailableMessage } from './helpers-base.mjs'

// The base of a project: the branch its configuration declares (`branchBase`), else the default branch of git.
// A declared base is read on the remote of the default branch, and never replaced by another one (ADR 0081).

const headOfRef = (directory, ref) => git(directory, 'rev-parse', ref).trim()

describe('base declared by the project', () => {
  it('sans <remote>/HEAD, la base est la branche déclarée, lue sur l’unique remote [FEAT-152 AC-1]', () => {
    const directory = repositoryWithBases({ remote: 'upstream', config: { branchBase: 'dev' } })
    startWork(directory, { start: 'upstream/dev' })

    const { base, mergeBase } = baseOf(directory, '--no-parent')
    assert.deepEqual(base, { branch: 'dev', remote: 'upstream', ref: 'upstream/dev', error: null })
    assert.equal(mergeBase, headOfRef(directory, 'upstream/dev'))
  })

  it('la base déclarée l’emporte sur la branche que désigne <remote>/HEAD [FEAT-152 AC-1]', () => {
    const directory = repositoryWithBases({ config: { branchBase: 'dev' } })
    git(directory, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main')

    assert.equal(baseOf(directory, '--no-parent').base.ref, 'origin/dev')
  })

  it('la branche locale du même nom, en avance et suivie sur un autre remote, ne change pas la base [FEAT-152 AC-1]', () => {
    const directory = repositoryWithBases({ config: { branchBase: 'dev' } })
    git(directory, 'remote', 'add', 'fork', directory)
    advanceRemoteBranch(directory, 'fork', 'dev', 'origin/dev')
    startWork(directory, { start: 'fork/dev', branch: 'dev' })
    git(directory, 'config', 'branch.dev.remote', 'fork')
    git(directory, 'config', 'branch.dev.merge', 'refs/heads/dev')

    const { base } = baseOf(directory, '--no-parent')
    assert.deepEqual(base, { branch: 'dev', remote: 'origin', ref: 'origin/dev', error: null })
  })

  it('dans un dépôt sans remote, la base est la branche locale déclarée [FEAT-152 AC-1]', () => {
    const directory = repositoryWithBases({ config: { branchBase: 'dev' } })
    git(directory, 'remote', 'remove', 'origin')
    startWork(directory, { branch: 'dev' })

    const { base } = baseOf(directory, '--no-parent')
    assert.deepEqual(base, { branch: 'dev', remote: null, ref: 'dev', error: null })
  })

  it('un parent introuvable donne la base du projet et un avertissement [FEAT-152 AC-1]', () => {
    const directory = repositoryWithBases({ config: { branchBase: 'dev' } })

    const { base, warning } = baseOf(directory, '--parent', 'EPIC-404')
    assert.equal(base.ref, 'origin/dev')
    assert.match(warning, /EPIC-404/)
  })
})

describe('base of a project that declares none', () => {
  it('la base d’un chantier, enfant d’un EPIC ou non, est la branche par défaut de git [FEAT-152 AC-2]', () => {
    const directory = repositoryWithBases({ workItems: [{ id: 'EPIC-1' }] })
    const baseRefs = () => [['--parent', 'EPIC-1'], ['--no-parent']].map((options) => baseOf(directory, ...options).base.ref)
    assert.deepEqual(baseRefs(), ['origin/main', 'origin/main'], 'sans origin/HEAD')

    git(directory, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/dev')
    assert.deepEqual(baseRefs(), ['origin/dev', 'origin/dev'], 'origin/HEAD vers dev')
  })
})

describe('base declared by the project that cannot be used', () => {
  // FEAT-3, signed and without a dependency, active in a project whose `branchBase` is `declared`.
  function projectDeclaring(declared) {
    const directory = repositoryWithBases({ remote: 'upstream', config: { branchBase: declared }, workItems: [{ id: 'FEAT-3', relations: planNotAccepted }] })
    startWork(directory, { id: 'FEAT-3' })
    return directory
  }

  // What a line must hold to name the key of the configuration and its value.
  const namesDeclaration = (declared) => [/\bbranchBase\b/, new RegExp(escapeRegExp(declared))]

  describe('absente du remote, même si une branche locale porte son nom', () => {
    const directory = projectDeclaring('develop')
    git(directory, 'branch', 'develop', 'main')
    const reportsMissing = [...namesDeclaration('develop'), /git fetch upstream\b/]

    it('base --json nomme la branche déclarée sans donner de ref, avec le git fetch à lancer [FEAT-152 AC-3]', () => {
      const report = baseOf(directory)
      assertLine(unavailableMessage(report), reportsMissing)
      assert.deepEqual([report.base.branch, report.base.remote], ['develop', 'upstream'])
    })

    it('les autres commandes qui ont besoin de la base échouent avec le même message [FEAT-152 AC-3]', () => {
      for (const command of ['check-commits', 'new-tests']) {
        const { status, output } = atelierRun(directory, command)
        assert.notEqual(status, 0, command)
        assertLine(output, reportsMissing, command)
      }
    })

    it('list --ready la signale et ne juge aucun chantier dans une autre branche [FEAT-152 AC-3]', () => {
      const { status, stdout, stderr, output } = atelierRun(directory, 'list', '--ready', '--json')
      assert.equal(status, 0, output)
      assert.deepEqual(JSON.parse(stdout).ready, [])
      assertLine(stderr, reportsMissing)
    })

    it('status la signale sans échouer ni montrer une autre base [FEAT-152 AC-3]', () => {
      assertLine(atelierOk(directory, 'status'), reportsMissing)
      assert.notEqual(jsonOf(directory, 'status', '--json').workItem.baseBranch, 'main')
    })

    it('list --ready dit que rien n’a été jugé, pas qu’il n’y a rien à commencer [FEAT-152 AC-3]', () => {
      const { status, stdout, output } = atelierRun(directory, 'list', '--ready')
      assert.equal(status, 0, output)
      assert.equal(stdout.trim(), 'Aucun chantier jugé : base indisponible.')
    })

    it('list --ready --json rend un rapport vide, sans avertissement de plus [FEAT-152 AC-3]', () => {
      assert.deepEqual(jsonOf(directory, 'list', '--ready', '--json'), {
        ready: [],
        blocked: [],
        drafts: [],
        wip: { limit: null, count: 0, reached: false },
        warnings: [],
      })
    })
  })

  it('sans chantier à juger, list --ready dit qu’aucun n’est à commencer, même si la base manque [FEAT-152 AC-3]', () => {
    const directory = repositoryWithBases({ config: { branchBase: 'develop' }, workItems: [{ id: 'FEAT-3', status: 'done' }] })
    startWork(directory)

    assert.equal(atelierOk(directory, 'list', '--ready').trim(), 'Aucun chantier non commencé.')
  })

  it('avec plusieurs remotes sans origin, elle n’est lue sur aucun d’eux, même s’ils la portent tous [FEAT-152 AC-3]', () => {
    const directory = projectDeclaring('dev')
    git(directory, 'remote', 'add', 'fork', directory)
    advanceRemoteBranch(directory, 'fork', 'dev')

    const report = baseOf(directory)
    assertLine(unavailableMessage(report), [...namesDeclaration('dev'), /upstream/, /fork/])
    assert.deepEqual([report.base.remote, report.base.error.reason], [null, 'remote-unchosen'])
  })

  it('absente d’un dépôt sans remote, elle est signalée sans git fetch à lancer [FEAT-152 AC-3]', () => {
    const directory = projectDeclaring('develop')
    git(directory, 'remote', 'remove', 'upstream')

    const report = baseOf(directory)
    const message = unavailableMessage(report)
    assertLine(message, namesDeclaration('develop'))
    assert.doesNotMatch(message, /git fetch/)
    assert.deepEqual([report.base.remote, report.base.error.reason], [null, 'base-missing'])
  })

  // The user copies the command into a shell, and the name comes from a file.
  it('le git fetch à lancer protège du shell un nom de branche qu’il interpréterait [FEAT-152 AC-3]', () => {
    const message = unavailableMessage(baseOf(projectDeclaring("release/l'essai$(id)")))
    const refspec = "'+refs/heads/release/l'\\''essai$(id):refs/remotes/upstream/release/l'\\''essai$(id)'"
    assert.ok(message.includes(`git fetch upstream ${refspec}`), message)
  })

  // Passed alone to git, `-dev` would be read as an option. An emptied key is not an absent one: taken as such,
  // it would bring back the default branch in silence.
  for (const declared of ['dev..x', '-dev', '', 42]) {
    it(`${JSON.stringify(declared)} n’est pas un nom de branche : base --json et status la signalent, sans git fetch à lancer [FEAT-152 AC-3]`, () => {
      const directory = projectDeclaring(declared)
      const report = baseOf(directory)
      const message = unavailableMessage(report)
      assertLine(message, namesDeclaration(declared))
      assert.notEqual(report.base.branch, 'main')
      assert.doesNotMatch(message, /git fetch/)
      assertLine(atelierOk(directory, 'status'), namesDeclaration(declared))
    })
  }
})

describe('list --ready when the base of some work items only is unavailable', () => {
  const SAYS_NOT_JUDGED = [/\bjugé/i, /\bbase\b/i]

  // FEAT-3 and the draft TEC-5 have the base of the project, `branchBase`; FEAT-4 declares main.
  const projectWithMixedBases = (branchBase) => repositoryWithBases({
    config: { branchBase },
    workItems: [
      { id: 'FEAT-3', relations: planNotAccepted },
      { id: 'FEAT-4', relations: { ...planNotAccepted, branch_base: 'main' } },
      { id: 'TEC-5', status: 'draft' },
    ],
  })

  it('la sortie normale dit que des chantiers ne sont pas jugés, à côté de ceux qui le sont [FEAT-152 AC-3]', () => {
    const { status, stdout, output } = atelierRun(projectWithMixedBases('develop'), 'list', '--ready')
    assert.equal(status, 0, output)
    assertLine(stdout, [/^FEAT-4 /])
    assertLine(stdout, [/^TEC-5 /])
    assertLine(stdout, SAYS_NOT_JUDGED)
  })

  it('elle n’en dit rien quand chaque base se lit [FEAT-152 AC-3]', () => {
    const { stdout } = atelierRun(projectWithMixedBases('dev'), 'list', '--ready')
    assertLine(stdout, [/^FEAT-3 /])
    assert.doesNotMatch(stdout, /\bjugé/i)
  })

  it('un parent introuvable n’est pas dit remplacé par la base du projet quand celle-ci manque aussi [FEAT-152 AC-3]', () => {
    const stderrWith = (branchBase) => atelierRun(repositoryWithBases({
      config: { branchBase },
      workItems: [{ id: 'FEAT-3', relations: { ...planNotAccepted, rel_parent: 'EPIC-404' } }],
    }), 'list', '--ready').stderr
    const saysBaseTaken = /\bprise sur\b/

    assertLine(stderrWith('dev'), [/FEAT-3/, /EPIC-404/, saysBaseTaken])

    const stderr = stderrWith('develop')
    assertLine(stderr, [/EPIC-404/, /introuvable/])
    assertLine(stderr, [/\bbranchBase\b/, /develop/, /git fetch origin\b/])
    assert.doesNotMatch(stderr, saysBaseTaken)
  })
})
