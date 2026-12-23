import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { describe, it } from 'node:test'
import { atSliceTwo, atelierBin } from './helpers.mjs'
import { configDirectory } from './helpers-companion.mjs'

// The title hook (`atelier hook-title`) in a cloud session (`CLAUDE_CODE_REMOTE=true`, outside a Project):
// Claude Code keeps a hook's `sessionTitle` local, so the hook also asks the agent, through `additionalContext`,
// to carry the title over to the session on the server, exactly when it gives a `sessionTitle`.

const OPTION = 'CLAUDE_PLUGIN_OPTION_SESSION_TITLE_FORMAT'
const ENTRYPOINT = 'CLAUDE_CODE_ENTRYPOINT'
const REMOTE = 'CLAUDE_CODE_REMOTE'

// The title of the work item of `atSliceTwo` with the default format.
const EXPECTED = 'FEAT-20 2/3 · Essai FEAT-20'

// A cloud session launched from Claude Code Desktop.
const CLOUD = { remote: 'true', entrypoint: 'remote_desktop' }

// Runs `atelier hook-title` in `directory` with `input` on its standard input. The option, the entry point
// and CLAUDE_CODE_REMOTE are absent unless given: never those of the machine running the tests (a cloud
// session sets CLAUDE_CODE_REMOTE).
function hookTitle(directory, input, { option, entrypoint, remote } = {}) {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: directory, CLAUDE_CONFIG_DIR: configDirectory(), [OPTION]: option, [ENTRYPOINT]: entrypoint, [REMOTE]: remote }
  for (const [key, value] of Object.entries(env)) if (value === undefined) delete env[key]
  const result = spawnSync(process.execPath, [atelierBin, 'hook-title'], { cwd: directory, encoding: 'utf8', env, input: JSON.stringify(input) })
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '', output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

// The input of the hook for `sessionId`; `session_title` is left out when `sessionTitle` is undefined.
function promptInput(directory, sessionId, sessionTitle) {
  const input = { session_id: sessionId, hook_event_name: 'UserPromptSubmit', cwd: directory, prompt: 'on continue' }
  if (sessionTitle !== undefined) input.session_title = sessionTitle
  return input
}

// The `hookSpecificOutput` of a run that answers (code 0, nothing on the error output).
function hookOutput(run, label) {
  assert.equal(run.status, 0, `${label} : ${run.output}`)
  assert.equal(run.stderr, '', `${label} : ${run.stderr}`)
  assert.notEqual(run.stdout.trim(), '', `${label} : sortie vide`)
  return JSON.parse(run.stdout).hookSpecificOutput
}

// A run that writes nothing at all and exits with code 0.
function assertSilent(run, label) {
  assert.equal(run.status, 0, `${label} : ${run.output}`)
  assert.equal(run.output, '', `${label} : ${run.output}`)
}

// The fixed sentence a cloud session receives as context, with the title to carry over.
const cloudContext = (title) =>
  `Titre de cette session selon atelier : « ${title} ». Applique-le avec l'outil qui renomme la session, s'il y en a un, sans le mentionner dans ta réponse.`

// The fixed sentence a Project session receives as context, with the expected title.
const projectContext = (title) =>
  `Titre attendu de cette conversation selon atelier : ${title}. À appliquer si un outil permet de renommer la conversation et que l'utilisateur ne l'a pas nommée lui-même.`

// What a cloud session receives when the hook writes `title`: both channels in the same answer.
const cloudAnswer = (title) => ({ hookEventName: 'UserPromptSubmit', sessionTitle: title, additionalContext: cloudContext(title) })

