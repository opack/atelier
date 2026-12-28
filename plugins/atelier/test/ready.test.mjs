import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatReady, readyReport } from '../lib/ready.mjs'
import { buildWorkItemIndex } from '../lib/relations.mjs'
import { versionFacts } from '../lib/work-item-facts.mjs'

// Ready and blocked work items (`atelier list --ready`), computed from the work item index and the
// base of each candidate, given as data by `baseOf(candidate)` (candidate: { id, parent }, `parent`
// being the one that fixes its base): { ref } (a branch of the index, or the current branch for
// its committed version), or { unavailable: { branch, reason } }.

const CURRENT = 'feat/FEAT-1-x'
const MAIN = { ref: 'main' }

// A version of a work item: header from `status` and `fields`; `plan` puts a plan.md in its directory.
function version(id, status, fields = {}, { plan = true } = {}) {
  const data = { id, type: id.split('-')[0], title: `Essai ${id}`, status, ...fields }
  const files = plan ? ['spec.md', 'plan.md'] : ['spec.md']
  return { id, directory: `${id}-x`, data, facts: versionFacts({ data, specBody: '', planText: '', files }) }
}

// The conduct `atelier check-plan` writes in the header of a work item whose plan it accepts.
const planAccepted = { slice_tdd: 'no', slice_supervision: 'full' }

// Index built from versions: `disk` (current tree on disk), `head` (committed version of the current
// branch), `branches` (branch name → versions; a name starting with origin/ is a remote branch).
function indexOf({ disk = [], head = [], branches = {} }) {
  return buildWorkItemIndex(
    disk.map((entry) => ({ ...entry, path: `/p/docs/work-items/${entry.directory}` })),
    Object.entries(branches).flatMap(([branch, versions]) => versions.map((entry) => ({ ...entry, branch, date: 0, local: !branch.startsWith('origin/') }))),
    head,
  )
}

function report(index, baseOf = () => MAIN) {
  return readyReport(index, { currentBranch: CURRENT, baseOf })
}

const ids = (items) => items.map((item) => item.id)

function causesOf(result, id) {
  const blocked = result.blocked.find((item) => item.id === id)
  assert.ok(blocked, `${id} absent des bloqués : ${JSON.stringify(result.blocked.map((item) => item.id))}`)
  return blocked.causes
}

// Index of the line of `lines` that shows `id` as a listed work item (at the start of the line).
function itemLine(lines, id) {
  const position = lines.findIndex((line) => line.startsWith(`${id} `))
  assert.ok(position >= 0, `${id} absent de\n${lines.join('\n')}`)
  return position
}

describe('ready work items', () => {
  it('prêts : non commencés (brouillon, à planifier) sans dépendance ou dont chaque dépendance est done dans la base ; commencés, clos et EPIC exclus [FEAT-86 AC-1]', () => {
    const index = indexOf({
      branches: {
        main: [
          version('FIX-2', 'draft'),
          version('FEAT-3', 'signed', { rel_depends_on: 'FIX-10' }, { plan: false }),
          version('TEC-4', 'signed', planAccepted),
          version('FIX-5', 'done'),
          version('FIX-6', 'abandoned'),
          version('EPIC-7', 'draft'),
          version('EPIC-8', 'signed', {}, { plan: false }),
          version('FIX-10', 'done'),
          version('REF-11', 'draft', { rel_depends_on: 'FIX-10' }),
        ],
      },
    })
    const result = report(index)
    assert.deepEqual(ids(result.ready), ['FIX-2', 'FEAT-3', 'REF-11'])
    assert.deepEqual(result.blocked, [])
  })

  it('une dépendance déclarée dans une seule version du candidat compte [FEAT-86 AC-1]', () => {
    const index = indexOf({
      disk: [version('FEAT-20', 'draft')],
      branches: {
        main: [version('FIX-21', 'draft', {}, { plan: false })],
        'feat/FEAT-20-x': [version('FEAT-20', 'draft', { rel_depends_on: 'FIX-21' })],
      },
    })
    const result = report(index)
    assert.deepEqual(ids(result.ready), ['FIX-21'])
    assert.deepEqual(causesOf(result, 'FEAT-20'), [{ cause: 'not-done', dependency: 'FIX-21', status: 'draft' }])
  })
})

