# Décisions : TEC-56 README réduit à un résumé qui renvoie au site

<!-- Une entrée par décision, au moment où elle est prise. Court et brut : c'est un journal.
Une décision qui dépasse le chantier (choix de lib, convention, architecture) remonte en ADR.

## AAAA-MM-JJ : décision en une phrase
- Contexte : ce qui a posé la question
- Écarté : option, parce que raison
- Conséquence : ce que ça implique pour la suite
-->

## 2026-12-03 : TEC-56 lève la partie « README » de FEAT-30 AC-7 et de FEAT-45 AC-11
- Contexte : SD1 ; ces critères exigeaient du README le passage sur le bilan des points de revue et la ligne `/atelier:follow-ups` du tableau des commandes, qui n'y figurent plus.
- Écarté : garder ces exigences, parce qu'elles imposent la double maintenance que ce chantier supprime.
- Conséquence : `docs.test.mjs` ne vérifie plus le README pour FEAT-30 AC-7 ; le test de FEAT-45 AC-11 ne porte plus que sur `site/reference/commandes.md` et ne cite plus le README.

## 2026-12-03 : rien n'est ajouté au site
- Contexte : AC-3 ; chaque information retirée du README a été cherchée sur le site.
- Écarté : recopier sur le site la règle `npm run version:patch`, parce qu'elle concerne le développement du plugin, pas son usage : elle reste dans la partie « Développer le plugin » du README et passe dans `CLAUDE.md`. La section « Pas encore disponible » est retirée sans aller sur le site (SD5).
- Conséquence : correspondance retrait → page du site : principes → `fondations/principes.md`, `cycle/intention.md` ; Solario → `guide/pourquoi.md` ; `/atelier:init`, sessions cloud, essai d'une branche, mise à jour → `projet/installation.md` ; types, relations, compteur d'ID, chantier actif, conventions → `fondations/types.md`, `fondations/chantier.md`, `cycle/amendement.md`, `reference/configuration.md` ; commandes → `reference/commandes.md` ; cycle TDD → `cycle/tests.md`, `cycle/conception.md`, `cycle/signature.md`, `cycle/implementation.md` ; hooks → `reference/configuration.md`, `reference/limites.md`, `cycle/implementation.md` ; points de revue et relance → `cycle/revue.md`, `agent/revue.md`, `reference/glossaire.md` ; clôture → `cycle/cloture.md` ; dossier de chantier → `fondations/chantier.md`.

## 2026-12-03 : le test [TEC-56 AC-2] compare les titres par préfixe
- Contexte : le garde-fou doit empêcher la repousse des sections retirées.
- Écarté : l'égalité stricte des titres, parce qu'elle laisserait passer « Commandes détaillées ».
- Conséquence : un titre qui commence par un nom retiré fait échouer le test ; le test est dans `docs.test.mjs`, qui reste sous 400 lignes.
