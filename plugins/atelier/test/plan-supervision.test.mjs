import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { setReviewedUpdate } from '../lib/review.mjs'
import { checkPlanValues, planProblems } from '../lib/slices.mjs'
import {
  atelierOk, atelierRun, commitFiles, makeSlicedRepository, planNotAccepted, setHeader, slicedWorkItem, specData, specFileText, tracedSlice, writeReview,
} from './helpers.mjs'

// Each slice of a plan declares its supervision next to its TDD (« Supervision : full », `light` or `minimal`). The CLI
// alone writes the level in force in the header of the spec (`slice_supervision`): `atelier check-plan` for the current
// slice, `atelier set-reviewed` for the next one, then the strictest of the plan for the review of the whole work item.

const ID = 'FEAT-20'
const LEVELS = ['full', 'light', 'minimal']
const criteria = '\n## Critères\n- [ ] AC-1 : un.\n- [ ] AC-2 : deux.\n- [ ] AC-3 : trois.\n'

// The plan whose slice n covers AC-n and ends with the n-th of `conducts` (« TDD : … — Supervision : … »).
const planWith = (...conducts) => `# Plan : ${ID}\n\n## Tranches\n${conducts.map((conduct, index) => `${index + 1}. Étape ${index + 1} — AC couverts : AC-${index + 1} — ${conduct}\n`).join('')}`
const planOfLevels = (...levels) => planWith(...levels.map((level) => `TDD : oui — Supervision : ${level}`))
const threeLevels = planWith('TDD : oui — Supervision : full', 'TDD : non (textes) — Supervision : light (textes seuls)', 'TDD : oui — Supervision : minimal')
// A plan with a single slice, which covers every criterion.
const singleSlice = (conduct) => `# Plan : ${ID}\n\n## Tranches\n1. Tout — AC couverts : AC-1, AC-2, AC-3 — ${conduct}\n`

// FEAT-20 signed with `plan`, its spec listing AC-1 to AC-3; `header` adds header fields.
function repositoryWith(plan, header = {}) {
  const directory = makeSlicedRepository({ plan, header })
  commitFiles(directory, { [`docs/work-items/${ID}-x/spec.md`]: `${specFileText(directory, ID)}${criteria}` }, 'docs: spec')
  return directory
}

// The TDD and the level of the current slice, as the header of the spec holds them.
function conductOf(directory) {
  const { slice_tdd: tdd = '', slice_supervision: supervision = '' } = specData(directory, ID)
  return { tdd, supervision }
}

describe('supervision declared by each slice of the plan', () => {
  const problemsOf = (plan) => {
    const workItem = slicedWorkItem({}, { plan })
    return planProblems({ ...workItem, spec: { ...workItem.spec, body: criteria } })
  }

  it('une tranche dont la supervision manque, se répète ou a une autre valeur est un problème, qui nomme la tranche et les valeurs admises [FEAT-147 AC-4]', () => {
    const faulty = [
      'TDD : oui',
      'TDD : oui — Supervision :',
      'TDD : oui — Supervision : minimale',
      'TDD : oui — Supervision : Full',
      'TDD : oui — Supervision : fullish',
      'TDD : oui — Supervision : full|light|minimal',
      'TDD : oui — Supervision : full ou light',
      'TDD : oui — Supervision : (textes seuls)',
      'TDD : oui — Supervision : full — Supervision : light',
      'TDD : oui — Supervision : light — Supervision : light',
      'TDD : oui — Supervision : light — Supervision : minimale',
    ]
    for (const conduct of faulty) {
      const problems = problemsOf(planWith('TDD : oui — Supervision : full', conduct, 'TDD : oui — Supervision : light'))
      assert.equal(problems.length, 1, `${conduct}\n${problems.join('\n')}`)
      for (const expected of [/tranche 2/i, ...LEVELS.map((level) => new RegExp(`\\b${level}\\b`))]) assert.match(problems[0], expected, conduct)
    }
  })

  it('chaque niveau est accepté, avec ou sans raison entre parenthèses, y compris pour une tranche unique [FEAT-147 AC-4]', () => {
    for (const level of LEVELS) {
      assert.deepEqual(problemsOf(planOfLevels(level, `${level} (raison de l’écart)`, 'full')), [], level)
      assert.deepEqual(problemsOf(singleSlice(`TDD : oui — Supervision : ${level} (raison de l’écart)`)), [], `${level}, tranche unique`)
    }
  })

  it('atelier check-plan refuse le plan sans rien écrire dans la spec, y compris pour une tranche unique [FEAT-147 AC-4]', () => {
    for (const plan of [planWith('TDD : oui', 'TDD : oui — Supervision : light', 'TDD : non — Supervision : light'), singleSlice('TDD : oui — Supervision : minimale')]) {
      const directory = repositoryWith(plan, planNotAccepted)
      const before = specFileText(directory, ID)
      const { status, output } = atelierRun(directory, 'check-plan')
      assert.equal(status, 2, output)
      assert.match(output, /tranche 1.*supervision/i)
      assert.equal(specFileText(directory, ID), before, 'spec inchangée')
    }
  })
})

