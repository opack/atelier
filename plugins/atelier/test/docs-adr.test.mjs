import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseFrontMatter } from '../lib/common.mjs'

// The /atelier:adr command (FEAT-53): its instructions are checked at review; only what the
// harness reads from its front matter is tested here.

const skillPath = fileURLToPath(new URL('../skills/adr/SKILL.md', import.meta.url))

describe('/atelier:adr command', () => {
  it('le skill est réservé à l’utilisateur : disable-model-invocation: true dans son frontmatter [FEAT-53 AC-7]', () => {
    assert.ok(existsSync(skillPath), 'skills/adr/SKILL.md')
    const { data } = parseFrontMatter(readFileSync(skillPath, 'utf8'))
    assert.equal(data['disable-model-invocation'], 'true')
    assert.ok(data.description, 'description')
  })
})
