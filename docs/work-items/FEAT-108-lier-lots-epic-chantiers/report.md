# Bilan : FEAT-108 Lier les lots d'un EPIC à leurs chantiers

## 1. Résumé
Le tableau « Lots » du plan d'un EPIC a désormais une colonne « Chantier » qui dit quels chantiers réalisent chaque lot. La commande `atelier epic-lot` la lit et l'écrit (liste, inscription dans un lot, lot ajouté, reprise par `rel_replaces`). `check-plan` contrôle le plan d'un EPIC, `check-spec` avertit quand un enfant n'y figure pas, et les skills `new`, `plan`, `sign` et `amend` proposent le lot dont l'objectif concorde.
Pour l'utilisateur d'atelier, et pour FEAT-89 (incohérences) et FEAT-107 (titres de session), qui lisent ce lien. Les neuf plans d'EPIC du dépôt sont migrés et l'ADR 0030 est accepté. Version 0.32.0. Livré en 7 tranches, toutes revues, et revue du chantier validée.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 template avec colonne « Chantier » | livré | `test/epic-lots.test.mjs` (1 test) |
| AC-2 `check-plan` d'un EPIC | livré | `test/epic-lots.test.mjs` (7 tests, pur et CLI) |
| AC-3 liste `epic-lot` (texte et `--json`) | livré | `test/epic-lots-command.test.mjs` (4 tests) |
| AC-4 inscription dans un lot, aucun autre octet changé, relance sans effet | livré | `test/epic-lots-command.test.mjs` (5 tests) |
| AC-5 reprise par `rel_replaces` | livré | `test/epic-lots-command.test.mjs` (1 test) |
| AC-6 refus sans écriture | livré | `test/epic-lots-command.test.mjs` (4 tests) |
| AC-7 liens lus dans toutes les versions | livré | `test/epic-lots-command.test.mjs` (3 tests) |
| AC-8 `commit-docs` du plan de l'EPIC parent | livré | `test/commit-docs-epic-plan.test.mjs` (3 tests) |
| AC-9 `/atelier:new` propose le lot | livré | relecture de `skills/new/SKILL.md` (revues tranche 5 et chantier) |
| AC-10 `/atelier:plan` d'un EPIC remplit la colonne | livré | relecture de `skills/plan/SKILL.md` et `agents/planner.md` (revues tranche 5 et chantier) |
| AC-11 migration des neuf plans d'EPIC | livré | relecture (revue tranche 7) et `epicPlanProblems` sur chaque plan |
| AC-12 site | livré | relecture (revue tranche 6) et `npm run build` dans `site/` |
| AC-13 avertissement de `check-spec` | livré | `test/spec.test.mjs` (4 tests) |
| AC-14 `/atelier:sign` et `/atelier:amend` proposent le lot | livré | relecture de `skills/sign/SKILL.md` et `skills/amend/SKILL.md` (revue tranche 5) |
| AC-15 `epic-lot --add` | livré | `test/epic-lots-command.test.mjs` (4 tests) |

Écarts :
- La spec a été amendée en tranche 5 (RD20) : les enfants absents du plan et connus sur d'autres branches s'affichent « <ID> absent du plan, connu sur : <branches> » et non plus « en cours ailleurs », qui était faux pour un enfant `done` ou abandonné non fusionné.
- Les neuf commits de migration sont sous l'identifiant de chaque EPIC (exception RD26).

## 3. Choix techniques
- ADR 0030 : le plan d'un EPIC est écrit une fois ; seuls sa colonne « Chantier » et les lots ajoutés en fin de tableau changent ensuite.
- ADR 0025 et 0026 appliqués : parent et `rel_replaces` lus dans toutes les versions (`parentsOf`, `knownLinks`), enfants par `describeRelation` ; chemin du plan et enfants donnés aux skills par la CLI (`atelier list --json`, `atelier status --json`).
- Écriture du plan par découpe du texte d'origine : seule la cellule ou la ligne ajoutée change, fins de ligne comprises.
- Lecture du tableau par `visibleLines` : un tableau dans un commentaire HTML est ignoré, un commentaire en ligne est lu comme du texte.
- Termes du plan d'EPIC dans `VOCABULARY.epicPlan` (dont « — » et « Chantier »), séparateurs de segments dans `VOCABULARY.plan` pour lever le conflit avec `lib/slices.mjs`.
- La concordance d'objectif entre lot et enfant est un jugement de la skill, décidé par l'utilisateur ; la CLI n'écrit que le choix.

