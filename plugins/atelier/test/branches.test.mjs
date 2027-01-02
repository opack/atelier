import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { BRANCH_REASON_CODES, BRANCH_VERDICTS, deletionTargets, judgeBranch, sortJudgments, workItemOfBranch } from '../lib/branches.mjs'

// Verdict on a local branch (`atelier branches`), computed from facts given as data:
// - `workItemOfBranch(name, workItems)`: candidate work items of a branch, from the work items
//   received ([{ id, branch }], `branch` being their `branch:` field, possibly missing)
//   → { candidates: [id…] } ;
// - `judgeBranch(branch, context)`: branch = { name, worktree: null | { path, prunable },
//   candidates: [id…], status (status of the sole candidate in the branch where it is delivered,
//   null when absent there), contained (last commit contained in the reference branch), delivery
//   (for a `done` work item: { commit, base, differingFiles }, `commit` or `base` null when not
//   found) } ;
//   context = { reference, defaultBranch, currentBranch } → { name, verdict, reason, text }.

const CONTEXT = { reference: 'origin/main', defaultBranch: 'main', currentBranch: 'feat/FEAT-100-x' }
const DELIVERED = { commit: 'abc1234', base: 'def5678', differingFiles: [] }

// Facts of a branch: by default, a branch of FEAT-4 delivered and not checked out.
function branch(fields = {}) {
  return { name: 'feat/FEAT-4-x', worktree: null, candidates: ['FEAT-4'], status: 'done', contained: false, delivery: DELIVERED, ...fields }
}

function judge(fields, context = CONTEXT) {
  return judgeBranch(branch(fields), context)
}

describe('chantier d’une branche', () => {
  it('prend le chantier dont le branch: nomme la branche, avant l’identifiant du nom [FEAT-100 AC-10]', () => {
    const items = [{ id: 'FEAT-4', branch: 'feat/FEAT-4-relations' }, { id: 'FEAT-7', branch: 'feat/FEAT-4-bilan-suites' }]
    assert.deepEqual(workItemOfBranch('feat/FEAT-4-bilan-suites', items), { candidates: ['FEAT-7'] })
  })

  it('lit le chantier dans le nom quand aucun branch: ne nomme la branche [FEAT-100 AC-10]', () => {
    const items = [{ id: 'FEAT-4', branch: 'feat/FEAT-4-relations-chantiers-epic' }]
    assert.deepEqual(workItemOfBranch('feat/FEAT-4-bilan-suites', items), { candidates: ['FEAT-4'] })
  })

  it('lit dans le nom un chantier absent de la branche de référence [FEAT-100 AC-7]', () => {
    assert.deepEqual(workItemOfBranch('spike/SPIKE-38-essai', []), { candidates: ['SPIKE-38'] })
  })

  it('lit le chantier d’une branche d’intégration d’EPIC [FEAT-100 AC-5]', () => {
    assert.deepEqual(workItemOfBranch('epic/EPIC-73-tableau-de-bord', []), { candidates: ['EPIC-73'] })
  })

  it('ne fait pas un chantier d’un identifiant d’un autre type que ceux d’atelier [FEAT-100 AC-8]', () => {
    assert.deepEqual(workItemOfBranch('feature/JIRA-123-x', []), { candidates: [] })
    assert.deepEqual(workItemOfBranch('opack/feat-new-work-item', []), { candidates: [] })
  })

  it('rend tous les candidats quand deux branch: nomment la branche [FEAT-100 AC-17]', () => {
    const items = [{ id: 'FEAT-4', branch: 'feat/x' }, { id: 'FIX-9', branch: 'feat/x' }]
    assert.deepEqual(workItemOfBranch('feat/x', items).candidates.toSorted(), ['FEAT-4', 'FIX-9'])
  })

  it('rend tous les candidats quand le nom porte deux identifiants de chantier [FEAT-100 AC-17]', () => {
    assert.deepEqual(workItemOfBranch('feat/FEAT-4-FIX-9-x', []).candidates.toSorted(), ['FEAT-4', 'FIX-9'])
  })

  it('ne lit pas un chantier dans un mot du slug en minuscules [FEAT-100 AC-8, AC-17]', () => {
    assert.deepEqual(workItemOfBranch('fix/FIX-30-suite-fix-25', []), { candidates: ['FIX-30'] })
    assert.deepEqual(workItemOfBranch('feat/foo-fix-9', []), { candidates: [] })
    assert.deepEqual(workItemOfBranch('feature/JIRA-12-tec-2', []), { candidates: [] })
  })
})

