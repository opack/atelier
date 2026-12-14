# Décisions : FEAT-89 Incohérences des chantiers dans atelier list

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui s'impose aux chantiers suivants (portée projet) devient un ADR proposé, créé au moment de la décision (pas à la clôture) par `atelier adr new <slug> '<titre>'` ; l'entrée porte la ligne `- Portée : projet, ADR NNNN`, et l'utilisateur l'accepte ou le rejette par `/atelier:adr NNNN` avant la clôture.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
- Portée : projet, ADR NNNN (seulement si la décision s'impose aux chantiers suivants)
-->

## 2026-12-09 : réponses au cadrage de la spec
- Contexte : trois questions ouvertes de la spec en brouillon, tranchées par Didier.
- `atelier list` sans option, quand des doublons existent : une ligne sur la sortie d'erreur renvoie à `atelier list --problems`. Écarté : le silence complet, parce qu'une collision d'identifiants passerait inaperçue ; l'avertissement détaillé actuel, parce que `--problems` le remplace.
- Un enfant qui déclare l'EPIC pour parent sans figurer au plan est une incohérence, pas une simple mention : FEAT-108 doit inscrire tout enfant qui se rattache à un EPIC dans la colonne « Chantier », en face de son lot. Écarté : une simple mention, parce que la colonne doit rendre le plan exhaustif.
- Un débrayage dont la branche n'est plus celle extraite dans son worktree est signalé comme les autres, avec la branche extraite en plus. Écarté : l'ignorer, parce qu'il redevient actif dès qu'on revient sur sa branche.

## 2026-12-09 : plan en 8 tranches, la famille du plan d'EPIC en dernier, sans scinder le chantier
- Contexte : proposition du planner, validée par Didier ; 8 tranches et 23 AC, les tranches 6 et 7 attendent la fusion de FEAT-108.
- Écarté : sortir la famille du plan d'EPIC dans un chantier à part, parce que FEAT-108 avance en parallèle et que les tranches 1 à 5 ne l'attendent pas ; une CLI qui lit le fichier du script pour la page, parce que la page cesserait d'être une fonction pure du modèle.
- Conséquence : amendement de la spec (problèmes du plan en codes, AC-22 hors des appels admis par l'ADR 0025, chemin d'un worktree en compagnon, enfants par `parentsOf`).

## 2026-12-09 : le JavaScript de la page est un module de lib/ sans import, partagé avec la CLI
- Contexte : premier JavaScript de la page (âge et arrêt jugés à l'affichage) ; le lot 7 (recherche) en ajoutera.
- Écarté : un script de page écrit à part, parce que la règle d'âge existerait en deux copies.
- Portée : projet, ADR 0034

## 2026-12-10 : l'ADR proposé passe de 0032 à 0034
- Contexte : 0032 est pris par FEAT-107, 0033 par TEC-83 (ADR 0023 : plus grand numéro vu, plus un).

## 2026-12-10 : tranche 1, doublons dans un module `lib/problems.mjs`
- Contexte : implémentation de la tranche 1 (AC-3 à AC-6).
- `duplicateProblems` vit dans un module neuf du domaine des incohérences. Écarté : l'ajouter à `relations.mjs`, parce qu'il dépasserait 400 lignes.
- Doublon de branche : la version montrée vient de `shownVersions` ; `declaredName` est exportée de `list-versions.mjs`. Écarté : exporter `chooseVersion`, pour ne pas élargir l'API de `list-versions`.
- OD2 (forme d'identifiant recopiée dans `problems.mjs`) : corrigé, `workItemNumber` exportée d'`identifiers.mjs`.
- OD3 (doc de l'index) : corrigé, `duplicateProblems` exige l'index brut, jamais un index projeté.
- OD1 (test trop faible : la règle « pas clos selon la version montrée » n'est pas départagée de « ignorer les versions closes » ni de « se taire dès qu'une version est close ») : reporté aux tests de la tranche 2, avec le cas d'une ancienne branche `done` et d'une branche montrée `signed`.
- OD4 (chantier re-rattaché par `/atelier:use` alors que l'ancienne branche existe : signalé en doublon de branche) : gardé, conforme à la spec, le signalement désigne une branche à supprimer ; à expliquer dans la skill ou le site en tranche 8.

## 2026-12-10 : tranche 2, une seule section `problems` pour `list --problems` et la vue d'ensemble
- Contexte : implémentation de la tranche 2 (AC-1, AC-2, AC-7).
- `problemsSection` et `formatProblems` vivent dans `lib/problems.mjs`, appelés par `list --problems` et par `overview`, sans calcul en double. Écarté : un module propre à la commande, parce que la section et son texte relèvent du domaine des incohérences.
- Les types de `stale`, `bypasses`, `epicPlans` et `warnings` restent `unknown[]`, à préciser dans les tranches 3, 4 et 6. Écarté : deviner leur forme dès maintenant.
- `--problems` est contrôlé avant `--ready` dans `parseListArguments`, pour que le refus nomme toujours `--problems`. La ligne de renvoi ne dépend que de la présence d'au moins un doublon, quelle que soit sa sorte.
- Un troisième test figé d'avant le chantier attendait l'ancien avertissement (`list-versions`, FEAT-35 AC-15). Choix de Didier : rouvrir les tests et l'adapter (176a27f, f8ac3fc, regel 41ed641). Le test vérifie maintenant la ligne de renvoi, puis les deux dossiers dans `list --problems`.
- OD5 (le texte d'un doublon de numéro répétait le dossier à chaque branche qui le porte) : corrigé, les versions sont regroupées par dossier dans le texte. Choix de Didier : « arbre courant » reste sans article. Le JSON est inchangé.
- OD6 (la skill `/atelier:list` cite encore l'ancien avertissement en exemple) : reporté à la tranche 8, qui réécrit la skill.

## 2026-12-10 : tranche 3, chantiers à l'arrêt et branche introuvable
- Contexte : implémentation de la tranche 3 (AC-8 à AC-12, AC-20), RD1 et RD7.
- Refs datées tirées du `for-each-ref` déjà lancé par `readWorkItemIndex` (`branchRefs`) ; en compagnon, un seul `for-each-ref` de plus dans le dépôt du projet. Écarté : un `git log` par branche, trop coûteux (AC-22).
- Règle d'âge (`ageInDays`, `isStale` : strictement plus de N jours) dans `lib/overview-script.mjs`, sans import, pour la page de la tranche 5. Écart au plan : le tri des chantiers à l'arrêt est fait dans `problems.mjs` (ordre du contrat, par numéro) ; la tranche 5 le déplacera si la page doit trier elle-même.
- Textes des avertissements de `problems` en un seul endroit, `PROBLEMS_WARNING_TEXTS` de `lib/problems.mjs`, repris par `TEXTS.warnings` de la page. Écarté : les laisser dans la page, que `list --problems` aurait dû importer. La valeur s'y écrit par `JSON.stringify` (comme `list --ready` en texte) : une chaîne s'affiche entre guillemets, aussi dans la page.
- Overfit-checker, choix de Didier : OD7 (remote autre qu'`origin`, nom déclaré par `declaredName`) corrigé avec test ; OD8 (`rev-parse` en trop en compagnon) corrigé ; OD9 (`staleDays: null` invalide) corrigé avec test ; OD10 (avertissements sur la sortie d'erreur, « Aucune incohérence trouvée. » jugé sur les familles seules) corrigé avec test ; OD11 (bloc « Branche introuvable » à part du bloc « À l'arrêt ») corrigé avec test ; OD12 (`code: ('branch-not-found')` entre parenthèses pour échapper au test FEAT-87 AC-5) corrigé : tests rouverts (4cc2b04), la regex de ce test ne lit plus que les types `*Warning` (62f9f13, regel 2f2ef0a).

## 2026-12-10 : tranche 4, débrayages des worktrees
- Contexte : implémentation de la tranche 4 (AC-14 à AC-16, AC-20). Main fusionné avant le build (adf3339, TEC-83), choix de Didier.
- Un seul appel git de plus : `git worktree list --porcelain -z`, lu par `parseWorktrees` dans `lib/problems.mjs`. Écarté : attendre `parseWorktrees` de FEAT-100 (`lib/branches.mjs`), pas encore fusionné ; le second des deux chantiers fusionné reprend le lecteur de l'autre.
- Chemins du modèle relatifs au worktree principal en projet (`.` même lancé depuis un autre worktree), à la racine du compagnon en compagnon ; `problemsInputs` rend aussi `worktreeRoot`, qui ne sert qu'au texte (chemins absolus) et n'entre pas dans le modèle (ADR 0024).
- `bypass.json` lisible : un objet JSON dont `branch`, `reason` et `at` sont des chaînes ; tout autre contenu est `unreadable`. Le texte montre `at` tel qu'écrit.
- Le code de la tranche a été écrit directement, sans le sous-agent implementer (écart à la skill, signalé à Didier) ; les corrections OD14 et OD15 sont passées par implementer.
- Overfit-checker, choix de Didier : OD13 (aucun test pur du lecteur de worktrees) corrigé par un test ajouté ; OD14 (`bypass.json` illisible par le système, un dossier par exemple, faisait échouer la commande) corrigé avec test (tests rouverts 303feeb, ajouts ecae12a, regel 26aa30b) ; OD15 (chemin de `bypass.json` en double) corrigé, `bypassPath` exportée de `write-guard`. OD16 (débrayage posé sur un HEAD détaché : `branch: "HEAD"`, toujours « oublié : branche introuvable ») gardé : cas rare, seule la présentation est faussée. OD17 (le texte ne dit jamais « actif ») gardé : un débrayage non marqué « oublié » est actif. OD18 (compagnon et projet sur deux lecteurs Windows : chemin absolu dans le JSON) : limite à documenter sur le site en tranche 8, sans code (ADR 0011).

## 2026-12-10 : tranche 5, section « Incohérences » de la page et premier script
- Contexte : implémentation de la tranche 5 (AC-2, AC-13, AC-21) et de RD9, reporté de la tranche 3.
- La section vit dans un module neuf, `lib/overview-page-problems.mjs` (`problemsBody`). La page lui passe son utilitaire d'échappement unique en paramètre. Écarté : importer `escapeHtml` de `overview-page.mjs`, ce qui ferait un cycle d'import.
- Les doublons et les débrayages s'affichent par `formatDuplicate` et `formatBypass` de `problems.mjs`, exportées et sans préfixe « - », que seule `formatProblems` ajoute. La sortie de la CLI ne change pas. Un `kind` de doublon inconnu s'affiche tel qu'écrit, sans planter.
- Un seul script exécutable : les fonctions de `overview-script.mjs` embarquées par `String(fn)` (ADR 0034), puis un appel qui ne contient aucune donnée du modèle.
- RD9 : `json()` de la page écrit une chaîne entre guillemets (`wipLimit "14"`) et toute autre valeur par `JSON.stringify`.
- Overfit-checker, choix de Didier (tests rouverts 064c922, ajouts efc74ec, regel 58ff17d) :
  - OB1 (la page ne disait jamais « aucune incohérence » dès qu'un chantier était commencé) : corrigé avec test. La ligne est jugée sur les doublons, les débrayages, les branches introuvables et les `stale: true` de la génération ; elle porte `data-problems-none`, que le script masque s'il trouve un arrêt à l'affichage. La sous-section s'intitule « Chantiers commencés (à l’arrêt au-delà de N jours sans commit) ».
  - OD19 (la partie du script qui modifie la page n'était exécutée par aucun test) : corrigé avec test. La fonction `markHalted(document, halted, texts)` d'`overview-script.mjs` est testée sous node sur un faux document.
  - OD20 (la règle d'âge est écrite dans `isStale` et dans `haltedWorkItems`, que le test figé veut autonome) : un test d'accord autour du seuil la garde unique.
  - OD21 (`json()` n'échappe pas le contenu d'une chaîne : la page écrit `"a"b"` là où la CLI écrit `"a\"b"`) : gardé, car le test figé FEAT-87 AC-7 veut les textes tels qu'écrits. L'écart ne vaut que pour une valeur de réglage invalide contenant `"` ou `\`, et l'avertissement s'affiche de toute façon.
  - OD22 (le tri des chantiers à l'arrêt n'était pas appliqué par la page) : corrigé avec test. `markHalted` les remonte en tête de liste, les plus anciens d'abord.
  - OD23 (textes de la section hors de `TEXTS`, trois phrases en double) : corrigé. `TEXTS.problems` expose les textes de la section, et « Aucune incohérence trouvée. », « branche introuvable » et « dernier commit le » viennent d'une seule source, `PROBLEMS_SHARED_TEXTS` de `problems.mjs`.

## 2026-12-11 : revue de la tranche 5
- RD17 et RD18 corrigés selon la recommandation (choix Didier, 2026-12-10). RD18 : l'assertion figée sur `ageInDays` est retirée avec la fonction ; l'âge reste vérifié par `haltedWorkItems`.
- Information de la revue 2 (choix Didier, 2026-12-11) : les tests de la tranche 7, qui retouche la page, vérifient que la page rendue porte `data-stale-id` et `data-halted-mark`, que le script de page cherche ; aucun test ne l'attrape aujourd'hui.

## 2026-12-11 : tests de la tranche 6, plan d'EPIC et enfants
- Contexte : main fusionné (FEAT-108, ee6aacb) ; spec amendée (a91e0c6) : la double citation est un écart de la vérification croisée, « plan invalide » une liste fermée ; suite FEAT-108/F3 fermée (9ad205e).
- Lecteur en codes `lotsOfPlan(planText)` dans `lib/epic-lots.mjs`, à côté de `epicPlanProblems` de FEAT-108, qui ne rend que des phrases ; `versionFacts` porte ses lots pour un EPIC, `null` pour les autres chantiers. Vérification croisée `epicChildProblems(index, { currentBranch, planRefOf })` dans `lib/problems-epic-plans.mjs` ; le choix de la base revient à la CLI (tranche 7).
- Choix de Didier (2026-12-11), selon la recommandation :
  - base introuvable (`planRefOf` rend null : pas de branche de référence, branche d'intégration indisponible) : l'EPIC n'est pas vérifié, sans rien signaler ; la liste prêts et bloqués signale déjà la base indisponible. Écarté : un code de plus dans le modèle ;
  - inscription pas encore fusionnée : le plan de l'EPIC se cherche dans ses versions des refs locale et distante de la branche du chantier, et dans sa version commitée quand c'est la branche courante, jamais sur le disque non commité (ADR 0041) ;
  - les enfants clos ou abandonnés doivent aussi figurer au plan (FEAT-108 inscrit tout enfant) ;
  - un EPIC absent de sa branche de base (pas encore fusionné) n'est pas vérifié (AC-19).

## 2026-12-11 : tranche 6, plan d'EPIC et enfants
- Contexte : implémentation de la tranche 6 (AC-17 à AC-19) ; rien n'est câblé dans `problemsSection` ni dans la page, ni le choix de la base (`planRefOf`) dans la CLI : tranche 7.
- `lotsOfPlan` s'appuie sur `readLotsTable` et `workItemsOfCell` de FEAT-108, sans les modifier. Écarté : un lecteur de lignes commun aux phrases (`epicPlanProblems`) et aux codes, dont les règles diffèrent (la double citation n'invalide pas un plan ici) et qui ferait courir un risque à `check-plan`.
- Un lot peut porter plusieurs codes, dans l'ordre `invalid-order` ou `duplicate-order`, puis `cell-count`, puis `malformed-cell`.
- `epicChildProblems` n'appelle `planRefOf` qu'une fois par EPIC pas clos dans la version montrée. L'EPIC n'est pas vérifié, sans rien signaler, si `planRefOf` rend null, si l'EPIC n'a pas de version dans la base, ou si son plan n'a pas de section, de tableau ou de colonne « Chantier ». Une base égale à la branche courante se lit dans sa version commitée, jamais sur le disque.
- Inscription pas encore fusionnée : la branche d'un enfant est le `branch:` de sa version montrée, comparée par `declaredName` aux refs locale et distante, plus la version commitée si c'est la branche courante. Un enfant sans `branch:` absent du plan de la base est signalé `not-in-plan`.
- Un chantier cité inconnu de l'index et des versions commitées est `unknown-work-item` ; cité plusieurs fois, il reçoit aussi `cited-twice` (de même avec `other-parent`).
- Overfit-checker, choix de Didier :
  - OD24 (règle d'ordre d'un lot recopiée dans `lotsOfPlan` et `epicPlanProblems`) : corrigé, une constante `LOT_ORDER` partagée.
  - OD25 (plan à colonne « Chantier » sans colonne « Ordre » jamais vérifié, alors que la spec veut un lot sans ordre signalé « plan invalide ») : corrigé avec test (tests rouverts b0e6d2d, ajout 8962342, regel 4e7b6ad) : chaque lot sort en `invalid-order`, ordre null ; sans aucune ligne, `empty-table`.
- Informations de l'overfit-checker, sans traitement : la signature de `projectIndex` ignore `facts.lots` (à savoir si la tranche 7 projette l'index) ; la garantie « jamais le plan de la branche que nomme `branch:` » se teste en tranche 7, avec le choix de `planRefOf` par la CLI.

## 2026-12-13 : tranche 7, plan d'EPIC dans la commande et la page
- Contexte : câblage de la famille 4 dans `problemsSection`, `list --problems` (JSON, texte), `overview` et la page ; `epicPlans` typé (`EpicPlanProblem`, `EpicPlanLotProblem`, RD20).
- Overfit-checker, choix de Didier (2026-12-12 et 2026-12-13), selon la recommandation :
  - OD26 (le plan d'un EPIC à branche d'intégration prenait toujours la ref locale, un remote quelconque, le nom de `branch:`, et retombait sur la branche de référence) : corrigé avec tests (rouverts d539cc3, 9ac960c, regel 98d6c02). La base vient de `integrationBase` (ADR 0041), avec un résolveur à cache (`integrationResolver`, seul exporté de `lib/cli/ready.mjs`) qu'`overview` partage avec « Prêts et bloqués ». Le nom est `integrationBranchName(dossier)`. Une base indisponible laisse l'EPIC non vérifié, jamais lu dans la branche de référence.
  - OD27 (la règle du remote, ADR 0028, réécrite par `defaultBranchAmong` sur les refs déjà lues pour tenir l'AC-22, sans test) : tests ajoutés, purs et d'accord `list --problems` ↔ `overview` (sans remote, origin sans HEAD, upstream avec HEAD, deux remotes). Écarté : passer par `referenceBranchRef`, qui coûte 3 appels git, au-delà de +2.
  - OD28, OD29, OD30 (textes de la double citation et des lots) : corrigés avec tests (rouverts b2e0028, b58af92, regel 966850f). Ordres dédoublonnés, « le lot 2 » / « les lots 1, 3 », « cité deux fois » ou « cité N fois dans le lot n ». Le JSON est inchangé.
  - OD31 (commentaire faux d'`integrationResolver`) : corrigé.
  - OD32 (l'option de branche d'intégration jugée sur la version montrée, alors que « Prêts et bloqués » la juge par `headerOf`) : corrigé avec test, une seule base par EPIC sur la page.
  - OD33 (branche de référence inconnue : toute la famille 4 se taisait et `list --problems` affichait « aucune incohérence ») : corrigé avec tests. Avertissement `no-reference-branch` dans `warnings`, seulement si au moins un EPIC pas clos, sans branche d'intégration, dont la version montrée a un tableau de lots, est sauté. Cela revient en partie sur le choix du 2026-12-11 (base introuvable sans rien signaler) : un EPIC dont seule la branche d'intégration est indisponible reste silencieux.
  - OD34 (un EPIC imbriqué sans branche d'intégration sous un EPIC qui en a une lit son plan dans la référence, alors que ses enfants fusionnent dans la branche de l'ancêtre) : reporté, suite au bilan. Ce cas n'existe pas dans ce dépôt, et le traiter demande d'amender la spec.

## 2026-12-13 : tranche 7, choix d’implémentation (validés par Didier)
- Plans lus dans l'index existant (`facts.lots` de chaque version d'EPIC, même `cat-file --batch`) : aucun appel git pour les plans.
- Branche de référence de `list --problems` déduite des refs déjà lues (`symrefs` rendus par `readWorkItemIndex`) : le seul appel en plus est `git remote` (en cache). `overview` réutilise la référence et le résolveur d'intégration de `readyOfIndex`. L'AC-22 est au plafond (+2 : `worktree list`, `git remote`).
- Remotes lus à la demande par le résolveur d'intégration : aucun appel sans EPIC à branche d'intégration.
- `integrationBase` reste dans `lib/cli/ready.mjs`, interne (seule `integrationResolver` est exportée ; aucun cycle). Écarté : un module commun, inutile.
- Textes de la famille 4 dans `lib/problems-epic-plans.mjs` (`EPIC_PLAN_TEXTS`, `formatEpicPlanProblem`), partagés par la CLI et la page. Avertissement `no-reference-branch` après ceux de la configuration.

## 2026-12-13 : tranche 8, skills, site, version et mesure
- `parseWorktrees` en un seul exemplaire : la version `-z` (chemins à saut de ligne lus, dépôt bare écarté), déplacée à l'identique dans `lib/common.mjs` ; `lib/problems.mjs` la réexporte (le test figé de la tranche 4 l'importe de là), `lib/branches.mjs` ne la définit plus et `atelier branches` passe `-z` à git. Écarté : la laisser dans `problems.mjs` et l'importer depuis `branches.mjs`, un import entre deux domaines sans rapport.
- OD6 : la skill `/atelier:list` ne cite plus l'ancien avertissement des dossiers multiples ; elle relaie la ligne de renvoi et propose `atelier list --problems`.
- OD4 : expliqué dans la skill `/atelier:list` et sur le site (Référence > Commandes) : un chantier re-rattaché par `/atelier:use` alors que l'ancienne branche existe apparaît en doublon de branche, avec ses deux branches : l'ancienne se supprime à la main, `/atelier:branches` la garde tant que le chantier n'est pas livré (texte corrigé par RD31 de la revue 1 de la tranche 8).
- OD18 : limite documentée dans `site/reference/limites.md`, sans code (ADR 0011).
- Écarté : une page de site dédiée aux incohérences ; la ligne de la commande suffit, comme pour `--ready`.
- Mesure de référence de `atelier list --problems` sur ce dépôt (2026-12-13, conteneur cloud 4 cœurs, Node 22.23, git 2.43, clone complet après `git fetch --unshallow` puis `--prune` : 235 commits sur la branche, 39 branches distantes sur chacun des deux remotes, 3 branches locales, un worktree) : 8 appels git contre 6 pour `atelier list` (+2 : `worktree list`, `git remote`) ; 280 à 340 ms contre 215 à 225 ms pour `atelier list` (4 et 3 lancements). Résultat : aucune incohérence, 16 chantiers commencés jugés, aucun à l'arrêt, aucun débrayage, aucun écart de plan d'EPIC, aucun avertissement.
- Version mineure : 0.33.0 (la branche était en 0.32.0, main en 0.32.1 après FIX-113 : la mineure suivante est la même dans les deux cas).
- AC-23 : `npm run build` dans `site/` réussi le 2026-12-13 sur 8cb34be (fusion de main) et sur 233f2bd (corrections de la revue 1) (RD35).

## 2026-12-13 : revue du chantier, revue 1 (choix de Didier : tout suivre)
- RB1 (un worktree sur un autre lecteur Windows que la racine donnait un chemin absolu au modèle, contre l'ADR 0024) : revient sur OD18 (limite documentée, sans code). L'ADR 0011 permet de ne pas prendre un cas en charge, pas de déroger à l'ADR 0024, et le cas existe aussi en projet. Le worktree sort du modèle (`modelWorktrees`, pure, API `path` en argument pour tester `path.win32`), un seul avertissement `worktree-other-volume`, sans chemin ni compte (inutiles sans chemin) ; `limites.md` corrigé. Écarté : `worktree: null` dans le modèle avec le chemin gardé pour le texte (champ annulable de plus dans le contrat) ; un ADR qui remplace l'ADR 0024 (disproportionné).
- RD38 : `compareWorkItemIds` dans `lib/identifiers.mjs`, seul comparateur « numéro puis identifiant » (`list`, doublons, débrayages, plans d'EPIC). Un identifiant sans numéro passe après les autres (avant : `NaN`, ordre indéfini).
- RD41 (a) : l'ADR 0034 proposé est reformulé avant son acceptation : une règle jugée par la CLI et par la page s'écrit dans ce module seul ; si deux de ses fonctions l'appliquent, un test d'accord les garde identiques (OD20). Écarté : faire appeler `isStale` par `haltedWorkItems` (assertion figée « chaque fonction tient seule » à modifier).
- RD42 (a1) : l'arrêt juge l'option de branche d'intégration d'un EPIC comme la famille 4 (`hasIntegrationBranchHere`, sur `headerOf`), la branche datée restant celle de `branch:` de la version montrée. Écarté : dater aussi `epic/<dossier>` (test figé AC-11 à réécrire).

## 2026-12-13 : relecture de l'ADR 0034 avant acceptation (choix de Didier : tout corriger)
- AB1 : la règle « la page reste lisible sans JavaScript » sort de l'ADR (titre, Décision, Conséquences) : seconde décision sans alternative pesée. Elle reste une règle de ce chantier (spec, §6 Accessibilité, AC-13).
- AD1 : une règle dont la page a besoin vit dans le module embarqué et le reste du code l'importe de là ; seul un utilitaire sans règle peut se dupliquer ; une règle de `lib/common.mjs` dont la page a besoin doit en sortir.
- AD2 : chaque fonction exportée tient seule (la page les embarque par `String(fn)`) ; une règle employée par deux fonctions s'y écrit deux fois, gardée par un test d'accord.
- AD3 : l'amorce sans règle (lecture du modèle embarqué, appel du module) peut s'écrire hors du module.
- AD4 : articulation avec l'ADR 0026 écrite dans le Contexte (la page est un second exécutant de la règle, pas une seconde implémentation).
- AD5 : cible « navigateurs à jour », et conséquence négative : une API absente ne se voit qu'à l'ouverture de la page.
- AD6 : un module sans import par domaine, tous embarqués et couverts par le test d'absence d'import ; comparaison avec `hooks/band.mjs` retirée (aucun test n'y vérifie l'absence d'import). Le test actuel ne lit que `overview-script.mjs`, et le test d'exécution ne reconstruit pas `isStale` : suite au bilan.

## 2026-12-13 : ADR 0034 acceptée par Claude
