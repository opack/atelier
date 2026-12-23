# Décisions : FEAT-99 Réutiliser le passage vert d'un contrôle lancé par l'agent

## 2026-12-23 (Claude) : les cas de l'AC-4 capturés se distinguent dans l'entrée du hook
- Contexte : la spec (§3, SB2, SD10) demande de capturer de vraies entrées avant de valider le plan. Captures faites avec Claude Code 2.1.357 sous Linux, par `claude -p` et un hook `PostToolUse` / `PostToolUseFailure` (matcher `Bash`) qui recopie son entrée standard. Windows, interruption et passage en arrière-plan par un geste de l'utilisateur : non capturés, à essayer à la main avant la clôture.

| Commande | Événement | `cwd` | `tool_response` (`stdout` et `stderr` omis) |
|---|---|---|---|
| `echo done-ok`, terminée | `PostToolUse` | racine | `{ interrupted: false, isImage: false, noOutputExpected: false }` |
| `echo bg`, `run_in_background: true` | `PostToolUse` | racine | idem, plus `backgroundTaskId`, `backgroundOutputPath` |
| `sleep 8 && echo late`, `timeout: 2000` | `PostToolUse` à 2 s, commande encore en cours | racine | idem, plus `backgroundTaskId`, `backgroundOutputPath`, `timedOutAfterMs: 2000` ; `tool_input.run_in_background` absent |
| `diff a.txt b.txt`, code 1 | `PostToolUse` | racine | idem, plus `returnCodeInterpretation: "Files differ"`, `exitMeaning: "files_differ"` |
| `grep zzz a.txt`, code 1 | `PostToolUse` | racine | idem, plus `returnCodeInterpretation: "No matches found"`, `exitMeaning: "no_match"` |
| `false`, code 1 | `PostToolUseFailure` | racine | absent ; `error: "Exit code 1"`, `is_interrupt: false` |
| `echo in-sub`, après `cd sub` dans l'appel précédent | `PostToolUse` | sous-dossier | comme une commande terminée |
| `npm test` de ce dépôt (66 s, sortie de 981 ko) | `PostToolUse` | racine | terminée, plus `persistedOutputPath`, `persistedOutputSize` |
| `seq 1 8000` (sortie de 39 ko) | `PostToolUse` | racine | terminée, plus `persistedOutputPath`, `persistedOutputSize`, `stdoutHoldsOutputEnd: true` |
| `cd sub && true`, lancée depuis la racine | `PostToolUse` | sous-dossier | comme une commande terminée |
| `(cd sub && true)`, lancée depuis la racine | `PostToolUse` | racine | comme une commande terminée |
| `echo in-worktree`, sous-agent en worktree | `PostToolUse` | worktree du sous-agent | comme une commande terminée |
| `echo in-subagent`, sous-agent sans worktree | `PostToolUse` | racine | comme une commande terminée |

- Écarté : se fier à `tool_input.run_in_background` seul, parce qu'une commande passée en arrière-plan après son délai déclenche `PostToolUse` sans ce champ, avant d'être terminée.
- Conséquence : `CLAUDE_PROJECT_DIR` reste la racine quand `cwd` suit le shell, donc la comparaison des deux distingue un lancement en sous-dossier. `backgroundTaskId`, `interrupted`, `returnCodeInterpretation` et `exitMeaning` suffisent à écarter les autres cas capturés. Une sortie longue ajoute des clés à une commande pourtant réussie. `cwd` est celui d'après la commande : un contrôle configuré sous la forme `cd app && npm test` n'est jamais reconnu, sans danger.
