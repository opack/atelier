import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { before, describe, it } from 'node:test'
import { assertLine, atelierRun, commitFiles, git, headOf, makeRepository, specText, writeWorkItem } from './helpers.mjs'

// `atelier check-merge --base <ref>`, as the CI of a project runs it on a pull request: HEAD detached, no
// active work item, the base read as a remote-tracking branch.

const CODE = { 'src/a.mjs': 'export const a = 1\n' }
const INTEGRATION = { epic_delivery: 'whole' }

let directory
before(() => {
  directory = makeRepository('main')
  git(directory, 'remote', 'add', 'origin', directory)
  // A work item closed earlier: it counts only for a pull request that changes its folder.
  writeWorkItem(directory, { id: 'FEAT-19', status: 'done' })
  commitFiles(directory, { 'package.json': '{ "version": "1.2.3" }\n', 'README.md': '# Projet\n' }, 'chore: project')
  setRemoteBranch('main')
})

function setRemoteBranch(name, commit = 'HEAD') {
  git(directory, 'update-ref', `refs/remotes/origin/${name}`, commit)
}

function commitWork({ workItems = [], files = {} }) {
  workItems.forEach((workItem) => writeWorkItem(directory, workItem))
  commitFiles(directory, files)
}

// HEAD becomes a pull request started from `origin/<base>`, with `workItems` and `files` committed.
function pullRequest({ base = 'main', ...work }) {
  git(directory, 'switch', '-q', '--detach', '--discard-changes', `origin/${base}`)
  commitWork(work)
}

const checkMerge = (base = 'main') => atelierRun(directory, 'check-merge', '--base', `origin/${base}`)

function assertAccepted(base) {
  const { status, output } = checkMerge(base)
  assert.equal(status, 0, output)
}

// Refused, with one line of the message matching every pattern.
function assertRefused(patterns, base) {
  const { status, output } = checkMerge(base)
  assert.notEqual(status, 0, output)
  assertLine(output, patterns)
}

describe('check-merge: a pull request with code needs a closed work item', () => {
  for (const status of ['draft', 'signed', 'abandoned']) {
    it(`refuse du code dont le seul chantier est ${status}, en le nommant [FEAT-114 AC-12]`, () => {
      pullRequest({ workItems: [{ id: 'FEAT-20', status }], files: CODE })
      assertRefused([/\bFEAT-20\b/])
    })
  }

  const withoutWorkItem = {
    'du code seul': { files: CODE },
    'un test seul': { files: { 'test/a.test.mjs': 'test\n' } },
    'un réglage de .claude/ seul': { files: { '.claude/settings.json': '{}\n' } },
    'du code et le dossier d’un EPIC signed sans branche d’intégration': { workItems: [{ id: 'EPIC-5' }], files: CODE },
    'du code et le dossier d’un EPIC done sans branche d’intégration': { workItems: [{ id: 'EPIC-5', status: 'done' }], files: CODE },
  }
  for (const [label, work] of Object.entries(withoutWorkItem)) {
    it(`refuse comme « code sans chantier » ${label} [FEAT-114 AC-12]`, () => {
      pullRequest(work)
      assertRefused([/code sans chantier/i])
    })
  }

  it('refuse du code quand un chantier signed accompagne un chantier done, en nommant le premier [FEAT-114 AC-12]', () => {
    pullRequest({ workItems: [{ id: 'FEAT-20', status: 'done' }, { id: 'FIX-21', status: 'signed' }], files: CODE })
    assertRefused([/\bFIX-21\b/])
  })

  const besideDone = {
    'seul': [],
    'accompagné d’un EPIC signed sans branche d’intégration': [{ id: 'EPIC-5' }],
    'accompagné d’un chantier draft': [{ id: 'FEAT-21', status: 'draft' }],
    'accompagné d’un chantier abandoned': [{ id: 'FEAT-21', status: 'abandoned' }],
  }
  for (const [label, others] of Object.entries(besideDone)) {
    it(`accepte du code avec un chantier done ${label} [FEAT-114 AC-12]`, () => {
      pullRequest({ workItems: [{ id: 'FEAT-20', status: 'done' }, ...others], files: CODE })
      assertAccepted()
    })
  }

  it('accepte du code avec le dossier modifié d’un chantier déjà done dans la base [FEAT-114 AC-12]', () => {
    pullRequest({ files: { 'docs/work-items/FEAT-19-x/report.md': '# Bilan complété\n', 'package.json': '{ "version": "1.2.4" }\n' } })
    assertAccepted()
  })

  it('accepte une PR sans code, quel que soit le statut de ses chantiers [FEAT-114 AC-12]', () => {
    pullRequest({
      workItems: [
        { id: 'FEAT-20', status: 'signed' },
        { id: 'FEAT-21', status: 'draft' },
        { id: 'FEAT-22', status: 'abandoned' },
        { id: 'EPIC-1', relations: { ...INTEGRATION, branch: 'epic/EPIC-1-x' } },
      ],
      files: { 'docs/adr/0001-choix.md': '# 0001. Choix\n', 'README.md': '# Projet décrit\n' },
    })
    assertAccepted()
  })

  it('accepte une PR sans code ni chantier jugé [FEAT-114 AC-12]', () => {
    pullRequest({ workItems: [{ id: 'EPIC-5' }], files: { 'docs/adr/0001-choix.md': '# 0001. Choix\n' } })
    assertAccepted()
  })
})

