---
id: TEC-71
type: TEC
title: Ton de documentation pour le site
status: draft
tdd: no
branch: tec/TEC-71-ton-documentation-site
created_at: 2026-12-05
signed_by:
signed_at:
---

# TEC-71 Ton de documentation pour le site

<!-- Chantier technique sans impact utilisateur direct : CI, outillage, dépendances, configuration, sécurité, infra, migration.
Petite tâche (règle ESLint, montée de version) : seules les sections 1, 2 et 5 sont obligatoires. -->

## 1. Quoi
<!-- Le changement technique, en une ou deux phrases. -->

Réécrire les pages du site (`site/`) dans le registre d'une documentation technique, et non plus d'un assistant qui s'adresse au lecteur. Le style retenu devient une règle durable : un ADR le consigne, et un test empêche le retour des marqueurs les plus visibles.

Style retenu (« neutre + infinitif ») :
- texte explicatif au présent descriptif, sans adresse au lecteur : ni « vous », « votre », « vos », ni question rhétorique, ni accroche de conversation (« Concrètement : », « Perdu en route ? », « atelier part d'un principe simple ») ;
- consignes à l'infinitif (« Lancer `/atelier:init` à la racine du projet ») ;
- titres jamais interrogatifs : infinitif pour une action (« Écrire les tests avant le code »), groupe nominal pour un concept (« Étapes suivantes ») ;
- gras réservé aux termes définis et aux mises en garde, pas à l'emphase de phrase ;
- le parcours d'apprentissage passe par la structure (ordre des pages, liens vers l'étape suivante, sections « Étapes suivantes »), pas par l'adresse au lecteur.

## 2. Pourquoi
<!-- Le déclencheur : risque, dépréciation, échéance, douleur récurrente, faille. Ce qui arrive si on ne fait rien. -->

Le site se lit comme une conversation avec un chatbot : 125 occurrences de « vous / votre / vos », 13 titres en question (« Pourquoi signer ? », « Et ensuite ? », « TDD ou pas ? »), questions rhétoriques et accroches en début de paragraphe. Ce ton nuit au sérieux de la méthode et rend la recherche d'une règle plus lente. Sans règle écrite, chaque chantier qui touche au site (la plupart des FEAT) le réécrit dans ce ton : il faut fixer le style une fois et le faire respecter.

## 3. Périmètre
<!-- Fichiers, services, environnements concernés. Hors périmètre. Optionnel pour une petite tâche. -->

- `site/**/*.md` (31 pages, `node_modules/` exclu), y compris le front matter de `site/index.md` (accroche, boutons) : réécriture de la forme. Le fond (règles, commandes, exemples, liens) reste inchangé ; un passage qui n'apporte rien hors du ton (accroche, transition, reformulation) est supprimé.
- `site/.vitepress/config.mjs` : textes de navigation ou de barre latérale qui reprennent un titre changé.
- Ancres : tout lien interne vers un titre renommé est corrigé (les ancres d'un titre changé changent).
- `docs/decisions/0014-<slug>.md` : ADR « style d'écriture du site », statut proposé jusqu'à son acceptation par l'utilisateur (ADR 0013).
- `CLAUDE.md`, section « Conventions » : une ligne qui renvoie à l'ADR 0014 pour tout texte du site.
- `plugins/atelier/test/` : un test garde-fou (AC-4), dans le fichier de tests du domaine `docs` ou un fichier `docs-<sous-domaine>.test.mjs` si `docs.test.mjs` dépasserait 400 lignes.
- Tests existants qui citent des phrases exactes du site (`docs.test.mjs`, `docs-follow-ups.test.mjs`, `agent-settings-docs.test.mjs`, `tdd-slice.test.mjs`, etc.) : la réécriture garde ces phrases à l'identique tant que le style le permet ; sinon le test est adapté et l'écart consigné dans `decisions.md`.

Hors périmètre : `README.md`, skills, agents, templates et messages de la CLI (registre propre, tutoiement des échanges) ; réorganisation des pages ou de la navigation ; ajout ou retrait de contenu de fond.

## 4. Impacts indirects
<!-- Comportement visible malgré tout ? Données, déploiement, coûts, autres développeurs. Optionnel pour une petite tâche.
Question si manquant : qu'est-ce qui pourrait changer pour l'utilisateur malgré tout ? -->

- Les liens externes vers une ancre d'un titre renommé (`…/signature#pourquoi-signer`) tombent en haut de page : accepté, le site n'a pas d'usage externe établi (ADR 0011).
- Les chantiers ouverts en parallèle qui modifient le site (FEAT-62, FEAT-63, EPIC-61…) auront des conflits de fusion de texte ; le premier fusionné impose au suivant de réécrire dans le style de l'ADR 0014.
- Les futurs chantiers qui touchent au site sont tenus par l'ADR 0014 et le garde-fou.

## 5. Vérification
<!-- Comment prouve-t-on que ça marche : CI verte, test de règles, déploiement sur un environnement, mesure avant / après.
Format : - AC-1 : Étant donné …, quand …, alors … -->

- AC-1 : Étant donné les pages réécrites, quand on les relit, alors le texte explicatif est au présent descriptif sans adresse au lecteur, les consignes sont à l'infinitif, il ne reste ni question rhétorique ni accroche de conversation, et le gras ne sert qu'aux termes définis et aux mises en garde. Vérifié à la revue, page par page.
- AC-2 : Étant donné le diff du chantier sur `site/`, quand on compare chaque page avant / après, alors aucune règle, commande, valeur, exemple ni lien n'a disparu ou changé de sens ; seuls des passages sans contenu hors du ton ont été retirés. Vérifié à la revue.
- AC-3 : Étant donné le site construit (`npm run build` dans `site/`), quand le build se termine, alors il n'a aucun lien mort (VitePress échoue sur un lien interne mort), et chaque lien interne vers une ancre pointe vers un titre existant. Build vérifié à la revue ; ancres vérifiées par le test d'AC-4.
- AC-4 : Étant donné les fichiers `site/**/*.md` hors `node_modules/`, quand on lance `npm test`, alors un test `[TEC-71 AC-4]` échoue si l'un d'eux contient, hors blocs de code et code en ligne, le mot « vous », « votre » ou « vos », ou un titre Markdown (`#` à `######`) qui se termine par « ? », ou un lien interne vers une ancre absente de la page cible.
- AC-5 : Étant donné `docs/decisions/`, quand on lit l'ADR 0014, alors il décrit le style retenu (registre, consignes à l'infinitif, titres, gras, parcours par la structure), les alternatives rejetées (neutre + impératif, vouvoiement sobre) et le garde-fou ; il est accepté par l'utilisateur, et `CLAUDE.md` y renvoie pour tout texte du site. Vérifié à la revue.
- AC-6 : Étant donné les tests du plugin, quand on lance `npm test`, alors tout passe ; tout test existant adapté parce qu'il citait une phrase réécrite l'est dans `decisions.md`, avec la phrase d'origine et la nouvelle.

## 6. Retour arrière
<!-- Comment annuler si ça casse en production. Optionnel pour une petite tâche. -->

`git revert` du commit de fusion : texte seulement, aucun état ni donnée en jeu.

## Amendements
<!-- Après signature : une entrée datée par modification de la spec. -->
