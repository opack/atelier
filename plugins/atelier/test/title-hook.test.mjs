import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { atSliceTwo, atelierBin, git, makeRepository, pointTo, workItemDirectoryOf, writeWorkItem, commit, commitSpec } from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, writeRegistry } from './helpers-companion.mjs'

// The `UserPromptSubmit` hook of the title (`atelier hook-title`): outside a Project session it writes the
// title of the active work item as long as nobody else named the session after atelier; in a Project session
// it gives the expected title as context; on an invalid format it warns once per episode of error.

const OPTION = 'CLAUDE_PLUGIN_OPTION_SESSION_TITLE_FORMAT'
const ENTRYPOINT = 'CLAUDE_CODE_ENTRYPOINT'

// The title of the work item of `atSliceTwo` with the default format.
const EXPECTED = 'FEAT-20 2/3 · Essai FEAT-20'

// Runs `atelier hook-title` in `directory` with `input` on its standard input (an object, or raw text).
// The option and the entry point are absent unless given (never those of the machine running the tests).
function hookTitle(directory, input, { option, entrypoint, configDir = configDirectory() } = {}) {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: directory, CLAUDE_CONFIG_DIR: configDir, [OPTION]: option, [ENTRYPOINT]: entrypoint, CLAUDE_CODE_REMOTE: undefined }
  for (const [key, value] of Object.entries(env)) if (value === undefined) delete env[key]
  const stdin = typeof input === 'string' ? input : JSON.stringify(input)
  const result = spawnSync(process.execPath, [atelierBin, 'hook-title'], { cwd: directory, encoding: 'utf8', env, input: stdin })
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '', output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

// The input of the hook for `sessionId`; `session_title` is left out when `sessionTitle` is undefined,
// as Claude Code does for a session without a custom title.
function promptInput(directory, sessionId, sessionTitle) {
  const input = { session_id: sessionId, hook_event_name: 'UserPromptSubmit', cwd: directory, prompt: 'on continue' }
  if (sessionTitle !== undefined) input.session_title = sessionTitle
  return input
}

// The JSON written by a run that answers (code 0, nothing on the error output).
function answer(run, label = '') {
  assert.equal(run.status, 0, `${label} ${run.output}`)
  assert.equal(run.stderr, '', `${label} ${run.stderr}`)
  assert.notEqual(run.stdout.trim(), '', `${label} : sortie vide`)
  return JSON.parse(run.stdout)
}

// The session title a run writes; fails when it writes none.
function writtenTitle(run, label) {
  const output = answer(run, label)
  assert.equal(output.hookSpecificOutput?.hookEventName, 'UserPromptSubmit', label)
  assert.equal(typeof output.hookSpecificOutput?.sessionTitle, 'string', `${label} : aucun sessionTitle`)
  assert.equal(output.hookSpecificOutput.additionalContext, undefined, `${label} : additionalContext inattendu`)
  return output.hookSpecificOutput.sessionTitle
}

// A run that writes nothing at all and exits with code 0.
function assertSilent(run, label) {
  assert.equal(run.status, 0, `${label} : ${run.output}`)
  assert.equal(run.output, '', `${label} : ${run.output}`)
}

// The title `atelier title` prints in `directory` with the option `option`.
function commandTitle(directory, option) {
  const result = atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDirectory(), [OPTION]: option }, 'title')
  assert.equal(result.status, 0, result.output)
  return result.stdout.trim()
}

// The names of the entries of `directory` (none when it does not exist).
function entriesOf(directory) {
  return existsSync(directory) ? readdirSync(directory).sort() : []
}

describe('title hook: first writing', () => {
  it('sans session_title, rend sessionTitle égal au titre de atelier title [FEAT-107 AC-8]', () => {
    const { directory } = atSliceTwo()
    assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's1'))), commandTitle(directory))
    assert.equal(commandTitle(directory), EXPECTED)
  })

  it('avec un session_title vide, rend sessionTitle [FEAT-107 AC-8]', () => {
    const { directory } = atSliceTwo()
    assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's1', ''))), EXPECTED)
  })

  it('rend le titre avec le format de l’option, comme atelier title [FEAT-107 AC-8]', () => {
    const { directory } = atSliceTwo()
    const run = hookTitle(directory, promptInput(directory, 's1'), { option: '{id} {step}' })
    assert.equal(writtenTitle(run), 'FEAT-20 tests')
    assert.equal(commandTitle(directory, '{id} {step}'), 'FEAT-20 tests')
  })

  it('tant qu’atelier n’a rien écrit dans la session, remplace un titre déjà donné [FEAT-107 AC-10]', () => {
    const { directory } = atSliceTwo()
    assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's1', 'Corriger les tests'))), EXPECTED)
  })

  it('un titre écrit dans une session ne compte pas pour une autre session [FEAT-107 AC-10]', () => {
    const { directory } = atSliceTwo()
    writtenTitle(hookTitle(directory, promptInput(directory, 's1')), 's1')
    assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's2', 'Titre donné à la main')), 's2'), EXPECTED)
  })
})