describe('check-merge: EPIC with an integration branch', () => {
  const closedChild = { id: 'FEAT-2', status: 'done', relations: { rel_parent: 'EPIC-1' } }
  const epic = (id, status = 'signed', relations = {}) => ({ id, status, relations: { ...INTEGRATION, branch: `epic/${id}-x`, ...relations } })

  it('refuse la PR de l’EPIC encore signed dont les enfants sont done, en nommant l’EPIC, puis l’accepte une fois done [FEAT-114 AC-12]', () => {
    pullRequest({ workItems: [epic('EPIC-1'), closedChild], files: CODE })
    assertRefused([/\bEPIC-1\b/])
    commitWork({ workItems: [epic('EPIC-1', 'done')] })
    assertAccepted()
  })

  it('accepte vers la branche d’intégration un enfant done qui écrit dans le dossier de l’EPIC signed [FEAT-114 AC-12]', () => {
    pullRequest({ workItems: [epic('EPIC-1')] })
    setRemoteBranch('epic/EPIC-1-x')
    pullRequest({ base: 'epic/EPIC-1-x', workItems: [closedChild], files: { ...CODE, 'docs/work-items/EPIC-1-x/decisions.md': '# Décisions\n' } })
    assertAccepted('epic/EPIC-1-x')
  })

  it('refuse un EPIC signed vers la branche d’intégration d’un autre EPIC, en le nommant [FEAT-114 AC-12]', () => {
    pullRequest({ workItems: [epic('EPIC-1')] })
    setRemoteBranch('epic/EPIC-1-x')
    pullRequest({ base: 'epic/EPIC-1-x', workItems: [epic('EPIC-3', 'signed', { rel_parent: 'EPIC-1' }), closedChild], files: CODE })
    assertRefused([/\bEPIC-3\b/], 'epic/EPIC-1-x')
  })
})

describe('check-merge: EPIC delivered as a whole', () => {
  const EPIC_BRANCH = 'epic/EPIC-1-x'
  const epic = (status) => ({ id: 'EPIC-1', status, relations: { epic_delivery: 'whole', branch: EPIC_BRANCH } })
  const closedChild = { id: 'FEAT-2', status: 'done', relations: { rel_parent: 'EPIC-1' } }

  it('refuse vers la branche par défaut l’EPIC encore signed, en le nommant, et l’accepte une fois done [FEAT-152 AC-15]', () => {
    pullRequest({ workItems: [epic('signed'), closedChild], files: CODE })
    assertRefused([/\bEPIC-1\b/])
    commitWork({ workItems: [epic('done')] })
    assertAccepted()
  })

  it('accepte vers la branche de l’EPIC signed un enfant done qui écrit dans son dossier [FEAT-152 AC-15]', () => {
    pullRequest({ workItems: [epic('signed')] })
    setRemoteBranch(EPIC_BRANCH)
    pullRequest({ base: EPIC_BRANCH, workItems: [closedChild], files: { ...CODE, 'docs/work-items/EPIC-1-x/decisions.md': '# Décisions\n' } })
    assertAccepted(EPIC_BRANCH)
  })
})

describe('check-merge: unknown header key', () => {
  it('refuse du code dont une spec modifiée porte une clé inconnue, en nommant la spec et la clé [FEAT-152 AC-23]', () => {
    for (const [id, relations] of [['FEAT-20', { rel_parents: 'EPIC-1' }], ['EPIC-1', { integration_branch: 'no' }]]) {
      pullRequest({ workItems: [{ id, status: 'done', relations }, { id: 'FEAT-2', status: 'done' }], files: CODE })
      assertRefused([new RegExp(`docs/work-items/${id}-x/spec\\.md`), new RegExp(`\\b${Object.keys(relations)[0]}\\b`)])
    }
  })

  it('le refus dit de retirer la clé, par une entrée d’amendement si la spec est signée ou close [FEAT-152 AC-23]', () => {
    for (const [status, isAmended] of [['draft', false], ['signed', true], ['done', true]]) {
      pullRequest({ workItems: [{ id: 'FEAT-20', status, relations: { tdd: 'yes' } }], files: CODE })
      assertRefused([/FEAT-20-x\/spec\.md/, /\btdd\b/, /retir/i])
      assert.equal(/amendement/i.test(checkMerge().output), isAmended, status)
    }
  })

  it('accepte une PR sans code dont une spec modifiée porte une clé inconnue [FEAT-152 AC-23]', () => {
    pullRequest({ workItems: [{ id: 'EPIC-1', relations: { integration_branch: 'no' } }], files: { 'docs/adr/0001-choix.md': '# 0001. Choix\n' } })
    assertAccepted()
  })
})

