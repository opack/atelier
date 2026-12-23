import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildWorkItemIndex } from '../lib/relations.mjs'
import { bypassProblems } from '../lib/problems.mjs'
import { parseWorktrees } from '../lib/problems.mjs'

// Bypasses of the worktrees, in codes (`atelier list --problems`, section `bypasses`). The CLI gives,
// for each worktree that is not prunable, its path relative to the root of the documents repository,
// the branch checked out in it (null: detached HEAD) and the text of its `.atelier/bypass.json`
// (null: no file). Each bypass is
// - { worktree, branch, reason, at, checkedOut, workItems, forgotten }: `workItems` are the work items
//   whose `branch:` (version shown by `atelier list`) names the branch of the bypass, [] without any;
//   `forgotten` is null (active), 'branch-not-found' (the branch exists neither locally nor remotely)
//   or 'work-item-closed' (its work items are all done or abandoned in the version shown);
// - { worktree, code: 'unreadable' }: the file is not JSON, or lacks `branch`, `reason` or `at`.
// A worktree without a file is not reported. `refs`: as for the stale work items,
// [{ branch (short name), local, date }], the current branch included.

const header = (id, status, extra = {}) => ({ id, type: id.split('-')[0], title: `Essai ${id}`, status, ...extra })

// Index built from headers: `disk` (current tree), `branches` (branch name → headers).
function indexOf({ disk = [], branches = {} }) {
  const version = (data) => ({ id: data.id, directory: `${data.id}-x`, data, facts: { data } })
  return buildWorkItemIndex(
    disk.map((data) => ({ ...version(data), path: `/p/docs/work-items/${data.id}-x` })),
    Object.entries(branches).flatMap(([branch, headers]) => headers.map((data) => ({
      ...version(data),
      branch,
      date: 0,
      local: !branch.startsWith('origin/'),
    }))),
  )
}

const ref = (branch) => ({ branch, local: !branch.startsWith('origin/'), date: 1_700_000_000 })

const bypassText = (bypass) => JSON.stringify(bypass, null, 2)

const AT = '2026-12-01T09:30:00.000Z'

function bypassesOf(index, worktrees, refs, currentBranch = 'main') {
  return bypassProblems(index, { currentBranch, refs, worktrees })
}

const byWorktree = (bypasses) => Object.fromEntries(bypasses.map(({ worktree, ...rest }) => [worktree, rest]))

