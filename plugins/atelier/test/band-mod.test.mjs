import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadModule, newSession, settle } from './helpers-mod.mjs'

const pluginRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
const readPluginFile = (relativePath) => readFileSync(join(pluginRoot, relativePath), 'utf8')

// Lines of the band, as `atelier status --band` prints them.
const LINES = [
  [{ text: 'atelier', tone: 'strong' }, { text: 'FEAT-35 Lister', tone: 'strong' }, { text: 'tranche 2/5', tone: 'normal' }, { text: 'débrayage', tone: 'warning' }, { text: 'feat/FEAT-35-lister', tone: 'normal' }],
  [{ text: 'Écrire les tests : /atelier:write-tests', tone: 'dim' }],
]
const OTHER_LINES = [[{ text: 'atelier', tone: 'strong' }, { text: 'aucun chantier actif', tone: 'normal' }, { text: 'main', tone: 'normal' }], [{ text: 'Ouvrir un chantier : /atelier:new', tone: 'dim' }]]
// The band state as `atelier status --band` prints it: lines and footer.
const BAND = { lines: LINES, footer: '\n\n---\n\n**atelier** · **FEAT-35 Lister**  \n*Écrire les tests*' }
const OTHER_BAND = { lines: OTHER_LINES, footer: '\n\n---\n\n**atelier** · aucun chantier actif  \n*Ouvrir un chantier*' }
const ok = (band) => ({ exitCode: 0, stdout: `${JSON.stringify(band)}\n`, stderr: '' })

// The text of a node and its descendants.
const textOf = (node) => (typeof node === 'string' || typeof node === 'number' ? String(node) : (node.children ?? []).map(textOf).join(''))
// The Text nodes holding exactly `text`.
const textNodes = (node, text) => {
  if (typeof node !== 'object' || node === null) return []
  const own = node.type === 'Text' && textOf(node) === text ? [node] : []
  return [...own, ...(node.children ?? []).flatMap((child) => textNodes(child, text))]
}

