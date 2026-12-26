# Bilan : FIX-130 La fermeture d'une suite ne compte pas comme un livrable

## 1. Résumé
Fermer une suite d'un autre chantier, ou inscrire un enfant dans un lot de son EPIC, faisait passer un chantier sans code pour implémenté : `atelier status` proposait la revue, et `set-reviewed` acceptait une tranche vide. Ces deux écritures de gestion ne comptent plus comme livrées ; tout le reste compte comme avant. Version 0.40.4.

**Cause réelle** : celle de la spec, confirmée par reproduction. `deliveredFiles` comptait tout fichier hors du dossier du chantier actif. Ce choix de FIX-48 (AC-1) visait les tranches qui livrent des documents d'autres chantiers ; il n'avait pas prévu les écritures de gestion d'atelier dans ces mêmes dossiers.

**Même schéma ailleurs** : l'inscription dans un lot (`plan.md` de l'EPIC parent), trouvée au cadrage et corrigée ici ; un ADR accepté avant tout code, laissé tel quel (voir « Dette assumée »). L'obsolescence de la revue (`reviewCodeFiles`) n'est pas touchée : elle ignore déjà les documents de chantier.

## 2. Livré vs spécifié
| Critère | Statut | Test |
|---|---|---|
| AC-1 | tenu | `slices-delivered.test.mjs`, tests `[FIX-130 AC-1]` |
| AC-2 | tenu | `slices-delivered.test.mjs`, tests `[FIX-130 AC-2]` |
| AC-3 | tenu | `slices-delivered.test.mjs`, tests `[FIX-130 AC-3]` |
| AC-4 | tenu | `slices-delivered.test.mjs`, test `[FIX-130 AC-4]` |
| AC-5 | tenu | `slices-delivered.test.mjs` et `conventions-commits.test.mjs`, tests `[FIX-130 AC-5]` |
| AC-6 | tenu | `slices-delivered.test.mjs`, test `[FIX-130 AC-6]` |
| AC-7 | tenu | `slices-delivered.test.mjs`, tests `[FIX-130 AC-7]` |
| AC-8 | tenu, vérifié à la revue | relecture de `site/cycle/revue.md`, `site/reference/commandes.md` et de la skill `review` |
| AC-9 | tenu | `slices-delivered.test.mjs`, test `[FIX-130 AC-9]` |
| AC-10 | tenu | `conventions-commits.test.mjs`, test `[FIX-130 AC-10]` |

Aucun écart avec la spec. Les tests ont été rouverts une fois, pour en ajouter deux (OD1, OD3).

## 3. Choix techniques
- Le filtre s'applique commit par commit : seul le bilan nommé par le sujet de fermeture est écarté, un autre fichier du même commit compte.
- Une fermeture se reconnaît en reconstruisant le sujet attendu selon `commitFormat`, avec ou sans `<ID>` ; `closesFollowUp` et `check-commits` ne changent pas.
- Le plan de l'EPIC parent se trouve par le `rel_parent` de la spec, sans construire l'index des chantiers.
- La règle est pure et la lecture de git reste unique, groupée par commit.

## 4. Éléments de code principaux
- `lib/slices.mjs` : `withoutAtelierWrites` (la règle), appliquée avant `deliveredFiles` ; `commitsOfLog` rend le sujet et les fichiers de chaque commit.
- `lib/conventions.mjs` : `followUpClosingId`, le chantier dont un sujet ferme une suite ou annule la fermeture.
- `lib/cli/slices.mjs` : `sliceDeliveredFiles`, point d'entrée commun à `status` et à `set-reviewed`.

## 5. Pistes écartées
- Exclure tous les documents des autres chantiers : une tranche de migration de bilans serait de nouveau refusée (FIX-48 AC-1).
- N'exclure que les commits portant l'identifiant d'un autre chantier : le plan de l'EPIC, commité sous l'identifiant de l'enfant, passerait encore.
- Compter depuis la signature de la spec : une fermeture faite après la signature déclencherait le même défaut.

## 6. Dette assumée
- La fermeture se reconnaît au sujet du commit : sous un autre sujet, après un squash, dans un conflit de fusion ou par `Reapply "…"`, elle compte encore.
- Les autres documents d'un second chantier mené sur la même branche comptent toujours.
- Un ADR accepté avant tout code compte comme livré, donc `status` propose la revue : un ADR peut être le livrable d'une tranche.
- Un EPIC parent absent de la branche n'est pas reconnu.
- `test/slices.test.mjs` importe encore `atelierRun` et `writeReview`, inutilisés depuis le déplacement du bloc FIX-48 ; sans effet.

## 7. Suites
- F1 : `set-reviewed` ne contrôle pas la « tranche vide » d'un chantier à tranche unique : lancé à la main, il peut enregistrer la revue d'un chantier sans code (SD1).
- F2 : `check-commits` signale l'annulation d'une fermeture de suite (`Revert "… close <ID>/Fn"`), alors que `/atelier:follow-ups` propose cette annulation (SD3).

## 8. Verdict de revue
Une revue (chantier à tranche unique), au commit 4a4ec5e : aucun point. Revue enregistrée au commit fdee3dd, validée par l'utilisateur.

| Point | Traitement |
|---|---|
| Aucun | |

- Verdict : accepté
- Validé par : Opack
- Date : 2026-12-23
