# Bilan : FEAT-77 Supervision light

## 1. Résumé
La supervision `light` est complète : les relecteurs classent leurs points (correction directe, décision, information), les skills `review`, `build` et `write-tests` appliquent la table de l'ADR 0019, et l'IA valide seule une revue de tranche ou le commit d'une tranche quand la CLI dit qu'aucun point n'attend l'humain (`review-ids --json`, `status --json`). Règles communes à tous les niveaux : relances bornées à deux revues, `plan.md` tenu à jour, marqueur `(Claude)`, sollicitations avec options. Version 0.29.0, cinq tranches, deux revues du chantier.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : validation `ai` ou `user` selon les points de la portée, sections illisibles, reports non repris | livré | `test/review-points-validation.test.mjs`, `test/review-points-validation-command.test.mjs` |
| AC-2 : `full`, revue du chantier, tranche unique, EPIC → `user` ; supervision invalide ; hors revue ; revue enregistrée obsolète → `user` (amendement du 2026-12-10) | livré | mêmes fichiers |
| AC-3 : `reviewCount` de la portée seule, sections sans portée d'une tranche unique | livré | mêmes fichiers |
| AC-4 : classement des points par le reviewer et l'overfit-checker | livré, vérifié par la revue | `agents/reviewer.md`, `agents/overfit-checker.md` |
| AC-5 : skill `review` en `light` | livré, vérifié par la revue | `skills/review/SKILL.md` |
| AC-6 : commit sans question de `build` en `light`, tranche non reprise (`resumedSlice`) | livré, vérifié par la revue | `skills/build/SKILL.md` |
| AC-7 : arrêt sur amendement et sur assertion figée, ajout de test sans accord en `light` | livré, vérifié par la revue | skills `review`, `build`, `write-tests` |
| AC-8 : relances sur le diff des corrections, au plus deux revues d'elles-mêmes | livré, vérifié par la revue | `skills/review/SKILL.md`, `agents/reviewer.md` |
| AC-9 : écart au plan commité par `commit-docs`, marqueur `Claude` | livré, vérifié par la revue | skills `build`, `review`, `templates/decisions.md` |
| AC-10 : sollicitations avec options, recommandation et conséquence | livré, vérifié par la revue | skills `review`, `build`, `write-tests` |
| AC-11 : site (supervision, cycle, commandes) | livré, vérifié par la revue | `site/fondations/supervision.md`, `site/cycle/`, `site/reference/commandes.md`, note « Mise à jour vers 0.29 » |
| AC-12 : `resumedSlice` de `status --json`, `reopen-tests --ai` | livré | `test/slices.test.mjs`, `test/tdd-slice.test.mjs` |

Écarts : AC-12 et le volet « revue obsolète » d'AC-2 sont nés de la revue du chantier (amendements du 2026-12-10, RB2, RD33, RD34, OD8, OD9). EPIC-68 AC-3 se vérifie sur le lot 3, mené en `light` après la fusion de celui-ci.

## 3. Choix techniques
- Qui valide une revue est calculé par une fonction pure (`reviewValidation`) exposée par `atelier review-ids --json`, jamais déduit de `review.md` par la skill (ADR 0026 : la CLI porte les règles).
- Règle fermée : seuls `corrigé` et `test ajouté` libèrent un point à discuter ; tout bloquant de la portée, un report non repris ou une section illisible renvoient à l'utilisateur ; une validation vide n'est jamais une validation par l'IA.
- La tranche reprise (RD22) est un fait de la CLI (`resumedSlice`) : entrée d'amendement décidée par l'utilisateur depuis le début de la tranche (`slice_base`, en compagnon le commit du compagnon qui l'a écrit, sinon l'ajout de `plan.md`, sinon la création de la spec) ; un début illisible vaut « reprise », pour que l'erreur sollicite l'utilisateur au lieu de commiter à sa place.
- Une réouverture faite par l'IA seule porte `(Claude)` après le hash du gel quitté (les lecteurs des réouvertures cherchent « tests rouverts » en tête d'entrée).
- Le marqueur `(Claude)` des entrées de `decisions.md` reste du texte libre ; celui des réouvertures est dans `VOCABULARY` (lu par du code).
- `WORK_ITEM_SLICE` remplace le littéral `'chantier'` dans sept modules.
- Pas de nouvelle commande ; aucune décision de portée projet hors des ADR existants (0019, 0026).

## 4. Éléments de code principaux
- `plugins/atelier/lib/review-points-validation.mjs` : `reviewValidation`, cœur de la validation (portée, revues comptées, points en attente, raison).
- `plugins/atelier/lib/cli/review-points.mjs` : `review-ids --json`, niveau résolu comme `status`, état de la revue enregistrée.
- `plugins/atelier/lib/slices.mjs` (`sliceResumed`) et `lib/cli/slices.mjs` (`resumedSliceFact`, début de la tranche).
- `plugins/atelier/lib/tdd.mjs`, `lib/cli/tdd.mjs` : `reopen-tests --ai`.
- `plugins/atelier/skills/review/SKILL.md` (§2 classement et relances, §5 validation), `skills/build/SKILL.md` (§3 commit), `skills/write-tests/SKILL.md` (réouverture en `light`).
- `plugins/atelier/agents/reviewer.md`, `agents/overfit-checker.md` : « Classer chaque point à discuter ».

