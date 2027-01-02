---
id: TEC-56
type: TEC
title: README réduit à un résumé qui renvoie au site
status: done
branch: tec/TEC-56-readme-resume
created_at: 2026-12-02
signed_by: Opack
signed_at: 2026-12-02
rel_origin: TEC-2/F1
reviewed_commit: 83ca6b13498af30c5bfbdf4b9b2a953e9a49277b
slice: 1
done_at: 2026-12-02
---

# TEC-56 README réduit à un résumé qui renvoie au site

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->

Réduire `README.md` (140 lignes) à un résumé : ce qu'est atelier, pour qui et comment il s'utilise, les deux commandes d'installation, le lien vers le site et la partie réservée à qui développe le plugin. Tout le reste (principes, mise à jour, sessions cloud, essai d'une branche, types, commandes, cycle TDD, hooks, dossier de chantier) est déjà sur le site et n'y est plus recopié (SD3).

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->

Le README double le site depuis TEC-2. Chaque chantier qui change un comportement doit mettre à jour les deux, et des tests (FEAT-30 AC-7, FEAT-45 AC-11) l'imposent. Sans rien faire, la double maintenance continue et les deux sources divergent.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->

- `README.md` : réécrit.
- `CLAUDE.md` : « La méthode est décrite dans `README.md` » renvoie au site (`site/`) ; la section « Commandes » reçoit la règle `npm run version:patch` avant chaque fusion sur `main`, que seul le README portait et que les agents ne lisent plus là (SD6).
- `plugins/atelier/test/docs.test.mjs` (FEAT-30 AC-7) et `plugins/atelier/test/docs-follow-ups.test.mjs` (FEAT-45 AC-11) : retirer les exigences qui portent sur le README. Le test de FEAT-45 AC-11 est renommé pour ne plus citer le README. Les autres tests qui lisent le README (absence d'anciens termes) restent. `decisions.md` consigne que TEC-56 lève la partie « README » de FEAT-30 CA-7 et de FEAT-45 AC-11 (SD1).
- Le site ne reçoit que ce que le README porte seul aujourd'hui (voir AC-3). La section « Pas encore disponible » (`/atelier:fix`, déjà sur le site ; `/atelier:discover`, index Notion des chantiers, socle commun entre projets) est supprimée sans aller sur le site : ce sont des idées, pas un engagement (SD5).

Hors périmètre : la refonte du site ; les pages existantes du site ne reçoivent que les ajouts exigés par AC-3 (SD2).

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->

- La page GitHub du dépôt ne montre plus que le résumé : le détail est à un clic, sur le site.
- Les agents `reviewer`, `spec-critic` et `overfit-checker` lisent l'usage réel du projet dans `CLAUDE.md` et le `README` : le résumé doit garder qui utilise atelier et comment.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné le nouveau `README.md`, quand on le lit, alors il contient la présentation d'atelier, pour qui et comment il s'utilise (dans une session Claude Code ouverte sur le projet), les deux commandes d'installation, `/atelier:init`, le lien <https://opack.github.io/atelier/> et une partie « Développer le plugin » (`claude --plugin-dir`, `/reload-plugins`, `npm test`, `claude plugin validate`, `npm run version:patch` avant chaque fusion sur `main`, avec sa raison : Claude Code ne récupère une nouvelle version que si son numéro change) (SD5). Vérifié à la revue.
- AC-2 : Étant donné le nouveau `README.md`, quand on cherche ses titres, alors il n'a plus les sections « Principes », « Mise à jour », « Types de chantier », « Commandes », « Le cycle TDD », « Ce que font les hooks », « Dossier de chantier » ni « Pas encore disponible », et il fait au plus 50 lignes. Couvert par un test `[TEC-56 AC-2]` dans `docs.test.mjs`, garde-fou contre la repousse du README (SD3, SD4).
- AC-3 : Étant donné chaque information retirée du README, quand on la cherche sur le site, alors elle s'y trouve, ou elle a été ajoutée au site par ce chantier, ou son retrait est consigné dans `decisions.md` (vérifié à la revue, hors test).
- AC-4 : Étant donné `CLAUDE.md`, quand on lit sa présentation, alors elle renvoie au site (`site/`) pour la méthode, et plus au README ; sa section « Commandes » porte la règle `npm run version:patch` avant chaque fusion sur `main` (SD6). Vérifié à la revue.
- AC-5 : Étant donné les tests du plugin, quand on lance `npm test`, alors tout passe, et plus aucun test n'exige du README une ligne du tableau des commandes ou un passage sur le bilan des points de revue, et aucun nom de test ne prétend vérifier le README pour FEAT-30 AC-7 ou FEAT-45 AC-11 (SD1, SD4).

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->

`git revert` du commit : aucun état ni donnée en jeu.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
- 2027-01-01 : `tdd: no` retiré de l’en-tête, qui ne porte plus la conduite du chantier (ADR 0071, FEAT-152)