describe('title hook: after atelier wrote a title', () => {
  it('ne rend rien quand le titre courant est le sien et que le titre attendu est inchangé [FEAT-107 AC-9]', () => {
    const { directory } = atSliceTwo()
    const first = writtenTitle(hookTitle(directory, promptInput(directory, 's1')))
    assertSilent(hookTitle(directory, promptInput(directory, 's1', first)), 'titre inchangé')
  })

  it('rend le nouveau titre quand le titre courant est le sien et que le titre attendu a changé [FEAT-107 AC-9]', () => {
    const { directory } = atSliceTwo()
    const first = writtenTitle(hookTitle(directory, promptInput(directory, 's1'), { option: '{id}' }))
    assert.equal(first, 'FEAT-20')
    const run = hookTitle(directory, promptInput(directory, 's1', first), { option: '{id} {step}' })
    assert.equal(writtenTitle(run), 'FEAT-20 tests')
  })

  it('compare les titres après normalisation des espaces [FEAT-107 AC-9]', () => {
    const { directory } = atSliceTwo()
    writtenTitle(hookTitle(directory, promptInput(directory, 's1')))
    const spaced = `  ${EXPECTED.replace(' ', '   ')} `
    assertSilent(hookTitle(directory, promptInput(directory, 's1', spaced)), 'seuls les espaces diffèrent, titre inchangé')
    const run = hookTitle(directory, promptInput(directory, 's1', spaced), { option: '{id} {step}' })
    assert.equal(writtenTitle(run, 'seuls les espaces diffèrent, titre changé'), 'FEAT-20 tests')
  })

  it('ne remplace plus un titre donné à la main (/rename), même quand le titre attendu change [FEAT-107 AC-9]', () => {
    const { directory } = atSliceTwo()
    writtenTitle(hookTitle(directory, promptInput(directory, 's1')))
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Mon titre')), 'renommé à la main')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Mon titre'), { option: '{id} {step}' }), 'renommé, titre attendu changé')
  })

  it('reprend la main quand le titre de la session est de nouveau vide [FEAT-107 AC-9]', () => {
    const { directory } = atSliceTwo()
    writtenTitle(hookTitle(directory, promptInput(directory, 's1')))
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Mon titre')), 'renommé à la main')
    assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's1'))), EXPECTED)
  })
})

describe('title hook: entry point', () => {
  it('sans CLAUDE_CODE_ENTRYPOINT ou avec une autre valeur que remote_projects, rend sessionTitle et jamais d’additionalContext [FEAT-107 AC-12]', () => {
    for (const entrypoint of [undefined, 'cli', 'claude-desktop', 'remote']) {
      const { directory } = atSliceTwo()
      assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's1'), { entrypoint }), String(entrypoint)), EXPECTED)
      assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Mon titre'), { entrypoint }), `${entrypoint} : renommé à la main`)
    }
  })
})