describe('bypasses: each worktree', () => {
  it('deux worktrees débrayés : chemin relatif, branche, raison, date, branche extraite et chantier, ou aucun chantier [FEAT-89 AC-14]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] })
    const worktrees = [
      { path: '.', branch: 'main', bypassText: bypassText({ branch: 'main', reason: 'urgence', at: AT }) },
      { path: '../autre', branch: 'feat/FEAT-1-a', bypassText: bypassText({ branch: 'feat/FEAT-1-a', reason: 'correctif', at: AT }) },
      { path: '../sans-debrayage', branch: 'feat/FEAT-2-b', bypassText: null },
    ]
    const bypasses = bypassesOf(index, worktrees, [ref('main'), ref('feat/FEAT-1-a'), ref('feat/FEAT-2-b')])
    assert.deepEqual(byWorktree(bypasses), {
      '.': { branch: 'main', reason: 'urgence', at: AT, checkedOut: 'main', workItems: [], forgotten: null },
      '../autre': { branch: 'feat/FEAT-1-a', reason: 'correctif', at: AT, checkedOut: 'feat/FEAT-1-a', workItems: ['FEAT-1'], forgotten: null },
    })
  })

  it('branche du débrayage autre que la branche extraite, ou HEAD détaché : signalé avec la branche extraite (null si détaché) [FEAT-89 AC-14]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] })
    const worktrees = [
      { path: '.', branch: 'main', bypassText: bypassText({ branch: 'feat/FEAT-1-a', reason: 'r1', at: AT }) },
      { path: '../detache', branch: null, bypassText: bypassText({ branch: 'feat/FEAT-1-a', reason: 'r2', at: AT }) },
    ]
    const found = byWorktree(bypassesOf(index, worktrees, [ref('main'), ref('feat/FEAT-1-a')]))
    assert.equal(found['.']?.checkedOut, 'main')
    assert.equal(found['.']?.forgotten, null)
    assert.deepEqual(found['.']?.workItems, ['FEAT-1'])
    assert.ok(found['../detache'], JSON.stringify(found))
    assert.equal(found['../detache'].checkedOut, null)
    assert.equal(found['../detache'].branch, 'feat/FEAT-1-a')
  })

  it('branche nommée par le branch: de deux chantiers : les deux chantiers [FEAT-89 AC-14]', () => {
    const index = indexOf({ disk: [header('FEAT-2', 'signed', { branch: 'feat/commune' }), header('FIX-1', 'signed', { branch: 'feat/commune' })] })
    const worktrees = [{ path: '.', branch: 'feat/commune', bypassText: bypassText({ branch: 'feat/commune', reason: 'r', at: AT }) }]
    const [bypass] = bypassesOf(index, worktrees, [ref('feat/commune')])
    assert.deepEqual([...bypass.workItems].sort(), ['FEAT-2', 'FIX-1'])
  })

  it('le chantier est celui dont la version que montre list nomme la branche, pas une ancienne version [FEAT-89 AC-14]', () => {
    const index = indexOf({
      disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })],
      branches: { 'feat/FEAT-1-ancienne': [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-ancienne' })] },
    })
    const worktrees = [{ path: '.', branch: 'feat/FEAT-1-a', bypassText: bypassText({ branch: 'feat/FEAT-1-ancienne', reason: 'r', at: AT }) }]
    const [bypass] = bypassesOf(index, worktrees, [ref('main'), ref('feat/FEAT-1-a'), ref('feat/FEAT-1-ancienne')], 'feat/FEAT-1-a')
    assert.deepEqual(bypass.workItems, [])
  })
})

describe('bypasses: forgotten', () => {
  it('branche ni locale ni distante : oublié, branch-not-found [FEAT-89 AC-15]', () => {
    const index = indexOf({})
    const worktrees = [{ path: '.', branch: 'main', bypassText: bypassText({ branch: 'feat/FEAT-9-supprimee', reason: 'r', at: AT }) }]
    const [bypass] = bypassesOf(index, worktrees, [ref('main'), ref('origin/main')])
    assert.equal(bypass.forgotten, 'branch-not-found')
    assert.deepEqual(bypass.workItems, [])
  })

  it('branche seulement distante : pas oubliée [FEAT-89 AC-15]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] })
    const worktrees = [{ path: '.', branch: 'main', bypassText: bypassText({ branch: 'feat/FEAT-1-a', reason: 'r', at: AT }) }]
    const [bypass] = bypassesOf(index, worktrees, [ref('main'), ref('origin/feat/FEAT-1-a')])
    assert.equal(bypass.forgotten, null)
  })

  it('chantier done ou abandoned dans la version montrée, branche vivante : oublié, work-item-closed [FEAT-89 AC-15]', () => {
    for (const status of ['done', 'abandoned']) {
      const index = indexOf({
        disk: [header('FEAT-1', status, { branch: 'feat/FEAT-1-a' })],
        branches: { 'feat/FEAT-1-a': [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] },
      })
      const worktrees = [{ path: '.', branch: 'feat/FEAT-1-a', bypassText: bypassText({ branch: 'feat/FEAT-1-a', reason: 'r', at: AT }) }]
      const [bypass] = bypassesOf(index, worktrees, [ref('main'), ref('feat/FEAT-1-a')])
      assert.equal(bypass.forgotten, 'work-item-closed', status)
      assert.deepEqual(bypass.workItems, ['FEAT-1'], status)
    }
  })

  it('chantier signé sur une branche vivante : actif, pas oublié ; sans chantier sur une branche vivante : actif [FEAT-89 AC-15]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] })
    const worktrees = [
      { path: '.', branch: 'feat/FEAT-1-a', bypassText: bypassText({ branch: 'feat/FEAT-1-a', reason: 'r', at: AT }) },
      { path: '../b', branch: 'essai', bypassText: bypassText({ branch: 'essai', reason: 'r', at: AT }) },
    ]
    const found = byWorktree(bypassesOf(index, worktrees, [ref('main'), ref('feat/FEAT-1-a'), ref('essai')]))
    assert.equal(found['.']?.forgotten, null)
    assert.equal(found['../b']?.forgotten, null)
  })

  it('deux chantiers sur la branche, un seul clos : actif [FEAT-89 AC-15]', () => {
    const index = indexOf({ disk: [header('FEAT-2', 'done', { branch: 'feat/commune' }), header('FIX-1', 'signed', { branch: 'feat/commune' })] })
    const worktrees = [{ path: '.', branch: 'feat/commune', bypassText: bypassText({ branch: 'feat/commune', reason: 'r', at: AT }) }]
    const [bypass] = bypassesOf(index, worktrees, [ref('feat/commune')])
    assert.equal(bypass.forgotten, null)
  })
})

