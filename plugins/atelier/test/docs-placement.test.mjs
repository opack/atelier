import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

// The instructions are checked by short keywords, as in FEAT-30: a rewrite of a skill or an
// agent must not drop a rule silently. Whether an agent follows them is the review's job.
const pluginText = (relativePath) => readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)), 'utf8')
const missing = (text, patterns) => patterns.filter((pattern) => !pattern.test(text)).map(String)

describe('placement and labelling rules in the instructions', () => {
  it('write-tests range chaque test dans le fichier de son domaine, jamais dans un fichier propre au chantier [FIX-42 AC-4]', () => {
    assert.deepEqual(missing(pluginText('skills/write-tests/SKILL.md'), [
      /fichier de tests de son domaine/, /propre au chantier/, /pas rangé par domaine/,
    ]), [])
  })

  it('write-tests scinde au-delà de 400 lignes en déplaçant à l’identique les tests du sous-domaine [FIX-42 AC-4]', () => {
    assert.deepEqual(missing(pluginText('skills/write-tests/SKILL.md'), [
      /400 lignes/, /`<domaine>-<sous-domaine>/, /déplac/, /à l['’]identique/,
    ]), [])
  })

  it('write-tests exige l’étiquette pour tout type de chantier, caractérisation comprise, avec un repli en commentaire [FIX-42 AC-4]', () => {
    assert.deepEqual(missing(pluginText('skills/write-tests/SKILL.md'), [
      /quel que soit le type de chantier/, /caractérisation[^\n]*étiquette/, /commentaire/, /au-dessus/, /décorateurs/,
    ]), [])
  })

  for (const file of ['skills/build/SKILL.md', 'agents/implementer.md']) {
    it(`${file} range le code dans le module de son domaine, avec la règle de scission [FIX-42 AC-5]`, () => {
      assert.deepEqual(missing(pluginText(file), [
        /module de son domaine/, /400 lignes/, /`<domaine>-<sous-domaine>/, /déplac/,
      ]), [])
    })

    it(`${file} range et étiquette un test ajouté dans une tranche « TDD : non » [FIX-42 AC-5]`, () => {
      assert.deepEqual(missing(pluginText(file), [
        /« TDD : non »/, /fichier de tests de son domaine/, /\[<ID> AC-x\]/,
      ]), [])
    })
  }

  it('reviewer signale le passage des 400 lignes et la croissance d’un fichier déjà trop long, ancien chemin compris [FIX-42 AC-6]', () => {
    assert.deepEqual(missing(pluginText('agents/reviewer.md'), [
      /400 lignes/, /grossit/, /--find-renames/, /0 ligne/,
    ]), [])
  })

  it('reviewer signale le mélange de domaines, sauf pour un fichier scindé selon la règle [FIX-42 AC-6]', () => {
    assert.deepEqual(missing(pluginText('agents/reviewer.md'), [
      /second domaine/, /scind/,
    ]), [])
  })

  it('reviewer contrôle un AC vérifié hors test par le moyen que la spec nomme [FIX-42 AC-6]', () => {
    assert.deepEqual(missing(pluginText('agents/reviewer.md'), [/hors test/]), [])
  })

  for (const file of ['skills/new/SKILL.md', 'agents/spec-critic.md']) {
    it(`${file} admet un critère vérifié hors test par un moyen observable [FIX-42 AC-7]`, () => {
      assert.deepEqual(missing(pluginText(file), [/hors test/, /observable/]), [])
    })
  }
})
