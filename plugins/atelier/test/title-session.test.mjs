import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { REMEMBERED_SESSIONS, rememberTitle, shouldWriteTitle, titleHookAnswer } from '../lib/title.mjs'

describe('session title: when atelier writes', () => {
  it('écrit tant qu’atelier n’a rien écrit dans la session, quel que soit le titre courant [FEAT-107 AC-8, AC-10]', () => {
    for (const current of [undefined, '', '   ', 'Titre donné par Claude Code']) {
      assert.equal(shouldWriteTitle({ current, last: undefined, expected: 'FEAT-1 build' }), true, String(current))
    }
  })

  it('écrit de nouveau quand la session n’a plus de titre [FEAT-107 AC-9]', () => {
    for (const current of [undefined, '', '  ']) {
      assert.equal(shouldWriteTitle({ current, last: 'FEAT-1 tests', expected: 'FEAT-1 tests' }), true, String(current))
    }
  })

  it('n’écrit pas quand le titre courant est le sien et que le titre attendu est inchangé, espaces ignorés [FEAT-107 AC-9]', () => {
    assert.equal(shouldWriteTitle({ current: 'FEAT-1 tests', last: 'FEAT-1 tests', expected: 'FEAT-1 tests' }), false)
    assert.equal(shouldWriteTitle({ current: ' FEAT-1   tests ', last: 'FEAT-1 tests', expected: 'FEAT-1  tests' }), false)
  })

  it('écrit quand le titre courant est le sien et que le titre attendu a changé, espaces ignorés [FEAT-107 AC-9]', () => {
    assert.equal(shouldWriteTitle({ current: 'FEAT-1 tests', last: 'FEAT-1 tests', expected: 'FEAT-1 build' }), true)
    assert.equal(shouldWriteTitle({ current: '  FEAT-1   tests', last: 'FEAT-1 tests', expected: 'FEAT-1 build' }), true)
  })

  it('n’écrit plus sur un titre donné à la main, même quand le titre attendu change [FEAT-107 AC-9]', () => {
    assert.equal(shouldWriteTitle({ current: 'Mon titre', last: 'FEAT-1 tests', expected: 'FEAT-1 tests' }), false)
    assert.equal(shouldWriteTitle({ current: 'Mon titre', last: 'FEAT-1 tests', expected: 'FEAT-1 build' }), false)
  })
})

describe('session title: remembered sessions', () => {
  const sessionsOf = (count) => Object.fromEntries(Array.from({ length: count }, (_, index) => [`s${index + 1}`, { title: `T${index + 1}` }]))

  it('ajoute une session en dernier sans toucher aux autres [FEAT-107 AC-16]', () => {
    const sessions = { s1: { title: 'A' }, s2: { title: 'B' } }
    assert.deepEqual(Object.entries(rememberTitle(sessions, 's3', { title: 'C' })), [['s1', { title: 'A' }], ['s2', { title: 'B' }], ['s3', { title: 'C' }]])
    assert.deepEqual(sessions, { s1: { title: 'A' }, s2: { title: 'B' } }, 'l’état reçu a changé')
  })

  it('une session réécrite repasse en dernier avec sa nouvelle valeur [FEAT-107 AC-16]', () => {
    const remembered = rememberTitle({ s1: { title: 'A' }, s2: { title: 'B' } }, 's1', { title: 'A2' })
    assert.deepEqual(Object.entries(remembered), [['s2', { title: 'B' }], ['s1', { title: 'A2' }]])
  })

  it('ne garde que les 50 plus récentes, la plus ancienne oubliée en premier [FEAT-107 AC-16]', () => {
    assert.equal(REMEMBERED_SESSIONS, 50)
    const full = rememberTitle(sessionsOf(49), 's50', { title: 'T50' })
    assert.equal(Object.keys(full).length, 50, 'à 50, rien n’est oublié')
    const remembered = rememberTitle(sessionsOf(50), 's51', { title: 'T51' })
    assert.deepEqual(Object.keys(remembered), [...Array.from({ length: 49 }, (_, index) => `s${index + 2}`), 's51'])
    const rewritten = rememberTitle(sessionsOf(50), 's1', { title: 'T1 bis' })
    assert.equal(Object.keys(rewritten).length, 50, 'une session réécrite n’en fait pas oublier une autre')
    assert.deepEqual(Object.keys(rewritten).slice(-2), ['s50', 's1'])
  })
})

