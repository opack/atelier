# Bilan : FEAT-87 Vue d'ensemble locale et son contrat JSON

## 1. Résumé
`atelier overview` (et la skill `/atelier:overview`) calcule le modèle de la vue d'ensemble des chantiers (`--json`, contrat `schemaVersion: 1` déclaré dans `types/overview.d.ts`) et en tire une page HTML autonome (`--html`, `--open`) : chantiers ouverts, clos repliés (dont ceux en attente de livraison), prêts et bloqués, liste et graphe SVG des relations. Lot 2 d'EPIC-73, en 4 tranches TDD ; version 0.26.0. La règle du contrat est l'ADR 0024, accepté.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | `overview-command.test.mjs` |
| AC-2 | livré | `overview.test.mjs`, `overview-command.test.mjs` |
| AC-3 | livré | `overview.test.mjs`, `overview-command.test.mjs` |
| AC-4 | livré | `overview-command.test.mjs` |
| AC-5 | livré | `overview-page.test.mjs` |
| AC-6 | livré | `overview-page.test.mjs`, `overview-graph.test.mjs` |
| AC-7 | livré | `overview-escape.test.mjs` |
| AC-8 | livré | `overview-contract.test.mjs` |
| AC-9 | livré | `overview-html.test.mjs` |
| AC-10 | livré | `overview-html.test.mjs` |
| AC-11 | livré | `overview-html.test.mjs` |
| AC-12 | livré | `overview-companion.test.mjs` |
| AC-13 | livré | `overview-contract.test.mjs` |
| AC-14 | livré, vérifié par revue | `skills/overview/SKILL.md`, `site/reference/commandes.md` (revue 1 du chantier) |

Écarts, tous passés par amendement : `closed` suit le statut de la version montrée par `atelier list` et non l'arbre courant (RB1, ADR 0025) ; clé `awaitingDelivery` et mention « Clos (en attente de livraison) », demandées par Didier ; relations dédoublonnées avec la suite citée et triées par numéro.

Performance (exigence non fonctionnelle, mesurée à la revue du chantier le 2026-12-09, sur ce dépôt : 99 chantiers, 38 branches distantes, médiane de 7 lancements) : `atelier overview --json` 197 ms, `atelier list --all --json` 146 ms, `atelier list --ready --json` 200 ms. `overview` lance 8 appels git, exactement ceux de `list --ready` (6 pour `list --all`) : le surcoût est celui de la section prêts et bloqués, et aucun appel ne dépend du nombre de chantiers ni de branches.

## 3. Choix techniques
- ADR 0024 : le modèle de la vue d'ensemble est un contrat versionné, en codes (accepté le 2026-12-09).
- ADR 0025 (accepté avec FEAT-86) appliqué : `closed` par la version montrée, `awaitingDelivery` par la projection de la branche de référence (`projectIndex`, sans appel git de plus).
- Une seule construction de l'index, partagée par `workItems`, `relations` et `ready` (`readyOfIndex`, comme `list --ready`).
- Règle du parent partagée : `parentsOf` dans `lib/relations.mjs`, reprise par `lib/ready.mjs` (RD1) ; `warnDuplicates` déplacé dans `lib/cli/relations.mjs`.
- Page : un seul `TEXTS` indexé par code (`textOf` sur `Object.hasOwn`), un code ou une section inconnus affichés tels quels plutôt qu'une erreur ; modèle embarqué en `<script type="application/json">` ; aucune ressource externe ni JavaScript exécutable.
- Graphe : `graphLayout(model)` pur (rangs par plus long chemin sur `parent` et `depends-on`, cycle ignoré, colonnes dans l'ordre des chantiers) ; rendu SVG à traits droits fléchés, un style par relation, couleur par statut, statut écrit en texte ; la liste texte des relations fait foi (`aria-describedby`).
- Sans branche de référence, `ready` reste affichée en partiel, `unavailable` vide.
- Page par défaut dans `.atelier/overview.html`, exclusion git posée par `ensureAtelierDirectory` (RD10) ; racine par `findProjectRoot()` comme le reste d'atelier.

## 4. Éléments de code principaux
- `plugins/atelier/lib/overview.mjs` : `overviewModel` (une ligne d'assemblage par section, pour les lots suivants), `relationsOf`, `parseOverviewArguments`.
- `plugins/atelier/lib/cli/overview.mjs` : la commande (lectures, `--json`, écriture et ouverture de la page).
- `plugins/atelier/lib/overview-page.mjs` : `renderOverviewPage`, `TEXTS`, sections dans l'ordre chantiers, prêts et bloqués, relations.
- `plugins/atelier/lib/overview-graph.mjs` : `graphLayout`.
- `plugins/atelier/types/overview.d.ts` : le contrat.
- `plugins/atelier/skills/overview/SKILL.md` ; site : `site/reference/commandes.md`.

## 5. Pistes écartées
- Réutiliser les phrases de la sortie texte de FEAT-86 dans la page : la page garde un seul `TEXTS`.
- Un filtre dans la page : il demande du JavaScript, prévu à partir du lot 4.
- Déclarer `ready` « non disponible » sans branche de référence : la section est partielle, pas vide.
- Faire monter `origin` et `replaces` dans les rangs du graphe : non demandé, crée des cycles artificiels.
- Réduire les croisements du graphe : hors périmètre (voir F1).
- `git rev-parse --show-toplevel` propre à la commande : divergerait des autres commandes dans un worktree.
- Sortir le versionnement de l'ADR 0024 dans un ADR séparé : les trois règles forment un seul contrat.

## 6. Dette assumée
- `escapeRegExp` recopié dans `test/helpers-overview-page.mjs` (RD8, exception acceptée).
- La page affiche tous les chantiers, clos repliés, sans filtre : elle grossira avec le dépôt (filtre attendu au lot 4 ou 7 d'EPIC-73).

## 7. Suites
- F1 : mise en page du graphe des relations (OD11) : sur ce dépôt, la plupart des traits passent sous d'autres nœuds et le SVG dépasse 1 500 px de large ; réduire les croisements ou changer de disposition. La liste texte fait foi en attendant.

## 8. Verdict de revue
Revues : tranche 1 (2 revues), tranche 2 (1), tranche 3 (2), tranche 4 (2), chantier (2 ; la revue 2 sans point). Revue du chantier enregistrée au commit 23c8d09.

| Point | Traitement |
|---|---|
| RB1 | spec amendée (3118967), test ajouté (9c09e46, d609b17), corrigé (8e2cba3) |
| RD1 | corrigé (8e2cba3) |
| RD2 | corrigé (8e2cba3) |
| RD3 | corrigé (22701f7), reporté de la tranche 1 |
| RD4 | corrigé (9c09e46) |
| RD5 | corrigé (22701f7), reporté de la tranche 1 |
| RD6 | corrigé (22701f7), reporté de la tranche 2 |
| RD7 | corrigé (6882058), reporté de la tranche 2 |
| RD8 | exception acceptée (Didier, 2026-12-09) |
| RD9 | corrigé (ab8ec8d) |
| RD10 | corrigé (a6b4370), test ajouté (a4ed64b) |
| RD11 | test ajouté (e9681d2), corrigé (9d7bd79) |
| RD12 | corrigé (8d4e24c) |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-09