describe('title hook: silent cases', () => {
  it('ne rend rien avec l’option à off [FEAT-107 AC-13]', () => {
    const { directory } = atSliceTwo()
    assertSilent(hookTitle(directory, promptInput(directory, 's1'), { option: 'off' }), 'off')
  })

  it('ne rend rien sans chantier actif ou avec plusieurs chantiers candidats [FEAT-107 AC-13]', () => {
    const none = makeRepository('main')
    git(none, 'switch', '-q', '-c', 'dev')
    writeWorkItem(none, { id: 'FEAT-1', relations: { branch: '' } })
    git(none, 'add', '-A')
    commit(none, 'docs(work-items): specs')
    assertSilent(hookTitle(none, promptInput(none, 's1')), 'sans chantier actif')

    const several = makeRepository('main')
    git(several, 'switch', '-q', '-c', 'dev')
    writeWorkItem(several, { id: 'FEAT-1' })
    writeWorkItem(several, { id: 'FEAT-2' })
    git(several, 'add', '-A')
    commit(several, 'docs(work-items): specs')
    assertSilent(hookTitle(several, promptInput(several, 's1')), 'plusieurs candidats')
  })

  it('ne rend rien avec un pointeur vers un chantier sans spec [FEAT-107 AC-13]', () => {
    const directory = makeRepository('main')
    const folder = workItemDirectoryOf(directory, 'FEAT-11')
    mkdirSync(folder, { recursive: true })
    writeFileSync(join(folder, 'plan.md'), '# Plan\n')
    pointTo(directory, 'FEAT-11')
    assertSilent(hookTitle(directory, promptInput(directory, 's1')), 'pointeur sans spec')
  })

  it('ne rend rien avec un compagnon inutilisable ou dans un dépôt sans atelier [FEAT-107 AC-13]', () => {
    const configDir = configDirectory()
    writeRegistry(configDir, { 'github.com/client/app': join(configDirectory(), 'disparu') })
    const client = clientWithDecoys()
    assertSilent(hookTitle(client, promptInput(client, 's1'), { configDir }), 'compagnon inutilisable')
    const plain = clientWithDecoys()
    assertSilent(hookTitle(plain, promptInput(plain, 's1')), 'dépôt sans atelier')
  })

  it('ne rend rien pour une entrée sans session_id [FEAT-107 AC-13]', () => {
    const { directory } = atSliceTwo()
    const input = promptInput(directory, 's1')
    delete input.session_id
    assertSilent(hookTitle(directory, input), 'sans session_id')
  })
})

describe('title hook: unexpected errors', () => {
  it('une entrée illisible ne bloque pas le prompt : code 0, aucune sortie [FEAT-107 AC-15]', () => {
    const { directory } = atSliceTwo()
    assertSilent(hookTitle(directory, '{ pas du json'), 'entrée illisible')
  })

  it('un pointeur illisible ne bloque pas le prompt : code 0, aucune sortie [FEAT-107 AC-15]', () => {
    const { directory } = atSliceTwo()
    writeFileSync(join(directory, '.atelier', 'pointer.json'), '{ pas du json')
    assertSilent(hookTitle(directory, promptInput(directory, 's1')), 'pointeur illisible')
  })

  it('un état des titres illisible ne bloque pas le prompt : code 0, aucune sortie [FEAT-107 AC-15]', () => {
    const { directory } = atSliceTwo()
    const local = join(directory, '.atelier')
    const before = entriesOf(local)
    writtenTitle(hookTitle(directory, promptInput(directory, 's1')))
    const added = entriesOf(local).filter((name) => !before.includes(name))
    assert.notDeepEqual(added, [], 'aucun état écrit dans .atelier/')
    for (const name of added) writeFileSync(join(local, name), '{ pas du json')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', EXPECTED), { option: '{id}' }), 'état illisible')
  })
})

describe('title hook: local state', () => {
  it('range l’état dans .atelier/ de la racine du code, en compagnon aussi, rien dans le compagnon [FEAT-107 AC-16]', () => {
    const configDir = configDirectory()
    const companion = companionRepository()
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    pointTo(project, 'FEAT-1')
    const projectBefore = entriesOf(join(project, '.atelier'))
    const companionBefore = entriesOf(join(companion, '.atelier'))
    writtenTitle(hookTitle(project, promptInput(project, 's1'), { configDir }))
    assert.notDeepEqual(entriesOf(join(project, '.atelier')), projectBefore, 'rien de nouveau dans .atelier/ du dépôt de code')
    assert.deepEqual(entriesOf(join(companion, '.atelier')), companionBefore, 'écrit dans le compagnon')
    assert.equal(git(companion, 'status', '--porcelain'), '', 'le compagnon a changé')
  })

  it('ne garde que les 50 sessions les plus récentes [FEAT-107 AC-16]', () => {
    const { directory } = atSliceTwo()
    for (let number = 1; number <= 51; number += 1) writtenTitle(hookTitle(directory, promptInput(directory, `s${number}`)), `s${number}`)
    // s2 is still known: a title given by hand stays; s1 was forgotten: atelier writes as in a new session.
    assertSilent(hookTitle(directory, promptInput(directory, 's2', 'Mon titre')), 's2 encore connue')
    assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's1', 'Mon titre')), 's1 oubliée'), EXPECTED)
  })
})

