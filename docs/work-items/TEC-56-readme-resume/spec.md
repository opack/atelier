---
id: TEC-56
type: TEC
title: README réduit à un résumé qui renvoie au site
status: draft
tdd: no
branch: tec/TEC-56-readme-resume
created_at: 2026-12-02
signed_by:
signed_at:
rel_origin: TEC-2/F1
---

# TEC-56 README réduit à un résumé qui renvoie au site

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->

Réduire `README.md` (140 lignes) à un résumé : ce qu'est atelier, pour qui et comment il s'utilise, les deux commandes d'installation, le lien vers le site et la partie réservée à qui développe le plugin. Tout le reste (types, commandes, cycle TDD, hooks, dossier de chantier) est déjà sur le site et n'y est plus recopié.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->

Le README double le site depuis TEC-2. Chaque chantier qui change un comportement doit mettre à jour les deux, et des tests (FEAT-30 AC-7, FEAT-45 AC-11) l'imposent. Sans rien faire, la double maintenance continue et les deux sources divergent.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->

- `README.md` : réécrit.
- `CLAUDE.md` : « La méthode est décrite dans `README.md` » renvoie au site (`site/`).
- `plugins/atelier/test/docs.test.mjs` (FEAT-30 AC-7) et `plugins/atelier/test/docs-follow-ups.test.mjs` (FEAT-45 AC-11) : retirer les exigences qui portent sur le README. Les autres tests qui lisent le README (absence d'anciens termes) restent.
- Le site ne reçoit que ce que le README porte seul aujourd'hui (voir AC-3). La section « Pas encore disponible » (`/atelier:discover`, index Notion des chantiers, socle commun entre projets) est supprimée sans aller sur le site : ce sont des idées, pas un engagement.

Hors périmètre : la refonte du site, le contenu des pages existantes du site.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->

- La page GitHub du dépôt ne montre plus que le résumé : le détail est à un clic, sur le site.
- Les agents `reviewer`, `spec-critic` et `overfit-checker` lisent l'usage réel du projet dans `CLAUDE.md` et le `README` : le résumé doit garder qui utilise atelier et comment.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné le nouveau `README.md`, quand on le lit, alors il contient la présentation d'atelier, pour qui et comment il s'utilise (dans une session Claude Code ouverte sur le projet), les deux commandes d'installation, `/atelier:init`, le lien <https://opack.github.io/atelier/> et une partie « Développer le plugin » (`claude --plugin-dir`, `npm test`, `claude plugin validate`, `npm run version:patch` avant chaque fusion sur `main`).
- AC-2 : Étant donné le nouveau `README.md`, quand on cherche ses titres, alors il n'a plus les sections « Types de chantier », « Commandes », « Le cycle TDD », « Ce que font les hooks », « Dossier de chantier » ni « Pas encore disponible », et il fait au plus 50 lignes.
- AC-3 : Étant donné chaque information retirée du README, quand on la cherche sur le site, alors elle s'y trouve, ou elle a été ajoutée au site par ce chantier, ou son retrait est consigné dans `decisions.md` (vérifié à la revue, hors test).
- AC-4 : Étant donné `CLAUDE.md`, quand on lit sa présentation, alors elle renvoie au site (`site/`) pour la méthode, et plus au README.
- AC-5 : Étant donné les tests du plugin, quand on lance `npm test`, alors tout passe, et plus aucun test n'exige du README une ligne de commande ou un passage sur le bilan des points de revue.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->

`git revert` du commit : aucun état ni donnée en jeu.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