describe('blocked work items and their causes', () => {
  it('une cause par dépendance non livrée, et pour elle seule : abandonnée, pas dans la base avec ses branches, pas livrée avec son statut, introuvable [FEAT-86 AC-2]', () => {
    const index = indexOf({
      branches: {
        main: [
          version('TEC-30', 'draft', { rel_depends_on: 'FIX-31, FEAT-32, FIX-33, FEAT-34, TEC-99' }),
          version('FIX-31', 'done'),
          version('FIX-33', 'abandoned'),
          version('FEAT-34', 'signed'),
        ],
        'feat/FEAT-32-x': [version('FEAT-32', 'done')],
        'origin/feat/FEAT-32-x': [version('FEAT-32', 'done')],
      },
    })
    assert.deepEqual(causesOf(report(index), 'TEC-30'), [
      { cause: 'not-in-base', dependency: 'FEAT-32', status: 'done', branches: ['feat/FEAT-32-x', 'origin/feat/FEAT-32-x'], uncommitted: false },
      { cause: 'abandoned', dependency: 'FIX-33', status: 'abandoned' },
      { cause: 'not-done', dependency: 'FEAT-34', status: 'signed' },
      { cause: 'not-found', dependency: 'TEC-99' },
    ])
  })

  it('une dépendance qui relève de plusieurs causes prend la première : abandonnée avant pas dans la base, pas dans la base avant pas livrée [FEAT-86 AC-2]', () => {
    const index = indexOf({
      disk: [version('FIX-40', 'abandoned'), version('FEAT-41', 'signed')],
      branches: {
        main: [version('TEC-42', 'draft', { rel_depends_on: 'FIX-40, FEAT-41' })],
        'fix/FIX-40-x': [version('FIX-40', 'done')],
        'feat/FEAT-41-x': [version('FEAT-41', 'done')],
      },
    })
    assert.deepEqual(causesOf(report(index), 'TEC-42'), [
      { cause: 'abandoned', dependency: 'FIX-40', status: 'abandoned' },
      { cause: 'not-in-base', dependency: 'FEAT-41', status: 'done', branches: ['feat/FEAT-41-x'], uncommitted: false },
    ])
  })
})

describe('dependencies living only on the current branch', () => {
  const index = indexOf({
    disk: [version('FEAT-50', 'done'), version('FEAT-52', 'done'), version('FEAT-53', 'done'), version('FEAT-54', 'done'), version('FEAT-55', 'draft')],
    head: [version('FEAT-50', 'done'), version('FEAT-52', 'signed'), version('FEAT-55', 'draft')],
    branches: {
      main: [version('FIX-51', 'draft', { rel_depends_on: 'FEAT-50, FEAT-52, FEAT-53, FEAT-54, FEAT-55' })],
      'feat/FEAT-54-x': [version('FEAT-54', 'done')],
    },
  })

  it('done dans un commit de la branche courante : pas dans la base, la branche courante parmi ses branches ; draft : pas livrée ; jamais introuvable [FEAT-86 AC-3]', () => {
    const causes = causesOf(report(index), 'FIX-51')
    assert.deepEqual(causes.find((cause) => cause.dependency === 'FEAT-50'), { cause: 'not-in-base', dependency: 'FEAT-50', status: 'done', branches: [CURRENT], uncommitted: false })
    assert.deepEqual(causes.find((cause) => cause.dependency === 'FEAT-55'), { cause: 'not-done', dependency: 'FEAT-55', status: 'draft' })
    assert.ok(!causes.some((cause) => cause.cause === 'not-found'), JSON.stringify(causes))
  })

  it('done sur le disque seulement : pas dans la base, uncommitted, sans la branche courante dans ses branches [FEAT-86 AC-3]', () => {
    const causes = causesOf(report(index), 'FIX-51')
    assert.deepEqual(causes.find((cause) => cause.dependency === 'FEAT-52'), { cause: 'not-in-base', dependency: 'FEAT-52', status: 'done', branches: [], uncommitted: true })
    assert.deepEqual(causes.find((cause) => cause.dependency === 'FEAT-53'), { cause: 'not-in-base', dependency: 'FEAT-53', status: 'done', branches: [], uncommitted: true })
    assert.deepEqual(causes.find((cause) => cause.dependency === 'FEAT-54'), { cause: 'not-in-base', dependency: 'FEAT-54', status: 'done', branches: ['feat/FEAT-54-x'], uncommitted: true })
  })

  it('en texte : « done sur le disque, pas commitée » [FEAT-86 AC-3]', () => {
    const lines = formatReady(report(index)).split(/\r?\n/)
    assert.match(lines.find((line) => /\bFEAT-52 :/.test(line)) ?? '', /livrée mais pas dans la branche de base.*done sur le disque, pas commitée/)
    assert.match(lines.find((line) => /\bFEAT-50 :/.test(line)) ?? '', new RegExp(`livrée mais pas dans la branche de base.*done sur ${CURRENT}`))
    assert.doesNotMatch(lines.find((line) => /\bFEAT-50 :/.test(line)) ?? '', /pas commitée/)
  })
})

