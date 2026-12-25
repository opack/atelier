# FEAT-65 Décisions

## 2026-12-03 — Essai d'un pied fixe avant signature
- Contexte : un mod jetable (hors dépôt) ajoutait un texte fixe en fin de réponse finale par un hook `turn.step` : séparateur `---` précédé d'une ligne vide, puis le bandeau fictif sous deux formes, (a) deux lignes séparées par deux espaces et un saut de ligne, (b) deux lignes séparées par une ligne vide. Le texte rejoignait le dernier bloc de texte : les morceaux `engine` qui suivent le dernier texte étaient retenus et transmis après lui.
- Constat : dans Orca, le pied s'affiche à la fin de la réponse finale et le Markdown est rendu (`---` devient une ligne horizontale). Dans le CLI, le pied s'affiche aussi, mais `---` reste en texte brut.
- Décision : forme (a), qui fait des deux lignes un bloc de pied de page ; ajout au dernier bloc de texte. Les tons du bandeau passent en Markdown (gras pour `strong` et `warning`, italique pour `dim`), à la demande de Didier, pour distinguer le pied du reste de la réponse.
- Second essai, forme (a) avec ces tons en Markdown : gras et italique rendus dans Orca et dans le CLI.
- Écarté : forme (b), deux lignes trop séparées ; un bloc de texte à part, que l'essai n'a pas eu besoin d'éprouver.
- Non éprouvé : claude.ai/code et l'app desktop ; Didier s'attend à un rendu proche de celui d'Orca.

## 2026-12-03 — `turn.step` plutôt que `turn.complete` (SB1)
- Contexte : la relecture de la spec a relevé qu'un hook `turn.complete` peut renvoyer `{ text }`, affiché sous la réponse sans être enregistré dans l'historique, ce qui éviterait la relecture du pied par le modèle.
- Constat de l'essai : Orca n'affiche pas ce texte ; le CLI le montre comme une note préfixée du nom du plugin, sur une seule ligne, sauts de ligne cassés et Markdown non rendu.
- Décision : garder `turn.step` ; le pied reste enregistré, et le risque d'imitation par le modèle est contrôlé par AC-14.

## 2026-12-03 — Pas d'échappement Markdown pour `<ID>` (SB2)
- Constat de l'essai : `/atelier:use <ID>` brut s'affiche tel quel dans Orca et le CLI ; sa forme échappée aussi.
- Décision : aucun échappement ; il reste hors périmètre.

## 2026-12-03 — Pas de valeur `auto` pour l'option (SD5)
- Idée : n'ajouter le pied que là où le bandeau n'est pas dessiné, en observant les demandes de rendu de la rangée au-dessus du prompt (`ui.render` sur `AbovePrompt`).
- Constat de l'essai : dans le CLI, la surface `terminal` la demande ; dans Orca, une demande a été vue au premier chargement du mod d'essai, aucune après un rechargement. Le signal ne dit pas de façon fiable si le bandeau est visible.
- Décision : option booléenne `status_footer`, globale. Une détection fausse ferait disparaître le pied dans Orca, là où il sert : pire qu'un doublon dans le CLI, où le bandeau existe déjà.

## 2026-12-03 — Plan : erreur du flux attrapée puis relancée
- Décision : une erreur levée par le flux d'en dessous est attrapée, les morceaux `engine` retenus sont relâchés dans l'ordre, puis l'erreur est relancée ; le hook ne lève jamais d'exception lui-même. AC-15 couvre les deux formes d'échec : flux terminé sans `stop`, flux qui lève une erreur.
- Écarté : un `finally` qui fait des `yield`, fragile si le moteur appelle `.return()` sur le générateur.

## 2026-12-03 — Plan : sous-agents court-circuités
- Décision : pour une réponse qui porte un `agentId`, le hook rend `yield* next(e)` sans rien retenir. Compatible avec AC-6 (réponse inchangée) ; la retenue « dans toute réponse » de la spec ne vise que le fil principal, où le pied peut s'insérer.
- Écarté : retenir aussi les morceaux des sous-agents, latence sans utilité.

## 2026-12-03 — Plan : moteur simulé dans `test/helpers-mod.mjs`
- Décision : le moteur simulé du mod (`loadModule`, `sessionOf`, options, émetteur de flux `turn.step`, panne de `$.state.get`), partagé par `band-mod.test.mjs` et `band-mod-footer.test.mjs`, va dans un fichier dédié, sur le modèle de `helpers-source.mjs`.
- Écarté : `test/helpers.mjs` (310 lignes), qui dépasserait 400 lignes.

