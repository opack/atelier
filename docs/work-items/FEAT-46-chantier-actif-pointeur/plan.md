# Plan : FEAT-46 Chantier actif par pointeur

## Approche
<!-- 2 à 5 lignes : la solution retenue et pourquoi elle plutôt qu'une autre. -->
Un domaine `pointer` dès le départ : la logique pure (résolution pointeur → repli `branch:` → chantier clos désigné → aucun, candidats, décisions de `use`, message « aucun chantier actif ») dans `lib/pointer.mjs`, les lectures et écritures (`.atelier/pointer.json`, git, specs de l'arbre courant) dans `lib/cli/pointer.mjs`. `activeWorkItem` délègue à ce domaine ; les heuristiques de nom de branche et de commits disparaissent dès la tranche 1. Les tests existants qui supposent la déduction par nom de branche sont migrés par les helpers (ils écrivent `branch:` dans les specs créées sur une branche) plutôt qu'un par un.

## Fichiers et couches touchés
<!-- - chemin : rôle du changement -->
- `lib/pointer.mjs`, `lib/cli/pointer.mjs` (nouveaux) : résolution, pointeur, `use`, message commun.
- `lib/cli/identifiers.mjs`, `lib/identifiers.mjs` : `activeWorkItem` délègue ; retrait de `branchCommitSubjects`, `workItemIdFromBranchCommits`, `workItemIdFromCommitSubjects`, et de la lecture de la branche par `workItemIdFromText`. `branchNameIdentifiers` et `commitSubjectIdentifiers` restent pour `next-id`.
- `lib/write-guard.mjs`, `lib/cli/write-guard.mjs` : `branch` dans `COMMAND_SPEC_FIELDS`, message commun.
- `lib/cli/next-step.mjs` : `workItemSource`, `candidates`, texte de status, hook de démarrage (chantiers à rattacher).
- `lib/list-versions.mjs` : règles 1 et 3 sur `branch:`.
- `lib/cli.mjs` : commande `use`.
- `test/pointer.test.mjs` (et `pointer-<sous-domaine>.test.mjs` au-delà de 400 lignes), `test/helpers.mjs`, tests existants (TEC-6 retirés, `identifiers`, `integration*`, `list-*`, `next-step`…).
- `skills/use/SKILL.md` (nouveau), `skills/new`, `skills/plan`, `skills/close`, `skills/status` ; `templates/spec-*.md` (clé `branch:`).
- `site/` (`fondations/chantier.md`, `reference/limites.md`, `cycle/intention.md`, commandes), `README.md`, `plugins/atelier/.claude-plugin/plugin.json` (0.14.0).

## Tranches
<!-- Une entrée numérotée de premier niveau par tranche, dans l'ordre : atelier y lit le nombre de tranches.
Chaque tranche : livrable seule, relisible en moins de 15 minutes ; tests, build et revue se font par tranche.
Une tranche garde son numéro ; on ne retire du plan que des tranches à venir.
Chaque tranche déclare son TDD : une tranche qui n'a rien à tester (doc, site, version) se déclare « TDD : non » ; « TDD : oui » exige au moins un AC.
1. <tranche> — AC couverts : AC-1, AC-2 — TDD : oui|non -->
1. Résolution : domaine `pointer`, réécriture d'`activeWorkItem`, lecture tolérante du pointeur, chantier clos désigné, retrait des heuristiques, migration des helpers et des tests — AC couverts : AC-1, AC-2, AC-3, AC-5, AC-6, AC-11, AC-12, AC-18, AC-19 — TDD : oui
2. Messages : `candidates` dans status, message commun (garde, commandes, hook), « (par `branch:`) », chantiers à rattacher signalés au démarrage — AC couverts : AC-4, AC-14, AC-15 — TDD : oui
3. `atelier use` : pointeur et `branch:` écrits, refus et avertissements, `branch` réservé à la commande — AC couverts : AC-7, AC-8, AC-9, AC-10, AC-19 — TDD : oui
4. `atelier list` sur `branch:` — AC couverts : AC-13 — TDD : oui
5. Skills, templates, site, README, version 0.15.0 (bandeau d’état adapté après la fusion de FEAT-44, AC-20 : tests écrits par réouverture pendant la revue du chantier) — AC couverts : AC-16, AC-17, AC-20 — TDD : non

## Risques et points d'attention
<!-- - risque : parade -->
- Tranche 1 la plus lourde à relire (migration d'environ 40 tests dans 11 fichiers) : migration par les helpers ; relire ligne à ligne la résolution et la garde.
- Conflits avec FEAT-44 et FEAT-45 (`next-step.mjs`, `identifiers.mjs`) : le dernier fusionné résout.
- Ce dépôt sert de cobaye : FEAT-46 porte déjà `branch:` et reste reconnu à chaque tranche.
- La version 0.14.0 se monte dans la tranche 5, avant sa revue : la monter après périmerait la revue.
