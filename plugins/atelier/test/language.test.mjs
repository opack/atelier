import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DEFAULT_CONFIG, parseFrontMatter } from '../lib/common.mjs'
import { projectLanguage, workItemLanguage } from '../lib/language.mjs'

describe('language of a work item and of the project', () => {
  const headerOf = (line) => parseFrontMatter(`---\nid: FEAT-1\ntype: FEAT\n${line}status: draft\n---\n\n# FEAT-1 Budget\n`).data

  it('un chantier dont la spec ne porte pas language est en français, sinon dans la langue qu’elle porte [FEAT-62 AC-1]', () => {
    assert.equal(workItemLanguage(headerOf('')), 'fr')
    assert.equal(workItemLanguage(headerOf('language: fr\n')), 'fr')
    assert.equal(workItemLanguage(headerOf('language: en\n')), 'en')
  })

  it('un projet dont la configuration ne porte pas language est en français, sinon dans la langue qu’elle porte [FEAT-62 AC-1]', () => {
    assert.equal(projectLanguage(DEFAULT_CONFIG), 'fr')
    assert.equal(projectLanguage({ ...DEFAULT_CONFIG, language: 'fr' }), 'fr')
    assert.equal(projectLanguage({ ...DEFAULT_CONFIG, language: 'en' }), 'en')
  })
})
