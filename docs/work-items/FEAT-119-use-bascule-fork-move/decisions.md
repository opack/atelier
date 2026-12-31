# Décisions : FEAT-119 /atelier:use bascule sur la branche du chantier, use --here pour un fork, /atelier:move pour changer sa branche officielle

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.
-->

## 2026-12-13 : trois commandes pour trois intentions : use (bascule), use --here (fork), move [branche] (branche officielle)
- Contexte : `use` refuse un chantier absent de l'arbre courant et réécrit `branch:` à chaque rattachement ; l'utilisateur veut surtout basculer sur la branche du chantier, pour collaborer sur une seule branche au nom clair.
- Écarté : une commande `/atelier:switch` à côté de `use`, parce que c'est la même intention ; amener le chantier sur la branche courante par défaut, parce que ça multiplie les branches d'un chantier ; changer `branch:` par `use --here`, parce que le fork n'aurait plus de commande.
- Conséquence : `move` agit depuis la branche courante ; une branche cible donnée y amène d'abord (créée depuis la branche officielle si elle manque).
- Portée : projet, ADR 0050

## 2026-12-13 : branche locale en retard lors d'une bascule : avertir, sans fast-forward automatique
- Contexte : question ouverte de la spec (§4) ; `use` bascule sur une branche locale qui peut être en retard sur sa branche distante.
- Écarté : fast-forward automatique, parce que `use` ne doit pas modifier une branche sans que l'utilisateur le voie.
- Conséquence : AC-6.

## 2026-12-13 : raison d'un move : demandée par la skill, facultative pour la CLI
- Contexte : question ouverte de la spec (§4) ; l'entrée de `decisions.md` écrite par `move` porte une raison.
- Écarté : raison obligatoire dans la CLI, parce qu'un appel hors skill (script) n'a personne à qui la demander.
- Conséquence : AC-20.

## 2026-12-13 : plan en 9 tranches, tranches 8 (skills) et 9 (site) sans TDD
- Contexte : 32 critères autour d'une seule règle (ADR 0050) ; le planner signale la limite d'un EPIC.
- Écarté : un EPIC en quatre lots (`use`, `--here`, `move`, compagnon), parce que tout repose sur une seule règle et un seul ADR ; TDD sur les tranches de texte, parce qu'elles se vérifient à la revue et par `npm run build`.
- Conséquence : tranches 1 à 7 en TDD, 8 et 9 sans.

## 2026-12-13 : retard d'une branche locale (AC-6) lu sur les pointes de branche
- Contexte : manque 5 de la conception ; AC-6 ne disait pas s'il compare des pointes ou des versions.
- Écarté : comparer les versions de X, parce qu'un retard qui ne touche pas X reste un retard à signaler avant de travailler.
- Conséquence : `b` est en retard si sa pointe est ancêtre de celle de `r/b` et en diffère.

## 2026-12-13 : en compagnon, `move X t` vers une `t` absente avec une branche officielle introuvable est refusé
- Contexte : manque 7 de la conception, tranché par l'amendement du 2026-12-13.
- Écarté : créer `t` depuis HEAD, parce que ce serait déplacer le chantier vers un code que rien ne vérifie, ce que l'ADR 0050 interdit ailleurs.
- Conséquence : AC-28.

## 2026-12-13 : pas d'ADR pour « actions git non destructives »
- Contexte : candidate de la conception.
- Écarté : un ADR, parce que seules `use` et `move` rendent des actions, et que la règle est dans la spec (§6) et dans l'ADR 0050 (`move` depuis un HEAD qui contient la version officielle).
- Conséquence : à reconsidérer si une autre commande rend des actions git.

## 2026-12-13 : l'orientation vers `/atelier:branches` après un `move` est gardée
- Contexte : `judgeBranch` jugera l'ancienne branche « gardée » (chantier ouvert dans la branche de référence), donc l'orientation n'aboutira pas toujours à une suppression.
- Écarté : retirer l'orientation, parce que la spec signée la prévoit et que `/atelier:branches` reste le lieu où l'on juge une branche.
- Conséquence : une suite au bilan pour rendre `branches` conscient de `move`, avec `list` et `overview` (conséquence de l'ADR 0050).

## 2026-12-14 (Claude) : un seul remote pour regrouper `b` et `r/b`
- Contexte : tranche 1, regroupement des versions locales et distantes d'une branche (ADR 0050).
- Écarté : le remote propre à chaque branche (`remoteOfBranch`), parce qu'il coûte un `git config` par branche sans cas réel de remotes multiples.
- Conséquence : le remote est celui de la branche par défaut (règle du remote, ADR 0028) ; les refs des autres remotes sont ignorées.

## 2026-12-14 (Claude) : la règle de la branche officielle interroge la contenance par fonctions injectées
- Contexte : tranche 1, `officialBranch` (`lib/pointer-official.mjs`) doit rester pure.
- Écarté : précalculer toutes les contenances, parce que ça coûte un appel git par paire de versions.
- Conséquence : la CLI fournit `contains` et `independent`, appelées seulement si nécessaire ; `merge-base --independent` n'est lancé que si plusieurs commits distincts sont en concurrence.

## 2026-12-14 (Claude) : version locale et distante d'une même branche
- Contexte : tranche 1, une branche `b` et `r/b` forment une seule branche.
- Écarté : préférer toujours la locale, parce qu'elle peut être en retard (AC-6, AC-32).
- Conséquence : la ref qui contient l'autre est gardée, la locale à égalité ; sinon, si l'une est auto-déclarée, `diverged`. Les commits des deux côtés sont calculés dès qu'un côté est auto-déclaré ; `localBehind` est calculé pour la tranche 2.

## 2026-12-14 (Claude) : EPIC sans branche d'intégration hors de la règle
- Contexte : tranche 1, AC-15.
- Écarté : passer l'EPIC par la règle de la branche officielle, parce qu'il n'est jamais mené sur une branche à lui.
- Conséquence : présent dans l'arbre, chemin actuel sans lecture des autres branches ; absent, l'en-tête lu ailleurs décide : sans intégration, refus « absent de l'arbre courant », à intégration, traité comme un chantier.

## 2026-12-14 (Claude) : tranche 1, refus sobres et contrôles de bascule laissés aux tranches suivantes
- Contexte : tranche 1 ; les refus détaillés et les garde-fous de la bascule relèvent de la tranche 2, le compagnon de la tranche 7.
- Écarté : les implémenter dès la tranche 1, parce que leurs tests sont ceux de la tranche 2.
- Conséquence : jusqu'à la tranche 2, une bascule peut être rendue sur un arbre sale, et ambiguë, divergée, introuvable, remote seul et identifiant inconnu donnent un refus sobre ; les garde-fous d'AC-1 ne jouent qu'au rattachement (donc à la relance sur la branche d'arrivée) ; en compagnon, `use` rattache à la branche courante en n'écrivant `branch:` que s'il est vide.

## 2026-12-14 (Claude) : OD1, commentaire de `readOfficialBranch` corrigé
- Contexte : overfit-checker de la tranche 1 ; le commentaire annonçait un champ `known` inexistant au lieu de `header`.
- Écarté : laisser le commentaire, parce que les tranches 2 à 7 consomment ce résultat.
- Conséquence : correction directe, faite.

