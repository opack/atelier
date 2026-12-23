import assert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { commitFiles, commitSpec, git, headOf, pointTo, setHeader, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { commitDocuments, entryOf, journalEntry, journalOf, reviewOf } from './helpers-decisions.mjs'

// `atelier decisions` in a project followed by a companion (FEAT-82): the documents and the commits that wrote the
// decisions are those of the companion; the freezes, the bounds of the slices and their files, those of the project.
// Contract of the JSON: see helpers-decisions.mjs.

const ID = 'FEAT-20'
const ONE = 'test/one.test.mjs'

describe('atelier decisions in companion mode', () => {
  it('les commits cités sont ceux du compagnon ; les tranches et les lignes de test perdues se lisent dans le projet [FEAT-82 AC-10]', () => {
    const configDir = configDirectory()
    const companion = companionRepository([])
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    git(project, 'switch', '-q', '-c', 'feature/login')
    const startSlice = (slice) => setHeader(companion, ID, { slice: String(slice), slice_base: headOf(project), slice_tdd: 'no' })

    writeWorkItem(companion, {
      id: ID, tdd: 'yes', relations: { supervision: 'minimal', signed_at: '2026-01-02', slice_tdd: 'yes' },
      files: { 'plan.md': `# Plan : ${ID}\n\n## Tranches\n${['oui', 'non (réglage)', 'non (texte)'].map((tdd, index) => `${index + 1}. Étape ${index + 1} — AC couverts : AC-1 — TDD : ${tdd}\n`).join('')}` },
    })
    commitSpec(companion)
    const planned = headOf(companion)
    pointTo(project, ID)

    commitFiles(project, { [ONE]: 'ligne a\nligne b\n' }, 'test: one')
    const frozen = headOf(project).slice(0, 7)
    commitFiles(project, { [ONE]: 'ligne a\n' }, 'test: change')
    appendFileSync(join(workItemDirectoryOf(companion, ID), 'spec.md'), `\n## Amendements\n- 2026-01-03 : tests rouverts (gel quitté : ${frozen}) (Claude) : ligne fausse\n- 2026-01-03 : tests regelés : ${headOf(project).slice(0, 7)}\n`)
    commitSpec(companion)
    const reopened = headOf(companion)
    startSlice(2)
    commitFiles(project, { 'src/two.mjs': 'export const two = 2\n' }, 'feat: two')
    // Slice 3 changes nothing in the project: the documents of the companion are not its code.
    startSlice(3)
    const reviewed = commitDocuments(companion, 5, { 'review.md': reviewOf({ blocking: [['RB1. Fuite', 'écarté (Claude, faux positif)']] }) })
    const decided = commitDocuments(companion, 6, { 'decisions.md': journalOf(journalEntry('cache en mémoire', ['Écarté : un fichier, parce que trop lent'], { marker: true })) })

    const run = inClient(project, configDir, 'decisions', '--json')
    assert.equal(run.status, 0, run.output)
    const decisions = JSON.parse(run.stdout)
    // The signature is in the history of the companion, not in that of the project.
    assert.equal(decisions.signatureInHistory, true)
    const reopening = `gel quitté : ${frozen}`
    assert.deepEqual(decisions.entries.map(({ category, reference, commit, problems }) => [category, reference, commit, problems]), [
      [1, 'RB1', reviewed, []],
      [2, reopening, reopened, []],
      [3, 'tranche 2', planned, []],
      [4, '2026-01-05 : cache en mémoire', decided, []],
    ])
    assert.ok(entryOf(decisions, reopening).reason.includes(ONE), entryOf(decisions, reopening).reason)
  })
})
