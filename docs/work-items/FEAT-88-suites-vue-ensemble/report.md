# Bilan : FEAT-88 Suites des bilans dans la vue d'ensemble

## 1. Résumé
La vue d'ensemble (`atelier overview --json` et sa page) montre désormais les suites ouvertes ou en cours des bilans, jugées dans la branche de référence avec les fonctions de `atelier follow-ups`, qui ne change pas. Lot 3 d'EPIC-73 (AC-10 de l'EPIC), en 4 tranches (3 en TDD, la dernière pour la skill, le site et la version). État final : revue du chantier validée, version 0.28.0.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : clé `followUps`, entrées de `follow-ups --json`, `schemaVersion` 1 | livré | `overview-follow-ups.test.mjs`, `overview-follow-ups-command.test.mjs`, `overview-contract.test.mjs` |
| AC-2 : suite fermée seulement sur la branche courante encore montrée, `in-progress` avec la branche courante | livré | `overview-follow-ups.test.mjs`, `overview-follow-ups-command.test.mjs` |
| AC-3 : chantier `done` hors référence ignoré, bilan non commité ignoré, dossier renommé lu dans la référence | livré | `overview-follow-ups.test.mjs`, `overview-follow-ups-command.test.mjs`, `relations-projection.test.mjs` |
| AC-4 : citeurs `done` / en cours / `abandoned`, ligne de fermeture | livré | `overview-follow-ups.test.mjs`, `overview-follow-ups-command.test.mjs` |
| AC-5 : aucune suite, « Aucune suite ouverte. » | livré | `overview-follow-ups.test.mjs`, `overview-page-follow-ups.test.mjs` |
| AC-6 : sans branche de référence, section non disponible avec sa raison | livré | `overview-follow-ups.test.mjs`, `overview-page-follow-ups.test.mjs`, `overview-command.test.mjs` (adapté) |
| AC-7 : compagnon, arbre commité de sa branche | livré | `overview-follow-ups-command.test.mjs` |
| AC-8 : section entre « Prêts et bloqués » et « Relations », contenu, échappement | livré | `overview-page-follow-ups.test.mjs`, `overview-escape.test.mjs` |
| AC-9 : `follow-ups` et `close-follow-up` inchangés | livré, vérifié par revue | aucun de leurs tests ni modules touché (revue du chantier) ; CI |
| AC-10 : un seul `cat-file --batch` de plus, aucun sans bilan ; durée mesurée | livré | `overview-follow-ups-command.test.mjs` (comptage `GIT_TRACE2_EVENT`, N = 0, 1, 3) ; mesure ci-dessous |
| AC-11 : skill et site décrivent la section | livré, vérifié par revue | revue de la tranche 4 (RD2) et du chantier |

Mesure d'AC-10 (session cloud, clone superficiel, 4 cœurs, Node 22.23, git 2.43, médiane de 21 lancements) : avant le chantier (main 8a037c5) 161 à 165 ms ; après (d49bca1) 218 à 221 ms ; après fusion de main (9153deb) 206 ms. Environ +40 à +55 ms pour 88 suites ouvertes, à titre d'information, sans seuil.

Écarts : aucun. Sur ce dépôt, `overview --json` et `follow-ups --json` rendent les mêmes 88 suites (contrôle de la revue du chantier).

## 3. Choix techniques
- `by` d'une suite en cours = les `branches` calculées par `follow-ups`, pas le champ `branch:` du citeur.
- La CLI demande la liste des bilans à lire à `followUpReports` (pur), les lit, puis `overviewModel` reprojette l'index : signature de FEAT-87 conservée, aucune lecture dans un module pur (ADR 0026 : la CLI porte les règles et les valeurs tirées de git).
- Bilans lus par un seul `git cat-file --batch` sur la ref complète (`refs/heads/…`, `refs/remotes/…` ou `HEAD`), rendue par `readWorkItemIndex` (`fullRefs`), sans appel git de plus ; un tag homonyme n'est jamais lu.
- Chaque version de branche de l'index garde son `directory` ; l'index projeté prend celui de la version de la référence (dossier renommé).
- `TEXTS.unavailableReasons` traduit la raison d'une section non disponible pour toutes les sections (code inconnu affiché tel quel).
- Citeurs d'une suite en cours en sous-liste.
- ADR respectés : 0024 (section ajoutée, `schemaVersion` inchangé), 0025 (jugement dans la branche de référence), 0026, 0015 (`FIXED_NAMES.report`), 0009 (`VOCABULARY`).

## 4. Éléments de code principaux
- `lib/overview.mjs` : `followUpReports(index, { referenceBranch, currentBranch })` (bilans à lire) et la section `followUps` de `overviewModel` (`followUpsOf`, qui applique `openFollowUps` et `followUpJson` à l'index projeté).
- `lib/cli/overview.mjs` : `readReports`, la lecture des bilans par `cat-file --batch`.
- `lib/relations.mjs` / `lib/cli/relations.mjs` : `directory` par version de branche, `projectIndex`, `fullRefs`.
- `lib/overview-page.mjs` : section « Suites ouvertes » et `TEXTS.unavailableReasons`.
- `types/overview.d.ts` : `OverviewFollowUp`, `OverviewFollowUpCiter`.

## 5. Pistes écartées
- Lire `branch:` de la spec des citeurs : règle de plus que `follow-ups` n'a pas.
- Passer à `overviewModel` une projection calculée par la CLI, ou un lecteur injecté : changement de signature de FEAT-87, ou lecture dans un module pur.
- `git rev-parse` / `show-ref` pour la ref complète : un appel git de plus (AC-10).
- OD1 : ne retenir que les références `rel_origin` de la version de la référence : règle propre à la vue d'ensemble, différente de `follow-ups`.
- OD2 : `reports` obligatoire : aurait changé les appels de FEAT-87 ; la CLI le passe toujours (vérifié en revue de la tranche 2).
- 0.29.0 d'emblée : le second de FEAT-77 et FEAT-88 à fusionner remonte de toute façon.

## 6. Dette assumée
- Une branche de référence qui n'existe que comme tag rend la section vide sans la signaler non disponible (OD3) : limite commune à toute la projection.
- Une suite à la fermeture mal formée paraît ouverte (hors périmètre de l'EPIC : `follow-ups` la signale, `close-check` refuse le bilan).
- Le dossier projeté d'un chantier absent de la référence est son dossier brut : `followUpReports` ne retient que les chantiers `done` dans la référence.
- Un citeur présent dans la référence qui ne cite une suite que sur une autre version la met « en cours » avec « branche de référence » (OD1, même règle que `follow-ups`).
- L'index est projeté deux fois (coût négligeable).

## 7. Suites
- F1 : `followUpReports` et `followUpsOf` (`lib/overview.mjs`) appliquent la même règle (origine `done` dans la référence) ; une source unique éviterait qu'elles divergent (idée de la revue du chantier).

## 8. Verdict de revue
Revues de tranche : tranche 1, aucun point ; tranche 2, aucun point (OD2 vérifié) ; tranche 3, aucun point ; tranche 4, RD1 écarté, RD2 corrigé, puis revue 2 sans point. Revue du chantier : revue 1 RD3 corrigé ; revue 2 RD4 (causé par la correction de RD3) corrigé ; revue 3 sans point. Commit revu : df9cfe1.

| Point | Traitement |
|---|---|
| RD1. Prénom de l'utilisateur dans decisions.md | écarté : trace voulue de qui a décidé, dans un document de chantier |
| RD2. Le démarrage rapide omet les suites ouvertes | corrigé (331a6ef) |
| RD3. L'en-tête de lib/overview.mjs ne cite pas les suites | corrigé (b8be929) |
| RD4. Rejustification incomplète du commentaire de buildWorkItemIndex | corrigé (bf642e3) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-10
