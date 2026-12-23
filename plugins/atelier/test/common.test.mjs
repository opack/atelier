import assert from 'node:assert/strict'
import path from 'node:path'
import { describe, it, test } from 'node:test'
import { applyToolEdit, matchesAny, parseFrontMatter, parsePorcelainPaths, setFrontMatterValues, toProjectRelativePath } from '../lib/common.mjs'
import { parsePorcelainPathsWithSources } from '../lib/common.mjs'
import { parseBatchCheck } from '../lib/common.mjs'
import { escapeRegExp } from '../lib/common.mjs'
import { projectDocumentPath } from '../lib/common.mjs'

describe('front matter', () => {
  it('parses values and ignores trailing comments', () => {
    const { data, body } = parseFrontMatter('---\nid: FEAT-1\nstatus: draft # comment\nsigned_by:\n---\n# Body')
    assert.deepEqual(data, { id: 'FEAT-1', status: 'draft', signed_by: '' })
    assert.equal(body, '# Body')
  })

  it('un # collé à une valeur en fait partie ; après une espace, il ouvre un commentaire, comme en YAML [FEAT-46 AC-7]', () => {
    const { data } = parseFrontMatter('---\nbranch: fix/#12-login\nlang: C#\ntitle: Issue #12\nsigned_by: # personne\n---\n')
    assert.deepEqual(data, { branch: 'fix/#12-login', lang: 'C#', title: 'Issue', signed_by: '' })
  })

  it('updates existing keys and appends missing ones without touching the body', () => {
    const updated = setFrontMatterValues('---\nid: FEAT-1\nstatus: draft\n---\n# Body\n', { status: 'signed', signed_at: '2026-11-09' })
    assert.equal(updated, '---\nid: FEAT-1\nstatus: signed\nsigned_at: 2026-11-09\n---\n# Body\n')
  })
})

describe('project relative paths', () => {
  it('tells files outside the project apart, other drives and case included on Windows', () => {
    assert.equal(toProjectRelativePath('C:\\proj', 'C:\\proj\\src\\a.ts', path.win32), 'src/a.ts')
    assert.equal(toProjectRelativePath('C:\\Proj', 'c:\\proj\\src\\a.ts', path.win32), 'src/a.ts')
    assert.equal(toProjectRelativePath('C:\\proj', 'D:\\proj\\src\\a.ts', path.win32), null)
    assert.equal(toProjectRelativePath('C:\\proj', 'C:\\other\\a.ts', path.win32), null)
    assert.equal(toProjectRelativePath('/proj', '/proj/..cache/a.ts', path.posix), '..cache/a.ts')
  })
})

describe('work item document paths', () => {
  it('rend le chemin relatif au projet en mode projet, null en mode compagnon même dans l’arbre du projet [FEAT-111 AC-6]', () => {
    assert.equal(projectDocumentPath('/proj', { mode: 'project' }, '/proj/docs/work-items/FEAT-1-a/spec.md', path.posix), 'docs/work-items/FEAT-1-a/spec.md')
    assert.equal(projectDocumentPath('/proj', { mode: 'project' }, '/other/spec.md', path.posix), null)
    assert.equal(projectDocumentPath('/proj', { mode: 'companion' }, '/proj/.atelier/companion/docs/work-items/FEAT-1-a/spec.md', path.posix), null)
    assert.equal(projectDocumentPath('/proj', { mode: 'companion' }, '/proj/notes/companion/docs/work-items/FEAT-1-a', path.posix), null)
    assert.equal(projectDocumentPath('/proj', { mode: 'companion' }, '/elsewhere/docs/work-items/FEAT-1-a/spec.md', path.posix), null)
    assert.equal(projectDocumentPath('C:\\proj', { mode: 'project' }, 'C:\\proj\\docs\\work-items\\FEAT-1-a', path.win32), 'docs/work-items/FEAT-1-a')
  })
})

describe('git output', () => {
  it('reads unquoted paths, non-ASCII and renames included', () => {
    const output = ' M docs/notes/réunion.md\0?? src/a b.ts\0R  src/new.ts\0src/old.ts\0'
    assert.deepEqual(parsePorcelainPaths(output), ['docs/notes/réunion.md', 'src/a b.ts', 'src/new.ts'])
    assert.deepEqual(parsePorcelainPaths(''), [])
  })
})

