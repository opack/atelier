# Décisions : FEAT-46 Chantier actif par pointeur

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-11-30 : un domaine `pointer` dès le départ
- Contexte : la résolution, `use` et le message commun forment un ensemble cohérent ; `lib/cli/identifiers.mjs` mêle déjà dossiers, identifiants et chantier actif.
- Écarté : tout garder dans `identifiers` et scinder au-delà de 400 lignes, parce que la règle de scission imposerait `identifiers-pointer.mjs` pour un domaine qui n'est pas un sous-domaine des identifiants.
- Conséquence : `lib/pointer.mjs`, `lib/cli/pointer.mjs`, `test/pointer.test.mjs` ; `activeWorkItem` reste exporté par `lib/cli/identifiers.mjs` et délègue.

## 2026-11-30 : tests existants migrés par les helpers
- Contexte : une quarantaine de tests créent un dépôt sur `feat/FEAT-…` et comptent sur la déduction par nom de branche, retirée en tranche 1.
- Écarté : retoucher chaque test, parce que le diff serait long à relire sans rien apporter.
- Conséquence : `makeSlicedRepository` et `makeWorkItemsRepository` écrivent `branch:` dans les specs créées sur une branche ; les tests de TEC-6 sont supprimés.

## 2026-11-30 : `branch:` de la spec de FEAT-46 écrit à la main
- Contexte : la commande `atelier use` n'existe qu'à partir de la tranche 3.
- Écarté : attendre la tranche 3, parce que le chantier doit rester reconnu par le repli dès la tranche 1.
- Conséquence : exception d'amorçage, unique ; ensuite `branch:` ne s'écrit que par `atelier use`.
