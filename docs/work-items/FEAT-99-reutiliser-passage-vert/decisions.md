# Décisions : FEAT-99 Réutiliser le passage vert d'un contrôle lancé par l'agent

## 2026-12-23 : les cas de l'AC-4 capturés se distinguent dans l'entrée du hook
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

## 2026-12-23 : `tool_response` se juge par liste blanche
- Contexte : Claude Code ne documente pas ces clés ; une sortie longue en ajoute à une commande réussie.
- Écarté : une liste noire des signaux connus, plus durable, parce qu'un signal nouveau donnerait un faux vert valable jusqu'à la clôture.
- Conséquence : une clé ajoutée par Claude Code éteint la reconnaissance, sans message.

## 2026-12-23 : un `gate.json` illisible est réécrit avec le nouveau vert
- Contexte : l'AC-9 demande un message, sans dire si le vert de la commande en cours est enregistré.
- Écarté : ne rien écrire, parce que le message reviendrait à chaque contrôle lancé et que la fin de tour échoue tant que le fichier est illisible.
- Conséquence : le hook repart d'un état vide, comme `atelier checks` ; aucun vert n'est tiré du contenu fautif.

## 2026-12-23 : le délai du hook est de 60 s
- Contexte : les autres hooks courts ont 10 s ; celui-ci calcule l'état du code.
- Écarté : 10 s, parce que le premier `git add --all` d'un gros dépôt peut les dépasser et qu'un arrêt brutal peut laisser un `gate-index.lock`.
- Conséquence : valeur figée par `band-mod.test.mjs`.

## 2026-12-23 : l'AC-7 compte les `node`, pas les `git` qui résolvent la configuration
- Contexte : en compagnon ou dans un dépôt sans atelier, trouver la configuration lance un ou plusieurs `git`.
- Écarté : un amendement de la spec, parce que l'AC-7 porte sur le nombre de `node`, le calcul de l'état du code et l'écriture, que ces `git` ne touchent pas.
- Conséquence : la tranche 3 mesure le surcoût dans les deux modes.

## 2026-12-23 : le branchement du hook est dans la tranche 1
- Contexte : découpage en trois tranches.
- Écarté : une première tranche purement logique, parce que modifier ensuite `stdinCommands` ou le bloc de `band-mod.test.mjs` obligerait à rouvrir des tests figés.
- Conséquence : après la tranche 1, le hook agit déjà pour un projet à contrôle unique.

## 2026-12-23 : les tests lancent le hook depuis le dossier annoncé, et l'AC-2 a un premier test en tranche 1
- Contexte : relecture des tests de la tranche 1. Le hook simulé partait toujours de la racine, donc un code qui comparerait `cwd` au dossier du processus, et non à la racine du projet, serait passé. Le test « un contrôle lancé sur deux » vérifie l'AC-2, couvert en tranche 2.
- Écarté : un test séparé pour le seul sous-dossier, parce qu'il ne couvre pas le worktree ; l'étiquette `AC-1`, parce qu'elle serait inexacte.
- Conséquence : la tranche 2 complète l'AC-2 sans toucher à ce test.

## 2026-12-23 : choix d'implémentation de la tranche 1
- Contexte : points que le plan ne fixait pas, rendus par `implementer`.
- `cwd` doit être un chemin absolu, sinon rien n'est enregistré. Écarté : le passer tel quel à `comparablePath`, qui résout un texte vide ou relatif depuis le dossier du hook et pourrait le prendre pour la racine.
- Plusieurs contrôles de même commande sont couverts par un seul lancement. Écarté : exiger un seul contrôle configuré, parce que chaque contrôle a bien réussi avec sa commande complète.
- Le hook et `runChecksOnce` écrivent le vert complet par la même fonction (`recordFullGreen`) ; jusqu'à la tranche 2, un `gate.json` illisible est réécrit sans message. Écarté : une écriture propre au hook, qui la dupliquerait.
- `hook_event_name` n'est pas vérifié. Écarté : un contrôle de plus, parce qu'un échec n'a pas de `tool_response` et se trouve déjà refusé.

## 2026-12-23 : OD1, `tool_input` se juge aussi par liste blanche
- Contexte : en session cloud avec une machine attachée, l'outil Bash accepte `_host`, qui lance la commande sur cette machine ; le hook validerait l'arbre local, qui n'a pas été testé. Entrée de hook non capturée pour un tel appel.
- Écarté : refuser seulement `_host`, parce qu'un paramètre futur du même genre passerait ; documenter la limite, parce que le faux vert resterait possible.
- Conséquence : seuls `command`, `description`, `timeout`, `run_in_background` et `dangerouslyDisableSandbox` sont admis ; un paramètre ajouté par Claude Code éteint la reconnaissance, sans message. Capturer un appel avec `_host` à l'essai réel de la tranche 3 si une machine est attachée.