describe('conduct of the current slice written from the plan', () => {
  it('check-plan écrit le TDD et le niveau de la tranche 1, ou de la tranche unique [FEAT-147 AC-5]', () => {
    const cases = [
      [threeLevels, { tdd: 'yes', supervision: 'full' }],
      [singleSlice('TDD : non (textes) — Supervision : minimal (textes seuls)'), { tdd: 'no', supervision: 'minimal' }],
    ]
    for (const [plan, expected] of cases) {
      const directory = repositoryWith(plan, planNotAccepted)
      atelierOk(directory, 'check-plan')
      assert.deepEqual(conductOf(directory), expected, plan)
    }
  })

  it('set-reviewed écrit le TDD et le niveau que le plan déclare pour la tranche suivante [FEAT-147 AC-5]', () => {
    const { directory } = tracedSlice({ slice: 1, plan: threeLevels })
    writeReview(directory, ID, ['tranche 1'])
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, ID).slice, '2')
    assert.deepEqual(conductOf(directory), { tdd: 'no', supervision: 'light' })
  })
})

describe('level of the review of the whole work item', () => {
  it('la validation de la dernière tranche écrit le niveau le plus strict du plan, quel que soit celui de cette tranche [FEAT-147 AC-6]', () => {
    const cases = [
      [['minimal', 'full', 'light'], 'light', 'full'],
      [['minimal', 'light', 'minimal'], 'minimal', 'light'],
      [['minimal', 'minimal', 'minimal'], 'minimal', 'minimal'],
      [['light', 'light', 'light'], 'minimal', 'light'], // the level of slice 3 was changed during the slice
      [['minimal', 'minimal', 'light'], 'full', 'light'],
    ]
    for (const [levels, inForce, expected] of cases) {
      const workItem = slicedWorkItem({ slice: '3', slice_supervision: inForce }, { plan: planOfLevels(...levels) })
      const { values } = setReviewedUpdate(workItem, 'a'.repeat(40))
      assert.equal(values.slice, 'work-item')
      assert.equal(values.slice_supervision, expected, `plan ${levels.join(', ')}, tranche 3 en ${inForce}`)
    }
  })

  it('atelier set-reviewed sur la dernière tranche l’écrit dans la spec [FEAT-147 AC-6]', () => {
    const { directory } = tracedSlice({ slice: 3, plan: planOfLevels('minimal', 'full', 'light'), extra: { slice_supervision: 'light' } })
    writeReview(directory, ID, ['tranche 3'])
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, ID).slice, 'work-item')
    assert.equal(specData(directory, ID).slice_supervision, 'full')
  })
})

