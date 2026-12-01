# Décisions : FEAT-46 Chantier actif par pointeur

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-11-30 : un domaine `pointer` dès le départ
- Contexte : la résolution, `use` et le message commun forment un ensemble cohérent ; `lib/cli/identifiers.mjs` mêle déjà dossiers, identifiants et chantier actif.
- Écarté : tout garder dans `identifiers` et scinder au-delà de 400 lignes, parce que la règle de scission imposerait `identifiers-pointer.mjs` pour un domaine qui n'est pas un sous-domaine des identifiants.
- Conséquence : `lib/pointer.mjs`, `lib/cli/pointer.mjs`, `test/pointer.test.mjs` ; `activeWorkItem` reste exporté par `lib/cli/identifiers.mjs` et délègue.

## 2026-11-30 : tests existants migrés par les helpers
- Contexte : une quarantaine de tests créent un dépôt sur `feat/FEAT-…` et comptent sur la déduction par nom de branche, retirée en tranche 1.
- Écarté : retoucher chaque test, parce que le diff serait long à relire sans rien apporter.
- Conséquence : `makeSlicedRepository` et `makeWorkItemsRepository` écrivent `branch:` dans les specs créées sur une branche ; les tests de TEC-6 sont supprimés.

## 2026-11-30 : `branch:` de la spec de FEAT-46 écrit à la main
- Contexte : la commande `atelier use` n'existe qu'à partir de la tranche 3.
- Écarté : attendre la tranche 3, parce que le chantier doit rester reconnu par le repli dès la tranche 1.
- Conséquence : exception d'amorçage, unique ; ensuite `branch:` ne s'écrit que par `atelier use`.

## 2026-11-30 : tranche 1, choix de l'implémentation
- Contexte : implémentation de la résolution (domaine `pointer`).
- Choix : l'identifiant d'un chantier vient du nom de son dossier (comme `readWorkItem`), pas du champ `id` de l'en-tête ; `CLOSED_STATUSES` (`lib/relations.mjs`) dit ce qui est clos ; un EPIC est exclu du repli sauf `integration_branch: yes` ; HEAD détachée ou branche vide : aucun chantier actif.
- Conséquence : `activeWorkItem` garde sa forme `{ branch, workItem, source }` et ajoute `candidates`, exposé par la tranche 2.

