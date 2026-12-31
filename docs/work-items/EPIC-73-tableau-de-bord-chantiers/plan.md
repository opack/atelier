# Plan : EPIC-73 Vue d'ensemble des chantiers

<!-- Découpage prévu de l'EPIC, écrit une fois puis laissé tel quel : les écarts vont dans decisions.md,
la confrontation prévu / réalisé dans report.md. -->

## Approche

`atelier overview` calcule un modèle JSON de tout le dépôt (`--json`, contrat versionné de l'AC-17) et en rend une page HTML autonome (`--html [chemin]`, `.atelier/overview.html` par défaut, `--open` pour l'ouvrir, chemin toujours affiché). La page est un instantané en lecture seule, sans framework.

- **Modèle en données et en codes, aucun texte affiché** (causes de blocage, natures d'incohérence, raisons d'indisponibilité : `not-done`, `not-in-base`, `companion`, `no-reference-branch`…). Les phrases vivent dans la page (objet `TEXTS`) et dans la sortie texte de `list`. Aucune adresse mail dans le modèle : l'AC-6 est tenu par construction.
- **Contrat posé au lot 2**, avec la page, son premier consommateur. Chaque section est une clé de premier niveau ; un lot qui en ajoute une apporte sa ligne d'assemblage, son type dans `types/overview.d.ts`, sa fonction de rendu, son cas de test et, au besoin, son entrée dans `unavailable: [{ section, reason }]`. Ajouter une section garde `schemaVersion: 1`. Un test vérifie que chaque clé du modèle est déclarée dans le `.d.ts`.
- **Une primitive : projeter l'index des chantiers sur une ref** (`lib/relations.mjs`) : la version de chaque chantier devient celle de cette ref, et les fonctions existantes (`statusHere`, `describeRelation`, `followUpCiters`, `relationCloseProblems`, `openFollowUps`) s'appliquent sans nouvelle règle. Elle sert aux prêts et bloqués (AC-7), aux suites (AC-10) et aux refs supprimables (AC-12).
- **Rendu** : fonctions pures qui renvoient des chaînes, une par section, toutes par un seul utilitaire d'échappement (HTML) et un seul pour le JSON embarqué. Graphe SVG calculé à la génération (rangs selon `rel_parent` et `rel_depends_on`, colonnes, traits droits, couleur par statut, sans réduction des croisements), limité aux chantiers liés ; la liste texte des relations est la référence des tests.
- **JavaScript de page à partir du lot 4 seulement** : un module sans import, `lib/overview-script.mjs` (`normalizeWords`, `matchesAll`, `ageInDays`), testé sous node, importé par la CLI pour l'index de recherche et embarqué dans la page selon le même principe que `hooks/band.mjs`.
- **Coût git constant** : un `git log --all --since`, puis des lots de `cat-file --batch`, comme `workItemIndex` ; l'AC-12 est borné aux refs nommées par un chantier `done`.

## Lots
<!-- Un lot = un chantier enfant à ouvrir (/atelier:new, avec rel_parent: EPIC-73), livrable seul. -->

| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|---|
| 1 | FEAT-86 | Prêts et bloqués dans `atelier list --ready` (texte et JSON) : cause par dépendance, limite de travaux en cours, priorité des EPIC, validation de la configuration (valeur invalide ignorée et signalée, sortie 0), primitive de projection de l'index sur une ref, skill `list`, site ; JSON déjà à la forme de la future section `ready` ; ADR qui précise l'ADR 0001 (statut jugé dans la branche de base ou de référence, arbre commité de `HEAD` quand c'est la branche courante, borne de coût de l'AC-12). TDD : oui. | FEAT | — | AC-7, AC-8, AC-9, AC-16 (prêts) |
| 2 | FEAT-87, FIX-142 | Contrat et page locale : `atelier overview --json` (`schemaVersion: 1`, sections `workItems`, `relations`, `ready`, `unavailable`), `--html [chemin]`, `--open`, `types/overview.d.ts`, rendu, graphe SVG et liste texte des relations, test d'échappement (`</script>`, `"`, `&`, U+2028), test de la page générée depuis un modèle fourni sans dépôt git, skill `/atelier:overview`, compagnon. Au-delà de 4 tranches, l'AC-2 (graphe et liste) devient un lot à part, juste après. TDD : oui. | FEAT | lot 1 | AC-1, AC-2, AC-4 (local), AC-16 (page), AC-17 ; rendu de AC-7, AC-8, AC-9 |
| 3 | FEAT-88 | Suites dans la page : `report.md` lu dans l'arbre de la branche de référence, `openFollowUps` appliqué à l'index projeté sur cette branche ; `atelier follow-ups` inchangé. TDD : oui. | FEAT | lot 2 | AC-10 |
| 4 | FEAT-89 | Incohérences, première partie, dans `atelier list --problems` (texte et JSON) et la page : doublons (remplacent l'avertissement actuel de `list`), chantiers à l'arrêt (seuil réglable, enfants pour un EPIC, « branche introuvable », âge et arrêt jugés par la page à l'affichage : le modèle porte date du dernier commit et seuil), débrayages actifs de tous les worktrees (oubliés si branche absente ou chantier clos selon la version que montre `list`) ; premier JavaScript de page. TDD : oui. | FEAT | lot 2 | AC-13, AC-14 (débrayages actifs), AC-15, AC-16 |
| 5 | FEAT-90 | Historique sur 30 jours : commits de toutes les refs rattachés par la convention du projet, décisions humaines (signature, verdict, fusion), dédoublonnées par chantier et par nature au commit le plus ancien ; primitive « commit de la branche de référence, premier parent, qui passe le chantier à `done` », sans limite de fenêtre ; commits `Atelier-Bypass:` ; nom d'auteur seulement. TDD : oui. | FEAT | lot 2 | AC-3, AC-14 (commits `Atelier-Bypass:`), AC-6 (aucune adresse git) |
| 6 | FEAT-91, FEAT-100 | Refs supprimables : pour chaque ref nommée par un chantier `done`, fichiers modifiés depuis la base commune comparés à l'arbre du commit de fusion (lot 5) ; fusion par commit de fusion, squash ou rebase ; ref locale et distante signalées chacune ; « non disponible » dans un compagnon. TDD : oui. | FEAT | lots 4 et 5 | AC-12, AC-16 (« non disponible ») |
| 7 | FEAT-92 | Recherche dans les décisions et les ADR : index normalisé construit par la CLI dans l'arbre de la branche de référence, filtrage dans la page, lien de chaque entrée en chemin relatif plus une base (locale ou hébergée, à trancher dans le lot) ; vérification de « shell » sur ce dépôt. TDD : oui. | FEAT | lot 2 | AC-11 |
| 8 | FEAT-93 | Publication optionnelle : workflow fourni (modes autonome et injecté), relais d'un `push` de toute branche vers un `workflow_dispatch` sur la branche par défaut, atelier épinglé par SHA écrit par `/atelier:init` ; mode injecté sur ce dépôt (`site/public/atelier/`) ; proposition, avertissement et confirmation dans `/atelier:init`, absente dans un compagnon ; AC-5 observé sur le push d'une branche de chantier avant la clôture de l'EPIC. TDD : oui pour le code (liens hébergés, aucune adresse mail), non pour la skill et le workflow. | FEAT | lots 2 à 7 | AC-4 (publication), AC-5, AC-6 |
| 10 | FEAT-143, FEAT-151 | Tableaux exploitables dans la page : tableau unique des chantiers (état, EPIC, lot, compteurs, tri et filtres), tableau des suites, liens et popup sur les identifiants | FEAT | — | — |
| 11 | FEAT-159 | Journal de chantier : un seul fichier, `journal.md`, et son lecteur HTML ouvert aussi depuis la vue d'ensemble | FEAT | — | — |

Après le lot 2, les lots 3, 4, 5 et 7 sont indépendants entre eux. Chaque lot s'ouvre tôt, en brouillon, avec son `rel_depends_on`, dans l'ordre du tableau ; chacun est fusionné et sa version montée avant qu'un suivant s'en serve en session (ADR 0008). L'AC-16 se vérifie dans chaque lot pour sa fonction.

## Risques et points d'attention

- Échappement (lots 2, 4 et 7, relecture ligne à ligne) : en mode injecté, la page partage l'origine du site et son contenu vient de branches poussées par n'importe qui. Parade : un seul utilitaire d'échappement HTML et un pour le JSON embarqué, testés avec `</script>`, `"`, `&`, U+2028 dans un titre, une raison et une décision.
- Publication (lot 8, relecture ligne à ligne) : un push sur une branche exécute le workflow de cette branche, et Pages n'accepte que la branche par défaut. Parade : workflow de relais sur `push` avec la seule permission `actions: write`, qui déclenche `workflow_dispatch` sur la branche par défaut ; `fetch-depth: 0` ; `concurrency` ; permissions de Pages sur le seul job de déploiement ; aucun code d'une branche exécuté ; sur ce dépôt, `site.yml` déclenché à chaque push.
- Refs supprimables (lot 6, relecture ligne à ligne) : une ref annoncée supprimable à tort, c'est du travail perdu. Parade : tests sur dépôts de fixture pour les trois façons de fusionner et une ref qui porte un changement absent du commit de fusion.
- Projection de l'index sur une ref (lot 1, relecture ligne à ligne) : toutes les autres fonctions en dépendent.
- Coût git : nombre d'appels constant, indépendant du nombre de branches (ADR 0001).
- Dédoublonnage des décisions humaines après rebase ou cherry-pick : « premier commit » défini par la date de commit, testé avec deux commits qui portent la même transition.
- Taille des modules : `relations.mjs` approche les 400 lignes ; scinder selon la convention du dépôt.
- Changement de comportement de `atelier list` (retrait de l'avertissement sur les dossiers multiples) : testé, tests existants adaptés sans changer ce qu'ils vérifient.
- Conflits entre lots parallèles (`overview.mjs`, `overview-page.mjs`, `overview.d.ts`) : une fonction de rendu, un bloc de type et une ligne d'assemblage par section.
- Lot 2 trop gros : au-delà de 4 tranches, sortir l'AC-2 dans un lot à part.
- Windows : ouverture par `cmd /c start "" <chemin>`, chemins des worktrees ; aucun test n'ouvre de navigateur.