describe('bypasses: unreadable file', () => {
  it('pas du JSON, ou JSON sans branch, reason ou at : illisible avec son worktree, les autres débrayages signalés [FEAT-89 AC-16]', () => {
    const texts = [
      '{ pas du json',
      'null',
      '[]',
      bypassText({ reason: 'r', at: AT }),
      bypassText({ branch: 'main', at: AT }),
      bypassText({ branch: 'main', reason: 'r' }),
    ]
    for (const text of texts) {
      const worktrees = [
        { path: '.', branch: 'main', bypassText: text },
        { path: '../b', branch: 'main', bypassText: bypassText({ branch: 'main', reason: 'r', at: AT }) },
      ]
      const found = byWorktree(bypassesOf(indexOf({}), worktrees, [ref('main')]))
      assert.deepEqual(found['.'], { code: 'unreadable' }, text)
      assert.equal(found['../b']?.reason, 'r', text)
    }
  })
})

describe('worktrees: git worktree list --porcelain -z', () => {
  it('chemin avec espaces, branche courte, HEAD détaché, prunable avec sa raison, locked ; dépôt nu écarté ; sortie vide [FEAT-89 AC-14]', () => {
    const output = [
      'worktree /dépôt principal', 'HEAD 1111111111111111111111111111111111111111', 'branch refs/heads/feat/FEAT-1-a', '',
      'worktree /autre arbre', 'HEAD 2222222222222222222222222222222222222222', 'detached', 'locked raison du verrou', '',
      'worktree /disparu', 'HEAD 3333333333333333333333333333333333333333', 'branch refs/heads/essai', 'prunable gitdir file points to non-existent location', '',
      '',
    ].join('\0')
    assert.deepEqual(parseWorktrees(output), [
      { path: '/dépôt principal', branch: 'feat/FEAT-1-a', prunable: false },
      { path: '/autre arbre', branch: null, prunable: false },
      { path: '/disparu', branch: 'essai', prunable: true },
    ])
    assert.deepEqual(parseWorktrees(['worktree /nu', 'bare', '', 'worktree /arbre', 'HEAD 4444444444444444444444444444444444444444', 'branch refs/heads/main', '', ''].join('\0')), [
      { path: '/arbre', branch: 'main', prunable: false },
    ])
    assert.deepEqual(parseWorktrees(''), [])
  })
})

