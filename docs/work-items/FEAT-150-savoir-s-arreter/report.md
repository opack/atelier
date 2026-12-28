# Bilan : FEAT-150 Savoir s'arrêter : relectures bornées et objectifs en ratio

## 1. Résumé
Atelier sait désormais s'arrêter : un relecteur ne repasse pas de lui-même au-delà d'une limite réglable (`maxReviewPasses`, 2 par défaut), un cas improbable reste un point tracé que l'on conseille de ne pas corriger, et un objectif de réduction s'écrit en ratio.
Les règles sont dans la CLI, les skills, les quatre relecteurs et le site.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | Livré | `review-points-validation-command.test.mjs`, `[FEAT-150 AC-1]` |
| AC-2 | Livré | `review-points-validation-command.test.mjs`, `[FEAT-150 AC-2]` |
| AC-3 | Livré | `review-points-validation-command.test.mjs`, `[FEAT-150 AC-3]` ; arrêt des skills vérifié en revue |
| AC-4 | Livré | Vérifié en revue (skills `review`, `build`, `sign`, `adr`) |
| AC-5 | Livré | Vérifié en revue (agents `reviewer`, `overfit-checker`, `spec-critic`, `test-reviewer`) |
| AC-6 | Livré | Vérifié en revue (skill `new`, agent `spec-critic`) |
| AC-7 | Livré | Vérifié en revue ; `npm run build` dans `site/` sans erreur |

Aucun écart à la spec.

## 3. Choix techniques
- Pas d'ADR pour la limite : la clé et sa page la portent (decisions.md, 2026-12-28).
- Une réouverture des tests à la limite n'impose pas de nouveau passage d'`overfit-checker` (decisions.md, 2026-12-28).
- Le défaut vit dans `DEFAULT_CONFIG` (decisions.md, 2026-12-28).

## 4. Éléments de code principaux
- `lib/review-points.mjs`, `resolveMaxReviewPasses` : valide la limite, sans repli sur le défaut.
- `lib/cli/review-points.mjs` : `atelier review-ids --json` rend `maxReviewPasses` et `maxReviewPassesProblem`.
- `skills/{review,build,sign,adr}/SKILL.md`, « Limite de passages » : ce qui se passe à la limite.
- `agents/*.md`, « Cas improbable » : le verdict et ses exceptions.
- `site/cycle/revue.md`, « Cas improbable » et « Relance » : la règle pour l'utilisateur.

## 5. Dette assumée
- La limite se compte par commande pour `overfit-checker` et `spec-critic` : une nouvelle session repart de zéro.
- `lib/common.mjs` est à 399 lignes pour un seuil de 400 : son prochain ajout demandera de le scinder.

## 6. Suites
- F1 : aligner deux phrases du site sur la règle : `site/reference/glossaire.md` définit la revue sans la limite de passages, et `site/fondations/supervision.md` ne dit pas que l'utilisateur tranche toujours un cas improbable de spec ou d'ADR.

## 7. Verdict de revue
Points et traitements : `review.md`.

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-28