describe('status band mod: declaration', () => {
  it('hooks.json déclare le module sous modules et garde les hooks à l’identique ; plugin.json nomme le contrat [FEAT-44 AC-8]', () => {
    const hooksFile = JSON.parse(readPluginFile('hooks/hooks.json'))
    assert.deepEqual(hooksFile.modules, ['./band.mjs'])
    assert.deepEqual(hooksFile.hooks, {
      PreToolUse: [{ matcher: 'Edit|Write|MultiEdit|NotebookEdit', hooks: [{ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/bin/atelier" hook-guard', timeout: 10 }] }],
      PostToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/bin/atelier" hook-checks', timeout: 60 }] }],
      Stop: [{ hooks: [{ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/bin/atelier" hook-gate', timeout: 600 }] }],
      SessionStart: [{ hooks: [{ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/bin/atelier" hook-session-start', timeout: 10 }] }],
      UserPromptSubmit: [{ hooks: [{ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/bin/atelier" hook-title', timeout: 10 }] }],
    })
    const manifest = JSON.parse(readPluginFile('.claude-plugin/plugin.json'))
    assert.equal(manifest.types, './types/index.d.ts')
    assert.match(readPluginFile('types/index.d.ts'), /interface PluginState\s*\{[\s\S]*\batelier\s*:\s*\{[\s\S]*\bband\s*:/)
  })
})

describe('status band mod: refresh', () => {
  it('lance atelier status --band depuis la racine du projet à session.start, classic.SessionStart, turn.complete et après les outils qui changent l’état [FEAT-44 AC-9]', async () => {
    const engine = await newSession({ root: '/projet', cwd: '/projet/worktree-agent', pluginRoot: '/plugin' })
    await engine.emit('session.start')
    await engine.emit('classic.SessionStart', { hook_event_name: 'SessionStart', source: 'clear' })
    await engine.emit('turn.complete')
    for (const tool of ['Bash', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit']) {
      await engine.afterTool(tool)
    }
    await settle()
    assert.equal(engine.runs.length, 8)
    for (const run of engine.runs) {
      assert.deepEqual(run.argv, ['node', '/plugin/bin/atelier', 'status', '--band'])
      assert.equal(run.init.cwd, '/projet')
    }
  })

  it('ne lance rien après un autre outil [FEAT-44 AC-9]', async () => {
    const engine = await newSession()
    for (const tool of ['Read', 'Grep', 'Glob', 'WebFetch', 'Agent']) {
      await engine.afterTool(tool)
    }
    await settle()
    assert.equal(engine.runs.length, 0)
  })

  it('lance aussi après l’échec d’un outil qui change l’état, et rien après l’échec d’un autre outil [FEAT-44 AC-9]', async () => {
    const engine = await newSession({ root: '/projet', cwd: '/projet', pluginRoot: '/plugin' })
    const failure = (tool) => engine.emit('classic.PostToolUseFailure', { hook_event_name: 'PostToolUseFailure', tool_name: tool, error: 'exit 1', cwd: '/projet' })
    for (const tool of ['Bash', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'Read', 'Grep']) {
      await failure(tool)
    }
    await settle()
    assert.equal(engine.runs.length, 5)
    assert.equal(await failure('Bash').then(() => 'returned'), 'returned')
  })

  it('lance aussi après l’outil PowerShell, réussi ou en échec, et passe CLAUDE_PROJECT_DIR valant la racine du projet [FEAT-44 AC-9]', async () => {
    const engine = await newSession({ root: '/projet', cwd: '/projet/sous-dossier', pluginRoot: '/plugin' })
    await engine.afterTool('PowerShell')
    await engine.emit('classic.PostToolUseFailure', { hook_event_name: 'PostToolUseFailure', tool_name: 'PowerShell', error: 'exit 1', cwd: '/projet/sous-dossier' })
    await engine.emit('session.start')
    await settle()
    assert.equal(engine.runs.length, 3)
    for (const run of engine.runs) {
      assert.equal(run.init.cwd, '/projet')
      assert.equal(run.init.env?.CLAUDE_PROJECT_DIR, '/projet')
    }
  })

  it('n’enveloppe aucun appel d’outil : aucun hook sur tool.call, tool.check, tool.judge ni tool.run, ni sur classic.PreToolUse [FEAT-44 AC-9]', async () => {
    const { hooks } = await loadModule()
    const holding = hooks.filter((entry) => /^tool\./.test(entry.event) || entry.event === 'classic.PreToolUse')
    assert.deepEqual(holding.map((entry) => entry.event), [])
  })

  it('lance après que l’événement a suivi son cours, et rend son résultat sans attendre la commande [FEAT-44 AC-9]', async () => {
    const engine = await newSession()
    let finish
    const done = new Promise((resolve) => { finish = resolve })
    const pending = engine.emit('classic.PostToolUse', { tool_name: 'Bash' }, () => done)
    await settle()
    assert.equal(engine.runs.length, 0, 'rien n’est lancé avant que l’événement ait suivi son cours')
    finish('suite')
    assert.equal(await pending, 'suite')
    await settle()
    assert.equal(engine.runs.length, 1)
    assert.equal(engine.stored(), undefined, 'la commande n’a pas encore répondu')
    engine.runs[0].resolve(ok(BAND))
    await settle()
    assert.deepEqual(engine.stored(), BAND)
  })

  it('rend le résultat de session.start, classic.SessionStart et turn.complete sans attendre la commande [FEAT-44 AC-9]', async () => {
    const engine = await newSession()
    assert.equal(await engine.emit('session.start', {}, async () => 'start'), 'start')
    assert.equal(await engine.emit('classic.SessionStart', { source: 'startup' }, async () => 'classic'), 'classic')
    assert.equal(await engine.emit('turn.complete', {}, async () => 'complete'), 'complete')
    await settle()
    assert.equal(engine.runs.length, 3)
  })
})

describe('status band mod: results', () => {
  it('ne garde que le résultat du dernier lancement [FEAT-44 AC-10]', async () => {
    const engine = await newSession()
    await engine.afterTool('Bash')
    await engine.afterTool('Edit')
    await settle()
    const [first, second] = engine.runs
    second.resolve(ok(OTHER_BAND))
    await settle()
    first.resolve(ok(BAND))
    await settle()
    assert.deepEqual(engine.stored(), OTHER_BAND)
  })

  it('ne mêle pas les lancements de deux sessions servies par le même module [FEAT-44 AC-10]', async () => {
    const module = await loadModule()
    const first = module.session({ root: '/projet-a' })
    const second = module.session({ root: '/projet-b' })
    await first.emit('turn.complete')
    await second.emit('turn.complete')
    await settle()
    second.runs[0].resolve(ok(OTHER_BAND))
    first.runs[0].resolve(ok(BAND))
    await settle()
    assert.deepEqual(first.stored(), BAND)
    assert.deepEqual(second.stored(), OTHER_BAND)
  })

  it('garde le dernier état valide après un échec, une sortie illisible ou un délai dépassé [FEAT-44 AC-10]', async () => {
    const engine = await newSession()
    await engine.emit('session.start')
    await settle()
    engine.runs[0].resolve(ok(BAND))
    await settle()
    const failures = [
      (run) => run.resolve({ exitCode: 1, stdout: '', stderr: 'boom' }),
      (run) => run.resolve({ exitCode: 0, stdout: 'pas du JSON', stderr: '' }),
      (run) => run.resolve({ exitCode: 0, stdout: '{"installed":true}', stderr: '' }),
      (run) => run.resolve({ exitCode: 0, stdout: `${JSON.stringify(LINES)}\n`, stderr: '' }),
      (run) => run.resolve(ok({ lines: LINES, footer: null })),
      (run) => run.reject(new Error('timed out')),
    ]
    for (const fail of failures) {
      await engine.emit('turn.complete')
      await settle()
      fail(engine.runs.at(-1))
      await settle()
      assert.deepEqual(engine.stored(), BAND)
    }
  })

  it('borne chaque lancement à 5 secondes au plus [FEAT-44 AC-10]', async () => {
    const engine = await newSession()
    await engine.emit('session.start')
    await settle()
    const { timeoutMs } = engine.runs[0].init
    assert.ok(typeof timeoutMs === 'number' && timeoutMs > 0 && timeoutMs <= 5000, String(timeoutMs))
  })
})

describe('status band mod: drawing', () => {
  it('dessine chaque ligne, segments joints par « · », chaque ton traduit en style [FEAT-44 AC-11]', async () => {
    const engine = await newSession()
    await engine.emit('session.start')
    await settle()
    engine.runs[0].resolve(ok(BAND))
    await settle()
    const tree = await engine.render()
    assert.notEqual(tree, 'beneath')
    const drawn = textOf(tree)
    for (const line of LINES) {
      assert.ok(drawn.includes(line.map((segment) => segment.text).join(' · ')), drawn)
    }
    const styleOf = (text) => {
      const [node] = textNodes(tree, text)
      assert.ok(node, `aucun Text pour « ${text} »`)
      return node.props
    }
    assert.equal(styleOf('FEAT-35 Lister').bold, true)
    assert.ok(!styleOf('tranche 2/5').bold && !styleOf('tranche 2/5').dimColor && !styleOf('tranche 2/5').color)
    assert.equal(styleOf('Écrire les tests : /atelier:write-tests').dimColor, true)
    const warning = styleOf('débrayage')
    assert.ok(warning.color && !warning.dimColor, JSON.stringify(warning))
  })

  it('ne dessine rien sans état valide, pour une sortie vide ou pendant une enquête [FEAT-44 AC-11]', async () => {
    const empty = await newSession()
    assert.equal(await empty.render(), 'beneath')
    const failed = await newSession()
    await failed.emit('session.start')
    await settle()
    failed.runs[0].resolve({ exitCode: 1, stdout: '', stderr: 'boom' })
    await settle()
    assert.equal(await failed.render(), 'beneath')
    const noAtelier = await newSession()
    await noAtelier.emit('session.start')
    await settle()
    noAtelier.runs[0].resolve(ok({ lines: [], footer: '' }))
    await settle()
    assert.equal(await noAtelier.render(), 'beneath')
    const survey = await newSession()
    await survey.emit('session.start')
    await settle()
    survey.runs[0].resolve(ok(BAND))
    await settle()
    assert.equal(await survey.render({ hasSurvey: true }), 'beneath')
  })

  it('dessine de nouveau après /clear, qui ne relance que classic.SessionStart [FEAT-44 AC-12]', async () => {
    const engine = await newSession()
    await engine.emit('classic.SessionStart', { hook_event_name: 'SessionStart', source: 'clear' })
    await settle()
    engine.runs[0].resolve(ok(BAND))
    await settle()
    const tree = await engine.render()
    assert.notEqual(tree, 'beneath')
    assert.ok(textOf(tree).includes('FEAT-35 Lister'))
  })

  it('dessine dès le résultat de session.start, sans attendre la fin d’un tour [FEAT-44 AC-12]', async () => {
    const engine = await newSession()
    await engine.emit('session.start')
    await settle()
    engine.runs[0].resolve(ok(BAND))
    await settle()
    const tree = await engine.render()
    assert.notEqual(tree, 'beneath')
    assert.ok(textOf(tree).includes('FEAT-35 Lister'))
  })
})

describe('status band mod: source', () => {
  it('ne contient aucun texte destiné à l’utilisateur ni terme de document de chantier [FEAT-44 AC-13]', () => {
    const source = readPluginFile('hooks/band.mjs')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
    const literals = [...source.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)].map((match) => match[1] ?? match[2] ?? match[3])
    assert.ok(literals.length > 0)
    for (const literal of literals) {
      const allowed = literal === ' · ' || /^[A-Za-z0-9_.\-/${}]*$/.test(literal)
      assert.ok(allowed, `texte interdit dans le mod : ${JSON.stringify(literal)}`)
    }
    assert.doesNotMatch(source.replace(/·/g, ''), /[^\x00-\x7F]/, 'aucun caractère accentué ni typographique hors du séparateur')
  })
})