describe('title hook: declaration', () => {
  it('hooks.json déclare une entrée UserPromptSubmit vers la CLI [FEAT-107 AC-17]', () => {
    const hooksFile = JSON.parse(readFileSync(fileURLToPath(new URL('../hooks/hooks.json', import.meta.url)), 'utf8'))
    assert.deepEqual(hooksFile.hooks.UserPromptSubmit, [
      { hooks: [{ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/bin/atelier" hook-title', timeout: 10 }] },
    ])
  })
})

// The fixed sentence a Project session receives as context, with the expected title.
const projectContext = (title) => `Titre attendu de cette conversation selon atelier : ${title}. À appliquer si un outil permet de renommer la conversation et que l'utilisateur ne l'a pas nommée lui-même.`

// The context line a run gives in a Project session; fails when it gives none, or a session title too.
function injectedContext(run, label) {
  const output = answer(run, label)
  assert.equal(output.hookSpecificOutput?.hookEventName, 'UserPromptSubmit', label)
  assert.equal(output.hookSpecificOutput?.sessionTitle, undefined, `${label} : sessionTitle inattendu`)
  assert.equal(typeof output.hookSpecificOutput?.additionalContext, 'string', `${label} : aucun additionalContext`)
  return output.hookSpecificOutput.additionalContext
}

// The warning a run gives; fails when it gives none, or touches the title.
function warning(run, label) {
  const output = answer(run, label)
  assert.equal(output.hookSpecificOutput, undefined, `${label} : le titre est touché`)
  assert.equal(typeof output.systemMessage, 'string', `${label} : aucun systemMessage`)
  return output.systemMessage
}

describe('title hook: Project session', () => {
  const project = { entrypoint: 'remote_projects' }

  it('rend la phrase fixe en additionalContext, puis rien tant que le titre attendu ne change pas [FEAT-107 AC-11]', () => {
    const { directory } = atSliceTwo()
    assert.equal(injectedContext(hookTitle(directory, promptInput(directory, 's1'), project), 'premier prompt'), projectContext(EXPECTED))
    assertSilent(hookTitle(directory, promptInput(directory, 's1'), project), 'même titre attendu')
    const changed = hookTitle(directory, promptInput(directory, 's1'), { ...project, option: '{id} {step}' })
    assert.equal(injectedContext(changed, 'titre attendu changé'), projectContext('FEAT-20 tests'))
    assertSilent(hookTitle(directory, promptInput(directory, 's1'), { ...project, option: '{id} {step}' }), 'nouveau titre déjà donné')
  })

  it('ne tient pas compte du titre courant de la session, et chaque session reçoit le sien [FEAT-107 AC-11]', () => {
    const { directory } = atSliceTwo()
    assert.equal(injectedContext(hookTitle(directory, promptInput(directory, 's1', 'Mon titre'), project), 's1'), projectContext(EXPECTED))
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Autre titre'), project), 's1 renommée, titre attendu inchangé')
    assert.equal(injectedContext(hookTitle(directory, promptInput(directory, 's2'), project), 's2'), projectContext(EXPECTED))
  })
})

describe('title hook: invalid format', () => {
  it('prévient par un systemMessage qui nomme le problème, une fois par épisode d’erreur [FEAT-107 AC-14]', () => {
    const { directory } = atSliceTwo()
    const option = '{id} {etape}'
    assert.match(warning(hookTitle(directory, promptInput(directory, 's1'), { option }), 'premier prompt'), /etape/)
    assertSilent(hookTitle(directory, promptInput(directory, 's1'), { option }), 'second prompt')
    assert.match(warning(hookTitle(directory, promptInput(directory, 's2'), { option }), 'autre session'), /etape/)
  })

  it('prévient aussi une session de Projet, une fois par épisode d’erreur [FEAT-107 AC-14]', () => {
    const { directory } = atSliceTwo()
    const options = { option: '{?[E{epic}] {id}', entrypoint: 'remote_projects' }
    assert.match(warning(hookTitle(directory, promptInput(directory, 's1'), options), 'premier prompt'), /\b1\b/)
    assertSilent(hookTitle(directory, promptInput(directory, 's1'), options), 'second prompt')
  })

  it('après l’avertissement, un format corrigé écrit le titre [FEAT-107 AC-14]', () => {
    const { directory } = atSliceTwo()
    warning(hookTitle(directory, promptInput(directory, 's1'), { option: '{id} {etape}' }), 'format invalide')
    assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's1')), 'format corrigé'), EXPECTED)
  })

  it('un format devenu invalide laisse le titre écrit et garde la protection d’un titre donné à la main [FEAT-107 AC-14]', () => {
    const { directory } = atSliceTwo()
    writtenTitle(hookTitle(directory, promptInput(directory, 's1')), 'premier titre')
    warning(hookTitle(directory, promptInput(directory, 's1', EXPECTED), { option: '{id}}' }), 'format invalide')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', EXPECTED)), 'format corrigé, titre inchangé')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Mon titre'), { option: '{id} {step}' }), 'renommé à la main')
  })
})