describe('report of --ready: the state of the example of the spec', () => {
  // FEAT-89 and FIX-90 ready; FEAT-88 on an unavailable base; FEAT-87 waiting for FEAT-86 (signed);
  // TEC-91 blocked by FEAT-80 (done on its branch only), FIX-12 (abandoned) and TEC-99 (unknown).
  // TEC-91 has a parent in another version only: its listed parent is that of the shown version.
  const index = indexOf({
    disk: [
      version('FEAT-89', 'draft', { rel_parent: 'EPIC-98' }),
      version('FIX-90', 'draft'),
      version('FEAT-88', 'draft', { rel_parent: 'EPIC-95', rel_depends_on: 'FIX-12' }),
      version('TEC-91', 'draft', { rel_depends_on: 'FEAT-80, FIX-12, TEC-99' }),
    ],
    branches: {
      main: [
        version('EPIC-73', 'signed'),
        version('EPIC-95', 'signed', { integration_branch: 'yes' }),
        version('FEAT-86', 'signed', { rel_parent: 'EPIC-73', ...planAccepted }),
        version('TEC-92', 'signed', planAccepted),
        version('FIX-12', 'abandoned'),
      ],
      'feat/FEAT-80-x': [version('FEAT-80', 'done')],
      'origin/feat/FEAT-80-x': [version('FEAT-80', 'done')],
      'origin/feat/FEAT-87-page': [version('FEAT-87', 'draft', { title: 'Contrat et page locale', rel_parent: 'EPIC-73', rel_depends_on: 'FEAT-86' })],
      'tec/TEC-91-old': [version('TEC-91', 'draft', { rel_parent: 'EPIC-73' })],
    },
  })
  const baseOf = ({ id }) => (id === 'FEAT-88' ? { unavailable: { branch: 'epic/EPIC-95-x', reason: 'diverged' } } : MAIN)
  const result = report(index, baseOf)
  const item = (id, fields = {}) => ({ id, type: id.split('-')[0], title: `Essai ${id}`, status: 'draft', step: 'draft', location: null, parent: [], ...fields })

  it('JSON : exactement ready, blocked avec leurs causes, wip et warnings ; aucune phrase affichée [FEAT-86 AC-14]', () => {
    assert.deepEqual(JSON.parse(JSON.stringify(result)), {
      ready: [item('FEAT-89', { parent: ['EPIC-98'] }), item('FIX-90')],
      blocked: [
        { ...item('FEAT-87', { title: 'Contrat et page locale', location: 'origin/feat/FEAT-87-page', parent: ['EPIC-73'] }), causes: [{ cause: 'not-done', dependency: 'FEAT-86', status: 'signed' }] },
        { ...item('FEAT-88', { parent: ['EPIC-95'] }), causes: [{ cause: 'base-unavailable', branch: 'epic/EPIC-95-x', reason: 'diverged' }] },
        {
          ...item('TEC-91'),
          causes: [
            { cause: 'not-in-base', dependency: 'FEAT-80', status: 'done', branches: ['feat/FEAT-80-x', 'origin/feat/FEAT-80-x'], uncommitted: false },
            { cause: 'abandoned', dependency: 'FIX-12', status: 'abandoned' },
            { cause: 'not-found', dependency: 'TEC-99' },
          ],
        },
      ],
      wip: { limit: null, count: 2, reached: false },
      warnings: [],
    })
  })

  it('texte : prêts puis bloqués, les colonnes de atelier list, chaque cause en mots sous son chantier [FEAT-86 AC-2]', () => {
    const lines = formatReady(result).split(/\r?\n/)
    const ready = lines.indexOf('Prêts')
    const blocked = lines.indexOf('Bloqués')
    assert.ok(ready >= 0 && blocked > ready, lines.join('\n'))
    const positions = ['FEAT-89', 'FIX-90', 'FEAT-87', 'FEAT-88', 'TEC-91'].map((id) => itemLine(lines, id))
    assert.deepEqual([...positions].sort((a, b) => a - b), positions, lines.join('\n'))
    assert.ok(positions[1] < blocked && blocked < positions[2], lines.join('\n'))
    assert.match(lines[positions[0]], /\bdraft\b.*brouillon.*\bici\b.*parent EPIC-98/)
    assert.match(lines[positions[2]], /Contrat et page locale.*origin\/feat\/FEAT-87-page.*parent EPIC-73/)
    const causesUnder = (id, next) => lines.slice(itemLine(lines, id) + 1, next === null ? undefined : itemLine(lines, next)).join('\n')
    assert.match(causesUnder('FEAT-87', 'FEAT-88'), /^\s+FEAT-86 : pas livrée \(statut : signed\)$/m)
    const tec = causesUnder('TEC-91', null)
    assert.match(tec, /^\s+FEAT-80 : livrée mais pas dans la branche de base \(done sur feat\/FEAT-80-x, origin\/feat\/FEAT-80-x\)$/m)
    assert.match(tec, /^\s+FIX-12 : abandonnée$/m)
    assert.match(tec, /^\s+TEC-99 : introuvable$/m)
  })
})

