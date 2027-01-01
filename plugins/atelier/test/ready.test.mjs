import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatReady, readyReport } from '../lib/ready.mjs'
import { buildWorkItemIndex } from '../lib/relations.mjs'
import { versionFacts } from '../lib/work-item-facts.mjs'
import { causesOf, draftsWithoutCause } from './helpers.mjs'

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

// Index of the line of `lines` that shows `id` as a listed work item (at the start of the line).
function itemLine(lines, id) {
  const position = lines.findIndex((line) => line.startsWith(`${id} `))
  assert.ok(position >= 0, `${id} absent de\n${lines.join('\n')}`)
  return position
}

describe('ready work items', () => {
  it('prêt : signé, à planifier, dont chaque dépendance est done dans la base ; brouillons à part, sans cause ; commencés, clos et EPIC exclus [FEAT-86 AC-1]', () => {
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
    assert.deepEqual(ids(result.ready), ['FEAT-3'])
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FIX-2', 'REF-11'])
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
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FIX-21'])
    assert.deepEqual(causesOf(result, 'FEAT-20'), [{ cause: 'not-done', dependency: 'FIX-21', status: 'draft' }])
  })
})

describe('causes of the work items not started', () => {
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
    assert.match(lines.find((line) => /\bFEAT-52 :/.test(line)) ?? '', /close mais pas dans la branche de base.*done sur le disque, pas commitée/)
    assert.match(lines.find((line) => /\bFEAT-50 :/.test(line)) ?? '', new RegExp(`close mais pas dans la branche de base.*done sur ${CURRENT}`))
    assert.doesNotMatch(lines.find((line) => /\bFEAT-50 :/.test(line)) ?? '', /pas commitée/)
  })
})

