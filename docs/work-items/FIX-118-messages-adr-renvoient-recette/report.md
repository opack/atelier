# Bilan : FIX-118 Faire renvoyer les messages ADR de la CLI à la recette de création

## 1. Résumé
Les trois messages de la CLI qui conseillaient `atelier adr new` seul (fin de `close-check`, portée projet sans numéro, garde d'écriture sur un ADR figé) donnent maintenant la recette de création d'un ADR de `/atelier:plan` §5 étape 4 (ADR 0047), écrite une seule fois dans `lib/adr.mjs`.
Le message de `close-check` pour un numéro en double décrit en plus toute la renumérotation de `/atelier:close`.
Pour les agents qui suivent un message de la CLI hors de toute skill. État : livré, revu, tests verts.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 : close-check en double donne la recette et la renumérotation | livré | `close-adr.test.mjs` « atelier close-check : ADR en double, renvoi à la recette » [FIX-118 AC-1] |
| AC-2 : portée projet sans numéro donne la recette | livré | `close-adr.test.mjs` « ADR à la clôture : renvoi à la recette de création » [FIX-118 AC-2] |
| AC-3 : la garde sur un ADR figé donne la recette | livré | `write-guard-adr.test.mjs` « renvoi à la recette de création » [FIX-118 AC-3] |
| AC-4 : tout texte de lib/ qui contient `adr new` (hors USAGE) donne la recette | livré | `architecture-adr.test.mjs` [FIX-118 AC-4], et le contrôle `adrRecipeProblems` éprouvé par ses propres tests |
| AC-5 : l'étape 4 du §5 de `/atelier:plan` porte la recette | livré | `docs-adr.test.mjs` [FIX-118 AC-5] |

Écart à la spec : la recette nomme aussi `atelier commit-docs <ID> 'propose ADR NNNN'` pour la réservation (OD3, décision de l'utilisateur), et le message de `close-check` nomme `atelier commit-docs <ID> 'renumber ADR …'` (OD2) : plus précis que le résumé en trois temps de SD3, sans le contredire.

**Cause réelle** : confirmée. FIX-113 n'avait repris que les skills et le site ; les textes de la CLI, écrits avant l'ADR 0047, étaient restés. Le message de `close-check` était de plus incomplet pour la renumérotation (aucun report du contenu de l'ancien ADR : suivi à la lettre, il faisait recréer un ADR vide puis supprimer l'ancien), défaut relevé par l'overfit-checker (OD1).

**Autres endroits du même schéma** : aucun dans `lib/`, `bin/` et `hooks/` (seul reste le texte d'usage `USAGE` de `atelier adr`, hors périmètre). Le test AC-4 garde ce périmètre pour les template literals.

## 4. Éléments de code principaux
- `plugins/atelier/lib/adr.mjs` : `ADR_CREATION_RECIPE`, seule source du texte de la recette ; message de portée projet sans numéro dans `adrCloseProblems`.
- `plugins/atelier/lib/cli/close.mjs` : `formatCloseProblems`, message `adrAfter` (recette + renumérotation de `/atelier:close`).
- `plugins/atelier/lib/write-guard.mjs` : raison du refus d'écriture d'un ADR figé.
- `plugins/atelier/test/helpers-adr.mjs` : `adrRecipeProblems`, le contrôle de la recette partagé par les tests.

## 7. Suites
- F1 : `/atelier:sign` a écrit `signed_by: Claude` (dcb7e85) parce qu'en session cloud l'auteur git s'appelle « Claude » ; l'utilisateur l'a corrigé à la main (0be5236). Vérifier d'où vient le nom du signataire, en regard de l'ADR 0013.
- F2 : la recette écrit `atelier adr new <slug> <titre>` sans guillemets autour du titre, alors que la skill écrit `'<titre>'` ; un titre en plusieurs mots échoue sur une erreur d'usage.

## 8. Verdict de revue
Revue 1 (chantier à tranche unique, 2026-12-13, commit revu 3c9f325, enregistrée à a248d26) : aucun bloquant, un point corrigé, une exception acceptée.

| Point | Traitement |
|---|---|
| RD1. Le commit `renumber` présenté comme tenant lieu du commit de réservation | corrigé (a248d26) |
| RD2. Commit hors convention `0be5236 Update spec.md` | exception acceptée (Opack : commit déjà poussé, fait dans l'interface GitHub) |

Points de surapprentissage (build) : OD1 et OD2 corrigés (corrections directes), OD3 tranché par l'utilisateur (la recette nomme `atelier commit-docs`).

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-13