describe('empty sections of --ready', () => {
  it('aucun chantier non commencé : une seule ligne le dit ; JSON avec ready et blocked vides [FEAT-86 AC-15]', () => {
    const result = report(indexOf({ branches: { main: [version('TEC-1', 'signed', planAccepted), version('FIX-2', 'done'), version('EPIC-3', 'draft')] } }))
    assert.deepEqual(result.ready, [])
    assert.deepEqual(result.blocked, [])
    const lines = formatReady(result).trim().split(/\r?\n/)
    assert.equal(lines.length, 1, lines.join('\n'))
    assert.doesNotMatch(lines[0], /Prêts : aucun|Bloqués : aucun/)
  })

  it('aucun chantier jugé faute de branche de référence : la ligne le dit, au lieu de « aucun chantier non commencé » [FEAT-86 AC-7]', () => {
    const empty = { ready: [], blocked: [], wip: { limit: null, count: 0, reached: false } }
    assert.equal(formatReady({ ...empty, warnings: [{ code: 'no-reference-branch' }] }).trim(), 'Aucun chantier jugé : branche de référence introuvable.')
    assert.equal(formatReady({ ...empty, warnings: [] }).trim(), 'Aucun chantier non commencé.')
  })

  it('des bloqués sans prêt : « Prêts : aucun » ; des prêts sans bloqué : « Bloqués : aucun » [FEAT-86 AC-15]', () => {
    const blockedOnly = formatReady(report(indexOf({ branches: { main: [version('FIX-2', 'draft', { rel_depends_on: 'TEC-99' })] } })))
    assert.match(blockedOnly, /^Prêts : aucun$/m)
    assert.doesNotMatch(blockedOnly, /Bloqués : aucun/)
    const readyOnly = formatReady(report(indexOf({ branches: { main: [version('FIX-2', 'draft')] } })))
    assert.match(readyOnly, /^Bloqués : aucun$/m)
    assert.doesNotMatch(readyOnly, /Prêts : aucun/)
  })
})