## 4. Éléments de code principaux
- `plugins/atelier/lib/epic-lots.mjs` : logique pure. `readLotsTable` et `epicPlanProblems` lisent et contrôlent le tableau. `withWorkItemInLot`, `withAddedLot` et `replacedIn` écrivent. `epicLotListing` construit la liste, `missingLotWarning` l'avertissement de `check-spec`, et `objectiveProblem` valide l'objectif de `--add`.
- `plugins/atelier/lib/cli/epic-lots.mjs` : `commandEpicLot` (la commande `atelier epic-lot`, avec `resolveEpicPlan` commun à la liste et à l'écriture) et `lotWarningFor` (appelé par `check-spec`).
- `plugins/atelier/lib/cli/commit-docs.mjs` : accepte le `plan.md` de l'EPIC parent avec la spec de l'enfant.
- `plugins/atelier/lib/cli/spec.mjs`, `lib/cli/slices.mjs`, `lib/cli/tdd.mjs` : l'avertissement de `check-spec` et `check-plan` d'un EPIC.
- `plugins/atelier/skills/new/SKILL.md` §6 « Choisir le lot » : la procédure de référence, à laquelle renvoient `sign`, `amend` et `plan`.
- `plugins/atelier/templates/plan-epic.md` et `site/fondations/types.md` (section EPIC).

## 5. Pistes écartées
- Un numéro de lot dans l'en-tête de l'enfant (`epic_lot`), le lot « le moins éloigné » quand aucun ne concorde, l'enfant laissé hors du plan, et la réécriture libre du plan (voir ADR 0030).
- Filtrer les enfants abandonnés, partout ou ailleurs : contraire à l'ADR 0025 (RB1, RD21).
- Lire le seul `rel_parent` de la version courante, dans `check-spec` et `/atelier:plan` : contraire à l'ADR 0025 (RB2, RB3).
- Écrire la colonne directement depuis `/atelier:plan` : il inscrit toujours par `atelier epic-lot`.
- Une page du site dédiée aux lots, redondante avec la section EPIC.
- Scinder l'ADR 0030 en deux (colonne et gel du plan), point AD4.

## 6. Dette assumée
- Retirer un identifiant de la colonne ou le déplacer hors reprise n'a pas de commande : cela se fait à la main, tracé dans le `decisions.md` de l'EPIC (ADR 0030).
- Rien ne signale une édition à la main bien formée du plan d'un EPIC : la revue la voit (ADR 0030, limite au sens de l'ADR 0004).
- Deux enfants inscrits sur des branches parallèles ne se voient pas avant fusion, d'où un conflit de fusion possible (`site/reference/limites.md`).
- Les branches qui n'ont pas fusionné `main` afficheront « Le plan de EPIC-x est à corriger » jusqu'à leur prochaine fusion de `main`.
- Un EPIC clos reçoit encore la proposition `epic-lot` dans l'avertissement de `check-spec`, alors qu'`epic-lot` le refuse.
- Trois chemins mènent au plan de l'EPIC parent (`commit-docs`, `check-spec`, `epic-lot`) : à factoriser s'il en vient un quatrième.
- Tests faibles notés au build : purs `withWorkItemInLot` et `withAddedLot` absents, cas non couverts (parent non EPIC, EPIC clos, chemin relatif pour `commit-docs`, parent sur une autre branche pour `check-spec`), et deux imports de `helpers` à fusionner dans `epic-lots-command.test.mjs`.