## 2026-12-03 — Plan : texte, `thinking`, puis `end_turn` accepté
- Décision : une réponse finale dont le dernier texte est suivi d'un `thinking` reçoit le pied sur un bloc de texte déjà fermé ; comportement inconnu, accepté et observé pendant l'essai de la tranche 3, sans amendement.
- Écarté : ne poser le pied que si le dernier morceau non `engine` avant `stop` est un texte (`/atelier:amend`) : cas rare, pas de preuve d'un défaut.

## 2026-12-03 — Plan : tranche 3 sans TDD
- Décision : la tranche 3 (essai réel, documentation, version) est « TDD : non », écart au `tdd: yes` du chantier : elle n'a rien à tester automatiquement.

## 2026-12-03 — Tranche 1 : rendu du pied
- Décision : les marques du pied (`---`, `**`, `*`, ` · `) sont écrites dans `lib/band.mjs`, pas dans `VOCABULARY` : ce sont des marques de mise en forme, pas des termes de document de chantier.
- Décision : `bandFooter` joint toutes les lignes du bandeau par `  \n`, sans supposer qu'il y en a deux. Écarté : ligne 1 et ligne 2 en dur, qui lieraient la fonction à la forme actuelle de `bandLines`.
- Décision : un ton inconnu est rendu sans marque, comme `normal`.

## 2026-12-03 — Tranche 1 : surapprentissage
- OD1 corrigé : l'en-tête de `lib/band.mjs` signale que `bandFooter` joint lui-même les segments, et que ` · ` est donc écrit ici et dans le mod (écart accepté à ADR 0002).
- OD2 écarté : aucun test ne fixe l'absence de segment vide ou bordé d'espaces dans `bandLines` (qui donnerait `****` ou `** x**` dans le pied). Cas inatteignable aujourd'hui, défaut visible s'il survenait ; test trop faible signalé, non renforcé.