describe('tool edits', () => {
  it('computes the text after Edit, MultiEdit and Write', () => {
    assert.equal(applyToolEdit('a\r\nb\r\nb', 'Edit', { old_string: 'b', new_string: '$&c' }), 'a\n$&c\nb')
    assert.equal(applyToolEdit('a\nb\nb', 'Edit', { old_string: 'b', new_string: 'c', replace_all: true }), 'a\nc\nc')
    assert.equal(applyToolEdit('a\nb', 'MultiEdit', { edits: [{ old_string: 'a', new_string: 'x' }, { old_string: 'x\nb', new_string: 'y' }] }), 'y')
    assert.equal(applyToolEdit(null, 'Write', { content: 'new' }), 'new')
  })

  it('returns null when the edit cannot apply', () => {
    assert.equal(applyToolEdit('a', 'Edit', { old_string: 'z', new_string: 'y' }), null)
    assert.equal(applyToolEdit(null, 'Edit', { old_string: 'a', new_string: 'y' }), null)
    assert.equal(applyToolEdit('a', 'NotebookEdit', {}), null)
  })
})

describe('path patterns', () => {
  it('matches directory, glob and name patterns', () => {
    assert.ok(matchesAny('docs/a/b.md', ['docs/**']))
    assert.ok(matchesAny('config/.env.local', ['.env.*']))
    assert.ok(matchesAny('src/secrets/token.txt', ['**/secrets/**']))
    assert.ok(!matchesAny('src/environment.ts', ['.env', '.env.*']))
  })
})

describe('lecture de git status avec les chemins d’origine (OD21)', () => {
  it("garde le chemin d'origine d'un renommage ou d'une copie après sa destination [FEAT-53 AC-9]", () => {
    const output = ' M docs/notes/réunion.md\0?? src/a b.ts\0R  docs/work-items/FEAT-12-x/adr/0014-x.md\0docs/work-items/FEAT-12-x/adr/rejected/0014-x.md\0C  docs/adr/0002-copie.md\0docs/adr/0001-un.md\0 D docs/adr/0003-x.md\0'
    assert.deepEqual(parsePorcelainPathsWithSources(output), [
      'docs/notes/réunion.md',
      'src/a b.ts',
      'docs/work-items/FEAT-12-x/adr/0014-x.md',
      'docs/work-items/FEAT-12-x/adr/rejected/0014-x.md',
      'docs/adr/0002-copie.md',
      'docs/adr/0001-un.md',
      'docs/adr/0003-x.md',
    ])
    assert.deepEqual(parsePorcelainPathsWithSources(''), [])
  })

  it('lit un renommage dans le worktree comme dans l’index, et un renommage sans chemin d’origine sans planter [FEAT-53 AC-9]', () => {
    assert.deepEqual(parsePorcelainPathsWithSources(' R docs/b.md\0docs/a.md\0RM docs/d.md\0docs/c.md\0'), ['docs/b.md', 'docs/a.md', 'docs/d.md', 'docs/c.md'])
    assert.deepEqual(parsePorcelainPathsWithSources('R  docs/b.md\0'), ['docs/b.md'])
  })

  it('donne les mêmes destinations que la lecture sans chemins d’origine [FEAT-53 AC-9]', () => {
    const output = ' M a.md\0R  c.md\0b.md\0?? d e.md\0C  g.md\0f.md\0'
    assert.deepEqual(parsePorcelainPathsWithSources(output).filter((path) => !['b.md', 'f.md'].includes(path)), parsePorcelainPaths(output))
  })
})

describe('git cat-file --batch-check output', () => {
  it('lit l’id d’un objet trouvé et null pour une absence, mais lève une erreur pour toute autre réponse, jamais lue comme une absence [FEAT-100 AC-3]', () => {
    const id = 'a'.repeat(40)
    assert.deepEqual(parseBatchCheck(`${id} blob 3\nHEAD:x missing\n`), [id, null])
    assert.throws(() => parseBatchCheck('abc1234:x ambiguous\n'))
  })
})

test('escapeRegExp makes a RegExp match its text literally', () => {
  const special = 'a.b*c+d?e^f${g}(h)|i[j]k\\l'
  assert.ok(new RegExp(`^${escapeRegExp(special)}$`).test(special))
  assert.ok(!new RegExp(`^${escapeRegExp('a.b')}$`).test('axb'))
})