## 7. Suites
- F1 : `atelier check-plan <chemin>` juge un plan d'après le type du chantier actif, et pas d'après celui du plan : lancé depuis un enfant, il refuse tout plan d'EPIC.
- F2 : permettre à `atelier commit-docs` de commiter, sous l'identifiant du chantier qui migre, un document d'un autre chantier (cause de l'exception RD26).
- F3 : pour FEAT-89, décider quelle version du plan d'EPIC fait foi pour le contrôle de divergence entre plan et `rel_parent` (ADR 0025 : la vue d'ensemble juge dans la branche de base ; le plan se lit dans l'arbre courant), point AD5 de la relecture de l'ADR 0030.
  - faite le 2026-12-11 : la spec de FEAT-89 (AC-17, AC-19, amendement du 2026-12-11) lit le plan d'EPIC dans la branche de base de l'EPIC, sa branche d'intégration sinon la branche de référence (ADR 0041), et admet l'inscription portée par la branche de l'enfant
- F4 : un enfant déjà inscrit dans un lot qui déclare ensuite `rel_replaces: X` laisse X dans la cellule de son lot à lui : décider si `epic-lot` doit le signaler.

## 8. Verdict de revue
Revues de tranche : tranche 1, 4 revues (RD1 à RD7) ; tranche 2, 3 revues (RD8, RD9) ; tranche 3, 2 revues (RB1, RD10 à RD12) ; tranche 4, 2 revues (RB2, RD13, RD14) ; tranche 5, 2 revues (RB3, RD15 à RD21) ; tranche 6, 2 revues (RD22 à RD25) ; tranche 7, 1 revue (RD26, RD27). Revue du chantier : revue 1 (RD28 à RD31), revue 2 sans point. Commit revu : c1f9f60. Relecture de l'ADR 0030 : AB1, AD1 à AD3 corrigés, AD4 écarté, AD5 en suite F3.

| Point | Traitement |
|---|---|
| RB1. Un enfant abandonné seulement sur une autre branche sortait des enfants connus ailleurs, contre l'ADR 0025 | corrigé (9f39d4c) |
| RB2. `check-spec` ne comptait que le `rel_parent` de la spec lue, contre l'ADR 0025 | corrigé (9b848d3) |
| RB3. `/atelier:plan` repérait les enfants par le seul parent de la version montrée, contre l'ADR 0025 | corrigé (a47cd50) |
| RD1. Masquage des commentaires réécrit au lieu de `visibleLines` | corrigé (8d00908) |
| RD2. Un `\|` dans le texte d'un lot donnait un nombre de cellules faux sans nommer la cause | corrigé (c795a2c) |
| RD3. Identifiant ou ordre en double : seul le second lot était nommé | corrigé (4e56258) |
| RD4. Plan et `decisions.md` muets sur le changement de lecture de RD1 | corrigé (33e30e5) |
| RD5. Conseil « retire le \| » donné aussi quand une cellule manque | corrigé (b2fc96d, 83aabff) |
| RD6. Libellés de RD3 ambigus | corrigé (83aabff) |
| RD7. Lot nommé par son seul ordre, même en double | corrigé (cd5423a) |
| RD8. La reprise par `rel_replaces` retirait X sans le dire | corrigé (28a1412) |
| RD9. Identifiant remplacé recalculé dans `lib/cli` | corrigé (814146f) |
| RD10. Deux commentaires faux | corrigé (66b97b1) |
| RD11. Branches d'un enfant recalculées au lieu de `describeRelation` | corrigé (6e50635) |
| RD12. Garde d'usage illisible | corrigé (25e7bd7) |
| RD13. Paramètre `config` inutilisé dans `lotWarningFor` | corrigé (9b848d3) |
| RD14. `decisions.md` décrivait OD19 avec l'ancien choix | corrigé (c6e94e1) |
| RD15. Renvoi « second bloc ci-dessous » faux dans `new` | corrigé (a47cd50) |
| RD16. `sign` : plan de l'EPIC jamais commité si la spec n'est pas signée | corrigé (a47cd50) |
| RD17. `amend` refusé : plan de l'EPIC gardant un enfant dont le parent est annulé | corrigé (a47cd50), option (a) de Didier |
| RD18. `/atelier:plan` reproposait les lots déjà validés | corrigé (a47cd50) |
| RD19. La relance du planner n'emportait pas les enfants de l'EPIC | corrigé (a47cd50) |
| RD20. La spec nommait encore « en cours ailleurs » | spec amendée (4f941d2) |
| RD21. `/atelier:plan` écartait les enfants abandonnés | corrigé (ec704f2), option (b) de Didier |
| RD22. « Une seule exception » au plan écrit une fois, sur le site | corrigé (81ec47c) |
| RD23. Reprise par `rel_replaces` décrite de façon ambiguë sur le site | corrigé (81ec47c) |
| RD24. Contrôles de `check-plan` d'un EPIC sans le nombre de cellules, sur le site | corrigé (81ec47c) |
| RD25. Build du site non vérifié | sans objet : build vert |
| RD26. Neuf commits de migration sous l'identifiant de chaque EPIC | exception acceptée par Didier le 2026-12-10 : `commit-docs FEAT-108` refuse ces plans et des commits poussés ne se réécrivent pas ; suite F2 |
| RD27. Le lot 7 d'EPIC-14 renvoie à une entrée de `decisions.md` qui n'est que sur la branche de FEAT-111 | exception acceptée par Didier le 2026-12-10 : renvoi vide seulement jusqu'à la fusion de FEAT-111 |
| RD28. Commentaire du template de plan d'EPIC sans l'exception de la colonne | corrigé (1045851) |
| RD29. `objectiveProblem` rangée dans `lib/cli/` | corrigé (c14991e) |
| RD30. L'ADR 0030 et le site interdisaient la correction à la main prévue par la spec | corrigé (aa42ae9, 18a7687), option (a) de Didier |
| RD31. Ancien libellé « en cours ailleurs » dans un nom de test et un commentaire | corrigé (9641fd4), option (a) de Didier |

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-10