## 2026-12-23 : OD2 et OD3 corrigés
- Contexte : corrections directes de l'overfit-checker. OD2 : aucun test du hook en mode compagnon. OD3 : une réponse sans `stdout` ni `stderr` en texte était jugée terminée, alors que toutes les réponses capturées (hors échec) portent les deux.
- Écarté : ne rien faire, parce que le coût est très faible face à une régression ou un faux vert silencieux.
- Conséquence : un test en compagnon ; `stdout` et `stderr` exigés en texte.

## 2026-12-23 : le test en compagnon prouve que le vert vaut pour l'état du dépôt client
- Contexte : relecture des tests rouverts. Un hook qui calculerait l'état du compagnon serait passé.
- Écarté : figer le test tel quel, parce que cette régression rendrait la fonction inutile en compagnon, sans bruit.
- Conséquence : le test relance `atelier checks` après le vert et vérifie qu'aucun contrôle ne repart.

## 2026-12-23 : RD1, les clés de réponse vues en session réelle se vérifient en tranche 3
- Contexte : la transcription d'une session réelle montre `bashEditDiff`, `gitOperation` et `hiddenRunFailure`, absentes des captures. Un contrôle qui modifie un fichier du dépôt porterait `bashEditDiff` et ne serait jamais reconnu. Non prouvé pour l'entrée du hook.
- Écarté : admettre `bashEditDiff` dès maintenant, parce que la clé n'a jamais été vue dans un hook et pourrait signaler un changement fait par un autre processus ; ne rien faire, parce que la limite resterait non écrite.
- Conséquence : aucun code en tranche 1 ; l'essai réel de la tranche 3 capture ce cas, et la page Limites le dit s'il est confirmé.

## 2026-12-23 : un `gate.json` qui n'est pas un objet est illisible
- Contexte : `null` et `[]` sont du JSON valide ; la spec (AC-9) dit seulement « illisible ».
- Écarté : laisser le cas indéfini, parce qu'un contenu fautif passerait sans message (ADR 0037).
- Conséquence : message qui nomme le fichier, puis réécriture avec le nouveau vert, comme pour un JSON invalide.

## 2026-12-23 : l'écriture atomique de `gate.json` se vérifie en revue, sans test
- Contexte : aucun comportement observable ne s'y prête sans figer l'implémentation.
- Écarté : un test de concurrence, parce qu'il échouerait au hasard, surtout sous Windows.
- Conséquence : à demander au relecteur de la tranche 2, avec l'échec de lecture du disque (dossier à la place du fichier, droits) ; une régression future ne serait pas vue par les tests.

## 2026-12-23 : la fin de tour écrit aussi `gate.json` de façon atomique
- Contexte : le plan limitait l'écriture atomique au hook et à `runChecksOnce`. Un contrôle lancé par un sous-agent pendant la fin de tour pouvait lire un fichier à moitié écrit et perdre les autres clés.
- Écarté : s'en tenir au plan ; un paramètre pour avaler ou non l'erreur d'écriture, moins lisible.
- Conséquence : `writeGateState` lève une erreur et chaque appelant décide ; la fin de tour garde son message « contrôle de fin de tour impossible ». Plan mis à jour.

## 2026-12-23 : choix d'implémentation de la tranche 2
- Un champ en plus de `tree` et `commands` rend `partialGreen` mal formée. Écarté : le tolérer, à cause de la lecture stricte (ADR 0037).
- Une commande qui n'est plus configurée reste dans la liste. Écarté : la filtrer, sans effet, seule compte la présence de chaque commande configurée.
- Un contrôle relancé seul sur un état déjà vert complet recrée `partialGreen`, sans effet sur les verts. Écarté : un cas particulier.
- État du code impossible à calculer : `gate.json` n'est pas lu, donc aucun message (AC-5).
- Un échec de lecture sur le disque vaut un fichier illisible : message, puis tentative de réécriture, abandonnée sans autre message si elle échoue.

## 2026-12-23 : OD4, un échec d'écriture de `gate.json` lève le blocage de fin de tour (limite acceptée)
- Contexte : la fin de tour écrit `gate.json` avant de bloquer. Si l'écriture échoue, elle sort en code 0 avec « contrôle de fin de tour impossible », sans dire ce qui était rouge. L'ordre existait déjà ; le renommage ajoute une façon d'échouer, surtout sous Windows quand un autre processus tient le fichier ouvert (raisonné, essayé seulement par un échec forcé sous Linux).
- Écarté : afficher le motif, réessayer le renommage, parce que le cas n'a jamais été observé ; bloquer malgré l'échec, parce qu'un échec durable bloquerait l'agent sans fin.
- Conséquence : aucun faux vert ; le contrôle repart au plus tard à la revue. À rouvrir si le cas est constaté.