## 5. Pistes écartées
- Une nouvelle commande de validation : `review-ids --json` porte déjà la portée et les points (choix de Didier).
- Juger la tranche reprise sur les seuls faits de la session (option b de RB2) : moins cher, mais l'IA aurait commité seule une tranche reprise dans une nouvelle session.
- Ne compter que les revues postérieures à l'enregistrement d'une revue obsolète (option b de RD36) : cas particulier de ~20 lignes ; la raison de validation le signale à la place.
- Documenter la limite du compagnon (option b d'OD8) : `light` y aurait été sans effet.
- Une garde technique empêchant `set-reviewed` sans accord : hors périmètre, les niveaux s'appliquent par consignes (ADR 0019).

## 6. Dette assumée
- `review-ids` rend `ai` quand des points à discuter sont `corrigé`, même si certains étaient des décisions tranchées par l'humain : elle ne voit que le traitement. Une décision a déjà eu l'humain, la revue n'a donc rien d'invalide ; seul le récit l'ignore.
- Pendant la portée « chantier », une seule entrée décidée par l'utilisateur fait valider par lui tous les commits de `build` suivants de cette portée (voulu par la spec).
- `reopen-tests` retire tout mot `--ai` de la raison, où qu'il soit.
- `status --json` lance deux à trois `git` de plus (`resumedSlice`), limité à `--json`.
- Idées du vérificateur de la tranche 1 sans traitement : report hors tableau d'une section passée non lu, `last_slice` absent lu comme l'infini, tranche 0.
- Ce chantier a tourné avec le plugin de main (ADR 0008) et sans l'agent `implementer` ni les skills dans les fils de Projet : il n'a éprouvé son propre comportement qu'en le suivant à la main.

## 7. Suites
- F1 : ajouter un test de la lecture d'une réouverture marquée `(Claude)` par les tests nouveaux (`reopeningStartOf`, `new-tests`), vérifiée à la main seulement (revue 2 du chantier).
- F2 : `new-tests --json` ne liste pas un test figé d'un autre chantier modifié pendant une réouverture (`wholeFiles` vide) ; il a fallu le signaler à la main au relecteur de tests (essai FEAT-74/F3, tranche 1).
- F3 : le relecteur de tests a laissé passer les deux tests de la première réouverture de la tranche 1 (identifiant français, liste de `VOCABULARY`) : à éprouver de nouveau sur le lot 3 d'EPIC-68, mené en `light` après la fusion.
- F4 : `site/cycle/signature.md` et `skills/sign` n'annoncent, pour `light`, que le relecteur de tests, et `skills/sign` écrit « le défaut » au lieu de « la valeur par défaut » (informations de la revue 1 de la tranche 5).

## 8. Verdict de revue
Revues : tranche 1 (2 revues), tranche 2 (2), tranche 3 (2), tranche 4 (2), tranche 5 (2), chantier (2, la seconde sans troisième par choix de Didier). Revue du chantier enregistrée à `aff8958`. Essai du relecteur de tests (FEAT-74/F3) : 5 corrections directes pertinentes en tranche 1, 0 décision ; il a raté les deux tests de la première réouverture (F3) et n'a pas vu seul le test figé modifié (F2).

| Point | Traitement |
|---|---|
| RB1 | corrigé (411bcf8), test ajouté (067591f) |
| RB2 | corrigé (14428bd), spec amendée (4ca33af), tests 0996a27 |
| RD1 | corrigé (411bcf8), test ajouté (067591f), spec amendée (75bb5ac) |
| RD2 | spec amendée (75bb5ac), plan mis à jour (5652113) |
| RD3 | corrigé (411bcf8) |
| RD4, RD5, RD6 | corrigé (c12aff9) |
| RD7 | corrigé (c9bca90) |
| RD8, RD9, RD10, RD11 | corrigé (abd222f) |
| RD12, RD13 | corrigé (26a40eb) |
| RD14 à RD21 | corrigé (f7f74d3) |
| RD22 à RD25 | corrigé (05ba9ad) |
| RD26 | corrigé (ba1021b, puis ac7734c) |
| RD27, RD28, RD29 | corrigé (ba1021b) |
| RD30 | corrigé (ac7734c) |
| RD31 | corrigé (96f3d0a) |
| RD32 | corrigé (9992046) |
| RD33, RD34 | corrigé (14428bd), spec amendée (4ca33af) |
| RD35 | corrigé (e572fae) |
| RD36 | corrigé (f4af346), tests e9657a8 |

Points de surapprentissage du chantier : OB1, OD1 (tranche 1, tests 8dbd1c8), OD3 exception acceptée, OD4 corrigé ; OD6 à OD9 (revue du chantier) corrigés (14428bd, tests 56d4c39 et 7999259).

- Verdict : accepté
- Validé par : Didier
- Date : 2026-12-10