describe('verdict : branches protégées et worktrees', () => {
  it('garde la branche par défaut locale, même contenue dans la branche de référence [FEAT-100 AC-9]', () => {
    const judgment = judge({ name: 'main', candidates: [], status: null, contained: true, delivery: undefined })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'protected-branch')
  })

  it('garde la branche de référence quand elle est locale [FEAT-100 AC-9]', () => {
    const context = { ...CONTEXT, reference: 'main' }
    const judgment = judge({ name: 'main', candidates: [], status: null, contained: true, delivery: undefined }, context)
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'reference-branch')
  })

  it('garde la branche courante, même livrée et extraite [FEAT-100 AC-9]', () => {
    const judgment = judge({ name: CONTEXT.currentBranch, worktree: { path: '/w/a', prunable: false } })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'current-branch')
  })

  it('garde une branche extraite dans un autre worktree et nomme le worktree [FEAT-100 AC-9]', () => {
    const judgment = judge({ worktree: { path: '/w/feat-4', prunable: false } })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'worktree')
    assert.match(judgment.text, /\/w\/feat-4/)
  })

  it('garde une branche extraite dans un worktree prunable et le dit [FEAT-100 AC-9]', () => {
    const judgment = judge({ worktree: { path: '/w/feat-53', prunable: true } })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'worktree-prunable')
    assert.match(judgment.text, /\/w\/feat-53/)
    assert.match(judgment.text, /prunable/)
  })

  it('garde une branche au chantier ambigu et nomme les candidats [FEAT-100 AC-17]', () => {
    const judgment = judge({ candidates: ['FEAT-4', 'FIX-9'], status: null })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'ambiguous-work-item')
    assert.match(judgment.text, /FEAT-4/)
    assert.match(judgment.text, /FIX-9/)
  })
})

describe('verdict : branches sans chantier', () => {
  it('rend supprimable une branche sans chantier contenue dans la branche de référence [FEAT-100 AC-8]', () => {
    const judgment = judge({ name: 'opack/feat-new-work-item', candidates: [], status: null, contained: true, delivery: undefined })
    assert.equal(judgment.verdict, 'deletable')
    assert.equal(judgment.reason, 'no-work-item-contained')
  })

  it('garde une branche sans chantier non contenue, raison « sans chantier » [FEAT-100 AC-8]', () => {
    const judgment = judge({ name: 'opack/Atelier', candidates: [], status: null, contained: false, delivery: undefined })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'no-work-item')
    assert.match(judgment.text, /sans chantier/)
  })
})