describe('title hook: cloud session', () => {
  it('tant qu’atelier n’a rien écrit dans la session, rend sessionTitle et la phrase fixe avec ce titre en additionalContext [FIX-121 AC-1]', () => {
    for (const current of [undefined, '', 'Titre généré par Claude Code']) {
      const { directory } = atSliceTwo()
      assert.deepEqual(hookOutput(hookTitle(directory, promptInput(directory, 's1', current), CLOUD), String(current)), cloudAnswer(EXPECTED), String(current))
    }
  })

  it('avec CLAUDE_CODE_REMOTE=true, rend les deux canaux quel que soit le point d’entrée hors Projet [FIX-121 AC-1]', () => {
    for (const entrypoint of [undefined, 'cli', 'remote']) {
      const { directory } = atSliceTwo()
      const label = `CLAUDE_CODE_ENTRYPOINT=${JSON.stringify(entrypoint)}`
      assert.deepEqual(hookOutput(hookTitle(directory, promptInput(directory, 's1'), { remote: 'true', entrypoint }), label), cloudAnswer(EXPECTED), label)
    }
  })

  it('ne rend rien tant que le titre courant est le sien et que le titre attendu est inchangé, puis les deux canaux avec le nouveau titre [FIX-121 AC-2]', () => {
    const { directory } = atSliceTwo()
    assert.deepEqual(hookOutput(hookTitle(directory, promptInput(directory, 's1'), CLOUD), 'premier prompt'), cloudAnswer(EXPECTED))
    assertSilent(hookTitle(directory, promptInput(directory, 's1', EXPECTED), CLOUD), 'titre attendu inchangé')
    const changed = hookTitle(directory, promptInput(directory, 's1', EXPECTED), { ...CLOUD, option: '{id} {step}' })
    assert.deepEqual(hookOutput(changed, 'titre attendu changé'), cloudAnswer('FEAT-20 tests'))
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'FEAT-20 tests'), { ...CLOUD, option: '{id} {step}' }), 'nouveau titre déjà écrit')
  })

  it('ne rend ni sessionTitle ni additionalContext quand le titre courant diffère du dernier titre écrit (/rename), même quand le titre attendu change [FIX-121 AC-3]', () => {
    const { directory } = atSliceTwo()
    hookOutput(hookTitle(directory, promptInput(directory, 's1'), CLOUD), 'premier prompt')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Mon titre'), CLOUD), 'renommé, titre attendu inchangé')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Mon titre'), { ...CLOUD, option: '{id} {step}' }), 'renommé, titre attendu changé')
  })

  it('sans CLAUDE_CODE_REMOTE exactement à true, rend sessionTitle seul, jamais d’additionalContext [FIX-121 AC-4]', () => {
    for (const remote of [undefined, '', '1', 'TRUE']) {
      const { directory } = atSliceTwo()
      const label = `CLAUDE_CODE_REMOTE=${JSON.stringify(remote)}`
      const options = { remote, entrypoint: 'remote_desktop' }
      assert.deepEqual(hookOutput(hookTitle(directory, promptInput(directory, 's1'), options), label), { hookEventName: 'UserPromptSubmit', sessionTitle: EXPECTED }, label)
      const changed = hookTitle(directory, promptInput(directory, 's1', EXPECTED), { ...options, option: '{id} {step}' })
      assert.deepEqual(hookOutput(changed, `${label}, titre attendu changé`), { hookEventName: 'UserPromptSubmit', sessionTitle: 'FEAT-20 tests' }, `${label}, titre attendu changé`)
    }
  })

  it('en session de Projet, avec ou sans CLAUDE_CODE_REMOTE=true, rend la phrase de Projet en additionalContext, jamais de sessionTitle [FIX-121 AC-5]', () => {
    for (const remote of [undefined, 'true']) {
      const { directory } = atSliceTwo()
      const label = `CLAUDE_CODE_REMOTE=${JSON.stringify(remote)}`
      const project = { remote, entrypoint: 'remote_projects' }
      assert.deepEqual(hookOutput(hookTitle(directory, promptInput(directory, 's1', 'Mon titre'), project), label), { hookEventName: 'UserPromptSubmit', additionalContext: projectContext(EXPECTED) }, label)
      assertSilent(hookTitle(directory, promptInput(directory, 's1'), project), `${label}, titre attendu inchangé`)
    }
  })
})

describe('title hook: reserved title auto in a cloud or Project session', () => {
  it('en session cloud, le titre courant auto rend sessionTitle et la phrase du cloud avec le titre attendu [FEAT-122 AC-5]', () => {
    const { directory } = atSliceTwo()
    hookOutput(hookTitle(directory, promptInput(directory, 's1'), CLOUD), 'premier prompt')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Mon titre'), CLOUD), 'renommé à la main')
    assert.deepEqual(hookOutput(hookTitle(directory, promptInput(directory, 's1', 'auto'), CLOUD), 'auto'), cloudAnswer(EXPECTED))
  })

  it('en session de Projet, le titre courant auto ne change rien : la phrase de Projet une fois par titre attendu, jamais de sessionTitle [FEAT-122 AC-6]', () => {
    for (const remote of [undefined, 'true']) {
      const { directory } = atSliceTwo()
      const label = `CLAUDE_CODE_REMOTE=${JSON.stringify(remote)}`
      const project = { remote, entrypoint: 'remote_projects' }
      assert.deepEqual(hookOutput(hookTitle(directory, promptInput(directory, 's1', 'auto'), project), label), { hookEventName: 'UserPromptSubmit', additionalContext: projectContext(EXPECTED) }, label)
      assertSilent(hookTitle(directory, promptInput(directory, 's1', 'auto'), project), `${label}, titre attendu déjà injecté`)
      const changed = hookTitle(directory, promptInput(directory, 's1', 'auto'), { ...project, option: '{id} {step}' })
      assert.deepEqual(hookOutput(changed, `${label}, titre attendu changé`), { hookEventName: 'UserPromptSubmit', additionalContext: projectContext('FEAT-20 tests') }, `${label}, titre attendu changé`)
    }
  })
})