describe('check-merge: unknown delivery of an EPIC', () => {
  // Read as delivered by lots, the open EPIC would not be judged, and its closed child would let the code in.
  it('refuse du code avec un enfant done et la spec modifiée d’un EPIC signed dont epic_delivery n’est pas admis, en nommant la spec et la clé [FEAT-152 AC-15, AC-23]', () => {
    const epic = { id: 'EPIC-1', relations: { epic_delivery: 'yes' } }
    const closedChild = { id: 'FEAT-2', status: 'done', relations: { rel_parent: 'EPIC-1' } }
    pullRequest({ workItems: [epic, closedChild], files: CODE })
    assertRefused([/docs\/work-items\/EPIC-1-x\/spec\.md/, /\bepic_delivery\b/])
  })
})

describe('check-merge: what the pull request changes', () => {
  it('lit le statut dans HEAD : un chantier passé à done sans commit est refusé [FEAT-114 AC-12]', () => {
    pullRequest({ workItems: [{ id: 'FEAT-20', status: 'signed' }], files: CODE })
    writeFileSync(`${directory}/docs/work-items/FEAT-20-x/spec.md`, specText({ id: 'FEAT-20', status: 'done' }))
    assertRefused([/\bFEAT-20\b/])
  })

  it('juge le diff net : du code ajouté puis retiré ne compte pas [FEAT-114 AC-12]', () => {
    pullRequest({ workItems: [{ id: 'SPIKE-20', status: 'abandoned' }], files: CODE })
    commitFiles(directory, { 'src/a.mjs': null })
    assertAccepted()
  })

  it('ne compte pas ce que la base a reçu depuis le départ de la PR, fusionné ou non dans HEAD [FEAT-114 AC-12]', () => {
    pullRequest({ workItems: [{ id: 'FEAT-9', status: 'done' }], files: { 'src/other.mjs': 'export const other = 1\n' } })
    setRemoteBranch('advanced')
    for (const files of [{}, CODE]) {
      pullRequest({ workItems: [{ id: 'FEAT-20', status: 'signed' }], files })
      const judge = () => (files === CODE ? assertRefused([/\bFEAT-20\b/], 'advanced') : assertAccepted('advanced'))
      judge()
      // As the CI of GitHub checks out a pull request: its merge into the base.
      const head = headOf(directory)
      git(directory, 'switch', '-q', '--detach', 'origin/advanced')
      git(directory, 'merge', '-q', '--no-ff', '--no-edit', head)
      judge()
    }
  })
})

describe('check-merge: unusable base', () => {
  it('refuse une base introuvable, en le disant [FEAT-114 AC-12]', () => {
    pullRequest({ workItems: [{ id: 'FEAT-20', status: 'done' }], files: CODE })
    assertRefused([/origin\/absente/, /introuvable/i], 'absente')
  })

  it('refuse une base sans ancêtre commun avec HEAD, en la nommant [FEAT-114 AC-12]', () => {
    pullRequest({ workItems: [{ id: 'FEAT-20', status: 'done' }], files: CODE })
    setRemoteBranch('unrelated', git(directory, 'commit-tree', 'HEAD^{tree}', '-m', 'chore: unrelated').trim())
    assertRefused([/origin\/unrelated/, /\bbase\b/i], 'unrelated')
  })

  it('refuse sans --base ou avec --base sans valeur, en donnant l’usage de la commande [FEAT-114 AC-12]', () => {
    pullRequest({ workItems: [{ id: 'FEAT-20', status: 'done' }], files: CODE })
    for (const options of [[], ['--base']]) {
      const { status, output } = atelierRun(directory, 'check-merge', ...options)
      assert.notEqual(status, 0, output)
      assertLine(output, [/Usage : atelier check-merge --base/])
    }
  })
})

describe('check-merge: EPIC delivered as a whole on a branch not named after its directory', () => {
  it('juge l’EPIC signed vers main, pas vers la branche qu’il déclare, où un enfant done est accepté [FEAT-152 AC-12, AC-15]', () => {
    pullRequest({ workItems: [{ id: 'EPIC-1', relations: { ...INTEGRATION, branch: 'epic/crm' } }] })
    setRemoteBranch('epic/crm')
    pullRequest({
      base: 'epic/crm',
      workItems: [{ id: 'FEAT-2', status: 'done', relations: { rel_parent: 'EPIC-1' } }],
      files: { ...CODE, 'docs/work-items/EPIC-1-x/decisions.md': '# Décisions\n' },
    })

    assertAccepted('epic/crm')
    assertRefused([/\bEPIC-1\b/], 'main')
  })
})