describe('verdict : statut du chantier sur la branche de référence', () => {
  it('garde une branche dont le chantier est absent de la branche de référence [FEAT-100 AC-7]', () => {
    const judgment = judge({ name: 'spike/SPIKE-38-x', candidates: ['SPIKE-38'], status: null, contained: true, delivery: undefined })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'work-item-absent')
    assert.match(judgment.text, /chantier absent de la branche de référence/)
  })

  it('rend supprimable à la main une branche de chantier abandonné [FEAT-100 AC-16]', () => {
    const judgment = judge({ status: 'abandoned', delivery: undefined })
    assert.equal(judgment.verdict, 'manual')
    assert.equal(judgment.reason, 'work-item-abandoned')
    assert.match(judgment.text, /chantier abandonné/)
  })

  for (const status of ['signed', 'draft']) {
    it(`garde une branche dont le chantier est ${status} sur la branche de référence, avec son statut [FEAT-100 AC-4]`, () => {
      const judgment = judge({ status, delivery: undefined })
      assert.equal(judgment.verdict, 'kept')
      assert.equal(judgment.reason, 'work-item-open')
      assert.match(judgment.text, new RegExp(status))
    })
  }

  it('garde une branche contenue dont le chantier n’est pas done, même avec de l’avance sur sa distante [FEAT-100 AC-6]', () => {
    const judgment = judge({ status: 'signed', contained: true, delivery: undefined, upstream: { name: 'origin/feat/FEAT-4-x', gone: false, ahead: 2 } })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'work-item-open')
  })

  it('garde la branche d’intégration d’un EPIC non clos [FEAT-100 AC-5]', () => {
    const judgment = judge({ name: 'epic/EPIC-73-x', candidates: ['EPIC-73'], status: 'signed', delivery: undefined })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'work-item-open')
  })
})

describe('verdict : chantier done sur la branche de référence', () => {
  it('rend supprimable une branche livrée et nomme le commit de fusion [FEAT-100 AC-10]', () => {
    const judgment = judge({})
    assert.equal(judgment.verdict, 'deletable')
    assert.equal(judgment.reason, 'delivered')
    assert.match(judgment.text, /livrée dans abc1234/)
  })

  it('garde une branche dont un fichier diffère du commit de fusion et nomme les fichiers [FEAT-100 AC-10]', () => {
    const judgment = judge({ delivery: { ...DELIVERED, differingFiles: ['lib/a.mjs', 'docs/é.md'] } })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'content-differs')
    assert.match(judgment.text, /lib\/a\.mjs/)
    assert.match(judgment.text, /docs\/é\.md/)
  })

  it('garde sans erreur une branche dont le commit de fusion est introuvable [FEAT-100 AC-17]', () => {
    const judgment = judge({ delivery: { commit: null, base: 'def5678', differingFiles: [] } })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'history-incomplete')
  })

  it('garde sans erreur une branche dont la base commune est introuvable [FEAT-100 AC-17]', () => {
    const judgment = judge({ delivery: { commit: 'abc1234', base: null, differingFiles: [] } })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'history-incomplete')
  })

  it('juge le chantier lu dans le nom comme un chantier nommé par branch: [FEAT-100 AC-10]', () => {
    const candidates = workItemOfBranch('feat/FEAT-4-bilan-suites', [{ id: 'FEAT-4', branch: 'feat/FEAT-4-relations' }]).candidates
    const judgment = judge({ name: 'feat/FEAT-4-bilan-suites', candidates })
    assert.equal(judgment.verdict, 'deletable')
    assert.equal(judgment.reason, 'delivered')
  })
})

describe('ordre des règles', () => {
  it('applique le worktree avant le chantier ambigu, et l’ambiguïté avant l’absence de chantier [FEAT-100 AC-9, AC-17]', () => {
    assert.equal(judge({ worktree: { path: '/w/x', prunable: false }, candidates: ['FEAT-4', 'FIX-9'] }).reason, 'worktree')
    assert.equal(judge({ candidates: ['FEAT-4', 'FIX-9'], status: null, contained: true }).reason, 'ambiguous-work-item')
  })

  it('garde une branche [gone] de chantier ouvert, même contenue dans la branche de référence [FEAT-100 AC-4]', () => {
    const judgment = judge({ status: 'signed', contained: true, delivery: undefined, upstream: { name: 'origin/feat/FEAT-4-x', gone: true, ahead: null } })
    assert.equal(judgment.verdict, 'kept')
  })
})