## 2026-12-14 : contrat des champs `local` et `localBehind`, corrigé en tranche 2 (revue 1, RD4)
- Contexte : le champ `local` de la règle de la branche officielle vaut « la branche locale porte une version de X », et non « la branche existe en local » ; `localBehind` compare les versions de X, alors que l'entrée du 2026-12-13 demande les pointes de branche pour AC-6.
- Retenu : reporté en tranche 2. Contrat : `local` dit que `refs/heads/b` existe (avec ou sans X) ; le retard d'AC-6 se lit sur les pointes de `b` et `r/b`. Les tests d'AC-3 et AC-6 couvrent une branche `b` locale sans X.
- Écarté : corriger en tranche 1 (le test toucherait AC-6) ; ne rien faire (AC-3 et AC-6 bâtis sur un contrat faux).

## 2026-12-14 : utilitaires de test partagés au commit des tests de la tranche 3 (revue 1, RD5)
- Contexte : `pointerOf`, `specOf` et `useJson` sont copiés entre `pointer-use.test.mjs` et `pointer-use-switch.test.mjs`, et divergent déjà.
- Retenu : les déplacer dans `test/helpers.mjs` au commit des tests de la tranche 3, sans toucher au gel de la tranche 1.
- Écarté : les laisser locaux (une copie de plus par fichier des tranches 3 à 7).

## 2026-12-14 : le remote de chaque branche, selon son suivi, pour regrouper `b` et `r/b` (revue 1, RB1)
- Contexte : tranche 1, regroupement des versions locales et distantes d'une branche (ADR 0050). La revue 1 a relevé que le remote unique de la branche par défaut contredisait l'ADR 0028 (« une branche lue prend son propre remote »).
- Retenu : `r/b` rejoint le groupe `b` seulement si `r` est le remote de `b` selon la règle du remote (suivi s'il est un remote du dépôt, sinon `origin`, sinon l'unique remote), quelles que soient les refs présentes. Le suivi de toutes les branches est lu en un seul `git config --get-regexp`. Une ref seulement distante prend le remote d'une branche sans suivi.
- Remplace l'entrée « un seul remote pour regrouper `b` et `r/b` » du même jour. Écarté : le remote unique, contraire à l'ADR 0028, il ignorait silencieusement la version d'un fork.
- Détail (Claude) : un nom de ref distante `r/b` est découpé à chaque `/` (un remote peut en contenir) ; le premier découpage où `r` est le remote de `b` l'emporte.

## 2026-12-14 : le test de RD1 étiqueté AC-32 ne couvre que l'absence de plantage (revue 2, RD6)
- Contexte : le test « X absent de l’arbre courant mais déclaré sur origin/<branche courante> » (`pointer-use-switch.test.mjs`), ajouté pour RD1 et figé en tranche 1, porte l'étiquette AC-32 (tranche 2) mais ne vérifie qu'un refus propre, sans écriture.
- Retenu : garder le test tel quel ; la tranche 2 écrit le test complet d'AC-32 (refus qui propose de fusionner `r/b` dans `b`, et la variante de X présent dans l'arbre mais en retard sur `r/b`). La revue du chantier ne tient pas AC-32 pour couvert par ce seul test.
- Écarté : changer l'étiquette (troisième réouverture pour un nom de test) ; ne rien faire (AC-32 jugé couvert à tort).

## 2026-12-14 (Claude) : tranche 2, `local` et `localBehind` calculés par la CLI (RD4)
- Contexte : tranche 2, AC-3 et AC-6 ; la fonction pure ne connaît pas les pointes de branche.
- Retenu : `officialBranch` ne rend plus `local` ni `localBehind` ; `branchFacts` (`lib/cli/pointer-official.mjs`) rend `local` (`refs/heads/b` existe, avec ou sans X), `remoteRef` (`r/b`, `r` étant le remote de la règle) et `localBehind` (pointe de `b` ancêtre de celle de `r/b` et différente).
- Écarté : un `localBehind` calculé sur les versions de X, contraire à RD4 et à l'entrée du 2026-12-13.

## 2026-12-14 (Claude) : tranche 2, création ou bascule de `b`
- Contexte : AC-3, AC-6.
- Retenu : sans `refs/heads/b`, l'action est `switch -c b --track <ref de la version officielle>` ; avec, `switch b`, plus un avertissement si `b` est en retard sur `r/b`, sans fast-forward.
- Écarté : rendre aussi un `merge --ff-only` dans ce cas (AC-6 demande un avertissement seul).

## 2026-12-14 (Claude) : tranche 2, ordre des refus de la bascule
- Contexte : AC-5, AC-7, AC-8, AC-9, AC-10.
- Retenu : branche officielle ambiguë, divergée ou introuvable d'abord, puis arbre propre, puis worktree (`switchRefusal`, pure, nourrie par `changedFiles` et `worktrees`). L'arbre propre compte tous les fichiers modifiés ou non suivis, documents de chantier compris ; le filtre des chemins libres reste réservé au garde-fou du rattachement.
- Écarté : réutiliser les chemins libres pour la bascule (un document d'un autre chantier serait emporté sur la branche d'arrivée).

## 2026-12-14 (Claude) : tranche 2, branches où X existe (AC-10) et clos dans sa version officielle (AC-13)
- Retenu : `holders` vient des groupes de branches (`b` et `r/b` comptent pour une seule, la courante comprise) ; seul le refus « introuvable » oriente vers `/atelier:move X`, pas celui d'AC-9. L'avertissement d'AC-13 est lu sur l'en-tête de la version officielle et n'est émis qu'avec les actions de bascule ; X présent dans l'arbre et clos garde le refus existant.

## 2026-12-14 (Claude) : tranche 2, tests rouverts pour AC-5
- Contexte : le test d'AC-5 plantait (ENOENT) en écrivant `docs/work-items/brouillon.md` sur une branche issue de `main`, puis `git clean -fq` laissait le dossier non suivi.
- Retenu : `mkdirSync` du dossier et `git clean -fdq` ; aucune assertion touchée (relecteur de tests : rien à corriger).
- Écarté : laisser le test, dont la fin (document bloquant, fichiers ignorés, bascule rendue) ne s'exécutait jamais.