## 2026-12-23 : RD2, une seule écriture atomique pour les fichiers d'état
- Contexte : `writeGateState` et `writeSessions` portaient la même séquence, déjà divergente.
- Écarté : garder deux exemplaires, parce qu'une correction future (renommage sous Windows, OD4) ne serait faite qu'à un endroit ; créer `.atelier` dans la fonction partagée, parce que `gate.json` ne le demande pas.
- Conséquence : `writeJsonAtomically` dans `lib/cli/common.mjs` ; `writeSessions` supprime aussi le fichier temporaire quand c'est l'écriture qui échoue. Plan mis à jour.

## 2026-12-23 : RB1, la lecture stricte de toutes les clés de `gate.json` est reportée en suite
- Contexte : l'ADR 0037 veut que toutes les clés d'un fichier d'état soient validées. Le hook ne valide que `partialGreen` et recopie une clé inconnue sans message ; la fin de tour et `atelier checks` avaient déjà cette tolérance. Aucun faux vert possible.
- Écarté : corriger ici, parce que seul le hook deviendrait strict, au prix d'une assertion figée et d'un amendement ; accepter l'exception, parce que l'ADR resterait contredit sans suite prévue.
- Conséquence : une suite au bilan, pour rendre stricts les trois lecteurs ensemble ; le test qui fige la clé `autre` sera à revoir dans ce chantier.

## 2026-12-23 (Claude) : essai réel de la tranche 3
- Contexte : `claude --plugin-dir ./plugins/atelier` (Claude Code 2.1.357, Linux), dépôts jetables et clone de ce dépôt ; le script du contrôle note chacun de ses lancements.

| Cas | Entrée du hook | Résultat |
|---|---|---|
| Un contrôle lancé par l'agent | clés habituelles | vert complet, un seul lancement, fin de tour comprise |
| Deux contrôles lancés l'un après l'autre | clés habituelles | vert complet après le second, un seul lancement chacun |
| `npm test` de ce dépôt (71 s, sortie de 995 Ko) | `persistedOutputPath`, `persistedOutputSize` en plus | vert complet avant la fin de tour, qui dure 1 s |
| Contrôle qui réécrit un fichier suivi, avec `bashEditDiffEnabled` | `bashEditDiff` en plus | non reconnu, relancé en fin de tour : RD1 confirmé |
| Interruption par Échap | aucun appel du hook | aucun vert |
| Passage en arrière-plan par Ctrl+B | `backgroundTaskId`, `backgroundOutputPath`, `backgroundedByUser` en plus ; `interrupted` à `false` | aucun vert |

- Écarté : admettre `bashEditDiff`, comme décidé pour RD1.
- Conséquence : la page Limites dit qu'un contrôle qui modifie des fichiers du dépôt peut ne pas être reconnu. Non essayés : Windows, et un appel avec `_host` (aucune machine attachée).

## 2026-12-23 (Claude) : surcoût du hook (AC-7)
- Contexte : 31 mesures alternées par cas, Linux, 4 cœurs, Node 22.24, durée totale du processus ; médiane (10e et 90e centiles).

| Cas | Durée |
|---|---|
| `node` vide, pour comparaison | 16 ms (15 à 19) |
| Projet, commande qui n'est pas un contrôle | 53 ms (51 à 56) |
| Compagnon, commande qui n'est pas un contrôle | 64 ms (62 à 68) |
| Projet (clone de ce dépôt), contrôle reconnu | 61 ms (58 à 66) |
| Compagnon, contrôle reconnu | 72 ms (70 à 75) |

- Conséquence : conforme à l'ordre de grandeur de la spec (60 ms) ; à reporter au bilan. Windows non mesuré.

## 2026-12-23 (Claude) : rangement et portée de la documentation
- Contexte : une dizaine de limites à écrire pour l'AC-8 et RD1.
- Écarté : les ajouter à la puce « Les contrôles » de la page Limites, illisible à cette longueur ; corriger le cas `cd .. && X` (accepté depuis un sous-dossier direct alors qu'atelier lancerait la commande depuis la racine), parce qu'un contrôle écrit ainsi est déjà anormal.
- Conséquence : sous-section « L'enregistrement des verts », avec ce cas documenté comme exception ; cinq phrases du site devenues fausses ou incomplètes corrigées.

## 2026-12-23 (Claude) : RD6, `recordFullGreen` disparaît
- Contexte : extraite en tranche 1 pour le hook et `runChecksOnce`, elle ne servait plus qu'au second depuis que le hook cumule les verts (tranche 2).
- Écarté : la garder, parce qu'une abstraction à un seul usage fait chercher un second appelant.
- Conséquence : l'écriture du vert complet revient dans `runChecksOnce` ; remplace le choix « même fonction » de la tranche 1.