describe('codes de raison', () => {
  it('rend toujours un verdict et un code pris dans les listes fermées, avec un texte [FEAT-100 AC-4, AC-17]', () => {
    const judgments = [
      judge({}),
      judge({ status: 'abandoned' }),
      judge({ status: 'signed' }),
      judge({ candidates: [], status: null, contained: true }),
      judge({ delivery: { commit: null, base: null, differingFiles: [] } }),
    ]
    for (const judgment of judgments) {
      assert.ok(BRANCH_VERDICTS.includes(judgment.verdict), judgment.verdict)
      assert.ok(BRANCH_REASON_CODES.includes(judgment.reason), judgment.reason)
      assert.equal(typeof judgment.text, 'string')
      assert.ok(judgment.text.length > 0)
    }
  })

  it('énumère dans types/branches.d.ts exactement les verdicts et les codes de raison de lib/branches.mjs [FEAT-100 AC-17]', () => {
    const declaration = readFileSync(new URL('../types/branches.d.ts', import.meta.url), 'utf8')
    const union = (typeName) => {
      const match = declaration.match(new RegExp(`export type ${typeName} =([^;]+)`))
      assert.ok(match, `type ${typeName} absent de types/branches.d.ts`)
      return [...match[1].matchAll(/'([^']+)'/g)].map((found) => found[1]).toSorted()
    }
    assert.deepEqual(union('BranchVerdict'), [...BRANCH_VERDICTS].toSorted())
    assert.deepEqual(union('BranchReasonCode'), [...BRANCH_REASON_CODES].toSorted())
  })
})

describe('tri', () => {
  it('trie par verdict (supprimables, à la main, gardées) puis par nom [FEAT-100 AC-16]', () => {
    const judgments = [
      { name: 'b', verdict: 'kept' },
      { name: 'z', verdict: 'deletable' },
      { name: 'a', verdict: 'kept' },
      { name: 'm', verdict: 'manual' },
      { name: 'c', verdict: 'deletable' },
    ]
    assert.deepEqual(sortJudgments(judgments).map(({ name }) => name), ['c', 'z', 'm', 'a', 'b'])
  })
})

describe('branches à supprimer', () => {
  const judgments = [
    judgeBranch(branch({ name: 'feat/FEAT-4-x' }), CONTEXT),
    judgeBranch(branch({ name: 'feat/FEAT-9-x', candidates: ['FEAT-9'], status: 'abandoned' }), CONTEXT),
    judgeBranch(branch({ name: 'feat/FEAT-10-x', candidates: ['FEAT-10'], status: 'signed' }), CONTEXT),
  ]

  it('sans nom, ne retient que les supprimables, jamais une branche supprimable à la main [FEAT-100 AC-16]', () => {
    const { targets, refused } = deletionTargets(judgments, [])
    assert.deepEqual(targets.map(({ name }) => name), ['feat/FEAT-4-x'])
    assert.deepEqual(refused, [])
  })

  it('retient une branche supprimable à la main quand elle est nommée [FEAT-100 AC-16]', () => {
    const { targets, refused } = deletionTargets(judgments, ['feat/FEAT-9-x'])
    assert.deepEqual(targets.map(({ name }) => name), ['feat/FEAT-9-x'])
    assert.deepEqual(refused, [])
  })

  it('refuse une branche nommée gardée avec son code et sa raison, et une branche inexistante avec le code unknown [FEAT-100 AC-11]', () => {
    const { refused } = deletionTargets(judgments, ['feat/FEAT-4-x', 'feat/FEAT-10-x', 'feat/FEAT-404-x'])
    assert.deepEqual(refused.map(({ name, reason }) => ({ name, reason })), [
      { name: 'feat/FEAT-10-x', reason: 'work-item-open' },
      { name: 'feat/FEAT-404-x', reason: 'unknown' },
    ])
    assert.match(refused[0].text, /signed/)
    assert.equal(typeof refused[1].text, 'string')
  })

  it('une branche nommée deux fois n’est retenue qu’une fois [FEAT-100 AC-11]', () => {
    const { targets, refused } = deletionTargets(judgments, ['feat/FEAT-4-x', 'feat/FEAT-4-x'])
    assert.deepEqual(targets.map(({ name }) => name), ['feat/FEAT-4-x'])
    assert.deepEqual(refused, [])
  })

  it('le code unknown d’un refus est déclaré dans types/branches.d.ts [FEAT-100 AC-12]', () => {
    const text = readFileSync(new URL('../types/branches.d.ts', import.meta.url), 'utf8')
    const refusal = text.slice(text.search(/interface\s+BranchRefusal\b/))
    assert.match(refusal.slice(0, refusal.indexOf('}')), /'unknown'/)
  })
})