describe('report of --ready: the state of the example of the spec', () => {
  // Drafts only: FEAT-89 and FIX-90 without cause; FEAT-88 on an unavailable base; FEAT-87 waiting for FEAT-86 (signed);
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
        version('EPIC-95', 'signed', { epic_delivery: 'whole', branch: 'epic/EPIC-95-x' }),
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

  it('JSON : exactement ready, blocked, drafts avec leurs causes, wip et warnings ; aucune phrase affichée [FEAT-86 AC-14]', () => {
    assert.deepEqual(JSON.parse(JSON.stringify(result)), {
      ready: [],
      blocked: [],
      drafts: [
        { ...item('FEAT-87', { title: 'Contrat et page locale', location: 'origin/feat/FEAT-87-page', parent: ['EPIC-73'] }), causes: [{ cause: 'not-done', dependency: 'FEAT-86', status: 'signed' }] },
        { ...item('FEAT-88', { parent: ['EPIC-95'] }), causes: [{ cause: 'base-unavailable', branch: 'epic/EPIC-95-x', reason: 'diverged' }] },
        { ...item('FEAT-89', { parent: ['EPIC-98'] }), causes: [] },
        { ...item('FIX-90'), causes: [] },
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

  it('texte : prêts puis bloqués, brouillons dans leur section, les colonnes de atelier list, chaque cause en mots sous son chantier [FEAT-86 AC-2]', () => {
    const lines = formatReady(result).split(/\r?\n/)
    const ready = lines.indexOf('Prêts : aucun')
    const blocked = lines.indexOf('Bloqués : aucun')
    const drafts = lines.indexOf('Brouillons')
    assert.ok(ready >= 0 && blocked > ready && drafts >= 0, lines.join('\n'))
    const positions = ['FEAT-87', 'FEAT-88', 'FEAT-89', 'FIX-90', 'TEC-91'].map((id) => itemLine(lines, id))
    assert.deepEqual([...positions].sort((a, b) => a - b), positions, lines.join('\n'))
    assert.ok(drafts < positions[0], lines.join('\n'))
    assert.match(lines[positions[2]], /\bdraft\b.*brouillon.*\bici\b.*parent EPIC-98/)
    assert.match(lines[positions[0]], /Contrat et page locale.*origin\/feat\/FEAT-87-page.*parent EPIC-73/)
    const causesUnder = (id, next) => lines.slice(itemLine(lines, id) + 1, next === null ? undefined : itemLine(lines, next)).join('\n')
    assert.match(causesUnder('FEAT-87', 'FEAT-88'), /^\s+FEAT-86 : pas close \(statut : signed\)$/m)
    const tec = causesUnder('TEC-91', null)
    assert.match(tec, /^\s+FEAT-80 : close mais pas dans la branche de base \(done sur feat\/FEAT-80-x, origin\/feat\/FEAT-80-x\)$/m)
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
    const empty = { ready: [], blocked: [], drafts: [], wip: { limit: null, count: 0, reached: false } }
    assert.equal(formatReady({ ...empty, warnings: [{ code: 'no-reference-branch' }] }).trim(), 'Aucun chantier jugé : branche de référence introuvable.')
    assert.equal(formatReady({ ...empty, warnings: [] }).trim(), 'Aucun chantier non commencé.')
  })

  it('des brouillons seulement, avec ou sans cause : « Prêts : aucun » et « Bloqués : aucun » [FEAT-86 AC-15]', () => {
    const blockedOnly = formatReady(report(indexOf({ branches: { main: [version('FIX-2', 'draft', { rel_depends_on: 'TEC-99' })] } })))
    assert.match(blockedOnly, /^Prêts : aucun$/m)
    assert.match(blockedOnly, /^Bloqués : aucun$/m)
    assert.match(blockedOnly, /^Brouillons$/m)
    const readyOnly = formatReady(report(indexOf({ branches: { main: [version('FIX-2', 'draft')] } })))
    assert.match(readyOnly, /^Bloqués : aucun$/m)
    assert.match(readyOnly, /^Prêts : aucun$/m)
  })
})

describe('drafts apart, work in progress limited to the started work items', () => {
  // Ready: FEAT-62. Blocked: FEAT-63. Drafts: FIX-60 and TEC-61 (which waits for FEAT-64). Started: FEAT-64 and REF-65.
  // In no group: FIX-66 and FEAT-71 (done), FIX-67 (abandoned), the EPICs.
  const index = indexOf({
    branches: {
      main: [
        version('FIX-60', 'draft', {}, { plan: false }),
        version('TEC-61', 'draft', { rel_depends_on: 'FEAT-64' }, { plan: false }),
        version('FEAT-62', 'signed', {}, { plan: false }),
        version('FEAT-63', 'signed', { rel_depends_on: 'FEAT-64' }, { plan: false }),
        version('FEAT-64', 'signed', planAccepted),
        version('REF-65', 'signed', planAccepted),
        version('FIX-66', 'done'),
        version('FIX-67', 'abandoned'),
        version('EPIC-68', 'draft', {}, { plan: false }),
        version('EPIC-69', 'signed', {}, { plan: false }),
        version('EPIC-70', 'signed'),
      ],
      'feat/FEAT-71-x': [version('FEAT-71', 'done')],
    },
  })
  const waiting = { cause: 'not-done', dependency: 'FEAT-64', status: 'signed' }
  const withCauses = (items) => items?.map((item) => [item.id, item.causes])
  const toPlan = (id) => ({ id, type: 'FEAT', title: `Essai ${id}`, status: 'signed', step: 'plan', location: 'main', parent: [] })

  // The heading above the line of `id` in the text of a report: the group that shows it.
  function groupOf(text, id) {
    const lines = text.split(/\r?\n/)
    return lines.slice(0, itemLine(lines, id)).findLast((line) => /^(Prêts|Bloqués|Brouillons)\b/.test(line))
  }

  it('JSON : prêts et bloqués signés et pas commencés, brouillons dans leur groupe avec leurs causes, seuls les commencés comptés, EPIC exclus partout [FEAT-143 AC-21]', () => {
    const result = report(index)
    assert.deepEqual(result.ready, [toPlan('FEAT-62')])
    assert.deepEqual(result.blocked, [{ ...toPlan('FEAT-63'), causes: [waiting] }])
    assert.deepEqual(withCauses(result.drafts), [['FIX-60', []], ['TEC-61', [waiting]]])
    assert.equal(result.wip.count, 2)
  })

  it('texte : chaque chantier sous le titre de son groupe, un bloqué et un brouillon suivis de leurs causes [FEAT-143 AC-21]', () => {
    const text = formatReady(report(index))
    assert.deepEqual(['FEAT-62', 'FEAT-63', 'FIX-60', 'TEC-61'].map((id) => groupOf(text, id)), ['Prêts', 'Bloqués', 'Brouillons', 'Brouillons'])
    const lines = text.split(/\r?\n/)
    assert.match(lines[itemLine(lines, 'FEAT-62')], /à planifier/)
    for (const id of ['FEAT-63', 'TEC-61']) {
      assert.match(lines[itemLine(lines, id) + 1] ?? '', /^\s+FEAT-64 : pas close \(statut : signed\)$/, id)
    }
    for (const id of ['FEAT-64', 'REF-65', 'FIX-66', 'FIX-67', 'EPIC-68', 'EPIC-69', 'EPIC-70', 'FEAT-71']) {
      assert.ok(!lines.some((line) => line.startsWith(`${id} `)), `${id} listé :\n${text}`)
    }
  })

  it('texte : un groupe vide parmi les prêts et les bloqués tient en une ligne, que l’autre soit rempli ou qu’il n’y ait que des brouillons [FEAT-143 AC-21]', () => {
    const textOf = (...versions) => formatReady(report(indexOf({ branches: { main: versions } })))
    const readyOnly = textOf(version('FEAT-62', 'signed', {}, { plan: false }))
    assert.match(readyOnly, /^Bloqués : aucun$/m)
    assert.doesNotMatch(readyOnly, /Prêts : aucun/)
    const blockedOnly = textOf(version('FEAT-63', 'signed', { rel_depends_on: 'TEC-99' }, { plan: false }))
    assert.match(blockedOnly, /^Prêts : aucun$/m)
    assert.doesNotMatch(blockedOnly, /Bloqués : aucun/)
    const draftsOnly = textOf(version('FIX-60', 'draft'))
    assert.match(draftsOnly, /^Prêts : aucun$/m)
    assert.match(draftsOnly, /^Bloqués : aucun$/m)
    assert.equal(groupOf(draftsOnly, 'FIX-60'), 'Brouillons')
  })

  it('base inconnue : un signé pas commencé n’est ni prêt ni bloqué, un brouillon reste dans son groupe, sans cause [FEAT-143 AC-21]', () => {
    const result = report(index, () => null)
    assert.deepEqual(result.ready, [])
    assert.deepEqual(result.blocked, [])
    assert.deepEqual(withCauses(result.drafts), [['FIX-60', []], ['TEC-61', []]])
    assert.equal(result.wip.count, 2)
  })

  it('chantier illisible : un brouillon reste dans son groupe ; signé, il n’est ni prêt ni bloqué, et compte parmi les commencés quand il a un plan [FEAT-143 AC-21]', () => {
    const unreadable = { slice: 'chantier' }
    const result = report(indexOf({
      branches: { main: [version('TEC-72', 'draft', unreadable), version('FEAT-73', 'signed', unreadable, { plan: false }), version('FEAT-74', 'signed', unreadable)] },
    }))
    assert.deepEqual(result.ready, [])
    assert.deepEqual(result.blocked, [])
    assert.deepEqual(result.drafts?.map((item) => item.id), ['TEC-72'])
    assert.equal(result.wip.count, 1)
    const text = formatReady(result)
    assert.equal(groupOf(text, 'TEC-72'), 'Brouillons')
    const lines = text.split(/\r?\n/)
    assert.match(lines[itemLine(lines, 'TEC-72')], /illisible/)
  })

  it('base indisponible : un signé pas commencé est bloqué, avec cette seule cause [FEAT-143 AC-21]', () => {
    const signed = version('FEAT-75', 'signed', { rel_parent: 'EPIC-95', rel_depends_on: 'TEC-99' }, { plan: false })
    const unavailable = { branch: 'epic/EPIC-95-x', reason: 'diverged' }
    const result = report(indexOf({ branches: { main: [signed] } }), () => ({ unavailable }))
    assert.deepEqual(result.ready, [])
    assert.deepEqual(withCauses(result.blocked), [['FEAT-75', [{ cause: 'base-unavailable', ...unavailable }]]])
  })

  it('prêts et bloqués suivent chacun la priorité de leur EPIC, puis le numéro ; sans priorité, le numéro [FEAT-143 AC-21]', () => {
    const signed = (id, parent, fields = {}) => version(id, 'signed', { rel_parent: parent, ...fields }, { plan: false })
    const waits = { rel_depends_on: 'TEC-99' }
    const prioritized = indexOf({
      branches: {
        main: [
          version('EPIC-5', 'signed'),
          version('EPIC-7', 'signed'),
          signed('FEAT-80', 'EPIC-5'),
          signed('FEAT-81', 'EPIC-7'),
          signed('FEAT-82', 'EPIC-7'),
          signed('FEAT-83', 'EPIC-5', waits),
          signed('FEAT-84', 'EPIC-7', waits),
          signed('FEAT-85', 'EPIC-7', waits),
        ],
      },
    })
    const orderOf = (config) => {
      const { ready, blocked } = readyReport(prioritized, { currentBranch: CURRENT, baseOf: () => MAIN, config })
      return { ready: ids(ready), blocked: ids(blocked) }
    }
    assert.deepEqual(orderOf({ epicPriority: ['EPIC-7', 'EPIC-5'] }), { ready: ['FEAT-81', 'FEAT-82', 'FEAT-80'], blocked: ['FEAT-84', 'FEAT-85', 'FEAT-83'] })
    assert.deepEqual(orderOf({}), { ready: ['FEAT-80', 'FEAT-81', 'FEAT-82'], blocked: ['FEAT-83', 'FEAT-84', 'FEAT-85'] })
  })
})