describe('conduct in force given by atelier status --json', () => {
  // The slice in progress with its TDD and its level, as `atelier status --json` gives them.
  function shownConduct(directory) {
    const { slice, sliceTdd, supervision, supervisionProblem } = JSON.parse(atelierOk(directory, 'status', '--json')).workItem
    assert.equal(supervisionProblem, null)
    return { slice, tdd: sliceTdd, supervision }
  }

  it('dès le plan accepté, donne le TDD et le niveau que le plan déclare pour la tranche 1 ou la tranche unique, pas le défaut du projet [FEAT-147 AC-5]', () => {
    const cases = [
      [threeLevels, { slice: 1, tdd: 'yes', supervision: 'full' }],
      [singleSlice('TDD : non (textes) — Supervision : minimal (textes seuls)'), { slice: null, tdd: 'no', supervision: 'minimal' }],
    ]
    for (const [plan, expected] of cases) {
      const directory = repositoryWith(plan, planNotAccepted)
      commitFiles(directory, { '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', supervision: 'light' }) }, 'chore: config')
      atelierOk(directory, 'check-plan')
      assert.deepEqual(shownConduct(directory), expected, plan)
    }
  })

  it('une fois la tranche 1 validée, donne le TDD et le niveau que le plan déclare pour la tranche 2 [FEAT-147 AC-5]', () => {
    const { directory } = tracedSlice({ slice: 1, plan: threeLevels })
    writeReview(directory, ID, ['tranche 1'])
    atelierOk(directory, 'set-reviewed')
    assert.deepEqual(shownConduct(directory), { slice: 2, tdd: 'no', supervision: 'light' })
  })

  it('une fois la dernière tranche validée, donne le niveau le plus strict du plan, pas celui de cette tranche [FEAT-147 AC-6]', () => {
    const { directory } = tracedSlice({ slice: 3, plan: planOfLevels('minimal', 'light', 'minimal'), extra: { slice_supervision: 'minimal' } })
    writeReview(directory, ID, ['tranche 3'])
    atelierOk(directory, 'set-reviewed')
    const { slice, supervision } = shownConduct(directory)
    assert.deepEqual({ slice, supervision }, { slice: 'work-item', supervision: 'light' })
  })
})

describe('atelier set-reviewed on a plan that does not declare the conduct to come', () => {
  // The review of slice `slice` ready to be recorded, with `plan`.
  function reviewReady(slice, plan) {
    const { directory } = tracedSlice({ slice, plan })
    writeReview(directory, ID, [`tranche ${slice}`])
    return directory
  }

  function assertRefused(directory, slice, label) {
    const before = specFileText(directory, ID)
    const { status, output } = atelierRun(directory, 'set-reviewed')
    assert.equal(status, 2, `${label}\n${output}`)
    assert.match(output, new RegExp(`tranche ${slice}\\b`, 'i'), label)
    assert.match(output, /atelier check-plan/, label)
    assert.equal(specFileText(directory, ID), before, `${label} : spec inchangée`)
  }

  it('refuse de passer à une tranche qui ne déclare pas un TDD et un niveau valides, sans rien écrire [FEAT-147 AC-23]', () => {
    for (const conduct of ['Supervision : full', 'TDD : peut-être — Supervision : full', 'TDD : oui', 'TDD : oui — Supervision : minimale', 'TDD : oui — Supervision : full — Supervision : light']) {
      assertRefused(reviewReady(1, planWith('TDD : oui — Supervision : full', conduct, 'TDD : oui — Supervision : full')), 2, conduct)
    }
  })

  it('refuse d’entrer dans la revue du chantier si une tranche quelconque ne déclare pas un niveau valide, sans rien écrire [FEAT-147 AC-23]', () => {
    for (const conduct of ['TDD : oui', 'TDD : oui — Supervision : minimale', 'TDD : oui — Supervision : full — Supervision : light']) {
      for (const faulty of [1, 2, 3]) {
        const conducts = [1, 2, 3].map((number) => (number === faulty ? conduct : 'TDD : oui — Supervision : full'))
        assertRefused(reviewReady(3, planWith(...conducts)), faulty, `tranche ${faulty}, ${conduct}`)
      }
    }
  })

  it('un TDD absent d’une tranche passée n’empêche pas d’entrer dans la revue du chantier [FEAT-147 AC-23]', () => {
    const directory = reviewReady(3, planWith('Supervision : full', 'TDD : oui — Supervision : light', 'TDD : oui — Supervision : light'))
    setHeader(directory, ID, { slice_supervision: 'light' })
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, ID).slice, 'work-item')
    assert.equal(specData(directory, ID).slice_supervision, 'full', 'le niveau de la tranche 1 compte')
  })

  it('une déclaration manquante plus loin que la tranche suivante n’empêche pas d’avancer [FEAT-147 AC-23]', () => {
    const directory = reviewReady(1, planWith('TDD : oui — Supervision : full', 'TDD : oui — Supervision : light', 'TDD : oui'))
    atelierOk(directory, 'set-reviewed')
    assert.deepEqual(conductOf(directory), { tdd: 'yes', supervision: 'light' })
  })
})

