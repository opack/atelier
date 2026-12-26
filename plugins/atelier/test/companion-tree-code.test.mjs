import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { locateFile } from '../lib/companion.mjs'
import { atelierBin, commit, commitFiles, git, headOf, planOf, pointTo, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv, clientWithCompanionInside, GIT_ENV, hookIn, inClient, statusOf } from './helpers-companion.mjs'
import { PLACES } from './helpers-companion.mjs'

// Where a file is, project or atelier root, with a companion inside the project's tree (FEAT-111).

describe('locating a file with a companion inside the project', () => {
  it('situe un fichier du compagnon dans la racine atelier, le reste de l’arbre dans le code [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const roots = { codeRoot: '/w/app', atelierRoot: `/w/app/${place}` }
      assert.deepEqual(locateFile(roots, `/w/app/${place}/docs/work-items/FEAT-1-x/plan.md`), { root: 'atelier', relativePath: 'docs/work-items/FEAT-1-x/plan.md' }, place)
      assert.deepEqual(locateFile(roots, `/w/app/${place}/.claude/atelier.json`), { root: 'atelier', relativePath: '.claude/atelier.json' }, place)
      assert.deepEqual(locateFile(roots, `/w/app/${place}-old/x.md`), { root: 'code', relativePath: `${place}-old/x.md` }, place)
      assert.deepEqual(locateFile(roots, '/w/app/src/a.js'), { root: 'code', relativePath: 'src/a.js' }, place)
    }
    const roots = { codeRoot: '/w/app', atelierRoot: '/w/app/.atelier/companion' }
    assert.deepEqual(locateFile(roots, '/w/app/.atelier/bypass.json'), { root: 'code', relativePath: '.atelier/bypass.json' })
    assert.deepEqual(locateFile(roots, '/W/App/.Atelier/Companion/notes.md', true), { root: 'atelier', relativePath: 'notes.md' })
  })
})
