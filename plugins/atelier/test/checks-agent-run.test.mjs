import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { finishedCommandOf } from '../lib/checks.mjs'

// `finishedCommandOf(input)`: the command of a `PostToolUse` input when it says that a Bash command ran in the
// foreground and ended with success, otherwise null. The responses are those captured from Claude Code 2.1.357
// (decisions.md of FEAT-99): any key outside the ones of a finished command means "not known", hence null.

const finished = { stdout: 'ok\n', stderr: '', interrupted: false, isImage: false, noOutputExpected: false }
const inBackground = { ...finished, stdout: '', backgroundTaskId: 'b1x2y3', backgroundOutputPath: '/tmp/tasks/b1x2y3.output' }

function bashInput(response, toolInput = {}) {
  return { session_id: 's1', hook_event_name: 'PostToolUse', cwd: '/projet', tool_name: 'Bash', tool_input: { command: 'npm test', ...toolInput }, tool_response: response }
}

const without = (object, key) => Object.fromEntries(Object.entries(object).filter(([name]) => name !== key))

describe('command run by the agent: finished with success in the foreground', () => {
  const persisted = { persistedOutputPath: '/tmp/tool-results/t1.txt', persistedOutputSize: 981000 }
  const accepted = [
    ['une commande terminée', bashInput(finished)],
    ['run_in_background à false', bashInput(finished, { run_in_background: false })],
    ['une sortie longue gardée dans un fichier (npm test)', bashInput({ ...finished, ...persisted })],
    ['une sortie longue dont stdout porte la fin (seq 1 8000)', bashInput({ ...finished, ...persisted, stdoutHoldsOutputEnd: true })],
    ['tous les paramètres admis de l’outil', bashInput(finished, { description: 'Run the tests', timeout: 120000, run_in_background: false, dangerouslyDisableSandbox: true })],
  ]
  for (const [label, input] of accepted) {
    it(`rend la commande pour ${label} [FEAT-99 AC-1]`, () => {
      assert.equal(finishedCommandOf(input), 'npm test')
    })
  }

  it('rend la commande telle qu’elle a été lancée, espaces compris [FEAT-99 AC-4]', () => {
    assert.equal(finishedCommandOf(bashInput(finished, { command: ' npm  test\n' })), ' npm  test\n')
  })
})

describe('command run by the agent: not known as finished with success in the foreground', () => {
  const rejected = {
    'lancée ou passée en arrière-plan': [
      ['run_in_background', bashInput(inBackground, { run_in_background: true })],
      ['run_in_background, réponse d’une commande terminée', bashInput(finished, { run_in_background: true })],
      ['délai dépassé, sans run_in_background', bashInput({ ...inBackground, timedOutAfterMs: 2000 })],
      ['passée en arrière-plan sans délai dépassé', bashInput(inBackground)],
    ],
    'en échec, interrompue ou de code non nul interprété': [
      ['échec (PostToolUseFailure)', { ...without(bashInput(finished), 'tool_response'), hook_event_name: 'PostToolUseFailure', error: 'Exit code 1', is_interrupt: false }],
      ['interrompue', bashInput({ ...finished, interrupted: true })],
      ['diff, code 1', bashInput({ ...finished, returnCodeInterpretation: 'Files differ', exitMeaning: 'files_differ' })],
      ['grep, code 1', bashInput({ ...finished, returnCodeInterpretation: 'No matches found', exitMeaning: 'no_match' })],
    ],
    'dont la réponse est absente ou de forme inattendue': [
      ['absente', without(bashInput(finished), 'tool_response')],
      ...[null, 'ok', 42, [], {}].map((response) => [JSON.stringify(response), bashInput(response)]),
      ['clé inconnue', bashInput({ ...finished, nouvelleCle: false })],
      ['interrupted absent', bashInput(without(finished, 'interrupted'))],
      ['interrupted en texte', bashInput({ ...finished, interrupted: 'false' })],
    ],
    'dont l’entrée n’a pas la forme attendue': [
      ...[null, 'npm test', 42, []].map((input) => [JSON.stringify(input), input]),
      ['autre outil', { ...bashInput(finished), tool_name: 'PowerShell' }],
      ['tool_input absent', without(bashInput(finished), 'tool_input')],
      ['commande absente', { ...bashInput(finished), tool_input: {} }],
      ['commande qui n’est pas un texte', bashInput(finished, { command: ['npm test'] })],
      ['run_in_background en texte', bashInput(finished, { run_in_background: 'false' })],
    ],
    // `_host` runs the command on another machine: the local tree is not the one that was checked.
    'dont un paramètre n’est pas connu': [
      ['_host', bashInput(finished, { _host: 'poste' })],
      ['paramètre inventé', bashInput(finished, { nouveauParametre: false })],
    ],
    'dont stdout ou stderr manque ou n’est pas un texte': [
      ['ni stdout ni stderr', bashInput({ interrupted: false })],
      ...['stdout', 'stderr'].flatMap((key) => [
        [`${key} absent`, bashInput(without(finished, key))],
        ...[42, null].map((value) => [`${key} ${value}`, bashInput({ ...finished, [key]: value })]),
      ]),
    ],
  }
  for (const [family, cases] of Object.entries(rejected)) {
    it(`rend null pour une commande ${family} [FEAT-99 AC-4]`, () => {
      for (const [label, input] of cases) assert.equal(finishedCommandOf(input), null, label)
    })
  }
})