describe('session title: hook answer', () => {
  const PROJECT = 'remote_projects'
  const phrase = (title) => `Titre attendu de cette conversation selon atelier : ${title}. À appliquer si un outil permet de renommer la conversation et que l'utilisateur ne l'a pas nommée lui-même.`
  // A run of the hook decision: the state remembered for the session is what the previous run returned
  // (an opaque entry), or undefined for a session atelier never answered.
  const decide = (input) => titleHookAnswer({ entrypoint: undefined, current: undefined, entry: undefined, expected: 'FEAT-1 tests', problem: null, ...input })
  // The entry the session keeps after a run: the new one when the run remembers one, the old one otherwise.
  const kept = (run, previous) => (run.entry === null ? previous : run.entry)

  it('hors Projet, rend sessionTitle seul et retient la session [FEAT-107 AC-8, AC-12]', () => {
    for (const entrypoint of [undefined, '', 'cli', 'claude-desktop']) {
      const run = decide({ entrypoint })
      assert.deepEqual(run.output, { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', sessionTitle: 'FEAT-1 tests' } }, String(entrypoint))
      assert.notEqual(run.entry, null, `${entrypoint} : rien de retenu`)
    }
  })

  it('hors Projet, suit le titre courant comme shouldWriteTitle [FEAT-107 AC-9, AC-10]', () => {
    const first = decide({ current: 'Titre de Claude Code' })
    assert.equal(first.output?.hookSpecificOutput?.sessionTitle, 'FEAT-1 tests', 'première prise en main')
    const same = decide({ current: 'FEAT-1  tests', entry: first.entry })
    assert.deepEqual(same, { output: null, entry: null }, 'titre inchangé')
    const changed = decide({ current: 'FEAT-1 tests', entry: first.entry, expected: 'FEAT-1 build' })
    assert.equal(changed.output?.hookSpecificOutput?.sessionTitle, 'FEAT-1 build', 'titre attendu changé')
    const renamed = decide({ current: 'Mon titre', entry: kept(changed, first.entry), expected: 'FEAT-1 review' })
    assert.deepEqual(renamed, { output: null, entry: null }, 'renommé à la main')
  })

  it('en Projet, rend la phrase fixe en additionalContext une fois par titre attendu, jamais de sessionTitle [FEAT-107 AC-11]', () => {
    const first = decide({ entrypoint: PROJECT })
    assert.deepEqual(first.output, { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: phrase('FEAT-1 tests') } })
    const again = decide({ entrypoint: PROJECT, entry: first.entry })
    assert.deepEqual(again, { output: null, entry: null }, 'même titre attendu')
    const changed = decide({ entrypoint: PROJECT, entry: first.entry, expected: 'FEAT-1 build' })
    assert.deepEqual(changed.output, { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: phrase('FEAT-1 build') } })
    assert.deepEqual(decide({ entrypoint: PROJECT, entry: changed.entry, expected: 'FEAT-1 build' }).output, null, 'nouveau titre déjà donné')
  })

  it('en Projet, ignore le titre courant de la session [FEAT-107 AC-11]', () => {
    const first = decide({ entrypoint: PROJECT, current: 'Mon titre' })
    assert.equal(first.output?.hookSpecificOutput?.additionalContext, phrase('FEAT-1 tests'))
    assert.deepEqual(decide({ entrypoint: PROJECT, current: '', entry: first.entry }), { output: null, entry: null })
  })

  it('format invalide : systemMessage qui nomme le problème, une fois par épisode d’erreur, sans titre [FEAT-107 AC-14]', () => {
    const problem = 'Placeholder inconnu « {etape} » à la position 6.'
    for (const entrypoint of [undefined, PROJECT]) {
      const first = decide({ entrypoint, expected: null, problem })
      assert.equal(first.output?.hookSpecificOutput, undefined, `${entrypoint} : titre touché`)
      assert.equal(typeof first.output?.systemMessage, 'string', `${entrypoint} : aucun systemMessage`)
      assert.ok(first.output.systemMessage.includes(problem), first.output.systemMessage)
      assert.notEqual(first.entry, null, `${entrypoint} : avertissement non retenu`)
      assert.deepEqual(decide({ entrypoint, expected: null, problem, entry: first.entry }), { output: null, entry: null }, `${entrypoint} : second avertissement`)
    }
  })

  it('après un avertissement, un format corrigé écrit le titre [FEAT-107 AC-8, AC-14]', () => {
    const warned = decide({ expected: null, problem: 'Groupe « {? » non refermé à la position 1.' })
    const run = decide({ current: 'Titre de Claude Code', entry: warned.entry })
    assert.equal(run.output?.hookSpecificOutput?.sessionTitle, 'FEAT-1 tests')
    const project = decide({ entrypoint: PROJECT, entry: warned.entry })
    assert.equal(project.output?.hookSpecificOutput?.additionalContext, phrase('FEAT-1 tests'))
  })

  it('après un titre écrit, un format devenu invalide avertit sans oublier le titre écrit [FEAT-107 AC-9, AC-14]', () => {
    const written = decide({})
    const warned = decide({ current: 'FEAT-1 tests', entry: written.entry, expected: null, problem: 'Placeholder vide « {} » à la position 1.' })
    assert.equal(typeof warned.output?.systemMessage, 'string')
    // The title atelier wrote is still its own: a renamed session stays alone, an unchanged one is not rewritten.
    assert.equal(decide({ current: 'FEAT-1 tests', entry: kept(warned, written.entry) }).output, null)
    assert.equal(decide({ current: 'Mon titre', entry: kept(warned, written.entry), expected: 'FEAT-1 build' }).output, null)
  })

  it('un format redevenu valide clôt l\'avertissement : une nouvelle erreur avertit de nouveau, une fois [FEAT-107 AC-14]', () => {
    const problem = 'Placeholder vide « {} » à la position 1.'
    for (const entrypoint of [undefined, PROJECT]) {
      const written = decide({ entrypoint })
      const warned = decide({ entrypoint, entry: written.entry, expected: null, problem })
      // Valid again, nothing to show: the title is unchanged, or was renamed by hand.
      for (const current of ['FEAT-1 tests', 'Mon titre']) {
        const fixed = decide({ entrypoint, current, entry: kept(warned, written.entry) })
        assert.equal(fixed.output, null, `${entrypoint}, ${current} : réponse au format corrigé`)
        const again = decide({ entrypoint, current, entry: kept(fixed, kept(warned, written.entry)), expected: null, problem })
        assert.ok(again.output?.systemMessage?.includes(problem), `${entrypoint}, ${current} : nouvelle erreur non signalée`)
        const after = kept(again, kept(fixed, kept(warned, written.entry)))
        assert.deepEqual(decide({ entrypoint, current, entry: after, expected: null, problem }), { output: null, entry: null }, `${entrypoint}, ${current} : second avertissement`)
        // The title atelier wrote is still its own.
        assert.equal(decide({ entrypoint, current, entry: after }).output?.hookSpecificOutput, undefined, `${entrypoint}, ${current} : titre réécrit`)
      }
    }
  })
})

