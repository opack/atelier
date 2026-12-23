# Décisions : FEAT-114 Monter la version à la clôture

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.
Une entrée écrite par l'IA sans accord de l'utilisateur, à tout niveau de supervision, porte `(Claude)` après la date : `## AAAA-MM-JJ (Claude) : …` ; une entrée sans ce marqueur porte un accord humain.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-10 : la version se monte après le verdict « accepté » et un `close-check` vert, juste avant `set-status done`
- Contexte : il faut monter quand plus rien du chantier ne s'écrira ensuite ; le bilan est généré et relu avant le verdict, sans discussion après (Didier).
- Écarté : monter avant le bilan, parce qu'un verdict « refusé » rouvrirait le chantier avec une version déjà montée.
- Écarté (SD1 de la relecture) : monter avant `close-check`, parce qu'une relance après un refus de `close-check` monterait deux fois.
- Conséquence : le bilan ne cite pas la nouvelle version ; elle se lit dans le commit de montée.

## 2026-12-10 : la fusion avant la clôture est bloquée par une commande de CI, `atelier check-merge`
- Contexte : une fusion avant `/atelier:close` a déjà produit des secondes PR ; mieux vaut prévenir le probable (Didier).
- Écarté : un simple avertissement de `/atelier:status` ou du bandeau, parce qu'il ne retient pas une fusion faite depuis GitHub.
- Conséquence : une PR de documents seuls (spec, plan d'un EPIC) passe ; une PR de code sans chantier, ou d'un chantier `abandoned`, échoue (SB3, SD9) ; « un chantier = une PR » reste une bonne pratique proposée sur le site, non imposée.
- Pas d'ADR propre (SD10) : la règle « clôturer avant de fusionner » est déjà une conséquence de l'ADR 0007, reprise par l'ADR 0045 ; `check-merge` l'applique.

## 2026-12-10 : la montée de version d'un EPIC à branche d'intégration est hors périmètre
- Contexte : ses enfants fusionnent du code dans la branche d'intégration et suivent la règle commune.
- Conséquence : à rouvrir si un cas réel le demande.

## 2026-12-10 : le commit de montée a pour sujet `chore(release): [<ID>] <version>`
- Conséquence : construit par `atelier conventions commit chore release <ID> '<version>'`.

## 2026-12-10 : TDD oui
- Contexte : neutralité du commit de version, `bump-version` et `check-merge` se décrivent en paires entrée / sortie.

## 2026-12-10 : une montée de version déclarée ne périme pas la revue
- Contexte : la montée après la revue périme la revue (ADR 0007), et les chantiers parallèles obligent à remonter le numéro.
- Écarté : exempter les fichiers de version en entier, ou les commits marqués par atelier sans regarder leur contenu.
- Relecture : SB1 (l'ADR 0045 remplace l'ADR 0007 et en reprend les règles), SB2 (neutralité définie par lignes appariées et numéro de version).
- Portée : projet, ADR 0045

## 2026-12-10 : relecture de la spec, tous les points corrigés (accord de Didier)
- SB3 : `check-merge --base <ref>`, base fournie par la CI ; chantiers jugés par leur dossier modifié dans la PR. SD2 : arbre déjà modifié. SD3 : ni SPIKE ni EPIC. SD4 : remontée après `done`. SD5 : `bump-version` porte la règle (politique, absence de clé). SD6 : validation de la clé, jamais dans les hooks. SD7 : étape CI sur les PR, indicative vers `epic/**`. SD8 : FEAT-114 monte sa version (`minor`) par la CLI de sa branche. SD11 : exclusion limitée au jugement de la revue. SD12 : pages du site nommées dans AC-16.

## 2026-12-10 : seconde relecture de la spec, tous les points corrigés (accord de Didier)
- SB4 : `check-merge` exige au moins un chantier `done` ; un non-EPIC `signed` fait échouer ; `draft` et `abandoned` qui accompagnent un `done` ignorés ; EPIC jugé seulement s'il a une branche d'intégration autre que la base (cas réel : TEC-75 écrit dans le `decisions.md` d'EPIC-55).
- SB5 : l'ADR 0045 reprend les cas de repli de l'ADR 0007, ses chantiers d'origine et l'alternative de TEC-3.
- SD13 : `bump-version` répond « déjà montée » avant `done`. SD14 : validation partout où la revue est jugée, erreur signalée hors hooks. SD15 : `--base origin/${{ github.base_ref }}`. SD16 : seconde PR qui touche le dossier du chantier `done`.

## 2026-12-23 : relecture de l'ADR 0045, tous les points corrigés (accord de l'utilisateur)
- AB1 : la montée d'une dépendance dans un fichier déclaré passe pour neutre ; risque accepté et écrit dans l'ADR, avec le conseil de déclarer un fichier sans dépendances. Écarté : ne rendre neutre que la version du projet en vérifiant aussi l'origine `bump-version` du commit, parce qu'aucun cas réel ne justifie ce concept de plus.
- AD1 : le titre porte la règle principale et l'exception. AD2 : un commit de fusion n'est jamais une montée de version. AD3 : « sans nouvelle revue » sauf conflit avant la clôture. AD4 : définition du commit revu et contrôle des commits revus des enfants d'un EPIC repris de l'ADR 0007.
- Conséquence : la spec est à amender (limite AB1 dans AC-16, commit de fusion AD2 dans la règle de neutralité et ses critères).

## 2026-12-23 : ADR 0045 acceptée par Claude

## 2026-12-23 : plan en cinq tranches, instantané de l'arbre par index séparé
- Contexte : le planner proposait huit tranches ; l'utilisateur les a trouvées trop nombreuses.
- Écarté : huit tranches, parce que la clé `version` seule est trop mince et que la skill, ce dépôt et le site ne portent pas de logique ; quatre tranches (fusionner les deux de `bump-version`), parce que la restauration des fichiers mérite une revue courte.
- Écarté : `git status` et empreintes (esquisse du §3 de la spec), parce qu'il faudrait en plus garder le contenu des fichiers déjà modifiés.
- Conséquence : la tranche 5 (prose, configuration, site) est sans TDD, en écart au `tdd: yes` de la spec.

## 2026-12-23 : manques de la spec relevés à la conception
- M1 et M2 : amendement à faire avant la tranche 4. Un EPIC à branche d'intégration jugé par `check-merge` et encore `signed` fait échouer ; la spec cite les ADR en vigueur (0039, 0041, 0045) et dit pourquoi le statut se lit dans `HEAD` (une PR se juge sur ses commits).
- M3 : une clé `version` invalide est un avertissement de `close-check`, pas un refus. Écarté : refuser, parce qu'un `SPIKE` ou un `EPIC` n'a rien à monter.
- M4 : `bump-version` refuse sur un chantier `draft` ou `abandoned`.
- M5 : si une nouvelle revue suit la montée, une relance de la clôture peut monter deux fois. Accepté : un numéro est sauté ; limite documentée sur le site.
- M6 : deux chantiers parallèles montés du même cran livrent le même numéro sans conflit de fusion. Hors de ce chantier ; à inscrire en suite au bilan (`check-merge` pourrait avertir quand aucun fichier de `files` ne figure dans le diff net).

## 2026-12-23 : tests de la tranche 1 complétés après leur relecture (accord de l'utilisateur)
- Contexte : `test-reviewer` a relevé un trou dans les tests d'AC-1 et un dans ceux d'AC-10.
- AC-1 : `close-check` nomme la clé `version` fautive aussi quand il refuse une revue périmée, pas seulement quand il accepte. Écarté : ne le vérifier que sur une revue à jour, parce que la clé invalide est alors la cause du refus.
- AC-10 : un fichier déclaré que git traite comme binaire n'est jamais neutre, modifié seul ou avec la version. Écarté : laisser ce cas à la seule revue du code.

## 2026-12-23 : lecture de la clé `version` et du diff, tranche 1 (accord de l'utilisateur)
- `version.files` refuse aussi un chemin avec `\`, ou un segment vide ou `.` (`./package.json`, `a//b`). Écarté : les accepter ou les normaliser, parce qu'ils ne correspondent à aucun chemin listé par git et que la montée serait jugée non neutre sans explication.
- Seuls `*` et `?` comptent comme motif. Écarté : refuser aussi `[ ]` et `{ }`, valides dans un nom de fichier littéral. Conséquence : `bump-version` (tranche 2) doit passer ces chemins à git sans interprétation.
- Le diff est lu octet par octet (latin1). Écarté : UTF-8, parce que deux octets invalides différents s'y lisent pareil. Conséquence : convertir le texte du refus avant de l'afficher (tranche 2).
- Les numéros de version sont comparés entiers, préversion comprise. Écarté : remplacer du texte par du texte, plus permissif.
- `.claude/` et le dossier des chantiers sont refusés dans `files` en compagnon aussi. Écarté : une règle propre au compagnon, faute de cas réel.

## 2026-12-23 : OD2, un numéro suivi d'un suffixe est lu comme une préversion ; limite documentée, code inchangé
- Contexte : `outil-1.2.3-linux.tgz` se lit `1.2.3-linux.tgz` : une vraie montée qui change aussi ce nom périme la revue, et changer le seul suffixe passe pour neutre.
- Écarté : affiner la règle et amender la spec, parce que la correction pèse plus que le problème, sans cas réel connu ; ne rien faire, parce qu'un projet concerné devrait le comprendre seul.
- Conséquence : une phrase dans `reference/limites.md` en tranche 5.

## 2026-12-23 : OD1, test ajouté (accord de l'utilisateur)
- Contexte : aucun test ne vérifie que les commits de la branche par défaut sont exclus quand ils changent un fichier déclaré ; le code est juste.
- Conséquence : tests rouverts pour ajouter ce seul cas, sans toucher aux assertions existantes.

## 2026-12-23 : écart au plan, `lib/slices.mjs` touché en tranche 1
- Contexte : le découpage du `git log` en commits (hash, parents, fichiers) est une fonction pure ; elle va donc dans `lib/slices.mjs` à côté de `commitsOfLog`, et non dans `lib/cli/slices.mjs` seul (ADR 0026).

## 2026-12-23 : `bump-version` ne restaure rien quand la commande du projet a commité elle-même (accord de l'utilisateur)
- Contexte : le plan demande de nommer ce commit sans réécrire l'historique (cas de `npm version`), sans dire ce que devient l'arbre.
- Écarté : restaurer les fichiers, parce que l'ancienne version réapparaîtrait en modification non commitée par-dessus le commit ; ne rien décider, parce qu'aucun test ne signalerait un changement.
- Conséquence : l'arbre reste tel que la commande l'a laissé ; un test de la tranche 2 le vérifie.

## 2026-12-23 : `bump-version`, instantané et restauration, tranche 2
- L'index séparé `.atelier/bump-index` part d'une copie de l'index réel. Écarté : un index vide, comme pour les contrôles, parce qu'il ne verrait pas les fichiers suivis mais ignorés par git.
- L'index réel est sauvegardé octet pour octet et réécrit après la commande du projet. Écarté : `git reset` sur les chemins touchés, parce qu'il perd les conflits et les ajouts d'intention.
- Seuls les chemins touchés sont restaurés, depuis l'arbre d'avant. Écarté : restaurer tout l'arbre, parce qu'une modification faite pendant la montée serait écrasée.
- Un `commitFormat` invalide est refusé avant de lancer la commande du projet.

## 2026-12-23 : surapprentissage de la tranche 2, corrections directes
- OD3, corrigé : un fichier déclaré renommé dans l'index compte comme déjà modifié (AC-5) ; vérifié à la main, sans test ajouté, parce que le cas est rare et l'échec visible.
- OD4, corrigé : `.atelier/bump-index` est gardé et réécrit à chaque lancement, comme `gate-index`. Écarté : le nettoyer en `finally`, parce que `process.exit` le saute sur un refus.
- OD5, test ajouté : une commande qui change aussi un fichier suivi mais ignoré par git (`dist/` versionné) est refusée ; sans ce test, la régression passerait en annonçant un succès.

## 2026-12-23 : OD6, une restauration impossible sort en erreur sans plus (accord de l'utilisateur)
- Contexte : une commande de montée qui crée un dépôt git imbriqué, ou remplace un fichier par un dossier, fait échouer l'instantané ou la restauration ; l'arbre reste modifié.
- Écarté : un message plus clair, ou restaurer tout l'arbre, parce qu'aucun cas réel n'est connu et que l'échec est visible.

## 2026-12-23 : OD7, un fichier ajouté au commit de montée par un hook git du projet ; limite documentée (accord de l'utilisateur)
- Contexte : un `pre-commit` qui indexe un fichier régénéré l'ajoute au commit de montée, et `bump-version` annonce un succès.
- Écarté : relire le commit et sortir en erreur, parce que la correction pèse plus que le problème sans cas réel connu.
- Conséquence : une phrase dans `reference/limites.md` en tranche 5. Avant `done`, la revue devient périmée ; après `done`, rien ne le signale.

## 2026-12-23 : comportement de `bump-version` fixé à l'écriture des tests de la tranche 3 (accord de l'utilisateur)
- Une clé `version` invalide fait refuser `bump-version` même quand il n'y a rien à monter (`SPIKE` ou `EPIC` sans argument, `none`) : AC-1 à la lettre. Écarté : laisser « rien à monter » l'emporter, comme l'avertissement de `close-check` (M3), parce que le cas est rare, l'échec visible, et qu'il faudrait amender AC-1.
- « Déjà montée » se juge au contenu du commit (neutre), pas à son sujet : une montée faite à la main après la revue compte ; test ajouté. Écarté : tester aussi la montée faite avant la revue, parce que M5 l'accepte comme une limite.
- Une montée reçue de la branche par défaut par fusion ne compte pas comme celle du chantier : il monte son propre numéro. Écarté : répondre « déjà montée », parce que le chantier pourrait fusionner sans nouveau numéro.
- Sans argument sur un chantier `done`, la politique s'applique (§2). Écarté : exiger un niveau, parce que c'est une règle de plus et que la montée en trop reste un commit visible.

## 2026-12-23 : décision de `bump-version`, tranche 3
- Ordre des contrôles : argument inconnu, clé invalide, statut `draft` ou `abandoned`, type `SPIKE` ou `EPIC`, clé absente, `none`. Conséquence : un `draft` ou un `abandoned` est refusé même avec `none`.
- `none` sur un `SPIKE` ou un `EPIC` répond « rien à monter ». Écarté : refuser, parce que `none` n'est pas un niveau.
- « Déjà montée » relit les commits avec les briques de la revue, sans appeler `reviewFacts`. Écarté : l'appeler, parce que `review.mjs` importe déjà ce module (cycle d'import).
- Un commit revu qui n'est plus un ancêtre de `HEAD` compte comme absent : la montée a lieu. La revue est alors périmée de toute façon.
- Avec plusieurs commits neutres depuis la revue, la version annoncée est celle du plus récent.

## 2026-12-23 : surapprentissage de la tranche 3, corrections directes
- OD8, test ajouté : une montée reçue de la branche d'intégration d'un EPIC ne compte pas comme celle de l'enfant.
- OD9, test ajouté : une clé invalide fait refuser aussi avec `none` et sur un `SPIKE` sans argument ; sans argument sur un chantier `done`, la politique s'applique.

## 2026-12-23 : OD10, « déjà montée » se déclenche sur tout commit neutre ; limite documentée (accord de l'utilisateur)
- Contexte : après la revue, une montée annulée par `git revert`, ou une dépendance montée dans un fichier déclaré, font répondre « déjà montée » sans rien monter.
- Écarté : gérer le revert, parce qu'il faudrait amender la spec pour un cas rare, contournable par `git reset`.
- Conséquence : une phrase dans `reference/limites.md` en tranche 5.

## 2026-12-23 : comportement de `check-merge` fixé à l'écriture des tests de la tranche 4 (accord de l'utilisateur)
- D1 : sans `--base`, ou avec `--base` sans valeur, la commande refuse (code non nul) et donne l'usage. Écarté : prendre la branche par défaut, parce qu'une PR vers `epic/**` serait jugée sur la mauvaise base sans le dire.
- D2 : un dossier de chantier modifié par la PR mais absent de `HEAD` (renommé ou supprimé) est ignoré, sans test. Écarté : le compter comme non clos, parce que renommer un dossier déjà fusionné bloquerait une PR en règle.

## 2026-12-23 : tests de la tranche 4 complétés après leur relecture (accord de l'utilisateur)
- U1 : du code accompagné du seul dossier d'un EPIC `done` sans branche d'intégration est refusé comme « code sans chantier ». Écarté : laisser ce cas à la revue du code, parce que l'erreur serait silencieuse.
- U2 : une PR sans code ni chantier jugé (ADR seul, plan d'un EPIC) est acceptée. Écarté : s'en tenir au test qui mélange ces fichiers avec des chantiers jugés, parce qu'il ne le prouve pas.

## 2026-12-23 (Claude) : jugement de `check-merge`, tranche 4
- La base est reconnue comme branche d'intégration par son nom (`epic/<dossier>`, avec ou sans préfixe de remote). Écarté : résoudre le remote par git, qui demande plus de code pour le même résultat. Conséquence : `--base` attend un nom de branche ; avec un hash, l'EPIC ouvert est jugé et la PR d'un enfant est refusée. À dire sur le site en tranche 5.
- Une montée de version compte comme du code de la PR. Écarté : l'exclure, parce que l'exception de l'ADR 0045 ne vaut que pour le jugement de la revue.
- S'il y a un chantier `signed`, le refus ne nomme que les `signed` ; sinon, sans aucun `done`, il nomme tous les chantiers jugés avec leur statut.
- Pas de message propre au mode compagnon, hors périmètre de la spec.

## 2026-12-23 (Claude) : skill `close`, CI et site, tranche 5
- `check-merge` tourne dans le job `tests`, après le contrôle du résultat de la suite. Écarté : un job séparé, qui ne serait pas obligatoire pour fusionner et que la spec ne demande pas.
- La skill `close` rappelle les valeurs admises et passe l'argument à la CLI sans le juger. Écarté : refuser une valeur inconnue dès le départ, parce que la règle existerait en double.
- `reference/limites.md` décrit aussi la double montée après une nouvelle revue (M5), le même numéro livré par deux chantiers parallèles (M6) et la restauration impossible (OD6), que le plan ne listait pas. La suite de M6 reste à inscrire au bilan.
- L'exemple du site utilise `npm version`, plus parlant pour un autre projet que le script de ce dépôt.
- Aucun test ajouté : la tranche ne contient pas de logique.

## 2026-12-23 (Claude) : remontée avec conflit par `git merge -X theirs` (RD7)
- Écart au plan : la recette abandonne la fusion et la relance avec `-X theirs`, seulement si le conflit ne porte que sur la ligne de version.
- Écarté : `git checkout --theirs`, parce qu'il prend le fichier entier et efface sans bruit une autre modification du chantier.

## 2026-12-23 : fusion de `main` avant la revue du chantier
- `main` avait 10 commits d'avance et sept fichiers en conflit : l'utilisateur choisit de fusionner avant la revue du chantier (cea5fe5), pour qu'elle relise aussi les résolutions.
- Écarté : faire la revue d'abord, parce que la fusion en conflit l'aurait périmée.

## 2026-12-23 (Claude) : un seul lecteur du log par commit
- FEAT-114 lisait le hash et les parents de chaque commit, `main` (FIX-130) son sujet. La fusion garde une seule fonction, `codeCommitsWithFilesSince`, qui rend `{ hash, parents, subject, files }`.
- Écarté : garder les deux fonctions, parce qu'elles lisent le même log avec le même analyseur.

## 2026-12-23 : remontée depuis un clone neuf documentée, sans code (RD12)
- Dans un clone neuf, un chantier `done` n'est pas actif et `/atelier:use` le refuse : `bump-version` ne peut pas remonter la version. L'utilisateur choisit de documenter la sortie dans la skill `close` et sur le site : lancer `version.command`, puis commiter les seuls `version.files`.
- Écarté : faire retrouver le chantier clos par `bump-version`, trop lourd (code, tests rouverts, amendement) pour un échec visible et contournable.
