import assert from 'node:assert/strict'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { git, pointTo, workItemDirectoryOf } from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, writeRegistry } from './helpers-companion.mjs'

// `atelier commit-docs` on a document moved away that HEAD still holds (FEAT-53, RD58).

const KEY = 'github.com/client/app'
const GIT_ENV = {
  GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com',
  GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'commit.gpgsign', GIT_CONFIG_VALUE_0: 'false',
}

// A client on `feature/login` pointing at FEAT-1, and its companion holding FEAT-1.
function companionClient() {
  const configDir = configDirectory()
  const companion = companionRepository(['FEAT-1'], {})
  const project = clientWithDecoys()
  writeRegistry(configDir, { [KEY]: companion })
  git(project, 'switch', '-q', '-c', 'feature/login')
  pointTo(project, 'FEAT-1')
  return { configDir, companion, project }
}

function paths(companion) {
  const directory = workItemDirectoryOf(companion, 'FEAT-1')
  return { oldPath: join(directory, 'spec.md'), newPath: join(directory, 'moved.md') }
}

function commitDocs({ project, configDir }, ...files) {
  return atelierWithEnv(project, { CLAUDE_CONFIG_DIR: configDir, ...GIT_ENV }, 'commit-docs', 'FEAT-1', 'move spec', ...files)
}

function headFiles(companion) {
  return git(companion, 'ls-tree', '-r', '--name-only', 'HEAD')
}

describe('commit-docs and a document moved away', () => {
  it('commite le renommage d’un document commité déplacé par git mv, ancien et nouveau chemins nommés [FEAT-53 AC-20]', () => {
    const client = companionClient()
    const { oldPath, newPath } = paths(client.companion)
    git(client.companion, 'mv', oldPath, newPath)
    const run = commitDocs(client, oldPath, newPath)
    assert.equal(run.status, 0, run.output)
    assert.equal(git(client.companion, 'status', '--porcelain').trim(), '')
    assert.equal(existsSync(newPath), true)
    assert.match(headFiles(client.companion), /moved\.md/)
    assert.equal(git(client.companion, 'ls-tree', '-r', '--name-only', 'HEAD', '--', oldPath).trim(), '', 'l’ancien chemin est retiré de HEAD')
  })

  it('réussit à la relance quand l’ancien chemin est déjà retiré de l’index et du disque [FEAT-53 AC-20]', () => {
    const client = companionClient()
    const { oldPath, newPath } = paths(client.companion)
    writeFileSync(newPath, readFileSync(oldPath))
    git(client.companion, 'rm', '-q', '--cached', oldPath)
    rmSync(oldPath)
    const run = commitDocs(client, oldPath, newPath)
    assert.equal(run.status, 0, run.output)
    assert.equal(git(client.companion, 'status', '--porcelain').trim(), '')
    assert.match(headFiles(client.companion), /moved\.md/)
  })
})
