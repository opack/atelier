import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadModule, settle } from './helpers-mod.mjs'

const pluginRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

// The band state as `atelier status --band` prints it: lines and footer.
const LINES = [
  [{ text: 'atelier', tone: 'strong' }, { text: 'FEAT-35 Lister', tone: 'strong' }, { text: 'tranche 2/5', tone: 'normal' }],
  [{ text: 'Écrire les tests : /atelier:write-tests', tone: 'dim' }],
]
const FOOTER = '\n\n---\n\n**atelier** · **FEAT-35 Lister** · tranche 2/5  \n*Écrire les tests : /atelier:write-tests*'
const BAND = { lines: LINES, footer: FOOTER }
const OTHER_FOOTER = '\n\n---\n\n**atelier** · aucun chantier actif · main  \n*Ouvrir un chantier : /atelier:new*'
const OTHER_BAND = { lines: [[{ text: 'atelier', tone: 'strong' }, { text: 'aucun chantier actif', tone: 'normal' }, { text: 'main', tone: 'normal' }], [{ text: 'Ouvrir un chantier : /atelier:new', tone: 'dim' }]], footer: OTHER_FOOTER }
const ok = (band) => ({ exitCode: 0, stdout: `${JSON.stringify(band)}\n`, stderr: '' })

// Chunks of a model response, as the engine streams them.
const text = (index, value, ref) => ({ kind: 'text', index, text: value, ref })
const thinking = (index, value, ref) => ({ kind: 'thinking', index, text: value, ref })
const tool = (index, ref) => ({ kind: 'tool', index, id: `toolu_${ref}`, name: 'Bash', ref })
const input = (index, json, ref) => ({ kind: 'input', index, json, ref })
const engineItem = (ref) => ({ kind: 'engine', ref })
const stop = (stopReason, ref) => ({ kind: 'stop', stopReason, usage: null, ref })
// The footer chunk the mod adds: no `ref`, the engine has no item behind it.
const footer = (index, value = FOOTER) => ({ kind: 'text', index, text: value })

// A session of the module loaded with the footer option on, its band state never refreshed.
const enabledSession = async () => (await loadModule({ status_footer: true })).session()
// The same, with `band` already stored in its band state.
async function footerSession(band = BAND) {
  const engine = await enabledSession()
  await engine.store(band)
  return engine
}

// The response comes out of the chain as it went in, complete and in order, with the stream's result.
async function assertUnchanged(engine, chunks, e) {
  const out = await engine.step(chunks, e)
  assert.equal(out.error, undefined)
  assert.deepEqual(out.chunks, chunks)
  assert.equal(out.result, out.below)
}

describe('status footer: option', () => {
  it('n’enregistre aucun hook turn.step sans l’option ou l’option désactivée, et rafraîchit et dessine le bandeau sans toucher à la réponse [FEAT-65 AC-8]', async () => {
    for (const options of [{}, { status_footer: false }]) {
      const module = await loadModule(options)
      assert.deepEqual(module.hooks.filter((entry) => entry.event === 'turn.step'), [], JSON.stringify(options))
      const engine = module.session()
      await engine.emit('session.start')
      await settle()
      assert.equal(engine.runs.length, 1)
      engine.runs[0].resolve(ok(BAND))
      await settle()
      assert.deepEqual(engine.stored(), BAND)
      assert.notEqual(await engine.render(), 'beneath')
      const response = [text(0, 'Fini.', 1), stop('end_turn', 2)]
      assert.deepEqual((await engine.step(response)).chunks, response)
    }
    const enabled = await loadModule({ status_footer: true })
    assert.equal(enabled.hooks.filter((entry) => entry.event === 'turn.step').length, 1)
  })

  it('le manifeste déclare l’option status_footer, booléenne, désactivée par défaut, avec un titre et une description [FEAT-65 AC-12]', () => {
    const manifest = JSON.parse(readFileSync(join(pluginRoot, '.claude-plugin', 'plugin.json'), 'utf8'))
    const option = manifest.userConfig?.status_footer
    assert.ok(option, 'userConfig.status_footer absent')
    assert.equal(option.type, 'boolean')
    assert.equal(option.default, false)
    assert.ok(typeof option.title === 'string' && option.title.trim(), 'titre manquant')
    assert.ok(typeof option.description === 'string' && option.description.trim(), 'description manquante')
  })
})