describe('atelier check-plan run again during the work item', () => {
  const base = 'a'.repeat(40)

  it('écrit le TDD ou le niveau qui manque à la tranche en cours, quelle qu’elle soit, et lui seul [FEAT-147 AC-24]', () => {
    const values = (header) => checkPlanValues(slicedWorkItem({ slice: '2', slice_base: base, ...header }, { plan: threeLevels }))
    assert.deepEqual(values(planNotAccepted), { slice_tdd: 'no', slice_supervision: 'light' }, 'les deux manquent')
    assert.deepEqual(values({ slice_tdd: 'yes', slice_supervision: '' }), { slice_supervision: 'light' }, 'le niveau manque')
    assert.deepEqual(values({ slice_tdd: '', slice_supervision: 'full' }), { slice_tdd: 'no' }, 'le TDD manque')
  })

  it('écrit le niveau manquant même quand la tranche a des tests figés ou une revue enregistrée [FEAT-147 AC-24]', () => {
    const written = (header) => checkPlanValues(slicedWorkItem({ slice_supervision: '', ...header }, { plan: singleSlice('TDD : oui — Supervision : light') }))
    assert.deepEqual(written({ tests_commit: 'abc1234' }), { slice_supervision: 'light' }, 'tests figés')
    assert.deepEqual(written({ tests_commit: 'abc1234', reviewed_commit: base }), { slice_supervision: 'light' }, 'revue enregistrée')
  })

  describe('TDD missing once the slice has frozen tests, reopened tests or a review', () => {
    const reopened = '- 2026-11-01 : tests rouverts (gel quitté : abc1234) : oubli\n'
    const refrozen = '- 2026-11-02 : tests regelés : def5678\n'
    // The values written for slice 2, declared « TDD : <tdd> » and « Supervision : light », when both miss in the header.
    const written = (tdd, header, amendments = '') => {
      const plan = planWith('TDD : oui — Supervision : full', `TDD : ${tdd} — Supervision : light`, 'TDD : oui — Supervision : full')
      const workItem = slicedWorkItem({ slice: '2', slice_base: base, ...planNotAccepted, ...header }, { plan })
      return checkPlanValues({ ...workItem, spec: { ...workItem.spec, body: `# x\n\n## Amendements\n${amendments}` } })
    }

    it('écrit toujours un TDD « oui » : tests figés, rouverts ou regelés, revue enregistrée [FEAT-147 AC-24]', () => {
      const expected = { slice_tdd: 'yes', slice_supervision: 'light' }
      assert.deepEqual(written('oui', { tests_commit: 'abc1234' }), expected, 'tests figés')
      assert.deepEqual(written('oui', {}, reopened), expected, 'tests rouverts')
      assert.deepEqual(written('oui', { tests_commit: 'def5678' }, reopened + refrozen), expected, 'tests regelés')
      assert.deepEqual(written('oui', { reviewed_commit: base }), expected, 'revue enregistrée sans tests figés')
      assert.deepEqual(written('oui', { tests_commit: 'abc1234', reviewed_commit: base }), expected, 'revue enregistrée, tests figés')
    })

    it('n’écrit pas un TDD « non » qui ferait sortir du gel : tests figés, ou rouverts et pas encore regelés [FEAT-147 AC-24]', () => {
      const levelOnly = { slice_supervision: 'light' }
      assert.deepEqual(written('non', { tests_commit: 'abc1234' }), levelOnly, 'tests figés')
      assert.deepEqual(written('non', {}, reopened), levelOnly, 'tests rouverts')
      assert.deepEqual(written('non', { tests_commit: 'def5678' }, reopened + refrozen), levelOnly, 'tests regelés')
      assert.deepEqual(written('non', { tests_commit: 'abc1234', reviewed_commit: base }), levelOnly, 'revue enregistrée, tests figés')
    })

    it('écrit un TDD « non » quand la tranche n’a pas de tests figés, même après une revue ou le regel d’une tranche précédente [FEAT-147 AC-24]', () => {
      const expected = { slice_tdd: 'no', slice_supervision: 'light' }
      assert.deepEqual(written('non', { reviewed_commit: base }), expected, 'revue enregistrée')
      assert.deepEqual(written('non', {}, reopened + refrozen), expected, 'regel d’une tranche précédente')
    })
  })

  it('ne change pas un TDD ni un niveau qui diffèrent du plan : affiche l’écart et la commande qui l’aligne [FEAT-147 AC-24]', () => {
    const directory = repositoryWith(threeLevels, { slice: '2', slice_tdd: 'yes', slice_supervision: 'full' })
    const before = specFileText(directory, ID)
    const output = atelierOk(directory, 'check-plan')
    assert.match(output, /atelier set-tdd no\b/)
    const gap = output.split('\n').find((line) => /atelier set-supervision light\b/.test(line)) ?? ''
    assert.match(gap, /\bfull\b/, `l’écart cite le niveau en vigueur\n${output}`)
    assert.equal(specFileText(directory, ID), before, 'spec inchangée')

    setHeader(directory, ID, { slice_tdd: 'no', slice_supervision: 'complete' })
    const invalid = atelierOk(directory, 'check-plan')
    assert.match(invalid, /complete/, 'la valeur invalide est citée')
    assert.match(invalid, /atelier set-supervision light\b/)
    assert.doesNotMatch(invalid, /set-tdd/, 'le TDD suit le plan')
    assert.equal(specData(directory, ID).slice_supervision, 'complete')
  })

  it('écrit la valeur qui manque et affiche l’écart de l’autre, sans la changer [FEAT-147 AC-24]', () => {
    const directory = repositoryWith(threeLevels, { slice: '2', slice_tdd: '', slice_supervision: 'full' })
    const output = atelierOk(directory, 'check-plan')
    assert.deepEqual(conductOf(directory), { tdd: 'no', supervision: 'full' })
    assert.match(output, /atelier set-supervision light\b/)
    assert.doesNotMatch(output, /set-tdd/, 'le TDD vient d’être écrit')
  })

  it('n’affiche aucun écart quand la tranche en cours suit le plan [FEAT-147 AC-24]', () => {
    const directory = repositoryWith(threeLevels, { slice: '2', slice_tdd: 'no', slice_supervision: 'light' })
    const before = specFileText(directory, ID)
    assert.doesNotMatch(atelierOk(directory, 'check-plan'), /set-tdd|set-supervision/)
    assert.equal(specFileText(directory, ID), before)
  })

  it('pendant la revue du chantier, écrit le niveau le plus strict du plan s’il manque, jamais de TDD [FEAT-147 AC-24]', () => {
    const atReview = (level) => slicedWorkItem({ slice: 'work-item', last_slice: '3', slice_base: base, slice_supervision: level }, { plan: planOfLevels('minimal', 'light', 'minimal') })
    assert.deepEqual(checkPlanValues(atReview('')), { slice_supervision: 'light' })
    assert.deepEqual(checkPlanValues(atReview('minimal')), {}, 'niveau changé pendant la revue')

    const directory = repositoryWith(planOfLevels('minimal', 'light', 'minimal'), { slice: 'work-item', last_slice: '3', slice_supervision: '' })
    atelierOk(directory, 'check-plan')
    assert.deepEqual(conductOf(directory), { tdd: '', supervision: 'light' })
  })

  it('pendant la revue du chantier, affiche l’écart entre le niveau en vigueur et le plus strict du plan, jamais celui du TDD [FEAT-147 AC-24]', () => {
    const directory = repositoryWith(planOfLevels('minimal', 'light', 'minimal'), { slice: 'work-item', last_slice: '3', slice_tdd: '', slice_supervision: 'full' })
    const before = specFileText(directory, ID)
    const output = atelierOk(directory, 'check-plan')
    assert.match(output, /atelier set-supervision light\b/)
    assert.doesNotMatch(output, /set-tdd/)
    assert.equal(specFileText(directory, ID), before, 'spec inchangée')
  })
})