## 2026-11-30 : points de surapprentissage de la tranche 1
- OB1 (chantier clos pointé non rendu avec plusieurs candidats), OD2 (valeur non textuelle du pointeur retirée sans avertissement), OD3 (contrat de `candidates`), OD8 (message « traité comme vide » alors que les entrées valides sont gardées) : corrigés ; OD6 (cas de résolution non testés) : tests rouverts et complétés (839e14e).
- OD1 (avertissement « pointeur illisible » invisible depuis la garde : le stderr d'un hook n'est montré à personne) : reporté à la tranche 2, où le hook de démarrage le signale.
- OD4 (un EPIC sans `type:` dans l'en-tête devient candidat du repli) : écarté, seule une spec éditée à la main le produit ; limite connue.
- OD5 (toutes les specs relues à chaque résolution, alors que le §6 parle d'un repli lu seulement sans entrée utilisable) : écarté, quelques millisecondes pour une cinquantaine de specs, loin du délai de 10 s du hook.
- OD7 (`workItemIdFromText` sans appelant dans `lib/`) : laissé, encore utilisé par les helpers de test.

## 2026-11-30 : pointeur en partie invalide, entrées valides gardées
- Contexte : la spec (§2) traite un pointeur illisible comme vide, sans prévoir un pointeur lisible dont seules certaines entrées sont invalides (revue 1, RD3).
- Écarté : tout ignorer dès qu'une entrée est invalide, parce qu'une entrée abîmée d'une autre branche ferait perdre le chantier actif de toutes les branches.
- Conséquence : un fichier illisible (lecture, JSON, contenu qui n'est pas un objet) est traité comme vide ; sinon seules les entrées invalides sont ignorées, avec l'avertissement « contient des entrées invalides, ignorées ».

## 2026-11-30 : tranche 2, choix et points de surapprentissage
- Choix : `noActiveWorkItemMessage(candidates)` (`lib/pointer.mjs`) est l'unique message « aucun chantier actif » ; `nextStep` y délègue (OD9), donc garde, commandes, `status` et démarrage disent la même chose. `unattachedWorkItems` reprend les prédicats du repli (clos, EPIC sans branche d'intégration). Le hook de démarrage écrit sur stdout l'avertissement du pointeur (OD1 de la tranche 1).
- OD10 (« à rattacher à celle-ci » poussait à rattacher à la branche courante, même `main`) : reformulé ; OD11 (en HEAD détachée, le démarrage proposait `use`, refusé) : aucune liste dans ce cas ; corrigés.
- OD12 (aucun test ne vérifie l'absence de la liste quand un chantier est actif) : reporté aux tests de la tranche 3.
- OD13 : majuscule de « Aucun » après « atelier : » gardée, le test AC-4 exige le message mot pour mot dans la garde ; double lecture du pointeur au démarrage acceptée (quelques millisecondes).

## 2026-11-30 : tranche 3, choix et points de surapprentissage
- Choix : `atelier use` dans `lib/cli/pointer-use.mjs` (sous-domaine `use` ; dans `cli/pointer.mjs`, cycle d'import avec `cli/identifiers.mjs`) ; décision pure `decideUse` ; `withBranchHeader` écrit `branch:` sans normaliser les fins de ligne ; prédicat `isOnBranch` et texte `DETACHED_HEAD` partagés (RD9, RD10) ; `nonCodePaths(config)` dans `lib/common.mjs` remplace trois copies.
- OB2 (nom de branche relu autrement dans l'en-tête : `#`, quote finale, ligne en double) : `use` relit la spec produite et refuse sans rien écrire ; test ajouté (tests rouverts, 7011b11).
- OD14 (dépôt sans commit annoncé comme HEAD détachée), OD15 (spec écrite avant le pointeur, erreur d'écriture rapportée), OD16 (au plus 5 fichiers cités), OD17 (dossier du chantier lu comme la résolution), OD18 (ligne `branch: … : commite la spec.` quand la valeur change, testée), OD19 (cohérence des textes, avertissement du pointeur aussi sur refus) : corrigés.
- OD20 : test du refus quand le chantier quitté est actif par le repli ajouté ; spec CRLF, `ignoreCase` des `freePaths` et fichier renommé vers le dossier des chantiers acceptés sans test (déjà traités ou marginaux). Écriture atomique du pointeur écartée : un `use` relancé répare.

## 2026-11-30 : tranche 4, choix et points de surapprentissage
- Choix : règles 1 et 3 de `chooseVersion` sur `branch:` ; une branche distante est comparée sans son premier segment (`origin/feat/x` → `feat/x`). Deux tests de FEAT-35 rouverts (7b57558) : leurs specs déclarent explicitement leur branche, l'intention reste.
- OD22 (doc de `chooseVersion` séparée de sa fonction) : corrigé.
- OD21 (titres de tests FEAT-35 « porte l'identifiant ») : reporté à la prochaine réouverture des tests ; OD23 (`site/reference/commandes.md` décrit le choix par identifiant) : reporté à la tranche 5 ; OD24 (remote dont le nom contient `/`) : écarté, cas marginal, coût d'un appel git de plus par `list`.
- Revue de la tranche 4 : RD13 (qui reprend OD21, titres FEAT-35 renommés) et RD14 (test de la règle 1 sur `feat/FEAT-53-x`, qui tue une lecture d'identifiant réintroduite) traités par une réouverture (cefe1b8) ; RD15 : `withoutRemote` dans `lib/common.mjs`, partagé par `use` et `list`.

## 2026-11-30 : tranche 5, choix
- `/atelier:use` décide du commit d'après `git status --porcelain -- <spec>` (RD12) ; sur la branche par défaut, il ne pousse jamais et le dit.
- `/atelier:new` §3 demande toujours s'il faut rester sur la branche courante (hors branche par défaut), puisque le nom de branche n'est plus lu ; §3.6 devient « Rattacher » par `atelier use`.
- Templates : `branch:` vide, commenté « rempli par `atelier use` ».
- Pas de test de consigne de skill : aucun n'existe à ce jour et la tranche est « TDD : non ».
- `site/reference/limites.md` : limites du pointeur, dont OD24 (remote avec `/`), plusieurs chantiers sur une même branche, squash ou rebase d'une branche imposée.
- Site : `npm run build` réussi.
- Revue de la tranche 5, RD16 à RD23 corrigés (consignes et site). Branche par défaut reconnue par `git symbolic-ref refs/remotes/<remote>/HEAD`, à défaut `main` puis `master` (référence absente des clones cloud) : `baseBranch` de `status` est la branche d'intégration pour un enfant d'EPIC. Branche d'intégration écrite `epic/<nom du dossier>` (ce que calcule `integrationBranchName`), aucune commande ne la donnant sans `--parent`.
- Revue éclair de la tranche 5 : RD24 (nom de la branche par défaut sans le préfixe du remote), RD25 (puce « squash ou rebase » retirée de limites.md : elle décrivait en fait un chantier clos qui reste désigné, devenu « Chantier clos toujours désigné » ; apostrophes), RD26 (démarrage : hors HEAD détachée, entrées invalides) corrigés.

## 2026-11-30 : questions Q1 à Q5 de la spec
- Retenues telles que proposées, confirmées par l'utilisateur avant la signature (2026-11-30) : Q1 skill `/atelier:use` en plus de la commande ; Q2 `branch:` à une valeur, remplacée par `use` ; Q3 HEAD détachée : aucun chantier actif, `use` refusé ; Q4 un chantier peut être mené sur la branche par défaut, « ne pas travailler sur main » devient une convention ; Q5 la skill commite `branch:` seulement quand il change, et pousse sauf sur la branche par défaut.

## 2026-11-30 : revue du chantier
- RD27 (`use` sensible à la casse de l'identifiant) : corrigé, même règle que `path` et `open`, test ajouté ; RD28 : exports `DETACHED_HEAD` et `UNKNOWN_BRANCH` retirés, `workItemIdFromText` reporté avec la scission de `test/helpers.mjs` (400 lignes) ; RD29 : `/atelier:close` vise la `baseBranch` lue avant `set-status done` ; RD31 : textes corrigés (garde, site, README) ; RD32 : cette entrée.
- RD30 (refus « clos » sans rappel des candidats) : reporté au bilan, la spec fixe ce message.
- Relance : RD33 (commentaire : `use` accepte aussi un slug, contrairement à `path`) et RD34 (`[<ID>]` du commit `use branch` en forme normalisée) corrigés.

## 2026-12-01 : bandeau d'état après la fusion de FEAT-44
- FEAT-44 fusionné avant FEAT-46 (décision de l'utilisateur) : son bandeau marquait « (déduit) » un chantier venu des commits, source que FEAT-46 retire. Amendement AC-20, accepté par l'utilisateur : aucune mention de source dans le bandeau (pointeur et `branch:` sont deux déclarations explicites), segment « plusieurs chantiers candidats » en avertissement quand `candidates` en compte au moins deux. Le test FEAT-44 AC-5 est retiré par réouverture ; AC-4 de FEAT-44 reste vrai.
- AC-20 rattaché à la tranche 5 et testé par réouverture pendant la revue du chantier, plutôt qu'une sixième tranche ouverte après la revue. Version 0.15.0 (0.14.0 prise par FEAT-44).