describe('status footer: final answer', () => {
  it('ajoute le pied au dernier bloc de texte, juste avant les morceaux engine qui le suivent et le stop, sans toucher aux autres morceaux ni au résultat [FEAT-65 AC-4]', async () => {
    const engine = await footerSession()
    const out = await engine.step([text(0, 'Voici', 1), text(0, ' la réponse.', 2), engineItem(3), stop('end_turn', 4)])
    assert.equal(out.error, undefined)
    assert.deepEqual(out.chunks, [text(0, 'Voici', 1), text(0, ' la réponse.', 2), footer(0), engineItem(3), stop('end_turn', 4)])
    assert.ok(!('ref' in out.chunks[2]), 'le pied n’a pas de ref')
    assert.equal(out.result, out.below)
  })

  it('vise le dernier de deux blocs de texte ; les morceaux engine entre les deux blocs restent à leur place [FEAT-65 AC-4]', async () => {
    const engine = await footerSession()
    const out = await engine.step([
      text(0, 'Premier bloc.', 1),
      engineItem(2),
      engineItem(3),
      text(1, 'Second bloc.', 4),
      engineItem(5),
      engineItem(6),
      stop('end_turn', 7),
    ])
    assert.deepEqual(out.chunks, [
      text(0, 'Premier bloc.', 1),
      engineItem(2),
      engineItem(3),
      text(1, 'Second bloc.', 4),
      footer(1),
      engineItem(5),
      engineItem(6),
      stop('end_turn', 7),
    ])
  })

  it('ne retient pas les morceaux engine qui suivent une réflexion : le pied se place juste avant le stop [FEAT-65 AC-4]', async () => {
    const engine = await footerSession()
    const out = await engine.step([text(0, 'Réponse.', 1), engineItem(2), thinking(1, 'Hmm.', 3), engineItem(4), stop('end_turn', 5)])
    assert.deepEqual(out.chunks, [text(0, 'Réponse.', 1), engineItem(2), thinking(1, 'Hmm.', 3), engineItem(4), footer(0), stop('end_turn', 5)])
  })

  it('lit le pied dans l’état au morceau stop, sans lancer de commande [FEAT-65 AC-4, AC-10]', async () => {
    const engine = await footerSession(BAND)
    const out = await engine.step(async function* () {
      yield text(0, 'Réponse.', 1)
      await engine.store(OTHER_BAND)
      yield engineItem(2)
      yield stop('end_turn', 3)
    })
    assert.deepEqual(out.chunks, [text(0, 'Réponse.', 1), footer(0, OTHER_FOOTER), engineItem(2), stop('end_turn', 3)])
    await settle()
    assert.equal(engine.runs.length, 0, 'aucune commande lancée')
  })
})

describe('status footer: answers left unchanged', () => {
  it('laisse passer une réponse terminée par un autre motif que end_turn [FEAT-65 AC-5]', async () => {
    const engine = await footerSession()
    await assertUnchanged(engine, [text(0, 'Je lance la commande.', 1), engineItem(2), tool(1, 3), input(1, '{"command":"ls"}', 4), engineItem(5), stop('tool_use', 6)])
    for (const reason of ['max_tokens', 'refusal', 'stop_sequence', 'pause_turn', null]) {
      await assertUnchanged(engine, [text(0, 'Réponse coupée', 1), engineItem(2), stop(reason, 3)])
    }
  })

  it('laisse passer la réponse finale d’un sous-agent [FEAT-65 AC-6]', async () => {
    const engine = await footerSession()
    await assertUnchanged(engine, [text(0, 'Rapport du sous-agent.', 1), engineItem(2), stop('end_turn', 3)], { agentId: 'agent-1' })
  })

  it('laisse passer une réponse finale sans bloc de texte [FEAT-65 AC-7]', async () => {
    const engine = await footerSession()
    await assertUnchanged(engine, [thinking(0, 'Rien à dire.', 1), engineItem(2), stop('end_turn', 3)])
    await assertUnchanged(engine, [engineItem(1), stop('end_turn', 2)])
    await assertUnchanged(engine, [stop('end_turn', 1)])
  })

  it('laisse passer la réponse finale sans pied valide dans l’état : jamais rafraîchi, vide, ancien tableau, pied qui n’est pas une chaîne [FEAT-65 AC-9]', async () => {
    const response = [text(0, 'Réponse.', 1), engineItem(2), stop('end_turn', 3)]
    await assertUnchanged(await enabledSession(), response)
    for (const band of [null, { lines: [], footer: '' }, LINES, { lines: LINES }, { lines: LINES, footer: null }, { lines: LINES, footer: 42 }, 'pied']) {
      const engine = await footerSession(band)
      await assertUnchanged(engine, response)
    }
  })

  it('transmet la réponse finale inchangée et complète si la lecture de l’état échoue [FEAT-65 AC-11]', async () => {
    const engine = await footerSession()
    engine.failStateReads()
    await assertUnchanged(engine, [text(0, 'Réponse.', 1), engineItem(2), engineItem(3), stop('end_turn', 4)])
  })

  it('transmet dans l’ordre, sans pied, tous les morceaux d’un flux terminé sans stop [FEAT-65 AC-15]', async () => {
    const engine = await footerSession()
    const out = await engine.step([text(0, 'Réponse interrompue', 1), engineItem(2), engineItem(3)])
    assert.equal(out.error, undefined)
    assert.deepEqual(out.chunks, [text(0, 'Réponse interrompue', 1), engineItem(2), engineItem(3)])
  })

  it('transmet dans l’ordre, sans pied, les morceaux reçus avant une erreur du flux, puis relance cette erreur [FEAT-65 AC-15]', async () => {
    const engine = await footerSession()
    const failure = new Error('stream broken')
    const out = await engine.step(async function* () {
      yield text(0, 'Réponse', 1)
      yield engineItem(2)
      yield engineItem(3)
      throw failure
    })
    assert.deepEqual(out.chunks, [text(0, 'Réponse', 1), engineItem(2), engineItem(3)])
    assert.equal(out.error, failure)
  })
})