describe('bypasses: order of the work items', () => {
  it('chantiers d’un débrayage triés par numéro puis par identifiant, comme les autres familles [FEAT-89 AC-14]', () => {
    const index = indexOf({
      disk: ['FEAT-10', 'FEAT-9', 'FIX-9', 'FIX-1'].map((id) => header(id, 'signed', { branch: 'feat/commune' })),
    })
    const worktrees = [{ path: '.', branch: 'feat/commune', bypassText: bypassText({ branch: 'feat/commune', reason: 'r', at: AT }) }]
    const [bypass] = bypassesOf(index, worktrees, [ref('feat/commune')])
    assert.deepEqual(bypass.workItems, ['FIX-1', 'FEAT-9', 'FIX-9', 'FEAT-10'])
  })
})

// The paths of the worktrees in the model (review of the work item, RB1): a path relative to the
// root of the documents repository, `/` separated, `.` for the root itself. A worktree that no
// relative path reaches (another volume under Windows: `relative` gives back an absolute path) is
// left out of the model, which never carries an absolute path (ADR 0024), and a
// `worktree-other-volume` warning, without any path, says that it was not examined. `pathApi` is the
// `node:path` API of the platform (`path.win32` here to check Windows from any system).

describe('paths of the worktrees in the model', () => {
  it('chemins relatifs à la racine, séparés par /, « . » pour la racine elle-même, sans avertissement [FEAT-89 AC-14]', async () => {
    const { win32, posix } = await import('node:path')
    const { modelWorktrees } = await import('../lib/problems.mjs')
    const listed = [
      { path: 'C:\\proj', branch: 'main', bypassText: null },
      { path: 'C:\\proj\\wt\\deux', branch: 'feat/FEAT-1-a', bypassText: '{}' },
      { path: 'C:\\autre', branch: null, bypassText: null },
    ]
    assert.deepEqual(modelWorktrees(listed, 'C:\\proj', win32), {
      worktrees: [
        { path: '.', branch: 'main', bypassText: null },
        { path: 'wt/deux', branch: 'feat/FEAT-1-a', bypassText: '{}' },
        { path: '../autre', branch: null, bypassText: null },
      ],
      warnings: [],
    })
    assert.deepEqual(modelWorktrees([{ path: '/q/wt', branch: 'main', bypassText: null }], '/p', posix), {
      worktrees: [{ path: '../q/wt', branch: 'main', bypassText: null }],
      warnings: [],
    })
  })

  it('worktree sur un autre lecteur que la racine : absent du modèle, un seul avertissement worktree-other-volume sans chemin [FEAT-89 AC-14]', async () => {
    const { win32 } = await import('node:path')
    const { modelWorktrees } = await import('../lib/problems.mjs')
    const listed = [
      { path: 'C:\\proj', branch: 'main', bypassText: null },
      { path: 'D:\\Users\\nom\\wt', branch: 'feat/FEAT-1-a', bypassText: '{"branch":"feat/FEAT-1-a"}' },
      { path: 'E:\\wt', branch: 'feat/FEAT-2-a', bypassText: null },
    ]
    const result = modelWorktrees(listed, 'C:\\proj', win32)
    assert.deepEqual(result, { worktrees: [{ path: '.', branch: 'main', bypassText: null }], warnings: [{ code: 'worktree-other-volume' }] })
    assert.doesNotMatch(JSON.stringify(result), /[A-Z]:[\\/]|Users/)
  })

  it('l’avertissement worktree-other-volume a un texte, sans chemin, et son code est déclaré dans ProblemsWarning [FEAT-89 AC-14]', async () => {
    const { readFileSync } = await import('node:fs')
    const { problemsWarningMessage } = await import('../lib/problems.mjs')
    const message = problemsWarningMessage({ code: 'worktree-other-volume' })
    assert.notEqual(message, 'worktree-other-volume')
    assert.match(message, /worktree/i)
    const text = readFileSync(new URL('../types/overview.d.ts', import.meta.url), 'utf8')
    const declaration = text.slice(text.search(/^export type ProblemsWarning\b/m)).split(/\n(?=export )/)[0]
    assert.match(declaration, /'worktree-other-volume'/)
  })
})