## 2026-12-03 — Tranche 2 : réouverture des tests pour le moteur simulé
- Contexte : le plan déplace le moteur simulé de `band-mod.test.mjs` (figé en tranche 1) dans `test/helpers-mod.mjs`. Pour éprouver l'option, `loadModule` doit passer `options` à `register` : une ligne figée change, ce qu'un simple déplacement ne permet pas.
- Décision (Opack) : rouvrir les tests (`atelier reopen-tests`) ; le moteur est déplacé, paramétré par les options et complété (état rangé directement, lectures de l'état en panne, flux `turn.step`), sans changer ce que vérifient les tests de FEAT-44.
- Écarté : un second moteur dans `helpers-mod.mjs`, laissant l'ancien en place, qui dupliquerait une cinquantaine de lignes.

## 2026-12-03 — Tranche 2 : helpers des tests du plugin comptés comme tests
- Constat : les `testPaths` par défaut (`test/**`) partent de la racine du dépôt ; `plugins/atelier/test/helpers*.mjs` n'étaient pas des fichiers de test pour atelier : le garde refusait de les écrire en phase « tests d'abord », et le gel ne les protégeait pas.
- Décision (Opack) : `.claude/atelier.json` déclare `testPaths`, les valeurs par défaut plus `plugins/atelier/test/**`.

## 2026-12-03 — Tranche 2 : forme du hook `turn.step`
- Décision : seul un `engine` qui suit immédiatement un texte est retenu (indicateur `holding`) ; une réflexion ou un outil remet la retenue à faux, et le pied va alors juste avant le `stop`.
- Décision : boucle manuelle sur `stream.next()` plutôt que `for await`, pour qu'aucun `try` n'entoure un `yield` et que les morceaux retenus soient relâchés avant de relancer une erreur du flux.
- Décision : un `footer` vide dans l'état est traité comme absent : la réponse passe inchangée.
- Décision : le hook rend le résultat du flux d'en dessous (`return yield* stream` pour un sous-agent, `step.value` sinon) ; voir OD4.

## 2026-12-03 — Tranche 2 : surapprentissage
- OD3 corrigé : la boucle est entourée d'un `finally` qui appelle `stream.return?.()`, sans `yield`, pour qu'un arrêt du tour referme le flux d'en dessous. Aucun test ajouté (tests figés).
- OD4 corrigé : le hook rend le résultat du flux d'en dessous au lieu de `undefined`, juste quel que soit le contrat du vrai moteur.
- OD5 reporté à l'essai de la tranche 3 : consigner le type de `options.status_footer` réellement reçu (un `'true'` en chaîne rendrait l'option inopérante) ; aucun repli (ADR 0011).
- OD6 accepté : AC-4 (« `engine` reçus depuis le dernier texte ») et le §3 (retenue jusqu'au morceau suivant d'un autre type) divergent quand une réflexion suit le texte ; le code et le test suivent le §3, cas déjà accepté plus haut. Pas d'amendement.
- OD7 écarté : tests trop faibles signalés, non renforcés (résultat du hook confondu avec celui du flux par le moteur simulé, arrêt par `return()` non testé, retenue chez un sous-agent invisible au test d'AC-6) ; l'essai réel de la tranche 3 couvre OD3 et OD4.

## 2026-12-03 — Tranche 2 : `atelier checks` trop court sous Windows
- Constat : `npm test` prend environ 250 s sur le poste Windows ; `atelier checks` et le hook de fin le coupent (`spawnSync … ETIMEDOUT`) sans aucun test en échec. Suite vérifiée à part : 896/896.
- Décision : défaut hors chantier, à ouvrir en FIX.

## 2026-12-03 — Tranche 2 : revue 1
- RD6 : deux suppositions sur le vrai moteur sont ajoutées à l'essai de la tranche 3 dans `plan.md` : `next(e)` rend un itérateur asynchrone (le fil principal appelle `.next()`), et aucun appel interne du moteur passant par `turn.step` (compaction, titre) ne reçoit le pied. Écarté : `for await` ou `stream[Symbol.asyncIterator]()` par précaution, sans preuve d'un besoin (ADR 0011).
- RD7 reporté : `.claude/atelier.json` recopie les `testPaths` par défaut parce que `test/**` n'est ancré qu'à la racine ; un FIX séparé fera valoir `test/**` à toute profondeur (ou rendra `testPaths` additif), puis retirera la copie.

## 2026-12-03 — Tranche 3 : essai réel (AC-13, AC-14)
- Conditions : Claude Code 2.1.334, plugin de la branche chargé par `claude --plugin-dir ./plugins/atelier` ; le plugin installé est désactivé pour ce seul worktree (`.claude/settings.local.json` : `"enabledPlugins": { "atelier@atelier": false }`, exclu de git par `.git/info/exclude`), car Didier l'utilise dans d'autres sessions. Dans Orca, `/plugin` n'existe pas : l'option se règle dans le terminal ou dans `settings.json`, et vaut ensuite dans les deux.
- Réglages : `/plugin configure atelier` écrit dans `~/.claude/settings.json` `"pluginConfigs": { "atelier@inline": { "options": { "status_footer": true, … } } }`. La clé lue pour un plugin chargé par `--plugin-dir` est `atelier@inline` ; celle du plugin installé n'a pas été constatée.
- OD5 : l'option arrive en booléen (le pied apparaît avec `true`).
- AC-8 : basculer `status_footer` entre `false` et `true` dans `settings.json` fait disparaître ou apparaître le pied dès le message suivant, dans le terminal et dans Orca, sans nouvelle session.
- AC-13 : dans Orca, la réponse finale se termine par la ligne horizontale, la ligne d'état (identifiant et avertissements en gras) et la prochaine étape en italique ; dans le terminal, même pied avec `---` en texte brut ; les étapes intermédiaires qui appellent des outils n'en ont pas.
- AC-14 : 5 tours en lecture seule sur FEAT-65, dans Orca et dans le terminal : aucun pied écrit par le modèle, aucun enchaînement spontané sur la prochaine étape d'un pied.
- RD6 : les réponses ne cassent pas avec l'option activée (`next(e)` rend bien un itérateur asynchrone) ; le résumé de `/compact` ne contient pas de pied ; le titre de session n'a pas été vérifié (session neuve, aucune anomalie vue).
- OD3 : une interruption par Échap laisse la session repartir normalement.
- Cas texte, réflexion, puis `end_turn` (plan) : non identifié pendant l'essai ; reste accepté.
- Revue 1 de la tranche 3 (RD8) : `/plugin configure atelier` lancé avec le plugin installé écrit sa propre entrée sous `pluginConfigs` ; la clé du plugin installé est `atelier@atelier`, celle d'un plugin chargé par `--plugin-dir` est `atelier@inline`.
- Non éprouvé : claude.ai/code et l'app desktop.
