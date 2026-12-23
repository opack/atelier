# Plan : FEAT-99 Réutiliser le passage vert d'un contrôle lancé par l'agent

## Approche
Un hook `PostToolUse` (matcher `Bash`, délai de 60 s) lance `atelier hook-checks`. Il est synchrone : avec `async`, la fin de tour pourrait passer avant l'enregistrement. La logique pure va dans `lib/checks.mjs`, les entrées et sorties dans `lib/cli/checks-hook.mjs` (nouveau, sur le modèle de `title-hook.mjs`).

Ordre du hook, du moins cher au plus cher, arrêt au premier « non » :
1. Forme de l'entrée et succès (pur) : `tool_name` vaut `Bash`, `command` est un texte, `run_in_background` absent ou `false`, `tool_input` ne porte que des paramètres connus (liste blanche, OD1 : `command`, `description`, `timeout`, `run_in_background`, `dangerouslyDisableSandbox`), `tool_response` ne porte que des clés connues d'une commande terminée (liste blanche : `stdout` et `stderr`, exigés en texte (OD3), `interrupted` à `false`, `isImage`, `noOutputExpected`, `persistedOutputPath`, `persistedOutputSize`, `stdoutHoldsOutputEnd`).
2. Racine : `comparablePath(cwd)` égal à `comparablePath(findProjectRoot())` ; un `null` d'un côté ou de l'autre vaut refus (deux `null` sont égaux).
3. Configuration : `loadConfig`, puis égalité stricte avec un `check.command`, sans `trim`.
4. État du code : `currentTreeId` ; `null` : rien n'est enregistré.
5. État partagé : `gate.json` lu juste avant l'écriture, donc après le calcul de l'arbre.

Toute exception finit en code 0, sans affichage ; seul le message de l'AC-9 sort, en `{"systemMessage": …}` comme dans `hookGate`.

Clé nouvelle de `gate.json` : `partialGreen: { tree, commands: [...] }`. L'état est vert complet quand chaque `check.command` figure dans `commands` pour cet arbre ; `withGreen(…, 'full')` s'applique alors et la clé est retirée. `decideStop` et `runChecksOnce` recopient déjà les clés qu'ils ne connaissent pas : leur logique ne change pas.

## Fichiers et couches touchés
- `plugins/atelier/lib/checks.mjs` : reconnaissance d'une commande terminée, lecture stricte de `partialGreen`, cumul des verts (pur).
- `plugins/atelier/lib/cli/checks-hook.mjs` (nouveau) et `lib/cli.mjs` : commande `hook-checks`.
- `plugins/atelier/lib/cli/checks.mjs` : export de `currentTreeId` ; écriture atomique de `gate.json` (fichier temporaire puis renommage, comme `writeSessions`), pour le hook, `runChecksOnce` et la fin de tour.
- `plugins/atelier/lib/cli/stop-hook.mjs` : écrit `gate.json` par la même fonction (ajouté en tranche 2).
- `plugins/atelier/lib/cli/common.mjs` et `lib/cli/title-hook.mjs` : écriture atomique partagée, `writeJsonAtomically` (RD2, tranche 2).
- `plugins/atelier/hooks/hooks.json` : entrée `PostToolUse` et `description`.
- Tests nouveaux : `test/checks-agent-run.test.mjs` (pur), `test/checks-hook.test.mjs` (binaire, par `hookIn`), `test/checks-partial.test.mjs` ; adaptés : `test/band-mod.test.mjs` (bloc `hooks`), `test/helpers-cli.mjs` (`stdinCommands`) ; `makeProbe` passe de `checks-reduced.test.mjs` aux utilitaires partagés, à l'identique.
- `CLAUDE.md` : section Commandes, liste des commandes à entrée standard.
- Site : `reference/configuration.md` (étape 5 de la fin de tour, ligne `gate.json`, courte section sur le nouveau hook), `reference/commandes.md`, `reference/limites.md` (puce « Les contrôles » comprise), `guide/commande-reduite.md` (Conséquences).
- `plugins/atelier/.claude-plugin/plugin.json` : version mineure.

## Tranches
1. Hook et contrôle unique : commande `hook-checks`, branchement dans `hooks.json`, quatre conditions, vert complet quand la commande lancée couvre tous les contrôles configurés (avec plusieurs contrôles, rien n'est encore enregistré), liste des commandes à entrée standard de `CLAUDE.md` — AC couverts : AC-1, AC-4, AC-5, AC-6, AC-7 — TDD : oui
2. Verts partiels : clé `partialGreen`, cumul dans n'importe quel ordre, péremption par l'état ou par la commande, message sur une clé mal formée ou un `gate.json` illisible, écriture atomique — AC couverts : AC-2, AC-3, AC-9 — TDD : oui
3. Documentation, mesure, version : section Commandes de `CLAUDE.md`, site, essai réel par `claude --plugin-dir ./plugins/atelier`, mesure du surcoût (projet et compagnon), puis `npm run version:minor` en dernier — AC couverts : AC-7, AC-8 — TDD : non

Consignes pour les tests :
- Tranche 1 : pour « un contrôle lancé sur deux », vérifier `lastGreen` et `lastAnyGreen`, pas que `gate.json` est intact, sinon la tranche 2 casse un test figé.
- AC-4 : reprendre comme données les entrées réelles de `decisions.md`, dont celle de `npm test` (sortie longue), qui doit être reconnue.
- AC-7 : compter les `git` par `GIT_TRACE` vers un fichier ; attendu : zéro dans un projet qui porte sa configuration.

## Risques et points d'attention
- Faux vert complet, valable jusqu'à la clôture : liste blanche, tests sur entrées réelles.
- Fonction éteinte sans bruit si Claude Code ajoute une clé à `tool_response` : prix accepté de la liste blanche ; l'essai réel de la tranche 3 vérifie que `npm test` est reconnu, et capture un contrôle qui modifie un fichier suivi (RD1 : clé `bashEditDiff`).
- Deux contrôles en parallèle : une lecture de `gate.json` à moitié écrit effacerait les autres clés ; parade, l'écriture atomique. Un `gate-index` verrouillé fait seulement perdre un vert.
- Contrôle dont la commande contient un `cd` (`cd app && npm test`) : `cwd` est lu après la commande, il n'est donc jamais reconnu ; sans danger, à documenter dans la page Limites.
- Windows non capturé : si `cwd` y arrive en forme Git Bash (`/c/…`), rien n'est reconnu ; à essayer en tranche 3, comme l'interruption et le passage en arrière-plan par un geste de l'utilisateur.
- ADR 0008 : dans ce dépôt, le gain n'apparaît qu'après fusion et montée de version.
- À partir de la tranche 2, `freeze-tests` refuse toute ligne de test retirée depuis `slice_base` : le branchement et les tests existants à adapter sont donc en tranche 1.
- Zones à relire ligne à ligne : jugement de `tool_response`, comparaison des racines (cas `null`), égalité des commandes, condition « tous les contrôles verts sur le même arbre ».
