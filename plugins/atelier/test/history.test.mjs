import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { withoutAddresses } from '../lib/history.mjs'

// Pure functions of the history of the overview (lib/history.mjs).

describe('mail addresses in an author name', () => {
  it('mention « @nom » laissée telle quelle, adresse entre parenthèses réduite à sa partie avant « @ » [FEAT-90 AC-12]', () => {
    assert.equal(withoutAddresses('@jeandupont'), '@jeandupont')
    assert.equal(withoutAddresses('Jean Dupont (jean@x.fr)'), 'Jean Dupont (jean)')
  })
})
