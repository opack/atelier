# Plan : EPIC-131 Minimalisme du code, des documents et des skills

<!-- Découpage prévu de l'EPIC, écrit une fois puis laissé tel quel, sauf la colonne « Chantier » et les lots ajoutés
en fin de tableau, que seule la CLI écrit (`atelier epic-lot`) : les écarts vont dans decisions.md,
la confrontation prévu / réalisé dans report.md. -->

## Approche
<!-- 2 à 5 lignes : comment la vision se découpe et dans quel ordre on la réalise, et pourquoi. -->

Trois lots, strictement l'un après l'autre. Le plugin actif sur ce dépôt est celui de `main` (ADR 0008) : un lot ne profite du précédent qu'une fois celui-ci fusionné et la version montée. Les lots 1 et 2 ajoutent des mots aux skills et aux agents ; le lot 3 réduit donc en dernier. Si son plan dépasse 6 ou 7 tranches, un lot est ajouté.

## Lots
<!-- Un lot = un chantier enfant à ouvrir (/atelier:new, avec rel_parent: EPIC-131), livrable seul. -->

| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |
|---|---|---|---|---|---|
| 1 | FEAT-133 | Code minimal : consigne dans les huit agents selon leur rôle, passe de refactorisation dans `/atelier:build` avec et sans TDD, code supprimable signalé par `overfit-checker` et `reviewer`, ADR proposé, essai, pages du site | FEAT | — | AC-1, AC-2, AC-3 |
| 2 | FEAT-145, FIX-163 | Documents courts : seuil de mots par document, avertissement d'`atelier commit-docs`, templates et consignes où une information n'est écrite qu'à un endroit, pages du site | FEAT | lot 1 | AC-4, AC-5 |
| 3 | | Skills et agents réduits : règles passées dans la CLI quand c'est possible, blocs recopiés réunis, réécriture avec comparaison règle par règle, plafond de mots testé, pages du site | REF | lots 1 et 2 | AC-6, AC-7, AC-8 |

## Risques et points d'attention
<!-- - risque : parade -->

- Lot 1, retour à la version verte sur du code non commité : le plan du lot dit comment, sans qu'`implementer` déduise une valeur de git (ADR 0026).
- Lot 1, sans TDD : `overfit-checker` n'est pas lancé, seul `reviewer` signale le code supprimable.
- Lot 2, avertissement répété à chaque commit d'un document : seuils réalistes, conduite à tenir dans le message.
- Lot 2, bilan qui « se lit seul » et reprend le verdict de la revue, contraire à l'AC-5 : à trancher dans le lot. Comptage de mots : partager celui de `checkAdrForm`.
- Lot 3, règle perdue en silence : petits groupes de fichiers, blocs recopiés d'abord ; relire de près les accords réservés à l'utilisateur (ADR 0013, 0036, 0046), les tests figés et le compagnon. La comparaison se présente en revue.
- Lot 3, tests qui lisent les skills ligne par ligne (`docs.test.mjs`, `docs-test-labels.test.mjs`) : une reformulation peut les casser sans perdre de règle.
- Lot 3, chantiers ouverts sur les mêmes textes (FEAT-81, FEAT-82, TEC-101, TEC-102, FIX-104) : fusionner d'abord ceux qui sont prêts.
- Lot 3, plafond : compter la prose déplacée, garder une petite marge, dire dans `CLAUDE.md` comment le relever.
- AC-6, ajouts hors EPIC indiscernables après réécriture : noter au bilan les mots ajoutés par les lots 1 et 2, mesurer `main` à l'ouverture du lot 3.
- AC-5 et AC-7 se constatent après fusion : le lot 3 peut servir à l'AC-5 ; l'AC-7 demande un chantier hors EPIC, de préférence avec une tranche en TDD, que la clôture attend.
