# Bilan : TEC-101 Calculs rendus par la CLI

## 1. Résumé
Cinq skills et l'agent `reviewer` ne refont plus en prose des calculs que la CLI sait faire : étape suivante, points reportés à reprendre, numérotation des points, `AC` de la tranche en cours. `atelier review-ids` et `atelier status --json` rendent ces valeurs. Pour un `SPIKE` sans TDD, la prochaine tranche ne se devine plus, elle se nomme. Livré avec la version 0.41.0 du plugin.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | livré | `review-points-postponed.test.mjs` (3 tests) |
| AC-2 | livré | `review-points-postponed.test.mjs` (2 tests) |
| AC-3 | livré | `review-points-postponed.test.mjs` (4 tests) |
| AC-4 | livré | `review-points-numbering.test.mjs` (2 tests) |
| AC-5 | livré | `review-points-numbering.test.mjs` (1 test) |
| AC-6 | livré | `slices-criteria.test.mjs` (3 tests) |
| AC-7 | livré | `slices-criteria.test.mjs` (3 tests) |
| AC-8 à AC-11 | livrés | en revue : comparaison règle par règle dans `review.md` (revue 1) |
| AC-12 | livré | en revue ; `npm run build` vert dans `site/` |

Aucun écart à la spec. L'`AC-2` d'EPIC-61 a été amendé pendant le cadrage : la CLI ne rend pas la prochaine tranche d'un `SPIKE` sans TDD, `/atelier:build` la demande.

## 3. Choix techniques
- La règle des points reportés reçoit la portée de la revue, et non un numéro limite : elle existe en un seul exemplaire, que TEC-102 reprendra.
- `review-ids` refuse tout argument inconnu, en trop ou répété, avant de lire le projet.
- `sliceCriteria` est calculé à chaque lecture du statut, avec ou sans `--json` : le calcul est pur, sans git.
- Pour un `SPIKE` sans TDD, `implementer` reçoit l'entrée de la tranche demandée, ou de la seule tranche du plan ; sans plan, la spec suffit.

Aucune décision de portée projet : le chantier applique l'ADR 0026.

## 4. Éléments de code principaux
- `lib/review-points.mjs` : `postponedPoints(parsed, scope)`, la règle unique des reports ; `parseReviewIdsArguments`, les arguments de la commande ; paramètre `after` de `nextReviewIds`.
- `lib/review-points-validation.mjs` : `waitingPoints` utilise `postponedPoints`.
- `lib/slices.mjs` : `sliceCriteria(workItem)`.
- `lib/cli/review-points.mjs` et `lib/cli/next-step.mjs` : sorties des deux commandes.
- Skills `sign`, `review`, `write-tests`, `build`, `adr` et `agents/reviewer.md` : la prose lit ces valeurs.

## 5. Pistes écartées
- Une clé de la CLI pour la prochaine tranche d'un `SPIKE` sans TDD : rien n'enregistre les tranches faites, et aucun cas réel ne le justifie.
- Une numérotation à la suite laissée à l'agent, même mieux décrite : aucun test ne l'exécute.
- Un numéro de tranche limite calculé par chaque appelant : ce serait une seconde copie de la règle des reports.

## 6. Dette assumée
- La prose des skills n'est couverte par aucun test : seule la revue l'a vérifiée.
- `postponedPoints` et `nextReviewIds` cherchent la dernière occurrence d'un point par la même boucle.
- `reporté (tranches 2 et 3)`, au pluriel, n'est pas lu comme un report à une tranche, comme avant ce chantier.
- `--after` accepte un numéro démesuré, sans cas réel.
- `reviewer` peut encore devoir ouvrir `plan.md` pour reconnaître un test écrit pour une tranche à venir.
- `/atelier:adr` : le numéro d'un point écarté et non tracé peut être réattribué à la relecture d'un second ADR dans la même session.
- `site/reference/commandes.md` et `site/cycle/revue.md` ne citent que les points ouverts parmi ceux que le reviewer reprend, pas les points reportés.
- Les skills et les agents gagnent 315 mots, à décompter à part pour EPIC-131/AC-6.

## 7. Suites
- F1 : consigner dans `decisions.md` d'EPIC-61, au plus tard à sa clôture, que le lot 3 de son plan cite encore la prochaine tranche d'un `SPIKE` sans TDD, abandonnée par l'amendement de son `AC-2` du 2026-12-23.

## 8. Verdict de revue
Trois revues (tranche unique). La troisième relit la fusion de `main` (FIX-130, EPIC-131) et la version 0.41.0.

| Point | Traitement |
|---|---|
| RD1 | corrigé (0ebd2f4) |
| RD2 | exception acceptée (Opack, 2026-12-23) : commit 9b00e69, amendement de l'EPIC parent validé par l'utilisateur, ne se réécrit pas |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-23
