# Plan : FEAT-89 Incohérences des chantiers dans atelier list

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->

Logique pure dans `lib/problems*.mjs` (une famille par module au-delà de 400 lignes : doublons, arrêt, débrayages, plan d'EPIC), lectures dans `lib/cli/problems.mjs` (`git worktree list --porcelain`, `.atelier/bypass.json`, en compagnon un `for-each-ref` du projet). Une seule règle d'âge : `lib/overview-script.mjs`, sans import, importé par `list --problems` et embarqué dans la page par `String(fn)` (la page reste une fonction pure du modèle, ADR 0024 ; ADR 0034 proposé). L'index gagne le `directory` par version de branche (identique à FEAT-88), les faits de toutes les refs (branche courante comprise) et la cible de `origin/HEAD`, pour déduire la branche de référence sans `rev-parse` (AC-22). Le doublon de branche réutilise `declaredName` de `list-versions.mjs`. La famille du plan d'EPIC vient en dernier, après la fusion de FEAT-108, dont elle lit le tableau (problèmes en codes).

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->

- `plugins/atelier/lib/problems.mjs` (nouveau, scindé par famille au besoin) : assemblage de la section, doublons, `staleDays` (avertissement `invalid-stale-days`), arrêt, débrayages, sortie texte.
- `plugins/atelier/lib/problems-epic-plans.mjs` (nouveau) : vérification croisée plan d'EPIC ↔ `parentsOf`.
- `plugins/atelier/lib/overview-script.mjs` (nouveau, sans import) : `ageInDays`, `isStale`, tri des chantiers à l'arrêt.
- `plugins/atelier/lib/relations.mjs`, `lib/cli/relations.mjs` : `directory` par version de branche, faits des refs, cible de `origin/HEAD` ; `warnDuplicates` supprimé.
- `plugins/atelier/lib/list.mjs`, `lib/cli/list.mjs` : `--problems` (refusé avec autre chose que `--json`), ligne de renvoi.
- `plugins/atelier/lib/list-versions.mjs` : export de `declaredName`.
- `plugins/atelier/lib/work-item-facts.mjs` : lots du plan d'un EPIC (après FEAT-108).
- `plugins/atelier/lib/epic-lots.mjs` (FEAT-108) : lecteur structuré en codes, si FEAT-108 ne le livre pas.
- `plugins/atelier/lib/overview.mjs`, `lib/cli/overview.mjs`, `types/overview.d.ts` : clé `problems`, `schemaVersion` 1.
- `plugins/atelier/lib/overview-page.mjs` : section « Incohérences », `TEXTS.problems`, script embarqué (module de section à part si la page dépasse 400 lignes).
- `plugins/atelier/lib/cli/problems.mjs` (nouveau) : lectures des worktrees et des débrayages.
- `plugins/atelier/test/` : `problems-*.test.mjs`, `overview-script.test.mjs` ; extensions de `overview-contract`, `overview-page`, `overview-escape` ; adaptation des tests de l'ancien avertissement (AC-7).
- `plugins/atelier/skills/list/SKILL.md`, `skills/overview/SKILL.md`, `site/` (Référence > Commandes, configuration), `plugin.json` (version mineure).

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->

1. Doublons, logique pure : `directory` par version de branche, doublons du même arbre, de numéro et de branche, exclusions (fusion, dossier renommé, ref locale et distante), pas de doublon de branche en compagnon — AC couverts : AC-3, AC-4, AC-5, AC-6 — TDD : oui
2. Commande et contrat : `--problems` et ses refus, JSON aux six clés, texte « aucune incohérence », code de sortie 0, clé `problems` du modèle et son type, retrait de `warnDuplicates`, ligne de renvoi de `list`, silence d'`overview` — AC couverts : AC-1, AC-2, AC-7 — TDD : oui
3. Chantiers à l'arrêt : `overview-script.mjs`, `staleDays` et son avertissement, plus récente des refs locale et distante, branche courante, « branche introuvable », EPIC jugé sur ses enfants, refs du projet en compagnon — AC couverts : AC-8, AC-9, AC-10, AC-11, AC-12, AC-20 — TDD : oui
4. Débrayages : lecteur de `worktree list --porcelain` (prunable, détaché), `bypass.json` illisible ou incomplet, oublié, branche extraite, deux chantiers, chemin relatif dans le JSON et absolu dans le texte, worktrees du projet en compagnon — AC couverts : AC-14, AC-15, AC-16, AC-20 — TDD : oui
5. Section « Incohérences » de la page, familles 1 à 3 : position, sous-sections, premier script embarqué, page sans JavaScript, échappement (relecture ligne à ligne), page sans incohérence — AC couverts : AC-2, AC-13, AC-21 — TDD : oui
6. Plan d'EPIC, logique pure, après la fusion de FEAT-108 : problèmes du tableau en codes, lots dans `versionFacts`, vérification croisée par `parentsOf`, inscription pas encore fusionnée, plusieurs chantiers par lot, EPIC clos, plan sans tableau, plan invalide — AC couverts : AC-17, AC-18, AC-19 — TDD : oui
7. Plan d'EPIC dans la commande et la page, et coût : base de l'EPIC, bout en bout, sous-section de la page, compagnon complet, comptage des appels git — AC couverts : AC-17, AC-19, AC-20, AC-21, AC-22 — TDD : oui
8. Skills, site, version mineure et mesure de référence de `atelier list --problems` sur ce dépôt — AC couverts : AC-23 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->

- Échappement (tranches 5 et 7, relecture ligne à ligne) : un seul utilitaire, testé sur un identifiant, un dossier, une branche et une raison piégés, dans la section comme dans le modèle embarqué.
- Coût git : branche de référence déduite des refs déjà lues ; worktrees en un appel ; test de comptage sans branche d'intégration.
- Conflits avec FEAT-88 : modification de `relations.mjs` identique, un bloc par section dans `overview.mjs` et `overview.d.ts`, `problems` après `followUps` ; taille de `overview-page.mjs` à vérifier après sa fusion.
- FEAT-100 lit aussi les worktrees : lecteur pur exporté, le premier fusionné l'écrit, l'autre le reprend.
- Chemins de worktree (Windows `C:/…`, macOS `/private/var`) : comparer après `realpath`, écrire le chemin relatif avec des `/` ; vérifié par la CI Windows.
- Dates dans les tests : dates de commit loin du seuil (15 et 13 jours), aucune variable d'environnement de test ; la fonction de page se teste avec une date d'affichage fournie.
- Tranches 6 et 7 bloquées par FEAT-108 : fusionné et version montée avant (ADR 0008) ; revérifier son lecteur en tête de tranche 6.
- Durée de la suite : nouveaux dépôts avec worktrees, mesurés par `npm run measure:tests`.