describe('title hook: after an unreadable state', () => {
  it('le prompt suivant écrit de nouveau le titre [FEAT-107 AC-15]', () => {
    const { directory } = atSliceTwo()
    const local = join(directory, '.atelier')
    const before = entriesOf(local)
    writtenTitle(hookTitle(directory, promptInput(directory, 's1')))
    const added = entriesOf(local).filter((name) => !before.includes(name))
    for (const name of added) writeFileSync(join(local, name), '{ pas du json')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', EXPECTED)), 'état illisible')
    assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's1', 'Mon titre')), 'prompt suivant'), EXPECTED)
  })
})

describe('title hook: warning after a format that renders an empty title', () => {
  it('un format corrigé qui rend un titre vide efface l’avertissement : une nouvelle erreur prévient de nouveau [FEAT-107 AC-14]', () => {
    const { directory } = atSliceTwo()
    warning(hookTitle(directory, promptInput(directory, 's1'), { option: '{id} {etape}' }), 'format invalide')
    assertSilent(hookTitle(directory, promptInput(directory, 's1'), { option: '{?{epic}}' }), 'format corrigé, titre vide')
    assert.match(warning(hookTitle(directory, promptInput(directory, 's1'), { option: '{id}}' }), 'nouvelle erreur'), /\S/)
  })
})

describe('title hook: lot of a child in the plan of its EPIC', () => {
  it('le titre posé par le hook porte l’EPIC et le lot d’un enfant cité dans le plan de son EPIC [FEAT-107 AC-1]', () => {
    const { directory } = atSliceTwo({ header: { rel_parent: 'EPIC-55' } })
    const plan = [
      '# Plan : EPIC-55 Titre', '', '## Lots',
      '| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |', '|---|---|---|---|---|---|',
      '| 1 | FEAT-200 | lot 1 | FEAT | — | AC-1 |', '| 2 | FEAT-201, FEAT-20 | lot 2 | FEAT | — | AC-2 |', '',
    ].join('\n')
    writeWorkItem(directory, { id: 'EPIC-55', relations: { branch: '' }, files: { 'plan.md': plan } })
    commitSpec(directory)
    assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's1'))), '[E55 L2] FEAT-20 2/3 · Essai FEAT-20')
  })
})

describe('title hook: reserved title auto', () => {
  it('le titre auto rend la main à atelier dès qu’un chantier est actif, puis un nouveau titre donné à la main est protégé [FEAT-122 AC-1, AC-3, AC-4]', () => {
    const { directory } = atSliceTwo()
    writtenTitle(hookTitle(directory, promptInput(directory, 's1')), 'premier titre')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Mon titre')), 'renommé à la main')
    git(directory, 'switch', '-q', '-c', 'sans-chantier')
    assert.equal(commandTitle(directory), '', 'un chantier est actif')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'auto')), 'auto sans chantier actif')
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Mon titre')), 'protection gardée après auto sans chantier')
    assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's1', 'auto')), 'auto, chantier actif'), EXPECTED)
    assertSilent(hookTitle(directory, promptInput(directory, 's1', EXPECTED)), 'titre repris, inchangé')
    assert.equal(writtenTitle(hookTitle(directory, promptInput(directory, 's1', EXPECTED), { option: '{id} {step}' }), 'titre attendu changé'), 'FEAT-20 tests')
    assertSilent(hookTitle(directory, promptInput(directory, 's1', 'Autre titre'), { option: '{id} {step}' }), 'renommé de nouveau à la main')
  })
})
