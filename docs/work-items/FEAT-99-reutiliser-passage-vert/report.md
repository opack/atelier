# Bilan : FEAT-99 Réutiliser le passage vert d'un contrôle lancé par l'agent

## 1. Résumé
Quand l'agent lance lui-même, à l'identique, la commande complète d'un contrôle et qu'elle réussit, atelier enregistre ce vert. Une fois tous les contrôles passés sur le même état du code, ni la fin de tour, ni `atelier checks`, ni la clôture ne les relancent.
Dans l'essai réel sur ce dépôt, `npm test` a duré 71 s et la fin de tour qui a suivi 1 s.
Livré en trois tranches, version 0.41.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : un contrôle unique lancé par l'agent vaut vert complet | livré | `checks-hook.test.mjs`, `checks-agent-run.test.mjs` ; essai réel |
| AC-2 : verts partiels cumulés, sans effet tant qu'il en manque un | livré | `checks-partial.test.mjs`, `checks-hook.test.mjs` ; essai réel |
| AC-3 : vert périmé par un changement de fichier ou de commande | livré | `checks-partial.test.mjs` |
| AC-4 : aucun vert dans le doute | livré | `checks-agent-run.test.mjs`, `checks-hook.test.mjs` ; essai réel pour l'interruption et le passage en arrière-plan |
| AC-5 : muet et sans effet sans configuration ou sur une entrée illisible | livré | `checks-hook.test.mjs` |
| AC-6 : `atelier checks`, `close-check` et `set-status done` réutilisent ce vert | livré | `checks-hook.test.mjs` |
| AC-7 : un seul `node`, rien de calculé ni d'écrit pour une autre commande | livré | `checks-hook.test.mjs` ; mesure ci-dessous |
| AC-8 : `CLAUDE.md` et pages du site | livré | vérifié en revue (tranche 3 et chantier) |
| AC-9 : autres clés de `gate.json` conservées, contenu fautif signalé | livré | `checks-partial.test.mjs` |

Surcoût du hook (AC-7), durée totale du processus, médiane de 31 mesures sous Linux ; un `node` vide prend 16 ms :

| Cas | Projet | Compagnon |
|---|---|---|
| Commande qui n'est pas un contrôle | 53 ms | 64 ms |
| Contrôle reconnu | 61 ms | 72 ms |

Aucun écart avec les critères. La spec n'a pas changé sur le fond après signature : les tests de la tranche 1 ont été rouverts une fois pour en ajouter (OD1 à OD3).

## 3. Choix techniques
- ADR 0027 : ce que vaut un vert, dont les quatre conditions du contrôle lancé par l'agent. Aucun nouvel ADR.
- La réponse (`tool_response`) et les paramètres (`tool_input`) de Bash se jugent par liste blanche : une clé inconnue donne « pas de vert », jamais un faux vert.
- Les verts partiels vivent dans une seule clé de `gate.json`, `partialGreen` (un état du code, une liste de commandes), retirée au vert complet.
- Un `gate.json` illisible est signalé, puis réécrit avec le nouveau vert.
- Les fichiers d'état s'écrivent de façon atomique, par une seule fonction (`writeJsonAtomically`).
- Délai du hook : 60 s, à cause du premier `git add --all` d'un gros dépôt.

## 4. Éléments de code principaux
À lire dans cet ordre :
- `plugins/atelier/lib/cli/checks-hook.mjs` : la commande `hook-checks`, de l'entrée du hook à l'enregistrement.
- `plugins/atelier/lib/checks.mjs` : les règles pures. `finishedCommandOf` (commande terminée et réussie), `isCheckCommand`, `readableGateState` (lecture de `gate.json`), `withPassedCommand` (cumul des verts).
- `plugins/atelier/lib/cli/checks.mjs` : `writeGateState`, `runChecksOnce`.
- `plugins/atelier/hooks/hooks.json` : le hook `PostToolUse` sur l'outil Bash.
- Site : section « Contrôle lancé par l'agent » (Configuration) et « L'enregistrement des verts » (Limites).

## 5. Pistes écartées
- Liste noire des signaux d'échec connus : plus durable, mais un signal nouveau donnerait un faux vert valable jusqu'à la clôture.
- Se fier à `run_in_background` seul : une commande passée en arrière-plan après son délai ne porte pas ce champ.
- Admettre la clé `bashEditDiff` (contrôle qui modifie un fichier du dépôt) : elle pourrait signaler le changement d'un autre processus.
- Filtrer les commandes dans `hooks.json` : le filtre y serait statique, alors que la commande vient de chaque projet.
- Test de concurrence sur l'écriture de `gate.json` : il échouerait au hasard.

## 6. Dette assumée
- Une clé ou un paramètre ajouté par Claude Code éteint la reconnaissance sans message : les contrôles sont alors relancés, comme avant.
- Un contrôle qui modifie un fichier du dépôt n'est parfois pas reconnu (RD1).
- Un contrôle écrit `cd .. && X`, lancé depuis un sous-dossier direct, est accepté alors qu'atelier le lancerait ailleurs : faux vert possible, sur une configuration déjà anormale. Documenté dans la page Limites.
- Un échec d'écriture de `gate.json` en fin de tour lève le blocage sans dire quel contrôle était rouge (OD4). Jamais observé ; à rouvrir s'il l'est.
- L'écriture atomique n'est couverte par aucun test.
- Une commande lancée sur une autre machine (`_host`) est refusée par la liste blanche et testée en simulation seulement.
- Quelques utilitaires de test sont recopiés entre `checks-hook.test.mjs` et `checks-partial.test.mjs`.

## 7. Suites
- F1 : lire strictement toutes les clés de `gate.json` dans ses trois lecteurs (hook, fin de tour, `atelier checks`), comme le demande l'ADR 0037 ; le test qui fige la conservation d'une clé inconnue (`autre`) est à revoir (RB1).
- F2 : essayer sous Windows, en session réelle, la reconnaissance d'un contrôle lancé par l'agent et l'écriture de `gate.json` ; à la clôture, aucun test n'y a encore tourné (la CI ne se lance qu'à la PR).

## 8. Verdict de revue
Revues : tranche 1 (1 revue), tranche 2 (2), tranche 3 (2), chantier (2). Revue du chantier validée par l'utilisateur et enregistrée au commit cafe34d.

| Point | Traitement |
|---|---|
| RB1 | reporté : suite F1 |
| RD1 | corrigé (e8e3b95) : limite confirmée et documentée |
| RD2 | corrigé (60118d3) |
| RD3 | corrigé (8de0dfe) |
| RD4 | corrigé (8de0dfe) |
| RD5 | corrigé (8de0dfe) |
| RD6 | corrigé (61aebf0) |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-23