describe('session title: reserved title auto', () => {
  // A run of the hook decision outside a Project, in a session where atelier wrote `FEAT-1 tests` before.
  const decide = (input) => titleHookAnswer({ entrypoint: undefined, current: 'auto', entry: { title: 'FEAT-1 tests' }, expected: 'FEAT-1 tests', problem: null, ...input })
  const kept = (run, previous) => (run.entry === null ? previous : run.entry)

  it('le titre courant auto rend sessionTitle égal au titre attendu et retient ce titre comme le dernier écrit [FEAT-122 AC-1]', () => {
    for (const expected of ['FEAT-1 tests', 'FEAT-1 build']) {
      const run = decide({ expected })
      assert.deepEqual(run.output, { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', sessionTitle: expected } }, expected)
      assert.deepEqual(decide({ current: expected, entry: kept(run, { title: 'FEAT-1 tests' }), expected }), { output: null, entry: null }, `${expected} : titre non retenu`)
      const next = decide({ current: expected, entry: kept(run, { title: 'FEAT-1 tests' }), expected: 'FEAT-1 review' })
      assert.equal(next.output?.hookSpecificOutput?.sessionTitle, 'FEAT-1 review', `${expected} : titre attendu changé non suivi`)
    }
  })

  it('reconnaît auto sans tenir compte de la casse ni des espaces autour [FEAT-122 AC-2]', () => {
    for (const current of ['auto', 'Auto', ' AUTO ', 'auto  ', 'aUtO']) {
      assert.equal(shouldWriteTitle({ current, last: 'FEAT-1 tests', expected: 'FEAT-1 build' }), true, JSON.stringify(current))
      assert.equal(shouldWriteTitle({ current, last: 'FEAT-1 tests', expected: 'FEAT-1 tests' }), true, `${JSON.stringify(current)}, titre attendu inchangé`)
    }
  })

  it('protège un titre qui contient auto sans s’y réduire [FEAT-122 AC-2]', () => {
    for (const current of ['auto-export', 'mode auto', 'automatique', 'au to']) {
      assert.equal(shouldWriteTitle({ current, last: 'FEAT-1 tests', expected: 'FEAT-1 build' }), false, current)
    }
  })

  it('un titre courant auto égal au dernier titre écrit n’est pas réécrit quand le titre attendu est inchangé [FEAT-122 AC-2]', () => {
    assert.equal(shouldWriteTitle({ current: 'auto', last: 'auto', expected: 'auto' }), false)
    assert.deepEqual(decide({ current: 'auto', entry: { title: 'auto' }, expected: 'auto' }), { output: null, entry: null })
  })

  it('après la reprise par auto, un nouveau titre donné à la main est protégé [FEAT-122 AC-3]', () => {
    const resumed = decide({})
    assert.equal(resumed.output?.hookSpecificOutput?.sessionTitle, 'FEAT-1 tests', 'reprise par auto')
    const entry = kept(resumed, { title: 'FEAT-1 tests' })
    for (const expected of ['FEAT-1 tests', 'FEAT-1 build']) {
      assert.deepEqual(decide({ current: 'Mon titre', entry, expected }), { output: null, entry: null }, expected)
    }
  })

  it('sans titre attendu, auto ne rend rien et garde le dernier titre retenu, puis le titre attendu s’écrit dès qu’il existe [FEAT-122 AC-4]', () => {
    for (const missing of [null, '']) {
      assert.deepEqual(decide({ expected: missing }), { output: null, entry: null }, JSON.stringify(missing))
    }
    for (const expected of ['FEAT-1 tests', 'FEAT-1 build']) {
      assert.equal(decide({ expected }).output?.hookSpecificOutput?.sessionTitle, expected, `chantier actif : ${expected}`)
    }
  })
})