## 2026-12-14 : OD4, refs distantes écartées par la règle du remote
- Contexte : overfit-checker de la tranche 2 ; X seulement sur une ref dont le remote n'est pas celui de la règle (ADR 0028) donnait « introuvable (aucune version ne déclare sa propre branche). Branches où X existe : . », faux et sans issue.
- Retenu : option 1, test ajouté (réouverture) ; la règle rend `discarded`, distinct de `holders` (que `move` utilisera) ; refus dédié qui cite ces refs, la cause et l'issue (fixer le suivi ou le remote origin) ; ajoutées aussi au refus d'AC-10 quand des branches retenues portent X.
- Écarté : un message sans liste (l'utilisateur ne voit pas quelle ref) ; les ajouter à `holders` (fausserait « branches où X existe ») ; ne rien faire.

## 2026-12-14 (Claude) : OD5, commentaire du dernier refus « absent »
- Retenu : correction directe, le commentaire décrit le seul cas restant (branche officielle courante, version dans HEAD, dossier de X supprimé sur le disque sans commit) et renvoie AC-32 à `mergeRefusal`.

## 2026-12-14 (Claude) : informations de l'overfit-checker de la tranche 2, non traitées
- Pas d'avertissement de divergence dès la bascule vers une `b` sans X (la relance sur `b` propose la fusion) ; pas de `git worktree prune` proposé pour un worktree disparu (AC-8) ; pas de test de la troncature d'AC-5 au-delà de 5 fichiers ; ordre d'un import de `lib/cli/pointer-use.mjs`.

## 2026-12-14 : RD7, refus « absent » quand HEAD contient déjà la version officielle (revue 1 tranche 2)
- Contexte : branche officielle courante, version officielle lue sur `r/b`, dossier de X supprimé sur le disque sans commit : le refus proposait de fusionner `r/b` dans `b`, sans effet.
- Retenu : option A ; la CLI calcule `headHasVersion` (HEAD contient le commit de la version officielle), seulement quand la branche officielle est la courante et que sa ref est distante ; la fonction pure rend alors le refus « absent ».
- Écarté : corriger seulement le commentaire (refus trompeur gardé) ; prendre la version commitée de HEAD comme version courante (change sa définition).

## 2026-12-14 : RD8 et OD6, une commande git par ref écartée (revue 1 tranche 2)
- Contexte : le refus des refs écartées réécrivait la règle du remote en prose avec `origin` en dur, sans commande concrète.
- Retenu : pour chaque ref écartée `r/b`, `git branch --track b r/b`, ou `git branch --set-upstream-to=r/b b` si `b` existe en local (OD6, option a) ; choix ref par ref ; commandes jointes par « ou » (OD7). La CLI lit `local` ; la fonction pure choisit la commande (ADR 0026).
- Écarté (OD6) : garder `--track` avec une mention de `--set-upstream-to` (message plus long, choix laissé à l'utilisateur) ; ne rien faire (impasse sur un fork).

## 2026-12-14 (Claude) : `splitRemoteRef`, décomposition d'une ref distante au plus long remote connu
- Retenu : `splitRemoteRef(ref, remotes)` (`lib/pointer-official.mjs`) coupe au plus long remote connu suivi de `/`, sinon au premier segment ; testée unitairement (OD8). `discarded` garde sa forme ; `discardedTracks` s'y ajoute.
- Écarté : couper au premier `/` (faux pour un remote `team/fork`) ; changer la forme de `discarded`.

## 2026-12-14 : `use X --here` sur la branche officielle en retard sur `r/b` (relecture des tests, tranche 3)
- Contexte : sur `b` elle-même, avec la version officielle portée seulement par `r/b`, AC-16 (« sur la branche officielle, `use X --here` équivaut à `use X` ») et AC-17 (« merge --ff-only » si HEAD est ancêtre) se contredisaient.
- Retenu : AC-16, refus identique à `use X` (AC-32, « fusionne r/b dans b »), sans avance rapide ; un test le fige.
- Écarté : l'avance rapide sur `origin/b` avec un amendement d'AC-16 (`use` et `--here` divergeraient sur `b`) ; ne rien tester (choix laissé à l'implémentation).

## 2026-12-14 : refus d'AC-17 quand HEAD n'est pas ancêtre de la version officielle (relecture des tests, tranche 3)
- Retenu : le refus doit nommer aussi la branche officielle, pas seulement X.
- Écarté : n'exiger que l'identifiant (tout refus le cite).

## 2026-12-14 (Claude) : RD5, utilitaires de test partagés
- Retenu : `pointerOf`, `specPathOf`, `specOf`, `repositoryWithOrigin`, `branchWith`, `touchWorkItem` et `assertRefused` vont dans `test/helpers.mjs` ; `pointer-use-here.test.mjs` et les fichiers des tranches suivantes les importent. Les copies des fichiers figés des tranches 1 et 2 restent : leur retrait ne serait pas un déplacement à l'identique (une seule copie ajoutée pour cinq retirées), donc une réouverture, que RD5 excluait (« sans toucher au gel »).

## 2026-12-14 : tranche 3, `--here` n'écrit jamais `branch:` pour un fork
- Retenu : quand la branche officielle est une autre branche, `--here` rattache sans écrire `branch:`, même vide (tableau du §2 : « inchangé »).
- Écarté : écrire `branch:` vide comme `use X` (le fork deviendrait la branche officielle pour l'équipe).

## 2026-12-14 : tranche 3, `--here` refusé sur une branche officielle introuvable, `branch:` vide compris
- Retenu : refus (AC-18) ; seul `use X` rattache un chantier neuf à la branche courante (AC-11).
- Écarté : rattacher et écrire `branch:` (`--here` changerait la branche officielle).

## 2026-12-14 : tranche 3, faits du fork calculés par la CLI seulement avec `--here`
- Retenu : `lib/cli/pointer-use.mjs` calcule si HEAD contient le commit de la version officielle, ou s'il est ancêtre de sa ref, seulement pour `--here` ; `readOfficialBranch` reste inchangé.
- Écarté : les calculer dans `readOfficialBranch` (des `git` de plus pour chaque `use X`).

## 2026-12-14 : OD9, version inchangée par un commit de code sur la branche officielle (overfit-checker, tranche 3)
- Retenu : correction directe, test ajouté par réouverture (AC-16 : commit de code sur la branche officielle, fork qui contient la version, rattachement sans action), avec le pendant d'AC-14 pour `--here` sans `--json`.

## 2026-12-14 : OD10, `use EPIC --here` pour un EPIC sans branche d'intégration (overfit-checker, tranche 3)
- Contexte : `--here` refusait un tel EPIC sur la branche par défaut, alors que `use EPIC` l'accepte.
- Retenu : option 2, `--here` équivaut à `use EPIC` (contrôle de la branche par défaut sauté, `branch:` écrit seulement s'il est vide, comme `use`) ; un test le fige.
- Écarté : ne rien faire (incohérence entre `use` et `--here` sur la branche par défaut) ; refuser `--here` pour un tel EPIC.

## 2026-12-14 : OD11, avertissement « clos » quand `--here` rend une avance rapide (overfit-checker, tranche 3)
- Contexte : X absent de l'arbre et clos dans sa version officielle ; `--here` rendait `merge --ff-only` sans rien dire, puis la relance refusait (avance rapide inutile, non réversible sans `reset`).
- Retenu : option 2, l'avertissement d'AC-13 accompagne l'avance rapide ; un test le fige.
- Écarté : ne rien faire ; refuser d'emblée (s'écarte de l'ADR 0041, statut jugé dans l'arbre courant).

## 2026-12-15 : correction d'OD10 et d'OD11 dans la logique pure
- Retenu (OD10) : `decideUse` ignore `--here` pour un EPIC sans branche d'intégration (en-tête de l'arbre courant, sinon de la version officielle) : même chemin que `use EPIC`.
- Écarté (OD10) : neutraliser la branche par défaut côté CLI (`officialRuleApplies` vaut aussi faux en compagnon et en tête détachée : leur comportement aurait changé).
- Retenu (OD11) : l'avertissement « clos » est émis dans la branche fork de `decideUse`, qui sait si X est dans l'arbre courant ; écarté : le mettre dans `forkDecision`, qui ne le sait pas.
- Renommage local dans `commandUse` : `target` (en-tête de X) et `hereFlag` (option `--here`).

## 2026-12-15 : relance de l'overfit-checker, tranche 3 : aucun point
- Informations non traitées : branche officielle égale à la branche par défaut, `--here` y refuse (AC-18) quand `use X` rattache (cas rare, recouvrement d'AC-16 et d'AC-18) ; branche par défaut indéterminable, refus d'AC-18 sauté ; X présent ouvert mais clos dans sa version officielle, avance rapide sans avertissement (hors AC-13) ; pas de test unitaire de `forkDecision`.

## 2026-12-15 : revue 1 de la tranche 3 : RD10, RD5 et OD12
- RD10 : AC-16 et AC-18 se contredisaient quand la branche officielle de X est la branche par défaut. Retenu : amender AC-18 (option A), AC-16 l'emporte : sur sa branche officielle, même la branche par défaut, `use X --here` équivaut à `use X`. Écarté : amender AC-16 (refus sans rien à protéger) ; ne rien faire (spec contradictoire, conseil trompeur).
- RD5 : copies locales des utilitaires de test des tranches 1 et 2 retirées au profit de `test/helpers.mjs` par une réouverture des tests (option A) ; l'`assertRefused` partagé, plus strict, s'applique désormais aux tests de ces tranches. Écarté : reporter à la revue du chantier ; exception acceptée. Remplace l'entrée « (Claude) : RD5 » du 2026-12-14, qui gardait les copies.
- OD12 (vérification de surapprentissage de la correction de RD10) : la branche officielle divergée de sa ref distante compte aussi comme la branche officielle : la condition porte sur `official.branch`, non sur `kind === 'found'`, et `--here` y refuse comme `use X` en proposant la fusion. Écarté : documenter la limite ; ne rien faire (conseil faux « passe sur une branche de travail »).
- Relecteur de tests : deux cas ajoutés pour RD10 (`branch: main` alors que la branche officielle est ailleurs : refus ; main officielle en retard sur origin/main : refus comme `use X`), et l'assertion `/diverg/` pour OD12.

## 2026-12-15 : ADR proposé renuméroté de 0048 en 0050
- Contexte : `/atelier:adr 0048` refusé au contrôle de forme : 0048 est porté sur main par l'ADR « Compléter 0043 — mode direct », et 0049 est réservé par un ADR proposé de TEC-71.
- Écarté : renuméroter l'ADR seul sans amender la spec, parce que la spec signée et les commentaires du code désigneraient un autre ADR.
- Conséquence : spec amendée ; ADR, plan et journal renumérotés ; les commentaires du code qui citent l'ADR se corrigent au prochain build, celui du test figé à la prochaine réouverture.

## 2026-12-15 : relecture de l'ADR 0050 : AB1, AD1 à AD5
- AB1 : la règle passe dans Décision avec sa portée : `use`, `move` et `branches` l'appliquent ; `list` et la vue d'ensemble en sont exclues tant qu'un ADR ne règle pas son coût sans déroger à l'ADR 0041 ; `status` et le bandeau ne nomment que le `branch:` de l'arbre courant. Écarté : imposer un calcul groupé à `list` et `overview`, parce qu'il n'est pas conçu et qu'aucune de ces commandes n'est dans ce chantier.
- AD1 : une phrase du Contexte dit pourquoi détermination et changement forment un seul dispositif. Écarté : scinder en deux ADR, parce que l'un n'a pas de sens sans l'autre.
- AD2 : divergence locale / distante, branche courante lue sur le disque, EPIC sans branche d'intégration et pointe en compagnon écrits dans la règle.
- AD3 : branche officielle jugée seulement pour un chantier non livré ; une vue affiche « ambiguë » ou « introuvable » ; coût de l'ancienne branche qui redevient officielle.
- AD4 : articulation avec le repli de l'ADR 0005, pointeur écrit par `move`, fork propre au poste.
- AD5 : « au vu des refs connues localement », et coût d'un `move` sans fetch.

## 2026-12-15 : relance de la relecture de l'ADR 0050 : AB2, AB3, AD6, AD7
- AB2 : `branches` rejoint `list` et la vue d'ensemble hors de la règle (coût borné par l'ADR 0041) ; la règle s'impose à `use` et `move`.
- AB3 : la divergence locale / distante est un troisième cas, « divergente », distinct de l'ambiguïté, comme dans la spec (§2, AC-7) et OD12.
- AD6 : statut lu dans l'arbre courant (ADR 0041) ; coût du chantier livré vu d'une branche qui ne contient pas sa livraison. Écarté : dire « clos dans la branche de référence », une lecture git de plus pour un cas marginal.
- AD7 : sur la branche courante, `branch:` lu sur le disque et commit dans HEAD ; à commit égal, elle l'emporte sur toute autre version (AC-31).

## 2026-12-15 : troisième relecture de l'ADR 0050 : AD8, AD9, AD10
- AD8 : l'arrêt devant une branche divergente ne vaut que pour les commandes soumises à la règle (`use`, `move`).
- AD9 : une branche divergente dont une ref porte une version auto-déclarée arrête la règle (« divergente » pour cette branche), comme `officialBranch`.
- AD10 : « clos dans l'arbre courant » n'est jamais introuvable ; coût du chantier livré ouvert ou absent, `move` proposé parfois impossible. Message du refus d'AC-10 depuis la branche par défaut : suite à noter au bilan.

## 2026-12-15 : ADR 0050 acceptée par Claude
- Précision (RD13, revue 1 de la tranche 4) : acceptée sur l'accord explicite de l'utilisateur, donné dans la conversation du 2026-12-15 ; « Claude » est le nom git de la session cloud, que la CLI prend pour celui de l'utilisateur (défaut suivi par FIX-104).

## 2026-12-15 : tranche 4, fork dans `status` : `branch:` vide et forme JSON
- `branch:` vide avec X actif par le pointeur : pas de fork (`fork: null`, ni ligne ni segment du bandeau), avec un test. Écarté : afficher un « fork sans branche déclarée », un texte de plus pour un cas transitoire que `use` comble (AC-11) ; ne rien faire, une sortie vide passerait les tests gelés.
- Forme dans `status --json` : `workItem.fork` vaut `{ branch }` ou `null`, clé toujours présente avec un chantier actif. Écarté : `forkBranch: string | null`, moins extensible ; ne rien faire, le contrat serait figé sans trace.

## 2026-12-15 : OD13, un chantier clos n'est jamais affiché comme un fork
- Contexte : vérification de surapprentissage de la tranche 4 ; `resolveActiveWorkItem` rend encore un chantier clos désigné par le pointeur, et `forkOf` ne regardait pas le statut.
- Retenu : `forkOf` rend `null` pour un chantier clos (`isClosed`, même règle que la résolution), deux tests ajoutés par réouverture (clos `done` / `abandoned` : pas de fork ; `draft` : fork dit, TR4 du relecteur de tests).
- Écarté : ne rien faire, un avertissement « fork » trompeur sur un chantier livré.

## 2026-12-15 (Claude) : tranche 4, choix d'implémentation et OD14
- `forkOf` (pure, `lib/pointer.mjs`) ne lit que l'en-tête de la spec de l'arbre courant : aucune commande git de plus (ADR 0041, ADR 0050).
- Le fork n'est dit que par `status` (texte, `--json`, `--band`), pas dans le résumé du début de session ; texte et segment ne disent jamais « officiel ».
- Libellés « Fork : … » et « fork de … » écrits avec les autres textes d'affichage de `lib/cli/next-step.mjs` et `lib/band.mjs`, hors `VOCABULARY` : ce ne sont pas des termes de documents de chantier.
- OD14 : commentaire de `forkOf` complété du cas clos (correction directe).

## 2026-12-15 : tranche 5, interface de `move` et tests
- Raison : `--reason <texte>`, vide acceptée. Écarté : raison positionnelle, confondue avec la branche cible ; autre forme (`--reason=…`, entrée standard), sans gain.
- Sortie `--json` : `decisions: { path }`, extensible comme `spec: { path, … }`. Écarté : une chaîne.
- Cible seulement distante (AC-22) : bascule `switch -c t --track origin/t`, comme AC-3. Écarté : ne pas couvrir le cas.
- `move` relancé avant son commit : la spec l'emporte, refus d'AC-23 « déjà la branche officielle » ; le risque de `plan.md` est corrigé. Écarté : succès idempotent, qui demandait d'amender AC-23.
- Relecture des tests : les tests « X clos » et « branche officielle ambiguë » de `move` sont renommés pour ne plus passer pour des déplacements de ceux de `--here` ; le refus sur `develop` vérifie son motif « par défaut ».

## 2026-12-15 : tranche 5, points de la vérification de surapprentissage (OD15 à OD20)
- OD15 (correction directe) : `decideMove` teste le statut clos avant « introuvable », comme `decideUse` ; un test ajouté. Écarté : ne rien faire, la tranche 6 aurait déplacé un chantier clos sans bruit.
- OD16 : `move` écrit le pointeur, donc compte comme un rattachement : mêmes garde-fous que `use` (refus sur du code non commité d'un autre chantier actif, avertissement sur des tests figés sans revue). Écarté : ne pas écrire le pointeur (contredit AC-20) ; ne rien faire (code attribué au mauvais chantier sans signal).
- OD17 : X absent de l'arbre courant et clos dans sa version officielle : `move` avertit avec le message de `use` (AC-13). Écarté : refus d'emblée, qui juge le statut hors de l'arbre courant (ADR 0041) ; ne rien faire (branche créée pour rien).
- OD18 : cible présente seulement sur un remote que la règle ne désigne pas : refus comme AC-3. Écarté : documenter la limite ; ne rien faire (branche homonyme sans lien, divergence découverte plus tard).
- OD19 : ancienne branche officielle = branche par défaut : l'avertissement « elle existe encore » reste, sans l'invitation à `/atelier:branches`. Écarté : taire l'avertissement (écart au §2) ; garder le texte (invite à juger la branche par défaut périmée).
- OD20 (relevé d'une information du vérificateur) : `--reason` refusé s'il n'a pas de valeur, si sa valeur commence par `--` ou contient un saut de ligne. Écarté : ne rien faire (`--reason --json` prend `--json` pour raison ; une raison multiligne injecte une fausse entrée).
  - Précision : « sans valeur » veut dire `--reason` en fin de ligne de commande ; `--reason ''` reste accepté (raison vide, décision de la tranche et test figé). Écarté : refuser aussi la chaîne vide, qui demandait un amendement d'AC-20 et la modification d'un test figé.
- Une seule réouverture des tests pour les six points.

## 2026-12-15 : tranche 5, choix d'implémentation de `move`
- `officialSource` : la branche officielle locale, ou sa ref distante si la locale est en retard ; faits de la cible : HEAD pour la branche courante, la pointe de `t` pour une cible donnée.
- Ordre des refus : branche inconnue, X clos (OD15), introuvable, ambiguë, divergente, branche par défaut, déjà officielle ; puis, pour une cible donnée, arbre propre et worktree, remote non désigné (OD18), contenance, arbre propre pour l'avance rapide.
- Entrée de `decisions.md` : `## <date> : branche officielle de <ID> : <ancienne> → <nouvelle>`, ligne `Raison` facultative, ligne `Conséquence` ; termes dans `VOCABULARY.decisionEntry`. Ordre d'écriture : spec, `decisions.md`, pointeur.
- Avertissement « l'ancienne existe encore » seulement si elle existe, avec l'invitation à `/atelier:branches` sauf pour la branche par défaut (OD19).
- OD16 : garde-fou de départ extrait de `decideUse` en `leavingGuard` (`lib/pointer.mjs`), partagé par `use` et `move`, appliqué à l'étape finale de `move` seulement (les actions git exigent déjà un arbre propre). Écarté : recopier la logique et ses messages.
- OD17 : l'avertissement « clos dans sa version officielle » accompagne toute action rendue quand X est absent de l'arbre courant (création, bascule, avance rapide), comme `use`. Écarté : le limiter à la création et à l'avance rapide.
- OD18 : refs des autres remotes cherchées seulement quand rien d'autre ne porte la cible ; refus avec le remède `git branch --track`, comme `use`.
- Hors tranche, confirmés : branche officielle introuvable refusée sobrement (tranche 6, AC-25) ; compagnon (tranche 7).
- Seconde vérification de surapprentissage (relance) : aucun point. Informations notées : `--reason` répété pris pour cible, `fail()` dans un `try`, cible ouverte ici mais close sur la branche officielle sans avertissement avant création (cas rare, refus bruyant ensuite), `move` d'un EPIC sans branche d'intégration non traité par la spec.

## 2026-12-15 (Claude) : RD14, partage entre `use` et `move` (revue 1, tranche 5)
- Correction directe : `tipOf` exporté ; `ancestryFacts` (`lib/cli/pointer-official.mjs`) pour `holds`/`behind`, `forkFactsOf` gardé en enveloppe pour ne pas changer `behind` côté `use --here` (un `merge-base` de plus possible quand `holds` est vrai) ; `writeBranchAndPointer` (`lib/cli/pointer.mjs`) ; `decisionsLogText(id, title)` (`lib/cli/adr.mjs`) ; `appendEntry` (`lib/adr.mjs`) ; messages de refus partagés dans `lib/pointer.mjs`, paramétrés pour garder chaque texte identique. Écarté : unifier les textes presque identiques (sorties changées).
- `move` lit `decisions.md` après l'écriture de la spec (dans `alsoWrite`) ; une erreur reste rapportée « écriture impossible ».

## 2026-12-15 : RB2 et RD15 (revue 1, tranche 5), tests et décisions
- RB2 : `move` refuse un EPIC sans branche d'intégration et renvoie à `/atelier:use` (AC-23 amendé), quel que soit son `branch:` (autre branche, vide, branche courante), avec ou sans cible. Écarté : laisser le comportement, qui contredit l'ADR 0050.
- RD15 : le refus « déjà la branche officielle » invite toujours à commiter la spec et `decisions.md` (option B). Écarté : invitation seulement si la spec diffère de HEAD (un fait git de plus) ; retirer la phrase du plan.
- TR8 (relecture des tests) : un EPIC avec branche d'intégration reste déplaçable comme en AC-20 ; test ajouté (il passe déjà) pour borner le refus de RB2. Écarté : amender d'abord la spec, qui le suppose déjà (ADR 0050) ; ne rien faire (un refus de tous les EPIC passerait inaperçu).

## 2026-12-15 : OD21, refus de l'EPIC présent seulement ailleurs (tranche 5)
- Correction directe de la vérification de surapprentissage après RB2 : test ajouté (réouverture `(Claude)`) pour un EPIC sans branche d'intégration absent de l'arbre courant, déclaré sur une autre branche, puis (TR9 de la relecture des tests) avec un `branch:` vide, branche officielle introuvable : refus qui renvoie à `/atelier:use`, sans « introuvable ». Le comportement était déjà en place ; le test garde la lecture de l'en-tête de la version officielle (`moveRuleApplies`).

## 2026-12-16 : tranche 6, tests d'AC-25
- Refus du chemin introuvable : ils nomment la cible `t`, listent les branches où X existe (comme AC-10) et disent « par défaut » (comme AC-23). Écarté : ne vérifier que le refus, que le refus générique de la tranche 5 satisfaisait déjà.
- Ancienne branche de l'entrée de `decisions.md` : le `branch:` déclaré dans l'arbre courant (le changement réel de la spec). Écarté : écrire « introuvable ».
- Sortie `--json` vérifiée comme en AC-20 (`spec.path`, `decisions.path`). Écarté : ne rien vérifier (une sortie sans `decisions` passerait, la skill ne commiterait que la spec).
- Ancienne branche disparue : aucun avertissement ni texte d'entrée ne dit qu'elle « existe encore ». Écarté : ne rien vérifier (message et entrée faux).
- Utilitaires de test partagés (`entriesOfToday`, `refusedMove`, `currentOf`) dans `helpers-move.mjs` (`helpers.mjs` aurait dépassé 400 lignes et cassé REF-29 AC-4 ; convention `helpers-<domaine>.mjs` du dépôt) ; les copies des fichiers figés s'aligneront à leur réouverture. Écarté : copies locales (le point reviendrait à la revue, comme RD5).
- Cas ajoutés par la relecture des tests (corrections directes) : aucune autre branche ne porte X (branche renommée), plusieurs autres branches, cible seulement sur le remote désigné (`switch -c t --track origin/t`, comme AC-22).

## 2026-12-16 : tranche 6, vérification de surapprentissage (OD22 à OD25)
- OD22 (correction directe) : l'ancienne branche « existe encore » seulement si elle porte X (`official.holders`), pas dès que sa ref existe ; test ajouté. Écarté : ne rien faire (affirmation fausse versionnée dans `decisions.md`).
- OD23 (correction directe) : tests ajoutés pour `branch:` vide sur le chemin introuvable, refus d'une cible extraite dans un autre worktree, et liste des branches où X existe dans les refus de cible.
- OD24 (correction directe) : refus « branche par défaut » et avertissement d'OD19 partagés entre les chemins trouvé et introuvable (comme RD14).
- OD25 : sur le chemin introuvable, une cible portant X seulement sur une ref distante écartée, ou X présent seulement sur des refs écartées, reçoit un refus qui nomme les refs écartées et le remède `git branch --track`, comme OD4 (`use`) et OD18 (chemin trouvé). Écarté : texte générique rendu exact avec exception consignée ; ne rien faire (refus faux).

## 2026-12-16 : OD26, cible dont la branche locale ne porte pas X (tranche 6)
- Contexte : `t` locale en retard sans X, `origin/t` porte X (chemin introuvable) : `move X t` rend la bascule, puis `move` et `use` renvoient vers `t` où l'on est déjà ; rien n'est écrit. Le message de `use` a le même défaut.
- Retenu : ne rien changer dans ce chantier ; suite au bilan : traiter `use` et `move` ensemble (avance rapide de `t` sur `r/t` si possible, refus sinon).
- Écarté : refus ciblé dans `move` seul (une réouverture de plus pour un échec bruyant sans dégât) ; correction complète ici (fait git de plus, hors du périmètre de la tranche).
- Implémentation d'OD22 à OD25 : texte de `use` (OD4) mutualisé dans `discardedCause` (`lib/pointer-official.mjs`, sans import) pour éviter un cycle avec `pointer-move.mjs` ; `declaredExists` calculé côté CLI depuis `official.holders`.

## 2026-12-16 : tranche 6, choix d'implémentation de `move` sur le chemin introuvable
- `decideUnfoundMove` (`lib/pointer-move.mjs`) : ordre des refus : par défaut, puis pour une cible arbre propre, worktree, refs écartées (OD25), cible qui ne porte pas X (un seul refus pour « absente » et « sans X », qui nomme `t` et liste les branches) ; sans cible, X absent ici (liste des branches, cause des refs écartées), garde-fou de `use`, puis déplacement. Écarté : deux messages distincts pour la cible ; tester la cible porteuse avant l'arbre propre.
- `branch:` vide : l'entrée nomme « aucune branche déclarée ». Cible seulement sur un remote non désigné : refus d'OD18 (refs et `git branch --track`).

## 2026-12-16 : RD19, `move` vers un chantier clos sur une autre branche (revue 1, tranche 6)
- Contexte : chemin introuvable, une autre branche (souvent `main` après fusion et suppression de la branche du chantier) porte une version close de X : `move` réactivait X sans rien dire.
- Retenu (décision de l'utilisateur) : avertissement, un par branche concernée, qui dit que X y est clos et la nomme ; le déplacement s'applique toujours. Tests : RD19, TR16 (versions ouvertes : pas d'avertissement) et TR17 (`abandoned` sur une branche autre que celle par défaut), corrections directes de la relecture des tests.
- Écarté : refus (dépasse AC-25, amendement plus lourd) ; suite au bilan avec OD26 ; ne rien faire.
- Implémentation : `officialBranch` reçoit le prédicat `isClosedVersion` de la CLI et rend `closedHolders` (`pointer-official.mjs` reste sans import) ; texte propre au chemin introuvable (« X est clos sur B : ce déplacement le rouvre ici. »), `closedThereWarning` parlant d'une version officielle qui n'existe pas ici. Écarté : « il ne pourra pas y être rattaché » (vrai, mais tait le risque).
- RD17, RD18 (corrections directes) : règle d'OD22 dans `decideUnfoundMove` ; refus « refs distantes écartées » partagé (`discardedOnlyRefusal`).

## 2026-12-16 : OD27, version close sur une seule ref d'une branche (tranche 6)
- Une branche compte dans `closedHolders` si l'une quelconque de ses refs gardées (locale ou distante du remote désigné) porte une version close, une seule fois ; cas réel : `main` local ouvert, non tiré, `origin/main` clos après fusion de la PR. Tests ajoutés (réouverture `(Claude)`, regel 26cbfc7), renforcés par TR18 (local clos et distante ouverte ; les deux closes, une seule fois). Écarté : la seule version résolue `local ?? remote` (échec silencieux du cas visé par RD19).

## 2026-12-16 : tranche 7, tests du compagnon (AC-26 à AC-28)
- Fichier `test/pointer-companion.test.mjs` (sous-domaine compagnon du domaine `pointer`) ; vérifications « rien n'est écrit » locales, la spec vivant dans le compagnon.
- Corrections directes de la relecture des tests : TR19 (pointe de `b` : `b` locale en avance sur `origin/b`), TR20 (refus depuis une branche divergente qui nomme `b`), TR21 (refus de `move X t`, `t` absente, sur introuvable : depuis une branche autre que celle par défaut, nomme la branche déclarée), TR22 (bornes d'AC-27 en compagnon, renvoyées par la revue de la tranche 3 : `--here` sur la branche par défaut, sur `b`, `branch:` qui nomme la branche par défaut, introuvable).
- TR23 : le refus des refs écartées en compagnon cite la ref et `git branch --track`, comme OD4 hors compagnon. Écarté : proposer `move X` (remède trompeur, la branche existe sur un autre remote) ; ne vérifier que l'identifiant.
- TR24 : les documents non commités du compagnon ne bloquent pas la bascule du projet et ne sont pas cités (arbre propre d'AC-5 = celui du projet, où se fait la bascule). Écarté : laisser le comportement libre.
- TR25 : le test introuvable de `move` porte `[FEAT-119 AC-25, AC-28]` (étapes issues du §2 et d'AC-25). Écarté : amender AC-28.
- TR26 : en compagnon, `use X --here` avec `branch:` vide refuse (branche officielle introuvable, AC-18), spec intacte. Écarté : rattacher sans écrire `branch:`.

## 2026-12-16 : tranche 7, implémentation du compagnon et vérification de surapprentissage (OD28 à OD30)
- Implémentation : module pur `lib/pointer-companion.mjs` (branche officielle du compagnon dans la forme de `readOfficialBranch`, refus propres au compagnon) ; `readCompanionOfficial` (`lib/cli/pointer-official.mjs`) lit `b`, `r/b`, retard, divergence et refs écartées dans le projet, `branch:` dans le compagnon ; en compagnon, `official.commit` est la pointe de `b` (la plus avancée de `b` et `r/b`), ce qui réutilise `ancestryFacts` et `destinationOf`. Écarté : un calcul de contenance séparé pour le compagnon.
- `officialRuleApplies` garde son paramètre `companion` (test figé `pointer.test.mjs:350`) ; les CLI de `use` et `move` ne le passent plus. Divergence `b`/`r/b` refusée par `move` seulement : AC-26 ne renvoie pas à AC-7 (remplacé par RB3 ci-dessous : contraire à l'ADR 0050).
- OD28 (décision de l'utilisateur) : en compagnon, `move` (avec ou sans cible) refuse quand la branche déclarée n'existe que sur une ref distante écartée, en citant la ref et `git branch --track`, comme `use` (TR23) et OD25. Écarté : avertir seulement (le code de l'ancienne branche peut manquer à la nouvelle) ; ne rien faire (échec silencieux).
- OD29 (correction directe) : refus de divergence propre au compagnon, qui parle des branches du projet et non de « versions de X ».
- OD30 (décision de l'utilisateur) : corriger seulement le commentaire d'`officialRuleApplies` ; retirer le paramètre `companion` à la prochaine réouverture de `pointer.test.mjs` (suite au bilan). Écarté : modifier le test figé maintenant ; ne rien faire (commentaire faux, piège pour un futur appelant).
- Tests d'OD28 et OD29 (réouverture) : `pointer-companion.test.mjs` scindé (sinon plus de 400 lignes) : `move` dans `pointer-companion-move.test.mjs`, déplacement à l'identique ; corrections directes de la relecture : TR27 (cible existante refusée elle aussi), TR28 (le refus ne propose pas `/atelier:move`).
- D1 (décision de l'utilisateur) : utilitaires partagés par les deux fichiers déplacés à l'identique dans `test/helpers-pointer-companion.mjs`, comme `helpers-move.mjs`. Écarté : `helpers-companion.mjs` (importé par une trentaine de fichiers, grossirait d'utilitaires propres à `pointer`) ; copies (divergeraient). Les imports devenus inutiles de `pointer-companion.test.mjs` se nettoieront à sa prochaine réouverture.
- Implémentation d'OD28 : refus placé juste après le refus « branche par défaut », avant arbre propre, worktree et refus de cible (même ordre que `use`). Écarté : après les refus de cible (même message pour des raisons différentes selon la cible).
- OD31 (correction directe, relance de la vérification de surapprentissage) : en compagnon, `move` rend le refus de `use` (branche officielle introuvable, refs écartées, `git branch --track`) au lieu de « X n'existe que sur des refs distantes écartées », faux quand X vit dans le compagnon.

## 2026-12-16 : revue 1, tranche 7 (RB3, RD20, RD21)
- RB3 (décision de l'utilisateur) : en compagnon, `use` et `use --here` refusent aussi quand `b` et `r/b` ont divergé dans le projet, comme `move` et comme hors compagnon (ADR 0050 : pointe divergente, aucune commande soumise à la règle n'agit avant la fusion). Écarté : un ADR remplaçant 0050 pour limiter ce refus à `move`.
- RD20 (correction directe) : en compagnon, un identifiant absent du compagnon reçoit un refus propre (vérifier l'identifiant ou mettre à jour le compagnon), sans le conseil « git fetch » qui ne ramène rien du compagnon.
- RD21 (décision de l'utilisateur) : en compagnon, l'avertissement et l'entrée de `decisions.md` de `move` disent que `b` existe encore dans le projet, sans « en-tête périmé » ni `/atelier:branches` (indisponible en compagnon). Écarté : corriger le seul avertissement (phrase fausse versionnée) ; ne rien faire.
- Tests de la revue 1 (réouverture) : RB3, RD20, RD21, renforcés par les corrections directes de la relecture des tests TR29 (remède de fusion dans le refus de divergence), TR30 (`--here` sur `b` divergée), TR31 (identifiant inconnu avec `--here` et avec cible), TR32 (assertions de RD21 sur une même ligne, tout « périmé » exclu), TR33 (chemin introuvable : aucun « existe encore »). Imports inutiles de `pointer-companion.test.mjs` retirés (D1).

## 2026-12-16 : tranche 8, skills `use`, `move` et `new`
- `move` demande la raison une seule fois, avant le premier lancement, et seulement si elle manque ; sans raison donnée, la commande se lance sans `--reason`. Sujet de commit `move branch`, sur le modèle de `use branch`.
- `new` : des actions rendues par `atelier use` sur un chantier neuf sont une erreur, rapportée sans les lancer (un chantier neuf se rattache à la branche courante qu'on vient de choisir). Écarté : les lancer comme `use`.
- `move` en compagnon : le compagnon est poussé par `atelier commit-docs`, la branche du projet toujours selon `atelier remote --json`, sans juger elle-même si elle est neuve ou avancée (ADR 0026).

## 2026-12-17 : revue 1, tranche 8 (RB4, RD22 à RD29)
- RB4 (décision de l'utilisateur) : `/atelier:plan` écrit la branche d'intégration d'un EPIC par `atelier move` (la commande qui change `branch:`, ADR 0050), plus par `use`, qui ne réécrit plus un `branch:` rempli et renverrait vers l'ancienne branche. Amendement d'AC-29 et du §3 à suivre. Écarté : ne rien faire (`plan` cassé pour un EPIC écrit hors de `epic/…`).
- RD22 (décision de l'utilisateur) : `/atelier:close` s'arrête si `use` rend une bascule (chantier mené en fork) et renvoie à la fusion du fork ou à `/atelier:move`. Écarté : lancer la bascule (clôture sur une branche sans le code du fork) ; ne rien faire.
- RD23 (décision de l'utilisateur) : `/atelier:move` n'est invocable que par l'utilisateur (`disable-model-invocation: true`), comme `sign`, `close`, `adr` : c'est une décision d'équipe, et son entrée de `decisions.md` ne porte pas `(Claude)`. Lancée par l'agent depuis `/atelier:plan` pour la branche d'intégration d'un EPIC (RB4), elle ne le porte pas non plus : `integration_branch: yes` est un choix signé par l'utilisateur. Écarté : invocable avec accord exigé en prose ; ne rien faire.
- RD29 (décision de l'utilisateur) : en compagnon, `move` pousse la branche du projet avant de commiter et pousser le compagnon, pour que le compagnon ne nomme pas une branche non publiée ; si le push du projet a échoué ou n'a pas eu lieu, la skill le dit avant de commiter le compagnon. Écarté : garder l'ordre en durcissant le message d'échec.
- RD24 à RD28 (corrections directes) : `move` respecte `spec.commit` ; chemins après le refus « déjà la branche officielle » ; push de `use` conditionné à ce qui a été commité ; arguments git entre apostrophes (renvoi de la revue 1 de la tranche 1) ; cas `default-branch` de `move` dit impossible.

## 2026-12-17 : revue 2, tranche 8 (RD30, RD31)
- RD30 (décision de l'utilisateur) : `/atelier:plan` écrit elle-même la recette de `move` pour la branche d'intégration d'un EPIC (actions et relance, `spec.commit`, `atelier commit-docs <ID> 'move branch'` avec la spec et `decisions.md`, push selon `/atelier:use` §3, push du projet d'abord en compagnon), au lieu de renvoyer aux sections de `/atelier:move`, que l'agent ne charge plus depuis RD23. Écarté : renvoyer au fichier `skills/move/SKILL.md` (lecture hors du mécanisme des skills) ; ne rien faire (commit improvisé dans le cas que RB4 répare).
- RD31 (correction directe) : `move` §3 ne promet plus que le compagnon « ne doit jamais » nommer une branche non publiée, puisqu'il le commite quand le push du projet a échoué (en le disant).

## 2026-12-17 (Claude) : tranche 9, site
- `site/projet/compagnon.md` reçoit une section « Changer de branche en compagnon » (branche officielle lue dans la spec du compagnon, refus sur divergence, `move` qui pousse le projet avant le compagnon, chantier absent du compagnon), hors des pages du plan : la spec y impose un comportement propre (AC-26 à AC-28) que la page taisait. Plan mis à jour. Écarté : s'en tenir aux pages du plan.
- Limite « Dépôt superficiel » de `site/reference/limites.md` rédigée d'après le risque du plan (la spec n'en parle pas), avec le remède `git fetch --unshallow`, celui que la CLI donne déjà (`mergeBaseMissingMessage`). Écarté : la limite sans remède.
- Le site décrit les actions de `use` et `move` sans détailler les commandes git rendues : elles dépendent du cas et la CLI les donne.


## 2026-12-17 (Claude) : revue 1, tranche 9 (RD32 à RD39)
- RD32 à RD39 en corrections directes : `use` sans fast-forward (seuls `--here` et `move` en rendent), listes de refus et d'avertissements de `use` et `move` alignées sur la CLI, fork documenté (bandeau, `workItem.fork`), `/atelier:plan` lance la commande `atelier move` et non la skill, ordre des pushes de `move` en compagnon, trois coûts de l'ADR 0050 ajoutés aux limites, verdict « gardée » de `/atelier:branches` précisé.
- Corrigés en même temps, d'après les informations de la revue : `site/cycle/conception.md` (branche d'un EPIC à branche d'intégration par `atelier move`), lecteurs d'`atelier remote` (`/atelier:move`), ambiguïté de `site/cycle/intention.md`, et l'avertissement obsolète « ancienne branche qui existe encore » de la skill `use`. Les refus de `move` sont regroupés par nature dans `commandes.md`, pas dans l'ordre d'évaluation du code.
- Reporté au bilan : les templates de spec taisent `move` (« `branch:` rempli par `atelier use` »).

## 2026-12-17 (Claude) : revue 2, tranche 9 (RD40, RD41)
- RD40 et RD41 en corrections directes : `move` refuse un `--reason` sans valeur, pas une raison vide (AC-20) ; phrase de `--here` replacée dans `site/fondations/chantier.md`. Avec eux, `site/cycle/intention.md` précise que la spec n'est pas poussée sur la branche par défaut.

## 2026-12-17 : revue 1 du chantier (RD42 à RD49)
- RD48 (décision de l'utilisateur) : fusionner `origin/main` dans la branche avant de finaliser la revue du chantier (9 PR de retard, 5 conflits), puis relancer la revue sur la fusion. Le §7 de `skills/plan/SKILL.md` garde la recette `move` (RB4, RD30) et reprend la « Fin d'étape » de `main`. Écarté : fusionner à la clôture (revue du chantier périmée, à refaire) ; rebaser (les commits revus de `review.md` cessent d'être des ancêtres, ADR 0007).
- RD49 (décision de l'utilisateur) : les sections `use` et `move` de `test/helpers.mjs` vont dans `test/helpers-pointer.mjs`, sous des titres de domaine, pour que `helpers.mjs` reste sous 400 lignes après la fusion ; seuls les imports des tests figés changent, aucune assertion, par réouverture des tests. Écarté : ne déplacer que `decisionsPathOf` et `decisionsOf` (395 lignes, au bord du seuil) ; accepter 401 lignes.
- Corrections directes : RD42 (`parseWorktrees` importé de `lib/common.mjs`, `worktree list -z`, rendus nécessaires par la fusion), RD43 (`list` et le site : un chantier se déplace par `/atelier:move`), RD44 (commentaire de `withoutRemote`), RD45 (`use` et `move` détectent le compagnon par `config.mode`), RD46 (`move` donne le remède des refs écartées par `discardedCause`), RD47 (version mineure montée après la fusion).
