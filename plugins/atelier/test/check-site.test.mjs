import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { siteProblems } from '../../../scripts/check-site.mjs'

const version = '0.40.2'
const nav = '<nav><a href="/atelier/projet/installation"><!--[--><span>v0.40.2</span></a></nav>'
const data = '<script>window.__VP_SITE_DATA__=JSON.parse("{\\"version\\":\\"0.40.2\\"}")</script>'
const page = (body) => `<!DOCTYPE html><html><body>${nav}<main>${body}</main>${data}</body></html>`
const sentence = (shown) => page(`<p>Version actuelle d’atelier : ${shown}. La version installée se lit ici.</p>`)
const site = (changes) => ({ home: page(''), installation: sentence(version), templates: page(''), ...changes })

describe('check-site : contrôle du site construit', () => {
  it('accepts the installation version with or without bold [FIX-129 AC-1]', () => {
    for (const shown of [version, `<strong>${version}</strong>`]) {
      assert.deepEqual(siteProblems(site({ installation: sentence(shown) }), version), [])
    }
  })

  it('rejects an installation page showing the version only in the navigation and data [FIX-129 AC-2]', () => {
    const problems = siteProblems(site({ installation: page('') }), version)
    assert.equal(problems.length, 1)
    assert.match(problems[0], /projet\/installation\.html.*0\.40\.2/)
  })

  it('rejects a home page whose displayed text lacks the version [FIX-129 AC-2]', () => {
    const problems = siteProblems(site({ home: `<html><body>${data}</body></html>` }), version)
    assert.equal(problems.length, 1)
    assert.match(problems[0], /index\.html.*v0\.40\.2/)
  })

  it('does not take a longer version for the expected one [FIX-129 AC-2]', () => {
    for (const other of ['0.40.21', '10.40.2', '0.40.2.1']) {
      assert.equal(siteProblems(site({ installation: sentence(other) }), version).length, 1, other)
    }
    assert.equal(siteProblems(site({ home: '<span>v0.40.21</span>' }), version).length, 1)
  })

  it('names the Templates page that still holds an include [FIX-129 AC-3]', () => {
    const problems = siteProblems(site({ templates: page('<p>&lt;!--@include: spec.md--&gt;</p>') }), version)
    assert.equal(problems.length, 1)
    assert.match(problems[0], /reference\/templates\.html/)
  })

  it('names every absent page [FIX-129 AC-3]', () => {
    const problems = siteProblems({ home: null, installation: null, templates: null }, version)
    assert.equal(problems.length, 3)
    for (const [index, path] of ['index.html', 'projet/installation.html', 'reference/templates.html'].entries()) {
      assert.ok(problems[index].startsWith(path), problems[index])
    }
  })
})
