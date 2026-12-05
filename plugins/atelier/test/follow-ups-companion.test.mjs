import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierBin, commit, git, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, writeRegistry } from './helpers-companion.mjs'

// `atelier close-follow-up` in a companion: the companion has one branch (the default one), where the
// closing is committed; only a detached HEAD is refused there.

const GIT_ENV = {
  GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com',
  GIT_CONFIG_COUNT: '3',
  GIT_CONFIG_KEY_0: 'commit.gpgsign', GIT_CONFIG_VALUE_0: 'false',
  GIT_CONFIG_KEY_1: 'user.name', GIT_CONFIG_VALUE_1: 'Test',
  GIT_CONFIG_KEY_2: 'user.email', GIT_CONFIG_VALUE_2: 'test@example.com',
}

// A client project and its registered companion, on `main`, holding FEAT-1 done with an open follow-up.
function world() {
  const configDir = configDirectory()
  const companion = companionRepository([], { branchFormat: null })
  writeWorkItem(companion, {
    id: 'FEAT-1', status: 'done', relations: { done_at: '2026-11-01' },
    files: { 'report.md': '# Bilan : FEAT-1\n\n## 7. Suites\n- F1 : vérifier la connexion lente.\n' },
  })
  git(companion, 'add', '-A')
  commit(companion, 'docs(work-items): seed')
  const project = clientWithDecoys()
  writeRegistry(configDir, { 'github.com/client/app': companion })
  return { companion, project, configDir }
}

describe('close-follow-up en compagnon', () => {
  it('ferme la suite sur la branche unique du compagnon, et commit-docs la commite', () => {
    const { companion, project, configDir } = world()
    assert.equal(git(companion, 'branch', '--show-current').trim(), 'main')
    const env = { ...process.env, CLAUDE_PROJECT_DIR: project, CLAUDE_CONFIG_DIR: configDir, ...GIT_ENV }
    const closed = spawnSync(process.execPath, [atelierBin, 'close-follow-up', 'FEAT-1/F1', 'done'], {
      cwd: project, encoding: 'utf8', env, input: 'vérifié à la main',
    })
    assert.equal(closed.status, 0, `${closed.stdout}${closed.stderr}`)
    const report = join(workItemDirectoryOf(companion, 'FEAT-1'), 'report.md')
    assert.match(readFileSync(report, 'utf8'), /vérifié à la main/)
    const committed = atelierWithEnv(project, { CLAUDE_CONFIG_DIR: configDir, ...GIT_ENV }, 'commit-docs', 'FEAT-1', 'close FEAT-1/F1', report)
    assert.equal(committed.status, 0, committed.output)
    assert.match(git(companion, 'log', '-1', '--format=%s'), /close FEAT-1\/F1/)
    assert.equal(git(companion, 'status', '--porcelain').trim(), '')
  })
})