// Rule 9 amended (RD20 of the review of the whole work item): a branch whose content differs from the
// merge commit, but which is only behind its remote branch, is deletable when that remote branch passes
// the content comparison itself. Facts: `upstream` ({ name, gone, ahead }: `ahead` 0 means the last commit
// of the branch is an ancestor of its remote branch) and `upstreamDelivery` (the content comparison
// applied to the remote branch: { commit, base, differingFiles }, null when not computed).
describe('verdict : branche livrée par sa distante', () => {
  const DIFFERS = { ...DELIVERED, differingFiles: ['docs/work-items/FEAT-4-x/spec.md'] }
  const UPSTREAM = { name: 'origin/feat/FEAT-4-x', gone: false, ahead: 0 }
  const behind = (fields = {}) => judge({ delivery: DIFFERS, upstream: UPSTREAM, upstreamDelivery: DELIVERED, ...fields })

  it('rend supprimable une branche en retard sur sa distante dont le contenu est livré, et nomme la distante et le commit de fusion [FEAT-100 AC-20]', () => {
    const judgment = behind()
    assert.equal(judgment.verdict, 'deletable')
    assert.equal(judgment.reason, 'delivered-upstream')
    assert.ok(BRANCH_REASON_CODES.includes('delivered-upstream'))
    assert.match(judgment.text, /livrée par sa distante origin\/feat\/FEAT-4-x dans abc1234/)
  })

  it('garde la branche, fichiers nommés, quand sa distante est supprimée [FEAT-100 AC-20]', () => {
    const judgment = behind({ upstream: { ...UPSTREAM, gone: true, ahead: null } })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'content-differs')
    assert.match(judgment.text, /docs\/work-items\/FEAT-4-x\/spec\.md/)
  })

  it('garde la branche quand elle porte un commit absent de sa distante [FEAT-100 AC-20]', () => {
    const judgment = behind({ upstream: { ...UPSTREAM, ahead: 1 } })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'content-differs')
  })

  it('garde la branche quand sa distante porte elle-même un fichier différent du commit de fusion [FEAT-100 AC-20]', () => {
    const judgment = behind({ upstreamDelivery: { ...DELIVERED, differingFiles: ['src/b.txt'] } })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'content-differs')
  })

  it('garde la branche quand la comparaison de sa distante n’a pas de commit de fusion ou de base commune [FEAT-100 AC-20]', () => {
    assert.equal(behind({ upstreamDelivery: { ...DELIVERED, base: null } }).verdict, 'kept')
    assert.equal(behind({ upstreamDelivery: { ...DELIVERED, commit: null } }).verdict, 'kept')
    assert.equal(behind({ upstreamDelivery: null }).verdict, 'kept')
  })

  it('garde une branche sans distante configurée [FEAT-100 AC-20]', () => {
    const judgment = behind({ upstream: null })
    assert.equal(judgment.verdict, 'kept')
    assert.equal(judgment.reason, 'content-differs')
  })

  it('une branche livrée elle-même reste « livrée », même en retard sur sa distante [FEAT-100 AC-20]', () => {
    assert.equal(behind({ delivery: DELIVERED }).reason, 'delivered')
  })
})
