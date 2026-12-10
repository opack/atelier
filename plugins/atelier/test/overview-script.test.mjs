import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import * as script from '../lib/overview-script.mjs'
import { ageInDays, haltedWorkItems, isStale } from '../lib/overview-script.mjs'

// The script of the overview page (FEAT-89 slice 5): the rule of age judged at display, tested under
// node with a given display date. The page embeds these functions as text, so each one must stand alone.

const DAY = 24 * 60 * 60 * 1000
const GENERATED_AT = '2026-12-08T18:30:00.000Z'
// `days` days after (negative: before) the generation of the model.
const at = (days) => new Date(Date.parse(GENERATED_AT) + days * DAY).toISOString()

describe('rule of age at display', () => {
  it('dernier commit 10 jours avant la génération, page ouverte 5 jours après, seuil 14 : à l’arrêt avec un âge de 15 jours [FEAT-89 AC-13]', () => {
    const lastCommitAt = at(-10)
    const displayedAt = at(5)
    assert.equal(ageInDays(lastCommitAt, displayedAt), 15)
    assert.equal(isStale(lastCommitAt, displayedAt, 14), true)
    assert.equal(isStale(lastCommitAt, GENERATED_AT, 14), false, 'à la génération, 10 jours : pas encore à l’arrêt')
    const stale = [{ id: 'FEAT-20', lastCommitAt, stale: false }]
    assert.deepEqual(haltedWorkItems(stale, 14, displayedAt), [{ id: 'FEAT-20', lastCommitAt, age: 15 }])
  })

  it('à l’affichage : seuls les chantiers de plus de N jours, âge en jours entiers, les plus anciens d’abord, sans les branches introuvables [FEAT-89 AC-13]', () => {
    const displayedAt = at(0)
    const stale = [
      { id: 'FEAT-21', lastCommitAt: at(-20.5), stale: true },
      { id: 'FEAT-22', lastCommitAt: at(-13), stale: false },
      { id: 'FEAT-23', code: 'branch-not-found' },
      { id: 'FEAT-24', lastCommitAt: at(-30), stale: true },
      { id: 'FEAT-25', lastCommitAt: at(-14), stale: false },
    ]
    assert.deepEqual(haltedWorkItems(stale, 14, displayedAt), [
      { id: 'FEAT-24', lastCommitAt: at(-30), age: 30 },
      { id: 'FEAT-21', lastCommitAt: at(-20.5), age: 20 },
    ])
    assert.deepEqual(haltedWorkItems(stale, 40, displayedAt), [], 'seuil de 40 jours : aucun')
    assert.deepEqual(haltedWorkItems([], 14, displayedAt), [])
  })

  it('le jugement se fait à la date d’affichage, jamais sur le booléen calculé à la génération [FEAT-89 AC-13]', () => {
    const stale = [{ id: 'FEAT-26', lastCommitAt: at(-15), stale: true }]
    assert.deepEqual(haltedWorkItems(stale, 14, at(-2)), [], 'affichée avant d’avoir 14 jours : pas à l’arrêt')
  })
})

describe('module embedded in the page', () => {
  it('le module n’importe rien et chaque fonction tient seule, reconstruite depuis son texte [FEAT-89 AC-13]', () => {
    const source = readFileSync(new URL('../lib/overview-script.mjs', import.meta.url), 'utf8')
    assert.doesNotMatch(source, /^\s*import\b|\bimport\s*\(/m, 'import dans overview-script.mjs')
    const functions = Object.entries(script)
    assert.ok(functions.length > 0)
    for (const [name, fn] of functions) {
      assert.equal(typeof fn, 'function', `${name} n’est pas une fonction`)
    }
    const alone = new Function(`return (${String(haltedWorkItems)})`)()
    const stale = [{ id: 'FEAT-20', lastCommitAt: at(-10), stale: false }]
    assert.deepEqual(alone(stale, 14, at(5)), haltedWorkItems(stale, 14, at(5)))
  })
})
